import { cn } from '@wilayah/ui/lib/cn'

import type { PhaseOneContentLibrary } from '../hooks'
import type { LibraryTab } from '../services'
import type { LibraryBrowseProps } from './library-browse-types'
import { LibraryQuranBrowse } from './library-quran-browse'
import { LibrarySequenceBrowse } from './library-sequence-browse'

export interface LibraryBrowseBodyProps extends LibraryBrowseProps {
  active: boolean
  library: Pick<
    PhaseOneContentLibrary,
    'getContentItem' | 'quran' | 'reloadQuran' | 'status'
  >
  tab: LibraryTab
  visible: boolean
}

// Every body stays mounted and only hides, so a tab keeps its place and its loaded hadith.
export function LibraryBrowseBody({
  active,
  library,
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
          library={library}
          tabLabel={tab.label}
          {...browseProps}
        />
      ) : (
        <p className="px-1 py-2 text-sm text-muted" data-library-state="hint">
          {browse.hint}
        </p>
      )}
    </div>
  )
}
