import { useEffect, useState } from 'react'

import { keepStalledKey } from '../services'

/**
 * True once `key` has stayed the same, and not null, for `delayMs`. A new key or null starts
 * the wait over, so a different on-air item never inherits the last one's warning.
 */
export function useStalledKey(key: string | null, delayMs: number): boolean {
  const [stalledKey, setStalledKey] = useState<string | null>(null)
  const kept = keepStalledKey(stalledKey, key)

  if (kept !== stalledKey) {
    setStalledKey(kept)
  }

  useEffect(() => {
    if (key === null) {
      return undefined
    }

    const timeoutId = window.setTimeout(() => setStalledKey(key), delayMs)

    return () => window.clearTimeout(timeoutId)
  }, [delayMs, key])

  return key !== null && kept === key
}
