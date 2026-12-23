import { setTimeout as delay } from 'node:timers/promises'

import type { Browser } from '../agent-browser'
import {
  openLibraryTab,
  readPressedTab,
  readSelectionAndOnAir,
  waitForLibraryTab,
} from '../library-tabs-console'
import {
  readOnAirTitle,
  readOutputTitle,
  waitForOnAirTitle,
  waitForOutputTitle,
  waitForSelectedTitle,
} from '../operator-console'
import {
  readFocusedEditor,
  readOpenEditor,
  recitationBlockedNote,
  newSetButton,
  expectSameLines,
  liveFrameScope,
  readLines,
  recitationRow,
  recitationSetId,
  recitationSlideTitle,
  removeRecitationSet,
  seedRecitationSet,
  selectedFrameScope,
} from '../recitations-console'
import type { FlowStep } from '../run-flow'

export type Windows = {
  onConsole: (browser: Browser) => void
  onOutput: (browser: Browser) => void
}

const selectedFrame = 'section[aria-label^="Selected slide"]'
const outputFrame = 'section[aria-label^="Live output"]'

const pageText = (browser: Browser) => String(browser.evaluate(`document.body.innerText`))

/** Seeds the set, then reloads the console and /output so both read it, as a reload before a service would. */
export function loadWithSeededSet(browser: Browser, { onConsole, onOutput }: Windows) {
  onConsole(browser)
  seedRecitationSet(browser)
  browser.run(['reload'])
  browser.run(['wait', selectedFrame])
  onOutput(browser)
  browser.run(['reload'])
  browser.run(['wait', outputFrame])
  onConsole(browser)
}

/**
 * Steps 74 to 77 of quick-present, from #235: the Recitations tab, the refusal for a set the
 * output cannot load (#182), the editors opened from the Library header, and Edit on a set.
 */
export function createRecitationSteps(windows: Windows): FlowStep[] {
  const { onConsole, onOutput } = windows

  return [
    {
      name: 'Recitations opens with Alt+5 and lists the set with its text, a click only selects, the chorus and verse slides draw the same lines in the row, the preview and /output, Present then Next carry /output, and no Tools panel is left',
      async run({ browser, screenshot }) {
        loadWithSeededSet(browser, windows)
        browser.run(['press', 'Alt+5'])
        waitForLibraryTab(browser, 'recitations')
        browser.run(['wait', recitationRow(1)])
        const leftovers = String(
          browser.evaluate(
            `JSON.stringify([...document.querySelectorAll('[aria-label="operator tools"], [data-tool-section-trigger], [aria-label="Tool table of contents"]')].map((node) => node.tagName))`,
          ),
        )
        if (leftovers !== '[]') {
          throw new Error(`the old Tools panel is still in the console: ${leftovers}`)
        }
        const text = pageText(browser)
        if (!text.includes('Ya Fatima, ya Zahra') || !text.includes('Salaam alayki')) {
          throw new Error('the Recitations list does not show the slides text')
        }
        screenshot('console-recitations')
        onOutput(browser)
        const outputBefore = readOutputTitle(browser)
        onConsole(browser)
        const onAirBefore = readOnAirTitle(browser)
        browser.run(['click', recitationRow(1)])
        waitForSelectedTitle(browser, recitationSlideTitle(1))
        await delay(700)
        const chorusLines = ['Ya Hussain, ya Hussain', 'O Hussain, O Hussain']
        const row = readLines(browser, recitationRow(1))
        const preview = readLines(browser, selectedFrameScope)
        onOutput(browser)
        if (readOutputTitle(browser) !== outputBefore) {
          throw new Error('selecting a Recitations slide changed /output')
        }
        onConsole(browser)
        if (readOnAirTitle(browser) !== onAirBefore) {
          throw new Error('selecting a Recitations slide changed what is on air')
        }
        browser.run(['click', 'button[data-present-state="pending"]'])
        waitForOnAirTitle(browser, recitationSlideTitle(1))
        onOutput(browser)
        waitForOutputTitle(browser, recitationSlideTitle(1))
        expectSameLines(
          {
            'Library row': row,
            'console preview': preview,
            '/output': readLines(browser, liveFrameScope),
          },
          chorusLines,
          'the chorus slide',
        )
        onConsole(browser)
        browser.run(['press', 'ArrowRight'])
        waitForOnAirTitle(browser, recitationSlideTitle(2))
        const verseLines = ['Ya Fatima, ya Zahra', 'O Fatima, O Zahra']
        const verseRow = readLines(browser, recitationRow(2))
        const versePreview = readLines(browser, selectedFrameScope)
        onOutput(browser)
        waitForOutputTitle(browser, recitationSlideTitle(2))
        expectSameLines(
          {
            'Library row': verseRow,
            'console preview': versePreview,
            '/output': readLines(browser, liveFrameScope),
          },
          verseLines,
          'the verse slide',
        )
        screenshot('output-recitation-slide-2')
        onConsole(browser)
      },
    },
    {
      name: 'A set the output cannot load shows its note, keeps Present and Enter off, keeps the search when Enter only selects it, and leaves /output alone (#182)',
      async run({ browser, screenshot }) {
        loadWithSeededSet(browser, windows)
        removeRecitationSet(browser)
        openLibraryTab(browser, 'recitations')
        const before = readSelectionAndOnAir(browser)
        onOutput(browser)
        const outputBefore = readOutputTitle(browser)
        onConsole(browser)
        browser.run(['click', recitationRow(3)])
        waitForSelectedTitle(browser, recitationSlideTitle(3))
        browser.run(['wait', recitationBlockedNote])
        browser.run(['wait', 'button[data-present-blocked="true"]'])
        const reason = String(
          browser.evaluate(
            `document.querySelector('[data-present-block]')?.textContent?.trim() ?? ''`,
          ),
        )
        if (!/cannot load this set/i.test(reason)) {
          throw new Error(`the status card does not say why Present is off: "${reason}"`)
        }
        screenshot('console-recitation-blocked')
        browser.run(['press', 'Enter'])
        await delay(800)
        const after = readSelectionAndOnAir(browser)
        onOutput(browser)
        const outputAfter = readOutputTitle(browser)
        onConsole(browser)
        if (after.onAir !== before.onAir || outputAfter !== outputBefore) {
          throw new Error(
            `Enter changed the hall for a set the output cannot load: ${JSON.stringify({ before, after, outputBefore, outputAfter })}`,
          )
        }
        browser.run(['click', 'button[data-present-blocked="true"]'])
        await delay(500)
        if (readOnAirTitle(browser) !== before.onAir.replace(/^On air: /, '')) {
          throw new Error('clicking the blocked Present button changed what is on air')
        }
        const search = 'input[aria-label="Search recitations"]'
        browser.run(['fill', search, 'Salaam alayki'])
        await delay(1200)
        browser.run(['press', 'Enter'])
        await delay(800)
        const kept = String(browser.evaluate(`document.querySelector('${search}').value`))
        if (kept !== 'Salaam alayki') {
          throw new Error(
            `Enter on a result the output cannot load cleared the search: "${kept}"`,
          )
        }
        if (readOnAirTitle(browser) !== before.onAir.replace(/^On air: /, '')) {
          throw new Error('Enter in the search put a set the output cannot load on air')
        }
        browser.run(['click', 'button[aria-label="Clear search"]'])
      },
    },
    {
      name: 'New set opens over the list from the Recitations tab header with focus inside, Esc returns focus to the button, a draft survives closing, and a tab key leaves the editor',
      async run({ browser, screenshot }) {
        const setEditor = '[data-library-editor="set:new"]:not([hidden])'
        const pasted = '[Verse 1]\nYa Hussain\nTranslation: O Hussain'
        loadWithSeededSet(browser, windows)
        openLibraryTab(browser, 'recitations')
        browser.run(['click', newSetButton])
        browser.run(['wait', setEditor])
        if (readFocusedEditor(browser) !== 'set:new') {
          throw new Error(
            `focus did not move into the editor: ${readFocusedEditor(browser)}`,
          )
        }
        browser.run(['fill', `${setEditor} textarea`, pasted])
        screenshot('console-editor-set')
        browser.run(['press', 'Escape'])
        await delay(300)
        if (readOpenEditor(browser) !== '') {
          throw new Error(`Esc left the ${readOpenEditor(browser)} editor open`)
        }
        if (readFocusedEditor(browser) !== 'opener:set') {
          throw new Error(
            `Esc did not return focus to New set: ${readFocusedEditor(browser)}`,
          )
        }
        browser.run(['click', newSetButton])
        browser.run(['wait', setEditor])
        const draft = String(
          browser.evaluate(`document.querySelector('${setEditor} textarea').value`),
        )
        if (draft !== pasted) {
          throw new Error(`closing the editor cleared the draft: "${draft}"`)
        }
        browser.run(['click', newSetButton])
        await delay(300)
        if (readOpenEditor(browser) !== '') {
          throw new Error('a second press on New set did not close its editor')
        }
        browser.run(['click', newSetButton])
        browser.run(['wait', setEditor])
        browser.run(['focus', newSetButton])
        browser.run(['press', 'Alt+1'])
        waitForLibraryTab(browser, 'quran')
        if (readOpenEditor(browser) !== '' || readPressedTab(browser) !== 'quran') {
          throw new Error('Alt+1 did not leave the editor for the Quran tab')
        }
      },
    },
    {
      name: 'Edit opens the set in the builder with its text and title loaded, and Esc returns focus to Edit',
      async run({ browser, screenshot }) {
        onConsole(browser)
        openLibraryTab(browser, 'recitations')
        browser.run(['click', 'button[aria-label^="Edit "]'])
        browser.run([
          'wait',
          `[data-library-editor="set:${recitationSetId}"]:not([hidden])`,
        ])
        const loaded = JSON.parse(
          String(
            browser.evaluate(
              `JSON.stringify({ title: document.querySelector('[data-library-editor="set:${recitationSetId}"] input').value, text: document.querySelector('[data-library-editor="set:${recitationSetId}"] textarea').value })`,
            ),
          ),
        ) as { text: string; title: string }
        if (loaded.title !== 'QA recitation set' || !loaded.text.includes('Ya Fatima')) {
          throw new Error(`Edit did not load the set: ${JSON.stringify(loaded)}`)
        }
        screenshot('console-editor-edit')
        browser.run(['press', 'Escape'])
        await delay(300)
        const focused = String(
          browser.evaluate(`document.activeElement?.getAttribute('aria-label') ?? ''`),
        )
        if (!focused.startsWith('Edit ') || readOpenEditor(browser) !== '') {
          throw new Error(`Esc left focus on "${focused}"`)
        }
      },
    },
  ]
}
