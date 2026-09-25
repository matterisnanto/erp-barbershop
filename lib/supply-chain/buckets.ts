/**
 * Supabase Storage bucket names for the supply chain.
 *
 * Dependency-free, so Server Components and Server Actions can import the name
 * without pulling in the browser Supabase client.
 *
 * The `rtv-evidence` bucket is declared in migration 9. Its insert policy
 * requires the first path segment to be the uploader's auth uid
 * (`<uid>/<file>.jpg`), and any manager tier may read it for review.
 */

export const RTV_EVIDENCE_BUCKET = "rtv-evidence";
