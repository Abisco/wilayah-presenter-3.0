import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { selectWorkspaceId } from '../services/workspace-selection'
import { WorkspaceShellView } from './workspace-shell-page'
import type { WorkspaceShellViewProps } from './workspace-shell-page'

describe('WorkspaceShellView', () => {
  it('renders approved workspace selection and request form', () => {
    const html = renderToStaticMarkup(
      <WorkspaceShellView
        {...createProps()}
        selectedWorkspaceId="workspace_1"
        state={{
          status: 'ready',
          snapshot: {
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
            workspaces: [
              {
                id: 'workspace_1',
                name: 'Downtown Center',
                slug: 'downtown-center',
                approvalStatus: 'approved',
                createdAt: '2026-06-24T12:00:00.000Z',
                updatedAt: '2026-06-24T12:00:00.000Z',
                locationLabel: 'Toronto',
              },
            ],
          },
        }}
        teamState={{
          status: 'ready',
          workspaceId: 'workspace_1',
          memberships: [
            {
              workspaceId: 'workspace_1',
              userId: 'user_1',
              role: 'workspace_admin',
              status: 'active',
            },
            {
              workspaceId: 'workspace_1',
              userId: 'user_2',
              role: 'workspace_editor',
              status: 'active',
            },
          ],
          invitations: [
            {
              id: 'invite_1',
              workspaceId: 'workspace_1',
              email: 'member@example.com',
              role: 'workspace_viewer',
              status: 'pending',
              invitedByUserId: 'user_1',
              expiresAt: '2026-07-10T12:00:00.000Z',
              createdAt: '2026-06-26T12:00:00.000Z',
              updatedAt: '2026-06-26T12:00:00.000Z',
            },
          ],
        }}
      />,
    )

    expect(html).toContain('Mosque &amp; Group Settings')
    expect(html).toContain('Downtown Center')
    expect(html).toContain('Selected')
    expect(html).toContain('Mosques &amp; groups')
    expect(html).toContain('Request a mosque or group')
    expect(html).toContain('Team &amp; invites')
    expect(html).toContain('member@example.com')
    expect(html).toContain('Create invite')
    expect(html).not.toContain('Platform admin')
    expect(html).not.toContain('Live output')
  })

  it('shows a clear admin entry point for accounts with admin access', () => {
    const html = renderToStaticMarkup(
      <WorkspaceShellView
        {...createProps()}
        state={{
          status: 'ready',
          snapshot: {
            userId: 'user_1',
            platformAdmin: true,
            memberships: [],
            workspaces: [],
          },
        }}
      />,
    )

    expect(html).toContain('Admin page')
    expect(html).toContain('Open admin page')
    expect(html).not.toContain('Platform admin')
  })

  it('renders signed-out gating without workspace controls', () => {
    const html = renderToStaticMarkup(
      <WorkspaceShellView {...createProps()} state={{ status: 'signed-out' }} />,
    )

    expect(html).toContain('Sign in required')
    expect(html).not.toContain('Send request')
  })
})

describe('selectWorkspaceId', () => {
  const workspaces = [
    {
      id: 'workspace_requested',
      name: 'Requested Center',
      slug: 'requested-center',
      approvalStatus: 'requested',
      createdAt: '2026-06-24T12:00:00.000Z',
      updatedAt: '2026-06-24T12:00:00.000Z',
    },
    {
      id: 'workspace_approved',
      name: 'Approved Center',
      slug: 'approved-center',
      approvalStatus: 'approved',
      createdAt: '2026-06-24T12:00:00.000Z',
      updatedAt: '2026-06-24T12:00:00.000Z',
    },
  ] as const

  it('keeps a stored approved workspace', () => {
    expect(selectWorkspaceId(workspaces, 'workspace_approved')).toBe('workspace_approved')
  })

  it('falls back to the first approved workspace', () => {
    expect(selectWorkspaceId(workspaces, 'workspace_requested')).toBe(
      'workspace_approved',
    )
  })
})

function createProps(): WorkspaceShellViewProps {
  return {
    authEmail: 'user@example.com',
    authStatus: 'signed-in',
    form: {
      contact: '',
      message: '',
      requestedWorkspaceName: '',
    },
    invitationForm: {
      email: '',
      role: 'workspace_editor',
    },
    invitationSubmissionState: {
      status: 'idle',
    },
    onFormChange() {},
    onInvitationFormChange() {},
    onInvitationSubmit(event) {
      event.preventDefault()
    },
    onRefresh() {},
    onRequestSubmit(event) {
      event.preventDefault()
    },
    onSelectWorkspace() {},
    selectedWorkspaceId: '',
    state: {
      status: 'loading',
      message: 'Loading workspaces...',
    },
    teamState: {
      status: 'idle',
    },
  }
}
