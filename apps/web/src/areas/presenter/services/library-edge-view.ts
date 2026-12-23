import type { SparseEdgeCheck, SparseEdgeStatus } from './sparse-source-window'

/** What a paged list calls its rows, as one, as many and as the whole an end belongs to. */
export interface SequenceLabels {
  item: string
  items: string
  whole: string
}

export interface LibraryEdgeViewInput {
  check: SparseEdgeCheck | null
  direction: 'earlier' | 'later'
  edgeNumber: number | null
  gap: boolean
  labels: SequenceLabels
  status: SparseEdgeStatus
  /** What the list is of, such as the work's heading, for "Start of …". Empty when unknown. */
  workName?: string
}

export interface LibraryEdgeView {
  action: 'load' | 'none' | 'recheck' | 'retry'
  busy: boolean
  buttonLabel: string
  message: string | null
  tone: 'alert' | 'status' | null
}

/** What one end of a paged list says and offers. The button is in every state, so focus is never dropped. */
export function getLibraryEdgeView(input: LibraryEdgeViewInput): LibraryEdgeView {
  const { check, direction, edgeNumber, gap, labels, status, workName = '' } = input
  const side = direction === 'earlier' ? 'before' : 'after'
  const reached = direction === 'earlier' ? 'start' : 'end'
  const anchor = edgeNumber === null ? '' : ` ${edgeNumber}`

  if (
    direction === 'earlier' &&
    edgeNumber === 1 &&
    (status === 'idle' || status === 'ended')
  ) {
    return {
      action: 'none',
      busy: false,
      buttonLabel: `Start of ${workName || `the ${labels.whole}`}`,
      message: null,
      tone: null,
    }
  }

  if (status === 'loading') {
    return {
      action: 'load',
      busy: true,
      buttonLabel: 'Loading…',
      message: `Loading ${direction} ${labels.items}…`,
      tone: 'status',
    }
  }

  if (status === 'error') {
    return {
      action: 'retry',
      busy: false,
      buttonLabel: 'Retry',
      message: `Could not load ${direction} ${labels.items}.`,
      tone: 'alert',
    }
  }

  if (status === 'ended') {
    const base = gap
      ? `Nothing came back ${side} ${labels.item}${anchor}, but later ones did, so this is a gap or a slow connection, not the ${reached} of the ${labels.whole}.`
      : `Nothing found ${side} ${labels.item}${anchor}. This may be the ${reached} of the ${labels.whole}, or a slow or failed connection.`

    return {
      action: 'recheck',
      busy: false,
      buttonLabel: 'Check again',
      message:
        check?.result === 'none'
          ? `${base} Checked again: no ${labels.item} ${check.number} either.`
          : base,
      tone: null,
    }
  }

  return {
    action: 'load',
    busy: false,
    buttonLabel: `Load ${direction} ${labels.items}`,
    message: check?.result === 'found' ? `Found ${labels.item} ${check.number}.` : null,
    tone: check?.result === 'found' ? 'status' : null,
  }
}
