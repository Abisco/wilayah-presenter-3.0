import type {
  ContentImportReviewStatus,
  ContentImportValidationIssue,
  ContentImportValidationSeverity,
  ModerationState,
  PublicContentImportDraft,
  PublicContentImportKind,
  SourceKind,
} from '@wilayah/domain'

export interface CloudContentImportPackageRecord {
  id: string
  title: string
  sourceKind: SourceKind
  sourceName: string
  importedAt: string
  contentKinds: readonly PublicContentImportKind[]
  reviewStatus: ContentImportReviewStatus
  targetModerationState: ModerationState
  itemCount: number
  validationIssueCount: number
  publishableItemCount: number
  createdAt: string
  updatedAt: string
  reviewedByUserId?: string
  reviewerNotes?: string
  sourceUrl?: string
}

export interface CloudContentImportItemRecord extends PublicContentImportDraft {
  packageId: string
  createdAt: string
  updatedAt: string
  corpusItemId?: string
}

export interface CloudContentImportValidationIssueRecord extends ContentImportValidationIssue {
  id: string
  packageId: string
  severity: ContentImportValidationSeverity
  createdAt: string
}

export interface CloudContentImportPackageListInput {
  limit?: number
  reviewStatus?: ContentImportReviewStatus | 'all'
}

export interface CloudContentImportItemListInput {
  limit?: number
  packageId: string
}

export interface CloudContentImportValidationIssueListInput {
  limit?: number
  packageId: string
}

export interface CloudContentIntakeRepository {
  listPackages(
    input?: CloudContentImportPackageListInput,
  ): Promise<readonly CloudContentImportPackageRecord[]>
  listItems(
    input: CloudContentImportItemListInput,
  ): Promise<readonly CloudContentImportItemRecord[]>
  listValidationIssues(
    input: CloudContentImportValidationIssueListInput,
  ): Promise<readonly CloudContentImportValidationIssueRecord[]>
}
