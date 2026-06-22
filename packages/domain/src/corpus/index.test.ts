import { describe, expect, it } from 'vitest'

import {
  contentKinds,
  corpusLineSemanticMethods,
  corpusLineSemanticRoles,
  corpusLineRoles,
  canAccessCorpusWork,
  createCorpusId,
  guestCorpusAccess,
  isCorpusId,
  parseCorpusId,
  sourceKinds,
  validateCorpusWork,
  type CorpusWork,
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

  it('supports optional semantic markup for hadith imports', () => {
    expect(corpusLineSemanticRoles).toEqual(['hadith_attribution', 'hadith_body'])
    expect(corpusLineSemanticMethods).toEqual([
      'manual',
      'deterministic',
      'ai_assisted',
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

  it('allows guest access only to approved public and local corpus works', () => {
    expect(canAccessCorpusWork(createCorpusWork(), guestCorpusAccess)).toBe(true)
    expect(
      canAccessCorpusWork(
        createCorpusWork({ moderationState: 'review_pending' }),
        guestCorpusAccess,
      ),
    ).toBe(false)
    expect(
      canAccessCorpusWork(
        createCorpusWork({
          moderationState: 'private',
          owner: { type: 'workspace', workspaceId: 'mosque_1' },
        }),
        guestCorpusAccess,
      ),
    ).toBe(false)
    expect(
      canAccessCorpusWork(
        createCorpusWork({ moderationState: 'private', owner: { type: 'local' } }),
        guestCorpusAccess,
      ),
    ).toBe(true)
  })

  it('requires matching workspace or personal access for private works', () => {
    const workspaceWork = createCorpusWork({
      moderationState: 'private',
      owner: { type: 'workspace', workspaceId: 'mosque_1' },
    })
    const personalWork = createCorpusWork({
      moderationState: 'private',
      owner: { type: 'personal', userId: 'user_1' },
    })

    expect(
      canAccessCorpusWork(workspaceWork, {
        ...guestCorpusAccess,
        workspaceIds: ['mosque_1'],
      }),
    ).toBe(true)
    expect(
      canAccessCorpusWork(personalWork, {
        ...guestCorpusAccess,
        personalUserId: 'user_1',
      }),
    ).toBe(true)
    expect(
      canAccessCorpusWork(personalWork, {
        ...guestCorpusAccess,
        personalUserId: 'user_2',
      }),
    ).toBe(false)
  })

  it('keeps draft-like states behind explicit draft access', () => {
    const draftWork = createCorpusWork({
      moderationState: 'draft',
      owner: { type: 'workspace', workspaceId: 'mosque_1' },
    })

    expect(
      canAccessCorpusWork(draftWork, {
        ...guestCorpusAccess,
        workspaceIds: ['mosque_1'],
      }),
    ).toBe(false)
    expect(
      canAccessCorpusWork(draftWork, {
        ...guestCorpusAccess,
        includeDrafts: true,
        workspaceIds: ['mosque_1'],
      }),
    ).toBe(true)
  })

  it('validates provenance for religious works without blocking manual announcements', () => {
    expect(validateCorpusWork(createCorpusWork()).valid).toBe(true)
    expect(
      validateCorpusWork(
        createCorpusWork({
          source: {
            sourceKind: 'manual',
            name: 'Manual entry',
            citationLabel: 'Manual entry',
          },
        }),
      ).errors,
    ).toContain('quran:1 religious content cannot use manual-only provenance')
    expect(
      validateCorpusWork(
        createCorpusWork({
          kind: 'announcement',
          source: {
            sourceKind: 'manual',
            name: 'Operator entry',
            citationLabel: 'Manual operator entry',
          },
        }),
      ).valid,
    ).toBe(true)
  })
})

function createCorpusWork(input: Partial<CorpusWork> = {}): CorpusWork {
  return {
    id: createCorpusId('quran', '1'),
    kind: 'quran',
    title: 'Al-Fatihah',
    source: {
      sourceKind: 'quran',
      name: 'Quran',
      citationLabel: 'Quran',
      usage: 'approved_public',
    },
    tags: [],
    moderationState: 'approved_public',
    owner: { type: 'public' },
    ...input,
  }
}
