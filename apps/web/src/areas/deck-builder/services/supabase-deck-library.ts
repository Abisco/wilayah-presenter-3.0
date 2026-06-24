import { createClient } from '@supabase/supabase-js'
import {
  createWilayahSupabaseClientOptions,
  readSupabaseClientConfig,
} from '@wilayah/data'
import type { SupabaseConfigResult } from '@wilayah/data'

import type { DeckContentKind, DeckSetDraft } from './deck-builder'
import { validateDeckSetDraft } from './deck-builder'

export type CloudDeckSetupResult =
  | {
      ok: true
      repository: CloudDeckRepository
    }
  | {
      ok: false
      errors: readonly string[]
    }

export interface CloudDeckRepository {
  list(userId: string): Promise<readonly DeckSetDraft[]>
  save(input: CloudDeckSaveInput): Promise<DeckSetDraft>
  remove(input: { id: string; userId: string }): Promise<void>
}

export interface CloudDeckSaveInput {
  draft: DeckSetDraft
  rawText: string
  userId: string
}

export interface SavedRecitationSetDatabaseRow {
  id: string
  user_id: string
  kind: string
  title: string
  raw_text: string
  parsed_deck_json: unknown
  language: string
  transliteration_language: string
  translation_language: string
  preferred_output_look: string
  theme_id: string
  tags: readonly string[]
  created_at: string
  updated_at: string
}

export interface SavedRecitationSetUpsertRow {
  id: string
  user_id: string
  kind: string
  title: string
  raw_text: string
  parsed_deck_json: DeckSetDraft
  language: string
  transliteration_language: string
  translation_language: string
  preferred_output_look: string
  theme_id: string
  tags: readonly string[]
  created_at: string
  updated_at: string
}

interface SupabaseQueryResult {
  data: unknown
  error: Error | null
}

interface SupabaseSingleResult {
  data: unknown
  error: Error | null
}

interface SupabaseSavedRecitationQuery extends PromiseLike<SupabaseQueryResult> {
  eq(column: string, value: string): SupabaseSavedRecitationQuery
  limit(count: number): SupabaseSavedRecitationQuery
  order(column: string, options: { ascending: boolean }): SupabaseSavedRecitationQuery
}

interface SupabaseSavedRecitationMutation {
  select(columns: string): SupabaseSavedRecitationSingleQuery
}

interface SupabaseSavedRecitationDelete extends PromiseLike<SupabaseQueryResult> {
  eq(column: string, value: string): SupabaseSavedRecitationDelete
}

interface SupabaseSavedRecitationSingleQuery {
  single(): Promise<SupabaseSingleResult>
}

interface SupabaseSavedRecitationTable {
  delete(): SupabaseSavedRecitationDelete
  select(columns: string): SupabaseSavedRecitationQuery
  upsert(row: SavedRecitationSetUpsertRow): SupabaseSavedRecitationMutation
}

interface SupabaseSavedRecitationClient {
  from(table: 'saved_recitation_sets'): SupabaseSavedRecitationTable
}

const savedRecitationColumns = [
  'id',
  'user_id',
  'kind',
  'title',
  'raw_text',
  'parsed_deck_json',
  'language',
  'transliteration_language',
  'translation_language',
  'preferred_output_look',
  'theme_id',
  'tags',
  'created_at',
  'updated_at',
].join(', ')

export function createBrowserCloudDeckRepository(
  env: ImportMetaEnv,
): CloudDeckSetupResult {
  const config = readSupabaseClientConfig(env)

  if (!config.ok) {
    return {
      ok: false,
      errors: config.errors,
    }
  }

  return {
    ok: true,
    repository: createSupabaseDeckRepository(
      createSupabaseSavedRecitationClient(config.config),
    ),
  }
}

export function createSupabaseDeckRepository(
  client: SupabaseSavedRecitationClient,
): CloudDeckRepository {
  return {
    async list(userId) {
      const { data, error } = await client
        .from('saved_recitation_sets')
        .select(savedRecitationColumns)
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
        .limit(100)

      if (error) {
        throw error
      }

      return readRows(data).map(savedRecitationRowToDeckSetDraft)
    },

    async save(input) {
      const { data, error } = await client
        .from('saved_recitation_sets')
        .upsert(deckSetDraftToSavedRecitationRow(input))
        .select(savedRecitationColumns)
        .single()

      if (error) {
        throw error
      }

      return savedRecitationRowToDeckSetDraft(readRow(data))
    },

    async remove(input) {
      const { error } = await client
        .from('saved_recitation_sets')
        .delete()
        .eq('id', input.id)
        .eq('user_id', input.userId)

      if (error) {
        throw error
      }
    },
  }
}

export function mapCloudDeckConfigResult(
  result: SupabaseConfigResult,
): readonly string[] {
  return result.ok ? [] : result.errors
}

export function savedRecitationRowToDeckSetDraft(
  row: SavedRecitationSetDatabaseRow,
): DeckSetDraft {
  const draft = row.parsed_deck_json as DeckSetDraft
  const mappedDraft: DeckSetDraft = {
    ...draft,
    id: row.id,
    kind: row.kind as DeckContentKind,
    title: row.title,
    language: row.language,
    transliterationLanguage: row.transliteration_language,
    translationLanguage: row.translation_language,
    preferredOutputLook: row.preferred_output_look as DeckSetDraft['preferredOutputLook'],
    themeId: row.theme_id,
    tags: draft.tags,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }

  validateDeckSetDraft(mappedDraft)

  return mappedDraft
}

export function deckSetDraftToSavedRecitationRow(
  input: CloudDeckSaveInput,
): SavedRecitationSetUpsertRow {
  return {
    id: input.draft.id,
    user_id: input.userId,
    kind: input.draft.kind,
    title: input.draft.title,
    raw_text: input.rawText.trim() || input.draft.title,
    parsed_deck_json: input.draft,
    language: input.draft.language,
    transliteration_language: input.draft.transliterationLanguage,
    translation_language: input.draft.translationLanguage,
    preferred_output_look: input.draft.preferredOutputLook,
    theme_id: input.draft.themeId,
    tags: input.draft.tags.map((tag) => tag.label),
    created_at: input.draft.createdAt,
    updated_at: input.draft.updatedAt,
  }
}

function readRows(data: unknown): readonly SavedRecitationSetDatabaseRow[] {
  return Array.isArray(data) ? data.map(readRow) : []
}

function readRow(data: unknown): SavedRecitationSetDatabaseRow {
  return data as SavedRecitationSetDatabaseRow
}

function createSupabaseSavedRecitationClient(config: {
  url: string
  publishableKey: string
}): SupabaseSavedRecitationClient {
  return createClient(
    config.url,
    config.publishableKey,
    createWilayahSupabaseClientOptions(),
  ) as unknown as SupabaseSavedRecitationClient
}
