import { useEffect, useState, type CSSProperties } from 'react'

import { BudgetPanel } from './budget-panel'
import { ActionRow, Stage, StatusRow, WarningSlot } from './centre'
import { buildCorpus, type Corpus, type QuranData } from './corpus'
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

const shortcuts: [string, string][] = [
  ['← →', 'Previous and next, and put it on air'],
  ['Enter', 'Present the selected item'],
  ['B', 'Blank or unblank the hall'],
  ['Shift+Enter', 'Add the selected item to the Queue'],
  ['Alt+1 to 4', 'Quran, Hadith, Duas, Notices'],
  ['Alt+Q / W', 'Arabic text bigger or smaller'],
  ['Alt+E / R', 'English text bigger or smaller'],
  ['Alt+↑ / ↓', 'Move the focused Queue row'],
  ['Ctrl or Cmd + B / U / I', 'Bold, underline, italic on the selected words'],
  ['1 to 4, 0', 'Colour the selected words, or clear them'],
  ['Esc', 'Close More display options, or the formatting bar'],
]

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
        <Modal title="Operator help" wide onClose={() => setHelp(false)}>
          <div className="flex flex-col gap-4 text-sm">
            <p>
              Selecting a row only <strong>previews</strong> it. Nothing changes in the
              hall until you press Present, Enter, Next, Previous or Start.
            </p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
              {shortcuts.map(([keys, what]) => (
                <div key={keys} className="contents">
                  <dt>
                    <Kbd>{keys}</Kbd>
                  </dt>
                  <dd className="text-muted">{what}</dd>
                </div>
              ))}
            </dl>
            <p>
              <strong>Queue.</strong> Press + on any row (or Shift+Enter) to add it. Rows
              that say <em>all 249</em> or <em>2:255–2:260</em> are one entry that steps
              through its slides. Start puts the first entry on air. While it runs, the
              arrows follow the Queue (the tag on Previous and Next says Queue). Stop
              returns the arrows to the Library. To reorder, drag a row by its ⠿ grip, or
              focus the grip, press Space to lift, Up or Down to move, Space to drop and
              Escape to cancel. × removes an entry and offers Undo for a few seconds.
            </p>
            <p>
              <strong>↩ Back to 2:4.</strong> After you present a notice, this button in
              the On air bar puts the verse or line you were on back on air. It does not
              end a Queue run: Start and Next carry on from that place.
            </p>
            <p>
              <strong>▶ on a row</strong> puts that verse on the hall now, like selecting
              it and pressing Present. Clicking the row itself only selects it and the
              hall does not change. Every row is one line of Arabic and one of English,
              cut with an ellipsis; hover or focus it to read all of it.
            </p>
            <p>
              <strong>Blank</strong> hides the text but keeps your place. <em>Unblank</em>{' '}
              and the arrows then say <em>unblanks</em>: pressing them shows the item
              again.
            </p>
            <p>
              <strong>Hover or focus a verse to see all of it.</strong> On a library row,
              a Queue entry, Previous, Next or the On air and Selected bars, a small card
              opens after a moment with the full Arabic and English, the reference and
              whether it is on air, selected or in the Queue. Long text scrolls inside it:
              move the pointer onto the card and use the wheel, or press PageUp and
              PageDown while it is open. It stays open while the pointer is on the row or
              the card, and closes when you leave both, press Esc, scroll the page or
              click. Clicking the card does nothing.
            </p>
            <p>
              <strong>Formatting.</strong> In the Selected card, drag over words (or focus
              the text and use Shift plus the arrow keys). A small bar opens in the card's
              header row: Bold, Underline, Italic (English only) and Gold, Green, Red or
              Blue, plus Clear. Ctrl or Cmd+B, U and I work too, and Tab reaches the bar.
              It is display-only: it shows on the hall (live if the slide is on air) and
              the library text never changes. "Formatting: n marks · Clear all" resets the
              slide.
            </p>
          </div>
        </Modal>
      ) : null}
    </header>
  )
}
