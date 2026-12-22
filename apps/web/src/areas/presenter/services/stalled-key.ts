/** Null means nothing is waiting, so the next time the same key shows up it waits again. */
export function keepStalledKey(
  stalledKey: string | null,
  key: string | null,
): string | null {
  return key === null ? null : stalledKey
}
