import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import type { KeyboardEvent } from 'react'

import type { ContentItem } from '@wilayah/domain'

import { LibrarySearchRunner, isImeComposition } from '../services'
import type {
  LibrarySearchView,
  PresenterSearchResult,
  PresenterSearchScope,
} from '../services'

export interface UseLibrarySearchInput {
  loading: boolean
  onAdd: (item: ContentItem) => void
  onPresent: (item: ContentItem) => boolean | void
  scope: PresenterSearchScope
  search: (
    term: string,
    options: { scope: PresenterSearchScope },
  ) => Promise<readonly PresenterSearchResult[]>
}

export interface LibrarySearchController {
  clear: () => void
  focusInput: () => void
  registerInput: (element: HTMLInputElement | null) => void
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void
  // Same as Enter: presents, clears the search and blurs the box so hotkeys work again.
  presentResult: (item: ContentItem) => void
  query: string
  setQuery: (query: string) => void
  startWith: (initialValue: string) => void
  view: LibrarySearchView
}

/**
 * Binds a `LibrarySearchRunner` to React. What is highlighted is what Enter presents, and
 * Enter never presents a result for a term the operator has not seen answered; the runner
 * and `library-search-state` own those rules and their tests.
 */
export function useLibrarySearch({
  loading,
  onAdd,
  onPresent,
  scope,
  search,
}: UseLibrarySearchInput): LibrarySearchController {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [runner] = useState(
    () => new LibrarySearchRunner({ onAdd, onPresent, search }, { loading, scope }),
  )
  const { state, view } = useSyncExternalStore(runner.subscribe, runner.getSnapshot)

  useEffect(() => {
    runner.setHandlers({
      afterPresent: () => inputRef.current?.blur(),
      onAdd,
      onPresent,
      search,
    })
  })

  // Before paint, so a tab switch never shows the previous tab's results for a frame.
  useLayoutEffect(() => {
    runner.setScope(scope)
    runner.setLoading(loading)
  }, [loading, runner, scope])

  useEffect(() => () => runner.dispose(), [runner])

  const setQuery = useCallback((query: string) => runner.setQuery(query), [runner])
  const clear = useCallback(() => runner.clear(), [runner])
  const focusInput = useCallback(() => inputRef.current?.focus(), [])
  const registerInput = useCallback((element: HTMLInputElement | null) => {
    inputRef.current = element
  }, [])
  const presentResult = useCallback(
    (item: ContentItem) => runner.presentResult(item),
    [runner],
  )
  const startWith = useCallback(
    (initialValue: string) => {
      runner.setQuery(initialValue)
      window.requestAnimationFrame(() => inputRef.current?.focus())
    },
    [runner],
  )

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      const composing = isImeComposition({
        isComposing: event.nativeEvent.isComposing,
        keyCode: event.keyCode,
      })

      // Enter that confirms an IME candidate must not also present the highlighted result.
      if (composing) {
        return
      }

      if (event.key === 'Escape' && runner.getSnapshot().state.query) {
        event.preventDefault()
        runner.clear()
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        runner.moveHighlight(event.key === 'ArrowDown' ? 1 : -1)
      } else if (event.key === 'Enter') {
        event.preventDefault()
        runner.enter({ composing, shift: event.shiftKey })
      }
    },
    [runner],
  )

  return {
    clear,
    focusInput,
    onKeyDown,
    presentResult,
    query: state.query,
    registerInput,
    setQuery,
    startWith,
    view,
  }
}
