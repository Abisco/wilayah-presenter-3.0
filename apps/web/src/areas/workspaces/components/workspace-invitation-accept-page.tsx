import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'

import type { WorkspaceMembership } from '@wilayah/domain'
import { Button, Panel } from '@wilayah/ui/components'
import { ArrowLeft, Building2, CheckCircle2, Mail, UserCircle } from 'lucide-react'

import { useCloudAuth } from '../../auth'
import { createBrowserCloudWorkspaceRepositories, formatWorkspaceRole } from '../services'

export type WorkspaceInvitationAcceptState =
  | { status: 'loading'; message: string }
  | { status: 'signed-out'; token: string }
  | { status: 'unconfigured'; errors: readonly string[] }
  | { status: 'success'; membership: WorkspaceMembership }
  | { status: 'error'; message: string }

export interface WorkspaceInvitationAcceptViewProps {
  authEmail: string
  authInputEmail: string
  authStatus: 'loading' | 'signed-in' | 'signed-out' | 'unconfigured' | 'error'
  onAuthEmailChange: (email: string) => void
  onMagicLinkSubmit: (event: FormEvent<HTMLFormElement>) => void
  state: WorkspaceInvitationAcceptState
}

export function WorkspaceInvitationAcceptPage() {
  const auth = useCloudAuth()
  const setup = useMemo(
    () => createBrowserCloudWorkspaceRepositories(import.meta.env),
    [],
  )
  const token = readInvitationToken()
  const [state, setState] = useState<WorkspaceInvitationAcceptState>(() =>
    token
      ? { status: 'loading', message: 'Accepting invitation...' }
      : { status: 'loading', message: 'Checking invitation...' },
  )
  const renderedState = getRenderedInvitationAcceptState({
    authState: auth.state,
    invitationState: state,
    setupErrors: setup.ok ? [] : setup.errors,
    token,
  })

  useEffect(() => {
    if (!token || auth.state.status !== 'signed-in' || !setup.ok) {
      return
    }

    let active = true

    setup.workspaceRepository.acceptInvitation({ token }).then(
      (membership) => {
        if (!active) {
          return
        }

        setState({ status: 'success', membership })
      },
      (error) => {
        if (!active) {
          return
        }

        setState({
          status: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'Unable to accept workspace invitation.',
        })
      },
    )

    return () => {
      active = false
    }
  }, [auth.state, setup, token])

  return (
    <WorkspaceInvitationAcceptView
      authEmail={
        auth.state.status === 'signed-in' ? (auth.state.session.user.email ?? '') : ''
      }
      authInputEmail={auth.email}
      authStatus={mapAuthStatus(auth.state.status)}
      onAuthEmailChange={auth.setEmail}
      onMagicLinkSubmit={auth.sendMagicLink}
      state={renderedState}
    />
  )
}

export function WorkspaceInvitationAcceptView({
  authEmail,
  authInputEmail,
  authStatus,
  onAuthEmailChange,
  onMagicLinkSubmit,
  state,
}: WorkspaceInvitationAcceptViewProps) {
  return (
    <main className="grid min-h-svh place-items-center bg-soft p-4 text-ink">
      <Panel className="w-full max-w-lg p-5">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
          Workspace invite
        </p>
        <h1 className="mt-1 text-2xl font-bold">{getTitle(state)}</h1>

        {authEmail ? (
          <p className="mt-2 text-sm font-semibold text-muted">{authEmail}</p>
        ) : null}

        {state.status === 'loading' ? (
          <p className="mt-4 rounded-compact border border-line bg-surface p-3 text-sm font-semibold text-muted">
            {state.message}
          </p>
        ) : null}

        {state.status === 'signed-out' ? (
          <form className="mt-4 grid gap-3" onSubmit={onMagicLinkSubmit}>
            <p className="rounded-compact border border-line bg-surface p-3 text-sm text-muted">
              Sign in with the email address that received this invitation.
            </p>
            <label className="grid gap-1.5">
              <span className="text-sm font-semibold">Email</span>
              <span className="flex h-11 items-center gap-2 rounded-compact border border-line bg-surface px-3">
                <Mail aria-hidden="true" className="text-muted" size={16} />
                <input
                  className="min-w-0 flex-1 bg-transparent outline-none"
                  disabled={authStatus === 'loading' || authStatus === 'unconfigured'}
                  inputMode="email"
                  onChange={(event) => onAuthEmailChange(event.target.value)}
                  type="email"
                  value={authInputEmail}
                />
              </span>
            </label>
            <Button
              disabled={
                !authInputEmail.trim() ||
                authStatus === 'loading' ||
                authStatus === 'unconfigured'
              }
              intent="primary"
              type="submit"
            >
              <UserCircle aria-hidden="true" size={16} />
              Send magic link
            </Button>
          </form>
        ) : null}

        {state.status === 'unconfigured' ? (
          <p className="mt-4 rounded-compact border border-red/30 bg-red/10 p-3 text-sm font-semibold text-red">
            {state.errors.join(' ')}
          </p>
        ) : null}

        {state.status === 'error' ? (
          <p className="mt-4 rounded-compact border border-red/30 bg-red/10 p-3 text-sm font-semibold text-red">
            {state.message}
          </p>
        ) : null}

        {state.status === 'success' ? (
          <div className="mt-4 rounded-compact border border-green/30 bg-green/10 p-3">
            <div className="flex items-center gap-2 font-bold text-green">
              <CheckCircle2 aria-hidden="true" size={18} />
              Invitation accepted
            </div>
            <p className="mt-2 text-sm font-semibold text-muted">
              You joined this workspace as {formatWorkspaceRole(state.membership.role)}.
            </p>
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button onClick={() => window.location.assign('/')}>
            <ArrowLeft aria-hidden="true" size={16} />
            Operator
          </Button>
          <Button intent="primary" onClick={() => window.location.assign('/workspaces')}>
            <Building2 aria-hidden="true" size={16} />
            Workspace settings
          </Button>
        </div>
      </Panel>
    </main>
  )
}

function readInvitationToken(): string {
  if (typeof window === 'undefined') {
    return ''
  }

  return new URLSearchParams(window.location.search).get('token')?.trim() ?? ''
}

function mapAuthStatus(
  status: ReturnType<typeof useCloudAuth>['state']['status'],
): WorkspaceInvitationAcceptViewProps['authStatus'] {
  if (status === 'signed-in' || status === 'signed-out' || status === 'unconfigured') {
    return status
  }

  if (status === 'error') {
    return 'error'
  }

  return 'loading'
}

function getRenderedInvitationAcceptState({
  authState,
  invitationState,
  setupErrors,
  token,
}: {
  authState: ReturnType<typeof useCloudAuth>['state']
  invitationState: WorkspaceInvitationAcceptState
  setupErrors: readonly string[]
  token: string
}): WorkspaceInvitationAcceptState {
  if (!token) {
    return {
      status: 'error',
      message: 'This workspace invitation link is missing a token.',
    }
  }

  if (authState.status === 'signed-out') {
    return { status: 'signed-out', token }
  }

  if (authState.status === 'unconfigured') {
    return { status: 'unconfigured', errors: authState.errors }
  }

  if (authState.status === 'error') {
    return { status: 'error', message: authState.message }
  }

  if (authState.status !== 'signed-in') {
    return { status: 'loading', message: 'Checking account...' }
  }

  if (setupErrors.length > 0) {
    return { status: 'unconfigured', errors: setupErrors }
  }

  return invitationState
}

function getTitle(state: WorkspaceInvitationAcceptState): string {
  switch (state.status) {
    case 'success':
      return 'Workspace joined'
    case 'signed-out':
      return 'Sign in to accept'
    case 'error':
      return 'Invite unavailable'
    case 'unconfigured':
      return 'Cloud setup needed'
    case 'loading':
      return 'Accepting invite'
  }
}
