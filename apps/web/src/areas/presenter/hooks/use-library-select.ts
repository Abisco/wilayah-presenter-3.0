import { useCallback } from 'react'
import type { MouseEvent, RefObject } from 'react'

import type { ContentItem } from '@wilayah/domain'

import { shouldMovePresentFocus } from '../services'

/**
 * What clicking a Library row does: select it and, after a pointer click, move focus to
 * Present. The identity is stable so the memoised rows are not rebuilt by every console update.
 */
export function useLibrarySelect(
  selectContent: (content: ContentItem) => void,
  presentButtonRef: RefObject<HTMLButtonElement | null>,
): (item: ContentItem, event: MouseEvent<HTMLElement>) => void {
  return useCallback(
    (item, event) => {
      selectContent(item)

      if (shouldMovePresentFocus(event)) {
        presentButtonRef.current?.focus({ preventScroll: true })
      }
    },
    [presentButtonRef, selectContent],
  )
}
