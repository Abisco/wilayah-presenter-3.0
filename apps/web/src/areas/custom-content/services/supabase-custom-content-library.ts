import { createClient } from '@supabase/supabase-js'
import {
  createWilayahSupabaseClientOptions,
  readSupabaseClientConfig,
} from '@wilayah/data'
import type { SupabaseConfigResult } from '@wilayah/data'

import type {
  CustomContentDraft,
  CustomContentDraftInput,
  CustomContentKind,
} from './custom-content-library'

export type CloudCustomContentSetupResult =
  | {
      ok: true
      repository: CloudCustomContentRepository
    }
  | {
      ok: false
      errors: readonly string[]
    }

export interface CloudCustomContentRepository {
  list(userId: string): Promise<readonly CustomContentDraft[]>
  save(input: CloudCustomContentSaveInput): Promise<CustomContentDraft>
  remove(input: { id: string; userId: string }): Promise<void>
}

export interface CloudCustomContentSaveInput {
  draft: CustomContentDraft
  userId: string
}

export interface SavedAnnouncementDatabaseRow {
  id: string
  user_id: string
  kind: string
  title: string
  primary_text: string
  primary_language: string
  translation_text: string
  translation_language: string
  transliteration_text: string
  transliteration_language: string
  preferred_output_look: string
  created_at: string
  updated_at: string
}

export interface SavedAnnouncementUpsertRow {
  id: string
  user_id: string
  kind: string
  title: string
  primary_text: string
  primary_language: string
  translation_text: string
  translation_language: string
  transliteration_text: string
  transliteration_language: string
  preferred_output_look: string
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

interface SupabaseSavedAnnouncementQuery extends PromiseLike<SupabaseQueryResult> {
  eq(column: string, value: string): SupabaseSavedAnnouncementQuery
  limit(count: number): SupabaseSavedAnnouncementQuery
  order(column: string, options: { ascending: boolean }): SupabaseSavedAnnouncementQuery
}

interface SupabaseSavedAnnouncementMutation {
  select(columns: string): SupabaseSavedAnnouncementSingleQuery
}

interface SupabaseSavedAnnouncementDelete extends PromiseLike<SupabaseQueryResult> {
  eq(column: string, value: string): SupabaseSavedAnnouncementDelete
}

interface SupabaseSavedAnnouncementSingleQuery {
  single(): Promise<SupabaseSingleResult>
}

interface SupabaseSavedAnnouncementTable {
  delete(): SupabaseSavedAnnouncementDelete
  select(columns: string): SupabaseSavedAnnouncementQuery
  upsert(row: SavedAnnouncementUpsertRow): SupabaseSavedAnnouncementMutation
}

interface SupabaseSavedAnnouncementClient {
  from(table: 'saved_announcements'): SupabaseSavedAnnouncementTable
}

const savedAnnouncementColumns = [
  'id',
  'user_id',
  'kind',
  'title',
  'primary_text',
  'primary_language',
  'translation_text',
  'translation_language',
  'transliteration_text',
  'transliteration_language',
  'preferred_output_look',
  'created_at',
  'updated_at',
].join(', ')

export function createBrowserCloudCustomContentRepository(
  env: ImportMetaEnv,
): CloudCustomContentSetupResult {
  const config = readSupabaseClientConfig(env)

  if (!config.ok) {
    return {
      ok: false,
      errors: config.errors,
    }
  }

  return {
    ok: true,
    repository: createSupabaseCustomContentRepository(
      createSupabaseSavedAnnouncementClient(config.config),
    ),
  }
}

export function createSupabaseCustomContentRepository(
  client: SupabaseSavedAnnouncementClient,
): CloudCustomContentRepository {
  return {
    async list(userId) {
      const { data, error } = await client
        .from('saved_announcements')
        .select(savedAnnouncementColumns)
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
        .limit(100)

      if (error) {
        throw error
      }

      return readRows(data).map(savedAnnouncementRowToCustomContentDraft)
    },

    async save(input) {
      const { data, error } = await client
        .from('saved_announcements')
        .upsert(customContentDraftToSavedAnnouncementRow(input))
        .select(savedAnnouncementColumns)
        .single()

      if (error) {
        throw error
      }

      return savedAnnouncementRowToCustomContentDraft(readRow(data))
    },

    async remove(input) {
      const { error } = await client
        .from('saved_announcements')
        .delete()
        .eq('id', input.id)
        .eq('user_id', input.userId)

      if (error) {
        throw error
      }
    },
  }
}

export function mapCloudCustomContentConfigResult(
  result: SupabaseConfigResult,
): readonly string[] {
  return result.ok ? [] : result.errors
}

export function savedAnnouncementRowToCustomContentDraft(
  row: SavedAnnouncementDatabaseRow,
): CustomContentDraft {
  return {
    schemaVersion: 1,
    id: row.id,
    kind: row.kind as CustomContentKind,
    title: row.title,
    primaryText: row.primary_text,
    primaryLanguage: row.primary_language,
    translationText: row.translation_text,
    translationLanguage: row.translation_language,
    transliterationText: row.transliteration_text,
    transliterationLanguage: row.transliteration_language,
    preferredOutputLook:
      row.preferred_output_look as CustomContentDraftInput['preferredOutputLook'],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function customContentDraftToSavedAnnouncementRow(
  input: CloudCustomContentSaveInput,
): SavedAnnouncementUpsertRow {
  return {
    id: input.draft.id,
    user_id: input.userId,
    kind: input.draft.kind,
    title: input.draft.title,
    primary_text: input.draft.primaryText,
    primary_language: input.draft.primaryLanguage,
    translation_text: input.draft.translationText,
    translation_language: input.draft.translationLanguage,
    transliteration_text: input.draft.transliterationText,
    transliteration_language: input.draft.transliterationLanguage,
    preferred_output_look: input.draft.preferredOutputLook,
    created_at: input.draft.createdAt,
    updated_at: input.draft.updatedAt,
  }
}

function readRows(data: unknown): readonly SavedAnnouncementDatabaseRow[] {
  return Array.isArray(data) ? data.map(readRow) : []
}

function readRow(data: unknown): SavedAnnouncementDatabaseRow {
  return data as SavedAnnouncementDatabaseRow
}

function createSupabaseSavedAnnouncementClient(config: {
  url: string
  publishableKey: string
}): SupabaseSavedAnnouncementClient {
  return createClient(
    config.url,
    config.publishableKey,
    createWilayahSupabaseClientOptions(),
  ) as unknown as SupabaseSavedAnnouncementClient
}
