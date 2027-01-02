import { useEffect, useState, type CSSProperties } from 'react'

import { BudgetPanel } from './budget-panel'
import { ActionRow, Stage, StatusRow, WarningSlot } from './centre'
import { buildCorpus, type Corpus, type QuranData } from './corpus'
import { HelpContent } from './help'
import { InventoryView } from './inventory'
import { LibraryD } from './library'
import { useConsoleModelD, type MonitorMode, type OutputResolution } from './model'
import { RightColumn } from './right-column'
import { SelectedCard } from './selected-card'
import { TextPreviewProvider } from './text-preview'
import { usePanel } from './use-panel'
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

// The stage width follows the window height as well as the width, so the Selected card always keeps its minimum height.
const stageStyle = {
  '--stage-w':
    'min(720px, calc(100vw - 38rem), calc((100dvh - var(--stage-trim)) * 1.7778))',
} as CSSProperties

function ConsoleD({
  corpus,
  monitors,
  resolution,
  theme,
  onTheme,
  budget,
}: VariantDProps & { corpus: Corpus }) {
  const model = useConsoleModelD(corpus, monitors)
  const { panel, open, back } = usePanel()

  return (
    <TextPreviewProvider model={model}>
      <div
        id="console-root"
        className="flex min-h-dvh flex-col bg-paper text-ink lg:h-dvh"
      >
        <TopBar theme={theme} onTheme={onTheme} budget={budget} />
        <div
          className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] gap-3 p-3 [--stage-trim:25.35rem] xl:[--stage-trim:23.6rem] [--right-fr:0.62fr] min-[1440px]:[--right-fr:0.5fr] lg:grid-cols-[minmax(300px,1fr)_var(--stage-w)_minmax(250px,var(--right-fr))]"
          style={stageStyle}
        >
          <div
            data-preview-avoid="2"
            className="flex h-[30rem] min-h-0 flex-col lg:h-auto [&>section]:flex-1"
          >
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
            <div className="flex h-44 min-h-0 flex-col lg:h-auto lg:min-h-40 lg:flex-1">
              <SelectedCard model={model} resolution={resolution} />
            </div>
          </main>
          <aside
            data-column="right"
            className="flex min-h-0 flex-col gap-3 lg:overflow-y-auto"
          >
            <RightColumn model={model} panel={panel} onOpen={open} onBack={back} />
          </aside>
        </div>
        <p className="flex h-7 xl:hidden shrink-0 flex-wrap items-center gap-x-1 px-4 text-xs text-muted">
          <Kbd>←</Kbd> <Kbd>→</Kbd> step · <Kbd>Enter</Kbd> present · <Kbd>B</Kbd> blank ·{' '}
          <Kbd>Shift+Enter</Kbd> add · <Kbd>Alt+1</Kbd>–<Kbd>4</Kbd> tab ·{' '}
          <Kbd>Alt+Q/W/E/R</Kbd> sizes
        </p>
      </div>
    </TextPreviewProvider>
  )
}

function Shortcuts() {
  return (
    <>
      <Kbd>←</Kbd> <Kbd>→</Kbd> step · <Kbd>Enter</Kbd> present · <Kbd>B</Kbd> blank ·{' '}
      <Kbd>Shift+Enter</Kbd> add
      <span className="hidden 2xl:inline">
        {' '}
        · <Kbd>Alt+1</Kbd>–<Kbd>4</Kbd> tab · <Kbd>Alt+Q/W/E/R</Kbd> sizes
      </span>
    </>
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
      <span className="whitespace-nowrap text-sm font-semibold text-muted max-sm:hidden xl:min-w-[18.5rem]">
        Wilayah Presenter
      </span>
      {/* From 1280px wide the shortcut strip lives here, so the columns get its 28px back. */}
      <p className="mr-auto hidden items-center gap-x-1 whitespace-nowrap text-xs text-muted xl:flex">
        {budget ? null : <Shortcuts />}
      </p>
      <span className="mr-auto xl:hidden" />
      {budget ? <BudgetPanel /> : null}
      <a
        href="/prototype/output"
        target="wilayah-prototype-output"
        className={quiet}
        title="Open the hall in its own window (the second monitor)"
      >
        Output
      </a>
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
        <Modal title="Operator help" wide onClose={() => setHelp(false)}>
          <HelpContent />
        </Modal>
      ) : null}
    </header>
  )
}
