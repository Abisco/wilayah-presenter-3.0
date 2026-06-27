import { describe, expect, it, vi } from 'vitest'

import {
  createHttpWorkspaceInvitationNotificationProvider,
  workspaceInvitationNotificationInputToRequest,
} from './workspace-invitation-notification-provider'

describe('workspace invitation notification provider', () => {
  it('maps invitation notification input into the function payload', () => {
    expect(
      workspaceInvitationNotificationInputToRequest({
        accessToken: 'access_token',
        invitation: createInvitation(),
        inviteUrl: 'https://wilayahpresenter.com/workspaces/invite?token=abc',
        workspaceName: 'Downtown Center',
      }),
    ).toEqual({
      email: 'member@example.com',
      expiresAt: '2026-07-10T12:00:00.000Z',
      invitationId: 'invite_1',
      inviteUrl: 'https://wilayahpresenter.com/workspaces/invite?token=abc',
      role: 'workspace_editor',
      workspaceId: 'workspace_1',
      workspaceName: 'Downtown Center',
    })
  })

  it('posts invitation notifications with the signed-in access token', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(null, { status: 202 }))
    const provider = createHttpWorkspaceInvitationNotificationProvider(
      '/api/workspace-invitations/notification',
      fetchImpl,
    )

    await provider.notify({
      accessToken: 'access_token',
      invitation: createInvitation(),
      inviteUrl: 'https://wilayahpresenter.com/workspaces/invite?token=abc',
      workspaceName: 'Downtown Center',
    })

    expect(fetchImpl).toHaveBeenCalledWith(
      '/api/workspace-invitations/notification',
      expect.objectContaining({
        headers: {
          authorization: 'Bearer access_token',
          'content-type': 'application/json',
        },
        method: 'POST',
      }),
    )
  })
})

function createInvitation() {
  return {
    id: 'invite_1',
    workspaceId: 'workspace_1',
    email: 'member@example.com',
    role: 'workspace_editor',
    status: 'pending',
    invitedByUserId: 'user_1',
    expiresAt: '2026-07-10T12:00:00.000Z',
    createdAt: '2026-06-26T12:00:00.000Z',
    updatedAt: '2026-06-26T12:00:00.000Z',
  } as const
}
