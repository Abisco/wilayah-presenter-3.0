import { describe, expect, it } from 'vitest'

import {
  feedbackEventInputToInsertRow,
  feedbackEventRowToEvent,
  feedbackReportRowToReport,
} from './supabase-admin-feedback-console'

describe('supabase admin feedback console mappers', () => {
  it('maps feedback reports into admin queue items', () => {
    expect(
      feedbackReportRowToReport({
        id: 'report_1',
        client_report_id: 'feedback:client:1',
        user_id: 'user_1',
        kind: 'bug',
        message: 'Output window went blank.',
        contact: 'user@example.com',
        reproduction_steps: 'Open output and switch look.',
        app_context: {
          schemaVersion: 1,
          appVersion: '0.0.0-test',
          appSurface: 'operator',
          route: '/',
          path: '/',
          userAgent: 'vitest',
          language: 'en',
          viewport: { width: 1280, height: 720 },
          presentationMode: 'source-browse',
          outputLook: 'full',
          createdAtIso: '2026-06-24T12:00:00.000Z',
        },
        status: 'new',
        created_at: '2026-06-24T12:00:00.000Z',
        updated_at: '2026-06-24T12:00:00.000Z',
      }),
    ).toMatchObject({
      clientReportId: 'feedback:client:1',
      kind: 'bug',
      message: 'Output window went blank.',
      status: 'new',
      userId: 'user_1',
    })
  })

  it('maps append-only feedback triage events', () => {
    expect(
      feedbackEventInputToInsertRow({
        actorUserId: 'admin_1',
        feedbackReportId: 'report_1',
        kind: 'triaged',
      }),
    ).toEqual({
      actor_user_id: 'admin_1',
      feedback_report_id: 'report_1',
      kind: 'triaged',
      note: '',
    })
    expect(
      feedbackEventRowToEvent({
        id: 'event_1',
        actor_user_id: 'admin_1',
        feedback_report_id: 'report_1',
        kind: 'triaged',
        note: 'Reproduced locally.',
        created_at: '2026-06-24T12:00:00.000Z',
      }),
    ).toMatchObject({
      actorUserId: 'admin_1',
      feedbackReportId: 'report_1',
      kind: 'triaged',
      note: 'Reproduced locally.',
    })
  })
})
