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
      />,
    )

    expect(html).toContain('Workspaces')
    expect(html).toContain('Downtown Center')
    expect(html).toContain('Selected')
    expect(html).toContain('Request workspace access')
    expect(html).not.toContain('Live output')
  })

  it('renders signed-out gating without workspace controls', () => {
    const html = renderToStaticMarkup(
      <WorkspaceShellView {...createProps()} state={{ status: 'signed-out' }} />,
    )

    expect(html).toContain('Sign in required')
    expect(html).not.toContain('Submit request')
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
    onFormChange() {},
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
  }
}
