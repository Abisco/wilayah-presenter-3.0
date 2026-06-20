import { useMemo, useState } from 'react'

import { appConfig } from '@wilayah/config'
import { outputLookKinds } from '@wilayah/domain'
import { buildPresentationFrame, defaultOutputLooks } from '@wilayah/presenter'
import {
  Badge,
  Button,
  LayoutChoice,
  Panel,
  SectionHeading,
  TextField,
} from '@wilayah/ui/components'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  MonitorPlay,
  Plus,
  Radio,
  Search,
  Trash2,
} from 'lucide-react'

import { OutputFrame } from './components'
import {
  usePhaseOneContentLibrary,
  usePresenterHotkeys,
  usePresenterSession,
} from './hooks'
import { getContentSummary, searchPhaseOneContent } from './services/phase-one-content'

const layoutCopy = {
  full: {
    title: 'Full',
    description: 'Dedicated slide for duas, ziyarat, and created sets.',
  },
  'presenter-left': {
    title: 'Presenter left',
    description: 'Text beside the speaker feed when the room needs both.',
  },
  'lower-third': {
    title: 'Lower third',
    description: 'Readable overlay for the live camera feed.',
  },
  'lower-third-left': {
    title: 'Lower left',
    description: 'Compact overlay that keeps faces clear.',
  },
  'transparent-key': {
    title: 'Keyable',
    description: 'Transparent output for OBS-style workflows.',
  },
  'alert-banner': {
    title: 'Alert',
    description: 'Short parking and room announcements.',
  },
} as const

export function PresenterApp() {
  const contentLibrary = usePhaseOneContentLibrary()
  const presenter = usePresenterSession(contentLibrary.items)
  usePresenterHotkeys(presenter)
  const [searchTerm, setSearchTerm] = useState('17:80')
  const searchResults = useMemo(
    () => searchPhaseOneContent(searchTerm, contentLibrary.items),
    [contentLibrary.items, searchTerm],
  )
  const activeFrame = presenter.activeContent
    ? buildPresentationFrame({
        content: presenter.activeContent,
        look: defaultOutputLooks[presenter.state.display.outputLook],
      })
    : null

  return (
    <main className="min-h-svh bg-paper px-4 py-4 text-ink md:px-6 md:py-6">
      <header className="mx-auto flex max-w-[1440px] flex-col gap-4 pb-5 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-semibold text-muted">{appConfig.domains.beta}</p>
          <h1 className="mt-1 text-3xl font-bold leading-none md:text-4xl">
            {appConfig.productName}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2" aria-label="system status">
          <Badge tone="warning">Phase 1</Badge>
          <Badge>Quran only</Badge>
          <Badge tone="success">Local queue</Badge>
          <Button intent="primary" onClick={() => presenter.openOutputWindow()}>
            <MonitorPlay aria-hidden="true" size={18} />
            Output
          </Button>
          <Button onClick={() => presenter.openPresenterWindow()}>
            <Radio aria-hidden="true" size={18} />
            Presenter
          </Button>
        </div>
      </header>

      <section className="mx-auto grid max-w-[1440px] gap-5 xl:grid-cols-[minmax(0,0.92fr)_minmax(520px,1.08fr)]">
        <div className="grid gap-5">
          <Panel tone="soft" aria-label="library search">
            <SectionHeading eyebrow="Library" title="Search" />
            <div className="mt-4">
              <TextField
                label="Find content"
                leading={<Search aria-hidden="true" size={18} />}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Try 17:80 or worthy entrance"
                value={searchTerm}
              />
            </div>

            <div className="mt-4 grid gap-3">
              {searchResults.map((result) => (
                <article
                  className="rounded-panel border border-line bg-surface p-4"
                  key={result.item.id}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-sm font-semibold text-muted">
                        <BookOpen aria-hidden="true" size={16} />
                        Quran
                      </p>
                      <h2 className="mt-1 text-lg font-bold">{result.item.title}</h2>
                      <p className="mt-1 line-clamp-2 text-sm text-muted">
                        {getContentSummary(result.item)}
                      </p>
                    </div>
                    <Button
                      aria-label={`Add ${result.item.title}`}
                      onClick={() => presenter.addContentToQueue(result.item)}
                      size="icon"
                    >
                      <Plus aria-hidden="true" size={18} />
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          </Panel>

          <Panel aria-label="session queue">
            <SectionHeading
              eyebrow="Tonight"
              title="Session Queue"
              action={
                <Badge tone={presenter.state.queue.length ? 'success' : 'neutral'}>
                  {presenter.state.queue.length} queued
                </Badge>
              }
            />

            <div className="mt-4 grid gap-3">
              {presenter.state.queue.length ? (
                presenter.state.queue.map((entry, index) => (
                  <article
                    className="grid grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-3 rounded-panel border border-line bg-surface p-3"
                    key={entry.id}
                  >
                    <button
                      className="text-left text-sm font-bold text-red"
                      onClick={() => presenter.selectEntry(index)}
                      type="button"
                    >
                      {String(index + 1).padStart(2, '0')}
                    </button>
                    <button
                      className="min-w-0 text-left"
                      onClick={() => presenter.selectEntry(index)}
                      type="button"
                    >
                      <span className="block truncate text-base font-bold">
                        {entry.title}
                      </span>
                      <span className="block truncate text-sm text-muted">
                        {entry.sourceLabel}
                      </span>
                    </button>
                    <Button
                      aria-label={`Remove ${entry.title}`}
                      onClick={() => presenter.removeEntry(entry.id)}
                      size="icon"
                    >
                      <Trash2 aria-hidden="true" size={16} />
                    </Button>
                  </article>
                ))
              ) : (
                <p className="rounded-panel border border-dashed border-line bg-surface p-4 text-sm font-semibold text-muted">
                  Search and add the first verse.
                </p>
              )}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Button onClick={() => presenter.previous()}>
                <ArrowLeft aria-hidden="true" size={18} />
                Previous
              </Button>
              <Button intent="primary" onClick={() => presenter.next()}>
                Next
                <ArrowRight aria-hidden="true" size={18} />
              </Button>
            </div>
          </Panel>
        </div>

        <Panel className="min-w-0" aria-label="live output preview">
          <SectionHeading
            action={
              <Badge tone="success">
                <Radio aria-hidden="true" size={14} />
                Preview
              </Badge>
            }
            eyebrow="Output"
            title={presenter.activeContent?.title ?? 'No content selected'}
          />

          <div className="mt-4">
            {activeFrame ? (
              <OutputFrame
                frame={activeFrame}
                display={presenter.state.display}
                busyBackground
              />
            ) : (
              <div className="grid aspect-video place-items-center rounded-panel bg-ink text-surface">
                No content selected
              </div>
            )}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {outputLookKinds.map((kind) => (
              <LayoutChoice
                active={kind === presenter.state.display.outputLook}
                description={layoutCopy[kind].description}
                key={kind}
                meta={
                  defaultOutputLooks[kind].allowTransparentBackground ? 'Keyable' : 'Fill'
                }
                onClick={() => presenter.setOutputLook(kind)}
                title={layoutCopy[kind].title}
              />
            ))}
          </div>

          <div className="mt-4 grid gap-3 rounded-panel border border-line bg-soft p-3 sm:grid-cols-2">
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                checked={presenter.state.display.showArabic}
                onChange={(event) =>
                  presenter.setDisplay({ showArabic: event.target.checked })
                }
                type="checkbox"
              />
              Arabic
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                checked={presenter.state.display.showTranslation}
                onChange={(event) =>
                  presenter.setDisplay({ showTranslation: event.target.checked })
                }
                type="checkbox"
              />
              Translation
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                checked={presenter.state.display.autoResize}
                onChange={(event) =>
                  presenter.setDisplay({ autoResize: event.target.checked })
                }
                type="checkbox"
              />
              Auto resize
            </label>
          </div>
        </Panel>
      </section>
    </main>
  )
}
