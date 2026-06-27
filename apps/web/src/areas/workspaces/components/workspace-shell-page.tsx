import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'

import type {
  CloudWorkspaceAccessRequest,
  CloudWorkspaceAccessSnapshot,
  CloudWorkspaceInvitation,
} from '@wilayah/data/browser'
import type { WorkspaceMembership, WorkspaceSummary } from '@wilayah/domain'
import { Badge, Button, Panel } from '@wilayah/ui/components'
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  RefreshCw,
  Send,
  ShieldCheck,
  UsersRound,
} from 'lucide-react'

import { getBrowserStorage } from '../../../lib/browser-storage'
import type { KeyValueStorage } from '../../../lib/browser-storage'
import {
  createBrowserAnalytics,
  trackWorkspaceInvitationCreated,
  trackWorkspaceRequestSubmitted,
} from '../../analytics'
import { useCloudAuth } from '../../auth'
import {
  canSnapshotManageWorkspaceMembers,
  createBrowserCloudWorkspaceRepositories,
  createBrowserWorkspaceInvitationNotificationProvider,
  createWorkspaceInvitationAcceptUrl,
  createWorkspaceInvitationExpiresAt,
  createWorkspaceInvitationFormState,
  createWorkspaceInvitationToken,
  formatWorkspaceRole,
  getWorkspaceMembershipsForWorkspace,
  isWorkspaceInvitationFormReady,
  normalizeWorkspaceInvitationEmail,
  selectWorkspaceId,
  type WorkspaceInvitationFormState,
  workspaceInvitationRoleOptions,
  workspaceSelectionStorageKey,
} from '../services'

export type WorkspaceShellState =
  | { status: 'signed-out' }
  | { status: 'unconfigured'; errors: readonly string[] }
  | { status: 'loading'; message: string }
  | {
      status: 'ready'
      recentRequest?: CloudWorkspaceAccessRequest
      snapshot: CloudWorkspaceAccessSnapshot
    }
  | { status: 'error'; message: string }

export interface WorkspaceRequestFormState {
  contact: string
  message: string
  requestedWorkspaceName: string
}

export type WorkspaceTeamState =
  | { status: 'idle' }
  | { status: 'loading'; workspaceId: string; message: string }
  | {
      status: 'ready'
      workspaceId: string
      invitations: readonly CloudWorkspaceInvitation[]
      memberships: readonly WorkspaceMembership[]
    }
  | { status: 'error'; workspaceId: string; message: string }

export type WorkspaceInvitationSubmissionState =
  | { status: 'idle' }
  | { status: 'submitting'; message: string }
  | { status: 'success'; message: string }
  | { status: 'error'; message: string }

export interface WorkspaceShellViewProps {
  authEmail: string
  authStatus: 'loading' | 'signed-in' | 'signed-out' | 'unconfigured' | 'error'
  form: WorkspaceRequestFormState
  invitationForm: WorkspaceInvitationFormState
  invitationSubmissionState: WorkspaceInvitationSubmissionState
  onFormChange: (form: WorkspaceRequestFormState) => void
  onInvitationFormChange: (form: WorkspaceInvitationFormState) => void
  onInvitationSubmit: (event: FormEvent<HTMLFormElement>) => void
  onRefresh: () => void
  onRequestSubmit: (event: FormEvent<HTMLFormElement>) => void
  onSelectWorkspace: (workspaceId: string) => void
  selectedWorkspaceId: string
  state: WorkspaceShellState
  teamState: WorkspaceTeamState
}

const emptyForm: WorkspaceRequestFormState = {
  contact: '',
  message: '',
  requestedWorkspaceName: '',
}

export function WorkspaceShellPage() {
  const auth = useCloudAuth()
  const analytics = useMemo(() => createBrowserAnalytics(), [])
  const setup = useMemo(
    () => createBrowserCloudWorkspaceRepositories(import.meta.env),
    [],
  )
  const invitationNotificationSetup = useMemo(
    () => createBrowserWorkspaceInvitationNotificationProvider(import.meta.env),
    [],
  )
  const storage = useMemo(() => getBrowserStorage(), [])
  const [state, setState] = useState<WorkspaceShellState>({
    status: 'loading',
    message: '',
  })
  const [form, setForm] = useState<WorkspaceRequestFormState>(emptyForm)
  const [invitationForm, setInvitationForm] = useState<WorkspaceInvitationFormState>(() =>
    createWorkspaceInvitationFormState(),
  )
  const [invitationSubmissionState, setInvitationSubmissionState] =
    useState<WorkspaceInvitationSubmissionState>({ status: 'idle' })
  const [teamState, setTeamState] = useState<WorkspaceTeamState>({ status: 'idle' })
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState(
    () => storage?.getItem(workspaceSelectionStorageKey) ?? '',
  )
  const renderedState = getRenderedWorkspaceState({
    authState: auth.state,
    setupErrors: setup.ok ? [] : setup.errors,
    workspaceState: state,
  })

  useEffect(() => {
    if (auth.state.status === 'signed-in') {
      void loadWorkspaceAccess(setup.ok ? setup.workspaceRepository : null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.state.status])

  async function loadWorkspaceAccess(
    repository = setup.ok ? setup.workspaceRepository : null,
  ): Promise<void> {
    if (auth.state.status !== 'signed-in') {
      return
    }

    if (!setup.ok || !repository) {
      setState({ status: 'unconfigured', errors: setup.ok ? [] : setup.errors })
      return
    }

    setState({ status: 'loading', message: 'Loading mosque and group settings...' })

    try {
      const snapshot = await repository.getAccessSnapshot(auth.state.session.user.id)
      const nextSelectedWorkspaceId = selectWorkspaceId(
        snapshot.workspaces,
        selectedWorkspaceId,
      )

      if (nextSelectedWorkspaceId !== selectedWorkspaceId) {
        setSelectedWorkspaceId(nextSelectedWorkspaceId)
        writeSelectedWorkspaceId(storage, nextSelectedWorkspaceId)
      }

      setState({ status: 'ready', snapshot })

      if (
        nextSelectedWorkspaceId &&
        canSnapshotManageWorkspaceMembers(snapshot, nextSelectedWorkspaceId)
      ) {
        await loadWorkspaceTeam(nextSelectedWorkspaceId, repository)
      } else {
        setTeamState({ status: 'idle' })
      }
    } catch (error) {
      setState({
        status: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to load mosque and group settings.',
      })
    }
  }

  async function loadWorkspaceTeam(
    workspaceId: string,
    repository = setup.ok ? setup.workspaceRepository : null,
  ): Promise<void> {
    if (!repository || !workspaceId) {
      setTeamState({ status: 'idle' })
      return
    }

    setTeamState({
      status: 'loading',
      workspaceId,
      message: 'Loading team...',
    })

    try {
      const [memberships, invitations] = await Promise.all([
        repository.listMemberships(workspaceId),
        repository.listInvitations(workspaceId),
      ])

      setTeamState({
        status: 'ready',
        invitations,
        memberships,
        workspaceId,
      })
    } catch (error) {
      setTeamState({
        status: 'error',
        workspaceId,
        message: error instanceof Error ? error.message : 'Unable to load team.',
      })
    }
  }

  async function handleRequestSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()

    if (
      auth.state.status !== 'signed-in' ||
      !setup.ok ||
      !form.requestedWorkspaceName.trim()
    ) {
      return
    }

    setState({ status: 'loading', message: 'Submitting request...' })

    try {
      const request = await setup.workspaceRepository.requestWorkspace({
        requesterUserId: auth.state.session.user.id,
        requestedWorkspaceName: form.requestedWorkspaceName.trim(),
        contact: form.contact.trim(),
        message: form.message.trim(),
      })
      const snapshot = await setup.workspaceRepository.getAccessSnapshot(
        auth.state.session.user.id,
      )

      setForm(emptyForm)
      setState({ status: 'ready', recentRequest: request, snapshot })
      void trackWorkspaceRequestSubmitted(analytics, {
        route: window.location.pathname,
        status: request.status,
      })
    } catch (error) {
      setState({
        status: 'error',
        message: error instanceof Error ? error.message : 'Unable to send request.',
      })
    }
  }

  async function handleInvitationSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault()

    if (
      auth.state.status !== 'signed-in' ||
      !setup.ok ||
      !selectedWorkspaceId ||
      !isWorkspaceInvitationFormReady(invitationForm)
    ) {
      return
    }

    const selectedWorkspace =
      state.status === 'ready'
        ? state.snapshot.workspaces.find(
            (workspace) => workspace.id === selectedWorkspaceId,
          )
        : undefined

    if (!selectedWorkspace) {
      setInvitationSubmissionState({
        status: 'error',
        message: 'Select a workspace before creating an invite.',
      })
      return
    }

    setInvitationSubmissionState({
      status: 'submitting',
      message: 'Creating invite...',
    })

    try {
      const { token, tokenHash } = await createWorkspaceInvitationToken()

      const invitation = await setup.workspaceRepository.createInvitation({
        email: normalizeWorkspaceInvitationEmail(invitationForm.email),
        expiresAt: createWorkspaceInvitationExpiresAt(),
        invitedByUserId: auth.state.session.user.id,
        role: invitationForm.role,
        tokenHash,
        workspaceId: selectedWorkspaceId,
      })
      const inviteUrl = createWorkspaceInvitationAcceptUrl({
        origin: window.location.origin,
        token,
      })

      if (!invitationNotificationSetup.ok) {
        throw new Error(invitationNotificationSetup.errors.join(' '))
      }

      await invitationNotificationSetup.provider.notify({
        accessToken: auth.state.session.accessToken,
        invitation,
        inviteUrl,
        workspaceName: selectedWorkspace.name,
      })
      void trackWorkspaceInvitationCreated(analytics, {
        delivery: 'email',
        role: invitation.role,
      })

      setInvitationForm(createWorkspaceInvitationFormState())
      setInvitationSubmissionState({
        status: 'success',
        message: 'Invite created and emailed.',
      })
      await loadWorkspaceTeam(selectedWorkspaceId, setup.workspaceRepository)
    } catch (error) {
      setInvitationSubmissionState({
        status: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Invite was created, but email delivery failed.',
      })
    }
  }

  function handleSelectWorkspace(workspaceId: string): void {
    setSelectedWorkspaceId(workspaceId)
    writeSelectedWorkspaceId(storage, workspaceId)

    if (
      state.status === 'ready' &&
      canSnapshotManageWorkspaceMembers(state.snapshot, workspaceId)
    ) {
      void loadWorkspaceTeam(workspaceId)
      return
    }

    setTeamState({ status: 'idle' })
  }

  return (
    <WorkspaceShellView
      authEmail={
        auth.state.status === 'signed-in' ? (auth.state.session.user.email ?? '') : ''
      }
      authStatus={mapAuthStatus(auth.state.status)}
      form={form}
      invitationForm={invitationForm}
      invitationSubmissionState={invitationSubmissionState}
      onFormChange={setForm}
      onInvitationFormChange={setInvitationForm}
      onInvitationSubmit={(event) => {
        void handleInvitationSubmit(event)
      }}
      onRefresh={() => {
        void loadWorkspaceAccess()
      }}
      onRequestSubmit={(event) => {
        void handleRequestSubmit(event)
      }}
      onSelectWorkspace={handleSelectWorkspace}
      selectedWorkspaceId={selectedWorkspaceId}
      state={renderedState}
      teamState={teamState}
    />
  )
}

export function WorkspaceShellView({
  authEmail,
  authStatus,
  form,
  invitationForm,
  invitationSubmissionState,
  onInvitationFormChange,
  onInvitationSubmit,
  onFormChange,
  onRefresh,
  onRequestSubmit,
  onSelectWorkspace,
  selectedWorkspaceId,
  state,
  teamState,
}: WorkspaceShellViewProps) {
  const readyState = state.status === 'ready' ? state : null
  const approvedWorkspaces =
    readyState?.snapshot.workspaces.filter(
      (workspace) => workspace.approvalStatus === 'approved',
    ) ?? []
  const hasMaintainerAccess = readyState?.snapshot.platformAdmin ?? false
  const selectedWorkspace =
    readyState?.snapshot.workspaces.find(
      (workspace) => workspace.id === selectedWorkspaceId,
    ) ?? null
  const canManageSelectedWorkspace =
    readyState && selectedWorkspace
      ? canSnapshotManageWorkspaceMembers(readyState.snapshot, selectedWorkspace.id)
      : false

  return (
    <main className="min-h-screen bg-soft px-4 py-5 text-ink sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-6xl gap-4">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
              Account
            </p>
            <h1 className="text-2xl font-bold">Mosque &amp; Group Settings</h1>
            {authEmail ? (
              <p className="mt-1 text-sm font-semibold text-muted">{authEmail}</p>
            ) : null}
            <p className="mt-2 max-w-2xl text-sm text-muted">
              A mosque or group is a shared space for preparing Programs with a community.
              Personal saves stay with your account.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => window.location.assign('/')} size="sm">
              <ArrowLeft aria-hidden="true" size={16} />
              Operator
            </Button>
            <Button onClick={() => window.location.assign('/programs')} size="sm">
              <CalendarDays aria-hidden="true" size={16} />
              Programs
            </Button>
            <Button
              disabled={authStatus !== 'signed-in'}
              onClick={onRefresh}
              size="sm"
              title="Refresh groups"
            >
              <RefreshCw aria-hidden="true" size={16} />
              Refresh
            </Button>
          </div>
        </header>

        {state.status === 'unconfigured' ? (
          <Panel className="border-red/30 bg-red/10 p-4 text-sm font-semibold text-red">
            {state.errors.join(' ')}
          </Panel>
        ) : null}

        {state.status === 'signed-out' ? (
          <Panel className="p-4">
            <h2 className="text-lg font-bold">Sign in required</h2>
            <p className="mt-2 text-sm text-muted">
              Use the account menu in the operator view to sign in first.
            </p>
          </Panel>
        ) : null}

        {state.status === 'loading' ? (
          <Panel className="p-4 text-sm font-semibold text-muted">
            {state.message || 'Loading mosque and group settings...'}
          </Panel>
        ) : null}

        {state.status === 'error' ? (
          <Panel className="border-red/30 bg-red/10 p-4 text-sm font-semibold text-red">
            {state.message}
          </Panel>
        ) : null}

        {readyState ? (
          <>
            <section className="grid gap-3 md:grid-cols-2">
              <Panel className="p-4">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
                  Community access
                </p>
                <h2 className="mt-2 text-xl font-bold">
                  {getWorkspaceAccessHeadline(approvedWorkspaces.length)}
                </h2>
                <p className="mt-2 text-sm text-muted">
                  {getWorkspaceAccessDescription(approvedWorkspaces.length)}
                </p>
              </Panel>

              {hasMaintainerAccess ? (
                <Panel className="p-4">
                  <div className="flex items-start gap-2">
                    <ShieldCheck aria-hidden="true" className="mt-0.5" size={18} />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
                        Admin page
                      </p>
                      <h2 className="mt-2 text-xl font-bold">
                        Review community requests
                      </h2>
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-muted">
                    This account can review mosque and group requests, shared library
                    diagnostics, and feedback.
                  </p>
                  <Button
                    className="mt-3"
                    onClick={() => window.location.assign('/maintainer')}
                    size="sm"
                  >
                    <ShieldCheck aria-hidden="true" size={16} />
                    Open admin page
                  </Button>
                </Panel>
              ) : (
                <Panel className="p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
                    Need a mosque or group?
                  </p>
                  <h2 className="mt-2 text-xl font-bold">
                    Request shared settings for your community
                  </h2>
                  <p className="mt-2 text-sm text-muted">
                    Send a request with the community name and a contact email. You can
                    keep using personal saves while it is reviewed.
                  </p>
                </Panel>
              )}
            </section>

            {selectedWorkspace && canManageSelectedWorkspace ? (
              <WorkspaceTeamPanel
                form={invitationForm}
                onFormChange={onInvitationFormChange}
                onInviteSubmit={onInvitationSubmit}
                submissionState={invitationSubmissionState}
                teamState={teamState}
                workspace={selectedWorkspace}
              />
            ) : null}

            <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
              <Panel className="p-4">
                <div className="flex items-center gap-2">
                  <Building2 aria-hidden="true" size={18} />
                  <h2 className="text-lg font-bold">Mosques &amp; groups</h2>
                </div>
                <div className="mt-3 grid gap-3">
                  {readyState.snapshot.workspaces.length > 0 ? (
                    readyState.snapshot.workspaces.map((workspace) => (
                      <WorkspaceCard
                        key={workspace.id}
                        onSelectWorkspace={onSelectWorkspace}
                        selected={workspace.id === selectedWorkspaceId}
                        workspace={workspace}
                      />
                    ))
                  ) : (
                    <div className="rounded-compact border border-line bg-surface p-3 text-sm text-muted">
                      No mosque or group is ready yet. Request one when you want to
                      prepare Programs with a community.
                    </div>
                  )}
                </div>
              </Panel>

              <Panel className="p-4">
                <h2 className="text-lg font-bold">Request a mosque or group</h2>
                <p className="mt-2 text-sm text-muted">
                  Tell us which mosque, team, or community should get shared settings.
                  Approved groups appear here after review.
                </p>
                <form className="mt-3 grid gap-3" onSubmit={onRequestSubmit}>
                  <label className="grid gap-1.5">
                    <span className="text-sm font-semibold">
                      Mosque, group, or community name
                    </span>
                    <input
                      className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                      onChange={(event) =>
                        onFormChange({
                          ...form,
                          requestedWorkspaceName: event.target.value,
                        })
                      }
                      value={form.requestedWorkspaceName}
                    />
                  </label>
                  <label className="grid gap-1.5">
                    <span className="text-sm font-semibold">Best contact email</span>
                    <input
                      className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                      onChange={(event) =>
                        onFormChange({ ...form, contact: event.target.value })
                      }
                      type="email"
                      value={form.contact}
                    />
                  </label>
                  <label className="grid gap-1.5">
                    <span className="text-sm font-semibold">Message for review</span>
                    <textarea
                      className="min-h-24 rounded-compact border border-line bg-surface px-3 py-2 text-base"
                      onChange={(event) =>
                        onFormChange({ ...form, message: event.target.value })
                      }
                      value={form.message}
                    />
                  </label>
                  <Button
                    disabled={!form.requestedWorkspaceName.trim()}
                    intent="primary"
                    type="submit"
                  >
                    <Send aria-hidden="true" size={16} />
                    Send request
                  </Button>
                </form>
                {readyState.recentRequest ? (
                  <p className="mt-3 rounded-compact border border-green/30 bg-green/10 p-3 text-sm font-semibold text-green">
                    Request sent for {readyState.recentRequest.requestedWorkspaceName}. It
                    will appear here after approval.
                  </p>
                ) : null}
              </Panel>
            </section>
          </>
        ) : null}
      </div>
    </main>
  )
}

function WorkspaceCard({
  onSelectWorkspace,
  selected,
  workspace,
}: {
  onSelectWorkspace: (workspaceId: string) => void
  selected: boolean
  workspace: WorkspaceSummary
}) {
  const approved = workspace.approvalStatus === 'approved'

  return (
    <article className="rounded-compact border border-line bg-surface p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-bold">{workspace.name}</h3>
          <p className="mt-1 text-xs font-semibold text-muted">{workspace.slug}</p>
          {workspace.locationLabel ? (
            <p className="mt-1 text-sm text-muted">{workspace.locationLabel}</p>
          ) : null}
        </div>
        <Badge tone={approved ? 'success' : 'neutral'}>
          {formatWorkspaceApprovalStatus(workspace.approvalStatus)}
        </Badge>
      </div>
      <p className="mt-2 text-sm text-muted">
        {approved
          ? 'Ready for shared Programs and saves.'
          : 'This group is visible here, but it is not ready for selection yet.'}
      </p>
      <div className="mt-3 flex justify-end">
        <Button
          disabled={!approved}
          intent={selected ? 'primary' : 'secondary'}
          onClick={() => onSelectWorkspace(workspace.id)}
          size="sm"
        >
          {selected ? <CheckCircle2 aria-hidden="true" size={16} /> : null}
          {selected ? 'Selected' : approved ? 'Use this group' : 'Not ready'}
        </Button>
      </div>
    </article>
  )
}

function WorkspaceTeamPanel({
  form,
  onFormChange,
  onInviteSubmit,
  submissionState,
  teamState,
  workspace,
}: {
  form: WorkspaceInvitationFormState
  onFormChange: (form: WorkspaceInvitationFormState) => void
  onInviteSubmit: (event: FormEvent<HTMLFormElement>) => void
  submissionState: WorkspaceInvitationSubmissionState
  teamState: WorkspaceTeamState
  workspace: WorkspaceSummary
}) {
  const matchingTeamState =
    teamState.status !== 'idle' && teamState.workspaceId === workspace.id
      ? teamState
      : { status: 'idle' as const }
  const memberships =
    matchingTeamState.status === 'ready'
      ? getWorkspaceMembershipsForWorkspace(matchingTeamState.memberships, workspace.id)
      : []
  const pendingInvitations =
    matchingTeamState.status === 'ready'
      ? matchingTeamState.invitations.filter(
          (invitation) => invitation.status === 'pending',
        )
      : []
  const inviteDisabled =
    submissionState.status === 'submitting' || !isWorkspaceInvitationFormReady(form)

  return (
    <Panel className="p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <UsersRound aria-hidden="true" size={18} />
            <h2 className="text-lg font-bold">Team &amp; invites</h2>
          </div>
          <p className="mt-2 text-sm text-muted">
            Manage who can help prepare Programs for {workspace.name}.
          </p>
        </div>
        <Badge tone="success">Admin</Badge>
      </div>

      {matchingTeamState.status === 'loading' ? (
        <p className="mt-3 rounded-compact border border-line bg-surface p-3 text-sm font-semibold text-muted">
          {matchingTeamState.message}
        </p>
      ) : null}

      {matchingTeamState.status === 'error' ? (
        <p className="mt-3 rounded-compact border border-red/30 bg-red/10 p-3 text-sm font-semibold text-red">
          {matchingTeamState.message}
        </p>
      ) : null}

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(280px,360px)]">
        <div className="grid gap-3">
          <section>
            <h3 className="text-sm font-bold">Current team</h3>
            <div className="mt-2 overflow-hidden rounded-compact border border-line bg-surface">
              {memberships.length > 0 ? (
                memberships.map((membership) => (
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2 last:border-b-0"
                    key={`${membership.workspaceId}:${membership.userId}`}
                  >
                    <div>
                      <p className="text-sm font-semibold">{membership.userId}</p>
                      <p className="text-xs font-semibold text-muted">
                        {formatWorkspaceMembershipStatus(membership.status)}
                      </p>
                    </div>
                    <Badge tone={membership.status === 'active' ? 'success' : 'neutral'}>
                      {formatWorkspaceRole(membership.role)}
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="px-3 py-2 text-sm text-muted">No team members loaded.</p>
              )}
            </div>
          </section>

          <section>
            <h3 className="text-sm font-bold">Pending invites</h3>
            <div className="mt-2 overflow-hidden rounded-compact border border-line bg-surface">
              {pendingInvitations.length > 0 ? (
                pendingInvitations.map((invitation) => (
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2 last:border-b-0"
                    key={invitation.id}
                  >
                    <div>
                      <p className="text-sm font-semibold">{invitation.email}</p>
                      <p className="text-xs font-semibold text-muted">
                        Expires {formatDateLabel(invitation.expiresAt)}
                      </p>
                    </div>
                    <Badge tone="neutral">{formatWorkspaceRole(invitation.role)}</Badge>
                  </div>
                ))
              ) : (
                <p className="px-3 py-2 text-sm text-muted">No pending invites.</p>
              )}
            </div>
          </section>
        </div>

        <form
          className="grid content-start gap-3 rounded-compact border border-line bg-soft p-3"
          onSubmit={onInviteSubmit}
        >
          <div>
            <h3 className="text-sm font-bold">Create invite</h3>
            <p className="mt-1 text-xs font-semibold text-muted">
              The invite is emailed after the pending record is created.
            </p>
          </div>
          <label className="grid gap-1.5">
            <span className="text-sm font-semibold">Email</span>
            <input
              className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
              onChange={(event) => onFormChange({ ...form, email: event.target.value })}
              type="email"
              value={form.email}
            />
          </label>
          <label className="grid gap-1.5">
            <span className="text-sm font-semibold">Role</span>
            <select
              className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
              onChange={(event) =>
                onFormChange({
                  ...form,
                  role: event.target.value as WorkspaceInvitationFormState['role'],
                })
              }
              value={form.role}
            >
              {workspaceInvitationRoleOptions.map((role) => (
                <option key={role} value={role}>
                  {formatWorkspaceRole(role)}
                </option>
              ))}
            </select>
          </label>
          <Button disabled={inviteDisabled} intent="primary" type="submit">
            <Send aria-hidden="true" size={16} />
            Create invite
          </Button>
          {submissionState.status !== 'idle' ? (
            <p className="rounded-compact border border-line bg-surface p-2 text-xs font-semibold text-muted">
              {submissionState.message}
            </p>
          ) : null}
        </form>
      </div>
    </Panel>
  )
}

function writeSelectedWorkspaceId(
  storage: KeyValueStorage | null,
  workspaceId: string,
): void {
  if (!storage) {
    return
  }

  if (workspaceId) {
    storage.setItem(workspaceSelectionStorageKey, workspaceId)
    return
  }

  storage.removeItem(workspaceSelectionStorageKey)
}

function mapAuthStatus(
  status: ReturnType<typeof useCloudAuth>['state']['status'],
): WorkspaceShellViewProps['authStatus'] {
  if (status === 'signed-in' || status === 'signed-out' || status === 'unconfigured') {
    return status
  }

  if (status === 'error') {
    return 'error'
  }

  return 'loading'
}

function getRenderedWorkspaceState({
  authState,
  setupErrors,
  workspaceState,
}: {
  authState: ReturnType<typeof useCloudAuth>['state']
  setupErrors: readonly string[]
  workspaceState: WorkspaceShellState
}): WorkspaceShellState {
  if (authState.status === 'signed-in') {
    return setupErrors.length > 0
      ? { status: 'unconfigured', errors: setupErrors }
      : workspaceState
  }

  if (authState.status === 'signed-out') {
    return { status: 'signed-out' }
  }

  if (authState.status === 'unconfigured') {
    return { status: 'unconfigured', errors: authState.errors }
  }

  if (authState.status === 'error') {
    return { status: 'error', message: authState.message }
  }

  return { status: 'loading', message: 'Loading account...' }
}

function getWorkspaceAccessHeadline(approvedWorkspaceCount: number): string {
  if (approvedWorkspaceCount === 0) {
    return 'No mosque or group yet'
  }

  if (approvedWorkspaceCount === 1) {
    return '1 mosque or group is ready'
  }

  return `${approvedWorkspaceCount} mosques or groups are ready`
}

function getWorkspaceAccessDescription(approvedWorkspaceCount: number): string {
  if (approvedWorkspaceCount === 0) {
    return 'Your personal saves still work. Request shared access when you want to prepare Programs with a community.'
  }

  return 'Choose a mosque or group below before preparing Programs that belong to a community.'
}

function formatWorkspaceApprovalStatus(
  status: WorkspaceSummary['approvalStatus'],
): string {
  return status
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function formatWorkspaceMembershipStatus(status: WorkspaceMembership['status']): string {
  return status.charAt(0).toUpperCase() + status.slice(1)
}

function formatDateLabel(value: string): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}
