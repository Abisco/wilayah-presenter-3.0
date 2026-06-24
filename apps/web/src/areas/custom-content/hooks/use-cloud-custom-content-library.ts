import { useEffect, useMemo, useState } from 'react'
import type { ContentItem } from '@wilayah/domain'
import type { CloudAuthState } from '../../auth'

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
}

export class CloudCustomContentSaveUnavailableError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CloudCustomContentSaveUnavailableError'
  }
}

export function useCloudCustomContentLibrary(
  authState: CloudAuthState,
): UseCloudCustomContentLibraryResult {
  const setup = useMemo(
    () => createBrowserCloudCustomContentRepository(import.meta.env),
    [],
  )
  const [drafts, setDrafts] = useState<readonly CustomContentDraft[]>([])
  const items = useMemo(() => drafts.map(createContentItemFromCustomDraft), [drafts])
  const signedInState = authState.status === 'signed-in' ? authState : null
  const canSave = Boolean(signedInState && setup.ok)
  const message = getCloudSaveMessage({ authState, setupOk: setup.ok })

  useEffect(() => {
    if (!signedInState || !setup.ok) {
      setDrafts([])
      return
    }

    let active = true
    const userId = signedInState.session.user.id

    setup.repository.list(userId).then(
      (nextDrafts) => {
        if (active) {
          setDrafts(nextDrafts)
        }
      },
      () => {
        if (active) {
          setDrafts([])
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
    const savedDraft = await setup.repository.save({
      draft,
      userId: signedInState.session.user.id,
    })
    const nextDrafts = await setup.repository.list(signedInState.session.user.id)

    setDrafts(nextDrafts)

    return createContentItemFromCustomDraft(savedDraft)
  }

  async function deleteContent(id: string): Promise<void> {
    if (!signedInState || !setup.ok) {
      throw new CloudCustomContentSaveUnavailableError(message)
    }

    await setup.repository.remove({
      id,
      userId: signedInState.session.user.id,
    })

    setDrafts(await setup.repository.list(signedInState.session.user.id))
  }

  return {
    canSave,
    drafts,
    items,
    message,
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
  return globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)
}
