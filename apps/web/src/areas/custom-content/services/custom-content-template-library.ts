import type { KeyValueStorage } from '../../../lib/browser-storage'
import {
  CustomContentValidationError,
  validateCustomContentDraftInput,
} from './custom-content-library'
import type { CustomContentDraftInput } from './custom-content-library'

export interface CustomContentTemplate {
  schemaVersion: 2
  id: string
  title: string
  input: CustomContentDraftInput
  createdAt: string
  updatedAt: string
  builtIn?: boolean
}

export interface CustomContentTemplateInput {
  title: string
  input: CustomContentDraftInput
}

export interface CustomContentTemplateSaveOptions {
  id?: string
}

export interface CustomContentTemplateLibrary {
  list(): readonly CustomContentTemplate[]
  save(
    input: CustomContentTemplateInput,
    options?: CustomContentTemplateSaveOptions,
  ): CustomContentTemplate
  remove(id: string): void
  clearSaved(): void
}

export const customContentTemplateStorageKey =
  'wilayah-presenter:v3:custom-content-templates'

const maxStoredTemplates = 50
const maxTemplateTitleLength = 80

const alertTemplateBase: CustomContentDraftInput = {
  kind: 'announcement',
  title: '',
  primaryText: '',
  primaryLanguage: 'en',
  translationText: '',
  translationLanguage: 'en',
  transliterationText: '',
  transliterationLanguage: 'en',
  preferredOutputLook: 'alert-banner',
}

export const starterCustomContentTemplates: readonly CustomContentTemplate[] = [
  createBuiltInTemplate('template:starter:parking-towing', 'Parking / towing', {
    ...alertTemplateBase,
    title: 'Parking notice',
    primaryText: 'Vehicle [plate number] towing now.',
  }),
  createBuiltInTemplate('template:starter:move-forward', 'Please move forward', {
    ...alertTemplateBase,
    title: 'Please move forward',
    primaryText: 'Please move forward to make room for others.',
    preferredOutputLook: 'lower-third',
  }),
  createBuiltInTemplate('template:starter:maintain-silence', 'Maintain silence', {
    ...alertTemplateBase,
    title: 'Maintain silence',
    primaryText: 'Please maintain silence in the hall.',
    preferredOutputLook: 'lower-third',
  }),
  createBuiltInTemplate('template:starter:program-starting', 'Program starting', {
    ...alertTemplateBase,
    title: 'Program starting',
    primaryText: 'The program will begin shortly.',
    preferredOutputLook: 'full',
  }),
  createBuiltInTemplate('template:starter:ladies-section', 'Ladies section', {
    ...alertTemplateBase,
    title: 'Ladies section',
    primaryText: 'Please make space in the ladies section.',
    preferredOutputLook: 'lower-third',
  }),
]

export function createCustomContentTemplate(
  input: CustomContentTemplateInput,
  options: { createdAt?: string; id?: string; now?: Date } = {},
): CustomContentTemplate {
  const title = input.title.trim() || input.input.title.trim()
  const validation = validateCustomContentDraftInput(input.input)

  if (!title) {
    throw new CustomContentTemplateValidationError('Add a template title.')
  }

  if (title.length > maxTemplateTitleLength) {
    throw new CustomContentTemplateValidationError(
      `Keep the template title under ${maxTemplateTitleLength} characters.`,
    )
  }

  if (!validation.ok) {
    throw new CustomContentValidationError(validation.fieldErrors)
  }

  const now = options.now ?? new Date()
  const nowIso = now.toISOString()

  return {
    schemaVersion: 2,
    id: options.id ?? createCustomContentTemplateId(now),
    title,
    input: cloneCustomContentTemplateInput(validation.input),
    createdAt: options.createdAt ?? nowIso,
    updatedAt: nowIso,
  }
}

export function cloneCustomContentTemplateInput(
  input: CustomContentDraftInput,
): CustomContentDraftInput {
  return {
    ...input,
    ...(input.timer ? { timer: { ...input.timer } } : {}),
  }
}

export function createLocalCustomContentTemplateLibrary(
  storage: KeyValueStorage,
): CustomContentTemplateLibrary {
  return {
    list() {
      return [
        ...starterCustomContentTemplates,
        ...readLocalCustomContentTemplates(storage),
      ]
    },
    save(input, options = {}) {
      const storedTemplates = readLocalCustomContentTemplates(storage)
      const existingTemplate = options.id
        ? storedTemplates.find((template) => template.id === options.id)
        : null
      const editableId = existingTemplate?.builtIn ? undefined : existingTemplate?.id
      const nextTemplate = createCustomContentTemplate(input, {
        ...(existingTemplate ? { createdAt: existingTemplate.createdAt } : {}),
        ...(editableId ? { id: editableId } : {}),
      })
      const existingTemplates = storedTemplates.filter(
        (template) => template.id !== nextTemplate.id,
      )
      const nextTemplates = [nextTemplate, ...existingTemplates].slice(
        0,
        maxStoredTemplates,
      )

      writeLocalCustomContentTemplates(storage, nextTemplates)

      return nextTemplate
    },
    remove(id) {
      writeLocalCustomContentTemplates(
        storage,
        readLocalCustomContentTemplates(storage).filter((template) => template.id !== id),
      )
    },
    clearSaved() {
      storage.removeItem(customContentTemplateStorageKey)
    },
  }
}

export function readLocalCustomContentTemplates(
  storage: KeyValueStorage,
): readonly CustomContentTemplate[] {
  const rawValue = storage.getItem(customContentTemplateStorageKey)

  if (!rawValue) {
    return []
  }

  try {
    const parsedValue: unknown = JSON.parse(rawValue)

    if (!Array.isArray(parsedValue)) {
      return []
    }

    return parsedValue.flatMap((item) => {
      const template = readStoredCustomContentTemplate(item)

      return template ? [template] : []
    })
  } catch {
    return []
  }
}

export function writeLocalCustomContentTemplates(
  storage: KeyValueStorage,
  templates: readonly CustomContentTemplate[],
): void {
  storage.setItem(
    customContentTemplateStorageKey,
    JSON.stringify(
      templates.filter((template) => !template.builtIn).slice(0, maxStoredTemplates),
    ),
  )
}

export class CustomContentTemplateValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CustomContentTemplateValidationError'
  }
}

function createBuiltInTemplate(
  id: string,
  title: string,
  input: CustomContentDraftInput,
): CustomContentTemplate {
  const validation = validateCustomContentDraftInput(input)

  if (!validation.ok) {
    throw new CustomContentValidationError(validation.fieldErrors)
  }

  return {
    schemaVersion: 2,
    id,
    title,
    input: cloneCustomContentTemplateInput(validation.input),
    builtIn: true,
    createdAt: '2026-06-21T00:00:00.000Z',
    updatedAt: '2026-06-21T00:00:00.000Z',
  }
}

function createCustomContentTemplateId(now: Date): string {
  const timestamp = now.toISOString().replaceAll(/[-:.TZ]/g, '')
  const random = Math.random().toString(36).slice(2, 8)

  return `template:${timestamp}:${random}`
}

function readStoredCustomContentTemplate(value: unknown): CustomContentTemplate | null {
  if (
    !isRecord(value) ||
    (value.schemaVersion !== 1 && value.schemaVersion !== 2) ||
    typeof value.id !== 'string' ||
    typeof value.title !== 'string' ||
    typeof value.createdAt !== 'string' ||
    typeof value.updatedAt !== 'string' ||
    !isRecord(value.input)
  ) {
    return null
  }

  const validation = validateCustomContentDraftInput(
    value.input as unknown as CustomContentDraftInput,
  )

  if (!validation.ok) {
    return null
  }

  return {
    schemaVersion: 2,
    id: value.id,
    title: value.title,
    input: cloneCustomContentTemplateInput(validation.input),
    ...(value.builtIn === true ? { builtIn: true } : {}),
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
