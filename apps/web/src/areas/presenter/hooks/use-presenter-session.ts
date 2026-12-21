import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { isReligiousContent } from '@wilayah/domain'
import type { ContentItem, OutputLookKind } from '@wilayah/domain'

import { getBrowserStorage } from '../../../lib/browser-storage'
import {
  addQueueEntry,
  applyPresenterHotkeyAction,
  createPresenterSessionState,
  createQueueEntryFromContent,
  createLiveContentSnapshot,
  getActiveQueueEntry,
  getNextSourceBrowseContentId,
  getOnAirPresenterState,
  getPreviousSourceBrowseContentId,
  getSequentialSourceBrowseContentId,
  goToNextPresenterItem,
  goToPreviousPresenterItem,
  presentSourceBrowseContent,
  presentTemporaryContent,
  presenterSessionStorageKey,
  removeQueueEntry,
  resolveOnAirOutputLook,
  restorePresenterSessionState,
  savePresenterSessionState,
  selectQueueIndex,
  setOperatorOutputLook,
  setPresenterFollowRoomInvite,
  setPresenterMode,
  updatePresenterDisplaySettings,
  withoutActiveContentSnapshot,
} from '../services'
import type {
  OutputLookSource,
  PresenterDisplaySettings,
  PresenterFollowRoomInvite,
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
  setFollowRoomInvite: (invite: PresenterFollowRoomInvite | null) => void
  setMode: (mode: PresenterMode) => void
  outputLookSource: OutputLookSource
  presentContentNow: (
    content: ContentItem,
    options?: { outputLookOverride?: OutputLookKind },
  ) => void
  updateActiveContent: (content: ContentItem) => void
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
  getContentItem?: (id: string) => Promise<ContentItem | null>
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
  const [hydratedContentItems, setHydratedContentItems] = useState<
    readonly ContentItem[]
  >([])
  const stateRef = useRef(state)
  const hasHydrated = useRef(false)
  const rememberHydratedContentItems = useCallback((items: readonly ContentItem[]) => {
    setHydratedContentItems((currentItems) =>
      mergeHydratedPresenterContentItems(currentItems, items),
    )
  }, [])
  const contentById = useMemo(
    () =>
      new Map(
        [...contentLibrary.items, ...hydratedContentItems].map((item) => [item.id, item]),
      ),
    [contentLibrary.items, hydratedContentItems],
  )
  const navigationContentLibrary = useMemo(
    () => ({
      ...contentLibrary,
      items: [...contentLibrary.items, ...hydratedContentItems],
    }),
    [contentLibrary, hydratedContentItems],
  )
  const getCachedContentItem = useCallback(
    (contentId: string) =>
      getPresenterContentItem(contentId, contentLibrary, contentById),
    [contentById, contentLibrary],
  )
  const fetchContentItem = useCallback(
    async (contentId: string) => {
      if (!contentLibrary.getContentItem) {
        return null
      }

      try {
        return await contentLibrary.getContentItem(contentId)
      } catch {
        return null
      }
    },
    [contentLibrary],
  )
  const hydrateContentItem = useCallback(
    async (contentId: string) => {
      const item = await fetchContentItem(contentId)

      if (item) {
        rememberHydratedContentItems([item])
      }

      return item
    },
    [fetchContentItem, rememberHydratedContentItems],
  )
  const withSelectedContentSnapshot = useLiveContentSnapshotSelector({
    contentById,
    contentLibrary,
  })

  useEffect(() => {
    stateRef.current = state
  }, [state])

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

  useEffect(() => {
    if (getCachedContentItem(state.selectedContentId)) {
      return
    }

    let active = true

    void fetchContentItem(state.selectedContentId).then((item) => {
      if (active && item) {
        rememberHydratedContentItems([item])
      }
    })

    return () => {
      active = false
    }
  }, [
    fetchContentItem,
    getCachedContentItem,
    rememberHydratedContentItems,
    state.selectedContentId,
  ])

  useEffect(() => {
    if (state.mode !== 'source-browse') {
      return
    }

    const candidateContentIds = [-1, 1]
      .map((offset) =>
        getSequentialSourceBrowseContentId(state.browseContentId, offset as 1 | -1),
      )
      .filter((contentId): contentId is string => Boolean(contentId))
      .filter((contentId) => !getCachedContentItem(contentId))

    if (candidateContentIds.length === 0) {
      return
    }

    let active = true

    for (const contentId of candidateContentIds) {
      void fetchContentItem(contentId).then((item) => {
        if (active && item) {
          rememberHydratedContentItems([item])
        }
      })
    }

    return () => {
      active = false
    }
  }, [
    fetchContentItem,
    getCachedContentItem,
    rememberHydratedContentItems,
    state.browseContentId,
    state.mode,
  ])
  const hydrateSequentialSourceContentItem = useCallback(
    async (contentId: string, offset: 1 | -1) => {
      const candidateContentId = getSequentialSourceBrowseContentId(contentId, offset)

      if (!candidateContentId) {
        return null
      }

      return (
        getCachedContentItem(candidateContentId) ?? hydrateContentItem(candidateContentId)
      )
    },
    [getCachedContentItem, hydrateContentItem],
  )
  const requestSparseSourceBrowseHydration = useCallback(
    (direction: 'next' | 'previous') => {
      const current = stateRef.current

      if (current.mode !== 'source-browse') {
        return
      }

      const adjacentContentId =
        direction === 'next'
          ? getNextSourceBrowseContentId(
              current.browseContentId,
              navigationContentLibrary,
            )
          : getPreviousSourceBrowseContentId(
              current.browseContentId,
              navigationContentLibrary,
            )

      if (adjacentContentId !== current.browseContentId) {
        return
      }

      const startingContentId = current.browseContentId

      void hydrateSequentialSourceContentItem(
        startingContentId,
        direction === 'next' ? 1 : -1,
      ).then((content) => {
        if (!content) {
          return
        }

        setState((latest) =>
          latest.mode === 'source-browse' && latest.browseContentId === startingContentId
            ? withSelectedContentSnapshot(
                presentSourceBrowseContent(latest, content.id),
                latest,
              )
            : latest,
        )
      })
    },
    [
      hydrateSequentialSourceContentItem,
      navigationContentLibrary,
      withSelectedContentSnapshot,
    ],
  )

  const activeContent = getPresenterContentItem(
    state.selectedContentId,
    contentLibrary,
    contentById,
    state.activeContentSnapshot,
  )
  const onAirState = useMemo(() => getOnAirPresenterState(state), [state])
  const hasTemporaryContent =
    state.mode === 'source-browse' && state.selectedContentId !== state.browseContentId
  const previousContentId =
    state.mode === 'playlist'
      ? state.queue[state.activeIndex - 1]?.contentId
      : getPreviousSourceBrowseContentId(state.browseContentId, navigationContentLibrary)
  const nextContentId =
    state.mode === 'playlist'
      ? state.queue[state.activeIndex + 1]?.contentId
      : getNextSourceBrowseContentId(state.browseContentId, navigationContentLibrary)
  const previousContent =
    previousContentId && previousContentId !== state.selectedContentId
      ? getPresenterContentItem(previousContentId, contentLibrary, contentById)
      : null
  const nextContent =
    nextContentId && nextContentId !== state.selectedContentId
      ? getPresenterContentItem(nextContentId, contentLibrary, contentById)
      : null

  const setOutputLook = useCallback((look: OutputLookKind) => {
    setState((current) => setOperatorOutputLook(current, look))
  }, [])

  const setDisplay = useCallback((display: Partial<PresenterDisplaySettings>) => {
    setState((current) => updatePresenterDisplaySettings(current, display))
  }, [])

  const setFollowRoomInvite = useCallback((invite: PresenterFollowRoomInvite | null) => {
    setState((current) => setPresenterFollowRoomInvite(current, invite))
  }, [])

  const setMode = useCallback(
    (mode: PresenterMode) => {
      setState((current) =>
        withSelectedContentSnapshot(setPresenterMode(current, mode), current),
      )
    },
    [withSelectedContentSnapshot],
  )

  const presentContentNow = useCallback(
    (content: ContentItem, options: { outputLookOverride?: OutputLookKind } = {}) => {
      rememberHydratedContentItems([content])
      setState((current) => {
        const nextState = isSourceBrowsableContent(content)
          ? presentSourceBrowseContent(current, content.id)
          : presentTemporaryContent(current, content.id, {
              outputLook: options.outputLookOverride,
            })

        return withActiveContentSnapshot(nextState, content)
      })
    },
    [rememberHydratedContentItems],
  )

  const updateActiveContent = useCallback(
    (content: ContentItem) => {
      rememberHydratedContentItems([content])
      setState((current) => {
        if (current.selectedContentId !== content.id) {
          return current
        }

        const contentSnapshot = createLiveContentSnapshot(content)
        const queue =
          current.mode === 'playlist'
            ? current.queue.map((entry, index) =>
                index === current.activeIndex && entry.contentId === content.id
                  ? { ...entry, contentSnapshot }
                  : entry,
              )
            : current.queue

        return {
          ...current,
          queue,
          activeContentSnapshot: contentSnapshot,
        }
      })
    },
    [rememberHydratedContentItems],
  )

  const addContentToQueue = useCallback(
    (content: ContentItem, options: { outputLookOverride?: OutputLookKind } = {}) => {
      rememberHydratedContentItems([content])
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
    [rememberHydratedContentItems],
  )

  const removeEntry = useCallback((entryId: string) => {
    setState((current) => removeQueueEntry(current, entryId))
  }, [])

  const selectEntry = useCallback(
    (index: number) => {
      setState((current) =>
        withSelectedContentSnapshot(selectQueueIndex(current, index), current),
      )
    },
    [withSelectedContentSnapshot],
  )

  const next = useCallback(() => {
    requestSparseSourceBrowseHydration('next')
    setState((current) =>
      withSelectedContentSnapshot(
        goToNextPresenterItem(current, {
          getNextContentId: (contentId) =>
            getNextSourceBrowseContentId(contentId, navigationContentLibrary),
          getPreviousContentId: (contentId) =>
            getPreviousSourceBrowseContentId(contentId, navigationContentLibrary),
        }),
        current,
      ),
    )
  }, [
    navigationContentLibrary,
    requestSparseSourceBrowseHydration,
    withSelectedContentSnapshot,
  ])

  const previous = useCallback(() => {
    requestSparseSourceBrowseHydration('previous')
    setState((current) =>
      withSelectedContentSnapshot(
        goToPreviousPresenterItem(current, {
          getNextContentId: (contentId) =>
            getNextSourceBrowseContentId(contentId, navigationContentLibrary),
          getPreviousContentId: (contentId) =>
            getPreviousSourceBrowseContentId(contentId, navigationContentLibrary),
        }),
        current,
      ),
    )
  }, [
    navigationContentLibrary,
    requestSparseSourceBrowseHydration,
    withSelectedContentSnapshot,
  ])

  const applyHotkeyAction = useCallback(
    (action: Exclude<PresenterHotkeyAction, 'focus-search' | 'open-output'>) => {
      if (action === 'next') {
        next()
        return
      }

      if (action === 'previous') {
        previous()
        return
      }

      setState((current) => {
        const nextState = applyPresenterHotkeyAction(current, action, {
          getNextContentId: (contentId) =>
            getNextSourceBrowseContentId(contentId, contentLibrary),
          getPreviousContentId: (contentId) =>
            getPreviousSourceBrowseContentId(contentId, contentLibrary),
        })

        return withSelectedContentSnapshot(nextState, current)
      })
    },
    [contentLibrary, next, previous, withSelectedContentSnapshot],
  )

  const openOutputWindow = useCallback(() => {
    window.open('/output', 'wilayah-output')
  }, [])

  return {
    state: onAirState,
    outputLookSource: resolveOnAirOutputLook(state).source,
    activeContent,
    hasTemporaryContent,
    previousContent,
    nextContent,
    setOutputLook,
    setDisplay,
    setFollowRoomInvite,
    setMode,
    presentContentNow,
    updateActiveContent,
    addContentToQueue,
    removeEntry,
    selectEntry,
    next,
    previous,
    applyHotkeyAction,
    openOutputWindow,
  }
}

function useLiveContentSnapshotSelector(input: {
  contentById: ReadonlyMap<string, ContentItem>
  contentLibrary: PresenterSessionContentLibrary
}) {
  return useCallback(
    (nextState: PresenterSessionState, currentState: PresenterSessionState) => {
      const queueSnapshot = getActiveQueueEntry(nextState)?.contentSnapshot
      const content =
        queueSnapshot?.id === nextState.selectedContentId
          ? queueSnapshot
          : getPresenterContentItem(
              nextState.selectedContentId,
              input.contentLibrary,
              input.contentById,
              currentState.activeContentSnapshot,
            )

      return withActiveContentSnapshot(nextState, content ?? undefined, currentState)
    },
    [input.contentById, input.contentLibrary],
  )
}

function withActiveContentSnapshot(
  state: PresenterSessionState,
  content: ContentItem | undefined,
  currentState?: PresenterSessionState,
): PresenterSessionState {
  const stateWithoutSnapshot = withoutActiveContentSnapshot(state)

  if (!content || isSourceBrowsableContent(content)) {
    return stateWithoutSnapshot
  }

  if (
    currentState?.selectedContentId === state.selectedContentId &&
    currentState.activeContentSnapshot?.id === state.selectedContentId
  ) {
    return {
      ...stateWithoutSnapshot,
      activeContentSnapshot: currentState.activeContentSnapshot,
    }
  }

  return {
    ...stateWithoutSnapshot,
    activeContentSnapshot: createLiveContentSnapshot(content),
  }
}

function isSourceBrowsableContent(content: ContentItem): boolean {
  return isReligiousContent(content.kind)
}

function getPresenterContentItem(
  contentId: string,
  library: PresenterSessionContentLibrary,
  contentById: ReadonlyMap<string, ContentItem>,
  activeContentSnapshot?: ContentItem,
): ContentItem | null {
  if (activeContentSnapshot?.id === contentId) {
    return activeContentSnapshot
  }

  return (
    getPhaseOneContentItem(contentId, library.quran) ?? contentById.get(contentId) ?? null
  )
}

const maxHydratedPresenterContentItems = 80

function mergeHydratedPresenterContentItems(
  currentItems: readonly ContentItem[],
  incomingItems: readonly ContentItem[],
): readonly ContentItem[] {
  const itemsById = new Map<string, ContentItem>()

  for (const item of [...currentItems, ...incomingItems]) {
    itemsById.delete(item.id)
    itemsById.set(item.id, item)
  }

  return [...itemsById.values()].slice(-maxHydratedPresenterContentItems)
}
