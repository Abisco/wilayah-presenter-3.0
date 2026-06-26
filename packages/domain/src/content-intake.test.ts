import { describe, expect, it } from 'vitest'

import {
  canPublishPublicContentImportDraft,
  isPublicContentImportKind,
  validatePublicContentImportDraft,
} from './content-intake'
import type { PublicContentImportDraft } from './content-intake'

describe('content intake contracts', () => {
  it('keeps public import scope focused on reviewed religious content kinds', () => {
    expect(isPublicContentImportKind('dua')).toBe(true)
    expect(isPublicContentImportKind('noha')).toBe(true)
    expect(isPublicContentImportKind('announcement')).toBe(false)
    expect(isPublicContentImportKind('quran_verse')).toBe(false)
  })

  it('requires source and language metadata before public review', () => {
    const issues = validatePublicContentImportDraft(
      createDraft({
        source: {
          sourceKind: 'manual',
          label: '',
          language: '',
        },
        languageCodes: [],
      }),
    )

    expect(issues.map((issue) => issue.code)).toEqual(
      expect.arrayContaining([
        'source_label_required',
        'source_language_required',
        'language_required',
        'source_provenance_required',
        'public_source_kind_required',
      ]),
    )
  })

  it('only allows approved public imports to publish', () => {
    expect(canPublishPublicContentImportDraft(createDraft())).toBe(true)
    expect(
      canPublishPublicContentImportDraft(
        createDraft({
          reviewStatus: 'ready_for_review',
        }),
      ),
    ).toBe(false)
    expect(
      canPublishPublicContentImportDraft(
        createDraft({
          targetModerationState: 'review_pending',
        }),
      ),
    ).toBe(false)
  })
})

function createDraft(
  overrides: Partial<PublicContentImportDraft> = {},
): PublicContentImportDraft {
  return {
    id: 'content-import:dua-kumayl:v1',
    title: 'Dua Kumayl',
    contentKind: 'dua',
    source: {
      sourceKind: 'duas_org',
      label: 'Duas.org',
      language: 'ar',
      url: 'https://www.duas.org/kumayl.htm',
    },
    languageCodes: ['ar', 'en'],
    tags: [
      {
        id: 'tag:thursday-night',
        label: 'Thursday night',
        category: 'occasion',
      },
    ],
    reviewStatus: 'approved',
    targetModerationState: 'approved_public',
    ...overrides,
  }
}
