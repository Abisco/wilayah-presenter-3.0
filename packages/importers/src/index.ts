import type { ContentItem, SourceKind } from '@wilayah/domain'
import { isReligiousContent, shiaSourcePolicy } from '@wilayah/domain'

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

export const importPolicySummary = shiaSourcePolicy.importRule
