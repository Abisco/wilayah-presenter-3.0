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
  getSequentialSourceBrowseContentId,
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
  const hasHydrated = useRef(false)
  const rememberHydratedContentItems = useCallback((items: readonly ContentItem[]) => {
    setHydratedContentItems((currentItems) =>
      mergeHydratedPresenterContentItems(currentItems, items),
    )
  }, [])
  const contentById = useMemo(
    () =>
      new Map(
        [...contentLibrary.items, ...hydratedContentItems].map((item) => [
          item.id,
          item,
        ]),
      ),
    [contentLibrary.items, hydratedContentItems],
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
  const hydrateSequentialSourceContentItem = useCallback(
    async (contentId: string, offset: 1 | -1) => {
      const candidateContentId = getSequentialSourceBrowseContentId(contentId, offset)

      if (!candidateContentId) {
        return null
      }

      return (
        getCachedContentItem(candidateContentId) ??
        hydrateContentItem(candidateContentId)
      )
    },
    [getCachedContentItem, hydrateContentItem],
  )
  const resolveAdjacentSourceBrowseContentId = useCallback(
    async (contentId: string, direction: 'next' | 'previous') => {
      const sequentialContent = await hydrateSequentialSourceContentItem(
        contentId,
        direction === 'next' ? 1 : -1,
      )

      if (sequentialContent) {
        return sequentialContent.id
      }

      return direction === 'next'
        ? getNextSourceBrowseContentId(contentId, contentLibrary)
        : getPreviousSourceBrowseContentId(contentId, contentLibrary)
    },
    [contentLibrary, hydrateSequentialSourceContentItem],
  )
  const navigateSourceBrowse = useCallback(
    (startingContentId: string, direction: 'next' | 'previous') => {
      void resolveAdjacentSourceBrowseContentId(startingContentId, direction).then(
        (contentId) => {
          setState((current) =>
            current.mode === 'source-browse' &&
            current.browseContentId === startingContentId
              ? presentSourceBrowseContent(current, contentId)
              : current,
          )
        },
      )
    },
    [resolveAdjacentSourceBrowseContentId],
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

  const presentContentNow = useCallback(
    (content: ContentItem) => {
      rememberHydratedContentItems([content])
      setState((current) =>
        isSourceBrowsableContent(content)
          ? presentSourceBrowseContent(current, content.id)
          : presentTemporaryContent(current, content.id),
      )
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

  const selectEntry = useCallback((index: number) => {
    setState((current) => selectQueueIndex(current, index))
  }, [])

  const next = useCallback(() => {
    if (state.mode === 'playlist') {
      setState((current) => goToNextQueueItem(current))
      return
    }

    navigateSourceBrowse(state.browseContentId, 'next')
  }, [navigateSourceBrowse, state.browseContentId, state.mode])

  const previous = useCallback(() => {
    if (state.mode === 'playlist') {
      setState((current) => goToPreviousQueueItem(current))
      return
    }

    navigateSourceBrowse(state.browseContentId, 'previous')
  }, [navigateSourceBrowse, state.browseContentId, state.mode])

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

      setState((current) =>
        applyPresenterHotkeyAction(current, action, {
          getNextContentId: (contentId) =>
            getNextSourceBrowseContentId(contentId, contentLibrary),
          getPreviousContentId: (contentId) =>
            getPreviousSourceBrowseContentId(contentId, contentLibrary),
        }),
      )
    },
    [contentLibrary, next, previous],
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
