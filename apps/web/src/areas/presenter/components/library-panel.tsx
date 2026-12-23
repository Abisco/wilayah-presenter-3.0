import { Search, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { MouseEvent } from 'react'

import type { ContentItem } from '@wilayah/domain'
import { Panel } from '@wilayah/ui/components'
import { cn } from '@wilayah/ui/lib/cn'

import type { LibrarySearchController, PhaseOneContentLibrary } from '../hooks'
import {
  buildQuranSurahOptions,
  buildQuranSurahSlides,
  countLoadedQuranVerses,
  getLibraryTab,
  getQuranSurahOfContentId,
  libraryTabs,
} from '../services'
import type { LibraryTabId } from '../services'
import { LibraryQuranLoadNotice } from './library-quran-load-notice'
import { LibrarySearchResults } from './library-search-results'
import { LibrarySlideList } from './library-slide-list'

export interface LibraryPanelProps {
  blanked: boolean
  className?: string
  onAdd: (content: ContentItem) => void
  onAirContentId: string | null
  onSelect: (content: ContentItem, event: MouseEvent<HTMLElement>) => void
  onTabChange: (tab: LibraryTabId) => void
  /** Until the full Quran has loaded a partly loaded list is never shown as complete; after a failed load the panel says what it lacks and offers Retry. */
  library: Pick<PhaseOneContentLibrary, 'quran' | 'reloadQuran' | 'status'>
  search: LibrarySearchController
  selectedContentId: string
  tab: LibraryTabId
}

/** The Library, with the Quran tab. Tabs only change what the panel lists, never the selection. */
export function LibraryPanel({
  blanked,
  className,
  onAdd,
  onAirContentId,
  onSelect,
  onTabChange,
  library,
  search,
  selectedContentId,
  tab,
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
  const { quran, reloadQuran, status: quranStatus } = library
  const ids = useId()
  const selectedSurah = getQuranSurahOfContentId(selectedContentId)
  const [browsedSurah, setBrowsedSurah] = useState(selectedSurah ?? 1)
  const [seenSelectedId, setSeenSelectedId] = useState(selectedContentId)
  const options = useMemo(() => buildQuranSurahOptions(quran), [quran])
  const slides = useMemo(
    () => buildQuranSurahSlides(quran, browsedSurah),
    [browsedSurah, quran],
  )
  const loadedVerses = useMemo(() => countLoadedQuranVerses(quran), [quran])
  const searching = query.trim() !== ''
  const onAirMark = blanked ? 'blank' : 'live'

  // The list follows a selection that moves from outside it (Next, the Queue, a search
  // result), but a surah the operator chose is left alone until the selection moves again.
  if (seenSelectedId !== selectedContentId) {
    setSeenSelectedId(selectedContentId)

    if (selectedSurah !== null) {
      setBrowsedSurah(selectedSurah)
    }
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

  const panelId = `${ids}-panel`
  const browsedOption = options.find((option) => option.number === browsedSurah)
  const activeTab = getLibraryTab(tab)

  return (
    <Panel
      aria-label="Library"
      className={cn('flex min-h-0 min-w-0 flex-col gap-1.5 p-2.5', className)}
      data-console-library="true"
    >
      <nav aria-label="Library content types" className="flex shrink-0 flex-wrap gap-1">
        {libraryTabs.map((entry) => (
          <button
            aria-controls={panelId}
            aria-pressed={entry.id === tab}
            className={cn(
              'min-h-7 cursor-pointer rounded-compact border px-2.5 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron',
              entry.id === tab
                ? 'border-ink bg-ink text-surface'
                : 'border-line bg-surface text-muted hover:border-saffron hover:text-ink',
            )}
            data-library-tab={entry.id}
            key={entry.id}
            onClick={() => onTabChange(entry.id)}
            type="button"
          >
            {entry.label}
          </button>
        ))}
      </nav>
      <div
        aria-label={`${activeTab.label} library`}
        className="flex min-h-0 flex-1 flex-col gap-1.5"
        id={panelId}
        role="group"
      >
        <div className="relative shrink-0">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"
            size={16}
          />
          <input
            aria-label={activeTab.searchLabel}
            autoComplete="off"
            className="h-8 w-full rounded-compact border border-line bg-surface pl-8 pr-9 text-sm text-ink placeholder:text-muted/70 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onSearchKeyDown}
            placeholder={activeTab.searchPlaceholder}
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

        {searching && tab === 'quran' && quranStatus === 'error' ? (
          <LibraryQuranLoadNotice loadedVerses={loadedVerses} onRetry={reloadQuran} />
        ) : null}
        {searching ? (
          <LibrarySearchResults
            onAdd={onAdd}
            onAirContentId={onAirContentId}
            onAirMark={onAirMark}
            onPresent={presentResult}
            onSelect={onSelect}
            query={query}
            resultsLabel={`${activeTab.label} search results`}
            selectedContentId={selectedContentId}
            view={view}
          />
        ) : tab === 'other' ? (
          <p className="px-1 py-2 text-sm text-muted" data-library-state="hint">
            {activeTab.emptyHint}
          </p>
        ) : (
          <>
            <select
              aria-label="Surah"
              className="h-8 w-full shrink-0 cursor-pointer rounded-compact border border-line bg-surface px-2 text-sm font-semibold text-ink focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
              onChange={(event) => setBrowsedSurah(Number(event.target.value))}
              value={browsedSurah}
            >
              {options.map((option) => (
                <option key={option.number} value={option.number}>
                  {option.label}
                </option>
              ))}
              {browsedOption ? null : (
                <option value={browsedSurah}>Surah {browsedSurah} (not loaded)</option>
              )}
            </select>
            {quranStatus === 'error' ? (
              <LibraryQuranLoadNotice loadedVerses={loadedVerses} onRetry={reloadQuran} />
            ) : null}
            {quranStatus === 'loading' ? (
              <p
                aria-busy="true"
                className="px-1 py-2 text-sm text-muted"
                data-library-state="loading"
              >
                Loading the Quran…
              </p>
            ) : slides.slides.length === 0 ? (
              <p className="px-1 py-2 text-sm text-muted" data-library-state="empty">
                {quranStatus === 'error'
                  ? `Surah ${browsedSurah} is not available until the Quran text loads.`
                  : `There are no slides for surah ${browsedSurah}.`}
              </p>
            ) : (
              <LibrarySlideList
                ariaLabel={`Slides of ${browsedOption?.label ?? `surah ${browsedSurah}`}`}
                hideMissingNotice={quranStatus === 'error'}
                onAirContentId={onAirContentId}
                onAirMark={onAirMark}
                onSelect={onSelect}
                selectedContentId={selectedContentId}
                slides={slides}
              />
            )}
          </>
        )}
      </div>
    </Panel>
  )
}
