import { getBrowserSupabaseClient } from '../../../lib/supabase-client'
import type {
  FeedbackAppContext,
  FeedbackProvider,
  FeedbackReport,
  FeedbackReportKind,
} from './feedback-service'

export type CloudFeedbackSetupResult =
  | {
      ok: true
      provider: FeedbackProvider
    }
  | {
      ok: false
      errors: readonly string[]
    }

export interface FeedbackReportInsertRow {
  client_report_id: string
  user_id: string | null
  kind: FeedbackReportKind
  message: string
  contact: string
  reproduction_steps: string
  app_context: FeedbackAppContext
  created_at: string
}

interface SupabaseFeedbackSessionResult {
  data: {
    session: {
      user: {
        id: string
      }
    } | null
  }
  error: Error | null
}

interface SupabaseFeedbackInsertResult {
  error: Error | null
}

type SupabaseFeedbackInsert = PromiseLike<SupabaseFeedbackInsertResult>

interface SupabaseFeedbackTable {
  insert(row: FeedbackReportInsertRow): SupabaseFeedbackInsert
}

interface SupabaseFeedbackClient {
  auth: {
    getSession(): Promise<SupabaseFeedbackSessionResult>
  }
  from(table: 'feedback_reports'): SupabaseFeedbackTable
}

export function createBrowserCloudFeedbackProvider(
  env: ImportMetaEnv,
): CloudFeedbackSetupResult {
  const setup = getBrowserSupabaseClient(env)

  if (!setup.ok) {
    return {
      ok: false,
      errors: setup.errors,
    }
  }

  return {
    ok: true,
    provider: createSupabaseFeedbackProvider(setup.client),
  }
}

export function createSupabaseFeedbackProvider(
  client: SupabaseFeedbackClient,
): FeedbackProvider {
  return {
    async submit(report) {
      const userId = await readCurrentFeedbackUserId(client)
      const { error } = await client
        .from('feedback_reports')
        .insert(feedbackReportToInsertRow(report, userId))

      if (error) {
        throw error
      }

      return {
        delivery: 'backend',
        reportId: report.id,
        storedAtIso: new Date().toISOString(),
        note: 'Sent to the private feedback queue.',
      }
    },
  }
}

export function feedbackReportToInsertRow(
  report: FeedbackReport,
  userId: string | null,
): FeedbackReportInsertRow {
  return {
    client_report_id: report.id,
    user_id: userId,
    kind: report.kind,
    message: report.message,
    contact: report.contact,
    reproduction_steps: report.reproductionSteps,
    app_context: report.appContext,
    created_at: report.createdAtIso,
  }
}

async function readCurrentFeedbackUserId(
  client: SupabaseFeedbackClient,
): Promise<string | null> {
  const { data, error } = await client.auth.getSession()

  if (error) {
    throw error
  }

  return data.session?.user.id ?? null
}
