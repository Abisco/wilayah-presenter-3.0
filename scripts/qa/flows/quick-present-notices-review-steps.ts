import { setTimeout as delay } from 'node:timers/promises'

import type { Browser } from '../agent-browser'
import {
  ashuraId,
  clearLibrarySearch,
  duasSearchInput,
  openLibraryTab,
  readSearchResultIds,
  readSelectionAndOnAir,
  waitForSearchSettled,
} from '../library-tabs-console'
import {
  clickEditor,
  clickMode,
  clickQuickStart,
  fillEditor,
  readEditor,
  readOutputText,
  replaceAction,
} from '../notices-console'
import {
  readOutputTitle,
  waitForOutputTitle,
  waitForSelectedTitle,
} from '../operator-console'
import { readQueue } from '../queue-console'
import type { FlowStep } from '../run-flow'

type Windows = {
  onConsole: (browser: Browser) => void
  onOutput: (browser: Browser) => void
}

const focusedChip = `(() => {
  const node = document.activeElement
  return node && node.tagName === 'BUTTON' ? (node.textContent ?? '').replace(/\\s+/g, ' ').trim() : ''
})()`

const instructionLine = 107

/** Steps 69 to 72 of quick-present, from the #248 review: nothing unsent is lost, nothing goes on air unasked. */
export function createNoticesReviewSteps({ onConsole, onOutput }: Windows): FlowStep[] {
  return [
    {
      name: 'Escape on the Replace or Keep prompt keeps the draft and returns focus to the chip, and a following Enter puts nothing on air',
      async run({ browser }) {
        onConsole(browser)
        openLibraryTab(browser, 'notices')
        fillEditor(browser, 'textarea', 'Typed by the operator')
        onOutput(browser)
        const outputBefore = readOutputTitle(browser)
        onConsole(browser)
        const before = readSelectionAndOnAir(browser)
        for (const answer of ['escape', 'keep', 'replace'] as const) {
          clickQuickStart(browser, 'Parking / towing')
          browser.run(['wait', '[data-custom-content-replace]'])
          if (answer === 'escape') browser.run(['press', 'Escape'])
          else browser.run(['click', replaceAction(answer)])
          browser.run([
            'wait',
            '--fn',
            `!document.querySelector('[data-custom-content-replace]')`,
          ])
          const focus = String(browser.evaluate(focusedChip))
          if (!focus.startsWith('Parking / towing')) {
            throw new Error(
              `after ${answer}, focus should be on the chip that asked, saw "${focus}"`,
            )
          }
          const draft = readEditor(browser).text
          if (answer !== 'replace' && draft !== 'Typed by the operator') {
            throw new Error(`${answer} should keep the draft, saw "${draft}"`)
          }
          if (answer === 'replace' && draft === 'Typed by the operator') {
            throw new Error('Replace draft should load the quick start')
          }
          if (answer === 'replace') break
          // Enter on the focused chip only asks again; it is not the page's present key.
          browser.run(['press', 'Enter'])
          browser.run(['wait', '[data-custom-content-replace]'])
          browser.run(['press', 'Escape'])
          browser.run([
            'wait',
            '--fn',
            `!document.querySelector('[data-custom-content-replace]')`,
          ])
        }
        await delay(400)
        onOutput(browser)
        if (readOutputTitle(browser) !== outputBefore) {
          throw new Error('answering the prompt put something on air')
        }
        onConsole(browser)
        const after = readSelectionAndOnAir(browser)
        if (after.onAir !== before.onAir || after.selected !== before.selected) {
          throw new Error(
            `the prompt changed the selection or what is on air: ${JSON.stringify({ before, after })}`,
          )
        }
        clickEditor(browser, 'clear')
      },
    },
    {
      name: 'Enter in the Title, timer label or minutes field presents nothing and queues nothing; only the Present now button does',
      async run({ browser }) {
        onConsole(browser)
        openLibraryTab(browser, 'notices')
        fillEditor(browser, 'title', 'Impl233 enter title')
        fillEditor(browser, 'textarea', 'Enter must not present this')
        onOutput(browser)
        const outputBefore = readOutputTitle(browser)
        onConsole(browser)
        const rows = readQueue(browser).rows.length
        clickEditor(browser, 'title')
        browser.run(['press', 'Enter'])
        clickMode(browser, 'Timer')
        for (const field of ['timerLabel', 'timerMinutes'] as const) {
          fillEditor(
            browser,
            field,
            field === 'timerLabel' ? 'Impl233 enter timer:' : '2',
          )
          clickEditor(browser, field)
          browser.run(['press', 'Enter'])
        }
        await delay(600)
        onOutput(browser)
        if (
          readOutputTitle(browser) !== outputBefore ||
          readOutputText(browser).includes('Impl233 enter')
        ) {
          throw new Error('Enter in a single-line field put the notice on air')
        }
        onConsole(browser)
        if (readQueue(browser).rows.length !== rows) {
          throw new Error('Enter in a single-line field queued the notice')
        }
        clickMode(browser, 'Text')
        clickEditor(browser, 'present')
        onOutput(browser)
        waitForOutputTitle(browser, 'Impl233 enter title')
        onConsole(browser)
        clickEditor(browser, 'clear')
      },
    },
    {
      name: 'An unsent notice draft survives a reload with a Restored note and puts nothing on air, and Clear or Present now removes it for good',
      run({ browser }) {
        const reloadOnNotices = () => {
          browser.run(['reload'])
          browser.run(['wait', '[data-console-status-row]'])
          openLibraryTab(browser, 'notices')
        }

        onConsole(browser)
        openLibraryTab(browser, 'notices')
        fillEditor(browser, 'title', 'Impl233 restore')
        fillEditor(browser, 'textarea', 'Unsent words that must come back')
        onOutput(browser)
        const outputBefore = readOutputTitle(browser)
        onConsole(browser)
        reloadOnNotices()
        browser.run(['wait', '[data-custom-content-restored]'])
        const restored = readEditor(browser)
        if (
          restored.title !== 'Impl233 restore' ||
          restored.text !== 'Unsent words that must come back'
        ) {
          throw new Error(
            `the draft should be back after a reload, saw ${JSON.stringify(restored)}`,
          )
        }
        onOutput(browser)
        if (
          readOutputTitle(browser) !== outputBefore ||
          readOutputText(browser).includes('Unsent words')
        ) {
          throw new Error('restoring the draft put something on air')
        }
        onConsole(browser)
        fillEditor(browser, 'textarea', 'Unsent words, edited')
        if (
          String(
            browser.evaluate(
              `document.querySelector('[data-custom-content-restored]') !== null`,
            ),
          ) === 'true'
        ) {
          throw new Error('the Restored note should go once the draft is edited')
        }
        clickEditor(browser, 'clear')
        reloadOnNotices()
        const cleared = readEditor(browser)
        if (cleared.title !== '' || cleared.text !== '') {
          throw new Error(
            `Clear should remove the stored draft, saw ${JSON.stringify(cleared)}`,
          )
        }
        fillEditor(browser, 'title', 'Impl233 sent')
        fillEditor(browser, 'textarea', 'Sent words')
        clickEditor(browser, 'present')
        onOutput(browser)
        waitForOutputTitle(browser, 'Impl233 sent')
        onConsole(browser)
        reloadOnNotices()
        if (readEditor(browser).text !== '') {
          throw new Error('a draft that was presented should not come back as unsent')
        }
        openLibraryTab(browser, 'quran')
      },
    },
    {
      name: 'An Ashura instruction line shows an Instruction tag in the Duas list, previews without going live, and presents its English text on /output',
      run({ browser, screenshot }) {
        onConsole(browser)
        openLibraryTab(browser, 'duas')
        const title = `Ziyarat Ashura - Instruction ${instructionLine}`
        browser.run(['fill', duasSearchInput, `Instruction ${instructionLine}`])
        waitForSearchSettled(browser)
        const id = ashuraId(instructionLine)
        if (!readSearchResultIds(browser).includes(id)) {
          throw new Error(`searching "Instruction ${instructionLine}" should find ${id}`)
        }
        onOutput(browser)
        const outputBefore = readOutputTitle(browser)
        onConsole(browser)
        browser.run([
          'click',
          `[data-library-search-results] button[data-library-slide-id="${id}"]`,
        ])
        waitForSelectedTitle(browser, title)
        clearLibrarySearch(browser)
        browser.run([
          'wait',
          `[data-library-browse="duas"] button[data-library-slide-id="${id}"]`,
        ])
        const row = `[data-library-browse="duas"] button[data-library-slide-id="${id}"]`
        const reading = JSON.parse(
          String(
            browser.evaluate(`(() => {
              const row = document.querySelector(${JSON.stringify(row)})
              const text = row.querySelector('span[lang]')
              return JSON.stringify({
                tag: row.querySelector('[data-library-instruction]')?.textContent?.trim() ?? '',
                dir: text?.getAttribute('dir') ?? '',
                text: (text?.textContent ?? '').replace(/\\s+/g, ' ').trim(),
                arabic: /[\\u0600-\\u06FF]/.test(row.textContent ?? ''),
              })
            })()`),
          ),
        ) as { tag: string; dir: string; text: string; arabic: boolean }
        if (reading.tag !== 'Instruction' || reading.arabic || reading.text.length < 10) {
          throw new Error(
            `the instruction row should be tagged English text: ${JSON.stringify(reading)}`,
          )
        }
        screenshot('console-duas-instruction')
        onOutput(browser)
        if (readOutputTitle(browser) !== outputBefore) {
          throw new Error('previewing an instruction line changed /output')
        }
        onConsole(browser)
        browser.evaluate(
          'document.activeElement instanceof HTMLElement && document.activeElement.blur()',
        )
        browser.run(['press', 'Enter'])
        onOutput(browser)
        waitForOutputTitle(browser, title)
        const shown = readOutputText(browser).replace(/\s+/g, ' ')
        if (!shown.includes(reading.text.slice(0, 30))) {
          throw new Error(`/output should show the instruction text, saw "${shown}"`)
        }
        screenshot('output-ashura-instruction')
        onConsole(browser)
        openLibraryTab(browser, 'quran')
      },
    },
  ]
}
