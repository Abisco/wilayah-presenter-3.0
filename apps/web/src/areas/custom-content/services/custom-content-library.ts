import { createManualCountdownTimerSpec, createTextSegment } from '@wilayah/domain'
import type { ContentItem, ContentKind, OutputLookKind } from '@wilayah/domain'
import type { CloudRecordSyncMetadata } from '@wilayah/data/browser'

import type { KeyValueStorage } from '../../../lib/browser-storage'

export type CustomContentKind = Extract<
  ContentKind,
  'announcement' | 'custom_text' | 'lecture_note'
>

export type CustomContentDraftMode = 'static_text' | 'manual_timer'

export interface CustomContentManualTimerDraft {
  label: string
  durationSeconds: number
  supportingText: string
}

export interface CustomContentDraftInput {
  kind: CustomContentKind
  mode?: CustomContentDraftMode
  title: string
  primaryText: string
  primaryLanguage: string
  translationText: string
  translationLanguage: string
  transliterationText: string
  transliterationLanguage: string
  preferredOutputLook: OutputLookKind
  timer?: CustomContentManualTimerDraft
}

export interface ValidatedCustomContentDraftInput extends Omit<
  CustomContentDraftInput,
  'mode' | 'timer'
> {
  mode: CustomContentDraftMode
  timer?: CustomContentManualTimerDraft
}

export interface CustomContentDraft extends ValidatedCustomContentDraftInput {
  schemaVersion: 2
  id: string
  createdAt: string
  sync?: CloudRecordSyncMetadata
  updatedAt: string
}

export interface CustomContentDraftFieldErrors {
  kind?: string
  mode?: string
  title?: string
  primaryText?: string
  primaryLanguage?: string
  translationText?: string
  translationLanguage?: string
  timerDurationSeconds?: string
  timerLabel?: string
  timerSupportingText?: string
  transliterationText?: string
  transliterationLanguage?: string
}

export type CustomContentDraftValidationResult =
  | {
      ok: true
      input: ValidatedCustomContentDraftInput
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
const maxTimerDurationSeconds = 12 * 60 * 60
const validCustomContentDraftModes: readonly CustomContentDraftMode[] = [
  'static_text',
  'manual_timer',
]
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
    schemaVersion: 2,
    id: options.id ?? createCustomContentDraftId(validation.input.kind, now),
    ...validation.input,
    createdAt: options.createdAt ?? nowIso,
    updatedAt: nowIso,
  }
}

export function createContentItemFromCustomDraft(draft: CustomContentDraft): ContentItem {
  const announcementTimer =
    draft.mode === 'manual_timer' && draft.timer
      ? createManualCountdownTimerSpec({
          label: draft.timer.label,
          durationSeconds: draft.timer.durationSeconds,
          language: draft.primaryLanguage,
          supportingText: draft.timer.supportingText,
        })
      : undefined
  const segments = draft.mode === 'static_text' ? createStaticTextSegments(draft) : []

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
    ...(announcementTimer ? { announcementTimer } : {}),
  }
}

function createStaticTextSegments(draft: CustomContentDraft): ContentItem['segments'] {
  return [
    ...(draft.primaryText
      ? [
          createTextSegment({
            id: `${draft.id}:primary`,
            role: 'primary',
            text: draft.primaryText,
            language: draft.primaryLanguage,
          }),
        ]
      : []),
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
}

export function validateCustomContentDraftInput(
  input: CustomContentDraftInput,
): CustomContentDraftValidationResult {
  const fieldErrors: CustomContentDraftFieldErrors = {}
  const kind = input.kind
  const mode = normalizeCustomContentDraftMode(input.mode)
  const primaryText = input.primaryText.trim()
  const primaryLanguage = normalizeLanguage(input.primaryLanguage)
  const translationText = input.translationText.trim()
  const translationLanguage = normalizeLanguage(input.translationLanguage)
  const transliterationText = input.transliterationText.trim()
  const transliterationLanguage = normalizeLanguage(input.transliterationLanguage)
  const timer = normalizeManualTimerDraft(input.timer)
  const titleSeed = mode === 'manual_timer' ? timer.label || primaryText : primaryText
  const title = input.title.trim() || inferCustomContentTitle(titleSeed)

  if (!validCustomContentKinds.includes(kind)) {
    fieldErrors.kind = 'Choose announcement, custom text, or lecture note.'
  }

  if (!mode) {
    fieldErrors.mode = 'Choose static text or manual timer.'
  }

  if (!title) {
    fieldErrors.title = 'Add a title.'
  } else if (title.length > maxTitleLength) {
    fieldErrors.title = `Keep the title under ${maxTitleLength} characters.`
  }

  if (mode === 'static_text') {
    if (!primaryText) {
      fieldErrors.primaryText = 'Add text to present.'
    } else if (primaryText.length > maxTextLength) {
      fieldErrors.primaryText = `Keep text under ${maxTextLength} characters.`
    }
  }

  if (mode === 'manual_timer') {
    if (kind !== 'announcement' && validCustomContentKinds.includes(kind)) {
      fieldErrors.kind = 'Timers can only be saved as announcements.'
    }

    if (!timer.label) {
      fieldErrors.timerLabel = 'Add timer label text.'
    } else if (timer.label.length > maxTitleLength) {
      fieldErrors.timerLabel = `Keep timer label under ${maxTitleLength} characters.`
    }

    if (!Number.isFinite(timer.durationSeconds)) {
      fieldErrors.timerDurationSeconds = 'Set a timer duration.'
    } else if (!Number.isInteger(timer.durationSeconds)) {
      fieldErrors.timerDurationSeconds = 'Use a whole number of seconds.'
    } else if (timer.durationSeconds <= 0) {
      fieldErrors.timerDurationSeconds = 'Set a duration greater than zero.'
    } else if (timer.durationSeconds > maxTimerDurationSeconds) {
      fieldErrors.timerDurationSeconds = 'Keep timers at 12 hours or less.'
    }

    if (timer.supportingText.length > maxTextLength) {
      fieldErrors.timerSupportingText = `Keep supporting text under ${maxTextLength} characters.`
    }
  }

  if (!primaryLanguage) {
    fieldErrors.primaryLanguage = 'Choose a language.'
  }

  if (mode === 'static_text' && translationText.length > maxTextLength) {
    fieldErrors.translationText = `Keep translation under ${maxTextLength} characters.`
  }

  if (mode === 'static_text' && translationText && !translationLanguage) {
    fieldErrors.translationLanguage = 'Choose a translation language.'
  }

  if (mode === 'static_text' && transliterationText.length > maxTextLength) {
    fieldErrors.transliterationText = `Keep transliteration under ${maxTextLength} characters.`
  }

  if (mode === 'static_text' && transliterationText && !transliterationLanguage) {
    fieldErrors.transliterationLanguage = 'Choose a transliteration language.'
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      fieldErrors,
    }
  }

  const validatedMode = mode ?? 'static_text'

  return {
    ok: true,
    input: {
      kind,
      mode: validatedMode,
      title,
      primaryText: validatedMode === 'manual_timer' ? '' : primaryText,
      primaryLanguage,
      translationText: validatedMode === 'manual_timer' ? '' : translationText,
      translationLanguage,
      transliterationText: validatedMode === 'manual_timer' ? '' : transliterationText,
      transliterationLanguage,
      preferredOutputLook: input.preferredOutputLook,
      ...(validatedMode === 'manual_timer' ? { timer } : {}),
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

    return parsedValue.flatMap((item) => {
      const draft = readStoredCustomContentDraft(item)

      return draft ? [draft] : []
    })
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

function normalizeCustomContentDraftMode(
  mode: CustomContentDraftInput['mode'] | undefined,
): CustomContentDraftMode | null {
  if (!mode) {
    return 'static_text'
  }

  return validCustomContentDraftModes.includes(mode) ? mode : null
}

function normalizeManualTimerDraft(
  timer: CustomContentDraftInput['timer'] | undefined,
): CustomContentManualTimerDraft {
  return {
    label: typeof timer?.label === 'string' ? timer.label.trim() : '',
    durationSeconds:
      typeof timer?.durationSeconds === 'number' ? timer.durationSeconds : Number.NaN,
    supportingText:
      typeof timer?.supportingText === 'string' ? timer.supportingText.trim() : '',
  }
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

function readStoredCustomContentDraft(value: unknown): CustomContentDraft | null {
  if (
    !isRecord(value) ||
    (value.schemaVersion !== 1 && value.schemaVersion !== 2) ||
    typeof value.id !== 'string' ||
    typeof value.kind !== 'string' ||
    typeof value.title !== 'string' ||
    typeof value.primaryText !== 'string' ||
    typeof value.primaryLanguage !== 'string' ||
    typeof value.translationText !== 'string' ||
    typeof value.translationLanguage !== 'string' ||
    typeof value.transliterationText !== 'string' ||
    typeof value.transliterationLanguage !== 'string' ||
    typeof value.preferredOutputLook !== 'string' ||
    typeof value.createdAt !== 'string' ||
    typeof value.updatedAt !== 'string'
  ) {
    return null
  }

  const storedTimer = readStoredManualTimerDraft(value.timer)
  const validation = validateCustomContentDraftInput({
    kind: value.kind as CustomContentKind,
    ...(typeof value.mode === 'string'
      ? { mode: value.mode as CustomContentDraftMode }
      : {}),
    title: value.title,
    primaryText: value.primaryText,
    primaryLanguage: value.primaryLanguage,
    translationText: value.translationText,
    translationLanguage: value.translationLanguage,
    transliterationText: value.transliterationText,
    transliterationLanguage: value.transliterationLanguage,
    preferredOutputLook: value.preferredOutputLook as OutputLookKind,
    ...(storedTimer ? { timer: storedTimer } : {}),
  })

  if (!validation.ok) {
    return null
  }

  return {
    schemaVersion: 2,
    id: value.id,
    ...validation.input,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  }
}

function readStoredManualTimerDraft(
  value: unknown,
): CustomContentManualTimerDraft | undefined {
  if (!isRecord(value)) {
    return undefined
  }

  return {
    label: typeof value.label === 'string' ? value.label : '',
    durationSeconds:
      typeof value.durationSeconds === 'number' ? value.durationSeconds : Number.NaN,
    supportingText: typeof value.supportingText === 'string' ? value.supportingText : '',
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
