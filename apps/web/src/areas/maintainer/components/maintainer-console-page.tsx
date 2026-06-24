import { useEffect, useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'

import { Button, Panel } from '@wilayah/ui/components'
import { Database, RefreshCw, Search } from 'lucide-react'

import { getBrowserStorage } from '../../../lib/browser-storage'
import { readLocalFeedbackReports } from '../../feedback'
import type { FeedbackReport } from '../../feedback'
import {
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

export interface MaintainerConsoleViewProps {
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
  const setup = useMemo(
    () => createBrowserMaintainerCorpusRepository(import.meta.env),
    [],
  )
  const storage = useMemo(() => getBrowserStorage(), [])
  const [filters, setFilters] = useState<MaintainerConsoleFilters>(initialFilters)
  const [state, setState] = useState<MaintainerConsoleState>({
    status: 'loading',
    message: 'Loading corpus diagnostics...',
  })
  const localFeedbackReports = useMemo(
    () => (storage ? readLocalFeedbackReports(storage) : []),
    [storage],
  )

  useEffect(() => {
    void loadConsole()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function loadConsole(nextFilters = filters): Promise<void> {
    if (!setup.ok) {
      setState({
        status: 'error',
        messages: setup.errors,
      })
      return
    }

    setState({
      status: 'loading',
      message: 'Loading corpus diagnostics...',
    })

    try {
      const [overview, items] = await Promise.all([
        setup.repository.getOverview(),
        setup.repository.search(filtersToSearchInput(nextFilters)),
      ])

      setState({
        status: 'ready',
        overview,
        items,
      })
    } catch (error) {
      setState({
        status: 'error',
        messages: [
          error instanceof Error
            ? error.message
            : 'Unable to load maintainer diagnostics.',
        ],
      })
    }
  }

  return (
    <MaintainerConsoleView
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
            <h1 className="text-2xl font-bold">Corpus console</h1>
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
          <MetricBlock label="Feedback local" value={localFeedbackReports.length} />
        </section>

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
          <Panel className="p-4 text-sm font-semibold text-muted">{state.message}</Panel>
        ) : null}

        {state.status === 'ready' ? <CorpusResultsTable items={state.items} /> : null}

        <Panel className="p-4">
          <div className="flex items-center gap-2">
            <Database aria-hidden="true" size={17} />
            <h2 className="text-lg font-bold">Feedback</h2>
          </div>
          <p className="mt-2 text-sm text-muted">
            Backend feedback remains write-only from browser clients. Local fallback
            reports on this device are shown here.
          </p>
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
      </div>
    </main>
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
