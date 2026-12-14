import { getBrowserSupabaseClient } from '../../../lib/supabase-client'
import type {
  AdminFeedbackEvent,
  AdminFeedbackEventInput,
  AdminFeedbackReport,
  AdminFeedbackRepository,
  AdminFeedbackReportStatus,
} from './admin-feedback-console'
import type { FeedbackAppContext, FeedbackReportKind } from '../../feedback/services'

export type AdminFeedbackSetupResult =
  | {
      ok: true
      repository: AdminFeedbackRepository
    }
  | {
      ok: false
      errors: readonly string[]
    }

interface AdminFeedbackReportRow {
  id: string
  client_report_id: string
  user_id?: string | null
  kind: string
  message: string
  contact: string
  reproduction_steps: string
  app_context: unknown
  status: string
  created_at: string
  updated_at: string
}

interface AdminFeedbackEventRow {
  id: string
  feedback_report_id: string
  actor_user_id: string
  kind: string
  note?: string | null
  created_at: string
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
  insert(row: Record<string, unknown>): SupabaseMutation
  select(columns: string): SupabaseQuery
}

interface SupabaseAdminFeedbackClient {
  from(table: 'feedback_events' | 'feedback_reports'): SupabaseTable
}

const feedbackReportColumns = [
  'id',
  'client_report_id',
  'user_id',
  'kind',
  'message',
  'contact',
  'reproduction_steps',
  'app_context',
  'status',
  'created_at',
  'updated_at',
].join(', ')

const feedbackEventColumns = [
  'id',
  'feedback_report_id',
  'actor_user_id',
  'kind',
  'note',
  'created_at',
].join(', ')

export function createBrowserAdminFeedbackRepository(
  env: ImportMetaEnv,
): AdminFeedbackSetupResult {
  const setup = getBrowserSupabaseClient(env)

  if (!setup.ok) {
    return {
      ok: false,
      errors: setup.errors,
    }
  }

  return {
    ok: true,
    repository: createSupabaseAdminFeedbackRepository(
      setup.client as unknown as SupabaseAdminFeedbackClient,
    ),
  }
}

export function createSupabaseAdminFeedbackRepository(
  client: SupabaseAdminFeedbackClient,
): AdminFeedbackRepository {
  return {
    async listReports(input = {}) {
      let request = client
        .from('feedback_reports')
        .select(feedbackReportColumns)
        .order('created_at', { ascending: false })
        .limit(input.limit ?? 50)

      if (input.status && input.status !== 'all') {
        request = request.eq('status', input.status)
      }

      const { data, error } = await request

      if (error) {
        throw error
      }

      return Array.isArray(data)
        ? data.map((row) => feedbackReportRowToReport(row as AdminFeedbackReportRow))
        : []
    },

    async recordEvent(input) {
      const { data, error } = await client
        .from('feedback_events')
        .insert(feedbackEventInputToInsertRow(input))
        .select(feedbackEventColumns)
        .single()

      if (error) {
        throw error
      }

      return feedbackEventRowToEvent(data as AdminFeedbackEventRow)
    },
  }
}

export function feedbackReportRowToReport(
  row: AdminFeedbackReportRow,
): AdminFeedbackReport {
  return {
    id: row.id,
    appContext: row.app_context as FeedbackAppContext,
    clientReportId: row.client_report_id,
    contact: row.contact,
    createdAt: row.created_at,
    kind: row.kind as FeedbackReportKind,
    message: row.message,
    reproductionSteps: row.reproduction_steps,
    status: row.status as AdminFeedbackReportStatus,
    updatedAt: row.updated_at,
    ...(row.user_id ? { userId: row.user_id } : {}),
  }
}

export function feedbackEventRowToEvent(row: AdminFeedbackEventRow): AdminFeedbackEvent {
  return {
    id: row.id,
    actorUserId: row.actor_user_id,
    feedbackReportId: row.feedback_report_id,
    kind: row.kind as AdminFeedbackEvent['kind'],
    createdAt: row.created_at,
    ...(row.note ? { note: row.note } : {}),
  }
}

export function feedbackEventInputToInsertRow(
  input: AdminFeedbackEventInput,
): Record<string, unknown> {
  return withoutUndefined({
    id: input.id,
    actor_user_id: input.actorUserId,
    feedback_report_id: input.feedbackReportId,
    kind: input.kind,
    note: input.note ?? '',
  })
}

function withoutUndefined(input: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(input).filter(([, value]) => value !== undefined),
  )
}
