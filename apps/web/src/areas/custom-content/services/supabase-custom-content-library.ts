import type { SupabaseConfigResult } from '@wilayah/data/supabase'

import { getBrowserSupabaseClient } from '../../../lib/supabase-client'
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
  content_mode?: string | null
  title: string
  primary_text: string
  primary_language: string
  translation_text: string
  translation_language: string
  transliteration_text: string
  transliteration_language: string
  preferred_output_look: string
  timer_duration_seconds?: number | null
  timer_label?: string | null
  timer_supporting_text?: string | null
  created_at: string
  updated_at: string
}

export interface SavedAnnouncementUpsertRow {
  id: string
  user_id: string
  kind: string
  content_mode: string
  title: string
  primary_text: string
  primary_language: string
  translation_text: string
  translation_language: string
  transliteration_text: string
  transliteration_language: string
  preferred_output_look: string
  timer_duration_seconds: number | null
  timer_label: string | null
  timer_supporting_text: string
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
  'content_mode',
  'title',
  'primary_text',
  'primary_language',
  'translation_text',
  'translation_language',
  'transliteration_text',
  'transliteration_language',
  'preferred_output_look',
  'timer_duration_seconds',
  'timer_label',
  'timer_supporting_text',
  'created_at',
  'updated_at',
].join(', ')

export function createBrowserCloudCustomContentRepository(
  env: ImportMetaEnv,
): CloudCustomContentSetupResult {
  const setup = getBrowserSupabaseClient(env)

  if (!setup.ok) {
    return {
      ok: false,
      errors: setup.errors,
    }
  }

  return {
    ok: true,
    repository: createSupabaseCustomContentRepository(
      setup.client as unknown as SupabaseSavedAnnouncementClient,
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
  const mode = row.content_mode === 'manual_timer' ? 'manual_timer' : 'static_text'
  const isManualTimer = mode === 'manual_timer'

  return {
    schemaVersion: 2,
    id: row.id,
    kind: row.kind as CustomContentKind,
    mode,
    title: row.title,
    primaryText: isManualTimer ? '' : row.primary_text,
    primaryLanguage: row.primary_language,
    translationText: isManualTimer ? '' : row.translation_text,
    translationLanguage: row.translation_language,
    transliterationText: isManualTimer ? '' : row.transliteration_text,
    transliterationLanguage: row.transliteration_language,
    preferredOutputLook:
      row.preferred_output_look as CustomContentDraftInput['preferredOutputLook'],
    ...(mode === 'manual_timer'
      ? {
          timer: {
            label: row.timer_label ?? '',
            durationSeconds: row.timer_duration_seconds ?? 0,
            supportingText: row.timer_supporting_text ?? '',
          },
        }
      : {}),
    sync: {
      status: 'synced',
      syncedAt: row.updated_at,
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function customContentDraftToSavedAnnouncementRow(
  input: CloudCustomContentSaveInput,
): SavedAnnouncementUpsertRow {
  const timer = input.draft.mode === 'manual_timer' ? input.draft.timer : undefined

  return {
    id: input.draft.id,
    user_id: input.userId,
    kind: input.draft.kind,
    content_mode: input.draft.mode,
    title: input.draft.title,
    primary_text: input.draft.primaryText,
    primary_language: input.draft.primaryLanguage,
    translation_text: input.draft.translationText,
    translation_language: input.draft.translationLanguage,
    transliteration_text: input.draft.transliterationText,
    transliteration_language: input.draft.transliterationLanguage,
    preferred_output_look: input.draft.preferredOutputLook,
    timer_duration_seconds: timer?.durationSeconds ?? null,
    timer_label: timer?.label ?? null,
    timer_supporting_text: timer?.supportingText ?? '',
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
