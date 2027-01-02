import { createContext, useContext, type FocusEvent, type PointerEvent } from 'react'

import type { Cursor } from './corpus'

export interface PreviewSource {
  cursor: Cursor
  // A Queue entry can hold a range; the preview shows its first slide and says how many more there are.
  end?: number | undefined
  // A Queue entry's own name, shown as the card's reference so a cut-off name can be read in full.
  name?: string | undefined
}

export interface OpenPreview {
  key: string
  source: PreviewSource
  element: HTMLElement
}

export const previewId = 'text-preview'
export const hoverDelayMs = 350
// How long the card stays open while the pointer crosses the gap between the row and the card, in either direction.
export const graceMs = 150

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
  let leaveTimer: number | undefined
  let suppressed = false
  const listeners = new Set<() => void>()

  function emit() {
    listeners.forEach((listener) => listener())
  }

  function close() {
    window.clearTimeout(timer)
    window.clearTimeout(leaveTimer)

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

  // The pointer left the row or the card: close unless it reaches the other one within the grace period.
  function release() {
    window.clearTimeout(leaveTimer)
    leaveTimer = window.setTimeout(close, graceMs)
  }

  function hold() {
    window.clearTimeout(leaveTimer)
  }

  function bind(key: string, source: PreviewSource): PreviewProps {
    return {
      onPointerEnter(event) {
        if (event.pointerType === 'touch') return

        const element = event.currentTarget

        if (current?.key === key) {
          hold()
          return
        }

        window.clearTimeout(timer)
        timer = window.setTimeout(() => open(key, source, element), hoverDelayMs)
      },
      onPointerLeave() {
        window.clearTimeout(timer)

        if (current?.key === key) release()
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
    hold,
    release,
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
