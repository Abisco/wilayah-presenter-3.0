import { useEffect, useRef } from 'react'

import type { LibraryBrowse } from '../services'
import {
  getSequenceHeading,
  getSparseBounds,
  parseSequentialContentId,
} from '../services'
import { useSparseSourceWindow } from '../hooks'
import type { PhaseOneContentLibrary } from '../hooks'
import type { LibraryBrowseProps } from './library-browse-types'
import { LibrarySequenceEdge } from './library-sequence-edge'
import { LibrarySlideList } from './library-slide-list'

type SequenceBrowse = Extract<LibraryBrowse, { kind: 'sequence' }>

export interface LibrarySequenceBrowseProps extends LibraryBrowseProps {
  active: boolean
  browse: SequenceBrowse
  /** A selection with one of these prefixes is the tab's own, so a pick elsewhere leaves the list alone. */
  idPrefixes: readonly string[]
  library: Pick<PhaseOneContentLibrary, 'getContentItem'>
  tabLabel: string
}

/**
 * A tab whose content is fetched an item at a time, such as hadith or the lines of a dua. It lists the numbered
 * neighbours of the pick with paging both ways, and says when it is loading, failed or at the
 * end, so a long work never looks complete when it is not.
 */
export function LibrarySequenceBrowse({
  active,
  browse,
  idPrefixes,
  library,
  onAirContentId,
  onAirMark,
  onSelect,
  selectedContentId,
  tabLabel,
}: LibrarySequenceBrowseProps) {
  const picked = idPrefixes.some((prefix) => selectedContentId.startsWith(prefix))
    ? selectedContentId
    : null
  const { loadEarlier, loadLater, recheck, retry, snapshot } = useSparseSourceWindow({
    active,
    fetchItem: library.getContentItem,
    pickedId: picked,
    startId: browse.startContentId,
  })
  const { items, status } = snapshot
  const bounds = getSparseBounds(items)
  const rootRef = useRef<HTMLDivElement>(null)
  const focusAfterRetry = useRef(false)
  const { labels } = browse
  const heading = getSequenceHeading(items[0], browse.heading)

  // After Retry the list replaces the alert and its button; keep keyboard focus in the list.
  useEffect(() => {
    if (status === 'ready' && focusAfterRetry.current) {
      focusAfterRetry.current = false
      rootRef.current
        ?.querySelector<HTMLElement>('button[data-library-slide-id][tabindex="0"]')
        ?.focus({ preventScroll: true })
    }
  }, [status])

  if ((status === 'loading' && !snapshot.retrying) || status === 'idle') {
    return (
      <p
        aria-busy="true"
        className="px-1 py-2 text-sm text-muted"
        data-library-state="loading"
        role="status"
      >
        Loading {labels.items}…
      </p>
    )
  }

  if (status === 'error' || status === 'missing' || status === 'loading') {
    return (
      <div
        aria-busy={status === 'loading' || undefined}
        className="flex flex-wrap items-center justify-between gap-2 rounded-compact border border-red/40 bg-red/10 px-2 py-1.5 text-xs font-bold text-red"
        data-library-state={status === 'loading' ? 'retrying' : status}
        role="alert"
      >
        <span>
          {status === 'missing'
            ? `This ${labels.item} could not be found: it may not be in the library, or the connection was slow or failed.`
            : `The ${labels.items} could not be loaded. Check the connection and try again.`}
        </span>
        <button
          aria-disabled={status === 'loading' || undefined}
          className="min-h-7 cursor-pointer rounded-compact border border-red/60 bg-surface px-2 text-red hover:bg-red/10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-saffron aria-disabled:cursor-progress aria-disabled:opacity-60"
          data-library-retry="true"
          onClick={
            status === 'loading'
              ? undefined
              : () => {
                  focusAfterRetry.current = true
                  retry()
                }
          }
          type="button"
        >
          {status === 'loading' ? 'Retrying…' : 'Retry'}
        </button>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col" ref={rootRef}>
      <LibrarySlideList
        after={
          <LibrarySequenceEdge
            check={snapshot.checked.later}
            direction="later"
            edgeNumber={bounds?.high ?? null}
            gap={snapshot.gap.later}
            labels={labels}
            onLoad={loadLater}
            onRecheck={() => recheck(1)}
            onRetry={retry}
            status={snapshot.later}
          />
        }
        ariaLabel={`${tabLabel}${heading ? `: ${heading}` : ''}`}
        before={
          <>
            {heading ? (
              <p
                className="px-1 pb-1 text-xs font-bold text-muted"
                data-library-sequence-heading="true"
              >
                {heading}
              </p>
            ) : null}
            <LibrarySequenceEdge
              check={snapshot.checked.earlier}
              direction="earlier"
              edgeNumber={bounds?.low ?? null}
              gap={snapshot.gap.earlier}
              labels={labels}
              onLoad={loadEarlier}
              onRecheck={() => recheck(-1)}
              onRetry={retry}
              status={snapshot.earlier}
              workName={heading}
            />
          </>
        }
        labelFor={sequenceSlideLabel}
        listKey={`sequence:${items[0] ? (parseSequentialContentId(items[0].id)?.prefix ?? '') : ''}`}
        onAirContentId={onAirContentId}
        onAirMark={onAirMark}
        onSelect={onSelect}
        selectedContentId={selectedContentId}
        slides={items}
      />
    </div>
  )
}

function sequenceSlideLabel(slide: { id: string; title: string }): string {
  const sequence = parseSequentialContentId(slide.id)

  return sequence ? String(sequence.number) : slide.title
}
