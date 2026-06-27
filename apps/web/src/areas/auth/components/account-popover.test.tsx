import type { FormEvent } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { CloudAuthRepository } from '@wilayah/data/browser'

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
    expect(html).toContain('Mosque &amp; group settings')
    expect(html).not.toContain('Guest mode can still')
    expect(html).not.toContain('Signed in</h2>')
    expect(html).not.toContain('Admin page')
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

function createRepository(): CloudAuthRepository {
  return {
    getSession: () => Promise.resolve(null),
    onSessionChange: () => ({ unsubscribe() {} }),
    sendMagicLink: async () => {},
    signOut: async () => {},
  }
}
