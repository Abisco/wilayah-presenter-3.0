import { describe, expect, it, vi } from 'vitest'

import {
  buildWorkspaceInvitationEmail,
  handleWorkspaceInvitationNotification,
} from './workspace-invitation-notification'

const payload = {
  email: 'member@example.com',
  expiresAt: '2026-07-10T12:00:00.000Z',
  invitationId: 'invite_1',
  inviteUrl: 'https://wilayahpresenter.com/workspaces/invite?token=wp_invite_abc',
  role: 'workspace_editor',
  workspaceId: 'workspace_1',
  workspaceName: 'Downtown Center',
} as const

describe('workspace invitation notification Pages Function helpers', () => {
  it('reports missing Resend configuration before delivery', async () => {
    const fetchImpl = vi.fn()
    const response = await handleWorkspaceInvitationNotification(
      createRequest(),
      {
        VITE_SUPABASE_PUBLISHABLE_KEY: 'publishable',
        VITE_SUPABASE_URL: 'https://example.supabase.co',
      },
      fetchImpl,
    )

    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({
      error: 'Workspace invitation email is missing RESEND_API_KEY.',
    })
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('requires a signed-in workspace admin before sending', async () => {
    const fetchImpl = vi.fn()
    const response = await handleWorkspaceInvitationNotification(
      createRequest({ headers: {} }),
      createEnv(),
      fetchImpl,
    )

    expect(response.status).toBe(401)
    expect(await response.json()).toEqual({
      error: 'Sign in before sending workspace invitations.',
    })
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('sends a Resend email request for valid workspace invitations', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 'user_admin' }), {
          headers: { 'content-type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              role: 'workspace_admin',
              status: 'active',
              user_id: 'user_admin',
              workspace_id: 'workspace_1',
            },
          ]),
          { headers: { 'content-type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'email_1' })))

    const response = await handleWorkspaceInvitationNotification(
      createRequest(),
      createEnv({
        WORKSPACE_INVITATION_FROM: 'Wilayah Presenter <noreply@mail.example.com>',
      }),
      fetchImpl,
    )

    expect(response.status).toBe(202)
    expect(fetchImpl).toHaveBeenCalledTimes(3)
    const resendCall = fetchImpl.mock.calls[2] as
      | [RequestInfo | URL, RequestInit]
      | undefined

    expect(resendCall?.[0]).toBe('https://api.resend.com/emails')
    expect(typeof resendCall?.[1].body).toBe('string')
    expect(JSON.parse(resendCall?.[1].body as string)).toMatchObject({
      from: 'Wilayah Presenter <noreply@mail.example.com>',
      subject: "You're invited to Downtown Center on Wilayah Presenter",
      to: ['member@example.com'],
    })
  })

  it('escapes invitation fields in email HTML', () => {
    const email = buildWorkspaceInvitationEmail({
      from: 'Wilayah Presenter <noreply@mail.example.com>',
      payload: {
        ...payload,
        workspaceName: '<script>alert("bad")</script>',
      },
    })

    expect(String(email.html)).toContain(
      '&lt;script&gt;alert(&quot;bad&quot;)&lt;/script&gt;',
    )
    expect(String(email.html)).not.toContain('<script>')
  })
})

function createEnv(
  overrides: Partial<{
    RESEND_API_KEY: string
    VITE_SUPABASE_PUBLISHABLE_KEY: string
    VITE_SUPABASE_URL: string
    WORKSPACE_INVITATION_FROM: string
  }> = {},
) {
  return {
    RESEND_API_KEY: 're_test',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'publishable',
    VITE_SUPABASE_URL: 'https://example.supabase.co',
    ...overrides,
  }
}

function createRequest({
  headers = { authorization: 'Bearer access_token' },
  report = payload,
}: {
  headers?: Record<string, string>
  report?: unknown
} = {}): Request {
  return new Request(
    'https://wilayahpresenter.com/api/workspace-invitations/notification',
    {
      body: JSON.stringify(report),
      headers,
      method: 'POST',
    },
  )
}
