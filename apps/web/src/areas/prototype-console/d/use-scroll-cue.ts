import { useLayoutEffect, useRef } from 'react'

// Tells the operator a list continues below the fold: writes "+N more" straight to the cue element (no re-render) and
// hides it once the last row is in view. `watch` re-measures when rows are added or removed.
export function useScrollCue(watch: unknown) {
  const list = useRef<HTMLOListElement>(null)
  const cue = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const element = list.current
    const badge = cue.current

    if (!element || !badge) {
      return
    }

    const measure = () => {
      const bottom = element.scrollTop + element.clientHeight
      const hidden = [...element.querySelectorAll<HTMLElement>('[data-list-row]')].filter(
        (row) => row.offsetTop + row.offsetHeight > bottom + 2,
      ).length

      badge.hidden = hidden === 0
      badge.dataset.hidden = String(hidden)

      const text = badge.querySelector('[data-cue-text]')

      if (text) {
        text.textContent = `+${hidden} more`
      }
    }

    measure()
    element.addEventListener('scroll', measure, { passive: true })

    const observer = new ResizeObserver(measure)

    observer.observe(element)

    return () => {
      element.removeEventListener('scroll', measure)
      observer.disconnect()
    }
  }, [watch])

  return { list, cue }
}
