import { describe, expect, it } from 'vitest'

import type { ContentItem } from '@wilayah/domain'

import {
  clampLibraryHighlight,
  createLibrarySearchState,
  decideLibraryEnter,
  deriveLibrarySearchView,
  librarySearchReducer,
} from './library-search-state'
import type { LibrarySearchAction, LibrarySearchState } from './library-search-state'
import type { PresenterSearchResult, PresenterSearchScope } from './presenter-search'

function result(id: string): PresenterSearchResult {
  return { item: { id, title: id } as ContentItem, matchedFields: ['title'] }
}

function run(
  actions: readonly LibrarySearchAction[],
  scope: PresenterSearchScope = 'quran',
): LibrarySearchState {
  return actions.reduce(librarySearchReducer, createLibrarySearchState(scope))
}

function landed(
  term: string,
  ids: readonly string[],
  scope: PresenterSearchScope = 'quran',
): LibrarySearchAction {
  return { results: ids.map(result), scope, term, type: 'results-landed' }
}

const typed = (query: string): LibrarySearchAction => ({ query, type: 'query-changed' })
const down: LibrarySearchAction = {
  direction: 1,
  loading: false,
  type: 'highlight-moved',
}
const enter = (
  state: LibrarySearchState,
  extra: { actPending?: boolean; composing?: boolean; loading?: boolean } = {},
) =>
  decideLibraryEnter({
    actPending: false,
    composing: false,
    loading: false,
    ...extra,
    state,
  })

describe('highlight stays inside the results', () => {
  it('resets to the first row when a shorter list lands, and the view agrees with Enter', () => {
    const state = run([
      typed('noor'),
      landed('noor', ['a', 'b', 'c', 'd', 'e']),
      down,
      down,
      down,
      down,
      typed('noors'),
      landed('noors', ['x', 'y']),
    ])
    const view = deriveLibrarySearchView(state, { loading: false })

    expect(view.highlightedIndex).toBe(0)
    expect(enter(state)).toEqual({ index: view.highlightedIndex, type: 'act' })
  })

  it('clamps an out-of-range highlight the same way for the view and for Enter', () => {
    const state = { ...run([typed('a'), landed('a', ['x', 'y', 'z'])]), highlight: 9 }
    const view = deriveLibrarySearchView(state, { loading: false })

    expect(view.highlightedIndex).toBe(2)
    expect(enter(state)).toEqual({ index: 2, type: 'act' })
    expect(clampLibraryHighlight(-3, 4)).toBe(0)
    expect(clampLibraryHighlight(5, 0)).toBe(0)
  })

  it('stops the arrows at both ends', () => {
    let state = run([typed('a'), landed('a', ['x', 'y'])])

    state = librarySearchReducer(state, down)
    state = librarySearchReducer(state, down)
    expect(deriveLibrarySearchView(state, { loading: false }).highlightedIndex).toBe(1)

    state = librarySearchReducer(state, {
      direction: -1,
      loading: false,
      type: 'highlight-moved',
    })
    state = librarySearchReducer(state, {
      direction: -1,
      loading: false,
      type: 'highlight-moved',
    })
    expect(deriveLibrarySearchView(state, { loading: false }).highlightedIndex).toBe(0)
  })
})

describe('Enter on a stale list', () => {
  const stale = run([typed('noor'), landed('noor', ['a', 'b']), typed('noor light')])

  it('shows the old rows without a highlight and says it is searching', () => {
    const view = deriveLibrarySearchView(stale, { loading: false })

    expect(view.status).toBe('searching')
    expect(view.highlightedIndex).toBe(-1)
    expect(view.results).toHaveLength(2)
  })

  it('waits for a free-text term instead of presenting an unseen result', () => {
    expect(enter(stale)).toEqual({ type: 'wait' })
  })

  it('searches and acts on the first hit for a typed reference, so 2:255 never lands on 2:25', () => {
    const reference = run([typed('2:25'), landed('2:25', ['quran:2:25']), typed('2:255')])

    expect(enter(reference)).toEqual({ type: 'search-then-act-on-first' })
  })

  it('does not apply the reference shortcut outside the Quran tab', () => {
    const other = run(
      [typed('2:25'), landed('2:25', ['a'], 'hadith'), typed('2:255')],
      'hadith',
    )

    expect(enter(other)).toEqual({ type: 'wait' })
  })

  it('highlights the first row once the new results land, and Enter then acts on it', () => {
    const settled = librarySearchReducer(stale, landed('noor light', ['p', 'q']))

    expect(enter(settled)).toEqual({ index: 0, type: 'act' })
  })
})

describe('a failing search', () => {
  const failed = run([
    typed('noor'),
    { scope: 'quran', term: 'noor', type: 'search-failed' },
  ])

  it('shows an error rather than no results, and Enter retries', () => {
    expect(deriveLibrarySearchView(failed, { loading: false }).status).toBe('error')
    expect(enter(failed)).toEqual({ type: 'retry' })
  })

  it('still searches and acts for a typed reference', () => {
    const reference = run([
      typed('2:255'),
      { scope: 'quran', term: '2:255', type: 'search-failed' },
    ])

    expect(enter(reference)).toEqual({ type: 'search-then-act-on-first' })
  })

  it('clears the error when the term changes or the search succeeds', () => {
    expect(
      deriveLibrarySearchView(librarySearchReducer(failed, typed('noors')), {
        loading: false,
      }).status,
    ).toBe('searching')
    expect(
      deriveLibrarySearchView(librarySearchReducer(failed, landed('noor', [])), {
        loading: false,
      }).status,
    ).toBe('empty')
  })

  it('ignores a failure for a term the box has moved on from', () => {
    const state = run([
      typed('noor'),
      typed('noors'),
      { scope: 'quran', term: 'noor', type: 'search-failed' },
    ])

    expect(deriveLibrarySearchView(state, { loading: false }).status).toBe('searching')
  })
})

describe('Enter in the other cases', () => {
  const ready = run([typed('noor'), landed('noor', ['a', 'b'])])

  it('ignores a second Enter while the first is still searching to act', () => {
    const reference = run([typed('2:255')])

    expect(enter(reference)).toEqual({ type: 'search-then-act-on-first' })
    expect(enter(reference, { actPending: true })).toEqual({ type: 'ignore' })
  })

  it('ignores an Enter after the first one cleared the box', () => {
    expect(enter(librarySearchReducer(ready, typed('')))).toEqual({ type: 'ignore' })
  })

  it('ignores the Enter that confirms an IME candidate', () => {
    expect(enter(ready, { composing: true })).toEqual({ type: 'ignore' })
  })

  it('does nothing for an empty box or a term with no results', () => {
    expect(enter(run([typed('  ')]))).toEqual({ type: 'ignore' })
    expect(enter(run([typed('zzz'), landed('zzz', [])]))).toEqual({ type: 'ignore' })
  })

  it('says it is loading, and waits, while the library loads', () => {
    const state = run([typed('2:255')])

    expect(deriveLibrarySearchView(state, { loading: true }).status).toBe('loading')
    expect(enter(state, { loading: true })).toEqual({ type: 'wait' })
  })
})

describe('scope change and Esc', () => {
  it('drops the other tab’s results when the scope changes, so a digit shortcut cannot reuse them', () => {
    const state = librarySearchReducer(
      run([typed('kumayl'), landed('kumayl', ['a'], 'hadith')], 'hadith'),
      { scope: 'quran', type: 'scope-changed' },
    )
    const view = deriveLibrarySearchView(state, { loading: false })

    expect(view.results).toEqual([])
    expect(view.status).toBe('searching')
  })

  it('drops results that land for the scope the box has left', () => {
    const state = librarySearchReducer(run([typed('kumayl')], 'hadith'), {
      scope: 'quran',
      type: 'scope-changed',
    })

    expect(librarySearchReducer(state, landed('kumayl', ['a'], 'hadith'))).toBe(state)
  })

  it('drops results that land after Esc cleared the box', () => {
    const cleared = run([typed('noor'), typed('')])
    const after = librarySearchReducer(cleared, landed('noor', ['a']))

    expect(after).toBe(cleared)
    expect(deriveLibrarySearchView(after, { loading: false }).status).toBe('idle')
  })

  it('drops results for a term typed over while the search ran', () => {
    const state = run([typed('noor'), typed('noors')])

    expect(librarySearchReducer(state, landed('noor', ['a']))).toBe(state)
  })
})

describe("a repeat search for the term on screen keeps the operator's place", () => {
  const place = () =>
    run([typed('noor'), landed('noor', ['a', 'b', 'c', 'd']), down, down])
  const highlighted = (state: LibrarySearchState) =>
    deriveLibrarySearchView(state, { loading: false }).highlightedIndex

  it('keeps the highlight when the same results land again', () => {
    const state = place()

    expect(highlighted(state)).toBe(2)
    expect(librarySearchReducer(state, landed('noor', ['a', 'b', 'c', 'd']))).toBe(state)
  })

  it('follows the highlighted row when the same term lands in a new order', () => {
    const state = librarySearchReducer(place(), landed('noor', ['z', 'a', 'b', 'c', 'd']))

    expect(highlighted(state)).toBe(3)
  })

  it('falls back to the first row when the highlighted row is gone', () => {
    const state = librarySearchReducer(place(), landed('noor', ['a', 'b']))

    expect(highlighted(state)).toBe(0)
  })

  it('starts at the first row for a new term', () => {
    const state = librarySearchReducer(
      librarySearchReducer(place(), typed('noors')),
      landed('noors', ['a', 'b', 'c', 'd']),
    )

    expect(highlighted(state)).toBe(0)
  })

  it('does not reset the highlight or the results for a space at the end', () => {
    const state = librarySearchReducer(place(), typed('noor '))
    const view = deriveLibrarySearchView(state, { loading: false })

    expect(view.status).toBe('ready')
    expect(view.highlightedIndex).toBe(2)
    expect(state.query).toBe('noor ')
  })
})
