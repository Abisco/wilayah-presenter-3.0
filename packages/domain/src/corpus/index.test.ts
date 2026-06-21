import { describe, expect, it } from 'vitest'

import {
  contentKinds,
  corpusLineRoles,
  createCorpusId,
  isCorpusId,
  parseCorpusId,
  sourceKinds,
  type ModerationState,
} from '../index'

describe('corpus vocabulary', () => {
  it('covers the planned content families for Phase 2 and future decks', () => {
    expect(contentKinds).toEqual(
      expect.arrayContaining([
        'quran_verse',
        'hadith',
        'dua',
        'ziyarat',
        'custom_text',
        'announcement',
        'noha',
        'matam',
        'marshiya',
        'qasida',
        'saved_deck',
      ]),
    )
  })

  it('distinguishes reviewed providers from manual and community sources', () => {
    expect(sourceKinds).toEqual(
      expect.arrayContaining([
        'quran',
        'thaqalayn',
        'duas_org',
        'curated_shia_library',
        'manual',
        'community',
        'workspace_library',
        'personal_library',
      ]),
    )
  })

  it('keeps the planned moderation states exact', () => {
    const moderationStates = [
      'draft',
      'private',
      'review_pending',
      'approved_public',
      'rejected',
      'archived',
    ] satisfies readonly ModerationState[]

    expect(moderationStates).toEqual([
      'draft',
      'private',
      'review_pending',
      'approved_public',
      'rejected',
      'archived',
    ])
  })

  it('supports the text layers needed for translation, notes, and choruses', () => {
    expect(corpusLineRoles).toEqual([
      'source',
      'translation',
      'transliteration',
      'note',
      'instruction',
      'chorus',
    ])
  })

  it('creates human-readable stable ids with a source prefix', () => {
    expect(createCorpusId('quran', '2', '255')).toBe('quran:2:255')
    expect(parseCorpusId(' dua:ashura:line-12 ')).toBe('dua:ashura:line-12')
    expect(isCorpusId('hadith:thaqalayn:al-kafi:1:1')).toBe(true)
  })

  it('rejects empty, unprefixed, and database-shaped ids', () => {
    expect(() => createCorpusId('quran', '', '255')).toThrow('empty')
    expect(() => parseCorpusId('ashura')).toThrow('source prefix')
    expect(() => parseCorpusId('2bb8da55-6693-45b4-8b98-188a734b4876')).toThrow(
      'database ids',
    )
    expect(isCorpusId('42')).toBe(false)
  })
})
