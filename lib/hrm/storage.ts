import { ATTENDANCE_BUCKET, PORTFOLIO_BUCKET } from "@/lib/hrm/buckets";
import { dataUrlToBlob } from "@/lib/hrm/selfie";
import type { AttendanceKind } from "@/lib/hrm/types";
import { tryCreateSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/**
 * Storage uploads.
 *
 * Both buckets are private and their RLS policies require the first path
 * segment to be the uploader's auth uid (`<uid>/<file>.jpg`), so the folder
 * convention here is also the access rule.
 *
 * The bucket names live in `lib/hrm/buckets.ts` so server code can import them
 * without pulling in the browser client below.
 */

export { ATTENDANCE_BUCKET, PORTFOLIO_BUCKET };

async function uploadDataUrl(input: {
  bucket: string;
  userId: string;
  fileName: string;
  dataUrl: string;
}): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = tryCreateSupabaseBrowserClient();

  if (!supabase) return null;

  const path = `${input.userId}/${input.fileName}`;

  const { error } = await supabase.storage
    .from(input.bucket)
    .upload(path, dataUrlToBlob(input.dataUrl), {
      contentType: "image/jpeg",
      upsert: true,
    });

  if (error) {
    throw new Error(`Gagal mengunggah foto: ${error.message}`);
  }

  return path;
}

/** Uploads an attendance selfie and returns its storage path. */
export async function uploadAttendanceSelfie(input: {
  userId: string;
  kind: AttendanceKind;
  dataUrl: string;
  capturedAt: string;
}): Promise<string | null> {
  const stamp = input.capturedAt.replace(/[:.]/g, "-");

  return uploadDataUrl({
    bucket: ATTENDANCE_BUCKET,
    userId: input.userId,
    fileName: `${input.kind.toLowerCase()}-${stamp}.jpg`,
    dataUrl: input.dataUrl,
  });
}

/** Uploads a customer haircut photo and returns its storage path. */
export async function uploadPortfolioPhoto(input: {
  userId: string;
  dataUrl: string;
  createdAt: string;
}): Promise<string | null> {
  const stamp = input.createdAt.replace(/[:.]/g, "-");

  return uploadDataUrl({
    bucket: PORTFOLIO_BUCKET,
    userId: input.userId,
    fileName: `haircut-${stamp}.jpg`,
    dataUrl: input.dataUrl,
  });
}

/** Signed URL for a private object, or null when unavailable. */
export async function createSignedPhotoUrl(
  bucket: string,
  path: string,
  expiresInSeconds = 3600,
): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = tryCreateSupabaseBrowserClient();

  if (!supabase) return null;

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, expiresInSeconds);

  if (error) return null;

  return data?.signedUrl ?? null;
}
