import { describe, expect, it } from 'vitest'

import {
  contentImportItemRowToRecord,
  contentImportPackageRowToRecord,
  contentImportValidationIssueRowToRecord,
} from './supabase-content-intake-repository'

describe('supabase content intake repository mappers', () => {
  it('maps content import package rows into review records', () => {
    expect(
      contentImportPackageRowToRecord({
        id: 'content-import-package:beta-ashura:v1',
        title: 'Beta Ashura Review Pack',
        source_kind: 'duas_org',
        source_name: 'Duas.org',
        source_url: 'https://www.duas.org/ziyarat-imam-hussain-ashura.html',
        imported_at: '2026-06-26T02:00:00.000Z',
        content_kinds: ['ziyarat', 'hadith'],
        review_status: 'ready_for_review',
        target_moderation_state: 'review_pending',
        reviewer_notes: 'Review lines against source before public publishing.',
        reviewed_by_user_id: null,
        item_count: 149,
        validation_issue_count: 0,
        publishable_item_count: 0,
        created_at: '2026-06-26T02:00:00.000Z',
        updated_at: '2026-06-26T02:05:00.000Z',
      }),
    ).toMatchObject({
      id: 'content-import-package:beta-ashura:v1',
      sourceKind: 'duas_org',
      contentKinds: ['ziyarat', 'hadith'],
      reviewStatus: 'ready_for_review',
      itemCount: 149,
      validationIssueCount: 0,
      reviewerNotes: 'Review lines against source before public publishing.',
    })
  })

  it('maps content import item rows into public import drafts', () => {
    expect(
      contentImportItemRowToRecord({
        id: 'ziyarat:ashura',
        package_id: 'content-import-package:beta-ashura:v1',
        title: 'Ziyarat Ashura',
        content_kind: 'ziyarat',
        source: {
          sourceKind: 'duas_org',
          label: 'Duas.org',
          language: 'ar',
          url: 'https://www.duas.org/ziyarat-imam-hussain-ashura.html',
        },
        language_codes: ['ar', 'en'],
        tags: [
          {
            id: 'tag:ashura',
            label: 'Ashura',
            category: 'occasion',
          },
        ],
        review_status: 'approved',
        target_moderation_state: 'approved_public',
        validation_issues: [],
        reviewer_notes: '',
        corpus_item_id: 'ziyarat:ashura:passage:001',
        created_at: '2026-06-26T02:00:00.000Z',
        updated_at: '2026-06-26T02:05:00.000Z',
      }),
    ).toMatchObject({
      id: 'ziyarat:ashura',
      packageId: 'content-import-package:beta-ashura:v1',
      contentKind: 'ziyarat',
      source: {
        label: 'Duas.org',
      },
      languageCodes: ['ar', 'en'],
      reviewStatus: 'approved',
      corpusItemId: 'ziyarat:ashura:passage:001',
    })
  })

  it('maps validation issue rows with optional item and field context', () => {
    expect(
      contentImportValidationIssueRowToRecord({
        id: 'content-import-issue:beta-ashura:source-url',
        package_id: 'content-import-package:beta-ashura:v1',
        item_id: 'ziyarat:ashura',
        code: 'source_provenance_required',
        message: 'Source URL, source ID, or provenance note is required.',
        severity: 'error',
        field: 'source',
        created_at: '2026-06-26T02:00:00.000Z',
      }),
    ).toEqual({
      id: 'content-import-issue:beta-ashura:source-url',
      packageId: 'content-import-package:beta-ashura:v1',
      itemId: 'ziyarat:ashura',
      code: 'source_provenance_required',
      message: 'Source URL, source ID, or provenance note is required.',
      severity: 'error',
      field: 'source',
      createdAt: '2026-06-26T02:00:00.000Z',
    })
  })
})
