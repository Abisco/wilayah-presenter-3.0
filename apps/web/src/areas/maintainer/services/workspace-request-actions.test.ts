import { describe, expect, it } from 'vitest'

import type { CloudWorkspaceAccessRequest } from '@wilayah/data/browser'

import {
  createWorkspaceRequestReviewFormState,
  createWorkspaceSlug,
  getWorkspaceRequestReviewSubmissionMessage,
  isWorkspaceRequestApprovalFormReady,
} from './workspace-request-actions'

describe('workspace request actions', () => {
  it('creates URL-safe workspace slugs from request names', () => {
    expect(createWorkspaceSlug('  Downtown Islamic Center  ')).toBe(
      'downtown-islamic-center',
    )
    expect(createWorkspaceSlug('Jaafariyyah / Thursday Team')).toBe(
      'jaafariyyah-thursday-team',
    )
    expect(createWorkspaceSlug('ع')).toBe('workspace-group')
  })

  it('creates approval form defaults from a workspace request', () => {
    expect(createWorkspaceRequestReviewFormState(createRequest())).toEqual({
      locationLabel: '',
      reviewNote: '',
      workspaceSlug: 'downtown-center',
    })
  })

  it('validates the workspace slug before approval', () => {
    expect(
      isWorkspaceRequestApprovalFormReady({
        locationLabel: '',
        reviewNote: '',
        workspaceSlug: 'downtown-center',
      }),
    ).toBe(true)
    expect(
      isWorkspaceRequestApprovalFormReady({
        locationLabel: '',
        reviewNote: '',
        workspaceSlug: 'Downtown Center',
      }),
    ).toBe(false)
    expect(
      isWorkspaceRequestApprovalFormReady({
        locationLabel: '',
        reviewNote: '',
        workspaceSlug: 'ab',
      }),
    ).toBe(false)
  })

  it('returns submission messages only for the matching request', () => {
    expect(
      getWorkspaceRequestReviewSubmissionMessage(
        {
          status: 'success',
          decision: 'approve',
          requestId: 'request_1',
          message: 'Workspace approved.',
        },
        'request_1',
      ),
    ).toBe('Workspace approved.')
    expect(
      getWorkspaceRequestReviewSubmissionMessage(
        {
          status: 'success',
          decision: 'approve',
          requestId: 'request_1',
          message: 'Workspace approved.',
        },
        'request_2',
      ),
    ).toBeNull()
  })
})

function createRequest(): CloudWorkspaceAccessRequest {
  return {
    id: 'request_1',
    requesterUserId: 'user_1',
    requestedWorkspaceName: 'Downtown Center',
    status: 'new',
    createdAt: '2026-06-26T12:00:00.000Z',
    updatedAt: '2026-06-26T12:00:00.000Z',
  }
}
