import type { ContentItem } from '@wilayah/domain'

import {
  createLibrarySearchState,
  decideLibraryEnter,
  deriveLibrarySearchView,
  librarySearchReducer,
} from './library-search-state'
import type {
  LibrarySearchAction,
  LibrarySearchState,
  LibrarySearchView,
} from './library-search-state'
import type { PresenterSearchResult, PresenterSearchScope } from './presenter-search'

const defaultDebounceMs = 220

export interface LibrarySearchHandlers {
  /** Runs after a result is presented, such as dropping focus from the search box. */
  afterPresent?: () => void
  onAdd: (item: ContentItem) => void
  /** Returns false when the item was only selected, as for a set the output cannot load: the search then stays so its reason can be read. */
  onPresent: (item: ContentItem) => boolean | void
  search: (
    term: string,
    options: { scope: PresenterSearchScope },
  ) => Promise<readonly PresenterSearchResult[]>
}

export interface LibrarySearchSnapshot {
  loading: boolean
  state: LibrarySearchState
  view: LibrarySearchView
}

/**
 * Runs one Library search box: the debounce, the searches and what Enter does with them.
 * It holds no React, so the timing and the races (a search that never settles, one that
 * answers a term the box has left) are tested directly. The search function is read when a
 * search starts, so a new function identity never restarts a search that is already
 * answered; only the term, the scope and the library finishing its load do.
 */
export class LibrarySearchRunner {
  private actPending = false
  private readonly debounceMs: number
  private generation = 0
  private handlers: LibrarySearchHandlers
  private readonly listeners = new Set<() => void>()
  private snapshot: LibrarySearchSnapshot
  private timer: ReturnType<typeof setTimeout> | null = null

  constructor(
    handlers: LibrarySearchHandlers,
    options: { debounceMs?: number; loading?: boolean; scope: PresenterSearchScope },
  ) {
    this.handlers = handlers
    this.debounceMs = options.debounceMs ?? defaultDebounceMs

    const state = createLibrarySearchState(options.scope)
    const loading = options.loading ?? false

    this.snapshot = { loading, state, view: deriveLibrarySearchView(state, { loading }) }
  }

  getSnapshot = (): LibrarySearchSnapshot => this.snapshot

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)

    return () => {
      this.listeners.delete(listener)
    }
  }

  setHandlers(handlers: LibrarySearchHandlers): void {
    this.handlers = handlers
  }

  dispose(): void {
    this.cancelTimer()
  }

  setScope(scope: PresenterSearchScope): void {
    if (scope === this.snapshot.state.scope) {
      return
    }

    this.dispatch({ scope, type: 'scope-changed' })
    this.supersede()
    this.schedule()
  }

  setLoading(loading: boolean): void {
    if (loading === this.snapshot.loading) {
      return
    }

    this.publish(this.snapshot.state, loading)
    this.schedule()
  }

  setQuery(query: string): void {
    const termChanged = query.trim() !== this.snapshot.state.query.trim()

    this.dispatch({ query, type: 'query-changed' })

    if (termChanged) {
      this.supersede()
      this.schedule()
    }
  }

  /** Esc and the clear button. Also drops a pending Enter, even for a search that never settles. */
  clear(): void {
    this.setQuery('')
    this.supersede()
  }

  moveHighlight(direction: 1 | -1): void {
    this.dispatch({ direction, loading: this.snapshot.loading, type: 'highlight-moved' })
  }

  presentResult(item: ContentItem): void {
    this.actOn(item, false)
  }

  enter(input: { composing: boolean; shift: boolean }): void {
    const { state, view } = this.snapshot
    const decision = decideLibraryEnter({
      actPending: this.actPending,
      composing: input.composing,
      loading: this.snapshot.loading,
      state,
    })

    if (decision.type === 'act') {
      const result = view.results[decision.index]

      if (result) {
        this.actOn(result.item, input.shift)
      }

      return
    }

    if (decision.type !== 'search-then-act-on-first' && decision.type !== 'retry') {
      return
    }

    const actWhenFound = decision.type === 'search-then-act-on-first'
    const generation = this.generation

    this.actPending = actWhenFound
    void this.search(state.query.trim(), state.scope).then((found) => {
      // Typing on, switching tabs or Esc while the search ran means this Enter is stale,
      // and whoever moved on has already cleared the pending flag.
      if (generation !== this.generation) {
        return
      }

      this.actPending = false

      if (actWhenFound && found?.[0]) {
        this.actOn(found[0].item, input.shift)
      }
    })
  }

  private actOn(item: ContentItem, shift: boolean): void {
    if (shift) {
      this.handlers.onAdd(item)
      return
    }

    if (this.handlers.onPresent(item) === false) {
      return
    }

    this.clear()
    this.handlers.afterPresent?.()
  }

  /** The box moved on, so an Enter waiting on a search must neither act nor block the next Enter. */
  private supersede(): void {
    this.generation += 1
    this.actPending = false
  }

  private async search(
    term: string,
    scope: PresenterSearchScope,
  ): Promise<readonly PresenterSearchResult[] | null> {
    try {
      const results = await this.handlers.search(term, { scope })

      this.dispatch({ results, scope, term, type: 'results-landed' })

      return results
    } catch {
      this.dispatch({ scope, term, type: 'search-failed' })

      return null
    }
  }

  private schedule(): void {
    this.cancelTimer()
    const { loading, state } = this.snapshot
    const term = state.query.trim()

    if (!term || loading) {
      return
    }

    this.timer = setTimeout(() => {
      this.timer = null
      void this.search(term, state.scope)
    }, this.debounceMs)
  }

  private cancelTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer)
      this.timer = null
    }
  }

  private dispatch(action: LibrarySearchAction): void {
    const state = librarySearchReducer(this.snapshot.state, action)

    if (state !== this.snapshot.state) {
      this.publish(state, this.snapshot.loading)
    }
  }

  private publish(state: LibrarySearchState, loading: boolean): void {
    this.snapshot = { loading, state, view: deriveLibrarySearchView(state, { loading }) }

    for (const listener of this.listeners) {
      listener()
    }
  }
}
