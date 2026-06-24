import { describe, expect, it } from 'vitest'

import {
  deckSetDraftToSavedRecitationRow,
  savedRecitationRowToDeckSetDraft,
} from './supabase-deck-library'
import { parseDeckSetDraft, rebaseDeckSetDraftId } from './deck-builder'
import { deckValidationSamples } from './deck-samples'

describe('supabase deck library mapping', () => {
  it('rebases a parsed deck id before saving to a uuid primary key', () => {
    const draft = createSampleDraft()
    const rebasedDraft = rebaseDeckSetDraftId(
      draft,
      '2753d5c7-9836-4a5e-9ebd-548fb13b8416',
    )
    const chorusSlide = rebasedDraft.sections
      .flatMap((section) => section.slides)
      .find((slide) => slide.chorusRefId)

    expect(rebasedDraft.id).toBe('2753d5c7-9836-4a5e-9ebd-548fb13b8416')
    expect(rebasedDraft.sections[0]?.id).toContain(rebasedDraft.id)
    expect(rebasedDraft.sections[0]?.slides[0]?.id).toContain(rebasedDraft.id)
    expect(rebasedDraft.choruses[0]?.id).toContain(rebasedDraft.id)
    expect(chorusSlide?.chorusRefId).toContain(rebasedDraft.id)
  })

  it('maps deck drafts into saved recitation rows and back', () => {
    const draft = rebaseDeckSetDraftId(
      createSampleDraft(),
      '2753d5c7-9836-4a5e-9ebd-548fb13b8416',
    )
    const row = deckSetDraftToSavedRecitationRow({
      draft,
      rawText: deckValidationSamples[0]?.rawText ?? '',
      userId: 'user-1',
    })

    expect(row).toMatchObject({
      id: '2753d5c7-9836-4a5e-9ebd-548fb13b8416',
      user_id: 'user-1',
      kind: draft.kind,
      title: draft.title,
      parsed_deck_json: draft,
    })
    expect(row.tags.length).toBeGreaterThan(0)

    expect(
      savedRecitationRowToDeckSetDraft({
        ...row,
        created_at: draft.createdAt,
        updated_at: draft.updatedAt,
      }),
    ).toMatchObject({
      id: draft.id,
      title: draft.title,
      kind: draft.kind,
      sections: draft.sections,
      sync: {
        status: 'synced',
        syncedAt: draft.updatedAt,
      },
    })
  })

  it('keeps transient sync metadata out of stored recitation JSON', () => {
    const draft = {
      ...rebaseDeckSetDraftId(
        createSampleDraft(),
        '2753d5c7-9836-4a5e-9ebd-548fb13b8416',
      ),
      sync: {
        status: 'error',
        errorMessage: 'Network unavailable',
      },
    } as const

    const row = deckSetDraftToSavedRecitationRow({
      draft,
      rawText: '',
      userId: 'user-1',
    })

    expect(JSON.stringify(row.parsed_deck_json)).not.toContain('Network unavailable')
    expect(row.parsed_deck_json).not.toHaveProperty('sync')
  })

  it('falls back to the deck title when raw text is empty', () => {
    const draft = rebaseDeckSetDraftId(
      createSampleDraft(),
      '2753d5c7-9836-4a5e-9ebd-548fb13b8416',
    )
    const row = deckSetDraftToSavedRecitationRow({
      draft,
      rawText: '',
      userId: 'user-1',
    })

    expect(row.raw_text).toBe(draft.title)
  })
})

function createSampleDraft() {
  return parseDeckSetDraft(deckValidationSamples[0]?.rawText ?? '', {
    id: 'deck:sample:fatimiyyah-noha',
    now: new Date('2026-06-22T20:00:00.000Z'),
  }).draft
}
