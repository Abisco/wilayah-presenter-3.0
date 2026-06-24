import { describe, expect, it } from 'vitest'

import {
  customContentDraftToSavedAnnouncementRow,
  savedAnnouncementRowToCustomContentDraft,
} from './supabase-custom-content-library'
import type { CustomContentDraft } from './custom-content-library'

describe('supabase custom content library mapping', () => {
  it('maps saved announcement rows into custom content drafts', () => {
    expect(
      savedAnnouncementRowToCustomContentDraft({
        id: '9f8d7c5d-3a54-46c5-8a22-7aab7d31f47d',
        user_id: 'user-1',
        kind: 'announcement',
        title: 'Parking notice',
        primary_text: 'Vehicle ABC towing now.',
        primary_language: 'en',
        translation_text: '',
        translation_language: 'en',
        transliteration_text: '',
        transliteration_language: 'en',
        preferred_output_look: 'alert-banner',
        created_at: '2026-06-22T20:00:00.000Z',
        updated_at: '2026-06-22T20:01:00.000Z',
      }),
    ).toMatchObject({
      schemaVersion: 1,
      id: '9f8d7c5d-3a54-46c5-8a22-7aab7d31f47d',
      kind: 'announcement',
      title: 'Parking notice',
      primaryText: 'Vehicle ABC towing now.',
      preferredOutputLook: 'alert-banner',
      sync: {
        status: 'synced',
        syncedAt: '2026-06-22T20:01:00.000Z',
      },
      createdAt: '2026-06-22T20:00:00.000Z',
      updatedAt: '2026-06-22T20:01:00.000Z',
    })
  })

  it('maps custom content drafts into saved announcement rows', () => {
    const draft: CustomContentDraft = {
      schemaVersion: 1,
      id: '85fc2b45-a661-4d28-a74b-0a7f41fe04e1',
      kind: 'lecture_note',
      title: 'Lecture note',
      primaryText: 'Remember to mention the fundraiser.',
      primaryLanguage: 'en',
      translationText: 'Mentionner la collecte de fonds.',
      translationLanguage: 'fr',
      transliterationText: '',
      transliterationLanguage: 'en',
      preferredOutputLook: 'lower-third',
      createdAt: '2026-06-22T20:00:00.000Z',
      updatedAt: '2026-06-22T20:03:00.000Z',
    }

    expect(
      customContentDraftToSavedAnnouncementRow({
        draft,
        userId: 'user-1',
      }),
    ).toMatchObject({
      id: '85fc2b45-a661-4d28-a74b-0a7f41fe04e1',
      user_id: 'user-1',
      kind: 'lecture_note',
      title: 'Lecture note',
      primary_text: 'Remember to mention the fundraiser.',
      translation_text: 'Mentionner la collecte de fonds.',
      translation_language: 'fr',
      preferred_output_look: 'lower-third',
    })
  })
})
