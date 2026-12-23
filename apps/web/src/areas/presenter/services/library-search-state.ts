import { parseQuranVerseSearchTerm } from './phase-one-content'
import type { PresenterSearchResult, PresenterSearchScope } from './presenter-search'

interface SearchKey {
  scope: PresenterSearchScope
  term: string
}

/** What the Library search box knows. The view and Enter both read it through the functions below. */
export interface LibrarySearchState {
  /** The term and scope whose search failed, so the error never outlives the term. */
  error: SearchKey | null
  highlight: number
  query: string
  results: readonly PresenterSearchResult[]
  /** The term and scope `results` answer. Results for any other pair are stale. */
  resultsFor: SearchKey | null
  scope: PresenterSearchScope
}

export type LibrarySearchAction =
  | { type: 'query-changed'; query: string }
  | { type: 'scope-changed'; scope: PresenterSearchScope }
  | ({ type: 'results-landed'; results: readonly PresenterSearchResult[] } & SearchKey)
  | ({ type: 'search-failed' } & SearchKey)
  | { type: 'highlight-moved'; direction: 1 | -1; loading: boolean }

export type LibrarySearchStatus =
  | 'idle'
  | 'loading'
  | 'searching'
  | 'error'
  | 'empty'
  | 'ready'

export interface LibrarySearchView {
  /** -1 unless the results are for the current term, so a highlight is never shown that Enter would not honour. */
  highlightedIndex: number
  results: readonly PresenterSearchResult[]
  status: LibrarySearchStatus
}

export function createLibrarySearchState(
  scope: PresenterSearchScope,
): LibrarySearchState {
  return {
    error: null,
    highlight: 0,
    query: '',
    results: [],
    resultsFor: null,
    scope,
  }
}

export function librarySearchReducer(
  state: LibrarySearchState,
  action: LibrarySearchAction,
): LibrarySearchState {
  switch (action.type) {
    case 'query-changed':
      // A space at the end changes the box, not the term, so the results and the highlight stay.
      if (action.query.trim() === state.query.trim()) {
        return { ...state, query: action.query }
      }

      return {
        ...state,
        error: null,
        highlight: 0,
        query: action.query,
        ...(action.query.trim() ? {} : { results: [], resultsFor: null }),
      }
    case 'scope-changed':
      return action.scope === state.scope
        ? state
        : {
            ...state,
            error: null,
            highlight: 0,
            results: [],
            resultsFor: null,
            scope: action.scope,
          }
    case 'results-landed': {
      // A search that answers a term or scope the box has since moved on from is dropped.
      if (!isCurrent(state, action)) {
        return state
      }

      return landResults(state, action)
    }
    case 'search-failed':
      return isCurrent(state, action)
        ? { ...state, error: { scope: action.scope, term: action.term.trim() } }
        : state
    case 'highlight-moved': {
      const view = deriveLibrarySearchView(state, { loading: action.loading })

      return view.status === 'ready'
        ? {
            ...state,
            highlight: clampLibraryHighlight(
              view.highlightedIndex + action.direction,
              view.results.length,
            ),
          }
        : state
    }
  }
}

/**
 * Results for the term already on screen keep the operator's place: the highlight follows
 * the row it was on, so a repeat search (the corpus cache changing under it) cannot snap
 * a ↓↓ back to the first row. Results for a new term start at the first row.
 */
function landResults(
  state: LibrarySearchState,
  action: { results: readonly PresenterSearchResult[] } & SearchKey,
): LibrarySearchState {
  const key = { scope: action.scope, term: action.term.trim() }

  if (!sameKey(state.resultsFor, key) || state.error) {
    return {
      ...state,
      error: null,
      highlight: 0,
      results: action.results,
      resultsFor: key,
    }
  }

  const heldId =
    state.results[clampLibraryHighlight(state.highlight, state.results.length)]?.item.id
  const heldIndex = action.results.findIndex((result) => result.item.id === heldId)
  const sameIds =
    action.results.length === state.results.length &&
    action.results.every(
      (result, index) => result.item.id === state.results[index]?.item.id,
    )

  return sameIds
    ? state
    : { ...state, highlight: Math.max(heldIndex, 0), results: action.results }
}

export function deriveLibrarySearchView(
  state: LibrarySearchState,
  options: { loading: boolean },
): LibrarySearchView {
  const term = state.query.trim()

  if (!term) {
    return { highlightedIndex: -1, results: [], status: 'idle' }
  }

  if (options.loading) {
    return { highlightedIndex: -1, results: [], status: 'loading' }
  }

  const key = { scope: state.scope, term }

  if (sameKey(state.error, key)) {
    return { highlightedIndex: -1, results: [], status: 'error' }
  }

  if (!sameKey(state.resultsFor, key)) {
    return { highlightedIndex: -1, results: state.results, status: 'searching' }
  }

  if (state.results.length === 0) {
    return { highlightedIndex: -1, results: [], status: 'empty' }
  }

  return {
    highlightedIndex: clampLibraryHighlight(state.highlight, state.results.length),
    results: state.results,
    status: 'ready',
  }
}

export type LibraryEnterDecision =
  | { type: 'ignore' }
  /** Results for this term are on screen: act on the row the keyboard highlighted. */
  | { type: 'act'; index: number }
  /** A typed Quran reference: search now and act on the first hit, so `2:255` never lands on `2:25`. */
  | { type: 'search-then-act-on-first' }
  /** The search failed: run it again, then wait for the operator to press Enter on what shows. */
  | { type: 'retry' }
  /** Results are still on their way: Enter never presents a result the operator has not seen. */
  | { type: 'wait' }

export function decideLibraryEnter(input: {
  /** An Enter is already searching to act, so a second one must not act twice. */
  actPending: boolean
  composing: boolean
  loading: boolean
  state: LibrarySearchState
}): LibraryEnterDecision {
  const term = input.state.query.trim()

  if (input.composing || !term || input.actPending) {
    return { type: 'ignore' }
  }

  const view = deriveLibrarySearchView(input.state, { loading: input.loading })

  switch (view.status) {
    case 'ready':
      return { index: view.highlightedIndex, type: 'act' }
    case 'idle':
    case 'empty':
      return { type: 'ignore' }
    case 'loading':
      return { type: 'wait' }
    case 'searching':
    case 'error':
      if (input.state.scope === 'quran' && parseQuranVerseSearchTerm(term)) {
        return { type: 'search-then-act-on-first' }
      }

      return view.status === 'error' ? { type: 'retry' } : { type: 'wait' }
  }
}

export function clampLibraryHighlight(index: number, resultCount: number): number {
  return Math.min(Math.max(index, 0), Math.max(resultCount - 1, 0))
}

function isCurrent(state: LibrarySearchState, key: SearchKey): boolean {
  return state.scope === key.scope && state.query.trim() === key.term.trim()
}

function sameKey(left: SearchKey | null, right: SearchKey): boolean {
  return left !== null && left.scope === right.scope && left.term === right.term
}
