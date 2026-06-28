import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'

import type {
  CloudProgramRepository,
  CloudWorkspaceRepository,
} from '@wilayah/data/browser'
import type {
  ContentKind,
  OutputLookKind,
  Program,
  ProgramSection,
  ProgramSectionEntry,
  ProgramSectionKind,
  WorkspaceSummary,
} from '@wilayah/domain'
import { outputLookKinds, programSectionKinds } from '@wilayah/domain'
import { Badge, Button, Panel } from '@wilayah/ui/components'
import { ArrowLeft, CalendarPlus, ListPlus, RefreshCw, Rows3 } from 'lucide-react'

import { getBrowserStorage } from '../../../lib/browser-storage'
import { createBrowserAnalytics, trackProgramCreated } from '../../analytics'
import { useCloudAuth } from '../../auth'
import {
  createBrowserCloudWorkspaceRepositories,
  createNextProgramSortKey,
  createProgramEntryContentRef,
  getDefaultContentKindForEntrySource,
  getProgramEntryContentKindOptions,
  selectWorkspaceId,
  workspaceSelectionStorageKey,
} from '../services'
import type { ProgramEntrySourceType } from '../services'

export type ProgramPrepState =
  | { status: 'signed-out' }
  | { status: 'unconfigured'; errors: readonly string[] }
  | { status: 'loading'; message: string }
  | { status: 'no-workspace' }
  | { status: 'error'; message: string }
  | {
      status: 'ready'
      entriesBySectionId: Readonly<Record<string, readonly ProgramSectionEntry[]>>
      programs: readonly Program[]
      recentMessage?: string
      sections: readonly ProgramSection[]
      selectedProgramId: string
      workspace: WorkspaceSummary
    }

export interface ProgramCreateFormState {
  dateLabel: string
  title: string
}

export interface ProgramSectionFormState {
  kind: ProgramSectionKind
  sortKey: string
  title: string
}

export interface ProgramEntryFormState {
  contentId: string
  contentKind: ContentKind
  note: string
  outputLookOverride: OutputLookKind | ''
  sectionId: string
  sortKey: string
  sourceType: ProgramEntrySourceType
  title: string
}

export interface ProgramPrepViewProps {
  entryForm: ProgramEntryFormState
  onEntryFormChange: (form: ProgramEntryFormState) => void
  onEntrySubmit: (event: FormEvent<HTMLFormElement>) => void
  onProgramFormChange: (form: ProgramCreateFormState) => void
  onProgramSelect: (programId: string) => void
  onProgramSubmit: (event: FormEvent<HTMLFormElement>) => void
  onRefresh: () => void
  onSectionFormChange: (form: ProgramSectionFormState) => void
  onSectionSubmit: (event: FormEvent<HTMLFormElement>) => void
  programForm: ProgramCreateFormState
  sectionForm: ProgramSectionFormState
  state: ProgramPrepState
}

const emptyProgramForm: ProgramCreateFormState = {
  dateLabel: '',
  title: '',
}

const initialSectionForm: ProgramSectionFormState = {
  kind: 'announcements',
  sortKey: '010',
  title: '',
}

const initialEntryForm: ProgramEntryFormState = {
  contentId: '',
  contentKind: getDefaultContentKindForEntrySource('corpus_item'),
  note: '',
  outputLookOverride: '',
  sectionId: '',
  sortKey: '010',
  sourceType: 'corpus_item',
  title: '',
}

export function ProgramPrepPage() {
  const auth = useCloudAuth()
  const analytics = useMemo(() => createBrowserAnalytics(), [])
  const setup = useMemo(
    () => createBrowserCloudWorkspaceRepositories(import.meta.env),
    [],
  )
  const storage = useMemo(() => getBrowserStorage(), [])
  const [state, setState] = useState<ProgramPrepState>({
    status: 'loading',
    message: '',
  })
  const [programForm, setProgramForm] = useState(emptyProgramForm)
  const [sectionForm, setSectionForm] = useState(initialSectionForm)
  const [entryForm, setEntryForm] = useState(initialEntryForm)
  const [selectedProgramId, setSelectedProgramId] = useState('')
  const renderedState = getRenderedProgramState({
    authState: auth.state,
    setupErrors: setup.ok ? [] : setup.errors,
    programState: state,
  })

  useEffect(() => {
    if (auth.state.status === 'signed-in') {
      void loadProgramPrep()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.state.status])

  async function loadProgramPrep(programId = selectedProgramId): Promise<void> {
    if (auth.state.status !== 'signed-in' || !setup.ok) {
      return
    }

    setState({ status: 'loading', message: 'Loading Programs...' })

    try {
      const readyState = await readProgramPrepState({
        programId,
        programRepository: setup.programRepository,
        selectedWorkspaceId: storage?.getItem(workspaceSelectionStorageKey) ?? '',
        userId: auth.state.session.user.id,
        workspaceRepository: setup.workspaceRepository,
      })

      if (readyState.status === 'ready') {
        setSelectedProgramId(readyState.selectedProgramId)
        setSectionForm((current) => ({
          ...current,
          sortKey: createNextProgramSortKey(readyState.sections.length),
        }))
        setEntryForm((current) => ({
          ...current,
          sectionId: current.sectionId || (readyState.sections[0]?.id ?? ''),
          sortKey: createNextProgramSortKey(
            readyState.sections[0]
              ? (readyState.entriesBySectionId[readyState.sections[0].id]?.length ?? 0)
              : 0,
          ),
        }))
      }

      setState(readyState)
    } catch (error) {
      setState({
        status: 'error',
        message: error instanceof Error ? error.message : 'Unable to load Programs.',
      })
    }
  }

  async function handleProgramSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()

    if (
      auth.state.status !== 'signed-in' ||
      !setup.ok ||
      state.status !== 'ready' ||
      !programForm.title.trim()
    ) {
      return
    }

    setState({ status: 'loading', message: 'Creating Program...' })

    try {
      const program = await setup.programRepository.createProgram({
        workspaceId: state.workspace.id,
        title: programForm.title.trim(),
        dateLabel: programForm.dateLabel.trim(),
        createdByUserId: auth.state.session.user.id,
      })

      setProgramForm(emptyProgramForm)
      setSelectedProgramId(program.id)
      void trackProgramCreated(analytics, {
        hasDateLabel: Boolean(program.dateLabel),
        sectionCount: state.sections.length,
      })
      await loadProgramPrep(program.id)
    } catch (error) {
      setState({
        status: 'error',
        message: error instanceof Error ? error.message : 'Unable to create Program.',
      })
    }
  }

  async function handleSectionSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()

    if (!setup.ok || state.status !== 'ready' || !state.selectedProgramId) {
      return
    }

    await runProgramMutation('Adding section...', async () => {
      await setup.programRepository.saveProgramSection({
        programId: state.selectedProgramId,
        kind: sectionForm.kind,
        title: sectionForm.title.trim() || sectionLabel(sectionForm.kind),
        sortKey:
          sectionForm.sortKey.trim() || createNextProgramSortKey(state.sections.length),
      })
      setSectionForm({
        ...initialSectionForm,
        sortKey: createNextProgramSortKey(state.sections.length + 1),
      })
    })
  }

  async function handleEntrySubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()

    if (
      !setup.ok ||
      state.status !== 'ready' ||
      !entryForm.sectionId ||
      !entryForm.contentId.trim() ||
      !entryForm.title.trim()
    ) {
      return
    }

    const currentSectionEntryCount =
      state.entriesBySectionId[entryForm.sectionId]?.length ?? 0

    await runProgramMutation('Adding Program item...', async () => {
      await setup.programRepository.saveProgramSectionEntry({
        sectionId: entryForm.sectionId,
        title: entryForm.title.trim(),
        content: createProgramEntryContentRef({
          contentId: entryForm.contentId.trim(),
          contentKind: entryForm.contentKind,
          sourceType: entryForm.sourceType,
        }),
        sortKey:
          entryForm.sortKey.trim() || createNextProgramSortKey(currentSectionEntryCount),
        note: entryForm.note.trim(),
        ...(entryForm.outputLookOverride
          ? { outputLookOverride: entryForm.outputLookOverride }
          : {}),
      })
      setEntryForm({
        ...initialEntryForm,
        sectionId: entryForm.sectionId,
        sourceType: entryForm.sourceType,
        contentKind: getDefaultContentKindForEntrySource(entryForm.sourceType),
        sortKey: createNextProgramSortKey(currentSectionEntryCount + 1),
      })
    })
  }

  async function runProgramMutation(
    loadingMessage: string,
    action: () => Promise<void>,
  ): Promise<void> {
    if (state.status !== 'ready') {
      return
    }

    setState({ status: 'loading', message: loadingMessage })

    try {
      await action()
      await loadProgramPrep(state.selectedProgramId)
    } catch (error) {
      setState({
        status: 'error',
        message:
          error instanceof Error ? error.message : 'Unable to update this Program.',
      })
    }
  }

  return (
    <ProgramPrepView
      entryForm={entryForm}
      onEntryFormChange={setEntryForm}
      onEntrySubmit={(event) => {
        void handleEntrySubmit(event)
      }}
      onProgramFormChange={setProgramForm}
      onProgramSelect={(programId) => {
        setSelectedProgramId(programId)
        void loadProgramPrep(programId)
      }}
      onProgramSubmit={(event) => {
        void handleProgramSubmit(event)
      }}
      onRefresh={() => {
        void loadProgramPrep()
      }}
      onSectionFormChange={setSectionForm}
      onSectionSubmit={(event) => {
        void handleSectionSubmit(event)
      }}
      programForm={programForm}
      sectionForm={sectionForm}
      state={renderedState}
    />
  )
}

export function ProgramPrepView({
  entryForm,
  onEntryFormChange,
  onEntrySubmit,
  onProgramFormChange,
  onProgramSelect,
  onProgramSubmit,
  onRefresh,
  onSectionFormChange,
  onSectionSubmit,
  programForm,
  sectionForm,
  state,
}: ProgramPrepViewProps) {
  const readyState = state.status === 'ready' ? state : null
  const selectedProgram = readyState?.programs.find(
    (program) => program.id === readyState.selectedProgramId,
  )
  const contentKindOptions = getProgramEntryContentKindOptions(entryForm.sourceType)

  return (
    <main className="min-h-screen bg-soft px-4 py-5 text-ink sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-4">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
              Workspaces
            </p>
            <h1 className="text-2xl font-bold">Programs</h1>
            {readyState ? (
              <p className="mt-1 text-sm font-semibold text-muted">
                {readyState.workspace.name}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => window.location.assign('/workspaces')} size="sm">
              <ArrowLeft aria-hidden="true" size={16} />
              Workspaces
            </Button>
            <Button
              disabled={state.status !== 'ready'}
              onClick={onRefresh}
              size="sm"
              title="Refresh Programs"
            >
              <RefreshCw aria-hidden="true" size={16} />
              Refresh
            </Button>
          </div>
        </header>

        {state.status === 'signed-out' ? (
          <Panel className="p-4">
            <h2 className="text-lg font-bold">Sign in required</h2>
            <p className="mt-2 text-sm text-muted">
              Use the account menu in the operator view to sign in first.
            </p>
          </Panel>
        ) : null}

        {state.status === 'unconfigured' ? (
          <Panel className="border-red/30 bg-red/10 p-4 text-sm font-semibold text-red">
            {state.errors.join(' ')}
          </Panel>
        ) : null}

        {state.status === 'loading' ? (
          <Panel className="p-4 text-sm font-semibold text-muted">
            {state.message || 'Loading Programs...'}
          </Panel>
        ) : null}

        {state.status === 'error' ? (
          <Panel className="border-red/30 bg-red/10 p-4 text-sm font-semibold text-red">
            {state.message}
          </Panel>
        ) : null}

        {state.status === 'no-workspace' ? (
          <Panel className="p-4">
            <h2 className="text-lg font-bold">No selected workspace</h2>
            <p className="mt-2 text-sm text-muted">
              Select an approved workspace before preparing Programs.
            </p>
          </Panel>
        ) : null}

        {readyState ? (
          <section className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
            <div className="grid content-start gap-4">
              <Panel className="p-4">
                <h2 className="flex items-center gap-2 text-lg font-bold">
                  <CalendarPlus aria-hidden="true" size={18} />
                  New Program
                </h2>
                <form className="mt-3 grid gap-3" onSubmit={onProgramSubmit}>
                  <label className="grid gap-1.5">
                    <span className="text-sm font-semibold">Title</span>
                    <input
                      className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                      onChange={(event) =>
                        onProgramFormChange({
                          ...programForm,
                          title: event.target.value,
                        })
                      }
                      value={programForm.title}
                    />
                  </label>
                  <label className="grid gap-1.5">
                    <span className="text-sm font-semibold">Date label</span>
                    <input
                      className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                      onChange={(event) =>
                        onProgramFormChange({
                          ...programForm,
                          dateLabel: event.target.value,
                        })
                      }
                      value={programForm.dateLabel}
                    />
                  </label>
                  <Button
                    disabled={!programForm.title.trim()}
                    intent="primary"
                    type="submit"
                  >
                    <CalendarPlus aria-hidden="true" size={16} />
                    Create Program
                  </Button>
                </form>
              </Panel>

              <Panel className="p-4">
                <h2 className="text-lg font-bold">Program list</h2>
                <div className="mt-3 grid gap-2">
                  {readyState.programs.length > 0 ? (
                    readyState.programs.map((program) => (
                      <button
                        className="rounded-compact border border-line bg-surface p-3 text-left text-sm transition hover:border-saffron"
                        key={program.id}
                        onClick={() => onProgramSelect(program.id)}
                        type="button"
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="font-bold">{program.title}</span>
                          <Badge
                            tone={
                              program.id === readyState.selectedProgramId
                                ? 'success'
                                : 'neutral'
                            }
                          >
                            {program.status}
                          </Badge>
                        </span>
                        {program.dateLabel ? (
                          <span className="mt-1 block text-xs font-semibold text-muted">
                            {program.dateLabel}
                          </span>
                        ) : null}
                      </button>
                    ))
                  ) : (
                    <div className="rounded-compact border border-line bg-surface p-3 text-sm text-muted">
                      No Programs yet.
                    </div>
                  )}
                </div>
              </Panel>
            </div>

            <div className="grid content-start gap-4">
              <Panel className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-lg font-bold">
                    <Rows3 aria-hidden="true" size={18} />
                    Program sections
                  </h2>
                  {selectedProgram ? (
                    <Badge tone="neutral">{selectedProgram.title}</Badge>
                  ) : null}
                </div>

                <form
                  className="mt-3 grid gap-3 md:grid-cols-[160px_minmax(0,1fr)_100px_auto]"
                  onSubmit={onSectionSubmit}
                >
                  <label className="grid gap-1.5">
                    <span className="text-sm font-semibold">Kind</span>
                    <select
                      className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                      onChange={(event) =>
                        onSectionFormChange({
                          ...sectionForm,
                          kind: event.target.value as ProgramSectionKind,
                          title:
                            sectionForm.title ||
                            sectionLabel(event.target.value as ProgramSectionKind),
                        })
                      }
                      value={sectionForm.kind}
                    >
                      {programSectionKinds.map((kind) => (
                        <option key={kind} value={kind}>
                          {sectionLabel(kind)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-1.5">
                    <span className="text-sm font-semibold">Title</span>
                    <input
                      className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                      onChange={(event) =>
                        onSectionFormChange({
                          ...sectionForm,
                          title: event.target.value,
                        })
                      }
                      value={sectionForm.title}
                    />
                  </label>
                  <label className="grid gap-1.5">
                    <span className="text-sm font-semibold">Sort</span>
                    <input
                      className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                      onChange={(event) =>
                        onSectionFormChange({
                          ...sectionForm,
                          sortKey: event.target.value,
                        })
                      }
                      value={sectionForm.sortKey}
                    />
                  </label>
                  <div className="flex items-end">
                    <Button disabled={!readyState.selectedProgramId} type="submit">
                      <ListPlus aria-hidden="true" size={16} />
                      Add
                    </Button>
                  </div>
                </form>
              </Panel>

              {readyState.sections.length > 0 ? (
                <section className="grid gap-3">
                  {readyState.sections.map((section) => (
                    <article
                      className="rounded-panel border border-line bg-surface p-4"
                      key={section.id}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="font-bold">{section.title}</h3>
                          <p className="mt-1 text-xs font-semibold text-muted">
                            {sectionLabel(section.kind)} · {section.sortKey}
                          </p>
                        </div>
                        <Badge tone="neutral">
                          {readyState.entriesBySectionId[section.id]?.length ?? 0}
                        </Badge>
                      </div>
                      <div className="mt-3 grid gap-2">
                        {(readyState.entriesBySectionId[section.id] ?? []).map(
                          (entry) => (
                            <div
                              className="rounded-compact border border-line bg-soft p-3 text-sm"
                              key={entry.id}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold">{entry.title}</span>
                                <span className="text-xs font-semibold text-muted">
                                  {entry.sortKey}
                                </span>
                              </div>
                              <p className="mt-1 text-xs font-semibold text-muted">
                                {formatEntryContentRef(entry.content)}
                              </p>
                            </div>
                          ),
                        )}
                      </div>
                    </article>
                  ))}
                </section>
              ) : (
                <Panel className="p-4 text-sm text-muted">No sections yet.</Panel>
              )}

              <Panel className="p-4">
                <h2 className="text-lg font-bold">Add existing content</h2>
                <form className="mt-3 grid gap-3" onSubmit={onEntrySubmit}>
                  <div className="grid gap-3 md:grid-cols-3">
                    <label className="grid gap-1.5">
                      <span className="text-sm font-semibold">Section</span>
                      <select
                        className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                        onChange={(event) =>
                          onEntryFormChange({
                            ...entryForm,
                            sectionId: event.target.value,
                          })
                        }
                        value={entryForm.sectionId}
                      >
                        <option value="">Select section</option>
                        {readyState.sections.map((section) => (
                          <option key={section.id} value={section.id}>
                            {section.title}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="grid gap-1.5">
                      <span className="text-sm font-semibold">Source</span>
                      <select
                        className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                        onChange={(event) => {
                          const sourceType = event.target.value as ProgramEntrySourceType

                          onEntryFormChange({
                            ...entryForm,
                            sourceType,
                            contentKind: getDefaultContentKindForEntrySource(sourceType),
                          })
                        }}
                        value={entryForm.sourceType}
                      >
                        <option value="corpus_item">Corpus item</option>
                        <option value="saved_announcement">Saved announcement</option>
                        <option value="saved_recitation_set">Saved recitation set</option>
                      </select>
                    </label>
                    <label className="grid gap-1.5">
                      <span className="text-sm font-semibold">Kind</span>
                      <select
                        className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                        onChange={(event) =>
                          onEntryFormChange({
                            ...entryForm,
                            contentKind: event.target.value as ContentKind,
                          })
                        }
                        value={entryForm.contentKind}
                      >
                        {contentKindOptions.map((kind) => (
                          <option key={kind} value={kind}>
                            {contentKindLabel(kind)}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_100px]">
                    <label className="grid gap-1.5">
                      <span className="text-sm font-semibold">Title</span>
                      <input
                        className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                        onChange={(event) =>
                          onEntryFormChange({
                            ...entryForm,
                            title: event.target.value,
                          })
                        }
                        value={entryForm.title}
                      />
                    </label>
                    <label className="grid gap-1.5">
                      <span className="text-sm font-semibold">Content ID</span>
                      <input
                        className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                        onChange={(event) =>
                          onEntryFormChange({
                            ...entryForm,
                            contentId: event.target.value,
                          })
                        }
                        value={entryForm.contentId}
                      />
                    </label>
                    <label className="grid gap-1.5">
                      <span className="text-sm font-semibold">Sort</span>
                      <input
                        className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                        onChange={(event) =>
                          onEntryFormChange({
                            ...entryForm,
                            sortKey: event.target.value,
                          })
                        }
                        value={entryForm.sortKey}
                      />
                    </label>
                  </div>

                  <div className="grid gap-3 md:grid-cols-[180px_minmax(0,1fr)]">
                    <label className="grid gap-1.5">
                      <span className="text-sm font-semibold">Output look</span>
                      <select
                        className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                        onChange={(event) =>
                          onEntryFormChange({
                            ...entryForm,
                            outputLookOverride: event.target.value as OutputLookKind | '',
                          })
                        }
                        value={entryForm.outputLookOverride}
                      >
                        <option value="">Default</option>
                        {outputLookKinds.map((kind) => (
                          <option key={kind} value={kind}>
                            {contentKindLabel(kind)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="grid gap-1.5">
                      <span className="text-sm font-semibold">Note</span>
                      <input
                        className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                        onChange={(event) =>
                          onEntryFormChange({
                            ...entryForm,
                            note: event.target.value,
                          })
                        }
                        value={entryForm.note}
                      />
                    </label>
                  </div>

                  <Button
                    disabled={
                      !entryForm.sectionId ||
                      !entryForm.title.trim() ||
                      !entryForm.contentId.trim()
                    }
                    intent="primary"
                    type="submit"
                  >
                    <ListPlus aria-hidden="true" size={16} />
                    Add to Program
                  </Button>
                </form>
              </Panel>
            </div>
          </section>
        ) : null}
      </div>
    </main>
  )
}

async function readProgramPrepState({
  programId,
  programRepository,
  selectedWorkspaceId,
  userId,
  workspaceRepository,
}: {
  programId: string
  programRepository: CloudProgramRepository
  selectedWorkspaceId: string
  userId: string
  workspaceRepository: CloudWorkspaceRepository
}): Promise<ProgramPrepState> {
  const snapshot = await workspaceRepository.getAccessSnapshot(userId)
  const workspaceId = selectWorkspaceId(snapshot.workspaces, selectedWorkspaceId)
  const workspace = snapshot.workspaces.find((item) => item.id === workspaceId)

  if (!workspace) {
    return { status: 'no-workspace' }
  }

  const programs = await programRepository.listPrograms(workspace.id)
  const selectedProgramId =
    programId && programs.some((program) => program.id === programId)
      ? programId
      : (programs[0]?.id ?? '')
  const { entriesBySectionId, sections } = selectedProgramId
    ? await readProgramStructure(programRepository, selectedProgramId)
    : { entriesBySectionId: {}, sections: [] }

  return {
    status: 'ready',
    entriesBySectionId,
    programs,
    sections,
    selectedProgramId,
    workspace,
  }
}

async function readProgramStructure(
  repository: CloudProgramRepository,
  programId: string,
): Promise<{
  entriesBySectionId: Readonly<Record<string, readonly ProgramSectionEntry[]>>
  sections: readonly ProgramSection[]
}> {
  const sections = await repository.listProgramSections(programId)
  const entryPairs = await Promise.all(
    sections.map(
      async (section) =>
        [section.id, await repository.listProgramSectionEntries(section.id)] as const,
    ),
  )
  const entriesBySectionId: Record<string, readonly ProgramSectionEntry[]> = {}

  for (const [sectionId, entries] of entryPairs) {
    entriesBySectionId[sectionId] = entries
  }

  return {
    sections,
    entriesBySectionId,
  }
}

function getRenderedProgramState({
  authState,
  programState,
  setupErrors,
}: {
  authState: ReturnType<typeof useCloudAuth>['state']
  programState: ProgramPrepState
  setupErrors: readonly string[]
}): ProgramPrepState {
  if (authState.status === 'signed-in') {
    return setupErrors.length > 0
      ? { status: 'unconfigured', errors: setupErrors }
      : programState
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

function sectionLabel(kind: ProgramSectionKind): string {
  return contentKindLabel(kind)
}

function contentKindLabel(kind: string): string {
  return kind
    .split(/[_-]/g)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function formatEntryContentRef(content: ProgramSectionEntry['content']): string {
  if (content.type === 'corpus_item') {
    return `Corpus: ${content.corpusItemId}`
  }

  if (content.type === 'saved_announcement') {
    return `Announcement: ${content.savedAnnouncementId}`
  }

  return `Recitation: ${content.savedRecitationSetId}`
}
