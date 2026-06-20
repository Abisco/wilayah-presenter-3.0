import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import type { ContentItem, OutputLookKind } from '@wilayah/domain'

import { getBrowserStorage } from '../../../lib/browser-storage'
import {
  addQueueEntry,
  applyPresenterHotkeyAction,
  createPresenterSessionState,
  createQueueEntryFromContent,
  getActiveQueueEntry,
  goToNextQueueItem,
  goToPreviousQueueItem,
  removeQueueEntry,
  presenterSessionStorageKey,
  restorePresenterSessionState,
  savePresenterSessionState,
  selectQueueIndex,
  updatePresenterDisplaySettings,
} from '../services'
import type {
  PresenterDisplaySettings,
  PresenterHotkeyAction,
  PresenterSessionState,
} from '../services'
import { getPhaseOneContentItem } from '../services/phase-one-content'

export interface UsePresenterSessionResult {
  state: PresenterSessionState
  activeContent: ContentItem | null
  nextContent: ContentItem | null
  setOutputLook: (look: OutputLookKind) => void
  setDisplay: (display: Partial<PresenterDisplaySettings>) => void
  addContentToQueue: (content: ContentItem) => void
  removeEntry: (entryId: string) => void
  selectEntry: (index: number) => void
  next: () => void
  previous: () => void
  applyHotkeyAction: (action: Exclude<PresenterHotkeyAction, 'open-output'>) => void
  openOutputWindow: () => void
  openPresenterWindow: () => void
}

export function usePresenterSession(
  contentItems?: readonly ContentItem[],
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

  const activeEntry = getActiveQueueEntry(state)
  const activeContent = activeEntry
    ? getPhaseOneContentItem(activeEntry.contentId, contentItems)
    : null
  const nextEntry = state.queue[state.activeIndex + 1]
  const nextContent = nextEntry
    ? getPhaseOneContentItem(nextEntry.contentId, contentItems)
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
    setState((current) => goToNextQueueItem(current))
  }, [])

  const previous = useCallback(() => {
    setState((current) => goToPreviousQueueItem(current))
  }, [])

  const applyHotkeyAction = useCallback(
    (action: Exclude<PresenterHotkeyAction, 'open-output'>) => {
      setState((current) => applyPresenterHotkeyAction(current, action))
    },
    [],
  )

  const openOutputWindow = useCallback(() => {
    window.open('/output', 'wilayah-output')
  }, [])

  const openPresenterWindow = useCallback(() => {
    window.open('/presenter', 'wilayah-presenter-view')
  }, [])

  return {
    state,
    activeContent,
    nextContent,
    setOutputLook,
    setDisplay,
    addContentToQueue,
    removeEntry,
    selectEntry,
    next,
    previous,
    applyHotkeyAction,
    openOutputWindow,
    openPresenterWindow,
  }
}
