import { describe, expect, it } from 'vitest'

import { createCorpusId } from '@wilayah/domain'
import type { CorpusContentItem } from '@wilayah/domain'
import { createSampleContentItem } from '@wilayah/test-utils'

import {
  createCorpusImportReviewReport,
  formatCorpusImportReviewReport,
  validateImportPackage,
} from './index'

describe('import validation', () => {
  it('prevents religious imports from becoming public without review', () => {
    const result = validateImportPackage({
      sourceKind: 'curated_shia_library',
      sourceName: 'Seed file',
      importedAt: '2026-06-19T00:00:00.000Z',
      items: [
        createSampleContentItem({
          id: 'dua_1',
          kind: 'dua',
          moderationState: 'approved_public',
          title: 'Dua Kumayl',
          text: 'A passage',
        }),
      ],
    })

    expect(result.valid).toBe(false)
    expect(result.errors[0]).toContain('cannot be imported directly')
  })

  it('creates a readable review report for corpus imports', () => {
    const report = createCorpusImportReviewReport({
      sourceKind: 'duas_org',
      sourceName: 'Duas.org',
      importedAt: '2026-06-21T00:00:00.000Z',
      items: [createSampleCorpusItem()],
    })

    expect(report).toMatchObject({
      valid: true,
      itemCount: 1,
      workCount: 1,
      passageCount: 1,
      moderationCounts: {
        review_pending: 1,
      },
      languageCounts: {
        ar: 2,
        en: 2,
      },
      errors: [],
      warnings: [],
    })
    expect(formatCorpusImportReviewReport(report)).toContain(
      'Corpus import review: Duas.org (duas_org)',
    )
    expect(formatCorpusImportReviewReport(report)).toContain(
      'Moderation: review_pending=1',
    )
    expect(formatCorpusImportReviewReport(report)).toContain('Languages: ar=2, en=2')
    expect(formatCorpusImportReviewReport(report)).toContain('Errors: none')
  })

  it('reports source, language, moderation, and provenance gaps', () => {
    const item = createSampleCorpusItem({
      sourceName: '',
      citationLabel: '',
      language: null,
      lineLanguage: null,
      sourceUrl: null,
      sourceUsage: 'review_required',
    })
    const report = createCorpusImportReviewReport({
      sourceKind: 'duas_org',
      sourceName: 'Duas.org',
      importedAt: '2026-06-21T00:00:00.000Z',
      items: [item],
    })

    expect(report.valid).toBe(false)
    expect(report.errors).toEqual(
      expect.arrayContaining([
        `${item.work.id} must include a source name`,
        `${item.work.id} must include a source citation label`,
        `${item.id} must include a work language or at least one line`,
      ]),
    )
    expect(report.warnings).toEqual(
      expect.arrayContaining([
        `${item.work.id} source name does not match package source name`,
        `${item.work.id} review-required source should include a URL`,
      ]),
    )
  })
})

function createSampleCorpusItem(
  input: {
    sourceName?: string
    citationLabel?: string
    language?: string | null
    lineLanguage?: string | null
    sourceUrl?: string | null
    sourceUsage?: 'approved_local' | 'approved_public' | 'review_required'
  } = {},
): CorpusContentItem {
  const workId = createCorpusId('dua', 'duas-org', 'sample')
  const passageId = createCorpusId(workId, 'line', '1')
  const sourceName = input.sourceName ?? 'Duas.org'
  const citationLabel = input.citationLabel ?? 'Sample dua, Duas.org'
  const language = input.language === undefined ? 'ar' : input.language
  const lineLanguage = input.lineLanguage === undefined ? 'ar' : input.lineLanguage

  return {
    id: passageId,
    work: {
      id: workId,
      kind: 'dua',
      title: 'Sample Dua',
      source: {
        sourceKind: 'duas_org',
        name: sourceName,
        citationLabel,
        importedAt: '2026-06-21T00:00:00.000Z',
        usage: input.sourceUsage ?? 'review_required',
        ...(input.sourceUrl === undefined
          ? { url: 'https://www.duas.org/sample.html' }
          : input.sourceUrl
            ? { url: input.sourceUrl }
            : {}),
      },
      tags: [],
      moderationState: 'review_pending',
      owner: { type: 'local' },
      ...(language ? { language } : {}),
    },
    passage: {
      id: passageId,
      workId,
      kind: 'dua_line_group',
      referenceLabel: 'Line 1',
      sortKey: '001',
      lines: lineLanguage
        ? [
            {
              id: createCorpusId(passageId, 'source', '1'),
              role: 'source',
              text: 'يا الله',
              language: lineLanguage,
              direction: 'rtl',
            },
          ]
        : [],
      translations: [
        {
          id: createCorpusId(passageId, 'translation', 'en'),
          language: 'en',
          direction: 'ltr',
          source: {
            sourceKind: 'duas_org',
            name: 'Duas.org',
            citationLabel: 'Sample dua translation',
          },
          lines: [
            {
              id: createCorpusId(passageId, 'translation', 'en', '1'),
              role: 'translation',
              text: 'O Allah',
              language: 'en',
              direction: 'ltr',
            },
          ],
        },
      ],
      tags: [],
    },
  }
}
