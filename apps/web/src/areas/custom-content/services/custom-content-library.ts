import { createTextSegment } from '@wilayah/domain'
import type { ContentItem, ContentKind, OutputLookKind } from '@wilayah/domain'
import type { CloudRecordSyncMetadata } from '@wilayah/data/browser'

import type { KeyValueStorage } from '../../../lib/browser-storage'

export type CustomContentKind = Extract<
  ContentKind,
  'announcement' | 'custom_text' | 'lecture_note'
>

export interface CustomContentDraftInput {
  kind: CustomContentKind
  title: string
  primaryText: string
  primaryLanguage: string
  translationText: string
  translationLanguage: string
  transliterationText: string
  transliterationLanguage: string
  preferredOutputLook: OutputLookKind
}

export interface CustomContentDraft extends CustomContentDraftInput {
  schemaVersion: 1
  id: string
  createdAt: string
  sync?: CloudRecordSyncMetadata
  updatedAt: string
}

export interface CustomContentDraftFieldErrors {
  kind?: string
  title?: string
  primaryText?: string
  primaryLanguage?: string
  translationText?: string
  translationLanguage?: string
  transliterationText?: string
  transliterationLanguage?: string
}

export type CustomContentDraftValidationResult =
  | {
      ok: true
      input: CustomContentDraftInput
    }
  | {
      ok: false
      fieldErrors: CustomContentDraftFieldErrors
    }

export interface CustomContentDraftFactoryOptions {
  createdAt?: string
  id?: string
  now?: Date
}

export interface CustomContentLibrarySaveOptions {
  id?: string
}

export interface CustomContentLibrary {
  list(): readonly CustomContentDraft[]
  save(
    input: CustomContentDraftInput,
    options?: CustomContentLibrarySaveOptions,
  ): CustomContentDraft
  remove(id: string): void
  clear(): void
}

export const customContentLibraryStorageKey =
  'wilayah-presenter:v3:custom-content-library'

const maxStoredDrafts = 100
const maxTitleLength = 120
const maxTextLength = 8_000
const validCustomContentKinds: readonly CustomContentKind[] = [
  'announcement',
  'custom_text',
  'lecture_note',
]

export function createCustomContentDraft(
  input: CustomContentDraftInput,
  options: CustomContentDraftFactoryOptions = {},
): CustomContentDraft {
  const validation = validateCustomContentDraftInput(input)

  if (!validation.ok) {
    throw new CustomContentValidationError(validation.fieldErrors)
  }

  const now = options.now ?? new Date()
  const nowIso = now.toISOString()

  return {
    schemaVersion: 1,
    id: options.id ?? createCustomContentDraftId(validation.input.kind, now),
    ...validation.input,
    createdAt: options.createdAt ?? nowIso,
    updatedAt: nowIso,
  }
}

export function createContentItemFromCustomDraft(draft: CustomContentDraft): ContentItem {
  const segments = [
    createTextSegment({
      id: `${draft.id}:primary`,
      role: 'primary',
      text: draft.primaryText,
      language: draft.primaryLanguage,
    }),
    ...(draft.translationText
      ? [
          createTextSegment({
            id: `${draft.id}:translation`,
            role: 'translation',
            text: draft.translationText,
            language: draft.translationLanguage,
          }),
        ]
      : []),
    ...(draft.transliterationText
      ? [
          createTextSegment({
            id: `${draft.id}:transliteration`,
            role: 'transliteration',
            text: draft.transliterationText,
            language: draft.transliterationLanguage,
          }),
        ]
      : []),
  ]

  return {
    id: draft.id,
    kind: draft.kind,
    title: draft.title,
    segments,
    source: {
      sourceKind: 'manual',
      label: 'Manual local entry',
      referenceLabel: getCustomContentKindLabel(draft.kind),
    },
    tags: [],
    moderationState: 'private',
    createdAt: draft.createdAt,
    updatedAt: draft.updatedAt,
  }
}

export function validateCustomContentDraftInput(
  input: CustomContentDraftInput,
): CustomContentDraftValidationResult {
  const fieldErrors: CustomContentDraftFieldErrors = {}
  const kind = input.kind
  const title = input.title.trim() || inferCustomContentTitle(input.primaryText)
  const primaryText = input.primaryText.trim()
  const primaryLanguage = normalizeLanguage(input.primaryLanguage)
  const translationText = input.translationText.trim()
  const translationLanguage = normalizeLanguage(input.translationLanguage)
  const transliterationText = input.transliterationText.trim()
  const transliterationLanguage = normalizeLanguage(input.transliterationLanguage)

  if (!validCustomContentKinds.includes(kind)) {
    fieldErrors.kind = 'Choose announcement, custom text, or lecture note.'
  }

  if (!title) {
    fieldErrors.title = 'Add a title.'
  } else if (title.length > maxTitleLength) {
    fieldErrors.title = `Keep the title under ${maxTitleLength} characters.`
  }

  if (!primaryText) {
    fieldErrors.primaryText = 'Add text to present.'
  } else if (primaryText.length > maxTextLength) {
    fieldErrors.primaryText = `Keep text under ${maxTextLength} characters.`
  }

  if (!primaryLanguage) {
    fieldErrors.primaryLanguage = 'Choose a language.'
  }

  if (translationText.length > maxTextLength) {
    fieldErrors.translationText = `Keep translation under ${maxTextLength} characters.`
  }

  if (translationText && !translationLanguage) {
    fieldErrors.translationLanguage = 'Choose a translation language.'
  }

  if (transliterationText.length > maxTextLength) {
    fieldErrors.transliterationText = `Keep transliteration under ${maxTextLength} characters.`
  }

  if (transliterationText && !transliterationLanguage) {
    fieldErrors.transliterationLanguage = 'Choose a transliteration language.'
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      fieldErrors,
    }
  }

  return {
    ok: true,
    input: {
      kind,
      title,
      primaryText,
      primaryLanguage,
      translationText,
      translationLanguage,
      transliterationText,
      transliterationLanguage,
      preferredOutputLook: input.preferredOutputLook,
    },
  }
}

export function createLocalCustomContentLibrary(
  storage: KeyValueStorage,
): CustomContentLibrary {
  return {
    list() {
      return readLocalCustomContentDrafts(storage)
    },
    save(input, options = {}) {
      const existingDrafts = readLocalCustomContentDrafts(storage)
      const existingDraft = options.id
        ? existingDrafts.find((draft) => draft.id === options.id)
        : null
      const createdDraft = createCustomContentDraft(input, {
        ...(existingDraft ? { createdAt: existingDraft.createdAt } : {}),
        ...(options.id ? { id: options.id } : {}),
      })
      const nextDraft = existingDraft ? createdDraft : createdDraft
      const otherDrafts = existingDrafts.filter((draft) => draft.id !== nextDraft.id)
      const nextDrafts = [nextDraft, ...otherDrafts].slice(0, maxStoredDrafts)

      writeLocalCustomContentDrafts(storage, nextDrafts)

      return nextDraft
    },
    remove(id) {
      writeLocalCustomContentDrafts(
        storage,
        readLocalCustomContentDrafts(storage).filter((draft) => draft.id !== id),
      )
    },
    clear() {
      storage.removeItem(customContentLibraryStorageKey)
    },
  }
}

export function readLocalCustomContentDrafts(
  storage: KeyValueStorage,
): readonly CustomContentDraft[] {
  const rawValue = storage.getItem(customContentLibraryStorageKey)

  if (!rawValue) {
    return []
  }

  try {
    const parsedValue: unknown = JSON.parse(rawValue)

    if (!Array.isArray(parsedValue)) {
      return []
    }

    return parsedValue.flatMap((item) => (isCustomContentDraft(item) ? [item] : []))
  } catch {
    return []
  }
}

export function writeLocalCustomContentDrafts(
  storage: KeyValueStorage,
  drafts: readonly CustomContentDraft[],
): void {
  storage.setItem(
    customContentLibraryStorageKey,
    JSON.stringify(drafts.slice(0, maxStoredDrafts)),
  )
}

export class CustomContentValidationError extends Error {
  readonly fieldErrors: CustomContentDraftFieldErrors

  constructor(fieldErrors: CustomContentDraftFieldErrors) {
    super('Custom content draft is invalid.')
    this.name = 'CustomContentValidationError'
    this.fieldErrors = fieldErrors
  }
}

function inferCustomContentTitle(text: string): string {
  const normalizedText = text.trim().replaceAll(/\s+/g, ' ')

  if (normalizedText.length <= 48) {
    return normalizedText
  }

  return `${normalizedText.slice(0, 45)}...`
}

function normalizeLanguage(language: string): string {
  return language.trim().toLowerCase() || 'en'
}

function createCustomContentDraftId(kind: CustomContentKind, now: Date): string {
  const timestamp = now.toISOString().replaceAll(/[-:.TZ]/g, '')
  const random = Math.random().toString(36).slice(2, 8)

  return `${kind}:${timestamp}:${random}`
}

function getCustomContentKindLabel(kind: CustomContentKind): string {
  if (kind === 'announcement') {
    return 'Announcement'
  }

  if (kind === 'lecture_note') {
    return 'Lecture note'
  }

  return 'Custom text'
}

function isCustomContentDraft(value: unknown): value is CustomContentDraft {
  if (!isRecord(value) || value.schemaVersion !== 1) {
    return false
  }

  return (
    typeof value.id === 'string' &&
    validCustomContentKinds.includes(value.kind as CustomContentKind) &&
    typeof value.title === 'string' &&
    typeof value.primaryText === 'string' &&
    typeof value.primaryLanguage === 'string' &&
    typeof value.translationText === 'string' &&
    typeof value.translationLanguage === 'string' &&
    typeof value.transliterationText === 'string' &&
    typeof value.transliterationLanguage === 'string' &&
    typeof value.preferredOutputLook === 'string' &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string'
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
