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

    setState({ status: 'loading', message: 'Loading workspaces...' })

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
        message: error instanceof Error ? error.message : 'Unable to load workspaces.',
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
        message:
          error instanceof Error ? error.message : 'Unable to submit workspace request.',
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

  return (
    <main className="min-h-screen bg-soft px-4 py-5 text-ink sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-6xl gap-4">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
              Account
            </p>
            <h1 className="text-2xl font-bold">Workspaces</h1>
            {authEmail ? (
              <p className="mt-1 text-sm font-semibold text-muted">{authEmail}</p>
            ) : null}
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
              title="Refresh workspaces"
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
            {state.message || 'Loading workspaces...'}
          </Panel>
        ) : null}

        {state.status === 'error' ? (
          <Panel className="border-red/30 bg-red/10 p-4 text-sm font-semibold text-red">
            {state.message}
          </Panel>
        ) : null}

        {readyState ? (
          <>
            <section className="grid gap-3 md:grid-cols-3">
              <MetricBlock label="Approved" value={approvedWorkspaces.length} />
              <MetricBlock
                label="Memberships"
                value={readyState.snapshot.memberships.length}
              />
              <MetricBlock
                label="Platform admin"
                value={readyState.snapshot.platformAdmin ? 'Yes' : 'No'}
              />
            </section>

            <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
              <Panel className="p-4">
                <div className="flex items-center gap-2">
                  <Building2 aria-hidden="true" size={18} />
                  <h2 className="text-lg font-bold">Available workspaces</h2>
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
                      No approved workspaces yet.
                    </div>
                  )}
                </div>
              </Panel>

              <Panel className="p-4">
                <h2 className="text-lg font-bold">Request workspace access</h2>
                <form className="mt-3 grid gap-3" onSubmit={onRequestSubmit}>
                  <label className="grid gap-1.5">
                    <span className="text-sm font-semibold">Workspace name</span>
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
                    <span className="text-sm font-semibold">Contact</span>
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
                    <span className="text-sm font-semibold">Message</span>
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
                    Submit request
                  </Button>
                </form>
                {readyState.recentRequest ? (
                  <p className="mt-3 rounded-compact border border-green/30 bg-green/10 p-3 text-sm font-semibold text-green">
                    Request received: {readyState.recentRequest.requestedWorkspaceName}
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
        <Badge tone={approved ? 'success' : 'neutral'}>{workspace.approvalStatus}</Badge>
      </div>
      <div className="mt-3 flex justify-end">
        <Button
          disabled={!approved}
          intent={selected ? 'primary' : 'secondary'}
          onClick={() => onSelectWorkspace(workspace.id)}
          size="sm"
        >
          {selected ? <CheckCircle2 aria-hidden="true" size={16} /> : null}
          {selected ? 'Selected' : 'Select'}
        </Button>
      </div>
    </article>
  )
}

function MetricBlock({ label, value }: { label: string; value: number | string }) {
  return (
    <Panel className="p-4">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">{label}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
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
