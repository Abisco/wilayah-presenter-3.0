import type {
  FeedbackNotificationProvider,
  FeedbackReport,
  FeedbackSubmissionReceipt,
} from './feedback-service'

export type FeedbackNotificationSetupResult =
  | {
      ok: true
      provider: FeedbackNotificationProvider
    }
  | {
      ok: false
      errors: readonly string[]
    }

export interface FeedbackNotificationRequest {
  receipt: FeedbackSubmissionReceipt
  report: FeedbackReport
}

type FeedbackNotificationFetch = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>

export function createBrowserFeedbackNotificationProvider(
  env: ImportMetaEnv,
  fetchImpl: FeedbackNotificationFetch = globalThis.fetch,
): FeedbackNotificationSetupResult {
  const endpoint = env.VITE_FEEDBACK_NOTIFICATION_ENDPOINT?.trim()

  if (!endpoint) {
    return {
      ok: false,
      errors: ['Feedback email notification endpoint is not configured.'],
    }
  }

  return {
    ok: true,
    provider: createHttpFeedbackNotificationProvider(endpoint, fetchImpl),
  }
}

export function createHttpFeedbackNotificationProvider(
  endpoint: string,
  fetchImpl: FeedbackNotificationFetch,
): FeedbackNotificationProvider {
  return {
    async notify(report, receipt) {
      const response = await fetchImpl(endpoint, {
        body: JSON.stringify({ receipt, report } satisfies FeedbackNotificationRequest),
        headers: {
          'content-type': 'application/json',
        },
        method: 'POST',
      })

      if (!response.ok) {
        throw new Error(`Feedback email notification failed with ${response.status}.`)
      }
    },
  }
}
