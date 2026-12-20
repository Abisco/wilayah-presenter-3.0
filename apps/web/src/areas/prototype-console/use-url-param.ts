// PROTOTYPE (#200): throwaway. Never merges. See prototype/200-console-layout/README.md.
import { useCallback, useState } from 'react'

export function useUrlParam<T extends string>(
  key: string,
  fallback: T,
  allowed: readonly T[],
): [T, (next: T) => void] {
  const read = (): T => {
    const raw = new URLSearchParams(window.location.search).get(key) ?? ''
    return (allowed as readonly string[]).includes(raw) ? (raw as T) : fallback
  }
  const [value, setValue] = useState<T>(read)

  const set = useCallback(
    (next: T) => {
      const params = new URLSearchParams(window.location.search)
      params.set(key, next)
      window.history.replaceState(null, '', `${window.location.pathname}?${params}`)
      setValue(next)
    },
    [key],
  )

  return [value, set]
}
