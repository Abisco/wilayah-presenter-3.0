import { describe, expect, it } from 'vitest'

import type { FeedbackReport, FeedbackSubmissionReceipt } from './feedback-service'
import {
  createBrowserFeedbackNotificationProvider,
  createHttpFeedbackNotificationProvider,
} from './feedback-notification-provider'

const report: FeedbackReport = {
  schemaVersion: 1,
  id: 'feedback:test',
  kind: 'bug',
  message: 'The display froze on the next line.',
  contact: 'operator@example.com',
  reproductionSteps: 'Open a dua, present, press Next twice.',
  appContext: {
    schemaVersion: 1,
    appVersion: '0.0.0-test',
    appSurface: 'operator',
    route: '/',
    path: '/',
    userAgent: 'vitest',
    language: 'en',
    viewport: {
      width: 1280,
      height: 720,
    },
    presentationMode: 'source-browse',
    outputLook: 'full',
    createdAtIso: '2026-06-26T20:00:00.000Z',
  },
  createdAtIso: '2026-06-26T20:00:00.000Z',
}

const receipt: FeedbackSubmissionReceipt = {
  delivery: 'backend',
  reportId: 'feedback:test',
  storedAtIso: '2026-06-26T20:00:01.000Z',
  note: 'Sent to the private feedback queue.',
}

describe('feedback notification provider', () => {
  it('requires an endpoint before enabling browser notifications', () => {
    expect(
      createBrowserFeedbackNotificationProvider({} as ImportMetaEnv, () =>
        Promise.resolve(new Response(null, { status: 202 })),
      ),
    ).toEqual({
      ok: false,
      errors: ['Feedback email notification endpoint is not configured.'],
    })
  })

  it('posts feedback reports and receipts to the configured endpoint', async () => {
    const requests: Array<{ body: unknown; input: RequestInfo | URL }> = []
    const setup = createBrowserFeedbackNotificationProvider(
      {
        VITE_FEEDBACK_NOTIFICATION_ENDPOINT: '/api/feedback-notification',
      } as ImportMetaEnv,
      (input, init) => {
        const body = init?.body

        requests.push({
          body: typeof body === 'string' ? JSON.parse(body) : null,
          input,
        })

        return Promise.resolve(new Response(null, { status: 202 }))
      },
    )

    expect(setup.ok).toBe(true)

    if (setup.ok) {
      await setup.provider.notify(report, receipt)
    }

    expect(requests).toEqual([
      {
        body: { receipt, report },
        input: '/api/feedback-notification',
      },
    ])
  })

  it('rejects when the notification endpoint returns an error', async () => {
    const provider = createHttpFeedbackNotificationProvider(
      '/api/feedback-notification',
      () => Promise.resolve(new Response(null, { status: 503 })),
    )

    await expect(provider.notify(report, receipt)).rejects.toThrow(
      'Feedback email notification failed with 503.',
    )
  })
})
