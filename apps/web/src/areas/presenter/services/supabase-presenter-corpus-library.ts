import { cloudCorpusItemRowToContentItem } from '@wilayah/data/browser'
import type {
  CloudCorpusItemRow,
  CorpusMatchedField,
  CorpusRepository,
  CorpusSourceSummary,
} from '@wilayah/data/browser'
import type { SupabaseConfigResult } from '@wilayah/data/supabase'
import { guestCorpusAccess } from '@wilayah/domain'

import { getBrowserSupabaseClient } from '../../../lib/supabase-client'
import { corpusItemToPresenterContentItem } from './corpus-presenter-adapter'
import type { PresenterCorpusLibrary } from './presenter-corpus-library'

export type CloudCorpusSetupResult =
  | {
      ok: true
      library: PresenterCorpusLibrary
    }
  | {
      ok: false
      errors: readonly string[]
    }

export type CloudCorpusRepositorySetupResult =
  | {
      ok: true
      repository: CorpusRepository
    }
  | {
      ok: false
      errors: readonly string[]
    }

interface SupabaseCorpusItemDatabaseRow {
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
  payload: CloudCorpusItemRow['payload']
}

interface SupabaseCorpusQueryResult {
  data: unknown
  error: Error | null
}

interface SupabaseCorpusMaybeSingleResult {
  data: unknown
  error: Error | null
}

interface SupabaseCorpusQuery extends PromiseLike<SupabaseCorpusQueryResult> {
  eq(column: string, value: string): SupabaseCorpusQuery
  ilike(column: string, pattern: string): SupabaseCorpusQuery
  in(column: string, values: readonly string[]): SupabaseCorpusQuery
  limit(count: number): SupabaseCorpusQuery
  maybeSingle(): Promise<SupabaseCorpusMaybeSingleResult>
  order(column: string, options: { ascending: boolean }): SupabaseCorpusQuery
}

interface SupabaseCorpusTable {
  select(columns: string): SupabaseCorpusQuery
}

interface SupabaseCorpusClient {
  from(table: 'corpus_items'): SupabaseCorpusTable
}

const corpusSelectColumns = [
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
  'payload',
].join(', ')

export function createBrowserCloudCorpusLibrary(
  env: ImportMetaEnv,
): CloudCorpusSetupResult {
  const setup = createBrowserCloudCorpusRepository(env)

  if (!setup.ok) {
    return setup
  }

  return {
    ok: true,
    library: createPresenterCorpusLibraryFromRepository(setup.repository),
  }
}

export function createBrowserCloudCorpusRepository(
  env: ImportMetaEnv,
): CloudCorpusRepositorySetupResult {
  const setup = getBrowserSupabaseClient(env)

  if (!setup.ok) {
    return {
      ok: false,
      errors: setup.errors,
    }
  }

  return {
    ok: true,
    repository: createSupabaseCorpusRepository(
      setup.client as unknown as SupabaseCorpusClient,
    ),
  }
}

export function createSupabasePresenterCorpusLibrary(
  client: SupabaseCorpusClient,
): PresenterCorpusLibrary {
  const repository = createSupabaseCorpusRepository(client)

  return createPresenterCorpusLibraryFromRepository(repository)
}

function createPresenterCorpusLibraryFromRepository(
  repository: CorpusRepository,
): PresenterCorpusLibrary {
  return {
    async searchContent(query) {
      const results = await repository.search(query, guestCorpusAccess)

      return results.map((result) => ({
        item: corpusItemToPresenterContentItem(result.item),
        matchedFields: result.matchedFields.map(mapCorpusMatchedField),
      }))
    },

    async getContentItem(id) {
      const item = await repository.getItem(id, guestCorpusAccess)

      return item ? corpusItemToPresenterContentItem(item) : null
    },

    async listSources() {
      return repository.listSources(guestCorpusAccess)
    },
  }
}

export function createSupabaseCorpusRepository(
  client: SupabaseCorpusClient,
): CorpusRepository {
  const repository: CorpusRepository = {
    async search(query) {
      const normalizedTerm = query.term.trim()

      if (!normalizedTerm) {
        return []
      }

      let request = client
        .from('corpus_items')
        .select(corpusSelectColumns)
        .eq('moderation_state', 'approved_public')
        .ilike('search_text', `%${escapePostgrestLikePattern(normalizedTerm)}%`)
        .order('sort_key', { ascending: true })
        .limit(query.limit ?? 25)

      if (query.sourceKinds?.length) {
        request = request.in('source_kind', [...query.sourceKinds])
      }

      if (query.workKinds?.length) {
        request = request.in('work_kind', [...query.workKinds])
      }

      const { data, error } = await request

      if (error) {
        throw error
      }

      return readRows(data).map((row) => ({
        item: cloudCorpusItemRowToContentItem(row),
        matchedFields: getCloudCorpusMatchedFields(row, normalizedTerm),
      }))
    },

    async getItem(id) {
      const { data, error } = await client
        .from('corpus_items')
        .select(corpusSelectColumns)
        .eq('id', id)
        .eq('moderation_state', 'approved_public')
        .maybeSingle()

      if (error) {
        throw error
      }

      return data ? cloudCorpusItemRowToContentItem(readRow(data)) : null
    },

    async getWork(id, access) {
      const results = await repository.search({ term: id, limit: 1 }, access)

      return results.find((result) => result.item.work.id === id)?.item.work ?? null
    },

    async getPassage(id, access) {
      const item = await repository.getItem(id, access)

      return item?.passage ?? null
    },

    async listSources() {
      const { data, error } = await client
        .from('corpus_items')
        .select(corpusSelectColumns)
        .eq('moderation_state', 'approved_public')
        .limit(1000)

      if (error) {
        throw error
      }

      return listSourceSummaries(readRows(data))
    },
  }

  return repository
}

export function mapSupabaseCorpusConfigResult(
  result: SupabaseConfigResult,
): readonly string[] {
  return result.ok ? [] : result.errors
}

function readRows(data: unknown): readonly CloudCorpusItemRow[] {
  return Array.isArray(data) ? data.map(readRow) : []
}

function readRow(data: unknown): CloudCorpusItemRow {
  const row = data as SupabaseCorpusItemDatabaseRow

  return {
    id: row.id,
    sourceKind: row.source_kind as CloudCorpusItemRow['sourceKind'],
    workKind: row.work_kind as CloudCorpusItemRow['workKind'],
    workTitle: row.work_title,
    passageKind: row.passage_kind as CloudCorpusItemRow['passageKind'],
    referenceLabel: row.reference_label,
    sortKey: row.sort_key,
    language: row.language,
    moderationState: row.moderation_state as CloudCorpusItemRow['moderationState'],
    searchText: row.search_text,
    payload: row.payload,
  }
}

function listSourceSummaries(
  rows: readonly CloudCorpusItemRow[],
): readonly CorpusSourceSummary[] {
  const sourcesById = new Map<string, CorpusSourceSummary>()

  for (const row of rows) {
    const item = cloudCorpusItemRowToContentItem(row)
    const source = item.work.source
    const id = `${source.sourceKind}:${source.name}`

    if (!sourcesById.has(id)) {
      sourcesById.set(id, {
        id,
        ...source,
        ...(item.work.language ? { language: item.work.language } : {}),
      })
    }
  }

  return [...sourcesById.values()]
}

function getCloudCorpusMatchedFields(
  row: CloudCorpusItemRow,
  term: string,
): readonly CorpusMatchedField[] {
  const normalizedTerm = normalizeSearchTerm(term)
  const item = cloudCorpusItemRowToContentItem(row)
  const fields: CorpusMatchedField[] = []

  if (
    matches(item.work.title, normalizedTerm) ||
    matches(item.work.subtitle, normalizedTerm)
  ) {
    fields.push('title')
  }

  if (matches(item.passage.referenceLabel, normalizedTerm)) {
    fields.push('reference')
  }

  if (item.passage.lines.some((line) => matches(line.text, normalizedTerm))) {
    fields.push('source_text')
  }

  if (
    item.passage.translations.some((translation) =>
      translation.lines.some((line) => matches(line.text, normalizedTerm)),
    )
  ) {
    fields.push('translation')
  }

  if (item.work.tags.some((tag) => matches(tag.label, normalizedTerm))) {
    fields.push('tag')
  }

  if (
    matches(item.work.source.name, normalizedTerm) ||
    matches(item.work.source.citationLabel, normalizedTerm)
  ) {
    fields.push('source')
  }

  return fields.length > 0 ? fields : ['source']
}

function mapCorpusMatchedField(field: CorpusMatchedField) {
  if (field === 'title' || field === 'tag') {
    return field
  }

  if (field === 'source') {
    return 'source'
  }

  return 'segment'
}

function matches(value: string | undefined, normalizedTerm: string): boolean {
  const normalizedValue = normalizeSearchTerm(value ?? '')

  return (
    normalizedValue.includes(normalizedTerm) ||
    normalizedTerm.split(' ').every((token) => normalizedValue.includes(token))
  )
}

function normalizeSearchTerm(term: string): string {
  return term
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064b-\u065f\u0670]/g, '')
    .replace(/\u0640/g, '')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[-_]/g, ' ')
    .replace(/\s+/g, ' ')
}

function escapePostgrestLikePattern(value: string): string {
  return value.replace(/[%_]/g, (match) => `\\${match}`)
}
