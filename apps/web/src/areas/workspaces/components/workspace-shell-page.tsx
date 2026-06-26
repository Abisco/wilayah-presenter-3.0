import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'

import type {
  CloudWorkspaceAccessRequest,
  CloudWorkspaceAccessSnapshot,
} from '@wilayah/data/browser'
import type { WorkspaceSummary } from '@wilayah/domain'
import { Badge, Button, Panel } from '@wilayah/ui/components'
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  RefreshCw,
  Send,
  ShieldCheck,
} from 'lucide-react'

import { getBrowserStorage } from '../../../lib/browser-storage'
import type { KeyValueStorage } from '../../../lib/browser-storage'
import { useCloudAuth } from '../../auth'
import {
  createBrowserCloudWorkspaceRepositories,
  selectWorkspaceId,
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

export interface WorkspaceShellViewProps {
  authEmail: string
  authStatus: 'loading' | 'signed-in' | 'signed-out' | 'unconfigured' | 'error'
  form: WorkspaceRequestFormState
  onFormChange: (form: WorkspaceRequestFormState) => void
  onRefresh: () => void
  onRequestSubmit: (event: FormEvent<HTMLFormElement>) => void
  onSelectWorkspace: (workspaceId: string) => void
  selectedWorkspaceId: string
  state: WorkspaceShellState
}

const emptyForm: WorkspaceRequestFormState = {
  contact: '',
  message: '',
  requestedWorkspaceName: '',
}

export function WorkspaceShellPage() {
  const auth = useCloudAuth()
  const setup = useMemo(
    () => createBrowserCloudWorkspaceRepositories(import.meta.env),
    [],
  )
  const storage = useMemo(() => getBrowserStorage(), [])
  const [state, setState] = useState<WorkspaceShellState>({
    status: 'loading',
    message: '',
  })
  const [form, setForm] = useState<WorkspaceRequestFormState>(emptyForm)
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
    } catch (error) {
      setState({
        status: 'error',
        message: error instanceof Error ? error.message : 'Unable to send request.',
      })
    }
  }

  function handleSelectWorkspace(workspaceId: string): void {
    setSelectedWorkspaceId(workspaceId)
    writeSelectedWorkspaceId(storage, workspaceId)
  }

  return (
    <WorkspaceShellView
      authEmail={
        auth.state.status === 'signed-in' ? (auth.state.session.user.email ?? '') : ''
      }
      authStatus={mapAuthStatus(auth.state.status)}
      form={form}
      onFormChange={setForm}
      onRefresh={() => {
        void loadWorkspaceAccess()
      }}
      onRequestSubmit={(event) => {
        void handleRequestSubmit(event)
      }}
      onSelectWorkspace={handleSelectWorkspace}
      selectedWorkspaceId={selectedWorkspaceId}
      state={renderedState}
    />
  )
}

export function WorkspaceShellView({
  authEmail,
  authStatus,
  form,
  onFormChange,
  onRefresh,
  onRequestSubmit,
  onSelectWorkspace,
  selectedWorkspaceId,
  state,
}: WorkspaceShellViewProps) {
  const readyState = state.status === 'ready' ? state : null
  const approvedWorkspaces =
    readyState?.snapshot.workspaces.filter(
      (workspace) => workspace.approvalStatus === 'approved',
    ) ?? []
  const hasMaintainerAccess = readyState?.snapshot.platformAdmin ?? false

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
