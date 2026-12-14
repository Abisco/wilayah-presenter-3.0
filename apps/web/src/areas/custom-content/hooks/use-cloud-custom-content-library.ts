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
  createBrowserCloudCustomContentRepository,
  createContentItemFromCustomDraft,
  createCustomContentDraft,
} from '../services'
import type {
  CustomContentDraft,
  CustomContentDraftInput,
  CustomContentLibrarySaveOptions,
} from '../services'

export interface UseCloudCustomContentLibraryResult {
  canSave: boolean
  drafts: readonly CustomContentDraft[]
  items: readonly ContentItem[]
  message: string
  saveContent: (
    input: CustomContentDraftInput,
    options?: CustomContentLibrarySaveOptions,
  ) => Promise<ContentItem>
  createTemporaryContent: (input: CustomContentDraftInput) => ContentItem
  deleteContent: (id: string) => Promise<void>
  sync: CloudRecordSyncMetadata
}

export class CloudCustomContentSaveUnavailableError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CloudCustomContentSaveUnavailableError'
  }
}

interface LoadedCloudCustomContentDrafts {
  userId: string
  drafts: readonly CustomContentDraft[]
}

const emptyCustomContentDrafts: readonly CustomContentDraft[] = []

export function useCloudCustomContentLibrary(
  authState: CloudAuthState,
): UseCloudCustomContentLibraryResult {
  const setup = useMemo(
    () => createBrowserCloudCustomContentRepository(import.meta.env),
    [],
  )
  const [loadedDrafts, setLoadedDrafts] = useState<LoadedCloudCustomContentDrafts | null>(
    null,
  )
  const [sync, setSync] = useState<CloudRecordSyncMetadata>(localOnlySyncMetadata)
  const signedInState = authState.status === 'signed-in' ? authState : null
  const signedInUserId = signedInState ? signedInState.session.user.id : null
  const drafts =
    setup.ok && loadedDrafts?.userId === signedInUserId
      ? loadedDrafts.drafts
      : emptyCustomContentDrafts
  const items = useMemo(() => drafts.map(createContentItemFromCustomDraft), [drafts])
  const canSave = Boolean(signedInState && setup.ok)
  const message = getCloudSaveMessage({ authState, setupOk: setup.ok })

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
        (nextDrafts) => {
          if (active) {
            setLoadedDrafts({ userId, drafts: nextDrafts })
            setSync(createSyncedMetadata(nextDrafts))
          }
        },
        (error: unknown) => {
          if (active) {
            setLoadedDrafts({ userId, drafts: [] })
            setSync(createCloudSyncErrorMetadata(error))
          }
        },
      )

    return () => {
      active = false
    }
  }, [setup, signedInState])

  function createTemporaryContent(input: CustomContentDraftInput): ContentItem {
    return createContentItemFromCustomDraft(
      createCustomContentDraft(input, {
        id: createTemporaryCustomContentId(input.kind),
      }),
    )
  }

  async function saveContent(
    input: CustomContentDraftInput,
    options?: CustomContentLibrarySaveOptions,
  ): Promise<ContentItem> {
    if (!signedInState || !setup.ok) {
      throw new CloudCustomContentSaveUnavailableError(message)
    }

    const existingDraft = options?.id
      ? drafts.find((draft) => draft.id === options.id)
      : null
    const draft = createCustomContentDraft(input, {
      ...(existingDraft ? { createdAt: existingDraft.createdAt } : {}),
      id: options?.id ?? createRandomId(),
    })
    setSync(syncingSyncMetadata)

    try {
      const savedDraft = await setup.repository.save({
        draft,
        userId: signedInState.session.user.id,
      })
      const nextDrafts = await setup.repository.list(signedInState.session.user.id)

      setLoadedDrafts({
        userId: signedInState.session.user.id,
        drafts: nextDrafts,
      })
      setSync(createSyncedMetadata(nextDrafts))

      return createContentItemFromCustomDraft(savedDraft)
    } catch (error) {
      setSync(createCloudSyncErrorMetadata(error))
      throw error
    }
  }

  async function deleteContent(id: string): Promise<void> {
    if (!signedInState || !setup.ok) {
      throw new CloudCustomContentSaveUnavailableError(message)
    }

    setSync(syncingSyncMetadata)

    try {
      await setup.repository.remove({
        id,
        userId: signedInState.session.user.id,
      })

      const nextDrafts = await setup.repository.list(signedInState.session.user.id)

      setLoadedDrafts({
        userId: signedInState.session.user.id,
        drafts: nextDrafts,
      })
      setSync(createSyncedMetadata(nextDrafts))
    } catch (error) {
      setSync(createCloudSyncErrorMetadata(error))
      throw error
    }
  }

  return {
    canSave,
    drafts,
    items,
    message,
    sync: signedInState && setup.ok ? sync : localOnlySyncMetadata,
    createTemporaryContent,
    deleteContent,
    saveContent,
  }
}

function getCloudSaveMessage(input: {
  authState: CloudAuthState
  setupOk: boolean
}): string {
  if (!input.setupOk) {
    return 'Cloud saves are not configured in this environment.'
  }

  if (input.authState.status !== 'signed-in') {
    return 'Sign in to save announcements across devices.'
  }

  return ''
}

function createTemporaryCustomContentId(kind: string): string {
  return `temporary:${kind}:${createRandomId()}`
}

function createRandomId(): string {
  const browserGlobal = globalThis as unknown as {
    crypto?: { randomUUID?: () => string }
  }

  return browserGlobal.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)
}
