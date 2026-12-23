import { setTimeout as delay } from 'node:timers/promises'

import type { Browser } from '../agent-browser'
import {
  ashuraRow,
  ashuraTitle,
  clearLibrarySearch,
  duasSearchInput,
  expectKnownStart,
  hadithSearchInput,
  openLibraryTab,
  readPressedTab,
  readSearchResultIds,
  readSequenceBrowse,
  waitForDuasList,
  waitForLibraryTab,
  waitForSearchSettled,
} from '../library-tabs-console'
import { clickEditor, readOutputText } from '../notices-console'
import {
  expectGeometryUnmoved,
  readConsoleGeometry,
  readOutputTitle,
  waitForOutputTitle,
  waitForSelectedTitle,
} from '../operator-console'
import type { FlowStep } from '../run-flow'

type Windows = {
  onConsole: (browser: Browser) => void
  onOutput: (browser: Browser) => void
}

const label = (browser: Browser, selector: string) =>
  String(
    browser.evaluate(
      `document.querySelector('${selector}')?.getAttribute('aria-label') ?? ''`,
    ),
  )

/**
 * Steps 62 and 63 of quick-present: the Duas tab (#233). The console bundles Ziyarat Ashura
 * only; Kumayl and the other duas come from the cloud corpus, so these steps run on Ashura.
 */
export function createDuasSteps({ onConsole, onOutput }: Windows): FlowStep[] {
  return [
    {
      name: 'The Duas tab lists Ziyarat Ashura with its text, a click only selects, Enter presents the line with its citation and Next carries one line',
      async run({ browser, screenshot }) {
        onConsole(browser)
        browser.evaluate(
          'document.activeElement instanceof HTMLElement && document.activeElement.blur()',
        )
        browser.run(['press', 'Alt+3'])
        waitForLibraryTab(browser, 'duas')
        waitForDuasList(browser)
        const opened = readSequenceBrowse(browser, 'duas')
        if (
          opened.numbers.slice(0, 5).join() !== '1,2,3,4,5' ||
          opened.earlier !== 'ended' ||
          opened.heading !== 'Ziyarat Ashura · Imam Hussain (as)'
        ) {
          throw new Error(
            `Duas should open at Ashura line 1 under its heading, saw ${JSON.stringify(opened)}`,
          )
        }
        expectKnownStart(opened, 'Duas at line 1')
        const rowText = String(
          browser.evaluate(
            `document.querySelector(${JSON.stringify(ashuraRow(3))})?.innerText ?? ''`,
          ),
        )
        if (!/[\u0600-\u06FF]/.test(rowText) || !rowText.includes('Peace be upon you')) {
          throw new Error(
            `a Duas row should show its Arabic and English, saw "${rowText}"`,
          )
        }
        browser.run([
          'click',
          '[data-library-browse="duas"] [data-library-edge="later"] button',
        ])
        browser.run([
          'wait',
          '--fn',
          `document.querySelectorAll('[data-library-browse="duas"] button[data-library-slide-id]').length === 15`,
        ])
        screenshot('console-duas-browse')
        onOutput(browser)
        const outputBefore = readOutputTitle(browser)
        onConsole(browser)
        const baseline = readConsoleGeometry(browser)
        browser.run(['click', ashuraRow(3)])
        await delay(500)
        expectGeometryUnmoved(
          baseline,
          readConsoleGeometry(browser),
          'after a real click on a dua line',
        )
        waitForSelectedTitle(browser, ashuraTitle(3))
        const picked = readSequenceBrowse(browser, 'duas')
        const next = label(browser, 'button[aria-label^="Next:"]')
        const previous = label(browser, 'button[aria-label^="Previous:"]')
        if (
          picked.selected !== 3 ||
          picked.tabStops !== 1 ||
          !next.includes('Line 4') ||
          !previous.includes('Line 2')
        ) {
          throw new Error(
            `the picked line should be the one tab stop with Line 4 and Line 2 either side, saw ${JSON.stringify({ picked, next, previous })}`,
          )
        }
        onOutput(browser)
        if (readOutputTitle(browser) !== outputBefore) {
          throw new Error('selecting a dua line changed /output')
        }
        onConsole(browser)
        browser.run(['press', 'Enter'])
        onOutput(browser)
        waitForOutputTitle(browser, ashuraTitle(3))
        const shown = readOutputText(browser)
        if (
          !/[\u0600-\u06FF]/.test(shown) ||
          !shown.includes('Peace be upon you, O son of Allah') ||
          !shown.includes('Ziyarat Ashura') ||
          !shown.includes('Imam Hussain (as)')
        ) {
          throw new Error(`/output should show line 3 with its citation, saw "${shown}"`)
        }
        screenshot('output-ashura-line')
        onConsole(browser)
        browser.run(['press', 'ArrowRight'])
        onOutput(browser)
        waitForOutputTitle(browser, ashuraTitle(4))
        onConsole(browser)
        if (readSequenceBrowse(browser, 'duas').selected !== 4) {
          throw new Error('the Duas list should follow Next to line 4')
        }
      },
    },
    {
      name: 'A dua line opened from search keeps its neighbours, Duas search lists only ziyarat and duas, and a Kumayl search says what the console holds',
      run({ browser, screenshot }) {
        onConsole(browser)
        openLibraryTab(browser, 'duas')
        browser.run(['fill', duasSearchInput, 'Ashura'])
        waitForSearchSettled(browser)
        const ids = readSearchResultIds(browser)
        if (ids.length === 0 || ids.some((id) => !id.startsWith('ziyarat:ashura:'))) {
          throw new Error(
            `Duas search should list Ashura lines only, saw ${JSON.stringify(ids)}`,
          )
        }
        const target = ids[ids.length - 1]!
        const line = Number(target.split(':').pop())
        browser.run([
          'click',
          `[data-library-search-results] button[data-library-slide-id="${target}"]`,
        ])
        waitForSelectedTitle(browser, ashuraTitle(line))
        const next = label(browser, 'button[aria-label^="Next:"]')
        const previous = label(browser, 'button[aria-label^="Previous:"]')
        if (
          !next.includes(`Line ${line + 1}`) &&
          !next.includes(`Instruction ${line + 1}`)
        ) {
          throw new Error(`Next should name the line after ${line}, saw "${next}"`)
        }
        if (
          !previous.includes(`Line ${line - 1}`) &&
          !previous.includes(`Instruction ${line - 1}`)
        ) {
          throw new Error(
            `Previous should name the line before ${line}, saw "${previous}"`,
          )
        }
        clearLibrarySearch(browser)
        // "kafi" names the Al-Kafi hadith, so it can match something that is not a dua: Hadith
        // finds it and Duas must not. An empty Duas list proves the scope, not an empty corpus.
        openLibraryTab(browser, 'hadith')
        browser.run(['fill', hadithSearchInput, 'kafi'])
        waitForSearchSettled(browser)
        const hadithKafi = readSearchResultIds(browser)
        if (
          hadithKafi.length === 0 ||
          hadithKafi.some((id) => !id.startsWith('hadith:'))
        ) {
          throw new Error(
            `"kafi" should find hadith in Hadith, saw ${JSON.stringify(hadithKafi)}`,
          )
        }
        clearLibrarySearch(browser)
        openLibraryTab(browser, 'duas')
        browser.run(['fill', duasSearchInput, 'kafi'])
        waitForSearchSettled(browser)
        const duasKafi = readSearchResultIds(browser)
        if (duasKafi.length !== 0) {
          throw new Error(
            `"kafi" in Duas should list nothing, saw ${JSON.stringify(duasKafi)}`,
          )
        }
        clearLibrarySearch(browser)
        browser.run(['fill', duasSearchInput, 'ashura'])
        waitForSearchSettled(browser)
        const duasAshura = readSearchResultIds(browser)
        if (
          duasAshura.length === 0 ||
          duasAshura.some((id) => !id.startsWith('ziyarat:ashura:'))
        ) {
          throw new Error(
            `"ashura" in Duas should list Ashura lines only, saw ${JSON.stringify(duasAshura)}`,
          )
        }
        clearLibrarySearch(browser)
        const placeholder = String(
          browser.evaluate(
            `document.querySelector(${JSON.stringify(duasSearchInput)}).placeholder`,
          ),
        )
        if (/kumayl/i.test(placeholder)) {
          throw new Error(`the Duas placeholder promises Kumayl: "${placeholder}"`)
        }
        browser.run(['fill', duasSearchInput, 'Kumayl'])
        waitForSearchSettled(browser)
        const kumayl = readSearchResultIds(browser)
        const hint = String(
          browser.evaluate(
            `document.querySelector('[data-library-search-hint]')?.textContent ?? ''`,
          ),
        )
        if (kumayl.length === 0 && !hint.includes('The console holds Ziyarat Ashura')) {
          throw new Error(
            `an empty Kumayl search should say what the console holds, saw "${hint}"`,
          )
        }
        if (kumayl.some((id) => !id.startsWith('dua:kumayl:'))) {
          throw new Error(`Kumayl search listed other works: ${JSON.stringify(kumayl)}`)
        }
        screenshot('console-duas-kumayl-search')
        clearLibrarySearch(browser)
        openLibraryTab(browser, 'quran')
      },
    },
  ]
}

/** Step 64 of quick-present: Alt+3 and Alt+4 beside the notice editor, which keeps Option+digit. */
export function createDuasNoticesKeySteps({ onConsole }: Windows): FlowStep[] {
  return [
    {
      name: 'Alt+3 and Alt+4 open Duas and Notices from the search box, and in the notice editor Option+4 still types and no tab changes',
      run({ browser }) {
        onConsole(browser)
        openLibraryTab(browser, 'quran')
        browser.run(['focus', '[data-console-library] input[aria-label^="Search"]'])
        browser.run(['press', 'Alt+3'])
        waitForLibraryTab(browser, 'duas')
        browser.run(['press', 'Alt+4'])
        waitForLibraryTab(browser, 'notices')
        clickEditor(browser, 'textarea')
        const reading = JSON.parse(
          String(
            browser.evaluate(`(() => {
              const node = document.querySelector('#custom-content-primary-text')
              const event = new KeyboardEvent('keydown', { key: '¢', code: 'Digit4', altKey: true, bubbles: true, cancelable: true })
              return JSON.stringify({ prevented: !node.dispatchEvent(event) })
            })()`),
          ),
        ) as { prevented: boolean }
        if (reading.prevented || readPressedTab(browser) !== 'notices') {
          throw new Error(
            `Option+4 in the notice editor must type and leave the tab alone: ${JSON.stringify(reading)}`,
          )
        }
        openLibraryTab(browser, 'quran')
      },
    },
  ]
}
