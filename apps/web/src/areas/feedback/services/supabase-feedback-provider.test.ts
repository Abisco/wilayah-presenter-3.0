import { describe, expect, it } from 'vitest'

import { createFeedbackReport } from './feedback-service'
import {
  createSupabaseFeedbackProvider,
  feedbackReportToInsertRow,
} from './supabase-feedback-provider'
import type { FeedbackAppContext, FeedbackReportInput } from './feedback-service'
import type { FeedbackReportInsertRow } from './supabase-feedback-provider'

const input: FeedbackReportInput = {
  kind: 'bug',
  message: 'Search result would not present.',
  contact: 'operator@example.com',
  reproductionSteps: 'Search Ashura, choose result, press Present.',
}

const context: FeedbackAppContext = {
  schemaVersion: 1,
  appVersion: '0.0.0-test',
  appSurface: 'operator',
  route: '/',
  path: '/?output=lower-third',
  userAgent: 'vitest',
  language: 'en',
  viewport: {
    width: 1280,
    height: 720,
  },
  presentationMode: 'source-browse',
  outputLook: 'lower-third',
  createdAtIso: '2026-06-24T18:00:00.000Z',
}

describe('supabase feedback provider', () => {
  it('maps feedback reports to write-only Supabase rows', () => {
    const report = createFeedbackReport(input, context, {
      id: 'feedback:test',
      now: new Date('2026-06-24T18:01:00.000Z'),
    })

    expect(feedbackReportToInsertRow(report, 'user-1')).toEqual({
      client_report_id: 'feedback:test',
      user_id: 'user-1',
      kind: 'bug',
      message: 'Search result would not present.',
      contact: 'operator@example.com',
      reproduction_steps: 'Search Ashura, choose result, press Present.',
      app_context: context,
      created_at: '2026-06-24T18:01:00.000Z',
    })
  })

  it('submits signed-in reports with the current user id', async () => {
    const rows: FeedbackReportInsertRow[] = []
    const client = createClientDouble({
      rows,
      userId: 'user-1',
    })
    const report = createFeedbackReport(input, context, {
      id: 'feedback:test',
      now: new Date('2026-06-24T18:01:00.000Z'),
    })

    const receipt = await createSupabaseFeedbackProvider(client).submit(report)

    expect(rows).toMatchObject([
      {
        client_report_id: 'feedback:test',
        user_id: 'user-1',
      },
    ])
    expect(receipt).toMatchObject({
      delivery: 'backend',
      reportId: 'feedback:test',
      note: 'Sent to the private feedback queue.',
    })
  })

  it('submits signed-out reports without a user id', async () => {
    const rows: FeedbackReportInsertRow[] = []
    const client = createClientDouble({
      rows,
      userId: null,
    })
    const report = createFeedbackReport(input, context, {
      id: 'feedback:guest',
      now: new Date('2026-06-24T18:01:00.000Z'),
    })

    await createSupabaseFeedbackProvider(client).submit(report)

    expect(rows[0]).toMatchObject({
      client_report_id: 'feedback:guest',
      user_id: null,
    })
  })
})

function createClientDouble({
  rows,
  userId,
}: {
  rows: FeedbackReportInsertRow[]
  userId: string | null
}) {
  return {
    auth: {
      getSession() {
        return Promise.resolve({
          data: {
            session: userId
              ? {
                  user: {
                    id: userId,
                  },
                }
              : null,
          },
          error: null,
        })
      },
    },
    from(table: 'feedback_reports') {
      expect(table).toBe('feedback_reports')

      return {
        insert(row: FeedbackReportInsertRow) {
          rows.push(row)

          return Promise.resolve({
            error: null,
          })
        },
      }
    },
  }
}
