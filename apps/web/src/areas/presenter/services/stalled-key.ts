/** Any change of key, or none, ends the stall, so a key that comes back waits all over again. */
export function keepStalledKey(
  stalledKey: string | null,
  key: string | null,
): string | null {
  return key === stalledKey ? stalledKey : null
}
