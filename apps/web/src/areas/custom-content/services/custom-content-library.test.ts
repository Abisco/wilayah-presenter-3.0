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

  it('creates reusable manual timer announcement specs', () => {
    const draft = createCustomContentDraft(
      {
        ...announcementInput,
        mode: 'manual_timer',
        title: '',
        primaryText: 'Hidden text from a previous static announcement',
        translationText: 'Hidden translation',
        transliterationText: 'Hidden transliteration',
        timer: {
          label: 'Maghrib in:',
          durationSeconds: 31 * 60 + 44,
          supportingText: 'Please prepare for salah.',
        },
      },
      {
        id: 'announcement:maghrib-timer',
        now: new Date('2026-06-21T10:00:00.000Z'),
      },
    )
    const item = createContentItemFromCustomDraft(draft)

    expect(draft).toMatchObject({
      schemaVersion: 2,
      mode: 'manual_timer',
      title: 'Maghrib in:',
      primaryText: '',
      translationText: '',
      transliterationText: '',
      timer: {
        label: 'Maghrib in:',
        durationSeconds: 1904,
        supportingText: 'Please prepare for salah.',
      },
    })
    expect(item.segments).toEqual([])
    expect(item.announcementTimer).toMatchObject({
      type: 'manual_countdown',
      label: 'Maghrib in:',
      durationSeconds: 1904,
      language: 'en',
      direction: 'ltr',
      supportingText: 'Please prepare for salah.',
    })
  })

  it('does not validate hidden static text fields while timer mode is active', () => {
    const validation = validateCustomContentDraftInput({
      ...announcementInput,
      mode: 'manual_timer',
      primaryText: 'x'.repeat(8_001),
      translationText: 'x'.repeat(8_001),
      transliterationText: 'x'.repeat(8_001),
      timer: {
        label: 'Iqama in:',
        durationSeconds: 5 * 60,
        supportingText: '',
      },
    })

    expect(validation).toMatchObject({
      ok: true,
      input: {
        mode: 'manual_timer',
        primaryText: '',
        translationText: '',
        transliterationText: '',
      },
    })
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

  it('validates manual timer label and duration before saving', () => {
    expect(
      validateCustomContentDraftInput({
        ...announcementInput,
        mode: 'manual_timer',
        title: 'Break timer',
        primaryText: '',
        timer: {
          label: '',
          durationSeconds: 0,
          supportingText: '',
        },
      }),
    ).toEqual({
      ok: false,
      fieldErrors: {
        timerDurationSeconds: 'Set a duration greater than zero.',
        timerLabel: 'Add timer label text.',
      },
    })
  })

  it('restores legacy static draft JSON as schema 2 static text', () => {
    const storage = createMemoryStorage({
      [customContentLibraryStorageKey]: JSON.stringify([
        {
          id: 'announcement:legacy',
          schemaVersion: 1,
          kind: 'announcement',
          title: 'Legacy notice',
          primaryText: 'Please move forward.',
          primaryLanguage: 'en',
          translationText: '',
          translationLanguage: 'en',
          transliterationText: '',
          transliterationLanguage: 'en',
          preferredOutputLook: 'lower-third',
          createdAt: '2026-06-21T10:00:00.000Z',
          updatedAt: '2026-06-21T10:00:00.000Z',
        },
      ]),
    })

    expect(readLocalCustomContentDrafts(storage)).toMatchObject([
      {
        id: 'announcement:legacy',
        schemaVersion: 2,
        mode: 'static_text',
        primaryText: 'Please move forward.',
      },
    ])
  })

  it('restores stored timer draft JSON with reusable timer fields', () => {
    const storage = createMemoryStorage({
      [customContentLibraryStorageKey]: JSON.stringify([
        {
          id: 'announcement:timer',
          schemaVersion: 2,
          kind: 'announcement',
          mode: 'manual_timer',
          title: 'Program resumes',
          primaryText: '',
          primaryLanguage: 'en',
          translationText: '',
          translationLanguage: 'en',
          transliterationText: '',
          transliterationLanguage: 'en',
          preferredOutputLook: 'alert-banner',
          timer: {
            label: 'Program resumes in:',
            durationSeconds: 600,
            supportingText: 'Please return to the hall.',
          },
          createdAt: '2026-06-21T10:00:00.000Z',
          updatedAt: '2026-06-21T10:01:00.000Z',
        },
      ]),
    })

    expect(readLocalCustomContentDrafts(storage)).toMatchObject([
      {
        id: 'announcement:timer',
        mode: 'manual_timer',
        timer: {
          label: 'Program resumes in:',
          durationSeconds: 600,
          supportingText: 'Please return to the hall.',
        },
      },
    ])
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
