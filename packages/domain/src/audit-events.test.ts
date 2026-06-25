import { describe, expect, it } from 'vitest'

import { createAuditEvent, validateAuditEvent } from './index'

describe('audit event contracts', () => {
  it('creates stable audit events without undefined optional fields', () => {
    expect(
      createAuditEvent({
        actorUserId: 'user_1',
        kind: 'workspace_approved',
        target: {
          id: 'workspace_1',
          type: 'workspace',
        },
        createdAt: '2026-06-24T19:00:00.000Z',
      }),
    ).toEqual({
      id: 'audit:workspace_approved:workspace:workspace_1',
      actorUserId: 'user_1',
      kind: 'workspace_approved',
      target: {
        id: 'workspace_1',
        type: 'workspace',
      },
      createdAt: '2026-06-24T19:00:00.000Z',
    })
  })

  it('requires reasons and after data for admin edits', () => {
    expect(
      validateAuditEvent(
        createAuditEvent({
          actorUserId: 'user_1',
          kind: 'admin_data_edited',
          target: {
            id: 'corpus_item_1',
            type: 'corpus_item',
          },
        }),
      ),
    ).toEqual([
      'Audit event admin_data_edited requires a reason.',
      'Admin data edit audit events require after data.',
    ])
  })

  it('accepts reasoned moderation changes', () => {
    expect(
      validateAuditEvent(
        createAuditEvent({
          actorUserId: 'user_1',
          kind: 'moderation_state_changed',
          target: {
            id: 'corpus_item_1',
            type: 'corpus_item',
          },
          reason: 'Corrected a source review mistake.',
          before: { moderationState: 'review_pending' },
          after: { moderationState: 'approved_public' },
        }),
      ),
    ).toEqual([])
  })
})
