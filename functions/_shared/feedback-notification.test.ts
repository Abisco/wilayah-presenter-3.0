import { describe, expect, it } from 'vitest'

import {
  buildFeedbackEmail,
  handleFeedbackNotification,
  type FeedbackNotificationPayload,
} from './feedback-notification'

const payload: FeedbackNotificationPayload = {
  receipt: {
    delivery: 'backend',
    note: 'Sent to the private feedback queue.',
    reportId: 'feedback:test',
    storedAtIso: '2026-06-26T21:00:01.000Z',
  },
  report: {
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
      createdAtIso: '2026-06-26T21:00:00.000Z',
    },
    createdAtIso: '2026-06-26T21:00:00.000Z',
  },
}

describe('feedback notification Pages Function helpers', () => {
  it('reports missing Resend configuration without calling fetch', async () => {
    const calls: unknown[] = []
    const response = await handleFeedbackNotification(
      createRequest(payload),
      {},
      (...args) => {
        calls.push(args)

        return Promise.resolve(new Response(null, { status: 202 }))
      },
    )

    expect(response.status).toBe(503)
    await expect(response.json()).resolves.toEqual({
      error: 'Feedback email is missing RESEND_API_KEY.',
    })
    expect(calls).toEqual([])
  })

  it('rejects invalid request payloads', async () => {
    const response = await handleFeedbackNotification(
      createRequest({ report: { id: 'feedback:bad' } }),
      {
        FEEDBACK_NOTIFICATION_TO: 'maintainer@example.com',
        RESEND_API_KEY: 're_test',
      },
      () => Promise.resolve(new Response(null, { status: 202 })),
    )

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: 'Feedback notification payload is invalid.',
    })
  })

  it('sends a Resend email request for valid feedback', async () => {
    const calls: Array<{
      body: unknown
      headers: HeadersInit | undefined
      input: RequestInfo | URL
      method: string | undefined
    }> = []
    const response = await handleFeedbackNotification(
      createRequest(payload),
      {
        FEEDBACK_NOTIFICATION_FROM: 'Wilayah Presenter <noreply@mail.example.com>',
        FEEDBACK_NOTIFICATION_TO: 'maintainer@example.com, backup@example.com',
        RESEND_API_KEY: 're_test',
      },
      (input, init) => {
        calls.push({
          body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
          headers: init?.headers,
          input,
          method: init?.method,
        })

        return Promise.resolve(new Response(null, { status: 202 }))
      },
    )

    expect(response.status).toBe(202)
    expect(calls).toMatchObject([
      {
        body: {
          from: 'Wilayah Presenter <noreply@mail.example.com>',
          reply_to: 'operator@example.com',
          subject: '[Wilayah Presenter] Bug report',
          to: ['maintainer@example.com', 'backup@example.com'],
        },
        headers: {
          authorization: 'Bearer re_test',
          'content-type': 'application/json',
        },
        input: 'https://api.resend.com/emails',
        method: 'POST',
      },
    ])
  })

  it('escapes feedback fields in email HTML', () => {
    const email = buildFeedbackEmail({
      from: 'Wilayah Presenter <noreply@mail.example.com>',
      payload: {
        ...payload,
        report: {
          ...payload.report,
          message: '<script>alert("bad")</script>',
        },
      },
      to: ['maintainer@example.com'],
    })

    expect(email.html).toContain('&lt;script&gt;alert(&quot;bad&quot;)&lt;/script&gt;')
    expect(email.html).not.toContain('<script>')
  })
})

function createRequest(value: unknown): Request {
  return new Request('https://wilayahpresenter.com/api/feedback-notification', {
    body: JSON.stringify(value),
    headers: {
      'content-type': 'application/json',
    },
    method: 'POST',
  })
}
