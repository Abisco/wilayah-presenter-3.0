import type { MouseEvent } from 'react'

import type { ContentItem } from '@wilayah/domain'

import type { LibraryOnAirMark } from './library-slide-row'

/** What every browse body needs to mark rows and report a pick; the panel passes the same set to each. */
export interface LibraryBrowseProps {
  onAirContentId: string | null
  onAirMark: Exclude<LibraryOnAirMark, null>
  onSelect: (content: ContentItem, event: MouseEvent<HTMLElement>) => void
  selectedContentId: string
}

export interface LibraryRecitationsProps {
  /** Every created slide the console holds; the tab groups them into sets. */
  canEdit?: (setId: string) => boolean
  /** Why the set cannot go on air, or null. */
  getSetBlock?: (slides: readonly ContentItem[]) => string | null
  items: readonly ContentItem[]
  onEdit?: (setId: string, event: MouseEvent<HTMLElement>) => void
}

export const noRecitations: LibraryRecitationsProps = { items: [] }
