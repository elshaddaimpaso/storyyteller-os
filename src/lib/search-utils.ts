export function escapeSearchWildcards(value: string): string {
  return value.trim().replace(/[%_\\]/g, "\\$&");
}
