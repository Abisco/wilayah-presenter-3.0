import { describe, expect, it } from 'vitest'

import type { AuditEvent } from '@wilayah/domain'

import {
  auditEventRowToAuditEvent,
  auditEventToInsertRow,
  createWorkspaceAccessSnapshot,
  grantsFromWorkspaceSnapshot,
  programInputToInsertRow,
  programRowToProgram,
  programSectionEntryInputToUpsertRow,
  programSectionEntryRowToEntry,
  programSectionInputToUpsertRow,
  programSectionRowToSection,
  workspaceAccessRequestApprovalInputToRpcArgs,
  workspaceAccessRequestInputToInsertRow,
  workspaceAccessRequestRejectionInputToRpcArgs,
  workspaceAccessRequestRowToRequest,
  workspaceAccessRequestUpdateInputToRow,
  workspaceCreateInputToInsertRow,
  workspaceInvitationAcceptInputToRpcArgs,
  workspaceInvitationInputToInsertRow,
  workspaceInvitationRowToInvitation,
  workspaceMembershipInputToUpsertRow,
  workspaceMembershipRowToMembership,
  workspaceRowToSummary,
} from './supabase-workspace-repositories'

describe('supabase workspace repository mappers', () => {
  it('maps workspace access snapshots into grants', () => {
    const snapshot = createWorkspaceAccessSnapshot({
      userId: 'user_1',
      grantRows: [{ user_id: 'user_1', revoked_at: null }],
      memberships: [
        workspaceMembershipRowToMembership({
          workspace_id: 'workspace_1',
          user_id: 'user_1',
          role: 'workspace_editor',
          status: 'active',
          created_at: '2026-06-24T12:00:00.000Z',
          updated_at: '2026-06-24T12:00:00.000Z',
        }),
        workspaceMembershipRowToMembership({
          workspace_id: 'workspace_2',
          user_id: 'user_1',
          role: 'workspace_viewer',
          status: 'invited',
        }),
      ],
      workspaceRows: [
        {
          id: 'workspace_1',
          name: 'Downtown Center',
          slug: 'downtown-center',
          approval_status: 'approved',
          location_label: 'Toronto',
          created_at: '2026-06-24T12:00:00.000Z',
          updated_at: '2026-06-24T12:00:00.000Z',
        },
      ],
    })

    expect(snapshot).toMatchObject({
      platformAdmin: true,
      workspaces: [
        {
          id: 'workspace_1',
          approvalStatus: 'approved',
          locationLabel: 'Toronto',
        },
      ],
    })
    expect(grantsFromWorkspaceSnapshot(snapshot)).toEqual([
      { scope: 'platform', role: 'platform_super_admin' },
      {
        scope: 'workspace',
        workspaceId: 'workspace_1',
        role: 'workspace_editor',
      },
    ])
  })

  it('maps workspace rows and access request rows without leaking blank fields', () => {
    expect(
      workspaceRowToSummary({
        id: 'workspace_1',
        name: 'Downtown Center',
        slug: 'downtown-center',
        approval_status: 'requested',
        location_label: '',
        created_at: '2026-06-24T12:00:00.000Z',
        updated_at: '2026-06-24T12:05:00.000Z',
      }),
    ).toEqual({
      id: 'workspace_1',
      name: 'Downtown Center',
      slug: 'downtown-center',
      approvalStatus: 'requested',
      createdAt: '2026-06-24T12:00:00.000Z',
      updatedAt: '2026-06-24T12:05:00.000Z',
    })

    const request = workspaceAccessRequestRowToRequest({
      id: 'request_1',
      requester_user_id: 'user_1',
      requested_workspace_name: 'Downtown Center',
      status: 'new',
      contact: '',
      message: 'Please set this up.',
      created_at: '2026-06-24T12:00:00.000Z',
      updated_at: '2026-06-24T12:00:00.000Z',
    })

    expect(request).toMatchObject({
      id: 'request_1',
      requesterUserId: 'user_1',
      message: 'Please set this up.',
    })
    expect(request).not.toHaveProperty('contact')
    expect(workspaceAccessRequestInputToInsertRow(request)).toMatchObject({
      requester_user_id: 'user_1',
      requested_workspace_name: 'Downtown Center',
      message: 'Please set this up.',
    })
    expect(
      workspaceAccessRequestUpdateInputToRow({
        id: 'request_1',
        reviewedByUserId: 'admin_1',
        status: 'approved',
        workspaceId: 'workspace_1',
      }),
    ).toEqual({
      reviewed_by_user_id: 'admin_1',
      review_note: '',
      status: 'approved',
      workspace_id: 'workspace_1',
    })
    expect(
      workspaceAccessRequestApprovalInputToRpcArgs({
        id: 'request_1',
        locationLabel: 'Toronto',
        reviewNote: 'Known beta mosque.',
        workspaceSlug: 'downtown-center',
      }),
    ).toEqual({
      p_location_label: 'Toronto',
      p_request_id: 'request_1',
      p_review_note: 'Known beta mosque.',
      p_workspace_slug: 'downtown-center',
    })
    expect(
      workspaceAccessRequestRejectionInputToRpcArgs({
        id: 'request_1',
      }),
    ).toEqual({
      p_request_id: 'request_1',
      p_review_note: '',
    })
  })

  it('maps membership, invitation, and workspace mutation rows', () => {
    expect(
      workspaceCreateInputToInsertRow({
        name: 'Downtown Center',
        slug: 'downtown-center',
        approvalStatus: 'approved',
        approvedByUserId: 'admin_1',
      }),
    ).toMatchObject({
      approval_note: '',
      approval_status: 'approved',
      approved_by_user_id: 'admin_1',
      location_label: '',
      name: 'Downtown Center',
      slug: 'downtown-center',
    })
    expect(
      workspaceMembershipInputToUpsertRow({
        workspaceId: 'workspace_1',
        userId: 'user_1',
        role: 'workspace_admin',
        status: 'active',
      }),
    ).toEqual({
      role: 'workspace_admin',
      status: 'active',
      user_id: 'user_1',
      workspace_id: 'workspace_1',
    })
    expect(
      workspaceInvitationInputToInsertRow({
        workspaceId: 'workspace_1',
        email: 'Member@Example.COM',
        role: 'workspace_viewer',
        tokenHash: 'hashed-token-value',
        invitedByUserId: 'admin_1',
        expiresAt: '2026-07-01T12:00:00.000Z',
      }),
    ).toMatchObject({
      email: 'member@example.com',
      token_hash: 'hashed-token-value',
    })
    expect(
      workspaceInvitationRowToInvitation({
        id: 'invite_1',
        workspace_id: 'workspace_1',
        email: 'member@example.com',
        role: 'workspace_viewer',
        status: 'pending',
        invited_by_user_id: 'admin_1',
        expires_at: '2026-07-01T12:00:00.000Z',
        created_at: '2026-06-24T12:00:00.000Z',
        updated_at: '2026-06-24T12:00:00.000Z',
      }),
    ).toMatchObject({
      workspaceId: 'workspace_1',
      invitedByUserId: 'admin_1',
      status: 'pending',
    })
    expect(workspaceInvitationAcceptInputToRpcArgs({ token: 'wp_invite_token' })).toEqual(
      {
        p_token: 'wp_invite_token',
      },
    )
  })

  it('maps Programs, sections, entries, and content refs', () => {
    expect(
      programInputToInsertRow({
        workspaceId: 'workspace_1',
        title: 'Thursday Night Amaal',
        createdByUserId: 'user_1',
      }),
    ).toMatchObject({
      created_by_user_id: 'user_1',
      date_label: '',
      status: 'draft',
      title: 'Thursday Night Amaal',
      workspace_id: 'workspace_1',
    })
    expect(
      programRowToProgram({
        id: 'program_1',
        workspace_id: 'workspace_1',
        title: 'Thursday Night Amaal',
        status: 'ready',
        date_label: 'Thursday',
        created_by_user_id: 'user_1',
        created_at: '2026-06-24T12:00:00.000Z',
        updated_at: '2026-06-24T12:00:00.000Z',
      }),
    ).toMatchObject({
      id: 'program_1',
      dateLabel: 'Thursday',
      status: 'ready',
    })
    expect(
      programSectionInputToUpsertRow({
        id: 'section_1',
        programId: 'program_1',
        kind: 'dua_ziyarat',
        title: 'Dua and Ziyarat',
        sortKey: '020',
      }),
    ).toEqual({
      id: 'section_1',
      kind: 'dua_ziyarat',
      program_id: 'program_1',
      sort_key: '020',
      title: 'Dua and Ziyarat',
    })
    expect(
      programSectionRowToSection({
        id: 'section_1',
        program_id: 'program_1',
        kind: 'dua_ziyarat',
        title: 'Dua and Ziyarat',
        sort_key: '020',
      }),
    ).toMatchObject({ id: 'section_1', programId: 'program_1' })

    const content = {
      type: 'corpus_item',
      corpusItemId: 'dua:kumayl',
      contentKind: 'dua',
    } as const

    expect(
      programSectionEntryInputToUpsertRow({
        id: 'entry_1',
        sectionId: 'section_1',
        title: 'Dua Kumayl',
        content,
        sortKey: '010',
        outputLookOverride: 'full',
      }),
    ).toMatchObject({
      content_ref: content,
      output_look_override: 'full',
      section_id: 'section_1',
    })
    expect(
      programSectionEntryRowToEntry({
        id: 'entry_1',
        section_id: 'section_1',
        title: 'Dua Kumayl',
        content_ref: content,
        sort_key: '010',
        output_look_override: 'full',
        note: '',
      }),
    ).toMatchObject({
      content,
      id: 'entry_1',
      outputLookOverride: 'full',
    })
  })

  it('maps audit event records with before and after data', () => {
    const auditEvent: AuditEvent = {
      id: 'audit_1',
      actorUserId: 'admin_1',
      kind: 'admin_data_edited',
      target: { type: 'corpus_item', id: 'corpus_1' },
      reason: 'Correct source metadata.',
      before: { moderationState: 'review_pending' },
      after: { moderationState: 'approved_public' },
      createdAt: '2026-06-24T12:00:00.000Z',
    }

    expect(auditEventToInsertRow(auditEvent)).toEqual({
      actor_user_id: 'admin_1',
      after_data: { moderationState: 'approved_public' },
      before_data: { moderationState: 'review_pending' },
      kind: 'admin_data_edited',
      reason: 'Correct source metadata.',
      target_id: 'corpus_1',
      target_type: 'corpus_item',
    })
    expect(
      auditEventToInsertRow({
        ...auditEvent,
        id: '2753d5c7-9836-4a5e-9ebd-548fb13b8416',
      }),
    ).toMatchObject({ id: '2753d5c7-9836-4a5e-9ebd-548fb13b8416' })
    expect(
      auditEventRowToAuditEvent({
        id: 'audit_1',
        actor_user_id: 'admin_1',
        kind: 'admin_data_edited',
        target_type: 'corpus_item',
        target_id: 'corpus_1',
        reason: 'Correct source metadata.',
        before_data: { moderationState: 'review_pending' },
        after_data: { moderationState: 'approved_public' },
        created_at: '2026-06-24T12:00:00.000Z',
      }),
    ).toMatchObject(auditEvent)
  })
})
