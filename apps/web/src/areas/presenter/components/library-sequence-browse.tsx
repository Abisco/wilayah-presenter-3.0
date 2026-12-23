import type { LibraryBrowse } from '../services'
import { parseSequentialContentId } from '../services'
import { useSparseSourceWindow } from '../hooks'
import type { PhaseOneContentLibrary } from '../hooks'
import type { LibraryBrowseProps } from './library-browse-types'
import { LibrarySequenceEdge } from './library-sequence-edge'
import { LibrarySlideList } from './library-slide-list'

type SequenceBrowse = Extract<LibraryBrowse, { kind: 'sequence' }>

export interface LibrarySequenceBrowseProps extends LibraryBrowseProps {
  active: boolean
  browse: SequenceBrowse
  library: Pick<PhaseOneContentLibrary, 'getContentItem'>
  tabLabel: string
}

/**
 * A tab whose content is fetched an item at a time, such as hadith. It lists the numbered
 * neighbours of the pick with paging both ways, and says when it is loading, failed or at the
 * end, so a long work never looks complete when it is not.
 */
export function LibrarySequenceBrowse({
  active,
  browse,
  library,
  onAirContentId,
  onAirMark,
  onSelect,
  selectedContentId,
  tabLabel,
}: LibrarySequenceBrowseProps) {
  const picked = selectedContentId.startsWith(browse.idPrefix) ? selectedContentId : null
  const { loadEarlier, loadLater, recheck, retry, snapshot } = useSparseSourceWindow({
    active,
    fetchItem: library.getContentItem,
    pickedId: picked,
    startId: browse.startContentId,
  })
  const { items, status } = snapshot
  const heading = items[0]?.source.workSecondaryLabel ?? items[0]?.source.workLabel

  if (status === 'loading' || status === 'idle') {
    return (
      <p
        aria-busy="true"
        className="px-1 py-2 text-sm text-muted"
        data-library-state="loading"
        role="status"
      >
        Loading {browse.itemLabel}…
      </p>
    )
  }

  if (status === 'error' || status === 'missing') {
    return (
      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-compact border border-red/40 bg-red/10 px-2 py-1.5 text-xs font-bold text-red"
        data-library-state={status}
        role="alert"
      >
        <span>
          {status === 'missing'
            ? `This ${browse.itemLabel} is not in the library.`
            : `The ${browse.itemLabel} could not be loaded. Check the connection and try again.`}
        </span>
        <button
          className="min-h-7 cursor-pointer rounded-compact border border-red/60 bg-surface px-2 text-red hover:bg-red/10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-saffron"
          data-library-retry="true"
          onClick={retry}
          type="button"
        >
          Retry
        </button>
      </div>
    )
  }

  return (
    <LibrarySlideList
      after={
        <LibrarySequenceEdge
          direction="later"
          itemLabel={browse.itemLabel}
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
            direction="earlier"
            itemLabel={browse.itemLabel}
            onLoad={loadEarlier}
            onRecheck={() => recheck(-1)}
            onRetry={retry}
            status={snapshot.earlier}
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
  )
}

function sequenceSlideLabel(slide: { id: string; title: string }): string {
  const sequence = parseSequentialContentId(slide.id)

  return sequence ? String(sequence.number) : slide.title
}
