import { useEffect, useId, useMemo, useRef, useState } from 'react'

import type { CloudWorkspaceAccessSnapshot } from '@wilayah/data/browser'
import type { WorkspaceRole } from '@wilayah/domain'
import { Badge, Button } from '@wilayah/ui/components'
import { Building2, LogOut, Mail, ShieldCheck, UserCircle, X } from 'lucide-react'

import {
  createBrowserCloudWorkspaceRepositories,
  formatWorkspaceRole,
} from '../../workspaces/services'
import type { CloudAuthState } from '../hooks'
import type { UseCloudAuthResult } from '../hooks'

export interface AccountPopoverProps {
  auth: UseCloudAuthResult
  hasAdminAccess?: boolean
  onClose: () => void
  signInPrompt?: AccountPopoverSignInPrompt | undefined
  workspaceAccessSnapshot?: CloudWorkspaceAccessSnapshot
}

export type AccountPopoverSignInPrompt = 'default' | 'follow-room'

type WorkspaceAccessLoadState =
  | { status: 'idle' }
  | { status: 'loading'; userId: string }
  | { status: 'ready'; snapshot: CloudWorkspaceAccessSnapshot; userId: string }
  | { status: 'error'; userId: string }

interface AccountWorkspaceSummaryItem {
  id: string
  name: string
  role: WorkspaceRole
}

interface AccountWorkspaceSummary {
  hiddenWorkspaceCount: number
  platformAdmin: boolean
  workspaces: readonly AccountWorkspaceSummaryItem[]
}

export function AccountPopover({
  auth,
  hasAdminAccess,
  onClose,
  signInPrompt = 'default',
  workspaceAccessSnapshot,
}: AccountPopoverProps) {
  const titleId = useId()
  const popoverRef = useRef<HTMLElement>(null)
  const state = auth.state
  const shouldLoadWorkspaceAccess =
    state.status === 'signed-in' && !workspaceAccessSnapshot
  const detectedWorkspaceAccess = useWorkspaceAccess(state, shouldLoadWorkspaceAccess)
  const workspaceAccess =
    workspaceAccessSnapshot && state.status === 'signed-in'
      ? {
          status: 'ready' as const,
          snapshot: workspaceAccessSnapshot,
          userId: state.session.user.id,
        }
      : detectedWorkspaceAccess
  const workspaceSummary =
    workspaceAccess.status === 'ready'
      ? createAccountWorkspaceSummary(workspaceAccess.snapshot)
      : null
  const shouldShowAdminLink = hasAdminAccess ?? workspaceSummary?.platformAdmin ?? false

  useEffect(() => {
    function handlePointerDown(event: PointerEvent): void {
      if (event.target instanceof Node && !popoverRef.current?.contains(event.target)) {
        onClose()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)

    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [onClose])

  return (
    <section
      aria-labelledby={titleId}
      role="dialog"
      className="fixed left-4 right-4 top-24 z-40 rounded-panel border border-line bg-surface p-3 text-ink shadow-2xl sm:absolute sm:left-0 sm:right-auto sm:top-[calc(100%+8px)] sm:w-[min(360px,calc(100vw-32px))]"
      ref={popoverRef}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">
            Account
          </p>
          <h2 className="text-sm font-bold" id={titleId}>
            {getAccountTitle(state, signInPrompt)}
          </h2>
        </div>
        <Button aria-label="Close account" onClick={onClose} size="icon" title="Close">
          <X aria-hidden="true" size={16} />
        </Button>
      </div>

      {state.status === 'signed-out' ? (
        <div className="mt-3 rounded-compact border border-line bg-soft p-3 text-sm text-muted">
          {getSignedOutAccountCopy(signInPrompt)}
        </div>
      ) : null}

      {state.status === 'unconfigured' ? (
        <div className="mt-3 rounded-compact border border-red/30 bg-red/10 p-3 text-sm font-semibold text-red">
          Supabase is not configured for this environment.
        </div>
      ) : null}

      {state.status === 'signed-in' ? (
        <div className="mt-3 grid gap-3">
          <div className="rounded-compact border border-line bg-soft p-3 text-sm text-muted">
            <p className="font-bold text-ink">Personal saves are on.</p>
            <p className="mt-1">
              Private presenter work stays with your account. Use a mosque or group when
              you want shared Programs for a community.
            </p>
          </div>
          <WorkspaceAccessSummaryPanel
            loadState={workspaceAccess.status}
            summary={workspaceSummary}
          />
          {shouldShowAdminLink ? (
            <Button onClick={() => window.location.assign('/maintainer')}>
              <ShieldCheck aria-hidden="true" size={16} />
              Admin page
            </Button>
          ) : null}
          <Button onClick={() => window.location.assign('/workspaces')}>
            <Building2 aria-hidden="true" size={16} />
            Mosque &amp; group settings
          </Button>
          <Button onClick={auth.signOut}>
            <LogOut aria-hidden="true" size={16} />
            Sign out
          </Button>
        </div>
      ) : (
        <form className="mt-3 grid gap-3" onSubmit={auth.sendMagicLink}>
          <label className="grid gap-1.5">
            <span className="text-sm font-semibold text-ink">Email</span>
            <span className="flex h-10 items-center gap-2 rounded-compact border border-line bg-surface px-3 text-sm focus-within:border-saffron focus-within:ring-2 focus-within:ring-saffron/20">
              <Mail aria-hidden="true" className="text-muted" size={16} />
              <input
                className="min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-muted/70"
                disabled={state.status === 'unconfigured' || state.status === 'loading'}
                inputMode="email"
                onChange={(event) => auth.setEmail(event.target.value)}
                placeholder="you@example.com"
                type="email"
                value={auth.email}
              />
            </span>
          </label>
          <Button
            disabled={state.status === 'unconfigured' || state.status === 'loading'}
            intent="primary"
            type="submit"
          >
            <UserCircle aria-hidden="true" size={16} />
            {state.status === 'loading' ? 'Checking' : 'Send magic link'}
          </Button>
        </form>
      )}

      {getAccountMessage(state) ? (
        <p className="mt-3 rounded-compact border border-line bg-soft p-3 text-sm font-semibold text-muted">
          {getAccountMessage(state)}
        </p>
      ) : null}
    </section>
  )
}

function getAccountTitle(
  state: UseCloudAuthResult['state'],
  signInPrompt: AccountPopoverSignInPrompt,
): string {
  if (state.status === 'signed-in') {
    return state.session.user.email ?? 'Signed in account'
  }

  if (state.status === 'loading') {
    return 'Checking account'
  }

  if (state.status === 'unconfigured') {
    return 'Cloud saves unavailable'
  }

  if (state.status === 'error') {
    return 'Account unavailable'
  }

  if (signInPrompt === 'follow-room') {
    return 'Sign in to start a follow room'
  }

  return 'Sign in'
}

function getSignedOutAccountCopy(signInPrompt: AccountPopoverSignInPrompt): string {
  if (signInPrompt === 'follow-room') {
    return 'Follow rooms are shared live sessions, so they need an account. You can still search, browse, and present as a guest.'
  }

  return 'You can search, browse, and present without an account. Sign in for personal cloud saves, mosque or group settings, admin access, and follow rooms.'
}

function getAccountMessage(state: UseCloudAuthResult['state']): string {
  if (state.status === 'unconfigured') {
    return state.errors.join(' ')
  }

  if (state.status === 'signed-out' || state.status === 'signed-in') {
    return state.message
  }

  if (state.status === 'error') {
    return state.message
  }

  return ''
}

function WorkspaceAccessSummaryPanel({
  loadState,
  summary,
}: {
  loadState: WorkspaceAccessLoadState['status']
  summary: AccountWorkspaceSummary | null
}) {
  if (loadState === 'loading') {
    return (
      <div className="rounded-compact border border-line bg-surface p-3 text-sm text-muted">
        Loading mosque and group access...
      </div>
    )
  }

  if (loadState === 'error') {
    return (
      <div className="rounded-compact border border-saffron/30 bg-saffron/10 p-3 text-sm text-muted">
        Mosque and group access could not be loaded.
      </div>
    )
  }

  if (!summary) {
    return null
  }

  if (!summary.platformAdmin && summary.workspaces.length === 0) {
    return (
      <div className="rounded-compact border border-line bg-surface p-3 text-sm text-muted">
        <p className="font-bold text-ink">No mosque or group yet.</p>
        <p className="mt-1">
          Open settings to request a shared space for your community.
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-compact border border-line bg-surface p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold text-ink">Mosque &amp; group access</p>
        {summary.platformAdmin ? <Badge tone="success">Admin page access</Badge> : null}
      </div>
      {summary.workspaces.length > 0 ? (
        <ul className="mt-2 grid gap-2">
          {summary.workspaces.map((workspace) => (
            <li
              className="flex items-center justify-between gap-3 rounded-compact border border-line bg-soft px-3 py-2"
              key={workspace.id}
            >
              <span className="min-w-0 truncate font-semibold text-ink">
                {workspace.name}
              </span>
              <Badge tone="neutral">{formatWorkspaceRole(workspace.role)}</Badge>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted">
          You can open the admin page to review mosque and group requests, feedback, and
          shared data.
        </p>
      )}
      {summary.hiddenWorkspaceCount > 0 ? (
        <p className="mt-2 text-xs font-semibold text-muted">
          +{summary.hiddenWorkspaceCount} more in settings
        </p>
      ) : null}
    </div>
  )
}

function useWorkspaceAccess(
  state: CloudAuthState,
  shouldLoad: boolean,
): WorkspaceAccessLoadState {
  const setup = useMemo(
    () => (shouldLoad ? createBrowserCloudWorkspaceRepositories(import.meta.env) : null),
    [shouldLoad],
  )
  const signedInUserId = state.status === 'signed-in' ? state.session.user.id : null
  const [accessResult, setAccessResult] = useState<WorkspaceAccessLoadState>({
    status: 'idle',
  })

  useEffect(() => {
    if (!signedInUserId || !setup?.ok || !shouldLoad) {
      return
    }

    let active = true

    setup.workspaceRepository.getAccessSnapshot(signedInUserId).then(
      (snapshot) => {
        if (active) {
          setAccessResult({
            status: 'ready',
            snapshot,
            userId: signedInUserId,
          })
        }
      },
      () => {
        if (active) {
          setAccessResult({
            status: 'error',
            userId: signedInUserId,
          })
        }
      },
    )

    return () => {
      active = false
    }
  }, [setup, shouldLoad, signedInUserId])

  if (!signedInUserId) {
    return { status: 'idle' }
  }

  if (accessResult.status !== 'idle' && accessResult.userId === signedInUserId) {
    return accessResult
  }

  // NOTE: Keep a previous session user's snapshot hidden until this user's fetch resolves.
  return shouldLoad ? { status: 'loading', userId: signedInUserId } : { status: 'idle' }
}

function createAccountWorkspaceSummary(
  snapshot: CloudWorkspaceAccessSnapshot,
  maxVisibleWorkspaces = 2,
): AccountWorkspaceSummary {
  const activeMemberships = new Map(
    snapshot.memberships
      .filter((membership) => membership.status === 'active')
      .map((membership) => [membership.workspaceId, membership]),
  )
  const workspaces = snapshot.workspaces
    .filter((workspace) => workspace.approvalStatus === 'approved')
    .flatMap((workspace) => {
      const membership = activeMemberships.get(workspace.id)

      return membership
        ? [
            {
              id: workspace.id,
              name: workspace.name,
              role: membership.role,
            },
          ]
        : []
    })

  return {
    hiddenWorkspaceCount: Math.max(workspaces.length - maxVisibleWorkspaces, 0),
    platformAdmin: snapshot.platformAdmin,
    workspaces: workspaces.slice(0, maxVisibleWorkspaces),
  }
}
