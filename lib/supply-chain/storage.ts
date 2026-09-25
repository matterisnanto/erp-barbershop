import { dataUrlToBlob } from "@/lib/media/image";
import { RTV_EVIDENCE_BUCKET } from "@/lib/supply-chain/buckets";
import { tryCreateSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/**
 * Storage for RTV damage evidence.
 *
 * The bucket is private and its insert policy requires the first path segment
 * to be the uploader's auth uid (`<uid>/<file>.jpg`), so the folder convention
 * here *is* the access rule. Uploading from the browser rather than through a
 * server action keeps the image bytes off the RSC payload.
 */

/** Returns the storage path, or `null` in demo mode where nothing is uploaded. */
export async function uploadRtvEvidence(input: {
  userId: string;
  dataUrl: string;
  createdAt: string;
}): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = tryCreateSupabaseBrowserClient();

  if (!supabase) return null;

  const stamp = input.createdAt.replace(/[:.]/g, "-");
  const path = `${input.userId}/rtv-${stamp}.jpg`;

  const { error } = await supabase.storage
    .from(RTV_EVIDENCE_BUCKET)
    .upload(path, dataUrlToBlob(input.dataUrl), {
      contentType: "image/jpeg",
      upsert: true,
    });

  if (error) {
    throw new Error(`Gagal mengunggah foto bukti: ${error.message}`);
  }

  return path;
}

/** Short-lived read URL for a private evidence object, or null when unavailable. */
export async function createSignedEvidenceUrl(
  path: string | null,
  expiresInSeconds = 3600,
): Promise<string | null> {
  if (!path || !isSupabaseConfigured()) return null;

  const supabase = tryCreateSupabaseBrowserClient();

  if (!supabase) return null;

  const { data, error } = await supabase.storage
    .from(RTV_EVIDENCE_BUCKET)
    .createSignedUrl(path, expiresInSeconds);

  if (error) return null;

  return data?.signedUrl ?? null;
}
