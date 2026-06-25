import { useEffect, useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'

import type { CloudWorkspaceAccessRequest } from '@wilayah/data/browser'
import type { AuditEvent } from '@wilayah/domain'
import { Button, Panel } from '@wilayah/ui/components'
import { Database, RefreshCw, Search } from 'lucide-react'

import { getBrowserStorage } from '../../../lib/browser-storage'
import { useCloudAuth } from '../../auth'
import { readLocalFeedbackReports } from '../../feedback'
import type { FeedbackReport } from '../../feedback'
import { createBrowserCloudWorkspaceRepositories } from '../../workspaces'
import {
  createBrowserAdminFeedbackRepository,
  type AdminFeedbackReport,
  createBrowserMaintainerCorpusRepository,
  type MaintainerCorpusItemPreview,
  type MaintainerCorpusOverview,
  type MaintainerCorpusSearchInput,
} from '../services'

export interface MaintainerConsoleFilters {
  moderationState: string
  sourceKind: string
  term: string
  workKind: string
}

export type MaintainerConsoleState =
  | {
      status: 'loading'
      message: string
    }
  | {
      status: 'ready'
      items: readonly MaintainerCorpusItemPreview[]
      overview: MaintainerCorpusOverview
    }
  | {
      status: 'error'
      messages: readonly string[]
    }

export type MaintainerAdminState =
  | {
      status: 'signed-out'
    }
  | {
      status: 'loading'
      message: string
    }
  | {
      status: 'denied'
      message: string
    }
  | {
      status: 'ready'
      auditEvents: readonly AuditEvent[]
      backendFeedbackReports: readonly AdminFeedbackReport[]
      workspaceRequests: readonly CloudWorkspaceAccessRequest[]
    }
  | {
      status: 'error'
      messages: readonly string[]
    }

export interface MaintainerConsoleViewProps {
  adminState: MaintainerAdminState
  filters: MaintainerConsoleFilters
  localFeedbackReports: readonly FeedbackReport[]
  onFiltersChange: (filters: MaintainerConsoleFilters) => void
  onRefresh: () => void
  onSubmit: () => void
  state: MaintainerConsoleState
}

const initialFilters: MaintainerConsoleFilters = {
  moderationState: 'approved_public',
  sourceKind: 'all',
  term: '',
  workKind: 'all',
}

export function MaintainerConsolePage() {
  const auth = useCloudAuth()
  const corpusSetup = useMemo(
    () => createBrowserMaintainerCorpusRepository(import.meta.env),
    [],
  )
  const feedbackSetup = useMemo(
    () => createBrowserAdminFeedbackRepository(import.meta.env),
    [],
  )
  const workspaceSetup = useMemo(
    () => createBrowserCloudWorkspaceRepositories(import.meta.env),
    [],
  )
  const storage = useMemo(() => getBrowserStorage(), [])
  const [filters, setFilters] = useState<MaintainerConsoleFilters>(initialFilters)
  const [state, setState] = useState<MaintainerConsoleState>({
    status: 'loading',
    message: 'Checking platform admin access...',
  })
  const [adminState, setAdminState] = useState<MaintainerAdminState>({
    status: 'loading',
    message: 'Checking platform admin access...',
  })
  const localFeedbackReports = useMemo(
    () => (storage ? readLocalFeedbackReports(storage) : []),
    [storage],
  )
  const renderedAdminState = getRenderedAdminState({
    adminState,
    authState: auth.state,
    setupErrors: [
      ...(corpusSetup.ok ? [] : corpusSetup.errors),
      ...(feedbackSetup.ok ? [] : feedbackSetup.errors),
      ...(workspaceSetup.ok ? [] : workspaceSetup.errors),
    ],
  })

  useEffect(() => {
    if (auth.state.status === 'signed-in') {
      void loadConsole()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.state.status])

  async function loadConsole(nextFilters = filters): Promise<void> {
    if (auth.state.status !== 'signed-in') {
      return
    }

    if (!corpusSetup.ok || !feedbackSetup.ok || !workspaceSetup.ok) {
      const messages = [
        ...(corpusSetup.ok ? [] : corpusSetup.errors),
        ...(feedbackSetup.ok ? [] : feedbackSetup.errors),
        ...(workspaceSetup.ok ? [] : workspaceSetup.errors),
      ]

      setState({
        status: 'error',
        messages,
      })
      setAdminState({
        status: 'error',
        messages,
      })
      return
    }

    setState({
      status: 'loading',
      message: 'Loading platform console...',
    })
    setAdminState({
      status: 'loading',
      message: 'Loading platform console...',
    })

    try {
      const access = await workspaceSetup.workspaceRepository.getAccessSnapshot(
        auth.state.session.user.id,
      )

      if (!access.platformAdmin) {
        setAdminState({
          status: 'denied',
          message: 'This account does not have a platform admin grant.',
        })
        setState({
          status: 'error',
          messages: ['Platform admin access is required.'],
        })
        return
      }

      const [overview, items, workspaceRequests, backendFeedbackReports, auditEvents] =
        await Promise.all([
          corpusSetup.repository.getOverview(),
          corpusSetup.repository.search(filtersToSearchInput(nextFilters)),
          workspaceSetup.workspaceRepository.listWorkspaceAccessRequests({
            status: 'all',
            limit: 25,
          }),
          feedbackSetup.repository.listReports({ status: 'all', limit: 25 }),
          workspaceSetup.auditEventRepository.listEvents({ limit: 25 }),
        ])

      setState({
        status: 'ready',
        overview,
        items,
      })
      setAdminState({
        status: 'ready',
        auditEvents,
        backendFeedbackReports,
        workspaceRequests,
      })
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to load maintainer diagnostics.'

      setState({
        status: 'error',
        messages: [message],
      })
      setAdminState({
        status: 'error',
        messages: [message],
      })
    }
  }

  return (
    <MaintainerConsoleView
      adminState={renderedAdminState}
      filters={filters}
      localFeedbackReports={localFeedbackReports}
      onFiltersChange={setFilters}
      onRefresh={() => {
        void loadConsole()
      }}
      onSubmit={() => {
        void loadConsole(filters)
      }}
      state={state}
    />
  )
}

export function MaintainerConsoleView({
  adminState,
  filters,
  localFeedbackReports,
  onFiltersChange,
  onRefresh,
  onSubmit,
  state,
}: MaintainerConsoleViewProps) {
  const overview = state.status === 'ready' ? state.overview : null

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    onSubmit()
  }

  return (
    <main className="min-h-screen bg-soft px-4 py-5 text-ink sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-4">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
              Maintainer
            </p>
            <h1 className="text-2xl font-bold">Platform console</h1>
          </div>
          <Button onClick={onRefresh} size="sm">
            <RefreshCw aria-hidden="true" size={16} />
            Refresh
          </Button>
        </header>

        <section className="grid gap-3 md:grid-cols-4">
          <MetricBlock label="Rows" value={overview?.totalRows ?? '...'} />
          <MetricBlock label="Works" value={overview?.workKindCounts.length ?? '...'} />
          <MetricBlock
            label="Sources"
            value={overview?.sourceKindCounts.length ?? '...'}
          />
          <MetricBlock
            label="Workspace requests"
            value={
              adminState.status === 'ready' ? adminState.workspaceRequests.length : '...'
            }
          />
        </section>

        {adminState.status === 'signed-out' ? (
          <Panel className="p-4">
            <h2 className="text-lg font-bold">Sign in required</h2>
            <p className="mt-2 text-sm text-muted">
              Use the account menu in the operator view to sign in first.
            </p>
          </Panel>
        ) : null}

        {adminState.status === 'denied' ? (
          <Panel className="border-red/30 bg-red/10 p-4 text-sm font-semibold text-red">
            {adminState.message}
          </Panel>
        ) : null}

        {adminState.status === 'error' ? (
          <Panel className="border-red/30 bg-red/10 p-4 text-red">
            <h2 className="font-bold">Could not load platform admin data</h2>
            <ul className="mt-2 list-disc pl-5 text-sm">
              {adminState.messages.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          </Panel>
        ) : null}

        {adminState.status === 'loading' ? (
          <Panel className="p-4 text-sm font-semibold text-muted">
            {adminState.message}
          </Panel>
        ) : null}

        {adminState.status === 'ready' ? (
          <>
            <Panel className="p-4">
              <form
                className="grid gap-3 lg:grid-cols-[1fr_180px_180px_180px_auto]"
                onSubmit={handleSubmit}
              >
                <label className="grid gap-2">
                  <span className="text-sm font-semibold">Search</span>
                  <input
                    className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                    onChange={(event) =>
                      onFiltersChange({ ...filters, term: event.target.value })
                    }
                    placeholder="Title, reference, source, or text"
                    value={filters.term}
                  />
                </label>
                <FilterSelect
                  label="Work"
                  onChange={(workKind) => onFiltersChange({ ...filters, workKind })}
                  options={overview?.workKindCounts.map((count) => count.id) ?? []}
                  value={filters.workKind}
                />
                <FilterSelect
                  label="Source"
                  onChange={(sourceKind) => onFiltersChange({ ...filters, sourceKind })}
                  options={overview?.sourceKindCounts.map((count) => count.id) ?? []}
                  value={filters.sourceKind}
                />
                <FilterSelect
                  label="State"
                  onChange={(moderationState) =>
                    onFiltersChange({ ...filters, moderationState })
                  }
                  options={
                    overview?.moderationStateCounts.map((count) => count.id) ?? [
                      'approved_public',
                    ]
                  }
                  value={filters.moderationState}
                />
                <div className="flex items-end">
                  <Button intent="primary" type="submit">
                    <Search aria-hidden="true" size={16} />
                    Search
                  </Button>
                </div>
              </form>
            </Panel>

            {state.status === 'error' ? (
              <Panel className="border-red/30 bg-red/10 p-4 text-red">
                <h2 className="font-bold">Could not load maintainer data</h2>
                <ul className="mt-2 list-disc pl-5 text-sm">
                  {state.messages.map((message) => (
                    <li key={message}>{message}</li>
                  ))}
                </ul>
              </Panel>
            ) : null}

            {state.status === 'loading' ? (
              <Panel className="p-4 text-sm font-semibold text-muted">
                {state.message}
              </Panel>
            ) : null}

            {state.status === 'ready' ? <CorpusResultsTable items={state.items} /> : null}

            <PlatformAdminSections adminState={adminState} />

            <Panel className="p-4">
              <div className="flex items-center gap-2">
                <Database aria-hidden="true" size={17} />
                <h2 className="text-lg font-bold">Local fallback feedback</h2>
              </div>
              {localFeedbackReports.length > 0 ? (
                <div className="mt-3 grid gap-2">
                  {localFeedbackReports.slice(0, 5).map((report) => (
                    <article
                      className="rounded-compact border border-line bg-surface p-3"
                      key={report.id}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold">{report.kind}</h3>
                        <span className="text-xs font-semibold text-muted">
                          {report.createdAtIso}
                        </span>
                      </div>
                      <p className="mt-2 text-sm">{report.message}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-muted">No local fallback reports.</p>
              )}
            </Panel>
          </>
        ) : null}
      </div>
    </main>
  )
}

function PlatformAdminSections({
  adminState,
}: {
  adminState: Extract<MaintainerAdminState, { status: 'ready' }>
}) {
  return (
    <section className="grid gap-4 lg:grid-cols-3">
      <Panel className="p-4">
        <h2 className="text-lg font-bold">Workspace requests</h2>
        <div className="mt-3 grid gap-2">
          {adminState.workspaceRequests.length > 0 ? (
            adminState.workspaceRequests.map((request) => (
              <article
                className="rounded-compact border border-line bg-surface p-3 text-sm"
                key={request.id}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold">{request.requestedWorkspaceName}</h3>
                  <span className="text-xs font-semibold text-muted">
                    {request.status}
                  </span>
                </div>
                {request.contact ? (
                  <p className="mt-1 text-xs font-semibold text-muted">
                    {request.contact}
                  </p>
                ) : null}
                {request.message ? <p className="mt-2">{request.message}</p> : null}
              </article>
            ))
          ) : (
            <p className="text-sm text-muted">No workspace requests.</p>
          )}
        </div>
      </Panel>

      <Panel className="p-4">
        <h2 className="text-lg font-bold">Backend feedback</h2>
        <div className="mt-3 grid gap-2">
          {adminState.backendFeedbackReports.length > 0 ? (
            adminState.backendFeedbackReports.map((report) => (
              <article
                className="rounded-compact border border-line bg-surface p-3 text-sm"
                key={report.id}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold">{report.kind}</h3>
                  <span className="text-xs font-semibold text-muted">
                    {report.status}
                  </span>
                </div>
                <p className="mt-2">{report.message}</p>
                {report.contact ? (
                  <p className="mt-2 text-xs font-semibold text-muted">
                    {report.contact}
                  </p>
                ) : null}
              </article>
            ))
          ) : (
            <p className="text-sm text-muted">No backend feedback reports.</p>
          )}
        </div>
      </Panel>

      <Panel className="p-4">
        <h2 className="text-lg font-bold">Audit events</h2>
        <div className="mt-3 grid gap-2">
          {adminState.auditEvents.length > 0 ? (
            adminState.auditEvents.map((event) => (
              <article
                className="rounded-compact border border-line bg-surface p-3 text-sm"
                key={event.id}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold">{event.kind}</h3>
                  <span className="text-xs font-semibold text-muted">
                    {event.target.type}
                  </span>
                </div>
                <p className="mt-1 text-xs font-semibold text-muted">{event.target.id}</p>
                {event.reason ? <p className="mt-2">{event.reason}</p> : null}
              </article>
            ))
          ) : (
            <p className="text-sm text-muted">No audit events.</p>
          )}
        </div>
      </Panel>
    </section>
  )
}

function MetricBlock({ label, value }: { label: string; value: number | string }) {
  return (
    <Panel className="p-4">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </Panel>
  )
}

function FilterSelect({
  label,
  onChange,
  options,
  value,
}: {
  label: string
  onChange: (value: string) => void
  options: readonly string[]
  value: string
}) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-semibold">{label}</span>
      <select
        className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        <option value="all">All</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  )
}

function CorpusResultsTable({
  items,
}: {
  items: readonly MaintainerCorpusItemPreview[]
}) {
  return (
    <Panel className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse text-left text-sm">
          <thead className="border-b border-line bg-surface">
            <tr>
              <TableHeader>Work</TableHeader>
              <TableHeader>Reference</TableHeader>
              <TableHeader>Kind</TableHeader>
              <TableHeader>Source</TableHeader>
              <TableHeader>State</TableHeader>
              <TableHeader>Preview</TableHeader>
            </tr>
          </thead>
          <tbody>
            {items.length > 0 ? (
              items.map((item) => (
                <tr className="border-b border-line align-top" key={item.id}>
                  <TableCell>
                    <p className="font-bold">{item.workTitle}</p>
                    <p className="mt-1 text-xs text-muted">{item.id}</p>
                  </TableCell>
                  <TableCell>{item.referenceLabel}</TableCell>
                  <TableCell>{item.workKind}</TableCell>
                  <TableCell>{item.sourceKind}</TableCell>
                  <TableCell>{item.moderationState}</TableCell>
                  <TableCell>
                    <p className="max-w-xl text-sm">{item.textPreview}</p>
                    <details className="mt-2">
                      <summary className="cursor-pointer text-xs font-bold uppercase tracking-[0.12em] text-muted">
                        Payload
                      </summary>
                      <pre className="mt-2 max-h-64 overflow-auto rounded-compact bg-ink p-3 text-xs text-surface">
                        {item.payloadPreview}
                      </pre>
                    </details>
                  </TableCell>
                </tr>
              ))
            ) : (
              <tr>
                <td className="p-4 text-muted" colSpan={6}>
                  No corpus rows matched.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}

function TableHeader({ children }: { children: ReactNode }) {
  return <th className="px-3 py-2 text-xs uppercase tracking-[0.12em]">{children}</th>
}

function TableCell({ children }: { children: ReactNode }) {
  return <td className="px-3 py-3">{children}</td>
}

function filtersToSearchInput(
  filters: MaintainerConsoleFilters,
): MaintainerCorpusSearchInput {
  type ModerationFilter = Exclude<
    MaintainerCorpusSearchInput['moderationState'],
    undefined
  >
  type SourceFilter = Exclude<MaintainerCorpusSearchInput['sourceKind'], undefined>
  type WorkFilter = Exclude<MaintainerCorpusSearchInput['workKind'], undefined>

  const input: MaintainerCorpusSearchInput = {
    limit: 50,
    term: filters.term,
  }

  if (filters.moderationState) {
    input.moderationState = filters.moderationState as ModerationFilter
  }

  if (filters.sourceKind) {
    input.sourceKind = filters.sourceKind as SourceFilter
  }

  if (filters.workKind) {
    input.workKind = filters.workKind as WorkFilter
  }

  return input
}

function getRenderedAdminState({
  adminState,
  authState,
  setupErrors,
}: {
  adminState: MaintainerAdminState
  authState: ReturnType<typeof useCloudAuth>['state']
  setupErrors: readonly string[]
}): MaintainerAdminState {
  if (authState.status === 'signed-in') {
    return setupErrors.length > 0
      ? { status: 'error', messages: setupErrors }
      : adminState
  }

  if (authState.status === 'signed-out') {
    return { status: 'signed-out' }
  }

  if (authState.status === 'unconfigured') {
    return { status: 'error', messages: authState.errors }
  }

  if (authState.status === 'error') {
    return { status: 'error', messages: [authState.message] }
  }

  return { status: 'loading', message: 'Checking platform admin access...' }
}
