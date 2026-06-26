import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { WorkspaceInvitationAcceptView } from './workspace-invitation-accept-page'
import type { WorkspaceInvitationAcceptViewProps } from './workspace-invitation-accept-page'

describe('WorkspaceInvitationAcceptView', () => {
  it('renders signed-out invite sign-in guidance', () => {
    const html = renderToStaticMarkup(
      <WorkspaceInvitationAcceptView
        {...createProps()}
        authInputEmail="member@example.com"
        state={{ status: 'signed-out', token: 'wp_invite_abc' }}
      />,
    )

    expect(html).toContain('Sign in to accept')
    expect(html).toContain('Sign in with the email address that received this invitation')
    expect(html).toContain('member@example.com')
    expect(html).toContain('Send magic link')
  })

  it('renders successful invitation acceptance', () => {
    const html = renderToStaticMarkup(
      <WorkspaceInvitationAcceptView
        {...createProps()}
        authEmail="member@example.com"
        state={{
          status: 'success',
          membership: {
            role: 'workspace_editor',
            status: 'active',
            userId: 'user_2',
            workspaceId: 'workspace_1',
          },
        }}
      />,
    )

    expect(html).toContain('Workspace joined')
    expect(html).toContain('Invitation accepted')
    expect(html).toContain('You joined this workspace as Editor')
  })
})

function createProps(): WorkspaceInvitationAcceptViewProps {
  return {
    authEmail: '',
    authInputEmail: '',
    authStatus: 'signed-out',
    onAuthEmailChange() {},
    onMagicLinkSubmit(event) {
      event.preventDefault()
    },
    state: {
      status: 'loading',
      message: 'Checking invitation...',
    },
  }
}
