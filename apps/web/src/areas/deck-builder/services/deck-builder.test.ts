import { describe, expect, it } from 'vitest'

import type { DeckSetDraft } from './deck-builder'
import {
  DeckValidationError,
  createContentItemsFromDeckSetDraft,
  parseDeckSetDraft,
  validateDeckSetDraft,
} from './deck-builder'
import { deckValidationSamples } from './deck-samples'

const fixedNow = new Date('2026-06-21T12:00:00.000Z')

describe('deck builder parser', () => {
  it('parses metadata, markers, translations, transliterations, and tags', () => {
    const result = parseDeckSetDraft(
      `Title: Karbala Program
Type: marshiya
Language: ur
Translation language: en
Transliteration language: en
Layout: lower third
Theme: theme:karbala-dark
Tags: Karbala, Imam Hussain, grief, ur
Notes: Prepared for a majlis program.

[Verse 1]
Karbala ki zameen pe wafaa bolti rahi
Transliteration: Karbala ki zameen pe wafaa bolti rahi
Translation: On the plains of Karbala, loyalty kept speaking
---

[Verse 2]
Har qadam par shahadat ki sada goonjti rahi
T: At every step, the call of sacrifice echoed`,
      {
        id: 'deck:karbala-program',
        now: fixedNow,
      },
    )

    expect(result.warnings).toEqual([])
    expect(result.draft).toMatchObject({
      id: 'deck:karbala-program',
      title: 'Karbala Program',
      kind: 'marshiya',
      language: 'ur',
      transliterationLanguage: 'en',
      translationLanguage: 'en',
      preferredOutputLook: 'lower-third',
      themeId: 'theme:karbala-dark',
      sourceNote: 'Prepared for a majlis program.',
    })
    expect(result.draft.tags).toEqual([
      { id: 'tag:karbala', label: 'Karbala', category: 'event' },
      { id: 'tag:imam-hussain', label: 'Imam Hussain', category: 'person' },
      { id: 'tag:grief', label: 'grief', category: 'emotion' },
      { id: 'tag:ur', label: 'ur', category: 'language' },
    ])
    expect(result.draft.sections[0]?.slides).toHaveLength(2)
    expect(result.draft.sections[0]?.slides[0]).toMatchObject({
      title: 'Verse 1',
      sourceLines: [{ text: 'Karbala ki zameen pe wafaa bolti rahi' }],
      transliterationLines: [{ text: 'Karbala ki zameen pe wafaa bolti rahi' }],
      translationLines: [{ text: 'On the plains of Karbala, loyalty kept speaking' }],
    })
  })

  it('reuses chorus blocks without duplicating chorus definitions', () => {
    const result = parseDeckSetDraft(
      `Title: Response Noha
Type: noha

[Chorus]
Ya Hussain, ya Hussain
Translation: O Hussain, O Hussain
---

[Verse 1]
The room answers softly with one name
---

[Chorus]
---

[Verse 2]
The majlis keeps the promise alive`,
      {
        id: 'deck:response-noha',
        now: fixedNow,
      },
    )

    const slides = result.draft.sections[0]?.slides ?? []

    expect(result.draft.choruses).toHaveLength(1)
    expect(slides).toHaveLength(4)
    expect(slides[0]?.chorusRefId).toBe('deck:response-noha:chorus:01')
    expect(slides[2]?.chorusRefId).toBe('deck:response-noha:chorus:01')
    expect(result.draft.choruses[0]).toMatchObject({
      label: 'Chorus',
      sourceLines: [{ text: 'Ya Hussain, ya Hussain' }],
      translationLines: [{ text: 'O Hussain, O Hussain' }],
    })
  })

  it('warns on unknown inline labels and preserves them as notes', () => {
    const result = parseDeckSetDraft(
      `Title: Notes Test
Type: matam

[Verse]
Callout: Repeat softly
The hands rise together`,
      {
        id: 'deck:notes-test',
        now: fixedNow,
      },
    )

    expect(result.warnings).toEqual([
      {
        lineNumber: 5,
        message: 'Unknown line label "Callout" preserved as note.',
      },
    ])
    expect(result.draft.sections[0]?.slides[0]?.notes).toBe('Callout: Repeat softly')
  })

  it('compiles deck slides into presenter content items with sequence pointers', () => {
    const { draft } = parseDeckSetDraft(deckValidationSamples[0]?.rawText ?? '', {
      id: 'deck:fatimiyyah-sample',
      now: fixedNow,
    })
    const items = createContentItemsFromDeckSetDraft(draft)

    expect(items).toHaveLength(4)
    expect(items.map((item) => item.sequence)).toEqual([
      { id: 'deck:fatimiyyah-sample', sortKey: '0001' },
      { id: 'deck:fatimiyyah-sample', sortKey: '0002' },
      { id: 'deck:fatimiyyah-sample', sortKey: '0003' },
      { id: 'deck:fatimiyyah-sample', sortKey: '0004' },
    ])
    expect(items[0]).toMatchObject({
      kind: 'noha',
      source: {
        sourceKind: 'manual',
        label: 'Local deck',
        workLabel: 'Fatimiyyah Noha Validation Sample',
        referenceLabel: 'Chorus 1',
        sourceDetailLabel: 'Noha',
      },
      moderationState: 'private',
    })
    expect(items[0]?.segments.map((segment) => segment.role)).toEqual([
      'chorus',
      'transliteration',
      'translation',
    ])
    expect(items[1]?.segments.map((segment) => segment.role)).toEqual([
      'primary',
      'primary',
      'transliteration',
      'transliteration',
      'translation',
      'translation',
    ])
  })

  it('keeps representative synthetic validation samples parseable', () => {
    expect(deckValidationSamples).toHaveLength(3)

    for (const sample of deckValidationSamples) {
      const { draft } = parseDeckSetDraft(sample.rawText, {
        id: sample.id,
        now: fixedNow,
      })
      const items = createContentItemsFromDeckSetDraft(draft)

      expect(sample.inspirationLabel).toContain('synthetic')
      expect(sample.rawText).toContain('Synthetic validation text only')
      expect(draft.title).toBeTruthy()
      expect(draft.tags.length).toBeGreaterThan(0)
      expect(draft.choruses.length).toBeGreaterThanOrEqual(1)
      expect(items.length).toBeGreaterThanOrEqual(3)
      expect(items.every((item) => item.sequence?.id === `deck:${sample.id}`)).toBe(true)
    }
  })

  it('rejects drafts without presentable slides', () => {
    const invalidDraft: DeckSetDraft = {
      schemaVersion: 1,
      id: 'deck:empty',
      title: 'Empty deck',
      kind: 'qasida',
      language: 'auto',
      transliterationLanguage: 'en',
      translationLanguage: 'en',
      preferredOutputLook: 'full',
      themeId: 'theme:karbala-dark',
      tags: [],
      sections: [],
      choruses: [],
      createdAt: fixedNow.toISOString(),
      updatedAt: fixedNow.toISOString(),
    }

    expect(() => validateDeckSetDraft(invalidDraft)).toThrow(DeckValidationError)
  })
})
