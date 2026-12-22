import { setTimeout as delay } from 'node:timers/promises'

import type { Browser } from '../agent-browser'
import { readOutputTitle, waitForOutputTitle } from '../operator-console'
import {
  addToQueue,
  clickQueueRow,
  clickStart,
  expectQueue,
  readFocus,
  readQueue,
  removeQueueRow,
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
 * Steps 26 to 33 of quick-present: the Queue, Start, and the arrows following the list the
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
  ]
}
