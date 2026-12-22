import { isReligiousContent } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import type { PresenterLivePointer } from './presenter-state'

export interface PreparedTextTarget {
  label: string
  note: string
}

/**
 * The Prepared text editor changes the selected slide, the one the preview shows. An edit
 * updates every holder of the content id, so if that slide is also on air the hall gets it.
 */
export function getPreparedTextTarget(input: {
  selectedContent: ContentItem | null
  live: PresenterLivePointer | null
}): PreparedTextTarget | null {
  const { live, selectedContent } = input

  if (!selectedContent) {
    return null
  }

  return {
    label: `Editing selected: ${selectedContent.title}`,
    note:
      live?.contentId === selectedContent.id
        ? 'This slide is also on air, so the hall sees each edit.'
        : isReligiousContent(selectedContent.kind)
          ? 'Not on air. The hall sees these edits when you present it. Edits to religious text are dropped if you select another slide first.'
          : 'Not on air. The hall sees these edits when you present it.',
  }
}
