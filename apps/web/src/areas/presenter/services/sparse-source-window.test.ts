import { describe, expect, it } from 'vitest'

import type { ContentItem } from '@wilayah/domain'

import { SparseSourceWindow, settleSparsePage } from './sparse-source-window'

const prefix = 'hadith:thaqalayn:al-kafi:volume:1:book:2:chapter:1:hadith:'
const idOf = (number: number) => `${prefix}${number}`

function item(number: number): ContentItem {
  return {
    createdAt: '2026-01-01T00:00:00.000Z',
    id: idOf(number),
    kind: 'hadith',
    moderationState: 'approved',
    segments: [],
    source: { label: 'Al-Kafi', sourceKind: 'thaqalayn' },
    tags: [],
    title: `Hadith ${number}`,
    updatedAt: '2026-01-01T00:00:00.000Z',
  } as unknown as ContentItem
}

/** A corpus with hadith 1 to `count`; ids outside it are missing, ids in `broken` throw. */
function corpus(count: number, broken: readonly number[] = []) {
  const failing = new Set(broken.map(idOf))
  const calls: string[] = []
  const state = { failing }
  const fetchItem = (contentId: string): Promise<ContentItem | null> => {
    calls.push(contentId)

    if (state.failing.has(contentId)) {
      return Promise.reject(new Error('offline'))
    }

    const number = Number(contentId.slice(prefix.length))

    return Promise.resolve(number >= 1 && number <= count ? item(number) : null)
  }

  return { calls, fetchItem, state }
}

const numbers = (window: SparseSourceWindow) =>
  window.getSnapshot().items.map((entry) => Number(entry.id.slice(prefix.length)))

async function settled(window: SparseSourceWindow) {
  await new Promise((resolve) => setTimeout(resolve, 0))

  return window.getSnapshot()
}

describe('settleSparsePage', () => {
  it('keeps items up to the first one that did not load and says why it stopped', () => {
    expect(settleSparsePage([item(1), item(2)])).toMatchObject({ edge: 'idle' })
    expect(settleSparsePage([item(1), 'missing', item(3)])).toMatchObject({
      edge: 'ended',
      items: [item(1)],
    })
    expect(settleSparsePage([item(1), 'error', item(3)])).toMatchObject({
      edge: 'error',
      items: [item(1)],
    })
    expect(settleSparsePage(['error'])).toEqual({ edge: 'error', items: [] })
  })
})

describe('SparseSourceWindow', () => {
  it('opens around the pick with its neighbours in order and says it is loading first', async () => {
    const source = corpus(40)
    const window = new SparseSourceWindow(source.fetchItem, { openRadius: 3 })

    window.open(idOf(20))
    expect(window.getSnapshot()).toMatchObject({ items: [], status: 'loading' })

    const snapshot = await settled(window)

    expect(numbers(window)).toEqual([17, 18, 19, 20, 21, 22, 23])
    expect(snapshot).toMatchObject({ earlier: 'idle', later: 'idle', status: 'ready' })
  })

  it('reports the start of the source instead of listing nothing before hadith 1', async () => {
    const window = new SparseSourceWindow(corpus(40).fetchItem, { openRadius: 3 })

    window.open(idOf(2))
    await settled(window)

    expect(numbers(window)).toEqual([1, 2, 3, 4, 5])
    expect(window.getSnapshot().earlier).toBe('ended')
    expect(window.getSnapshot().later).toBe('idle')
  })

  it('pages later and earlier, keeping the list contiguous', async () => {
    const window = new SparseSourceWindow(corpus(40).fetchItem, {
      openRadius: 2,
      pageSize: 3,
    })

    window.open(idOf(20))
    await settled(window)
    window.loadLater()
    expect(window.getSnapshot().later).toBe('loading')
    await settled(window)
    window.loadEarlier()
    await settled(window)

    expect(numbers(window)).toEqual([15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25])
  })

  it('ends at the last hadith after a short page and never fetches past it again', async () => {
    const source = corpus(9)
    const window = new SparseSourceWindow(source.fetchItem, {
      openRadius: 2,
      pageSize: 5,
    })

    window.open(idOf(7))
    await settled(window)
    window.loadLater()
    await settled(window)

    expect(numbers(window)).toEqual([5, 6, 7, 8, 9])
    expect(window.getSnapshot().later).toBe('ended')

    const callsBefore = source.calls.length

    window.loadLater()
    await settled(window)
    expect(source.calls).toHaveLength(callsBefore)
  })

  it('can check again past an end', async () => {
    const source = corpus(9)
    const window = new SparseSourceWindow(source.fetchItem, { openRadius: 2 })

    window.open(idOf(8))
    await settled(window)
    expect(window.getSnapshot().later).toBe('ended')

    const callsBefore = source.calls.length

    window.recheck(1)
    await settled(window)
    expect(source.calls.length).toBeGreaterThan(callsBefore)
  })

  it('shows a failed page as an error with the items before it, and retry fills it in', async () => {
    const source = corpus(40, [24])
    const window = new SparseSourceWindow(source.fetchItem, {
      openRadius: 2,
      pageSize: 5,
    })

    window.open(idOf(20))
    await settled(window)
    window.loadLater()
    await settled(window)

    expect(numbers(window)).toEqual([18, 19, 20, 21, 22, 23])
    expect(window.getSnapshot().later).toBe('error')

    source.state.failing.clear()
    window.retry()
    await settled(window)

    expect(numbers(window)).toEqual([18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28])
    expect(window.getSnapshot().later).toBe('idle')
  })

  it('reports a pick that cannot load as an error, never an empty list', async () => {
    const source = corpus(40, [20])
    const window = new SparseSourceWindow(source.fetchItem)

    window.open(idOf(20))
    await settled(window)

    expect(window.getSnapshot()).toMatchObject({ items: [], status: 'error' })

    source.state.failing.clear()
    window.retry()
    await settled(window)

    expect(window.getSnapshot().status).toBe('ready')
  })

  it('reports a pick that does not exist as missing', async () => {
    const window = new SparseSourceWindow(corpus(9).fetchItem)

    window.open(idOf(50))
    await settled(window)

    expect(window.getSnapshot()).toMatchObject({ items: [], status: 'missing' })
  })

  it('leaves the window alone for a pick inside it', async () => {
    const source = corpus(40)
    const window = new SparseSourceWindow(source.fetchItem, { openRadius: 3 })

    window.open(idOf(20))
    await settled(window)

    const callsBefore = source.calls.length
    const itemsBefore = window.getSnapshot().items

    window.follow(idOf(22))
    await settled(window)

    expect(source.calls).toHaveLength(callsBefore)
    expect(window.getSnapshot().items).toBe(itemsBefore)
  })

  it('grows by a page for a pick just past an edge and reopens for a far one', async () => {
    const window = new SparseSourceWindow(corpus(80).fetchItem, {
      openRadius: 2,
      pageSize: 3,
    })

    window.open(idOf(20))
    await settled(window)
    window.follow(idOf(23))
    await settled(window)
    expect(numbers(window)).toEqual([18, 19, 20, 21, 22, 23, 24, 25])

    window.follow(idOf(60))
    await settled(window)
    expect(numbers(window)).toEqual([58, 59, 60, 61, 62])
    expect(window.getSnapshot().anchorId).toBe(idOf(60))
  })

  it('drops the answer of a window the operator has already left', async () => {
    const window = new SparseSourceWindow(corpus(80).fetchItem, { openRadius: 1 })

    window.open(idOf(20))
    window.open(idOf(50))
    await settled(window)

    expect(numbers(window)).toEqual([49, 50, 51])
  })

  it('does not restart a pick that is still loading or has failed', async () => {
    const source = corpus(40, [20])
    const window = new SparseSourceWindow(source.fetchItem)

    window.open(idOf(20))
    window.follow(idOf(20))
    await settled(window)

    const callsBefore = source.calls.length

    window.follow(idOf(20))
    await settled(window)

    expect(source.calls).toHaveLength(callsBefore)
    expect(window.getSnapshot().status).toBe('error')
  })

  it('opens only when asked and keeps its place once open', async () => {
    const source = corpus(40)
    const window = new SparseSourceWindow(source.fetchItem, { openRadius: 1 })

    expect(window.getSnapshot().status).toBe('idle')
    window.ensureOpen(idOf(1))
    await settled(window)
    window.ensureOpen(idOf(30))
    await settled(window)

    expect(numbers(window)).toEqual([1, 2])
  })

  it('tells subscribers when it changes', async () => {
    const window = new SparseSourceWindow(corpus(40).fetchItem, { openRadius: 1 })
    let notified = 0
    const unsubscribe = window.subscribe(() => {
      notified += 1
    })

    window.open(idOf(5))
    await settled(window)
    unsubscribe()
    window.open(idOf(9))
    await settled(window)

    expect(notified).toBe(2)
  })
})
