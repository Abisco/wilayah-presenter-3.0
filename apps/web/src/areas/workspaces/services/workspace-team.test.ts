import { describe, expect, it } from 'vitest'

import {
  canSnapshotManageWorkspaceMembers,
  createWorkspaceInvitationAcceptUrl,
  createWorkspaceInvitationExpiresAt,
  formatWorkspaceRole,
  isWorkspaceInvitationFormReady,
  normalizeWorkspaceInvitationEmail,
} from './workspace-team'

describe('workspace team helpers', () => {
  it('detects when the signed-in user can manage selected workspace members', () => {
    expect(
      canSnapshotManageWorkspaceMembers(
        {
          userId: 'user_1',
          platformAdmin: false,
          memberships: [
            {
              workspaceId: 'workspace_1',
              userId: 'user_1',
              role: 'workspace_admin',
              status: 'active',
            },
          ],
          workspaces: [],
        },
        'workspace_1',
      ),
    ).toBe(true)

    expect(
      canSnapshotManageWorkspaceMembers(
        {
          userId: 'user_1',
          platformAdmin: false,
          memberships: [
            {
              workspaceId: 'workspace_1',
              userId: 'user_1',
              role: 'workspace_editor',
              status: 'active',
            },
          ],
          workspaces: [],
        },
        'workspace_1',
      ),
    ).toBe(false)
  })

  it('normalizes and validates invitation email forms', () => {
    expect(normalizeWorkspaceInvitationEmail('  Member@Example.COM  ')).toBe(
      'member@example.com',
    )
    expect(
      isWorkspaceInvitationFormReady({
        email: 'member@example.com',
        role: 'workspace_editor',
      }),
    ).toBe(true)
    expect(
      isWorkspaceInvitationFormReady({
        email: 'not-an-email',
        role: 'workspace_editor',
      }),
    ).toBe(false)
  })

  it('formats roles and invite expiry dates for predictable UI copy', () => {
    expect(formatWorkspaceRole('workspace_admin')).toBe('Admin')
    expect(formatWorkspaceRole('workspace_editor')).toBe('Editor')
    expect(formatWorkspaceRole('workspace_viewer')).toBe('Viewer')
    expect(createWorkspaceInvitationExpiresAt(new Date('2026-06-26T12:00:00Z'))).toBe(
      '2026-07-10T12:00:00.000Z',
    )
    expect(
      createWorkspaceInvitationAcceptUrl({
        origin: 'https://wilayahpresenter.com',
        token: 'wp_invite_abc',
      }),
    ).toBe('https://wilayahpresenter.com/workspaces/invite?token=wp_invite_abc')
  })
})
