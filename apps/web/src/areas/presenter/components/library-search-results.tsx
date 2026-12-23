import { Plus, Play } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import type { MouseEvent } from 'react'

import type { ContentItem } from '@wilayah/domain'
import { Button } from '@wilayah/ui/components'
import { cn } from '@wilayah/ui/lib/cn'

import { revealListItem } from '../services'
import type { LibrarySearchView } from '../services'
import { LibrarySlideRow } from './library-slide-row'
import type { LibraryOnAirMark } from './library-slide-row'

export interface LibrarySearchResultsProps {
  /** Said under "No results", when the tab knows why a search can find less than expected. */
  emptyHint?: string | undefined
  onAdd: (content: ContentItem) => void
  onAirContentId: string | null
  onAirMark: Exclude<LibraryOnAirMark, null>
  onPresent: (content: ContentItem) => void
  onSelect: (content: ContentItem, event: MouseEvent<HTMLElement>) => void
  query: string
  resultsLabel: string
  selectedContentId: string
  view: LibrarySearchView
}

/** Search results take the place of the slide list. Enter acts on the highlighted row, never the hovered one. */
export function LibrarySearchResults({
  emptyHint,
  onAdd,
  onAirContentId,
  onAirMark,
  onPresent,
  onSelect,
  query,
  resultsLabel,
  selectedContentId,
  view,
}: LibrarySearchResultsProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const { highlightedIndex, results, status } = view
  const stale = status === 'searching'

  useLayoutEffect(() => {
    const row = scrollRef.current?.querySelector('[data-library-highlighted="true"]')

    if (scrollRef.current && row instanceof HTMLElement) {
      revealListItem(scrollRef.current, row)
    }
  }, [highlightedIndex, results])

  return (
    <div
      aria-busy={stale || status === 'loading'}
      className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain')}
      data-library-search-results="true"
      ref={scrollRef}
    >
      {results.length === 0 ? (
        <>
          <p
            className={cn(
              'px-1 py-2 text-sm',
              status === 'error' ? 'font-bold text-red' : 'text-muted',
            )}
            data-library-search-status={status}
            role={status === 'error' ? 'alert' : 'status'}
          >
            {describeLibrarySearch(view, query)}
          </p>
          {status === 'empty' && emptyHint ? (
            <p className="px-1 pb-2 text-xs text-muted" data-library-search-hint="true">
              {emptyHint}
            </p>
          ) : null}
        </>
      ) : (
        <>
          <p className="sr-only" role="status">
            {describeLibrarySearch(view, query)}
          </p>
          {stale ? (
            <p aria-hidden="true" className="px-1 pb-1 text-xs font-bold text-muted">
              Searching…
            </p>
          ) : null}
          <ul
            aria-label={resultsLabel}
            className={cn('grid gap-0.5', stale && 'opacity-60')}
            role="list"
          >
            {results.map((result, index) => (
              <LibrarySlideRow
                actions={
                  <span className="flex shrink-0 flex-col gap-0.5">
                    <Button
                      aria-label={`Present ${result.item.title} now`}
                      data-search-result-action="present"
                      onClick={() => onPresent(result.item)}
                      size="icon"
                      title="Put this result on air now"
                      type="button"
                    >
                      <Play aria-hidden="true" size={14} />
                    </Button>
                    <Button
                      aria-label={`Add ${result.item.title} to the Queue`}
                      data-search-result-action="add"
                      onClick={() => onAdd(result.item)}
                      size="icon"
                      title="Add to the Queue"
                      type="button"
                    >
                      <Plus aria-hidden="true" size={14} />
                    </Button>
                  </span>
                }
                content={result.item}
                highlighted={index === highlightedIndex}
                key={result.item.id}
                label={result.item.title}
                onAir={result.item.id === onAirContentId ? onAirMark : null}
                onSelect={onSelect}
                query={query}
                selected={result.item.id === selectedContentId}
                variant="result"
              />
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

function describeLibrarySearch(view: LibrarySearchView, query: string): string {
  const term = query.trim()

  switch (view.status) {
    case 'loading':
      return 'Loading the Quran…'
    case 'searching':
      return 'Searching…'
    case 'error':
      return `Search failed for “${term}”. Press Enter to try again.`
    case 'empty':
      return `No results for “${term}”.`
    case 'ready':
      return `${view.results.length} results. Enter presents ${view.results[view.highlightedIndex]?.item.title ?? ''}.`
    case 'idle':
      return ''
  }
}
