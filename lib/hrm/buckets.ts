/**
 * Supabase Storage bucket names for HRM.
 *
 * Kept in their own module (no imports) so Server Components and Server
 * Actions can reference them without pulling in the browser Supabase client.
 *
 * Both buckets are private and their RLS policies require the first path
 * segment to be the uploader's auth uid (`<uid>/<file>.jpg`).
 */

export const ATTENDANCE_BUCKET = "attendance-selfies";
export const PORTFOLIO_BUCKET = "barber-portfolio";
