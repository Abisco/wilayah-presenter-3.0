import type { ReactNode } from 'react'

import type { ContentItem } from '@wilayah/domain'
import { cn } from '@wilayah/ui/lib/cn'

import type { PhaseOneContentLibrary } from '../hooks'
import type { LibraryTab } from '../services'
import { noRecitations } from './library-browse-types'
import type { LibraryBrowseProps, LibraryRecitationsProps } from './library-browse-types'
import { LibraryNoticesBrowse } from './library-notices-browse'
import { LibraryQuranBrowse } from './library-quran-browse'
import { LibraryRecitationsBrowse } from './library-recitations-browse'
import { LibrarySequenceBrowse } from './library-sequence-browse'

export interface LibraryBrowseBodyProps extends LibraryBrowseProps {
  active: boolean
  library: Pick<
    PhaseOneContentLibrary,
    'getContentItem' | 'quran' | 'reloadQuran' | 'status'
  >
  /** What the notices body shows: the editor, and the saved notices that sit above it. */
  notices: {
    editor: ReactNode
    saveUnavailableMessage: string
    saved: readonly ContentItem[]
  }
  recitations?: LibraryRecitationsProps | undefined
  tab: LibraryTab
  visible: boolean
}

// Every body stays mounted and only hides, so a tab keeps its place and its loaded hadith.
export function LibraryBrowseBody({
  active,
  library,
  notices,
  recitations = noRecitations,
  tab,
  visible,
  ...browseProps
}: LibraryBrowseBodyProps) {
  const { browse } = tab.lookup

  return (
    <div
      className={cn('min-h-0 flex-1 flex-col gap-1.5', visible ? 'flex' : 'hidden')}
      data-library-browse={tab.id}
    >
      {browse.kind === 'quran' ? (
        <LibraryQuranBrowse library={library} {...browseProps} />
      ) : browse.kind === 'sequence' ? (
        <LibrarySequenceBrowse
          active={active}
          browse={browse}
          idPrefixes={tab.lookup.idPrefixes}
          library={library}
          tabLabel={tab.label}
          {...browseProps}
        />
      ) : browse.kind === 'recitations' ? (
        <LibraryRecitationsBrowse recitations={recitations} {...browseProps} />
      ) : (
        <LibraryNoticesBrowse
          editor={notices.editor}
          saveUnavailableMessage={notices.saveUnavailableMessage}
          savedNotices={notices.saved}
          {...browseProps}
        />
      )}
    </div>
  )
}
