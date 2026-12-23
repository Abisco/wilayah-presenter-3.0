import { Search, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { MouseEvent, ReactNode } from 'react'

import type { ContentItem } from '@wilayah/domain'
import { Panel } from '@wilayah/ui/components'
import { cn } from '@wilayah/ui/lib/cn'

import type {
  LibraryEditorController,
  LibrarySearchController,
  PhaseOneContentLibrary,
} from '../hooks'
import { countLoadedQuranVerses, libraryTabs, looksLikeQuranReference } from '../services'
import type { LibraryTab, LibraryTabId } from '../services'
import { LibraryBrowseBody } from './library-browse-body'
import { LibraryHeader } from './library-header'
import type { LibraryBrowseProps, LibraryRecitationsProps } from './library-browse-types'
import { LibraryQuranLoadNotice } from './library-quran-load-notice'
import { LibraryReferenceHint } from './library-reference-hint'
import { LibrarySearchResults } from './library-search-results'
import { LibraryTabStrip } from './library-tab-strip'

export interface LibraryPanelProps {
  blanked: boolean
  className?: string
  /** The editors shown in place of the list, and the controller the header buttons use. */
  editor?: { controller: LibraryEditorController; panels: ReactNode }
  onAdd: (content: ContentItem) => void
  onAirContentId: string | null
  onSelect: (content: ContentItem, event: MouseEvent<HTMLElement>) => void
  onTabChange: (tab: LibraryTabId) => void
  /** The Notices tab: the editor beside the saved notices. The panel keeps it mounted across tab switches. */
  notices: {
    editor: ReactNode
    saveUnavailableMessage: string
    saved: readonly ContentItem[]
  }
  /** Until the full Quran has loaded a partly loaded list is never shown as complete; after a failed load the panel says what it lacks and offers Retry. */
  library: Pick<
    PhaseOneContentLibrary,
    'getContentItem' | 'quran' | 'reloadQuran' | 'status'
  >
  recitations?: LibraryRecitationsProps
  search: LibrarySearchController
  selectedContentId: string
  tab: LibraryTab
  tabs?: readonly LibraryTab[]
}

/**
 * The Library. The tab registry decides the tabs, their search and how each lists content;
 * the panel only lays them out. Switching tabs never touches the selection or what is on air.
 */
export function LibraryPanel({
  blanked,
  className,
  editor,
  onAdd,
  onAirContentId,
  onSelect,
  onTabChange,
  library,
  notices,
  recitations,
  search,
  selectedContentId,
  tab,
  tabs = libraryTabs,
}: LibraryPanelProps) {
  const {
    clear: clearSearch,
    focusInput,
    onKeyDown: onSearchKeyDown,
    presentResult,
    query,
    registerInput,
    setQuery,
    view,
  } = search
  const searching = query.trim() !== ''
  const onAirMark: LibraryBrowseProps['onAirMark'] = blanked ? 'blank' : 'live'
  const { browse } = tab.lookup
  const editorOpen = editor?.controller.state.active != null

  function changeTab(id: LibraryTabId): void {
    editor?.controller.close()
    onTabChange(id)
  }

  // Presenting a result by any route (Present after a click, Enter, its own button) ends the
  // search, as Enter in the box does, so the list is back for the next pick.
  const lastOnAirId = useRef(onAirContentId)

  useEffect(() => {
    if (lastOnAirId.current === onAirContentId) {
      return
    }

    lastOnAirId.current = onAirContentId

    if (
      onAirContentId &&
      view.results.some((result) => result.item.id === onAirContentId)
    ) {
      clearSearch()
    }
  }, [clearSearch, onAirContentId, view.results])

  const browseProps = { onAirContentId, onAirMark, onSelect, selectedContentId }

  return (
    <Panel
      aria-label="Library"
      // Below xl the page scrolls, so an editor takes the height it needs instead of a cramped 30rem box.
      className={cn(
        'flex min-h-0 min-w-0 flex-col gap-1.5 p-2.5',
        className,
        editorOpen && 'h-auto',
      )}
      data-console-library="true"
    >
      {editor && (tab.lookup.browse.kind === 'recitations' || editorOpen) ? (
        <LibraryHeader editor={editor.controller} />
      ) : null}
      {editor?.panels}
      <LibraryTabStrip
        activeId={tab.id}
        className={editorOpen ? 'hidden' : undefined}
        onChange={changeTab}
        tabs={tabs}
      />
      <div
        aria-label={`${tab.label} library`}
        className={cn('min-h-0 flex-1 flex-col gap-1.5', editorOpen ? 'hidden' : 'flex')}
        role="group"
      >
        <div className="relative shrink-0">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"
            size={16}
          />
          <input
            aria-label={tab.lookup.searchLabel}
            autoComplete="off"
            data-library-search="true"
            className="h-8 w-full rounded-compact border border-line bg-surface pl-8 pr-9 text-sm text-ink placeholder:text-muted/70 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onSearchKeyDown}
            placeholder={tab.lookup.searchPlaceholder}
            ref={registerInput}
            type="text"
            value={query}
          />
          {searching ? (
            <button
              aria-label="Clear search"
              className="absolute right-1 top-1/2 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-compact text-muted hover:bg-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-saffron"
              onClick={() => {
                clearSearch()
                focusInput()
              }}
              title="Clear search"
              type="button"
            >
              <X aria-hidden="true" size={15} />
            </button>
          ) : null}
        </div>

        {searching && tab.lookup.quranReferenceHint && looksLikeQuranReference(query) ? (
          <LibraryReferenceHint
            onSearchQuran={() => {
              changeTab('quran')
              focusInput()
            }}
          />
        ) : null}
        {searching && browse.kind === 'quran' && library.status === 'error' ? (
          <LibraryQuranLoadNotice
            loadedVerses={countLoadedQuranVerses(library.quran)}
            onRetry={library.reloadQuran}
          />
        ) : null}
        {searching ? (
          <LibrarySearchResults
            onAdd={onAdd}
            onAirContentId={onAirContentId}
            onAirMark={onAirMark}
            onPresent={presentResult}
            emptyHint={tab.lookup.emptySearchHint}
            onSelect={onSelect}
            query={query}
            resultsLabel={`${tab.label} search results`}
            selectedContentId={selectedContentId}
            view={view}
          />
        ) : null}
        {tabs.map((entry) => (
          <LibraryBrowseBody
            active={entry.id === tab.id}
            key={entry.id}
            library={library}
            notices={notices}
            recitations={recitations}
            tab={entry}
            visible={entry.id === tab.id && !searching}
            {...browseProps}
          />
        ))}
      </div>
    </Panel>
  )
}
