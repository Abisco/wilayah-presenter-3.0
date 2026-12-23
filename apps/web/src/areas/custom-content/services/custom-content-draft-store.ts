import type { KeyValueStorage } from '../../../lib/browser-storage'
import {
  defaultCustomContentInput,
  isCustomContentDraftPristine,
} from './custom-content-draft-state'
import type { CustomContentDraftInput } from './custom-content-library'

export const customContentDraftStorageKey = 'wilayah-presenter:v3:notice-draft'

const draftVersion = 1
const kinds: readonly string[] = ['announcement', 'custom_text', 'lecture_note']
const modes: readonly string[] = ['static_text', 'manual_timer']
const textFields = [
  'title',
  'primaryText',
  'primaryLanguage',
  'translationText',
  'translationLanguage',
  'transliterationText',
  'transliterationLanguage',
  'preferredOutputLook',
] as const

export interface StoredCustomContentDraft {
  input: CustomContentDraftInput
  /** True when the draft was presented or queued after the operator last edited it. */
  sent: boolean
}

/**
 * The notice draft saved on this device, or null when none is stored or what is stored cannot
 * be trusted. A bad value is ignored, never repaired into something that could go on air.
 */
export function readStoredCustomContentDraft(
  storage: KeyValueStorage | null,
): StoredCustomContentDraft | null {
  let value: unknown

  try {
    const raw = storage?.getItem(customContentDraftStorageKey)

    value = raw ? JSON.parse(raw) : null
  } catch {
    return null
  }

  if (!isRecord(value) || value.version !== draftVersion || !isRecord(value.input)) {
    return null
  }

  const stored = value.input

  if (
    typeof stored.kind !== 'string' ||
    !kinds.includes(stored.kind) ||
    textFields.some((field) => typeof stored[field] !== 'string') ||
    (stored.mode !== undefined &&
      (typeof stored.mode !== 'string' || !modes.includes(stored.mode)))
  ) {
    return null
  }

  const timer = readTimer(stored.timer)

  if (timer === false) {
    return null
  }

  const draft = stored as unknown as CustomContentDraftInput

  return {
    sent: value.sent === true,
    input: {
      ...(draft.mode ? { mode: draft.mode } : {}),
      ...(timer ? { timer } : {}),
      kind: draft.kind,
      title: draft.title,
      primaryText: draft.primaryText,
      primaryLanguage: draft.primaryLanguage,
      translationText: draft.translationText,
      translationLanguage: draft.translationLanguage,
      transliterationText: draft.transliterationText,
      transliterationLanguage: draft.transliterationLanguage,
      preferredOutputLook: draft.preferredOutputLook,
    },
  }
}

/**
 * Keeps the draft across a reload, in step with the editor. An empty draft removes the entry.
 * `sent` marks a draft that was presented or queued, so a reload can say so.
 */
export function writeStoredCustomContentDraft(
  storage: KeyValueStorage | null,
  input: CustomContentDraftInput,
  sent = false,
): void {
  try {
    if (isCustomContentDraftPristine(input, defaultCustomContentInput)) {
      storage?.removeItem(customContentDraftStorageKey)
      return
    }

    storage?.setItem(
      customContentDraftStorageKey,
      JSON.stringify({ version: draftVersion, input, sent }),
    )
  } catch {
    // Not remembered across a reload, but the draft still works.
  }
}

export function clearStoredCustomContentDraft(storage: KeyValueStorage | null): void {
  try {
    storage?.removeItem(customContentDraftStorageKey)
  } catch {
    // Nothing to clear if the store cannot be reached.
  }
}

function readTimer(value: unknown): CustomContentDraftInput['timer'] | undefined | false {
  if (value === undefined) {
    return undefined
  }

  if (
    !isRecord(value) ||
    typeof value.label !== 'string' ||
    typeof value.supportingText !== 'string' ||
    typeof value.durationSeconds !== 'number' ||
    !Number.isFinite(value.durationSeconds)
  ) {
    return false
  }

  return {
    durationSeconds: value.durationSeconds,
    label: value.label,
    supportingText: value.supportingText,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
