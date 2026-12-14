import { useEffect, useMemo, useState } from 'react'
import type { CloudRecordSyncMetadata } from '@wilayah/data/browser'
import type { ContentItem } from '@wilayah/domain'
import type { CloudAuthState } from '../../auth/hooks'
import {
  createCloudSyncErrorMetadata,
  createSyncedMetadata,
  localOnlySyncMetadata,
  syncingSyncMetadata,
} from '../../../lib/cloud-sync-status'

import {
  createBrowserCloudDeckRepository,
  createContentItemsFromDeckSetDraft,
  rebaseDeckSetDraftId,
} from '../services'
import type { DeckSetDraft } from '../services'

export interface CloudDeckSaveOptions {
  rawText?: string
}

export interface SavedDeckResult {
  draft: DeckSetDraft
  items: readonly ContentItem[]
}

export interface UseCloudDeckLibraryResult {
  canSave: boolean
  decks: readonly DeckSetDraft[]
  items: readonly ContentItem[]
  message: string
  saveDeck: (
    draft: DeckSetDraft,
    options?: CloudDeckSaveOptions,
  ) => Promise<SavedDeckResult>
  createTemporaryDeckResult: (draft: DeckSetDraft) => SavedDeckResult
  deleteDeck: (id: string) => Promise<void>
  sync: CloudRecordSyncMetadata
}

export class CloudDeckSaveUnavailableError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CloudDeckSaveUnavailableError'
  }
}

interface LoadedCloudDecks {
  userId: string
  decks: readonly DeckSetDraft[]
}

const emptyDecks: readonly DeckSetDraft[] = []

export function useCloudDeckLibrary(
  authState: CloudAuthState,
): UseCloudDeckLibraryResult {
  const setup = useMemo(() => createBrowserCloudDeckRepository(import.meta.env), [])
  const [loadedDecks, setLoadedDecks] = useState<LoadedCloudDecks | null>(null)
  const [sync, setSync] = useState<CloudRecordSyncMetadata>(localOnlySyncMetadata)
  const signedInState = authState.status === 'signed-in' ? authState : null
  const signedInUserId = signedInState ? signedInState.session.user.id : null
  const decks =
    setup.ok && loadedDecks?.userId === signedInUserId ? loadedDecks.decks : emptyDecks
  const items = useMemo(() => createContentItemsFromDeckSetDrafts(decks), [decks])
  const canSave = Boolean(signedInState && setup.ok)
  const message = getCloudDeckSaveMessage({ authState, setupOk: setup.ok })

  useEffect(() => {
    if (!signedInState || !setup.ok) {
      return
    }

    let active = true
    const userId = signedInState.session.user.id

    Promise.resolve()
      .then(() => {
        if (active) {
          setSync(syncingSyncMetadata)
        }

        return setup.repository.list(userId)
      })
      .then(
        (nextDecks) => {
          if (active) {
            setLoadedDecks({ userId, decks: nextDecks })
            setSync(createSyncedMetadata(nextDecks))
          }
        },
        (error: unknown) => {
          if (active) {
            setLoadedDecks({ userId, decks: [] })
            setSync(createCloudSyncErrorMetadata(error))
          }
        },
      )

    return () => {
      active = false
    }
  }, [setup, signedInState])

  function createTemporaryDeckResult(draft: DeckSetDraft): SavedDeckResult {
    return createSavedDeckResult(draft)
  }

  async function saveDeck(
    draft: DeckSetDraft,
    options: CloudDeckSaveOptions = {},
  ): Promise<SavedDeckResult> {
    if (!signedInState || !setup.ok) {
      throw new CloudDeckSaveUnavailableError(message)
    }

    const existingDeck = decks.find((candidate) => candidate.id === draft.id)
    const cloudDraft = {
      ...rebaseDeckSetDraftId(draft, isUuid(draft.id) ? draft.id : createRandomId()),
      ...(existingDeck ? { createdAt: existingDeck.createdAt } : {}),
    }
    setSync(syncingSyncMetadata)

    try {
      const savedDeck = await setup.repository.save({
        draft: cloudDraft,
        rawText: options.rawText ?? '',
        userId: signedInState.session.user.id,
      })
      const nextDecks = await setup.repository.list(signedInState.session.user.id)

      setLoadedDecks({
        userId: signedInState.session.user.id,
        decks: nextDecks,
      })
      setSync(createSyncedMetadata(nextDecks))

      return createSavedDeckResult(savedDeck)
    } catch (error) {
      setSync(createCloudSyncErrorMetadata(error))
      throw error
    }
  }

  async function deleteDeck(id: string): Promise<void> {
    if (!signedInState || !setup.ok) {
      throw new CloudDeckSaveUnavailableError(message)
    }

    setSync(syncingSyncMetadata)

    try {
      await setup.repository.remove({
        id,
        userId: signedInState.session.user.id,
      })

      const nextDecks = await setup.repository.list(signedInState.session.user.id)

      setLoadedDecks({
        userId: signedInState.session.user.id,
        decks: nextDecks,
      })
      setSync(createSyncedMetadata(nextDecks))
    } catch (error) {
      setSync(createCloudSyncErrorMetadata(error))
      throw error
    }
  }

  return {
    canSave,
    decks,
    items,
    message,
    sync: signedInState && setup.ok ? sync : localOnlySyncMetadata,
    createTemporaryDeckResult,
    deleteDeck,
    saveDeck,
  }
}

function createContentItemsFromDeckSetDrafts(
  drafts: readonly DeckSetDraft[],
): readonly ContentItem[] {
  return drafts.flatMap((draft) => [...createContentItemsFromDeckSetDraft(draft)])
}

function createSavedDeckResult(draft: DeckSetDraft): SavedDeckResult {
  return {
    draft,
    items: createContentItemsFromDeckSetDraft(draft),
  }
}

function getCloudDeckSaveMessage(input: {
  authState: CloudAuthState
  setupOk: boolean
}): string {
  if (!input.setupOk) {
    return 'Cloud saves are not configured in this environment.'
  }

  if (input.authState.status !== 'signed-in') {
    return 'Sign in to save recitation sets across devices.'
  }

  return ''
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  )
}

function createRandomId(): string {
  const browserGlobal = globalThis as unknown as {
    crypto?: { randomUUID?: () => string }
  }

  return browserGlobal.crypto?.randomUUID?.() ?? createFallbackUuid()
}

function createFallbackUuid(): string {
  const segment = () =>
    Math.floor(Math.random() * 0x10000)
      .toString(16)
      .padStart(4, '0')

  return `${segment()}${segment()}-${segment()}-4${segment().slice(1)}-${(
    0x8 + Math.floor(Math.random() * 4)
  ).toString(16)}${segment().slice(1)}-${segment()}${segment()}${segment()}`
}
