import type { CloudWorkspaceInvitation } from '@wilayah/data/browser'

export type WorkspaceInvitationNotificationSetupResult =
  | {
      ok: true
      provider: WorkspaceInvitationNotificationProvider
    }
  | {
      ok: false
      errors: readonly string[]
    }

export interface WorkspaceInvitationNotificationProvider {
  notify(input: WorkspaceInvitationNotificationInput): Promise<void>
}

export interface WorkspaceInvitationNotificationInput {
  accessToken: string
  invitation: CloudWorkspaceInvitation
  inviteUrl: string
  workspaceName: string
}

export interface WorkspaceInvitationNotificationRequest {
  email: string
  expiresAt: string
  invitationId: string
  inviteUrl: string
  role: CloudWorkspaceInvitation['role']
  workspaceId: string
  workspaceName: string
}

type WorkspaceInvitationNotificationFetch = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>

const defaultWorkspaceInvitationNotificationEndpoint =
  '/api/workspace-invitations/notification'

export function createBrowserWorkspaceInvitationNotificationProvider(
  env: ImportMetaEnv,
  fetchImpl: WorkspaceInvitationNotificationFetch = globalThis.fetch,
): WorkspaceInvitationNotificationSetupResult {
  const endpoint =
    env.VITE_WORKSPACE_INVITATION_NOTIFICATION_ENDPOINT?.trim() ||
    defaultWorkspaceInvitationNotificationEndpoint

  return {
    ok: true,
    provider: createHttpWorkspaceInvitationNotificationProvider(endpoint, fetchImpl),
  }
}

export function createHttpWorkspaceInvitationNotificationProvider(
  endpoint: string,
  fetchImpl: WorkspaceInvitationNotificationFetch,
): WorkspaceInvitationNotificationProvider {
  return {
    async notify(input) {
      const response = await fetchImpl(endpoint, {
        body: JSON.stringify(workspaceInvitationNotificationInputToRequest(input)),
        headers: {
          authorization: `Bearer ${input.accessToken}`,
          'content-type': 'application/json',
        },
        method: 'POST',
      })

      if (!response.ok) {
        throw new Error(`Workspace invitation email failed with ${response.status}.`)
      }
    },
  }
}

export function workspaceInvitationNotificationInputToRequest(
  input: WorkspaceInvitationNotificationInput,
): WorkspaceInvitationNotificationRequest {
  return {
    email: input.invitation.email,
    expiresAt: input.invitation.expiresAt,
    invitationId: input.invitation.id,
    inviteUrl: input.inviteUrl,
    role: input.invitation.role,
    workspaceId: input.invitation.workspaceId,
    workspaceName: input.workspaceName,
  }
}
