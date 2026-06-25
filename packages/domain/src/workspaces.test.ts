import { describe, expect, it } from 'vitest'

import {
  canApproveWorkspaceRequests,
  canManageWorkspaceMembers,
  canPrepareWorkspaceContent,
  canViewWorkspace,
  createWorkspaceAccessContext,
  getActiveWorkspaceRole,
  isApprovedWorkspace,
} from './index'
import type { UserGrant, WorkspaceMembership, WorkspaceSummary } from './index'

describe('workspace domain contracts', () => {
  it('creates access context from active memberships only', () => {
    const context = createWorkspaceAccessContext({
      userId: 'user_1',
      grants: [],
      memberships: [
        createMembership({ role: 'workspace_viewer', status: 'active' }),
        createMembership({ role: 'workspace_admin', status: 'suspended' }),
      ],
    })

    expect(getActiveWorkspaceRole(context, 'workspace_1')).toBe('workspace_viewer')
    expect(canViewWorkspace(context, 'workspace_1')).toBe(true)
    expect(canPrepareWorkspaceContent(context, 'workspace_1')).toBe(false)
    expect(canManageWorkspaceMembers(context, 'workspace_1')).toBe(false)
  })

  it('lets workspace editors prepare content but not manage members', () => {
    const context = createWorkspaceAccessContext({
      userId: 'user_1',
      grants: [],
      memberships: [createMembership({ role: 'workspace_editor' })],
    })

    expect(canPrepareWorkspaceContent(context, 'workspace_1')).toBe(true)
    expect(canManageWorkspaceMembers(context, 'workspace_1')).toBe(false)
  })

  it('treats platform admins as workspace admins for guarded admin surfaces', () => {
    const grants: readonly UserGrant[] = [
      { scope: 'platform', role: 'platform_super_admin' },
    ]
    const context = createWorkspaceAccessContext({
      userId: 'user_1',
      grants,
      memberships: [],
    })

    expect(getActiveWorkspaceRole(context, 'workspace_1')).toBe('workspace_admin')
    expect(canManageWorkspaceMembers(context, 'workspace_1')).toBe(true)
    expect(canApproveWorkspaceRequests(context)).toBe(true)
  })

  it('keeps approval state explicit', () => {
    expect(isApprovedWorkspace(createWorkspace({ approvalStatus: 'approved' }))).toBe(
      true,
    )
    expect(isApprovedWorkspace(createWorkspace({ approvalStatus: 'requested' }))).toBe(
      false,
    )
  })
})

function createMembership(
  overrides: Partial<WorkspaceMembership> = {},
): WorkspaceMembership {
  return {
    workspaceId: 'workspace_1',
    userId: 'user_1',
    role: 'workspace_viewer',
    status: 'active',
    ...overrides,
  }
}

function createWorkspace(overrides: Partial<WorkspaceSummary> = {}): WorkspaceSummary {
  return {
    id: 'workspace_1',
    name: 'Masjid Example',
    slug: 'masjid-example',
    approvalStatus: 'requested',
    createdAt: '2026-06-24T19:00:00.000Z',
    updatedAt: '2026-06-24T19:00:00.000Z',
    ...overrides,
  }
}
