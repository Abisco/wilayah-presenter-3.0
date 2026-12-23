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
