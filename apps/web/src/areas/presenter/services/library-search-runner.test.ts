import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { ContentItem } from '@wilayah/domain'

import { LibrarySearchRunner } from './library-search-runner'
import type { LibrarySearchHandlers } from './library-search-runner'
import type { PresenterSearchResult } from './presenter-search'

const debounceMs = 220

function result(id: string): PresenterSearchResult {
  return { item: { id, title: id } as ContentItem, matchedFields: ['title'] }
}

interface Deferred {
  reject: (reason?: unknown) => void
  resolve: (results: readonly PresenterSearchResult[]) => void
}

function setup(options: { loading?: boolean; scope?: 'quran' | 'hadith' } = {}) {
  const calls: Array<{ term: string; scope: string } & Deferred> = []
  const onAdd = vi.fn<(item: ContentItem) => void>()
  const onPresent = vi.fn<(item: ContentItem) => boolean | void>()
  const afterPresent = vi.fn()
  const search = vi.fn<LibrarySearchHandlers['search']>(
    (term, { scope }) =>
      new Promise((resolve, reject) => {
        calls.push({ reject, resolve, scope, term })
      }),
  )
  const runner = new LibrarySearchRunner(
    { afterPresent, onAdd, onPresent, search },
    { loading: options.loading ?? false, scope: options.scope ?? 'quran' },
  )
  const view = () => runner.getSnapshot().view
  const enter = (shift = false, composing = false) => runner.enter({ composing, shift })
  /** Types a term and lets its search answer with these ids. */
  const answer = async (term: string, ids: string[]) => {
    runner.setQuery(term)
    await vi.advanceTimersByTimeAsync(debounceMs)
    calls.at(-1)?.resolve(ids.map(result))
    await vi.advanceTimersByTimeAsync(0)
  }

  return { afterPresent, answer, calls, enter, onAdd, onPresent, runner, search, view }
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('searching', () => {
  it('searches once, after the debounce', async () => {
    const { calls, runner, search } = setup()

    runner.setQuery('noor')
    await vi.advanceTimersByTimeAsync(debounceMs - 1)
    expect(search).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(calls).toHaveLength(1)
    expect(search).toHaveBeenCalledWith('noor', { scope: 'quran' })
  })

  it('does not search again for a space at the end', async () => {
    const { answer, runner, search } = setup()

    await answer('noor', ['a', 'b'])
    runner.setQuery('noor ')
    await vi.advanceTimersByTimeAsync(debounceMs * 2)

    expect(search).toHaveBeenCalledTimes(1)
  })

  it('keeps the highlight when the search handler changes under it', async () => {
    const { answer, runner, search, view } = setup()

    await answer('noor', ['a', 'b', 'c'])
    runner.moveHighlight(1)
    runner.moveHighlight(1)
    runner.setHandlers({ onAdd: vi.fn(), onPresent: vi.fn(), search })
    await vi.advanceTimersByTimeAsync(debounceMs * 2)

    expect(search).toHaveBeenCalledTimes(1)
    expect(view().highlightedIndex).toBe(2)
  })

  it('ignores the arrows while the results are stale or the library is loading', async () => {
    const { answer, runner, view } = setup()

    await answer('noor', ['a', 'b', 'c'])
    runner.setQuery('noor light')
    runner.moveHighlight(1)
    expect(view().highlightedIndex).toBe(-1)
    runner.setQuery('noor')
    runner.setLoading(true)
    runner.moveHighlight(1)
    runner.setLoading(false)
    expect(view().highlightedIndex).toBe(0)
  })

  it('searches when the library finishes loading, not while it loads', async () => {
    const { calls, runner } = setup({ loading: true })

    runner.setQuery('2:255')
    await vi.advanceTimersByTimeAsync(debounceMs * 2)
    expect(calls).toHaveLength(0)
    expect(runner.getSnapshot().view.status).toBe('loading')
    runner.setLoading(false)
    await vi.advanceTimersByTimeAsync(debounceMs)
    expect(calls).toHaveLength(1)
  })
})

describe('Enter', () => {
  it('presents the highlighted result and clears the box', async () => {
    const { afterPresent, answer, enter, onPresent, runner } = setup()

    await answer('noor', ['a', 'b', 'c'])
    runner.moveHighlight(1)
    enter()

    expect(onPresent).toHaveBeenCalledWith(expect.objectContaining({ id: 'b' }))
    expect(runner.getSnapshot().state.query).toBe('')
    expect(afterPresent).toHaveBeenCalled()
  })

  it('keeps the search and the box when the item was only selected, so its reason can be read', async () => {
    const { afterPresent, answer, enter, onPresent, runner } = setup()

    onPresent.mockReturnValue(false)
    await answer('noor', ['a', 'b'])
    enter()

    expect(onPresent).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }))
    expect(runner.getSnapshot().state.query).toBe('noor')
    expect(afterPresent).not.toHaveBeenCalled()
  })

  it('adds with Shift+Enter and keeps the search', async () => {
    const { answer, enter, onAdd, onPresent, runner } = setup()

    await answer('noor', ['a', 'b'])
    enter(true)

    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }))
    expect(onPresent).not.toHaveBeenCalled()
    expect(runner.getSnapshot().state.query).toBe('noor')
  })

  it('does nothing for the Enter that confirms an IME candidate', async () => {
    const { answer, enter, onPresent } = setup()

    await answer('noor', ['a'])
    enter(false, true)

    expect(onPresent).not.toHaveBeenCalled()
  })

  it('waits for a free-text term, and presents nothing the operator has not seen', async () => {
    const { calls, enter, onPresent, runner } = setup()

    runner.setQuery('noor')
    enter()
    await vi.advanceTimersByTimeAsync(debounceMs)
    calls[0]?.resolve([result('a')])
    await vi.advanceTimersByTimeAsync(0)

    expect(onPresent).not.toHaveBeenCalled()
    expect(runner.getSnapshot().view.highlightedIndex).toBe(0)
    enter()
    expect(onPresent).toHaveBeenCalledTimes(1)
  })

  it('searches and presents a typed Quran reference', async () => {
    const { calls, enter, onPresent, runner } = setup()

    runner.setQuery('2:255')
    enter()
    expect(calls).toHaveLength(1)
    calls[0]?.resolve([result('quran:2:255')])
    await vi.advanceTimersByTimeAsync(0)

    expect(onPresent).toHaveBeenCalledWith(expect.objectContaining({ id: 'quran:2:255' }))
  })

  it('adds the first hit for Shift+Enter on a typed reference', async () => {
    const { calls, enter, onAdd, onPresent, runner } = setup()

    runner.setQuery('2:255')
    enter(true)
    calls[0]?.resolve([result('quran:2:255'), result('quran:2:256')])
    await vi.advanceTimersByTimeAsync(0)

    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ id: 'quran:2:255' }))
    expect(onPresent).not.toHaveBeenCalled()
  })

  it('acts once for a double Enter on a typed reference', async () => {
    const { calls, enter, onPresent, runner } = setup()

    runner.setQuery('2:255')
    enter()
    enter()
    expect(calls).toHaveLength(1)
    calls[0]?.resolve([result('quran:2:255')])
    await vi.advanceTimersByTimeAsync(0)

    expect(onPresent).toHaveBeenCalledTimes(1)
  })

  it('drops the Enter when the box moved on while the search ran', async () => {
    const { calls, enter, onPresent, runner } = setup()

    runner.setQuery('2:255')
    enter()
    runner.setQuery('2:256')
    calls[0]?.resolve([result('quran:2:255')])
    await vi.advanceTimersByTimeAsync(0)

    expect(onPresent).not.toHaveBeenCalled()
  })

  it('drops the Enter when the tab changed while the search ran', async () => {
    const { calls, enter, onPresent, runner } = setup()

    runner.setQuery('2:255')
    enter()
    runner.setScope('hadith')
    calls[0]?.resolve([result('quran:2:255')])
    await vi.advanceTimersByTimeAsync(0)

    expect(onPresent).not.toHaveBeenCalled()
    expect(runner.getSnapshot().view.results).toEqual([])
  })

  it('lets Esc cancel an Enter whose search never settles, and the next Enter work', async () => {
    const { calls, enter, onPresent, runner } = setup()

    runner.setQuery('2:255')
    enter()
    runner.clear()
    runner.setQuery('2:255')
    enter()

    expect(calls).toHaveLength(2)
    calls[1]?.resolve([result('quran:2:255')])
    await vi.advanceTimersByTimeAsync(0)
    expect(onPresent).toHaveBeenCalledTimes(1)

    // The first search finally answering must not act as well.
    calls[0]?.resolve([result('quran:2:255')])
    await vi.advanceTimersByTimeAsync(0)
    expect(onPresent).toHaveBeenCalledTimes(1)
  })

  it('does not act for a retyped term when the earlier Enter finally answers', async () => {
    const { calls, enter, onPresent, runner } = setup()

    runner.setQuery('2:255')
    enter()
    runner.setQuery('2:25')
    runner.setQuery('2:255')
    calls[0]?.resolve([result('quran:2:255')])
    await vi.advanceTimersByTimeAsync(0)

    expect(onPresent).not.toHaveBeenCalled()
  })

  it('retries a rejected free-text search without presenting, and shows the error first', async () => {
    const { calls, enter, onPresent, runner, view } = setup()

    runner.setQuery('noor')
    await vi.advanceTimersByTimeAsync(debounceMs)
    calls[0]?.reject(new Error('offline'))
    await vi.advanceTimersByTimeAsync(0)
    expect(view().status).toBe('error')

    enter()
    expect(calls).toHaveLength(2)
    calls[1]?.resolve([result('a')])
    await vi.advanceTimersByTimeAsync(0)

    expect(onPresent).not.toHaveBeenCalled()
    expect(view().status).toBe('ready')
    expect(view().highlightedIndex).toBe(0)
  })

  it('says Loading and waits while the library loads', () => {
    const { calls, enter, onPresent, runner, view } = setup({ loading: true })

    runner.setQuery('2:255')
    enter()

    expect(view().status).toBe('loading')
    expect(calls).toHaveLength(0)
    expect(onPresent).not.toHaveBeenCalled()
  })
})
