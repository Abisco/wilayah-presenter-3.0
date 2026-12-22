import { useEffect, useState } from 'react'

import { keepStalledKey } from '../services'

/**
 * True once `key` has stayed the same, and not null, for `delayMs`. Any change, or null,
 * starts the wait over.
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
