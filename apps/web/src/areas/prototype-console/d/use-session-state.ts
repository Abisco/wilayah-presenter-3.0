import { useState } from 'react'

const PREFIX = 'wp-proto-d-ui-'

// A piece of UI state that survives a refresh (sessionStorage). An explicit ?at= starts fresh, like the console state.
export function useSessionState<T>(name: string, initial: T) {
  const key = PREFIX + name
  const [value, setValue] = useState<T>(() => {
    if (new URLSearchParams(window.location.search).has('at')) return initial

    try {
      const raw = window.sessionStorage.getItem(key)

      return raw === null ? initial : (JSON.parse(raw) as T)
    } catch {
      return initial
    }
  })

  function set(next: T) {
    setValue(next)
    window.sessionStorage.setItem(key, JSON.stringify(next))
  }

  return [value, set] as const
}
