import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import type { ContentItem, OutputLookKind } from '@wilayah/domain'

import { getBrowserStorage } from '../../../lib/browser-storage'
import {
  addQueueEntry,
  applyContentEdit,
  applyPresenterSessionAction,
  createPresenterSessionState,
  createQueueEntryFromContent,
  getNextSourceBrowseContentId,
  getLiveReference,
  getOnAirPresenterState,
  getPreviousSourceBrowseContentId,
  getSelectedDisplaySettings,
  getSequentialSourceBrowseContentId,
  isSelectionOnAir,
  presenterSessionStorageKey,
  resolveOnAirOutputLook,
  restorePresenterSessionState,
  savePresenterSessionState,
  setOperatorOutputLook,
  setPresenterFollowRoomInvite,
  updatePresenterDisplaySettings,
} from '../services'
import type {
  OutputLookSource,
  PresentNowOptions,
  PresenterDisplaySettings,
  PresenterFollowRoomInvite,
  PresenterHotkeyAction,
  PresenterMode,
  PresenterSessionAction,
  PresenterSessionState,
  PresenterStepDirection,
} from '../services'
import {
  getPhaseOneContentItem,
  phaseOneFallbackQuranLibrary,
} from '../services/phase-one-content'
import type { PhaseOneQuranLibrary } from '../services/phase-one-content'

export interface UsePresenterSessionResult {
  /** The session with the on-air look in `display`. The selection is `selectedContent`. */
  state: PresenterSessionState
  selectedContent: ContentItem | null
  selectedDisplay: PresenterDisplaySettings
  selectionOnAir: boolean
  liveContent: ContentItem | null
  hasTemporaryContent: boolean
  previousContent: ContentItem | null
  nextContent: ContentItem | null
  setOutputLook: (look: OutputLookKind) => void
  setDisplay: (display: Partial<PresenterDisplaySettings>) => void
  setFollowRoomInvite: (invite: PresenterFollowRoomInvite | null) => void
  setMode: (mode: PresenterMode) => void
  outputLookSource: OutputLookSource
  selectContent: (content: ContentItem) => void
  presentSelection: () => void
  presentContentNow: (content: ContentItem, options?: PresentNowOptions) => void
  updateActiveContent: (content: ContentItem) => void
  addContentToQueue: (content: ContentItem, options?: PresentNowOptions) => void
  removeEntry: (entryId: string) => void
  selectEntry: (index: number) => void
  toggleBlank: () => void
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
  const applyAction = useSessionActionApplier({ contentById, contentLibrary })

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

  const liveContentId = state.live?.contentId

  useEffect(() => {
    const contentIds = [state.selectedContentId, liveContentId].filter(
      (contentId): contentId is string =>
        contentId !== undefined && !getCachedContentItem(contentId),
    )

    if (contentIds.length === 0) {
      return
    }

    let active = true

    for (const contentId of new Set(contentIds)) {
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
    liveContentId,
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
      const blankedAtRequest = current.blanked
      const liveAtRequest = getLiveReference(current)

      void hydrateSequentialSourceContentItem(
        startingContentId,
        direction === 'next' ? 1 : -1,
      ).then((content) => {
        if (!content) {
          return
        }

        setState((latest) =>
          applyAction(latest, {
            type: 'step-to-hydrated-source',
            fromContentId: startingContentId,
            contentId: content.id,
            blankedAtRequest,
            liveAtRequest,
          }),
        )
      })
    },
    [applyAction, hydrateSequentialSourceContentItem, navigationContentLibrary],
  )

  const selectedContent = getPresenterContentItem(
    state.selectedContentId,
    contentLibrary,
    contentById,
    state.activeContentSnapshot,
  )
  const liveContent = state.live
    ? getPresenterContentItem(
        state.live.contentId,
        contentLibrary,
        contentById,
        state.live.contentSnapshot,
      )
    : null
  const onAirState = useMemo(() => getOnAirPresenterState(state), [state])
  const selectedDisplay = useMemo(() => getSelectedDisplaySettings(state), [state])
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
      setState((current) => applyAction(current, { type: 'set-mode', mode }))
    },
    [applyAction],
  )

  const selectContent = useCallback(
    (content: ContentItem) => {
      rememberHydratedContentItems([content])
      setState((current) => applyAction(current, { type: 'select-content', content }))
    },
    [applyAction, rememberHydratedContentItems],
  )

  const presentSelection = useCallback(() => {
    setState((current) => applyAction(current, { type: 'present-selection' }))
  }, [applyAction])

  const presentContentNow = useCallback(
    (content: ContentItem, options: PresentNowOptions = {}) => {
      rememberHydratedContentItems([content])
      setState((current) =>
        applyAction(current, { type: 'present-content', content, options }),
      )
    },
    [applyAction, rememberHydratedContentItems],
  )

  const updateActiveContent = useCallback(
    (content: ContentItem) => {
      rememberHydratedContentItems([content])
      setState((current) => applyContentEdit(current, content))
    },
    [rememberHydratedContentItems],
  )

  const addContentToQueue = useCallback(
    (content: ContentItem, options: PresentNowOptions = {}) => {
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

  const removeEntry = useCallback(
    (entryId: string) => {
      setState((current) => applyAction(current, { type: 'remove-entry', entryId }))
    },
    [applyAction],
  )

  const selectEntry = useCallback(
    (index: number) => {
      setState((current) => applyAction(current, { type: 'select-entry', index }))
    },
    [applyAction],
  )

  const stepSession = useCallback(
    (direction: PresenterStepDirection) => {
      requestSparseSourceBrowseHydration(direction)
      setState((current) =>
        applyAction(current, {
          type: 'step',
          direction,
          navigation: {
            getNextContentId: (contentId) =>
              getNextSourceBrowseContentId(contentId, navigationContentLibrary),
            getPreviousContentId: (contentId) =>
              getPreviousSourceBrowseContentId(contentId, navigationContentLibrary),
          },
        }),
      )
    },
    [applyAction, navigationContentLibrary, requestSparseSourceBrowseHydration],
  )
  const toggleBlank = useCallback(() => {
    setState((current) => applyAction(current, { type: 'toggle-blank' }))
  }, [applyAction])
  const next = useCallback(() => stepSession('next'), [stepSession])
  const previous = useCallback(() => stepSession('previous'), [stepSession])

  const applyHotkeyAction = useCallback(
    (action: Exclude<PresenterHotkeyAction, 'focus-search' | 'open-output'>) => {
      if (action === 'next' || action === 'previous') {
        stepSession(action)
        return
      }

      if (action === 'toggle-blank') {
        toggleBlank()
        return
      }

      if (action === 'present-selection') {
        presentSelection()
        return
      }

      setState((current) => applyAction(current, { type: 'display-hotkey', action }))
    },
    [applyAction, presentSelection, stepSession, toggleBlank],
  )

  const openOutputWindow = useCallback(() => {
    window.open('/output', 'wilayah-output')
  }, [])

  return {
    state: onAirState,
    outputLookSource: resolveOnAirOutputLook(state).source,
    selectedContent,
    selectedDisplay,
    selectionOnAir: isSelectionOnAir(state),
    liveContent,
    hasTemporaryContent,
    previousContent,
    nextContent,
    setOutputLook,
    setDisplay,
    setFollowRoomInvite,
    setMode,
    selectContent,
    presentSelection,
    presentContentNow,
    updateActiveContent,
    addContentToQueue,
    removeEntry,
    selectEntry,
    toggleBlank,
    next,
    previous,
    applyHotkeyAction,
    openOutputWindow,
  }
}

function useSessionActionApplier(input: {
  contentById: ReadonlyMap<string, ContentItem>
  contentLibrary: PresenterSessionContentLibrary
}) {
  return useCallback(
    (current: PresenterSessionState, action: PresenterSessionAction) =>
      applyPresenterSessionAction(current, action, (contentId, snapshot) =>
        getPresenterContentItem(
          contentId,
          input.contentLibrary,
          input.contentById,
          snapshot,
        ),
      ),
    [input.contentById, input.contentLibrary],
  )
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
