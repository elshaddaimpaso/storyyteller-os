export function escapeSearchWildcards(value: string): string {
  return value.trim().replace(/[%_\\]/g, "\\$&");
}

export function escapePostgrestLikePattern(value: string): string {
  const pattern = `%${escapeSearchWildcards(value)}%`;
  const escaped = pattern.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return `"${escaped}"`;
}
