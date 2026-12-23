import { useEffect, useRef } from 'react'

import { revealListItem } from '../services'

/**
 * Keeps the newest Queue row in view after an add. Only the side column scrolls, never the
 * page, so the stage does not move; a row already in view leaves the column where it is.
 */
export function useRevealNewQueueRow(queueLength: number): void {
  const previousLength = useRef(queueLength)

  useEffect(() => {
    const grew = queueLength > previousLength.current

    previousLength.current = queueLength
    if (!grew) {
      return
    }

    const column = document.querySelector<HTMLElement>('[data-operator-side-column]')
    const row = column?.querySelector<HTMLElement>(`[data-queue-row="${queueLength}"]`)

    if (column && row) {
      revealListItem(column, row)
    }
  }, [queueLength])
}
