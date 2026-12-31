/** Same rules as the data layer's canonicalUsername; the web app doesn't import the database package. */
export function canonicalUsername(raw: string): string | undefined {
  const match = /^\s*([A-Za-z0-9_-]{1,15})\s*$/.exec(raw);
  return match?.[1]?.toLowerCase().replaceAll("-", "_");
}
