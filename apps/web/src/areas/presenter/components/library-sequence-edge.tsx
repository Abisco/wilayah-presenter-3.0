import type { SparseEdgeStatus } from '../services'

export interface LibrarySequenceEdgeProps {
  direction: 'earlier' | 'later'
  itemLabel: string
  onLoad: () => void
  onRecheck: () => void
  onRetry: () => void
  status: SparseEdgeStatus
}

const buttonClass =
  'min-h-7 w-full cursor-pointer rounded-compact border border-line bg-surface px-2 text-xs font-bold text-muted hover:border-saffron hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-saffron'

/** One end of a paged list: the button to load more, or why there is no more. Never silent. */
export function LibrarySequenceEdge({
  direction,
  itemLabel,
  onLoad,
  onRecheck,
  onRetry,
  status,
}: LibrarySequenceEdgeProps) {
  const end = direction === 'earlier' ? 'start' : 'end'

  if (status === 'ended') {
    return (
      <div
        className="flex items-center justify-between gap-2 px-1 py-1.5 text-xs text-muted"
        data-library-edge={direction}
        data-library-edge-state="ended"
      >
        <span>{`No ${direction} ${itemLabel} found: this looks like the ${end} of the chapter.`}</span>
        <button
          className={buttonClass + ' !w-auto shrink-0'}
          onClick={onRecheck}
          type="button"
        >
          Check again
        </button>
      </div>
    )
  }

  if (status === 'loading') {
    return (
      <p
        aria-busy="true"
        className="px-1 py-1.5 text-xs text-muted"
        data-library-edge={direction}
        data-library-edge-state="loading"
        role="status"
      >
        {`Loading ${direction} ${itemLabel}…`}
      </p>
    )
  }

  if (status === 'error') {
    return (
      <div
        className="my-1 flex flex-wrap items-center justify-between gap-2 rounded-compact border border-red/40 bg-red/10 px-2 py-1.5 text-xs font-bold text-red"
        data-library-edge={direction}
        data-library-edge-state="error"
        role="alert"
      >
        <span>{`Could not load ${direction} ${itemLabel}.`}</span>
        <button
          className={buttonClass}
          data-library-retry="true"
          onClick={onRetry}
          type="button"
        >
          Retry
        </button>
      </div>
    )
  }

  return (
    <div className="py-1" data-library-edge={direction} data-library-edge-state="idle">
      <button className={buttonClass} onClick={onLoad} type="button">
        {`Load ${direction} ${itemLabel}`}
      </button>
    </div>
  )
}
