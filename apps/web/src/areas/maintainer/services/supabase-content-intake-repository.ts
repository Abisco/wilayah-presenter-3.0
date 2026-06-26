import type {
  CloudContentImportItemRecord,
  CloudContentImportPackageRecord,
  CloudContentImportValidationIssueRecord,
  CloudContentIntakeRepository,
} from '@wilayah/data/browser'
import type {
  ContentImportReviewStatus,
  ContentImportSourceMetadata,
  ContentImportValidationIssue,
  ContentImportValidationSeverity,
  ContentTag,
  ModerationState,
  PublicContentImportKind,
  SourceKind,
} from '@wilayah/domain'

import { getBrowserSupabaseClient } from '../../../lib/supabase-client'

export type ContentIntakeSetupResult =
  | {
      ok: true
      repository: CloudContentIntakeRepository
    }
  | {
      ok: false
      errors: readonly string[]
    }

interface SupabaseQueryResult {
  data: unknown
  error: Error | null
}

interface SupabaseQuery extends PromiseLike<SupabaseQueryResult> {
  eq(column: string, value: string): SupabaseQuery
  limit(count: number): SupabaseQuery
  order(column: string, options: { ascending: boolean }): SupabaseQuery
}

interface SupabaseTable {
  select(columns: string): SupabaseQuery
}

interface SupabaseContentIntakeClient {
  from(
    table:
      | 'content_import_packages'
      | 'content_import_items'
      | 'content_import_validation_issues',
  ): SupabaseTable
}

export interface ContentImportPackageRow {
  id: string
  title: string
  source_kind: string
  source_name: string
  source_url?: string | null
  imported_at: string
  content_kinds: unknown
  review_status: string
  target_moderation_state: string
  reviewer_notes?: string | null
  reviewed_by_user_id?: string | null
  item_count: number
  validation_issue_count: number
  publishable_item_count: number
  created_at: string
  updated_at: string
}

export interface ContentImportItemRow {
  id: string
  package_id: string
  title: string
  content_kind: string
  source: unknown
  language_codes: unknown
  tags: unknown
  review_status: string
  target_moderation_state: string
  validation_issues?: unknown
  reviewer_notes?: string | null
  corpus_item_id?: string | null
  created_at: string
  updated_at: string
}

export interface ContentImportValidationIssueRow {
  id: string
  package_id: string
  item_id?: string | null
  code: string
  message: string
  severity: string
  field?: string | null
  created_at: string
}

const contentImportPackageColumns = [
  'id',
  'title',
  'source_kind',
  'source_name',
  'source_url',
  'imported_at',
  'content_kinds',
  'review_status',
  'target_moderation_state',
  'reviewer_notes',
  'reviewed_by_user_id',
  'item_count',
  'validation_issue_count',
  'publishable_item_count',
  'created_at',
  'updated_at',
].join(', ')

const contentImportItemColumns = [
  'id',
  'package_id',
  'title',
  'content_kind',
  'source',
  'language_codes',
  'tags',
  'review_status',
  'target_moderation_state',
  'validation_issues',
  'reviewer_notes',
  'corpus_item_id',
  'created_at',
  'updated_at',
].join(', ')

const contentImportValidationIssueColumns = [
  'id',
  'package_id',
  'item_id',
  'code',
  'message',
  'severity',
  'field',
  'created_at',
].join(', ')

export function createBrowserContentIntakeRepository(
  env: ImportMetaEnv,
): ContentIntakeSetupResult {
  const setup = getBrowserSupabaseClient(env)

  if (!setup.ok) {
    return {
      ok: false,
      errors: setup.errors,
    }
  }

  return {
    ok: true,
    repository: createSupabaseContentIntakeRepository(
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- Keep Supabase's deep generic client type outside this narrow repository boundary.
      setup.client as unknown as SupabaseContentIntakeClient,
    ),
  }
}

export function createSupabaseContentIntakeRepository(
  client: SupabaseContentIntakeClient,
): CloudContentIntakeRepository {
  return {
    async listPackages(input = {}) {
      let request = client
        .from('content_import_packages')
        .select(contentImportPackageColumns)
        .order('updated_at', { ascending: false })
        .limit(input.limit ?? 25)

      if (input.reviewStatus && input.reviewStatus !== 'all') {
        request = request.eq('review_status', input.reviewStatus)
      }

      return selectRows<ContentImportPackageRow>(request).then((rows) =>
        rows.map(contentImportPackageRowToRecord),
      )
    },

    async listItems(input) {
      return selectRows<ContentImportItemRow>(
        client
          .from('content_import_items')
          .select(contentImportItemColumns)
          .eq('package_id', input.packageId)
          .order('created_at', { ascending: true })
          .limit(input.limit ?? 100),
      ).then((rows) => rows.map(contentImportItemRowToRecord))
    },

    async listValidationIssues(input) {
      return selectRows<ContentImportValidationIssueRow>(
        client
          .from('content_import_validation_issues')
          .select(contentImportValidationIssueColumns)
          .eq('package_id', input.packageId)
          .order('created_at', { ascending: true })
          .limit(input.limit ?? 100),
      ).then((rows) => rows.map(contentImportValidationIssueRowToRecord))
    },
  }
}

export function contentImportPackageRowToRecord(
  row: ContentImportPackageRow,
): CloudContentImportPackageRecord {
  return {
    id: row.id,
    title: row.title,
    sourceKind: row.source_kind as SourceKind,
    sourceName: row.source_name,
    importedAt: row.imported_at,
    contentKinds: readArray<PublicContentImportKind>(row.content_kinds),
    reviewStatus: row.review_status as ContentImportReviewStatus,
    targetModerationState: row.target_moderation_state as ModerationState,
    itemCount: row.item_count,
    validationIssueCount: row.validation_issue_count,
    publishableItemCount: row.publishable_item_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...(row.reviewed_by_user_id ? { reviewedByUserId: row.reviewed_by_user_id } : {}),
    ...(row.reviewer_notes ? { reviewerNotes: row.reviewer_notes } : {}),
    ...(row.source_url ? { sourceUrl: row.source_url } : {}),
  }
}

export function contentImportItemRowToRecord(
  row: ContentImportItemRow,
): CloudContentImportItemRecord {
  return {
    id: row.id,
    packageId: row.package_id,
    title: row.title,
    contentKind: row.content_kind as PublicContentImportKind,
    source: row.source as ContentImportSourceMetadata,
    languageCodes: readArray<string>(row.language_codes),
    tags: readArray<ContentTag>(row.tags),
    reviewStatus: row.review_status as ContentImportReviewStatus,
    targetModerationState: row.target_moderation_state as ModerationState,
    validationIssues: readArray<ContentImportValidationIssue>(row.validation_issues),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...(row.reviewer_notes ? { reviewerNotes: row.reviewer_notes } : {}),
    ...(row.corpus_item_id ? { corpusItemId: row.corpus_item_id } : {}),
  }
}

export function contentImportValidationIssueRowToRecord(
  row: ContentImportValidationIssueRow,
): CloudContentImportValidationIssueRecord {
  return {
    id: row.id,
    packageId: row.package_id,
    code: row.code,
    message: row.message,
    severity: row.severity as ContentImportValidationSeverity,
    createdAt: row.created_at,
    ...(row.field ? { field: row.field } : {}),
    ...(row.item_id ? { itemId: row.item_id } : {}),
  }
}

async function selectRows<T>(query: PromiseLike<SupabaseQueryResult>): Promise<T[]> {
  const { data, error } = await query

  if (error) {
    throw error
  }

  return Array.isArray(data) ? (data as T[]) : []
}

function readArray<T>(value: unknown): readonly T[] {
  return Array.isArray(value) ? (value as readonly T[]) : []
}
