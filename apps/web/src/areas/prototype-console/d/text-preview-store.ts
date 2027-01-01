import { createContext, useContext, type FocusEvent, type PointerEvent } from 'react'

import type { Cursor } from './corpus'

export interface PreviewSource {
  cursor: Cursor
  // A Queue entry can hold a range; the preview shows its first slide and says how many more there are.
  end?: number | undefined
}

export interface OpenPreview {
  key: string
  source: PreviewSource
  element: HTMLElement
}

export const previewId = 'text-preview'
export const hoverDelayMs = 350

export interface PreviewProps {
  onPointerEnter: (event: PointerEvent<HTMLElement>) => void
  onPointerLeave: () => void
  onFocus: (event: FocusEvent<HTMLElement>) => void
  onBlur: () => void
}

// One shared, outside-of-React store: there is at most one open preview, and the hundreds of rows that can open it
// never re-render when it opens or closes. The open anchor gets aria-describedby by hand for the same reason.
export function createPreviewStore() {
  let current: OpenPreview | null = null
  let timer: number | undefined
  let suppressed = false
  const listeners = new Set<() => void>()

  function emit() {
    listeners.forEach((listener) => listener())
  }

  function close() {
    window.clearTimeout(timer)

    if (current) {
      current.element.removeAttribute('aria-describedby')
      current = null
      emit()
    }
  }

  function open(key: string, source: PreviewSource, element: HTMLElement) {
    if (suppressed || current?.key === key) return

    close()
    current = { key, source, element }
    element.setAttribute('aria-describedby', previewId)
    emit()
  }

  function bind(key: string, source: PreviewSource): PreviewProps {
    return {
      onPointerEnter(event) {
        if (event.pointerType === 'touch') return

        const element = event.currentTarget

        window.clearTimeout(timer)
        timer = window.setTimeout(() => open(key, source, element), hoverDelayMs)
      },
      onPointerLeave() {
        window.clearTimeout(timer)

        if (current?.key === key) close()
      },
      onFocus(event) {
        if (event.currentTarget.matches(':focus-visible')) {
          window.clearTimeout(timer)
          open(key, source, event.currentTarget)
        }
      },
      onBlur() {
        window.clearTimeout(timer)

        if (current?.key === key) close()
      },
    }
  }

  return {
    bind,
    close,
    suppress: (value: boolean) => {
      suppressed = value

      if (value) close()
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    get: () => current,
  }
}

export type PreviewStore = ReturnType<typeof createPreviewStore>

const unused: PreviewStore = createPreviewStore()

export const PreviewContext = createContext<PreviewStore>(unused)

export function useTextPreview() {
  return useContext(PreviewContext).bind
}
