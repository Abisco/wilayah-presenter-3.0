import type { ReactNode } from 'react'

import { Kbd } from './ui'

const keys: [string, string][] = [
  ['← →', 'Previous and next, from what is on air'],
  [
    'Enter',
    'Present the selected item. In a search box, Enter selects the result and Enter again presents it',
  ],
  ['B', 'Blank or unblank the hall'],
  ['Shift+Enter', 'Add the selected item to the Queue'],
  ['Alt+1 to 4', 'Quran, Hadith, Duas, Notices'],
  ['Alt+Q / Alt+W', 'Arabic text bigger (Q) or smaller (W)'],
  ['Alt+E / Alt+R', 'English text bigger (E) or smaller (R)'],
  [
    'Shift+← / →',
    'While a run is active: back to the previous Queue entry, or skip to the next',
  ],
  ['Alt+↑ / ↓', 'Move the focused Queue row or its grip'],
  ['Ctrl or Cmd + B / U / I', 'Bold, underline, italic on the selected words'],
  ['1 Orange, 2 Green, 3 Purple, 4 Blue, 0 Clear', 'Colour the selected words'],
  ['Ctrl or Cmd + Z', 'Undo the last formatting change, even on air'],
  ['Esc', 'Close a card, the formatting bar, More display options or this help'],
]

function Topic({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-0.5 text-xs font-semibold uppercase tracking-wide text-muted">
        {title}
      </h3>
      <div className="flex flex-col gap-1.5">{children}</div>
    </section>
  )
}

export function HelpContent() {
  return (
    <div className="flex flex-col gap-4 text-sm">
      <p>
        <strong>Selecting a row only previews it.</strong> Present, Enter, Next, Previous,
        Start and the ▶ button are what change the hall.
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
        {keys.map(([combo, what]) => (
          <div key={combo} className="contents">
            <dt>
              <Kbd>{combo}</Kbd>
            </dt>
            <dd className="text-muted">{what}</dd>
          </div>
        ))}
      </dl>
      <Topic title="Library">
        <p>
          Quran rows show Arabic and English. Hadith rows are English only. ▶ on a row
          puts it on air now. It shows on hover, on focus and on the selected row. Hover
          or focus any verse, Queue entry, Previous, Next or the On air and Selected bars
          to read all of it in a small card. Scroll it with the wheel, or PageUp and
          PageDown while it is open.
        </p>
      </Topic>
      <Topic title="Queue">
        <p>
          + on a row, or Shift+Enter, adds it. <strong>+ Surah</strong>,{' '}
          <strong>+ Chapter</strong> and <strong>+ Dua</strong> (<strong>+ Set</strong>{' '}
          for a set) add the whole thing as one entry, shown as “Al-Baqarah · all 286”
          (hover it for the full name) and stepped through slide by slide.
        </p>
        <p>
          <strong>Clicking an entry only looks at it</strong>; the run and the hall do not
          change. Its ▶ (on hover, focus and the selected entry), or Enter on the selected
          entry, puts it on air and moves the run there. Blue-grey is what you have
          selected; green (the bar and dot) is what is on air.
        </p>
        <p>
          Start puts the first entry on air. While it runs the header says{' '}
          <strong>Running 2/4 · verse 3 of 7</strong>, and Next and Previous follow the
          Queue (the tag says Queue). <strong>⏮ ⏭</strong> (or Shift+← and Shift+→) jump
          to the previous or next entry. Stop returns the arrows to the Library. Reorder
          by dragging ⠿, or focus the row or ⠿ and press Alt+↑ or Alt+↓, or press Space to
          lift, ↑ or ↓ to move, Space to drop, Esc to cancel. × removes, with Undo.
        </p>
        <p>
          Putting something else on air during a run (▶ on a library row, or a notice)
          pauses it. The header then says <strong>Resume 3/4</strong> and puts the hall
          back where the run was, never at entry 1. The On air bar's{' '}
          <strong>↩ Back to</strong> puts back the slide you left.
        </p>
      </Topic>
      <Topic title="Next, Previous and Blank">
        <p>
          They always step from what is <strong>on air</strong>, not from the selection.
          The buttons name the slide they go to. If the selection is somewhere else, Next
          still moves the hall to the on-air neighbour and the selection follows. Blank
          hides the text and keeps your place. The arrows then say <em>unblanks</em>.
        </p>
      </Topic>
      <Topic title="Notices and sets">
        <p>
          Notices: type a message, then Present now, or Add to Queue. ▸ More has the type
          (Text, Alert, Note, Timer) and quick starts. Alert uses the red-bordered Alert
          layout. Duas has <strong>New set</strong> to build your own set of slides, saved
          for later.
        </p>
      </Topic>
      <Topic title="Display">
        <p>
          The Display panel sets the text sizes, Lower third or Full, the background and
          whether Arabic and English show. <strong>More display options</strong> adds
          colours, Keyable (chroma green), Alert, text placement, spacing and font. These
          apply to the hall at once.
        </p>
      </Topic>
      <Topic title="Output window">
        <p>
          <strong>Output</strong> in the header opens the hall alone in its own window,
          black, with no controls: drag it to the second monitor and make it full screen.
          It follows this console at once, and a reloaded or newly opened window shows
          what is on air straight away. Reloading the console keeps the session (what is
          on air, the Queue and its place, marks, display settings, notices).
        </p>
      </Topic>
      <Topic title="Formatting">
        <p>
          Drag over words in the Selected card (or Shift+arrows). A bar opens in its
          header: Bold, Underline, Italic (English only), four colours and Clear. Marks
          show on the hall at once, even on a live slide, and never change the library
          text. Undo (or Ctrl or Cmd+Z) reverts the last change. “Formatting: n marks ·
          Clear all” resets the slide.
        </p>
      </Topic>
    </div>
  )
}
