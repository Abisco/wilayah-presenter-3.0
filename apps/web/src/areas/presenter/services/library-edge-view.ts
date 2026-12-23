import type { SparseEdgeCheck, SparseEdgeStatus } from './sparse-source-window'

export interface LibraryEdgeViewInput {
  check: SparseEdgeCheck | null
  direction: 'earlier' | 'later'
  edgeNumber: number | null
  gap: boolean
  itemLabel: string
  status: SparseEdgeStatus
}

export interface LibraryEdgeView {
  action: 'load' | 'recheck' | 'retry'
  busy: boolean
  buttonLabel: string
  message: string | null
  tone: 'alert' | 'status' | null
}

/** What one end of a paged list says and offers. The button is in every state, so focus is never dropped. */
export function getLibraryEdgeView(input: LibraryEdgeViewInput): LibraryEdgeView {
  const { check, direction, edgeNumber, gap, itemLabel, status } = input
  const side = direction === 'earlier' ? 'before' : 'after'
  const reached = direction === 'earlier' ? 'start' : 'end'
  const anchor = edgeNumber === null ? '' : ` ${edgeNumber}`

  if (status === 'loading') {
    return {
      action: 'load',
      busy: true,
      buttonLabel: 'Loading…',
      message: `Loading ${direction} ${itemLabel}…`,
      tone: 'status',
    }
  }

  if (status === 'error') {
    return {
      action: 'retry',
      busy: false,
      buttonLabel: 'Retry',
      message: `Could not load ${direction} ${itemLabel}.`,
      tone: 'alert',
    }
  }

  if (status === 'ended') {
    const base = gap
      ? `Nothing came back ${side} ${itemLabel}${anchor}, but later ones did, so this is a gap or a slow connection, not the ${reached} of the chapter.`
      : `Nothing found ${side} ${itemLabel}${anchor}. This may be the ${reached} of the chapter, or a slow or failed connection.`

    return {
      action: 'recheck',
      busy: false,
      buttonLabel: 'Check again',
      message:
        check?.result === 'none'
          ? `${base} Checked again: no ${itemLabel} ${check.number} either.`
          : base,
      tone: null,
    }
  }

  return {
    action: 'load',
    busy: false,
    buttonLabel: `Load ${direction} ${itemLabel}`,
    message: check?.result === 'found' ? `Found ${itemLabel} ${check.number}.` : null,
    tone: check?.result === 'found' ? 'status' : null,
  }
}
