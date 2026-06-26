import type {
  CloudBackgroundAssetRecord,
  CloudBackgroundAssetRepository,
  CloudBackgroundAssetRuleRecord,
} from '@wilayah/data/browser'
import type {
  BackgroundAssetKind,
  BackgroundAssetRecommendationTarget,
  BackgroundAssetSource,
  BackgroundAssetStorageKind,
  ContentTag,
  ModerationState,
  OutputLookKind,
  RecommendedOverlayKind,
} from '@wilayah/domain'

import { getBrowserSupabaseClient } from '../../../lib/supabase-client'

export type BackgroundAssetSetupResult =
  | {
      ok: true
      repository: CloudBackgroundAssetRepository
    }
  | {
      ok: false
      errors: readonly string[]
    }

interface SupabaseQueryResult {
  data: unknown
  error: Error | null
}

interface SupabaseSingleResult {
  data: unknown
  error: Error | null
}

interface SupabaseQuery extends PromiseLike<SupabaseQueryResult> {
  eq(column: string, value: string): SupabaseQuery
  limit(count: number): SupabaseQuery
  order(column: string, options: { ascending: boolean }): SupabaseQuery
}

interface SupabaseSingleQuery {
  single(): Promise<SupabaseSingleResult>
}

interface SupabaseMutation {
  select(columns: string): SupabaseSingleQuery
}

interface SupabaseTable {
  select(columns: string): SupabaseQuery
  upsert(
    row: Record<string, unknown>,
    options?: { onConflict?: string },
  ): SupabaseMutation
}

interface SupabaseBackgroundAssetClient {
  from(table: 'background_assets' | 'background_asset_rules'): SupabaseTable
}

export interface BackgroundAssetRow {
  id: string
  title: string
  kind: string
  storage_kind: string
  src: string
  tags: unknown
  source: unknown
  recommended_overlay: string
  allowed_output_looks?: readonly string[] | null
  moderation_state: string
  readability?: unknown
  created_at: string
  updated_at: string
  created_by_user_id?: string | null
  reviewed_by_user_id?: string | null
  review_note?: string | null
}

export interface BackgroundAssetRuleRow {
  id: string
  asset_id: string
  target: unknown
  priority: number
  created_at: string
  updated_at: string
}

const backgroundAssetColumns = [
  'id',
  'title',
  'kind',
  'storage_kind',
  'src',
  'tags',
  'source',
  'recommended_overlay',
  'allowed_output_looks',
  'moderation_state',
  'readability',
  'created_by_user_id',
  'reviewed_by_user_id',
  'review_note',
  'created_at',
  'updated_at',
].join(', ')

const backgroundAssetRuleColumns = [
  'id',
  'asset_id',
  'target',
  'priority',
  'created_at',
  'updated_at',
].join(', ')

export function createBrowserBackgroundAssetRepository(
  env: ImportMetaEnv,
): BackgroundAssetSetupResult {
  const setup = getBrowserSupabaseClient(env)

  if (!setup.ok) {
    return {
      ok: false,
      errors: setup.errors,
    }
  }

  return {
    ok: true,
    repository: createSupabaseBackgroundAssetRepository(
      setup.client as unknown as SupabaseBackgroundAssetClient,
    ),
  }
}

export function createSupabaseBackgroundAssetRepository(
  client: SupabaseBackgroundAssetClient,
): CloudBackgroundAssetRepository {
  return {
    async listApprovedCatalog() {
      const [assets, rules] = await Promise.all([
        this.listAssets({ moderationState: 'approved_public' }),
        selectRows<BackgroundAssetRuleRow>(
          client
            .from('background_asset_rules')
            .select(backgroundAssetRuleColumns)
            .order('created_at', { ascending: true }),
        ),
      ])

      return {
        assets,
        recommendationRules: rules.map(backgroundAssetRuleRowToRule),
      }
    },

    async listAssets(input = {}) {
      let request = client
        .from('background_assets')
        .select(backgroundAssetColumns)
        .order('updated_at', { ascending: false })
        .limit(input.limit ?? 100)

      if (input.moderationState && input.moderationState !== 'all') {
        request = request.eq('moderation_state', input.moderationState)
      }

      return selectRows<BackgroundAssetRow>(request).then((rows) =>
        rows.map(backgroundAssetRowToRecord),
      )
    },

    async listRules(input = {}) {
      let request = client
        .from('background_asset_rules')
        .select(backgroundAssetRuleColumns)
        .order('updated_at', { ascending: false })
        .limit(input.limit ?? 100)

      if (input.assetId) {
        request = request.eq('asset_id', input.assetId)
      }

      return selectRows<BackgroundAssetRuleRow>(request).then((rows) =>
        rows.map(backgroundAssetRuleRowToRule),
      )
    },

    async saveAsset(asset) {
      const row = await mutateOne<BackgroundAssetRow>(
        client
          .from('background_assets')
          .upsert(backgroundAssetRecordToUpsertRow(asset), { onConflict: 'id' })
          .select(backgroundAssetColumns),
      )

      return backgroundAssetRowToRecord(row)
    },

    async saveRule(rule) {
      const row = await mutateOne<BackgroundAssetRuleRow>(
        client
          .from('background_asset_rules')
          .upsert(backgroundAssetRuleToUpsertRow(rule), { onConflict: 'id' })
          .select(backgroundAssetRuleColumns),
      )

      return backgroundAssetRuleRowToRule(row)
    },
  }
}

export function backgroundAssetRowToRecord(
  row: BackgroundAssetRow,
): CloudBackgroundAssetRecord {
  return {
    id: row.id,
    title: row.title,
    kind: row.kind as BackgroundAssetKind,
    storage: row.storage_kind as BackgroundAssetStorageKind,
    src: row.src,
    tags: readArray<ContentTag>(row.tags),
    source: row.source as BackgroundAssetSource,
    recommendedOverlay: row.recommended_overlay as RecommendedOverlayKind,
    moderationState: row.moderation_state as ModerationState,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...(row.allowed_output_looks?.length
      ? { allowedOutputLooks: row.allowed_output_looks as readonly OutputLookKind[] }
      : {}),
    ...(row.readability && isObject(row.readability)
      ? { readability: row.readability }
      : {}),
    ...(row.created_by_user_id ? { createdByUserId: row.created_by_user_id } : {}),
    ...(row.reviewed_by_user_id ? { reviewedByUserId: row.reviewed_by_user_id } : {}),
    ...(row.review_note ? { reviewNote: row.review_note } : {}),
  }
}

export function backgroundAssetRecordToUpsertRow(
  asset: CloudBackgroundAssetRecord,
): Record<string, unknown> {
  return withoutUndefined({
    id: asset.id,
    title: asset.title,
    kind: asset.kind,
    storage_kind: asset.storage,
    src: asset.src,
    tags: asset.tags,
    source: asset.source,
    recommended_overlay: asset.recommendedOverlay,
    allowed_output_looks: asset.allowedOutputLooks ?? [],
    moderation_state: asset.moderationState ?? 'review_pending',
    readability: asset.readability ?? {},
    created_by_user_id: asset.createdByUserId,
    reviewed_by_user_id: asset.reviewedByUserId,
    review_note: asset.reviewNote ?? '',
  })
}

export function backgroundAssetRuleRowToRule(
  row: BackgroundAssetRuleRow,
): CloudBackgroundAssetRuleRecord {
  return {
    id: row.id,
    assetId: row.asset_id,
    target: row.target as BackgroundAssetRecommendationTarget,
    priority: row.priority,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function backgroundAssetRuleToUpsertRow(
  rule: CloudBackgroundAssetRuleRecord,
): Record<string, unknown> {
  return {
    id: rule.id,
    asset_id: rule.assetId,
    target: rule.target,
    priority: rule.priority ?? 0,
  }
}

async function selectRows<T>(query: PromiseLike<SupabaseQueryResult>): Promise<T[]> {
  const { data, error } = await query

  if (error) {
    throw error
  }

  return Array.isArray(data) ? (data as T[]) : []
}

async function mutateOne<T>(query: SupabaseSingleQuery): Promise<T> {
  const { data, error } = await query.single()

  if (error) {
    throw error
  }

  return data as T
}

function readArray<T>(value: unknown): readonly T[] {
  return Array.isArray(value) ? (value as readonly T[]) : []
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function withoutUndefined(input: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(input).filter(([, value]) => value !== undefined),
  )
}
