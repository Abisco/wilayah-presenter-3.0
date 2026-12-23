import { setTimeout as delay } from 'node:timers/promises'

import type { Browser } from '../agent-browser'
import {
  expectGeometryUnmoved,
  presentFromSearch,
  readConsoleGeometry,
  readOutputTitle,
  setViewport,
  waitForOutputTitle,
} from '../operator-console'
import {
  addToQueue,
  clickQueueRow,
  clickStart,
  expectQueue,
  readButtonContrast,
  readFocus,
  readQueue,
  readStartBar,
  readStepButtons,
  removeQueueRow,
  searchFor,
  selectSearchResult,
} from '../queue-console'
import type { FlowStep } from '../run-flow'

const title = (verse: number) => `Al-Baqarah 2:${verse}`
const nextCard = 'button[aria-label^="Next:"]'

type Windows = {
  onConsole: (browser: Browser) => void
  onOutput: (browser: Browser) => void
}

/**
 * Steps 38 to 51 of quick-present: the Queue, Start, and the arrows following the list the
 * last selection came from (#234). The Queue holds 2:255, 2:260 and 2:262, which is not the
 * Library's order, so an arrow that follows the wrong list lands on the wrong verse.
 */
export function createQueueSteps({ onConsole, onOutput }: Windows): FlowStep[] {
  const expectOutput = (browser: Browser, verse: number) => {
    onOutput(browser)
    waitForOutputTitle(browser, title(verse))
    onConsole(browser)
  }

  /** The hall must not have moved: a settled wait, then a read, never a wait for a change. */
  const expectOutputStill = async (browser: Browser, verse: number, what: string) => {
    await delay(500)
    onOutput(browser)
    const seen = readOutputTitle(browser)
    onConsole(browser)
    if (seen !== title(verse)) {
      throw new Error(`${what}: /output should stay on ${title(verse)}, saw ${seen}`)
    }
  }

  const expectFocusOnPresent = (browser: Browser) => {
    const focus = readFocus(browser)
    if (focus !== 'Present') {
      throw new Error(`focus should land on Present after a click, saw ${focus}`)
    }
  }

  return [
    {
      name: 'Adding 2:255, 2:260 and 2:262 to the Queue leaves /output, the selection and the Library arrows alone',
      async run({ browser, screenshot }) {
        onConsole(browser)
        // The Library steps before this one leave another verse on air.
        presentFromSearch(browser, '2:255', title(255))
        expectOutput(browser, 255)
        addToQueue(browser, '2:255', 'quran:2:255')
        addToQueue(browser, '2:260', 'quran:2:260')
        addToQueue(browser, '2:262', 'quran:2:262')
        expectQueue(
          browser,
          {
            rows: [title(255), title(260), title(262)],
            arrowsFollow: 'library',
            followingRow: 0,
            startDisabled: false,
            selectedTitle: title(255),
          },
          'after adding three rows',
        )
        await expectOutputStill(browser, 255, 'adding to the Queue')
        screenshot('console-queue')
      },
    },
    {
      name: 'Start with 2:256 on air puts the first Queue row, 2:255, on /output and the arrows follow the Queue',
      run({ browser, screenshot }) {
        onConsole(browser)
        browser.run(['click', nextCard])
        expectOutput(browser, 256)
        clickStart(browser)
        expectOutput(browser, 255)
        expectQueue(
          browser,
          {
            arrowsFollow: 'queue',
            followingRow: 1,
            selectedTitle: title(255),
            presentState: 'on-air',
            nextFollows: 'queue',
            previousFollows: 'queue',
          },
          'after Start',
        )
        expectFocusOnPresent(browser)
        if (!readQueue(browser).nextLabel.includes(title(260))) {
          throw new Error(
            `the Next card should name the Queue's second row, saw "${readQueue(browser).nextLabel}"`,
          )
        }
        screenshot('console-started')
      },
    },
    {
      name: 'Next follows the Queue to 2:260, not the Library verse 2:256',
      run({ browser }) {
        onConsole(browser)
        browser.run(['click', nextCard])
        expectOutput(browser, 260)
        expectQueue(
          browser,
          { arrowsFollow: 'queue', followingRow: 2, selectedTitle: title(260) },
          'after Next in the Queue',
        )
      },
    },
    {
      name: 'Picking 2:253 from search only selects it, and the arrows go back to the Library',
      async run({ browser, screenshot }) {
        onConsole(browser)
        selectSearchResult(browser, '2:253', 'quran:2:253')
        browser.run([
          'wait',
          '--fn',
          `document.querySelector('section[aria-label^="Selected slide"]')?.getAttribute('aria-label') === ${JSON.stringify(`Selected slide: ${title(253)}`)}`,
        ])
        expectQueue(
          browser,
          {
            arrowsFollow: 'library',
            followingRow: 0,
            selectedTitle: title(253),
            presentState: 'pending',
            nextFollows: 'library',
            previousFollows: 'library',
          },
          'after picking a Library verse',
        )
        if (!readQueue(browser).nextLabel.includes(title(254))) {
          throw new Error(
            `the Next card should name the Library's 2:254, saw "${readQueue(browser).nextLabel}"`,
          )
        }
        await expectOutputStill(browser, 260, 'picking a search result')
        screenshot('console-library-pick')
      },
    },
    {
      name: 'Next carries the output along the Library to 2:254',
      run({ browser }) {
        onConsole(browser)
        browser.run(['click', nextCard])
        expectOutput(browser, 254)
        expectQueue(
          browser,
          { arrowsFollow: 'library', selectedTitle: title(254), presentState: 'on-air' },
          'after Next in the Library',
        )
      },
    },
    {
      name: 'Clicking Queue row 2 only selects it, and Next then follows the Queue to row 3, 2:262',
      async run({ browser }) {
        onConsole(browser)
        clickQueueRow(browser, 2)
        browser.run([
          'wait',
          '--fn',
          `document.querySelector('section[aria-label^="Selected slide"]')?.getAttribute('aria-label') === ${JSON.stringify(`Selected slide: ${title(260)}`)}`,
        ])
        expectQueue(
          browser,
          {
            arrowsFollow: 'queue',
            followingRow: 2,
            selectedTitle: title(260),
            presentState: 'pending',
          },
          'after picking a Queue row',
        )
        expectFocusOnPresent(browser)
        await expectOutputStill(browser, 254, 'picking a Queue row')
        browser.run(['click', nextCard])
        expectOutput(browser, 262)
        expectQueue(
          browser,
          { arrowsFollow: 'queue', followingRow: 3, selectedTitle: title(262) },
          'after Next from row 2',
        )
      },
    },
    {
      name: 'Removing the on-air row keeps 2:262 on /output and moves only the selection to 2:260',
      async run({ browser }) {
        onConsole(browser)
        removeQueueRow(browser, title(262))
        expectQueue(
          browser,
          {
            rows: [title(255), title(260)],
            arrowsFollow: 'queue',
            followingRow: 2,
            selectedTitle: title(260),
            presentState: 'pending',
          },
          'after removing the on-air row',
        )
        await expectOutputStill(browser, 262, 'removing the on-air row')
      },
    },
    {
      name: 'Removing every row disables Start with its reason, hands the arrows to the Library and leaves /output alone',
      async run({ browser, screenshot }) {
        onConsole(browser)
        removeQueueRow(browser, title(260))
        removeQueueRow(browser, title(255))
        expectQueue(
          browser,
          { rows: [], arrowsFollow: 'library', followingRow: 0, startDisabled: true },
          'after emptying the Queue',
        )
        if (!readQueue(browser).startReason.includes('The Queue is empty')) {
          throw new Error(
            `a disabled Start must say why, saw "${readQueue(browser).startReason}"`,
          )
        }
        await expectOutputStill(browser, 262, 'emptying the Queue')
        screenshot('console-queue-empty')
      },
    },
    {
      name: 'Start from the keyboard leaves focus on Present, and Enter afterwards never restarts the Queue',
      async run({ browser, screenshot }) {
        onConsole(browser)
        addToQueue(browser, '2:255', 'quran:2:255')
        addToQueue(browser, '2:255', 'quran:2:255')
        addToQueue(browser, '2:260', 'quran:2:260')
        browser.run(['focus', 'button[data-queue-start]'])
        browser.run(['press', 'Enter'])
        expectOutput(browser, 255)
        expectFocusOnPresent(browser)
        expectQueue(
          browser,
          { arrowsFollow: 'queue', followingRow: 1, presentState: 'on-air' },
          'after keyboard Start',
        )
        browser.run(['click', nextCard])
        expectOutput(browser, 255)
        browser.run(['focus', 'button[data-present-state]'])
        browser.run(['press', 'Enter'])
        await expectOutputStill(browser, 255, 'Enter after Start')
        expectQueue(
          browser,
          { followingRow: 2, startDisabled: true },
          'Enter after Start must not restart the Queue',
        )
        if (!readQueue(browser).startReason.includes('already running')) {
          throw new Error(
            `a running Queue must say why Start is off, saw "${readQueue(browser).startReason}"`,
          )
        }
        screenshot('console-running')
      },
    },
    {
      name: 'Next names the next row even when it holds the same verse, keeps focus at the end of the Queue and stays readable under the pointer',
      run({ browser }) {
        onConsole(browser)
        // Row 2 is a second 2:255, row 3 is 2:260: the Next card must name row 3 from row 2.
        if (!readQueue(browser).nextLabel.includes(title(260))) {
          throw new Error(
            `Next from row 2 should name 2:260, saw "${readQueue(browser).nextLabel}"`,
          )
        }
        browser.run(['click', nextCard])
        expectOutput(browser, 260)
        browser.run(['focus', nextCard])
        browser.run(['press', 'Space'])
        // At the end of the Queue Next goes nowhere, and focus stays on it instead of dropping.
        expectOutput(browser, 260)
        const focus = readFocus(browser)
        if (!focus.startsWith('Next:')) {
          throw new Error(
            `focus should stay on Next at the end of the Queue, saw ${focus}`,
          )
        }
        const label = readQueue(browser).nextLabel
        if (!label.includes('no item')) {
          throw new Error(`Next at the end should say there is no item, saw "${label}"`)
        }
        // Hovering the disabled Next must not paint its text and fill the same colour.
        browser.run(['hover', nextCard])
        const contrast = readButtonContrast(browser, nextCard)
        browser.run(['hover', 'body'])
        if (contrast < 4.5) {
          throw new Error(
            `the end-of-Queue Next card is unreadable under the pointer: ${contrast.toFixed(2)}:1`,
          )
        }
        removeQueueRow(browser, title(260))
        removeQueueRow(browser, title(255))
        removeQueueRow(browser, title(255))
      },
    },
    {
      name: 'The Queue and Library tags sit fully inside Next and Previous, beside the reference, at 4.5:1 contrast, at 1440, 1280, 1024 and 390',
      async run({ browser, screenshot }) {
        onConsole(browser)
        addToQueue(browser, '2:255', 'quran:2:255')
        addToQueue(browser, '2:260', 'quran:2:260')
        const states: [string, () => void][] = [
          ['Library', () => selectSearchResult(browser, '2:253', 'quran:2:253')],
          ['Queue', () => clickQueueRow(browser, 1)],
        ]
        for (const [list, pick] of states) {
          pick()
          for (const [width, height] of [
            [1440, 900],
            [1280, 720],
            [1024, 768],
            [390, 844],
          ] as const) {
            setViewport(browser, width, height)
            await delay(300)
            const buttons = readStepButtons(browser)
            screenshot(`console-step-tags-${list.toLowerCase()}-${width}`)
            for (const [name, reading] of Object.entries(buttons)) {
              if (!reading) {
                throw new Error(`${name} has no list tag at ${width}x${height}`)
              }
              const problems = [
                reading.tag.toLowerCase() === list.toLowerCase()
                  ? ''
                  : `says ${reading.tag}`,
                reading.contained ? '' : 'the tag overhangs or is cut off',
                reading.referenceVisible ? '' : 'the reference is not visible',
                reading.contrast >= 4.5
                  ? ''
                  : `contrast ${reading.contrast.toFixed(2)}:1`,
              ].filter(Boolean)
              if (problems.length > 0) {
                throw new Error(
                  `${name} while following the ${list} at ${width}x${height}: ${problems.join(', ')}`,
                )
              }
            }
          }
          setViewport(browser, 1440, 900)
        }
        removeQueueRow(browser, title(260))
        removeQueueRow(browser, title(255))
      },
    },
    {
      name: 'Emptying a running Queue anchors the arrows at the on-air slide, so Next goes on from it, not from the older Library pick',
      run({ browser, screenshot }) {
        onConsole(browser)
        addToQueue(browser, '2:255', 'quran:2:255')
        addToQueue(browser, '2:260', 'quran:2:260')
        clickStart(browser)
        expectOutput(browser, 255)
        browser.run(['click', nextCard])
        expectOutput(browser, 260)
        removeQueueRow(browser, title(255))
        removeQueueRow(browser, title(260))
        expectQueue(
          browser,
          { arrowsFollow: 'library', presentState: 'on-air' },
          'after emptying',
        )
        if (readQueue(browser).selectedTitle !== title(260)) {
          throw new Error(
            `the selection should move to the on-air ${title(260)}, saw ${readQueue(browser).selectedTitle}`,
          )
        }
        screenshot('console-emptied-anchor')
        browser.run(['click', nextCard])
        expectOutput(browser, 261)
      },
    },
    {
      name: 'Start stays in view next to the hall at 1024x768 and 390x844, and a real click on it starts the Queue',
      async run({ browser, screenshot }) {
        onConsole(browser)
        for (const [width, height] of [
          [1024, 768],
          [390, 844],
        ] as const) {
          setViewport(browser, width, height)
          await delay(600)
          addToQueue(browser, '2:255', 'quran:2:255')
          addToQueue(browser, '2:260', 'quran:2:260')
          browser.evaluate('window.scrollTo(0, 0)')
          await delay(300)
          const bar = readStartBar(browser)
          screenshot(`console-start-bar-${width}x${height}`)
          if (!bar || bar.top < 0 || bar.bottom > bar.height || bar.scrollX !== 0) {
            throw new Error(
              `the Start bar is not in view at ${width}x${height}: ${JSON.stringify(bar)}`,
            )
          }
          browser.run(['click', 'button[data-queue-start-compact]'])
          expectOutput(browser, 255)
          expectFocusOnPresent(browser)
          removeQueueRow(browser, title(260))
          removeQueueRow(browser, title(255))
        }
        setViewport(browser, 1440, 900)
      },
    },
    {
      name: 'Shift+Enter in the search keeps the newest Queue row in view at 1440x900, scrolling only the Queue column',
      async run({ browser, screenshot }) {
        onConsole(browser)
        setViewport(browser, 1440, 900)
        await delay(600)
        const baseline = readConsoleGeometry(browser)
        const rows = 14
        for (let count = 1; count <= rows; count += 1) {
          searchFor(browser, '2:255', 'quran:2:255')
          browser.run(['press', 'Shift+Enter'])
          browser.run([
            'wait',
            '--fn',
            `document.querySelectorAll('[data-queue-row]').length === ${count}`,
          ])
        }
        await delay(300)
        const column = JSON.parse(
          String(
            browser.evaluate(`(() => {
              const column = document.querySelector('[data-operator-side-column]')
              const box = column.getBoundingClientRect()
              const row = document.querySelector('[data-queue-row="${rows}"]').getBoundingClientRect()
              return JSON.stringify({
                scrolls: column.scrollHeight > column.clientHeight + 1,
                inView: row.top >= box.top - 1 && row.bottom <= box.bottom + 1,
              })
            })()`),
          ),
        ) as { scrolls: boolean; inView: boolean }
        screenshot('console-queue-full')
        if (!column.scrolls) {
          throw new Error('the Queue should overflow its column with 14 rows at 1440x900')
        }
        if (!column.inView) {
          throw new Error('the newest Queue row is below the fold after Shift+Enter')
        }
        expectGeometryUnmoved(
          baseline,
          readConsoleGeometry(browser),
          'adding to the Queue',
        )
        for (let count = 0; count < rows; count += 1) {
          removeQueueRow(browser, title(255))
        }
      },
    },
  ]
}
