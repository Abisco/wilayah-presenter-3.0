import { describe, expect, it } from 'vitest'

import { createMemoryStorage } from '../../../lib/browser-storage'
import {
  CustomContentValidationError,
  createContentItemFromCustomDraft,
  createCustomContentDraft,
  createLocalCustomContentLibrary,
  customContentLibraryStorageKey,
  readLocalCustomContentDrafts,
  validateCustomContentDraftInput,
  writeLocalCustomContentDrafts,
} from './custom-content-library'
import type { CustomContentDraftInput } from './custom-content-library'

const announcementInput: CustomContentDraftInput = {
  kind: 'announcement',
  title: 'Parking notice',
  primaryText: 'Mercedes CWWX 995 towing now',
  primaryLanguage: 'en',
  translationText: '',
  translationLanguage: 'en',
  transliterationText: '',
  transliterationLanguage: 'en',
  preferredOutputLook: 'alert-banner',
}

describe('custom content library', () => {
  it('creates a manual announcement content item for the presenter', () => {
    const draft = createCustomContentDraft(announcementInput, {
      id: 'announcement:parking',
      now: new Date('2026-06-21T10:00:00.000Z'),
    })
    const item = createContentItemFromCustomDraft(draft)

    expect(item).toMatchObject({
      id: 'announcement:parking',
      kind: 'announcement',
      title: 'Parking notice',
      source: {
        sourceKind: 'manual',
        label: 'Manual local entry',
        referenceLabel: 'Announcement',
      },
      moderationState: 'private',
    })
    expect(item.segments).toEqual([
      {
        id: 'announcement:parking:primary',
        role: 'primary',
        text: 'Mercedes CWWX 995 towing now',
        language: 'en',
        direction: 'ltr',
      },
    ])
  })

  it('supports separate primary, translation, and transliteration fields', () => {
    const draft = createCustomContentDraft(
      {
        kind: 'custom_text',
        title: '',
        primaryText: 'السلام عليك يا أبا عبد الله',
        primaryLanguage: 'ar',
        translationText: 'Peace be upon you, O Aba Abdillah.',
        translationLanguage: 'en',
        transliterationText: 'Assalamu alayka ya Aba Abdillah',
        transliterationLanguage: 'en',
        preferredOutputLook: 'lower-third',
      },
      {
        id: 'custom_text:salaam',
      },
    )
    const item = createContentItemFromCustomDraft(draft)

    expect(draft.title).toBe('السلام عليك يا أبا عبد الله')
    expect(item.segments.map((segment) => segment.role)).toEqual([
      'primary',
      'translation',
      'transliteration',
    ])
    expect(item.segments[0]?.direction).toBe('rtl')
  })

  it('validates required text and bounded fields', () => {
    expect(
      validateCustomContentDraftInput({
        ...announcementInput,
        title: 'x'.repeat(121),
        primaryText: '',
      }),
    ).toEqual({
      ok: false,
      fieldErrors: {
        title: 'Keep the title under 120 characters.',
        primaryText: 'Add text to present.',
      },
    })
  })

  it('stores local drafts in newest-first order and ignores malformed records', () => {
    const storage = createMemoryStorage()
    const first = createCustomContentDraft(announcementInput, {
      id: 'announcement:first',
      now: new Date('2026-06-21T10:00:00.000Z'),
    })
    const second = createCustomContentDraft(
      {
        ...announcementInput,
        title: 'Second notice',
      },
      {
        id: 'announcement:second',
        now: new Date('2026-06-21T11:00:00.000Z'),
      },
    )

    writeLocalCustomContentDrafts(storage, [first, second])
    storage.setItem(
      customContentLibraryStorageKey,
      JSON.stringify([
        {
          id: 'bad',
          schemaVersion: 1,
        },
        second,
        first,
      ]),
    )

    expect(readLocalCustomContentDrafts(storage).map((draft) => draft.id)).toEqual([
      'announcement:second',
      'announcement:first',
    ])
  })

  it('provides a local library adapter for save, list, remove, and clear', () => {
    const storage = createMemoryStorage()
    const library = createLocalCustomContentLibrary(storage)

    const draft = library.save(announcementInput)

    expect(library.list()).toEqual([draft])

    library.remove(draft.id)

    expect(library.list()).toEqual([])

    library.save(announcementInput)
    library.clear()

    expect(library.list()).toEqual([])
  })

  it('updates a local draft by id without duplicating it', () => {
    const storage = createMemoryStorage()
    const library = createLocalCustomContentLibrary(storage)

    const draft = library.save(announcementInput)
    const updatedDraft = library.save(
      {
        ...announcementInput,
        title: 'Updated parking notice',
        primaryText: 'Please move forward',
      },
      { id: draft.id },
    )

    expect(updatedDraft.id).toBe(draft.id)
    expect(updatedDraft.createdAt).toBe(draft.createdAt)
    expect(updatedDraft.primaryText).toBe('Please move forward')
    expect(library.list()).toEqual([updatedDraft])
  })

  it('throws field errors before saving invalid drafts', () => {
    const storage = createMemoryStorage()
    const library = createLocalCustomContentLibrary(storage)

    expect(() =>
      library.save({
        ...announcementInput,
        primaryText: '',
      }),
    ).toThrow(CustomContentValidationError)
    expect(library.list()).toEqual([])
  })
})
