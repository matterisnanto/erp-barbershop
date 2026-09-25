import type { SupabaseClient } from "@supabase/supabase-js";

import { todayKey } from "@/lib/pos/dexie/db";
import {
  listAttendanceEventsForDay,
  listPendingAttendanceEvents,
  listPendingHaircutNotes,
  listPendingLeaveRequests,
  markAttendanceError,
  markAttendanceSynced,
  markHaircutNoteError,
  markHaircutNoteSynced,
  markLeaveRequestError,
  markLeaveRequestSynced,
} from "@/lib/hrm/repository";
import { uploadAttendanceSelfie, uploadPortfolioPhoto } from "@/lib/hrm/storage";
import type { LocalAttendanceEvent, LocalHaircutNote } from "@/lib/hrm/types";
import { tryCreateSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/**
 * HRM sync: attendance events, haircut notes and leave requests.
 *
 * Same contract as the POS queue — write to IndexedDB first, upload when the
 * network allows, and never duplicate a row on retry.
 */

let isFlushing = false;

export interface HrmSyncOutcome {
  attempted: number;
  uploaded: number;
  skipped: boolean;
  message: string;
}

function emptyOutcome(message: string, skipped = true): HrmSyncOutcome {
  return { attempted: 0, uploaded: 0, skipped, message };
}

/**
 * Postgres unique-violation code. A queued row that was actually stored on a
 * previous attempt (and only lost its acknowledgement) lands here, so it must
 * be treated as success rather than an error.
 */
const UNIQUE_VIOLATION = "23505";

function isAlreadyStored(error: { code?: string } | null): boolean {
  return error?.code === UNIQUE_VIOLATION;
}

/** Finds the server row for a shift so a clock-out can be attached to it. */
async function resolveAttendanceRowId(
  supabase: SupabaseClient,
  event: LocalAttendanceEvent,
): Promise<string | null> {
  // Prefer the id captured by the paired clock-in on this device.
  const dayEvents = await listAttendanceEventsForDay(
    event.userId,
    new Date(event.capturedAt),
  );

  const pairedClockIn = dayEvents
    .filter((candidate) => candidate.kind === "CLOCK_IN")
    .filter((candidate) => candidate.serverAttendanceId)
    .at(-1);

  if (pairedClockIn?.serverAttendanceId) {
    return pairedClockIn.serverAttendanceId;
  }

  const dayStart = `${todayKey(new Date(event.capturedAt))}T00:00:00.000Z`;

  const { data } = await supabase
    .from("attendances")
    .select("id")
    .eq("user_id", event.userId)
    .is("clock_out", null)
    .gte("clock_in", dayStart)
    .order("clock_in", { ascending: false })
    .limit(1)
    .maybeSingle<{ id: string }>();

  return data?.id ?? null;
}

async function pushAttendanceEvent(
  supabase: SupabaseClient,
  event: LocalAttendanceEvent,
): Promise<void> {
  const selfiePath = event.selfieDataUrl
    ? await uploadAttendanceSelfie({
        userId: event.userId,
        kind: event.kind,
        dataUrl: event.selfieDataUrl,
        capturedAt: event.capturedAt,
      })
    : event.selfiePath;

  if (event.kind === "CLOCK_IN") {
    if (!selfiePath) {
      throw new Error("Foto selfie belum terunggah ke storage.");
    }

    const { data, error } = await supabase
      .from("attendances")
      .insert({
        offline_id: event.offlineGuid,
        user_id: event.userId,
        branch_id: event.branchId,
        clock_in: event.capturedAt,
        latitude: event.latitude,
        longitude: event.longitude,
        accuracy_meters: event.accuracyMeters,
        selfie_url: selfiePath,
        is_within_radius: event.isWithinRadius,
        status: event.status,
        note: event.note,
      })
      .select("id")
      .single<{ id: string }>();

    // A replay of an already-stored clock-in is a success, not a failure.
    if (error && !isAlreadyStored(error)) throw new Error(error.message);

    await markAttendanceSynced(event.offlineGuid, {
      serverAttendanceId: error ? null : (data?.id ?? null),
      selfiePath,
    });

    return;
  }

  // Clock-out: attach to the open row.
  const attendanceId = await resolveAttendanceRowId(supabase, event);

  if (!attendanceId) {
    throw new Error(
      "Clock-in hari ini belum tersinkron, sehingga clock-out belum bisa diunggah.",
    );
  }

  // The trigger recomputes `clock_out_distance_meters` and
  // `is_clock_out_within_radius` from the coordinates below.
  const { error } = await supabase
    .from("attendances")
    .update({
      clock_out: event.capturedAt,
      clock_out_latitude: event.latitude,
      clock_out_longitude: event.longitude,
      clock_out_selfie_url: selfiePath,
      note: event.note,
    })
    .eq("id", attendanceId);

  if (error) throw new Error(error.message);

  await markAttendanceSynced(event.offlineGuid, {
    serverAttendanceId: attendanceId,
    selfiePath,
  });
}

async function pushLeaveRequest(
  supabase: SupabaseClient,
  request: Awaited<ReturnType<typeof listPendingLeaveRequests>>[number],
): Promise<void> {
  const { error } = await supabase.from("leave_requests").insert({
    offline_id: request.offlineGuid,
    user_id: request.userId,
    branch_id: request.branchId,
    request_type: request.requestType,
    start_date: request.startDate,
    end_date: request.endDate,
    reason: request.reason,
    swap_with_user_id: request.swapWithUserId,
    status: "PENDING",
  });

  if (error && !isAlreadyStored(error)) throw new Error(error.message);

  await markLeaveRequestSynced(request.offlineGuid);
}

async function pushHaircutNote(
  supabase: SupabaseClient,
  note: LocalHaircutNote,
): Promise<void> {
  const photoPath = note.photoDataUrl
    ? await uploadPortfolioPhoto({
        userId: note.barberId,
        dataUrl: note.photoDataUrl,
        createdAt: note.createdAt,
      })
    : note.photoPath;

  // Customers are unique by phone, so a repeat client reuses their record.
  let customerId = note.customerId;

  if (!customerId) {
    const { data: existing } = await supabase
      .from("customers")
      .select("id")
      .eq("phone", note.customerPhone)
      .maybeSingle<{ id: string }>();

    if (existing?.id) {
      customerId = existing.id;
    } else {
      const { data: created, error: createError } = await supabase
        .from("customers")
        .insert({ full_name: note.customerName, phone: note.customerPhone })
        .select("id")
        .single<{ id: string }>();

      if (createError) throw new Error(createError.message);

      customerId = created?.id ?? null;
    }
  }

  if (!customerId) {
    throw new Error("Pelanggan tidak dapat disimpan.");
  }

  const { error } = await supabase.from("barber_haircut_notes").insert({
    offline_id: note.offlineGuid,
    customer_id: customerId,
    barber_id: note.barberId,
    notes: note.notes,
    photo_url: photoPath,
  });

  if (error && !isAlreadyStored(error)) throw new Error(error.message);

  await markHaircutNoteSynced(note.offlineGuid, { customerId, photoPath });
}

/** Flushes every HRM queue. Safe to call repeatedly. */
export async function flushHrmQueue(): Promise<HrmSyncOutcome> {
  if (!isSupabaseConfigured()) {
    return emptyOutcome(
      "Supabase belum dikonfigurasi — absensi & catatan tersimpan di perangkat.",
    );
  }

  if (isFlushing) {
    return emptyOutcome("Sinkronisasi HRM sedang berjalan…");
  }

  const supabase = tryCreateSupabaseBrowserClient();

  if (!supabase) {
    return emptyOutcome("Klien Supabase tidak tersedia.");
  }

  const [attendance, leaveRequests, notes] = await Promise.all([
    listPendingAttendanceEvents(),
    listPendingLeaveRequests(),
    listPendingHaircutNotes(),
  ]);

  const total = attendance.length + leaveRequests.length + notes.length;

  if (total === 0) {
    return emptyOutcome("Tidak ada data HRM menunggu.", false);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      attempted: total,
      uploaded: 0,
      skipped: true,
      message: `${total} data menunggu login staff untuk disinkronkan.`,
    };
  }

  isFlushing = true;

  let uploaded = 0;

  try {
    for (const event of attendance) {
      try {
        await pushAttendanceEvent(supabase, event);
        uploaded += 1;
      } catch (error) {
        await markAttendanceError(
          event.offlineGuid,
          error instanceof Error ? error.message : "Sinkronisasi absensi gagal.",
        );
      }
    }

    for (const request of leaveRequests) {
      try {
        await pushLeaveRequest(supabase, request);
        uploaded += 1;
      } catch (error) {
        await markLeaveRequestError(
          request.offlineGuid,
          error instanceof Error ? error.message : "Sinkronisasi cuti gagal.",
        );
      }
    }

    for (const note of notes) {
      try {
        await pushHaircutNote(supabase, note);
        uploaded += 1;
      } catch (error) {
        await markHaircutNoteError(
          note.offlineGuid,
          error instanceof Error ? error.message : "Sinkronisasi catatan gagal.",
        );
      }
    }
  } finally {
    isFlushing = false;
  }

  const failed = total - uploaded;

  return {
    attempted: total,
    uploaded,
    skipped: false,
    message:
      failed === 0
        ? `${uploaded} data HRM berhasil disinkronkan.`
        : `${uploaded} terkirim, ${failed} gagal dan akan dicoba lagi.`,
  };
}
