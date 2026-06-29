import type { FormEvent } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type {
  CloudAuthRepository,
  CloudWorkspaceAccessSnapshot,
} from '@wilayah/data/browser'

import type { UseCloudAuthResult } from '../hooks'
import { AccountPopover } from './account-popover'

describe('AccountPopover', () => {
  it('leads with the signed-in email and omits guest-mode guidance', () => {
    const html = renderToStaticMarkup(
      <AccountPopover
        auth={createAuth({
          state: {
            status: 'signed-in',
            repository: createRepository(),
            session: {
              accessToken: 'token',
              user: { id: 'user_1', email: 'abz.siwjee@gmail.com' },
            },
            message: '',
          },
        })}
        hasAdminAccess={false}
        onClose={() => {}}
      />,
    )

    expect(html).toContain('abz.siwjee@gmail.com')
    expect(html).toContain('Personal saves are on')
    expect(html).toContain('Private presenter work stays with your account')
    expect(html).toContain('Mosque &amp; group settings')
    expect(html).not.toContain('Guest mode can still')
    expect(html).not.toContain('Signed in</h2>')
    expect(html).not.toContain('Admin page')
  })

  it('summarizes signed-in mosque and group access', () => {
    const html = renderToStaticMarkup(
      <AccountPopover
        auth={createSignedInAuth()}
        onClose={() => {}}
        workspaceAccessSnapshot={createWorkspaceAccessSnapshot({
          memberships: [
            {
              workspaceId: 'workspace_1',
              userId: 'user_1',
              role: 'workspace_admin',
              status: 'active',
            },
            {
              workspaceId: 'workspace_2',
              userId: 'user_1',
              role: 'workspace_viewer',
              status: 'active',
            },
            {
              workspaceId: 'workspace_3',
              userId: 'user_1',
              role: 'workspace_editor',
              status: 'active',
            },
          ],
          workspaces: [
            createWorkspace({ id: 'workspace_1', name: 'Downtown Center' }),
            createWorkspace({ id: 'workspace_2', name: 'Northside Group' }),
            createWorkspace({ id: 'workspace_3', name: 'Friday Program Team' }),
          ],
        })}
      />,
    )

    expect(html).toContain('Mosque &amp; group access')
    expect(html).toContain('Downtown Center')
    expect(html).toContain('Admin')
    expect(html).toContain('Northside Group')
    expect(html).toContain('Viewer')
    expect(html).toContain('+1 more in settings')
    expect(html).not.toContain('Friday Program Team')
  })

  it('shows admin page access in the signed-in summary', () => {
    const html = renderToStaticMarkup(
      <AccountPopover
        auth={createSignedInAuth()}
        onClose={() => {}}
        workspaceAccessSnapshot={createWorkspaceAccessSnapshot({
          platformAdmin: true,
        })}
      />,
    )

    expect(html).toContain('Admin page access')
    expect(html).toContain('Admin page')
    expect(html).toContain('review mosque and group requests')
    expect(html).not.toContain('Platform admin')
  })

  it('explains when the signed-in user has no mosque or group yet', () => {
    const html = renderToStaticMarkup(
      <AccountPopover
        auth={createSignedInAuth()}
        onClose={() => {}}
        workspaceAccessSnapshot={createWorkspaceAccessSnapshot()}
      />,
    )

    expect(html).toContain('No mosque or group yet.')
    expect(html).toContain('request a shared space')
  })

  it('shows the admin page only when access is granted', () => {
    const html = renderToStaticMarkup(
      <AccountPopover
        auth={createAuth({
          state: {
            status: 'signed-in',
            repository: createRepository(),
            session: {
              accessToken: 'token',
              user: { id: 'user_1', email: 'admin@example.com' },
            },
            message: '',
          },
        })}
        hasAdminAccess
        onClose={() => {}}
      />,
    )

    expect(html).toContain('Admin page')
    expect(html).toContain('Mosque &amp; group settings')
  })

  it('keeps guest-mode guidance on the signed-out view', () => {
    const html = renderToStaticMarkup(
      <AccountPopover
        auth={createAuth({
          state: {
            status: 'signed-out',
            repository: createRepository(),
            message: '',
          },
        })}
        onClose={() => {}}
      />,
    )

    expect(html).toContain('Sign in')
    expect(html).toContain('You can search, browse, and present without an account')
    expect(html).toContain('personal cloud saves')
    expect(html).toContain('mosque or group settings')
  })

  it('can explain that follow rooms require sign-in', () => {
    const html = renderToStaticMarkup(
      <AccountPopover
        auth={createAuth({
          state: {
            status: 'signed-out',
            repository: createRepository(),
            message: '',
          },
        })}
        onClose={() => {}}
        signInPrompt="follow-room"
      />,
    )

    expect(html).toContain('Sign in to start a follow room')
    expect(html).toContain('Follow rooms are shared live sessions')
    expect(html).toContain('present as a guest')
  })
})

function createAuth(overrides: Partial<UseCloudAuthResult> = {}): UseCloudAuthResult {
  return {
    email: '',
    sendMagicLink(event: FormEvent<HTMLFormElement>) {
      event.preventDefault()
    },
    setEmail() {},
    signOut() {},
    state: {
      status: 'signed-out',
      repository: createRepository(),
      message: '',
    },
    ...overrides,
  }
}

function createSignedInAuth(): UseCloudAuthResult {
  return createAuth({
    state: {
      status: 'signed-in',
      repository: createRepository(),
      session: {
        accessToken: 'token',
        user: { id: 'user_1', email: 'abz.siwjee@gmail.com' },
      },
      message: '',
    },
  })
}

function createRepository(): CloudAuthRepository {
  return {
    getSession: () => Promise.resolve(null),
    onSessionChange: () => ({ unsubscribe() {} }),
    sendMagicLink: async () => {},
    signOut: async () => {},
  }
}

function createWorkspaceAccessSnapshot(
  overrides: Partial<CloudWorkspaceAccessSnapshot> = {},
): CloudWorkspaceAccessSnapshot {
  return {
    userId: 'user_1',
    platformAdmin: false,
    memberships: [],
    workspaces: [],
    ...overrides,
  }
}

function createWorkspace(
  overrides: Partial<CloudWorkspaceAccessSnapshot['workspaces'][number]> = {},
): CloudWorkspaceAccessSnapshot['workspaces'][number] {
  return {
    id: 'workspace_1',
    name: 'Downtown Center',
    slug: 'downtown-center',
    approvalStatus: 'approved',
    createdAt: '2026-06-26T12:00:00.000Z',
    updatedAt: '2026-06-26T12:00:00.000Z',
    ...overrides,
  }
}
