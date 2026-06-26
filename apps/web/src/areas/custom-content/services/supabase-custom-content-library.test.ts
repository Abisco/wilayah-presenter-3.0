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
      schemaVersion: 2,
      id: '9f8d7c5d-3a54-46c5-8a22-7aab7d31f47d',
      kind: 'announcement',
      mode: 'static_text',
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
      schemaVersion: 2,
      id: '85fc2b45-a661-4d28-a74b-0a7f41fe04e1',
      kind: 'lecture_note',
      mode: 'static_text',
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
      content_mode: 'static_text',
      title: 'Lecture note',
      primary_text: 'Remember to mention the fundraiser.',
      translation_text: 'Mentionner la collecte de fonds.',
      translation_language: 'fr',
      preferred_output_look: 'lower-third',
      timer_duration_seconds: null,
      timer_label: null,
      timer_supporting_text: '',
    })
  })

  it('maps saved timer rows into reusable manual timer drafts', () => {
    expect(
      savedAnnouncementRowToCustomContentDraft({
        id: '41d52cc7-c0f0-42ed-9077-c2e94d958160',
        user_id: 'user-1',
        kind: 'announcement',
        content_mode: 'manual_timer',
        title: 'Break timer',
        primary_text: 'Hidden stale static text',
        primary_language: 'en',
        translation_text: 'Hidden stale translation',
        translation_language: 'en',
        transliteration_text: 'Hidden stale transliteration',
        transliteration_language: 'en',
        preferred_output_look: 'alert-banner',
        timer_label: 'Break ends in:',
        timer_duration_seconds: 600,
        timer_supporting_text: 'Please return to the hall.',
        created_at: '2026-06-22T20:00:00.000Z',
        updated_at: '2026-06-22T20:01:00.000Z',
      }),
    ).toMatchObject({
      schemaVersion: 2,
      id: '41d52cc7-c0f0-42ed-9077-c2e94d958160',
      kind: 'announcement',
      mode: 'manual_timer',
      title: 'Break timer',
      primaryText: '',
      translationText: '',
      transliterationText: '',
      timer: {
        label: 'Break ends in:',
        durationSeconds: 600,
        supportingText: 'Please return to the hall.',
      },
    })
  })

  it('maps manual timer drafts into saved announcement rows', () => {
    const draft: CustomContentDraft = {
      schemaVersion: 2,
      id: '51db6244-351b-4cda-84a9-5d7213950618',
      kind: 'announcement',
      mode: 'manual_timer',
      title: 'Maghrib timer',
      primaryText: '',
      primaryLanguage: 'en',
      translationText: '',
      translationLanguage: 'en',
      transliterationText: '',
      transliterationLanguage: 'en',
      preferredOutputLook: 'alert-banner',
      timer: {
        label: 'Maghrib in:',
        durationSeconds: 1904,
        supportingText: 'Please prepare for salah.',
      },
      createdAt: '2026-06-22T20:00:00.000Z',
      updatedAt: '2026-06-22T20:03:00.000Z',
    }

    expect(
      customContentDraftToSavedAnnouncementRow({
        draft,
        userId: 'user-1',
      }),
    ).toMatchObject({
      id: '51db6244-351b-4cda-84a9-5d7213950618',
      user_id: 'user-1',
      kind: 'announcement',
      content_mode: 'manual_timer',
      title: 'Maghrib timer',
      primary_text: '',
      timer_duration_seconds: 1904,
      timer_label: 'Maghrib in:',
      timer_supporting_text: 'Please prepare for salah.',
    })
  })
})
