import type {
  CorpusPassageKind,
  CorpusWorkKind,
  ModerationState,
  SourceKind,
} from '@wilayah/domain'
import { corpusWorkKinds, sourceKinds } from '@wilayah/domain'

import { getBrowserSupabaseClient } from '../../../lib/supabase-client'
import type {
  MaintainerCorpusRepository,
  MaintainerCorpusRow,
  MaintainerCorpusSearchInput,
} from './maintainer-corpus-console'
import { maintainerCorpusRowToPreview } from './maintainer-corpus-console'

export type MaintainerCorpusSetupResult =
  | {
      ok: true
      repository: MaintainerCorpusRepository
    }
  | {
      ok: false
      errors: readonly string[]
    }

interface SupabaseMaintainerCorpusDatabaseRow {
  id: string
  source_kind: string
  work_kind: string
  work_title: string
  passage_kind: string
  reference_label: string
  sort_key: string
  language: string | null
  moderation_state: string
  search_text: string
  created_at?: string
  updated_at?: string
  payload?: unknown
}

interface SupabaseMaintainerCorpusQueryResult {
  count?: number | null
  data: unknown
  error: Error | null
}

interface SupabaseMaintainerCorpusQuery extends PromiseLike<SupabaseMaintainerCorpusQueryResult> {
  eq(column: string, value: string): SupabaseMaintainerCorpusQuery
  ilike(column: string, pattern: string): SupabaseMaintainerCorpusQuery
  limit(count: number): SupabaseMaintainerCorpusQuery
  order(column: string, options: { ascending: boolean }): SupabaseMaintainerCorpusQuery
}

interface SupabaseMaintainerCorpusSelectOptions {
  count?: 'exact'
  head?: boolean
}

interface SupabaseMaintainerCorpusTable {
  select(
    columns: string,
    options?: SupabaseMaintainerCorpusSelectOptions,
  ): SupabaseMaintainerCorpusQuery
}

interface SupabaseMaintainerCorpusClient {
  from(table: 'corpus_items'): SupabaseMaintainerCorpusTable
}

const summaryColumns = [
  'id',
  'source_kind',
  'work_kind',
  'work_title',
  'passage_kind',
  'reference_label',
  'sort_key',
  'language',
  'moderation_state',
  'search_text',
  'created_at',
  'updated_at',
].join(', ')

const previewColumns = `${summaryColumns}, payload`
const moderationStates = [
  'draft',
  'private',
  'review_pending',
  'approved_public',
  'rejected',
  'archived',
] as const satisfies readonly ModerationState[]

export function createBrowserMaintainerCorpusRepository(
  env: ImportMetaEnv,
): MaintainerCorpusSetupResult {
  const setup = getBrowserSupabaseClient(env)

  if (!setup.ok) {
    return {
      ok: false,
      errors: setup.errors,
    }
  }

  const client: unknown = setup.client

  return {
    ok: true,
    repository: createSupabaseMaintainerCorpusRepository(
      client as SupabaseMaintainerCorpusClient,
    ),
  }
}

export function createSupabaseMaintainerCorpusRepository(
  client: SupabaseMaintainerCorpusClient,
): MaintainerCorpusRepository {
  return {
    async getOverview() {
      const [totalRows, moderationStateCounts, sourceKindCounts, workKindCounts] =
        await Promise.all([
          countRows(client),
          countByKnownValues(client, 'moderation_state', moderationStates),
          countByKnownValues(client, 'source_kind', sourceKinds),
          countByKnownValues(client, 'work_kind', corpusWorkKinds),
        ])

      return {
        totalRows,
        generatedAtIso: new Date().toISOString(),
        moderationStateCounts,
        sourceKindCounts,
        workKindCounts,
      }
    },

    async search(input) {
      const { data, error } = await buildSearchRequest(client, input)

      if (error) {
        throw error
      }

      return readRows(data).map(maintainerCorpusRowToPreview)
    },
  }
}

async function countByKnownValues(
  client: SupabaseMaintainerCorpusClient,
  column: 'moderation_state' | 'source_kind' | 'work_kind',
  values: readonly string[],
): Promise<readonly { id: string; count: number }[]> {
  const counts = await Promise.all(
    values.map(async (value) => ({
      id: value,
      count: await countRows(client, { column, value }),
    })),
  )

  return counts
    .filter((item) => item.count > 0)
    .sort((left, right) => right.count - left.count || left.id.localeCompare(right.id))
}

async function countRows(
  client: SupabaseMaintainerCorpusClient,
  filter?: { column: string; value: string },
): Promise<number> {
  let request = client.from('corpus_items').select('id', { count: 'exact', head: true })

  if (filter) {
    request = request.eq(filter.column, filter.value)
  }

  const { count, error } = await request

  if (error) {
    throw error
  }

  return count ?? 0
}

function buildSearchRequest(
  client: SupabaseMaintainerCorpusClient,
  input: MaintainerCorpusSearchInput,
): SupabaseMaintainerCorpusQuery {
  let request = client
    .from('corpus_items')
    .select(previewColumns)
    .order('sort_key', { ascending: true })
    .limit(input.limit ?? 50)

  const term = input.term?.trim()

  if (term) {
    request = request.ilike('search_text', `%${escapePostgrestLikePattern(term)}%`)
  }

  if (input.sourceKind && input.sourceKind !== 'all') {
    request = request.eq('source_kind', input.sourceKind)
  }

  if (input.workKind && input.workKind !== 'all') {
    request = request.eq('work_kind', input.workKind)
  }

  if (input.moderationState && input.moderationState !== 'all') {
    request = request.eq('moderation_state', input.moderationState)
  }

  return request
}

function readRows(data: unknown): readonly MaintainerCorpusRow[] {
  return Array.isArray(data) ? data.map(readRow) : []
}

function readRow(data: unknown): MaintainerCorpusRow {
  const row = data as SupabaseMaintainerCorpusDatabaseRow

  return {
    id: row.id,
    sourceKind: row.source_kind as SourceKind,
    workKind: row.work_kind as CorpusWorkKind,
    workTitle: row.work_title,
    passageKind: row.passage_kind as CorpusPassageKind,
    referenceLabel: row.reference_label,
    sortKey: row.sort_key,
    language: row.language,
    moderationState: row.moderation_state as ModerationState,
    searchText: row.search_text,
    ...(row.created_at ? { createdAt: row.created_at } : {}),
    ...(row.updated_at ? { updatedAt: row.updated_at } : {}),
    ...(row.payload ? { payload: row.payload } : {}),
  }
}

function escapePostgrestLikePattern(value: string): string {
  return value.replace(/[%_\\]/g, (character) => `\\${character}`)
}
