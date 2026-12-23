import { setTimeout as delay } from 'node:timers/promises'

import type { Browser } from '../agent-browser'
import {
  openLibraryTab,
  readPressedTab,
  readSelectionAndOnAir,
} from '../library-tabs-console'
import {
  clickEditor,
  clickMode,
  clickQuickStart,
  fillEditor,
  readEditor,
  readOutputText,
  readPresentButtonRect,
  replaceAction,
  revealPresentNow,
} from '../notices-console'
import {
  expectGeometryUnmoved,
  readConsoleGeometry,
  readLeftColumnClipping,
  readOutputTitle,
  setViewport,
  waitForOnAirTitle,
  waitForOutputTitle,
} from '../operator-console'
import { readQueue } from '../queue-console'
import type { FlowStep } from '../run-flow'

type Windows = {
  onConsole: (browser: Browser) => void
  onOutput: (browser: Browser) => void
}

const noticeTitle = 'Impl233 notice'
const noticeText = 'Please move your car to the side lot.'
const sideways = `document.documentElement.scrollWidth - innerWidth`

/** Whether every tab sits fully inside the strip, at one height, and the strip never has to scroll. */
const stripFit = `(() => {
  const strip = document.querySelector('[data-library-tab-strip]')
  const box = strip.getBoundingClientRect()
  const tabs = [...strip.querySelectorAll('[data-library-tab]')].map((tab) => tab.getBoundingClientRect())
  return JSON.stringify({
    count: tabs.length,
    heights: [...new Set(tabs.map((tab) => Math.round(tab.height)))],
    outside: tabs.filter((tab) => tab.left < box.left - 1 || tab.right > box.right + 1 || tab.top < box.top - 1 || tab.bottom > box.bottom + 1).length,
    scrolls: strip.scrollWidth > strip.clientWidth,
  })
})()`

/** Steps 65 to 68 of quick-present: the Notices tab (#233). */
export function createNoticesSteps({ onConsole, onOutput }: Windows): FlowStep[] {
  return [
    {
      name: 'In the Notices tab, Add to Queue only queues and Present now alone puts the notice on air, with nothing moving under the pointer',
      async run({ browser, screenshot }) {
        onConsole(browser)
        openLibraryTab(browser, 'notices')
        browser.run(['wait', '[data-library-notice-editor]'])
        const rowsBefore = readQueue(browser).rows.length
        fillEditor(browser, 'title', noticeTitle)
        fillEditor(browser, 'textarea', noticeText)
        onOutput(browser)
        const outputBefore = readOutputTitle(browser)
        onConsole(browser)
        const baseline = readConsoleGeometry(browser)
        const presentBefore = readPresentButtonRect(browser)
        clickEditor(browser, 'add')
        await delay(500)
        const queued = readQueue(browser).rows
        if (
          queued.length !== rowsBefore + 1 ||
          queued[queued.length - 1] !== noticeTitle
        ) {
          throw new Error(
            `Add to Queue should add the notice, saw ${JSON.stringify(queued)}`,
          )
        }
        onOutput(browser)
        if (readOutputTitle(browser) !== outputBefore) {
          throw new Error('Add to Queue changed /output')
        }
        onConsole(browser)
        expectGeometryUnmoved(
          baseline,
          readConsoleGeometry(browser),
          'after Add to Queue',
        )
        if (readEditor(browser).text !== noticeText) {
          throw new Error('Add to Queue cleared the draft')
        }
        clickEditor(browser, 'present')
        onOutput(browser)
        waitForOutputTitle(browser, noticeTitle)
        const shown = readOutputText(browser)
        if (!shown.includes(noticeText)) {
          throw new Error(`/output should show the notice text, saw "${shown}"`)
        }
        screenshot('output-notice')
        onConsole(browser)
        waitForOnAirTitle(browser, noticeTitle)
        expectGeometryUnmoved(baseline, readConsoleGeometry(browser), 'after Present now')
        const presentAfter = readPresentButtonRect(browser).join()
        if (presentAfter !== presentBefore.join()) {
          throw new Error(
            `Present now moved under the pointer: ${presentBefore.join()} -> ${presentAfter}`,
          )
        }
        const after = readEditor(browser)
        if (after.text !== noticeText || !/presented/i.test(after.status)) {
          throw new Error(
            `the draft should stay and say it presented, saw ${JSON.stringify(after)}`,
          )
        }
        screenshot('console-notices')
      },
    },
    {
      name: 'The notice draft survives tab switches and Text or Timer, a Quick start over typed text asks first, and only Clear empties it',
      run({ browser, screenshot }) {
        onConsole(browser)
        openLibraryTab(browser, 'notices')
        const before = readEditor(browser)
        const selection = readSelectionAndOnAir(browser)
        for (const tab of ['quran', 'hadith', 'duas', 'notices']) {
          openLibraryTab(browser, tab)
        }
        clickMode(browser, 'Timer')
        clickMode(browser, 'Text')
        const kept = readEditor(browser)
        if (
          kept.title !== before.title ||
          kept.text !== before.text ||
          kept.text === ''
        ) {
          throw new Error(
            `tab or mode switches changed the draft: ${JSON.stringify({ before, kept })}`,
          )
        }
        clickQuickStart(browser, 'Parking / towing')
        browser.run(['wait', '[data-custom-content-replace]'])
        const prompt = readEditor(browser)
        if (prompt.text !== before.text || prompt.focus !== 'keep') {
          throw new Error(
            `the prompt should leave the draft and focus Keep draft: ${JSON.stringify(prompt)}`,
          )
        }
        screenshot('console-notices-replace-prompt')
        browser.run(['click', replaceAction('keep')])
        if (
          readEditor(browser).text !== before.text ||
          readEditor(browser).replacePrompt
        ) {
          throw new Error('Keep draft should close the prompt and keep the text')
        }
        clickQuickStart(browser, 'Parking / towing')
        browser.run(['wait', '[data-custom-content-replace]'])
        browser.run(['click', replaceAction('replace')])
        if (readEditor(browser).text !== 'Vehicle [plate number] towing now.') {
          throw new Error(
            `Replace draft should load the quick start, saw ${JSON.stringify(readEditor(browser))}`,
          )
        }
        clickQuickStart(browser, 'Maintain silence')
        if (
          readEditor(browser).replacePrompt ||
          readEditor(browser).text !== 'Please maintain silence in the hall.'
        ) {
          throw new Error('a quick start over an unedited quick start needs no prompt')
        }
        fillEditor(browser, 'textarea', 'Edited by the operator')
        clickQuickStart(browser, 'Ladies section')
        browser.run(['wait', '[data-custom-content-replace]'])
        browser.run(['click', replaceAction('keep')])
        if (readEditor(browser).text !== 'Edited by the operator') {
          throw new Error('an edited quick start was replaced without asking')
        }
        clickEditor(browser, 'clear')
        const cleared = readEditor(browser)
        if (cleared.text !== '' || cleared.title !== '') {
          throw new Error(`Clear should empty the draft, saw ${JSON.stringify(cleared)}`)
        }
        clickQuickStart(browser, 'Ladies section')
        if (readEditor(browser).replacePrompt || readEditor(browser).text === '') {
          throw new Error('an empty draft should take a quick start without asking')
        }
        const after = readSelectionAndOnAir(browser)
        if (after.selected !== selection.selected || after.onAir !== selection.onAir) {
          throw new Error(
            'editing a notice draft changed the selection or what is on air',
          )
        }
        clickEditor(browser, 'clear')
      },
    },
    {
      name: 'A timer written in the Notices tab starts at Present now, not at Add to Queue, and the output shows its label and a clock',
      async run({ browser }) {
        onConsole(browser)
        openLibraryTab(browser, 'notices')
        clickMode(browser, 'Timer')
        fillEditor(browser, 'timerLabel', 'Impl233 timer in:')
        fillEditor(browser, 'timerMinutes', '5')
        const rows = readQueue(browser).rows.length
        clickEditor(browser, 'add')
        await delay(400)
        onOutput(browser)
        if (readOutputText(browser).includes('Impl233 timer in:')) {
          throw new Error('Add to Queue started the timer on /output')
        }
        onConsole(browser)
        if (readQueue(browser).rows.length !== rows + 1) {
          throw new Error('Add to Queue should add the timer')
        }
        clickEditor(browser, 'present')
        onOutput(browser)
        browser.run([
          'wait',
          '--fn',
          `/Impl233 timer in:\\s*\\d{1,2}:\\d{2}/.test(document.body.innerText)`,
        ])
        const clock = /Impl233 timer in:\s*(\d{1,2}):(\d{2})/.exec(
          readOutputText(browser),
        )
        const remaining = clock ? Number(clock[1]) * 60 + Number(clock[2]) : Number.NaN
        if (!(remaining > 0 && remaining <= 300)) {
          throw new Error(
            `a 5 minute timer started at Present now should read 5:00 or less, saw "${clock?.[0] ?? 'no clock'}"`,
          )
        }
        onConsole(browser)
        clickMode(browser, 'Text')
        clickEditor(browser, 'clear')
      },
    },
    {
      name: 'The Notices and Duas lists sit inside the Library at 1440x900, 1280x720, 1024x768, 1440x600 and 390x844, typing in the editor never moves the stage, and Present now is reachable and a real click on it moves nothing',
      async run({ browser, screenshot }) {
        const sizes: ReadonlyArray<readonly [number, number]> = [
          [1440, 900],
          [1280, 720],
          [1024, 768],
          [1440, 600],
          [390, 844],
        ]
        for (const [width, height] of sizes) {
          onConsole(browser)
          setViewport(browser, width, height)
          // The wrapped strip is inside the Library box: switching tabs must not move the stage
          // or the Library box itself, whichever tab is active.
          const libraryBox = () =>
            String(
              browser.evaluate(
                `(() => { const r = document.querySelector('[data-console-library]').getBoundingClientRect(); return [r.top, r.left, r.width].map(Math.round).join(',') })()`,
              ),
            )
          for (const tab of ['notices', 'duas']) {
            // Each tab is compared with the Quran tab at the top of the page, since the
            // notice step below scrolls the page to its editor.
            openLibraryTab(browser, 'quran')
            browser.evaluate(`window.scrollTo(0, 0)`)
            await delay(300)
            const beforeTabs = readConsoleGeometry(browser)
            const libraryBefore = libraryBox()
            openLibraryTab(browser, tab)
            await delay(300)
            expectGeometryUnmoved(
              beforeTabs,
              readConsoleGeometry(browser),
              `after opening the ${tab} tab at ${width}x${height}`,
            )
            if (libraryBox() !== libraryBefore) {
              throw new Error(
                `the Library box moved on the ${tab} tab at ${width}x${height}: ${libraryBefore} -> ${libraryBox()}`,
              )
            }
            if (tab === 'notices') {
              // Where the page scrolls, bring the editor into view first: the tool's own click
              // scrolls the page, which is not what a typing operator does.
              browser.evaluate(
                `document.querySelector('#custom-content-primary-text')?.scrollIntoView({ block: 'center' })`,
              )
              clickEditor(browser, 'textarea')
              const baseline = readConsoleGeometry(browser)
              fillEditor(browser, 'textarea', noticeText)
              await delay(300)
              expectGeometryUnmoved(
                baseline,
                readConsoleGeometry(browser),
                `after typing in the notice editor at ${width}x${height}`,
              )
              const reach = revealPresentNow(browser)
              if (!reach.inViewport || !reach.uncovered) {
                throw new Error(
                  `Present now is not reachable at ${width}x${height}: ${JSON.stringify(reach)}`,
                )
              }
              await delay(200)
              const beforeClick = readConsoleGeometry(browser)
              screenshot(`console-notices-${width}x${height}`)
              clickEditor(browser, 'present')
              await delay(500)
              expectGeometryUnmoved(
                beforeClick,
                readConsoleGeometry(browser),
                `after a real click on Present now at ${width}x${height}`,
              )
              if (!/presented/i.test(readEditor(browser).status)) {
                throw new Error(`Present now did nothing at ${width}x${height}`)
              }
              clickEditor(browser, 'clear')
            } else {
              screenshot(`console-duas-${width}x${height}`)
            }
            const strip = JSON.parse(String(browser.evaluate(stripFit))) as {
              count: number
              heights: number[]
              outside: number
              scrolls: boolean
            }
            // The five tabs wrap onto a second row where they do not fit; none may be cut off.
            if (strip.count < 5 || strip.outside > 0 || strip.scrolls || strip.heights.length !== 1) {
              throw new Error(
                `the tab strip is not whole at ${width}x${height}: ${JSON.stringify(strip)}`,
              )
            }
            const clipped = readLeftColumnClipping(browser)
            const overflow = Number(browser.evaluate(sideways))
            if (clipped.length > 0 || overflow > 0) {
              throw new Error(
                `${tab} at ${width}x${height}: ${JSON.stringify({ clipped, overflow })}`,
              )
            }
          }
        }
        onConsole(browser)
        openLibraryTab(browser, 'quran')
        if (readPressedTab(browser) !== 'quran') {
          throw new Error('the Quran tab should be open again')
        }
      },
    },
  ]
}
