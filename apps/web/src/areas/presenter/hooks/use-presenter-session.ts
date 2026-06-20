import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import type { ContentItem, OutputLookKind } from '@wilayah/domain'

import { getBrowserStorage } from '../../../lib/browser-storage'
import {
  addQueueEntry,
  applyPresenterHotkeyAction,
  createPresenterSessionState,
  createQueueEntryFromContent,
  getNextQuranBrowseContentId,
  getPreviousQuranBrowseContentId,
  goToNextQueueItem,
  goToPreviousQueueItem,
  presentQuranBrowseContent,
  presenterSessionStorageKey,
  removeQueueEntry,
  restorePresenterSessionState,
  savePresenterSessionState,
  selectQueueIndex,
  setPresenterMode,
  updatePresenterDisplaySettings,
} from '../services'
import type {
  PresenterDisplaySettings,
  PresenterHotkeyAction,
  PresenterMode,
  PresenterSessionState,
} from '../services'
import {
  getPhaseOneContentItem,
  phaseOneFallbackQuranLibrary,
} from '../services/phase-one-content'
import type { PhaseOneQuranLibrary } from '../services/phase-one-content'

export interface UsePresenterSessionResult {
  state: PresenterSessionState
  activeContent: ContentItem | null
  previousContent: ContentItem | null
  nextContent: ContentItem | null
  setOutputLook: (look: OutputLookKind) => void
  setDisplay: (display: Partial<PresenterDisplaySettings>) => void
  setMode: (mode: PresenterMode) => void
  presentContentNow: (content: ContentItem) => void
  addContentToQueue: (content: ContentItem) => void
  removeEntry: (entryId: string) => void
  selectEntry: (index: number) => void
  next: () => void
  previous: () => void
  applyHotkeyAction: (
    action: Exclude<PresenterHotkeyAction, 'focus-search' | 'open-output'>,
  ) => void
  openOutputWindow: () => void
}

export function usePresenterSession(
  quranLibrary: PhaseOneQuranLibrary = phaseOneFallbackQuranLibrary,
): UsePresenterSessionResult {
  const storage = useMemo(() => getBrowserStorage(), [])
  const [state, setState] = useState<PresenterSessionState>(() =>
    storage ? restorePresenterSessionState(storage) : createPresenterSessionState(),
  )
  const hasHydrated = useRef(false)

  useEffect(() => {
    hasHydrated.current = true
  }, [])

  useEffect(() => {
    if (!storage || !hasHydrated.current) {
      return
    }

    savePresenterSessionState(storage, state)
  }, [state, storage])

  useEffect(() => {
    if (!storage) {
      return
    }

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key !== presenterSessionStorageKey) {
        return
      }

      setState(restorePresenterSessionState(storage))
    }

    window.addEventListener('storage', handleStorageChange)

    return () => window.removeEventListener('storage', handleStorageChange)
  }, [storage])

  const activeContent = getPhaseOneContentItem(state.selectedContentId, quranLibrary)
  const previousContentId =
    state.mode === 'playlist'
      ? state.queue[state.activeIndex - 1]?.contentId
      : getPreviousQuranBrowseContentId(state.quranBrowseContentId, quranLibrary)
  const nextContentId =
    state.mode === 'playlist'
      ? state.queue[state.activeIndex + 1]?.contentId
      : getNextQuranBrowseContentId(state.quranBrowseContentId, quranLibrary)
  const previousContent =
    previousContentId && previousContentId !== state.selectedContentId
      ? getPhaseOneContentItem(previousContentId, quranLibrary)
      : null
  const nextContent =
    nextContentId && nextContentId !== state.selectedContentId
      ? getPhaseOneContentItem(nextContentId, quranLibrary)
      : null

  const setOutputLook = useCallback((look: OutputLookKind) => {
    setState((current) =>
      updatePresenterDisplaySettings(current, {
        outputLook: look,
      }),
    )
  }, [])

  const setDisplay = useCallback((display: Partial<PresenterDisplaySettings>) => {
    setState((current) => updatePresenterDisplaySettings(current, display))
  }, [])

  const setMode = useCallback((mode: PresenterMode) => {
    setState((current) => setPresenterMode(current, mode))
  }, [])

  const presentContentNow = useCallback((content: ContentItem) => {
    setState((current) => presentQuranBrowseContent(current, content.id))
  }, [])

  const addContentToQueue = useCallback((content: ContentItem) => {
    setState((current) =>
      addQueueEntry(
        current,
        createQueueEntryFromContent(content, {
          id: `queue:${content.id}:${Date.now()}`,
        }),
      ),
    )
  }, [])

  const removeEntry = useCallback((entryId: string) => {
    setState((current) => removeQueueEntry(current, entryId))
  }, [])

  const selectEntry = useCallback((index: number) => {
    setState((current) => selectQueueIndex(current, index))
  }, [])

  const next = useCallback(() => {
    setState((current) =>
      current.mode === 'playlist'
        ? goToNextQueueItem(current)
        : presentQuranBrowseContent(
            current,
            getNextQuranBrowseContentId(current.quranBrowseContentId, quranLibrary),
          ),
    )
  }, [quranLibrary])

  const previous = useCallback(() => {
    setState((current) =>
      current.mode === 'playlist'
        ? goToPreviousQueueItem(current)
        : presentQuranBrowseContent(
            current,
            getPreviousQuranBrowseContentId(current.quranBrowseContentId, quranLibrary),
          ),
    )
  }, [quranLibrary])

  const applyHotkeyAction = useCallback(
    (action: Exclude<PresenterHotkeyAction, 'focus-search' | 'open-output'>) => {
      setState((current) =>
        applyPresenterHotkeyAction(current, action, {
          getNextContentId: (contentId) =>
            getNextQuranBrowseContentId(contentId, quranLibrary),
          getPreviousContentId: (contentId) =>
            getPreviousQuranBrowseContentId(contentId, quranLibrary),
        }),
      )
    },
    [quranLibrary],
  )

  const openOutputWindow = useCallback(() => {
    window.open('/output', 'wilayah-output')
  }, [])

  return {
    state,
    activeContent,
    previousContent,
    nextContent,
    setOutputLook,
    setDisplay,
    setMode,
    presentContentNow,
    addContentToQueue,
    removeEntry,
    selectEntry,
    next,
    previous,
    applyHotkeyAction,
    openOutputWindow,
  }
}
