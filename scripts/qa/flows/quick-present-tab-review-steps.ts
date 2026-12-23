import { setTimeout as delay } from 'node:timers/promises'

import type { Browser } from '../agent-browser'
import {
  hadithRow,
  hadithTitle,
  openLibraryTab,
  readPressedTab,
  readSelectionAndOnAir,
  waitForHadithList,
  waitForLibraryTab,
} from '../library-tabs-console'
import { readOutputTitle, waitForSelectedTitle } from '../operator-console'
import type { FlowStep } from '../run-flow'

type Windows = {
  onConsole: (browser: Browser) => void
  onOutput: (browser: Browser) => void
}

const tabStorageKey = 'wilayah-presenter:v3:library-tab'
const edgeButton = '[data-library-browse="hadith"] [data-library-edge="later"] button'
const selectedFrame = 'section[aria-label^="Selected slide"]'

/** Dispatches the keydown a Mac sends for Option+2 on `selector` and reports whether it was cancelled. */
const optionTwo = (selector: string) => `(() => {
  const node = document.querySelector(${JSON.stringify(selector)})
  const event = new KeyboardEvent('keydown', { key: '™', code: 'Digit2', altKey: true, bubbles: true, cancelable: true })
  return JSON.stringify({ found: Boolean(node), prevented: !node.dispatchEvent(event) })
})()`

const keyResult = (browser: Browser, selector: string) =>
  JSON.parse(String(browser.evaluate(optionTwo(selector)))) as {
    found: boolean
    prevented: boolean
  }

/**
 * Steps 59 to 61 of quick-present, from the review of #232: Alt+digit leaves other text
 * fields and dialogs alone, a paging button keeps focus so Enter never presents, and a reload
 * keeps the active Library tab.
 */
export function createTabReviewSteps({ onConsole, onOutput }: Windows): FlowStep[] {
  return [
    {
      name: 'Alt+digit is left alone in the prepared text editor and behind the help popover, where Option+digit still types and nothing switches tab',
      run({ browser }) {
        onConsole(browser)
        openLibraryTab(browser, 'quran')
        browser.run(['wait', 'textarea[data-prepared-text-editor]'])
        const editor = keyResult(browser, 'textarea[data-prepared-text-editor]')
        if (!editor.found || editor.prevented || readPressedTab(browser) !== 'quran') {
          throw new Error(
            `Option+2 in the prepared text must type, not switch tabs: ${JSON.stringify(editor)}`,
          )
        }
        browser.run(['click', 'button[title="Help"]'])
        browser.run(['wait', '[data-operator-help-popover]'])
        const help = keyResult(browser, '[data-operator-help-popover] button')
        const behind = readPressedTab(browser)
        browser.run(['click', 'button[aria-label="Close help"]'])
        if (!help.found || help.prevented || behind !== 'quran') {
          throw new Error(
            `Alt+2 behind the help popover must not switch tabs: ${JSON.stringify({ help, behind })}`,
          )
        }
      },
    },
    {
      name: 'Enter on a Hadith paging button keeps focus there, and a second Enter puts nothing on air',
      async run({ browser }) {
        onConsole(browser)
        openLibraryTab(browser, 'hadith')
        waitForHadithList(browser)
        browser.run(['click', hadithRow(3)])
        waitForSelectedTitle(browser, hadithTitle(3))
        const before = readSelectionAndOnAir(browser)
        onOutput(browser)
        const outputBefore = readOutputTitle(browser)
        onConsole(browser)
        browser.run(['focus', edgeButton])
        for (const attempt of [1, 2]) {
          browser.run(['press', 'Enter'])
          await delay(700)
          const focused = String(
            browser.evaluate(
              `document.activeElement?.closest('[data-library-edge]')?.getAttribute('data-library-edge') ?? document.activeElement?.tagName ?? ''`,
            ),
          )
          if (focused !== 'later') {
            throw new Error(
              `after Enter ${attempt} on the paging button focus is on "${focused}", not the button`,
            )
          }
        }
        const after = readSelectionAndOnAir(browser)
        onOutput(browser)
        const outputAfter = readOutputTitle(browser)
        onConsole(browser)
        if (
          after.onAir !== before.onAir ||
          after.selected !== before.selected ||
          outputAfter !== outputBefore
        ) {
          throw new Error(
            `Enter on the paging button changed what is on air: ${JSON.stringify({ before, after, outputBefore, outputAfter })}`,
          )
        }
      },
    },
    {
      name: 'A reload keeps the active Library tab, opens the tab that owns the selection when none is remembered, and ignores an unknown stored tab',
      run({ browser }) {
        onConsole(browser)
        const reloaded = (expected: string) => {
          browser.run(['reload'])
          browser.run(['wait', selectedFrame])
          waitForLibraryTab(browser, expected)
        }
        openLibraryTab(browser, 'hadith')
        waitForHadithList(browser)
        browser.run(['click', hadithRow(4)])
        waitForSelectedTitle(browser, hadithTitle(4))
        reloaded('hadith')
        browser.evaluate(`localStorage.removeItem(${JSON.stringify(tabStorageKey)})`)
        reloaded('hadith')
        browser.evaluate(`localStorage.setItem(${JSON.stringify(tabStorageKey)}, 'gone')`)
        reloaded('hadith')
        openLibraryTab(browser, 'quran')
        reloaded('quran')
      },
    },
  ]
}
