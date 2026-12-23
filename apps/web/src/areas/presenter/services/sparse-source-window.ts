import type { ContentItem } from '@wilayah/domain'

import {
  formatSequentialContentId,
  parseSequentialContentId,
} from './sequential-content-id'
import type { SequentialContentId } from './sequential-content-id'

export type SparseEdgeStatus = 'idle' | 'loading' | 'ended' | 'error'
export type SparseWindowStatus = 'idle' | 'loading' | 'ready' | 'missing' | 'error'

/** What asking again at an end found: the one next item, or nothing. */
export interface SparseEdgeCheck {
  number: number
  result: 'found' | 'none'
}

export interface SparseWindowSnapshot {
  anchorId: string | null
  checked: { earlier: SparseEdgeCheck | null; later: SparseEdgeCheck | null }
  earlier: SparseEdgeStatus
  /** True when items loaded beyond the stop, so it is a gap and not the end of the source. */
  gap: { earlier: boolean; later: boolean }
  /** Contiguous, in source order. A gap is never papered over: the edge says why it stopped. */
  items: readonly ContentItem[]
  later: SparseEdgeStatus
  /** The opening fetch is being retried, so its error stays on screen. */
  retrying: boolean
  status: SparseWindowStatus
}

export type FetchSparseItem = (contentId: string) => Promise<ContentItem | null>

type Outcome = ContentItem | 'missing' | 'error'

export interface SparseSourceWindowOptions {
  openRadius?: number
  pageSize?: number
}

const idleSnapshot: SparseWindowSnapshot = {
  anchorId: null,
  checked: { earlier: null, later: null },
  earlier: 'idle',
  gap: { earlier: false, later: false },
  items: [],
  later: 'idle',
  retrying: false,
  status: 'idle',
}

/**
 * Items up to the first one that did not load, and why it stopped: `missing` ends the source
 * in that direction (best answer: a slow cloud fetch reads the same), `error` is a failure
 * the operator can retry. The run stays contiguous, so items that loaded after the first
 * stop are dropped, and `gap` records that they existed. Outcomes are nearest first.
 */
export function settleSparsePage(outcomes: readonly Outcome[]): {
  edge: SparseEdgeStatus
  gap: boolean
  items: readonly ContentItem[]
} {
  const items: ContentItem[] = []

  for (const [index, outcome] of outcomes.entries()) {
    if (outcome === 'missing' || outcome === 'error') {
      return {
        edge: outcome === 'missing' ? 'ended' : 'error',
        gap: outcomes.slice(index + 1).some((later) => typeof later === 'object'),
        items,
      }
    }

    items.push(outcome)
  }

  return { edge: 'idle', gap: false, items }
}

export function getSparseBounds(
  items: readonly ContentItem[],
): { high: number; low: number } | null {
  const numbers = items
    .map((item) => parseSequentialContentId(item.id)?.number)
    .filter((value): value is number => value !== undefined)

  return numbers.length > 0
    ? { high: Math.max(...numbers), low: Math.min(...numbers) }
    : null
}

function withEdge(
  snapshot: SparseWindowSnapshot,
  direction: 1 | -1,
  edge: SparseEdgeStatus,
): SparseWindowSnapshot {
  return direction === -1 ? { ...snapshot, earlier: edge } : { ...snapshot, later: edge }
}

/**
 * The Library's window onto a source that is fetched one item at a time (hadith, duas), so a
 * long work never shows part of itself as the whole. It keeps one contiguous run of numbered
 * items, grows it in either direction on request, and reports loading, end and error per
 * edge. The fetch is injected so the rules run without a corpus or a DOM.
 */
export class SparseSourceWindow {
  private readonly listeners = new Set<() => void>()
  private readonly openRadius: number
  private readonly pageSize: number
  private generation = 0
  private sequence: SequentialContentId | null = null
  private snapshot: SparseWindowSnapshot = idleSnapshot

  private fetchItem: FetchSparseItem

  constructor(fetchItem: FetchSparseItem, options: SparseSourceWindowOptions = {}) {
    this.fetchItem = fetchItem
    this.openRadius = options.openRadius ?? 4
    this.pageSize = options.pageSize ?? 10
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)

    return () => {
      this.listeners.delete(listener)
    }
  }

  setFetch(fetchItem: FetchSparseItem): void {
    this.fetchItem = fetchItem
  }

  readonly getSnapshot = (): SparseWindowSnapshot => this.snapshot

  /** Opens the window if nothing has opened it yet. A later pick moves it with `follow`. */
  ensureOpen(contentId: string): void {
    if (this.snapshot.status === 'idle') {
      this.open(contentId)
    }
  }

  /**
   * Keeps the pick in the window: nothing moves while it is inside, the window grows by a
   * page when the pick lies just beyond an edge, and anything else opens a fresh window.
   */
  follow(contentId: string): void {
    const sequence = parseSequentialContentId(contentId)
    const bounds = this.getBounds()
    const { anchorId, status } = this.snapshot

    if (!sequence) {
      return
    }

    // The same pick that is loading or failed waits for Retry, so a re-render never loops.
    if (anchorId === contentId && status !== 'ready' && status !== 'idle') {
      return
    }

    if (!bounds || !this.sequence || this.sequence.prefix !== sequence.prefix) {
      this.open(contentId)
      return
    }

    if (sequence.number >= bounds.low && sequence.number <= bounds.high) {
      return
    }

    if (sequence.number === bounds.low - 1 && this.snapshot.earlier !== 'ended') {
      this.loadEarlier()
    } else if (sequence.number === bounds.high + 1 && this.snapshot.later !== 'ended') {
      this.loadLater()
    } else {
      this.open(contentId)
    }
  }

  open(contentId: string, retrying = false): void {
    const sequence = parseSequentialContentId(contentId)

    this.generation += 1

    if (!sequence) {
      this.sequence = null
      this.publish({ ...idleSnapshot, status: 'missing' })
      return
    }

    const generation = this.generation

    this.sequence = sequence
    this.publish({ ...idleSnapshot, anchorId: contentId, retrying, status: 'loading' })
    void this.loadAround(sequence, contentId, generation)
  }

  loadEarlier(): void {
    void this.loadPage(-1, false)
  }

  loadLater(): void {
    void this.loadPage(1, false)
  }

  /**
   * Asks again for just the one item past an end, and records what it found. The corpus
   * reports a failed cloud fetch and a missing item the same way (nothing), so an end is a
   * best answer the operator can double-check.
   */
  recheck(direction: 1 | -1): void {
    void this.loadPage(direction, true)
  }

  /** Tries again whatever failed: the opening fetch, or either edge that is in error. */
  retry(): void {
    const { anchorId, earlier, later, status } = this.snapshot

    if ((status === 'error' || status === 'missing') && anchorId) {
      this.open(anchorId, true)
      return
    }

    if (earlier === 'error') {
      this.loadEarlier()
    }

    if (later === 'error') {
      this.loadLater()
    }
  }

  private async loadAround(
    sequence: SequentialContentId,
    anchorId: string,
    generation: number,
  ): Promise<void> {
    const [anchor, earlier, later] = await Promise.all([
      this.fetchOutcome(anchorId),
      this.fetchRange(sequence, sequence.number - 1, -1, this.openRadius),
      this.fetchRange(sequence, sequence.number + 1, 1, this.openRadius),
    ])

    if (generation !== this.generation) {
      return
    }

    if (anchor === 'missing' || anchor === 'error') {
      this.publish({
        ...this.snapshot,
        status: anchor === 'missing' ? 'missing' : 'error',
      })
      return
    }

    const before = settleSparsePage(earlier)
    const after = settleSparsePage(later)

    this.publish({
      ...idleSnapshot,
      anchorId,
      earlier: before.edge,
      gap: { earlier: before.gap, later: after.gap },
      items: [...[...before.items].reverse(), anchor, ...after.items],
      later: after.edge,
      status: 'ready',
    })
  }

  private async loadPage(direction: 1 | -1, recheck: boolean): Promise<void> {
    const edge = direction === -1 ? this.snapshot.earlier : this.snapshot.later
    const bounds = this.getBounds()

    if (
      !bounds ||
      !this.sequence ||
      edge === 'loading' ||
      (edge === 'ended' && !recheck)
    ) {
      return
    }

    const generation = this.generation
    const sequence = this.sequence
    const start = direction === -1 ? bounds.low - 1 : bounds.high + 1

    this.publish({
      ...withEdge(this.snapshot, direction, 'loading'),
      checked: {
        ...this.snapshot.checked,
        [direction === -1 ? 'earlier' : 'later']: null,
      },
    })

    const settled = settleSparsePage(
      await this.fetchRange(sequence, start, direction, recheck ? 1 : this.pageSize),
    )

    if (generation !== this.generation) {
      return
    }

    const key = direction === -1 ? 'earlier' : 'later'
    const check: SparseEdgeCheck | null = recheck
      ? settled.items.length > 0
        ? { number: start, result: 'found' }
        : settled.edge === 'ended'
          ? { number: start, result: 'none' }
          : null
      : null

    this.publish({
      ...withEdge(this.snapshot, direction, settled.edge),
      checked: { ...this.snapshot.checked, [key]: check },
      gap: { ...this.snapshot.gap, [key]: settled.gap },
      items:
        direction === -1
          ? [...[...settled.items].reverse(), ...this.snapshot.items]
          : [...this.snapshot.items, ...settled.items],
    })
  }

  private fetchRange(
    sequence: SequentialContentId,
    start: number,
    direction: 1 | -1,
    count: number,
  ): Promise<Outcome[]> {
    return Promise.all(
      Array.from({ length: count }, (_, index) => {
        const id = formatSequentialContentId(sequence, start + index * direction)

        return id ? this.fetchOutcome(id) : Promise.resolve<Outcome>('missing')
      }),
    )
  }

  private async fetchOutcome(contentId: string): Promise<Outcome> {
    try {
      return (await this.fetchItem(contentId)) ?? 'missing'
    } catch {
      return 'error'
    }
  }

  private getBounds(): { high: number; low: number } | null {
    return getSparseBounds(this.snapshot.items)
  }

  private publish(snapshot: SparseWindowSnapshot): void {
    this.snapshot = snapshot

    for (const listener of [...this.listeners]) {
      listener()
    }
  }
}
