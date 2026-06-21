import type { ContentItem, CorpusContentItem, SourceKind } from '@wilayah/domain'
import {
  isReligiousContent,
  shiaSourcePolicy,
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
  moderationCounts: Readonly<Record<string, number>>
  languageCounts: Readonly<Record<string, number>>
  errors: readonly string[]
  warnings: readonly string[]
}

export function validateImportPackage(importPackage: ImportPackage): ImportValidationResult {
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
  const moderationCounts = new Map<string, number>()
  const languageCounts = new Map<string, number>()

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
  }

  return {
    valid: errors.length === 0,
    sourceKind: importPackage.sourceKind,
    sourceName: importPackage.sourceName,
    importedAt: importPackage.importedAt,
    itemCount: importPackage.items.length,
    workCount: workIds.size,
    passageCount: passageIds.size,
    moderationCounts: objectFromCounts(moderationCounts),
    languageCounts: objectFromCounts(languageCounts),
    errors: unique(errors),
    warnings: unique(warnings),
  }
}

export function formatCorpusImportReviewReport(
  report: CorpusImportReviewReport,
): string {
  return [
    `Corpus import review: ${report.sourceName} (${report.sourceKind})`,
    `Imported at: ${report.importedAt || 'missing'}`,
    `Items: ${report.itemCount}`,
    `Works: ${report.workCount}`,
    `Passages: ${report.passageCount}`,
    `Moderation: ${formatCounts(report.moderationCounts)}`,
    `Languages: ${formatCounts(report.languageCounts)}`,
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

function addWorkLanguages(
  counts: Map<string, number>,
  item: CorpusContentItem,
): void {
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
