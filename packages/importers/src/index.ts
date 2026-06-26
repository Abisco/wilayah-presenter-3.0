import type {
  ContentImportValidationIssue,
  ContentItem,
  CorpusContentItem,
  CorpusWorkKind,
  PublicContentImportDraft,
  PublicContentImportKind,
  SourceKind,
} from '@wilayah/domain'
import {
  canPublishPublicContentImportDraft,
  isPublicContentImportKind,
  isReligiousContent,
  shiaSourcePolicy,
  validatePublicContentImportDraft,
  validateCorpusWork,
} from '@wilayah/domain'

export interface ImportPackage {
  sourceKind: SourceKind
  sourceName: string
  importedAt: string
  items: readonly ContentItem[]
}

export interface ImportValidationResult {
  valid: boolean
  errors: readonly string[]
}

export interface CorpusImportPackage {
  sourceKind: SourceKind
  sourceName: string
  importedAt: string
  items: readonly CorpusContentItem[]
}

export interface CorpusImportReviewReport {
  valid: boolean
  sourceKind: SourceKind
  sourceName: string
  importedAt: string
  itemCount: number
  workCount: number
  passageCount: number
  contentKindCounts: Readonly<Record<string, number>>
  moderationCounts: Readonly<Record<string, number>>
  languageCounts: Readonly<Record<string, number>>
  duplicateIds: readonly string[]
  publicImportIssueCount: number
  publishableItemCount: number
  errors: readonly string[]
  warnings: readonly string[]
}

export function validateImportPackage(
  importPackage: ImportPackage,
): ImportValidationResult {
  const errors: string[] = []

  if (importPackage.items.length === 0) {
    errors.push('import package must contain at least one item')
  }

  for (const item of importPackage.items) {
    if (isReligiousContent(item.kind) && item.source.label.trim().length === 0) {
      errors.push(`${item.id} is religious content and must include a source label`)
    }

    if (isReligiousContent(item.kind) && item.moderationState === 'approved_public') {
      errors.push(`${item.id} cannot be imported directly as approved public content`)
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

export function createCorpusImportReviewReport(
  importPackage: CorpusImportPackage,
): CorpusImportReviewReport {
  const errors: string[] = []
  const warnings: string[] = []
  const workIds = new Set<string>()
  const passageIds = new Set<string>()
  const seenCorpusIds = new Set<string>()
  const duplicateIds: string[] = []
  const contentKindCounts = new Map<string, number>()
  const moderationCounts = new Map<string, number>()
  const languageCounts = new Map<string, number>()
  let publicImportIssueCount = 0
  let publishableItemCount = 0

  if (importPackage.items.length === 0) {
    errors.push('import package must contain at least one corpus item')
  }

  if (importPackage.sourceName.trim().length === 0) {
    errors.push('import package must include a source name')
  }

  if (importPackage.importedAt.trim().length === 0) {
    errors.push('import package must include an import timestamp')
  }

  for (const item of importPackage.items) {
    workIds.add(item.work.id)
    passageIds.add(item.passage.id)
    addUniqueCorpusIds(seenCorpusIds, duplicateIds, item)
    increment(contentKindCounts, item.work.kind)
    increment(moderationCounts, item.work.moderationState)
    addWorkLanguages(languageCounts, item)

    const workValidation = validateCorpusWork(item.work)
    errors.push(...workValidation.errors)

    if (item.work.source.sourceKind !== importPackage.sourceKind) {
      warnings.push(`${item.work.id} source kind does not match package source kind`)
    }

    if (item.work.source.name !== importPackage.sourceName) {
      warnings.push(`${item.work.id} source name does not match package source name`)
    }

    if (!item.work.source.importedAt && !importPackage.importedAt) {
      warnings.push(`${item.work.id} has no import timestamp provenance`)
    }

    if (!item.work.source.url && item.work.source.usage === 'review_required') {
      warnings.push(`${item.work.id} review-required source should include a URL`)
    }

    if (!item.work.language && item.passage.lines.length === 0) {
      errors.push(`${item.id} must include a work language or at least one line`)
    }

    const publicDraft = createPublicContentImportDraft(item)

    if (publicDraft) {
      const issues = validatePublicContentImportDraft(publicDraft).map((issue) => ({
        ...issue,
        itemId: item.id,
      }))
      publicImportIssueCount += issues.length
      errors.push(...issues.filter(isErrorIssue).map(formatPublicImportIssue))

      if (canPublishPublicContentImportDraft(publicDraft)) {
        publishableItemCount += 1
      }
    }

    warnings.push(...findTranslationMetadataWarnings(item))
  }

  errors.push(...duplicateIds.map((id) => `duplicate corpus id: ${id}`))

  return {
    valid: errors.length === 0,
    sourceKind: importPackage.sourceKind,
    sourceName: importPackage.sourceName,
    importedAt: importPackage.importedAt,
    itemCount: importPackage.items.length,
    workCount: workIds.size,
    passageCount: passageIds.size,
    contentKindCounts: objectFromCounts(contentKindCounts),
    moderationCounts: objectFromCounts(moderationCounts),
    languageCounts: objectFromCounts(languageCounts),
    duplicateIds: unique(duplicateIds),
    publicImportIssueCount,
    publishableItemCount,
    errors: unique(errors),
    warnings: unique(warnings),
  }
}

export function formatCorpusImportReviewReport(report: CorpusImportReviewReport): string {
  return [
    `Corpus import review: ${report.sourceName} (${report.sourceKind})`,
    `Imported at: ${report.importedAt || 'missing'}`,
    `Items: ${report.itemCount}`,
    `Works: ${report.workCount}`,
    `Passages: ${report.passageCount}`,
    `Content kinds: ${formatCounts(report.contentKindCounts)}`,
    `Moderation: ${formatCounts(report.moderationCounts)}`,
    `Languages: ${formatCounts(report.languageCounts)}`,
    `Public import issues: ${report.publicImportIssueCount}`,
    `Publishable items: ${report.publishableItemCount}`,
    `Valid: ${report.valid ? 'yes' : 'no'}`,
    ...formatList('Errors', report.errors),
    ...formatList('Warnings', report.warnings),
  ].join('\n')
}

export const importPolicySummary = shiaSourcePolicy.importRule

export {
  HADITH_SEGMENTATION_CONFIDENCE_THRESHOLD,
  segmentHadithText,
} from './hadith-segmentation'
export type {
  HadithSegmentationStatus,
  HadithTextSegment,
  HadithTextSegmentationResult,
} from './hadith-segmentation'
export { createDuasOrgV2CorpusItems, validateDuasOrgV2Data } from './duas-org-v2'
export type {
  CreateDuasOrgV2CorpusItemsInput,
  DuasOrgV2Block,
  DuasOrgV2Data,
  DuasOrgV2Segment,
} from './duas-org-v2'

function addWorkLanguages(counts: Map<string, number>, item: CorpusContentItem): void {
  if (item.work.language) {
    increment(counts, item.work.language)
  }

  for (const line of item.passage.lines) {
    increment(counts, line.language)
  }

  for (const translation of item.passage.translations) {
    increment(counts, translation.language)

    for (const line of translation.lines) {
      increment(counts, line.language)
    }
  }
}

function addUniqueCorpusIds(
  seenIds: Set<string>,
  duplicateIds: string[],
  item: CorpusContentItem,
): void {
  addUniqueCorpusId(seenIds, duplicateIds, item.id)

  if (item.passage.id !== item.id) {
    addUniqueCorpusId(seenIds, duplicateIds, item.passage.id)
  }

  for (const line of item.passage.lines) {
    addUniqueCorpusId(seenIds, duplicateIds, line.id)
  }

  for (const translation of item.passage.translations) {
    addUniqueCorpusId(seenIds, duplicateIds, translation.id)

    for (const line of translation.lines) {
      addUniqueCorpusId(seenIds, duplicateIds, line.id)
    }
  }
}

function addUniqueCorpusId(
  seenIds: Set<string>,
  duplicateIds: string[],
  id: string,
): void {
  if (seenIds.has(id)) {
    duplicateIds.push(id)
    return
  }

  seenIds.add(id)
}

function createPublicContentImportDraft(
  item: CorpusContentItem,
): PublicContentImportDraft | null {
  const contentKind = corpusKindToPublicImportKind(item.work.kind)

  if (!contentKind) {
    return null
  }

  const languageCodes = getItemLanguages(item)

  return {
    id: item.work.id,
    title: item.work.title,
    contentKind,
    source: {
      sourceKind: item.work.source.sourceKind,
      label: item.work.source.name,
      language: item.work.language ?? item.passage.lines[0]?.language ?? '',
      ...(item.work.source.url ? { url: item.work.source.url } : {}),
      ...(item.work.source.citationLabel
        ? { sourceId: item.work.source.citationLabel }
        : {}),
      ...(item.work.source.license ? { license: item.work.source.license } : {}),
      ...(item.work.source.provenanceNote
        ? { provenanceNote: item.work.source.provenanceNote }
        : {}),
      ...(item.work.source.translator ? { translator: item.work.source.translator } : {}),
    },
    languageCodes,
    tags: item.work.tags.map((tag) => ({
      id: tag.id,
      label: tag.label,
      category: tag.category,
    })),
    reviewStatus: getContentImportReviewStatus(item),
    targetModerationState: item.work.moderationState,
  }
}

function corpusKindToPublicImportKind(
  kind: CorpusWorkKind,
): PublicContentImportKind | null {
  return isPublicContentImportKind(kind as PublicContentImportKind)
    ? (kind as PublicContentImportKind)
    : null
}

function getContentImportReviewStatus(
  item: CorpusContentItem,
): PublicContentImportDraft['reviewStatus'] {
  if (
    item.work.moderationState === 'approved_public' &&
    item.work.source.usage === 'approved_public'
  ) {
    return 'approved'
  }

  if (item.work.moderationState === 'rejected') {
    return 'rejected'
  }

  if (item.work.moderationState === 'archived') {
    return 'archived'
  }

  return 'ready_for_review'
}

function getItemLanguages(item: CorpusContentItem): readonly string[] {
  const languages = new Set<string>()

  if (item.work.language) {
    languages.add(item.work.language)
  }

  for (const line of item.passage.lines) {
    languages.add(line.language)
  }

  for (const translation of item.passage.translations) {
    languages.add(translation.language)

    for (const line of translation.lines) {
      languages.add(line.language)
    }
  }

  return [...languages].sort((left, right) => left.localeCompare(right))
}

function findTranslationMetadataWarnings(item: CorpusContentItem): readonly string[] {
  const warnings: string[] = []

  for (const translation of item.passage.translations) {
    if (!translation.translator && !translation.source.translator) {
      warnings.push(`${translation.id} should include translator metadata`)
    }
  }

  return warnings
}

function isErrorIssue(issue: ContentImportValidationIssue): boolean {
  return issue.severity === 'error'
}

function formatPublicImportIssue(issue: ContentImportValidationIssue): string {
  return `${issue.itemId ? `${issue.itemId} ` : ''}${issue.message}`
}

function increment(counts: Map<string, number>, key: string): void {
  counts.set(key, (counts.get(key) ?? 0) + 1)
}

function objectFromCounts(counts: Map<string, number>): Readonly<Record<string, number>> {
  return Object.fromEntries(
    [...counts.entries()].sort(([left], [right]) => left.localeCompare(right)),
  )
}

function formatCounts(counts: Readonly<Record<string, number>>): string {
  const entries = Object.entries(counts)

  if (entries.length === 0) {
    return 'none'
  }

  return entries.map(([key, value]) => `${key}=${value}`).join(', ')
}

function formatList(label: string, items: readonly string[]): readonly string[] {
  if (items.length === 0) {
    return [`${label}: none`]
  }

  return [`${label}:`, ...items.map((item) => `- ${item}`)]
}

function unique(items: readonly string[]): readonly string[] {
  return [...new Set(items)]
}
