import type { ContentKind, ContentTag, ModerationState, SourceKind } from './index'

export const publicContentImportKinds = [
  'hadith',
  'dua',
  'ziyarat',
  'marshiya',
  'noha',
  'matam',
  'qasida',
] as const satisfies readonly ContentKind[]

export type PublicContentImportKind = (typeof publicContentImportKinds)[number]

export const contentImportReviewStatuses = [
  'draft',
  'validation_failed',
  'ready_for_review',
  'approved',
  'rejected',
  'published',
  'archived',
] as const

export type ContentImportReviewStatus = (typeof contentImportReviewStatuses)[number]

export type ContentImportValidationSeverity = 'error' | 'warning' | 'info'

export interface ContentImportValidationIssue {
  code: string
  message: string
  severity: ContentImportValidationSeverity
  field?: string
  itemId?: string
}

export interface ContentImportSourceMetadata {
  sourceKind: SourceKind
  label: string
  language: string
  license?: string
  provenanceNote?: string
  sourceId?: string
  translator?: string
  url?: string
}

export interface PublicContentImportDraft {
  id: string
  title: string
  contentKind: PublicContentImportKind
  source: ContentImportSourceMetadata
  languageCodes: readonly string[]
  tags: readonly ContentTag[]
  reviewStatus: ContentImportReviewStatus
  targetModerationState: ModerationState
  validationIssues?: readonly ContentImportValidationIssue[]
  reviewerNotes?: string
}

const publicImportSourceKinds = [
  'thaqalayn',
  'duas_org',
  'curated_shia_library',
  'community',
] as const satisfies readonly SourceKind[]
const publicImportSourceKindSet = new Set<SourceKind>(publicImportSourceKinds)

export function isPublicContentImportKind(
  kind: ContentKind,
): kind is PublicContentImportKind {
  return publicContentImportKinds.includes(kind as PublicContentImportKind)
}

export function isPublicImportSourceKind(sourceKind: SourceKind): boolean {
  return publicImportSourceKindSet.has(sourceKind)
}

export function validatePublicContentImportDraft(
  draft: PublicContentImportDraft,
): readonly ContentImportValidationIssue[] {
  const issues: ContentImportValidationIssue[] = [...(draft.validationIssues ?? [])]

  if (!draft.title.trim()) {
    issues.push(createImportIssue('title_required', 'Title is required.', 'title'))
  }

  if (!draft.source.label.trim()) {
    issues.push(
      createImportIssue(
        'source_label_required',
        'Source label is required.',
        'source.label',
      ),
    )
  }

  if (!draft.source.language.trim()) {
    issues.push(
      createImportIssue(
        'source_language_required',
        'Source language is required.',
        'source.language',
      ),
    )
  }

  if (draft.languageCodes.length === 0) {
    issues.push(
      createImportIssue(
        'language_required',
        'At least one content language is required.',
        'languageCodes',
      ),
    )
  }

  if (
    !draft.source.url?.trim() &&
    !draft.source.provenanceNote?.trim() &&
    !draft.source.sourceId?.trim()
  ) {
    issues.push(
      createImportIssue(
        'source_provenance_required',
        'Source URL, source ID, or provenance note is required.',
        'source',
      ),
    )
  }

  if (!isPublicImportSourceKind(draft.source.sourceKind)) {
    issues.push(
      createImportIssue(
        'public_source_kind_required',
        'Public imports must use a reviewable source kind.',
        'source.sourceKind',
      ),
    )
  }

  if (
    draft.reviewStatus === 'published' &&
    draft.targetModerationState !== 'approved_public'
  ) {
    issues.push(
      createImportIssue(
        'published_items_must_be_public',
        'Published imports must target approved public moderation.',
        'targetModerationState',
      ),
    )
  }

  return issues
}

export function canPublishPublicContentImportDraft(
  draft: PublicContentImportDraft,
): boolean {
  return (
    draft.reviewStatus === 'approved' &&
    draft.targetModerationState === 'approved_public' &&
    !validatePublicContentImportDraft(draft).some((issue) => issue.severity === 'error')
  )
}

function createImportIssue(
  code: string,
  message: string,
  field: string,
): ContentImportValidationIssue {
  return {
    code,
    field,
    message,
    severity: 'error',
  }
}
