import { useEffect, useState } from 'react'

import { BudgetPanel } from './budget-panel'
import { ActionRow, SelectedCard, Stage, StatusRow, WarningSlot } from './centre'
import { buildCorpus, type Corpus, type QuranData } from './corpus'
import { DisplayPanel, type MoreMode } from './display-panel'
import { InventoryView } from './inventory'
import { LibraryD } from './library'
import { useConsoleModelD, type MonitorMode, type OutputResolution } from './model'
import { QueuePanel } from './queue-panel'
import { Kbd, Modal } from './ui'

let corpusPromise: Promise<Corpus> | null = null

function loadCorpus(): Promise<Corpus> {
  corpusPromise ??= Promise.all([
    import('./corpus-data.generated'),
    fetch('/data/quran-full-data.json').then(
      (response) => response.json() as Promise<QuranData>,
    ),
  ]).then(([data, quran]) => buildCorpus(quran, data.rawCorpus))

  return corpusPromise
}

export interface VariantDProps {
  monitors: MonitorMode
  resolution: OutputResolution
  theme: 'light' | 'dark'
  onTheme: (next: 'light' | 'dark') => void
  more: MoreMode
  view: 'console' | 'inventory'
  budget: boolean
}

export function VariantD(props: VariantDProps) {
  const [corpus, setCorpus] = useState<Corpus | null>(null)

  useEffect(() => {
    void loadCorpus().then(setCorpus)
  }, [])

  if (props.view === 'inventory') {
    return <InventoryView />
  }

  return corpus ? (
    <ConsoleD {...props} corpus={corpus} />
  ) : (
    <p className="p-6 text-sm text-muted">
      Loading the local corpus (Quran, hadith, duas)…
    </p>
  )
}

function ConsoleD({
  corpus,
  monitors,
  resolution,
  theme,
  onTheme,
  more,
  budget,
}: VariantDProps & { corpus: Corpus }) {
  const model = useConsoleModelD(corpus, monitors)

  return (
    <div id="console-root" className="flex min-h-dvh flex-col bg-paper text-ink lg:h-dvh">
      <TopBar theme={theme} onTheme={onTheme} budget={budget} />
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] gap-3 p-3 lg:grid-cols-[minmax(280px,330px)_minmax(0,1fr)_minmax(250px,290px)]">
        <div className="flex h-[30rem] min-h-0 flex-col lg:h-auto [&>section]:flex-1">
          <LibraryD model={model} />
        </div>
        <main
          data-column="stage"
          className="flex min-h-0 min-w-0 flex-col gap-2 lg:overflow-hidden"
        >
          <StatusRow model={model} />
          <Stage model={model} resolution={resolution} />
          <ActionRow model={model} />
          <WarningSlot model={model} />
          <div className="flex h-44 min-h-0 flex-col lg:h-auto lg:flex-1">
            <SelectedCard model={model} resolution={resolution} />
          </div>
        </main>
        <aside
          data-column="right"
          className="flex min-h-0 flex-col gap-3 lg:overflow-y-auto"
        >
          <DisplayPanel model={model} more={more} />
          <div className="flex min-h-48 flex-1 flex-col [&>section]:flex-1">
            <QueuePanel model={model} />
          </div>
        </aside>
      </div>
      <p className="shrink-0 px-4 pb-1 text-xs text-muted">
        <Kbd>←</Kbd> <Kbd>→</Kbd> step · <Kbd>Enter</Kbd> present · <Kbd>B</Kbd> blank ·{' '}
        <Kbd>Shift+Enter</Kbd> add · <Kbd>Alt+1</Kbd>–<Kbd>4</Kbd> tab ·{' '}
        <Kbd>Alt+Q/W/E/R</Kbd> sizes
      </p>
    </div>
  )
}

function TopBar({
  theme,
  onTheme,
  budget,
}: {
  theme: 'light' | 'dark'
  onTheme: (next: 'light' | 'dark') => void
  budget: boolean
}) {
  const [help, setHelp] = useState(false)
  const quiet =
    'rounded-compact px-2 py-1 text-xs text-muted hover:bg-soft hover:text-ink'

  return (
    <header className="flex h-10 shrink-0 items-center justify-end gap-1 border-b border-line px-3">
      <span className="mr-auto whitespace-nowrap text-sm font-semibold text-muted max-sm:hidden">
        Wilayah Presenter
      </span>
      {budget ? <BudgetPanel /> : null}
      <button type="button" className={quiet} title="Open the live output window">
        Output
      </button>
      <button type="button" className={quiet} title="Account (not wired)">
        Account
      </button>
      <button
        type="button"
        className={quiet}
        title="Report a bug or send feedback (not wired)"
      >
        Feedback
      </button>
      <button
        type="button"
        className={quiet}
        onClick={() => onTheme(theme === 'dark' ? 'light' : 'dark')}
      >
        {theme === 'dark' ? 'Light' : 'Dark'}
      </button>
      <button type="button" className={quiet} onClick={() => setHelp(true)}>
        Help
      </button>
      {help ? (
        <Modal title="Operator help" onClose={() => setHelp(false)}>
          <div className="flex flex-col gap-2 text-sm">
            <p>
              <strong>Live</strong> is always on screen: tabs, lists, Present, Blank,
              Previous, Next, the Queue, size, layout, background, languages.
            </p>
            <p>
              <strong>In context</strong> appears when it applies: Edit text on the
              selected card, New set, size warnings.
            </p>
            <p>
              <strong>Setup</strong> is behind <em>More display options</em> and the
              Notices <em>More</em>.
            </p>
            <p className="text-muted">
              Selecting only previews. Present, Enter, Next, Previous or Start change the
              hall.
            </p>
          </div>
        </Modal>
      ) : null}
    </header>
  )
}
