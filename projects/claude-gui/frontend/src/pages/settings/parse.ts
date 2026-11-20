/** Empty input becomes null, so validation reports it instead of saving 0. */
export function numOrNull(s: string): number | null {
  return s.trim() === "" ? null : Number(s);
}
