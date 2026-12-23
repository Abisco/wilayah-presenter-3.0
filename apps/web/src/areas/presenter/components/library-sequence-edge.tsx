import { getLibraryEdgeView } from '../services'
import type { SequenceLabels, SparseEdgeCheck, SparseEdgeStatus } from '../services'

export interface LibrarySequenceEdgeProps {
  check: SparseEdgeCheck | null
  direction: 'earlier' | 'later'
  edgeNumber: number | null
  gap: boolean
  labels: SequenceLabels
  onLoad: () => void
  onRecheck: () => void
  onRetry: () => void
  status: SparseEdgeStatus
  workName?: string
}

const buttonClass =
  'min-h-7 shrink-0 cursor-pointer rounded-compact border border-line bg-surface px-2 text-xs font-bold text-muted hover:border-saffron hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-saffron aria-disabled:cursor-progress aria-disabled:opacity-60'

/**
 * One end of a paged list: why it stops and the one button that moves it on. The button stays
 * mounted and focusable through loading (it only says busy), so pressing it with the keyboard
 * never drops focus to the page, where the next Enter would put the selection on air.
 */
export function LibrarySequenceEdge({
  check,
  direction,
  edgeNumber,
  gap,
  labels,
  onLoad,
  onRecheck,
  onRetry,
  status,
  workName,
}: LibrarySequenceEdgeProps) {
  const view = getLibraryEdgeView({
    check,
    direction,
    edgeNumber,
    gap,
    labels,
    status,
    ...(workName ? { workName } : {}),
  })
  const inert = view.busy || view.action === 'none'
  const onClick = inert
    ? undefined
    : view.action === 'recheck'
      ? onRecheck
      : view.action === 'retry'
        ? onRetry
        : onLoad

  return (
    <div
      aria-busy={view.busy || undefined}
      className="flex flex-wrap items-center justify-between gap-2 px-1 py-1.5 text-xs text-muted"
      data-library-edge={direction}
      data-library-edge-state={status}
    >
      {view.message ? (
        <span
          className={view.tone === 'alert' ? 'font-bold text-red' : undefined}
          role={view.tone ?? undefined}
        >
          {view.message}
        </span>
      ) : null}
      <button
        aria-disabled={inert || undefined}
        className={buttonClass + (view.message ? '' : ' w-full')}
        data-library-edge-button={view.action}
        data-library-retry={view.action === 'retry' ? 'true' : undefined}
        onClick={onClick}
        type="button"
      >
        {view.buttonLabel}
      </button>
    </div>
  )
}
