/** Supabase/PostgREST errors are plain objects with `message`, not always `instanceof Error`. */
export function getErrorMessage(e: unknown, fallback: string): string {
  if (e instanceof Error && e.message) return e.message;
  if (e && typeof e === "object" && "message" in e) {
    const m = (e as { message?: string }).message;
    if (typeof m === "string" && m.length) return m;
  }
  try {
    return JSON.stringify(e);
  } catch {
    return fallback;
  }
}
