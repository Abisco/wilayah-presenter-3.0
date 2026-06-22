import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { isReligiousContent } from '@wilayah/domain'
import type { ContentItem, OutputLookKind } from '@wilayah/domain'

import { getBrowserStorage } from '../../../lib/browser-storage'
import {
  addQueueEntry,
  applyPresenterHotkeyAction,
  createPresenterSessionState,
  createQueueEntryFromContent,
  getNextSourceBrowseContentId,
  getPreviousSourceBrowseContentId,
  goToNextQueueItem,
  goToPreviousQueueItem,
  presentSourceBrowseContent,
  presentTemporaryContent,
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
  hasTemporaryContent: boolean
  previousContent: ContentItem | null
  nextContent: ContentItem | null
  setOutputLook: (look: OutputLookKind) => void
  setDisplay: (display: Partial<PresenterDisplaySettings>) => void
  setMode: (mode: PresenterMode) => void
  presentContentNow: (content: ContentItem) => void
  addContentToQueue: (
    content: ContentItem,
    options?: { outputLookOverride?: OutputLookKind },
  ) => void
  removeEntry: (entryId: string) => void
  selectEntry: (index: number) => void
  next: () => void
  previous: () => void
  applyHotkeyAction: (
    action: Exclude<PresenterHotkeyAction, 'focus-search' | 'open-output'>,
  ) => void
  openOutputWindow: () => void
}

export interface PresenterSessionContentLibrary {
  items: readonly ContentItem[]
  quran: PhaseOneQuranLibrary
}

const fallbackPresenterSessionContentLibrary: PresenterSessionContentLibrary = {
  items: phaseOneFallbackQuranLibrary.items,
  quran: phaseOneFallbackQuranLibrary,
}

export function usePresenterSession(
  contentLibrary: PresenterSessionContentLibrary = fallbackPresenterSessionContentLibrary,
): UsePresenterSessionResult {
  const storage = useMemo(() => getBrowserStorage(), [])
  const [state, setState] = useState<PresenterSessionState>(() =>
    storage ? restorePresenterSessionState(storage) : createPresenterSessionState(),
  )
  const hasHydrated = useRef(false)
  const contentById = useMemo(
    () => new Map(contentLibrary.items.map((item) => [item.id, item])),
    [contentLibrary.items],
  )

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

  const activeContent = getPresenterContentItem(
    state.selectedContentId,
    contentLibrary,
    contentById,
  )
  const hasTemporaryContent =
    state.mode === 'source-browse' && state.selectedContentId !== state.browseContentId
  const previousContentId =
    state.mode === 'playlist'
      ? state.queue[state.activeIndex - 1]?.contentId
      : getPreviousSourceBrowseContentId(state.browseContentId, contentLibrary)
  const nextContentId =
    state.mode === 'playlist'
      ? state.queue[state.activeIndex + 1]?.contentId
      : getNextSourceBrowseContentId(state.browseContentId, contentLibrary)
  const previousContent =
    previousContentId && previousContentId !== state.selectedContentId
      ? getPresenterContentItem(previousContentId, contentLibrary, contentById)
      : null
  const nextContent =
    nextContentId && nextContentId !== state.selectedContentId
      ? getPresenterContentItem(nextContentId, contentLibrary, contentById)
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
    setState((current) =>
      isSourceBrowsableContent(content)
        ? presentSourceBrowseContent(current, content.id)
        : presentTemporaryContent(current, content.id),
    )
  }, [])

  const addContentToQueue = useCallback(
    (content: ContentItem, options: { outputLookOverride?: OutputLookKind } = {}) => {
      setState((current) =>
        addQueueEntry(
          current,
          createQueueEntryFromContent(content, {
            id: `queue:${content.id}:${Date.now()}`,
            ...(options.outputLookOverride
              ? { outputLookOverride: options.outputLookOverride }
              : {}),
          }),
        ),
      )
    },
    [],
  )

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
        : presentSourceBrowseContent(
            current,
            getNextSourceBrowseContentId(current.browseContentId, contentLibrary),
          ),
    )
  }, [contentLibrary])

  const previous = useCallback(() => {
    setState((current) =>
      current.mode === 'playlist'
        ? goToPreviousQueueItem(current)
        : presentSourceBrowseContent(
            current,
            getPreviousSourceBrowseContentId(current.browseContentId, contentLibrary),
          ),
    )
  }, [contentLibrary])

  const applyHotkeyAction = useCallback(
    (action: Exclude<PresenterHotkeyAction, 'focus-search' | 'open-output'>) => {
      setState((current) =>
        applyPresenterHotkeyAction(current, action, {
          getNextContentId: (contentId) =>
            getNextSourceBrowseContentId(contentId, contentLibrary),
          getPreviousContentId: (contentId) =>
            getPreviousSourceBrowseContentId(contentId, contentLibrary),
        }),
      )
    },
    [contentLibrary],
  )

  const openOutputWindow = useCallback(() => {
    window.open('/output', 'wilayah-output')
  }, [])

  return {
    state,
    activeContent,
    hasTemporaryContent,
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

function isSourceBrowsableContent(content: ContentItem): boolean {
  return isReligiousContent(content.kind)
}

function getPresenterContentItem(
  contentId: string,
  library: PresenterSessionContentLibrary,
  contentById: ReadonlyMap<string, ContentItem>,
): ContentItem | null {
  return (
    getPhaseOneContentItem(contentId, library.quran) ?? contentById.get(contentId) ?? null
  )
}
