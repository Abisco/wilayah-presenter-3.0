import { setTimeout as delay } from 'node:timers/promises'

import type { Browser } from '../agent-browser'
import {
  expectGeometryUnmoved,
  librarySearchInput,
  readConsoleGeometry,
  readOutputTitle,
  setViewport,
  waitForOutputTitle,
  waitForSelectedTitle,
} from '../operator-console'
import {
  clearLibrarySearch,
  hadithPrefix,
  hadithRow,
  hadithSearchInput,
  hadithTitle,
  expectKnownStart,
  openLibraryTab,
  readHadithBrowse,
  readPressedTab,
  readSearchResultIds,
  readSelectionAndOnAir,
  waitForHadithList,
  waitForLibraryTab,
  waitForSearchSettled,
} from '../library-tabs-console'
import type { FlowStep } from '../run-flow'
import { createTabReviewSteps } from './quick-present-tab-review-steps'

type Windows = {
  onConsole: (browser: Browser) => void
  onOutput: (browser: Browser) => void
}

const nextCard = 'button[aria-label^="Next:"]'
const previousCard = 'button[aria-label^="Previous:"]'

const label = (browser: Browser, selector: string) =>
  String(
    browser.evaluate(
      `document.querySelector('${selector}')?.getAttribute('aria-label') ?? ''`,
    ),
  )

/** The input event a Mac sends for Option+digit: the physical key is a digit, the character a symbol. */
const optionDigit = (selector: string, code: string, character: string) => `(() => {
  const input = document.querySelector(${JSON.stringify(selector)})
  const event = new KeyboardEvent('keydown', { key: ${JSON.stringify(character)}, code: ${JSON.stringify(code)}, altKey: true, bubbles: true, cancelable: true })
  const notCancelled = input.dispatchEvent(event)
  return JSON.stringify({ prevented: !notCancelled, value: input.value })
})()`

/**
 * Steps 52 to 61 of quick-present: the tab registry, Alt+digit tab keys, the Hadith tab with
 * browse and scoped search, the Quran reference hint and the scrolling tab strip (#232).
 */
export function createTabSteps(windows: Windows): FlowStep[] {
  const { onConsole, onOutput } = windows
  const expectOutputTitle = (browser: Browser, title: string) => {
    onOutput(browser)
    waitForOutputTitle(browser, title)
    onConsole(browser)
  }

  return [
    {
      name: 'Alt+digit switches Library tabs from inside the search box without typing a symbol, and a bare digit is not a tab key',
      run({ browser, screenshot }) {
        onConsole(browser)
        openLibraryTab(browser, 'quran')
        clearLibrarySearch(browser)
        browser.run(['click', librarySearchInput])
        browser.run(['type', librarySearchInput, 'ab'])
        browser.run(['press', 'Alt+2'])
        waitForLibraryTab(browser, 'hadith')
        const typed = String(
          browser.evaluate(
            `document.querySelector(${JSON.stringify(hadithSearchInput)}).value`,
          ),
        )
        if (typed !== 'ab') {
          throw new Error(
            `Alt+2 in the box should leave the text as typed, saw "${typed}"`,
          )
        }
        screenshot('console-hadith-tab')
        browser.run(['press', 'Alt+1'])
        waitForLibraryTab(browser, 'quran')
        // What a Mac sends: Option+2 reports a symbol as the key and must still switch, and
        // must be swallowed so the symbol is not typed. Alt+9 has no tab, so it is left alone.
        browser.run(['click', librarySearchInput])
        const symbol = JSON.parse(
          String(browser.evaluate(optionDigit(librarySearchInput, 'Digit2', '™'))),
        ) as {
          prevented: boolean
          value: string
        }
        waitForLibraryTab(browser, 'hadith')
        browser.run(['click', hadithSearchInput])
        const spare = JSON.parse(
          String(browser.evaluate(optionDigit(hadithSearchInput, 'Digit9', '‹'))),
        ) as { prevented: boolean; value: string }
        if (!symbol.prevented || spare.prevented) {
          throw new Error(
            `Option+digit with a tab is swallowed and one without is not, saw ${JSON.stringify({ symbol, spare })}`,
          )
        }
        if (readPressedTab(browser) !== 'hadith') {
          throw new Error('Alt+9 has no tab and must leave the Library where it was')
        }
        browser.run(['press', 'Alt+1'])
        waitForLibraryTab(browser, 'quran')
        clearLibrarySearch(browser)
        browser.run(['click', librarySearchInput])
        browser.run(['type', librarySearchInput, '2'])
        const bare = String(
          browser.evaluate(
            `document.querySelector(${JSON.stringify(librarySearchInput)}).value`,
          ),
        )
        if (bare !== '2' || readPressedTab(browser) !== 'quran') {
          throw new Error(
            `a bare digit types a digit and never switches tab, saw "${bare}"`,
          )
        }
        clearLibrarySearch(browser)
      },
    },
    {
      name: 'Switching tabs with the keys or the mouse leaves the selection, what is on air, /output and the stage alone',
      async run({ browser }) {
        onConsole(browser)
        openLibraryTab(browser, 'quran')
        const before = readSelectionAndOnAir(browser)
        const geometry = readConsoleGeometry(browser)
        onOutput(browser)
        const outputBefore = readOutputTitle(browser)
        onConsole(browser)
        for (const key of ['Alt+2', 'Alt+3', 'Alt+4', 'Alt+1', 'Alt+2']) {
          browser.run(['press', key])
        }
        openLibraryTab(browser, 'duas')
        openLibraryTab(browser, 'notices')
        openLibraryTab(browser, 'quran')
        await delay(500)
        const after = readSelectionAndOnAir(browser)
        if (before.selected !== after.selected || before.onAir !== after.onAir) {
          throw new Error(
            `a tab switch changed the console: ${JSON.stringify(before)} then ${JSON.stringify(after)}`,
          )
        }
        expectGeometryUnmoved(
          geometry,
          readConsoleGeometry(browser),
          'after switching tabs',
        )
        onOutput(browser)
        const outputAfter = readOutputTitle(browser)
        onConsole(browser)
        if (outputBefore !== outputAfter) {
          throw new Error(
            `a tab switch changed /output from ${outputBefore} to ${outputAfter}`,
          )
        }
      },
    },
    {
      name: 'The Hadith tab pages both ways with its end shown, a click only selects, Next names the next hadith, and Present then Next carry the output',
      async run({ browser, screenshot }) {
        onConsole(browser)
        openLibraryTab(browser, 'hadith')
        waitForHadithList(browser)
        const opened = readHadithBrowse(browser)
        if (opened.numbers.length < 2 || opened.earlier !== 'ended' || !opened.heading) {
          throw new Error(
            `Hadith should open at hadith 1 with its chapter, saw ${JSON.stringify(opened)}`,
          )
        }
        expectKnownStart(opened, 'Hadith at hadith 1')
        browser.run([
          'click',
          '[data-library-browse="hadith"] [data-library-edge="later"] button',
        ])
        browser.run([
          'wait',
          '[data-library-browse="hadith"] [data-library-edge-state="ended"][data-library-edge="later"]',
        ])
        const paged = readHadithBrowse(browser)
        const numbers = paged.numbers.join(',')
        if (numbers !== [1, 2, 3, 4, 5, 6, 7, 8, 9].join(',')) {
          throw new Error(`paging later should end at hadith 9, saw ${numbers}`)
        }
        screenshot('console-hadith-browse')
        const outputBefore = (() => {
          onOutput(browser)
          const title = readOutputTitle(browser)
          onConsole(browser)
          return title
        })()
        const baseline = readConsoleGeometry(browser)
        browser.run(['click', hadithRow(6)])
        await delay(500)
        expectGeometryUnmoved(
          baseline,
          readConsoleGeometry(browser),
          'after a real click on a hadith row',
        )
        waitForSelectedTitle(browser, hadithTitle(6))
        const picked = readHadithBrowse(browser)
        if (picked.selected !== 6 || picked.tabStops !== 1) {
          throw new Error(
            `the picked hadith should be the one tab stop, saw ${JSON.stringify(picked)}`,
          )
        }
        const pending = String(
          browser.evaluate(
            `document.querySelector('[data-present-state]')?.getAttribute('data-present-state') ?? ''`,
          ),
        )
        if (pending !== 'pending') {
          throw new Error(
            `a click only selects: Present should read pending, saw ${pending}`,
          )
        }
        await delay(300)
        onOutput(browser)
        const outputAfterClick = readOutputTitle(browser)
        onConsole(browser)
        if (outputAfterClick !== outputBefore) {
          throw new Error(`selecting a hadith changed /output to ${outputAfterClick}`)
        }
        const next = label(browser, nextCard)
        const previous = label(browser, previousCard)
        if (!next.includes('Hadith 7') || !previous.includes('Hadith 5')) {
          throw new Error(
            `Next and Previous should name hadith 7 and 5, saw "${next}" and "${previous}"`,
          )
        }
        browser.run(['press', 'Enter'])
        expectOutputTitle(browser, hadithTitle(6))
        browser.run(['press', 'ArrowRight'])
        expectOutputTitle(browser, hadithTitle(7))
        const carried = readHadithBrowse(browser)
        if (carried.selected !== 7) {
          throw new Error(
            `the list should follow Next to hadith 7, saw ${JSON.stringify(carried)}`,
          )
        }
      },
    },
    {
      name: 'A hadith opened from search still has neighbours: Next and Previous name the hadith either side, never End',
      run({ browser }) {
        onConsole(browser)
        openLibraryTab(browser, 'hadith')
        browser.run(['fill', hadithSearchInput, 'Hadith 4, Book 2'])
        browser.run([
          'wait',
          '--fn',
          `[...document.querySelectorAll('[data-library-search-results] button[data-library-slide-id]')].some((b) => b.getAttribute('data-library-slide-id') === ${JSON.stringify(`${hadithPrefix}4`)})`,
        ])
        browser.run([
          'click',
          `[data-library-search-results] button[data-library-slide-id="${hadithPrefix}4"]`,
        ])
        waitForSelectedTitle(browser, hadithTitle(4))
        const next = label(browser, nextCard)
        const previous = label(browser, previousCard)
        if (!next.includes('Hadith 5') || !previous.includes('Hadith 3')) {
          throw new Error(
            `Next and Previous should name hadith 5 and 3, saw "${next}" and "${previous}"`,
          )
        }
        clearLibrarySearch(browser)
      },
    },
    {
      name: 'Hadith search lists only hadith, and a Quran or Duas search never lists one',
      run({ browser }) {
        onConsole(browser)
        const idsFor = (
          tab: 'quran' | 'hadith' | 'duas',
          input: string,
          term: string,
        ) => {
          openLibraryTab(browser, tab)
          browser.run(['fill', input, term])
          waitForSearchSettled(browser)
          const ids = readSearchResultIds(browser)
          clearLibrarySearch(browser)
          return ids
        }
        const hadith = idsFor('hadith', hadithSearchInput, 'knowledge')
        if (hadith.length === 0 || hadith.some((id) => !id.startsWith('hadith:'))) {
          throw new Error(
            `Hadith search should list hadith only, saw ${JSON.stringify(hadith)}`,
          )
        }
        const verses = idsFor('hadith', hadithSearchInput, 'Kawthar')
        if (verses.length !== 0) {
          throw new Error(
            `Hadith search must never return Quran verses, saw ${JSON.stringify(verses)}`,
          )
        }
        const quran = idsFor('quran', librarySearchInput, 'knowledge')
        if (quran.some((id) => id.startsWith('hadith:'))) {
          throw new Error(
            `Quran search must never return hadith, saw ${JSON.stringify(quran)}`,
          )
        }
        const quranBook = idsFor('quran', librarySearchInput, 'Hadith 4, Book 2')
        if (quranBook.some((id) => id.startsWith('hadith:'))) {
          throw new Error(
            `Quran search must never return hadith, saw ${JSON.stringify(quranBook)}`,
          )
        }
        const duas = idsFor(
          'duas',
          '[data-console-library] input[aria-label="Search duas and ziyarat"]',
          'Hadith 4, Book 2',
        )
        if (duas.some((id) => id.startsWith('hadith:') || id.startsWith('quran:'))) {
          throw new Error(
            `Duas search must list neither hadith nor Quran, saw ${JSON.stringify(duas)}`,
          )
        }
        openLibraryTab(browser, 'quran')
      },
    },
    {
      name: 'A Quran reference typed in Hadith, Duas or Notices shows a one-line hint, and Search Quran opens the Quran tab with the same text',
      async run({ browser, screenshot }) {
        onConsole(browser)
        const before = readSelectionAndOnAir(browser)
        const hint = '[data-library-hint="quran-reference"]'
        for (const tab of ['hadith', 'duas', 'notices'] as const) {
          openLibraryTab(browser, tab)
          browser.run([
            'fill',
            '[data-console-library] input[aria-label^="Search"]',
            '2:255',
          ])
          browser.run(['wait', hint])
          const reading = JSON.parse(
            String(
              browser.evaluate(`(() => {
                const node = document.querySelector('${hint}')
                const box = node.getBoundingClientRect()
                return JSON.stringify({ text: node.textContent.trim(), height: Math.round(box.height), line: parseFloat(getComputedStyle(node).lineHeight) })
              })()`),
            ),
          ) as { text: string; height: number; line: number }
          if (
            !reading.text.startsWith('Looks like a Quran reference') ||
            reading.height > reading.line * 2.5 + 8
          ) {
            throw new Error(
              `${tab}: the hint should be one short line, saw ${JSON.stringify(reading)}`,
            )
          }
          if (tab === 'hadith') screenshot('console-quran-reference-hint')
          clearLibrarySearch(browser)
        }
        openLibraryTab(browser, 'quran')
        browser.run(['fill', librarySearchInput, '2:255'])
        await delay(400)
        const quranHint = String(
          browser.evaluate(`document.querySelectorAll('${hint}').length`),
        )
        if (quranHint !== '0') {
          throw new Error(
            'the Quran tab answers a reference itself and must not show the hint',
          )
        }
        clearLibrarySearch(browser)
        openLibraryTab(browser, 'hadith')
        browser.run(['fill', hadithSearchInput, '2:255'])
        browser.run(['wait', hint])
        browser.run(['click', `${hint} button`])
        waitForLibraryTab(browser, 'quran')
        browser.run([
          'wait',
          `[data-library-search-results] button[data-library-slide-id="quran:2:255"]`,
        ])
        const value = String(
          browser.evaluate(
            `document.querySelector(${JSON.stringify(librarySearchInput)}).value`,
          ),
        )
        const after = readSelectionAndOnAir(browser)
        if (
          value !== '2:255' ||
          before.selected !== after.selected ||
          before.onAir !== after.onAir
        ) {
          throw new Error(
            `Search Quran should keep the text and the selection, saw "${value}" ${JSON.stringify(after)}`,
          )
        }
        clearLibrarySearch(browser)
      },
    },
    {
      name: 'The tab strip scrolls sideways when its tabs do not fit and keeps the active tab in view, at 390x844 with no page scroll',
      run({ browser, screenshot }) {
        onConsole(browser)
        setViewport(browser, 390, 844)
        openLibraryTab(browser, 'quran')
        const strip = (expression: string) =>
          JSON.parse(
            String(
              browser.evaluate(`(() => {
                const nav = document.querySelector('[data-library-tab-strip]')
                ${expression}
              })()`),
            ),
          ) as Record<string, number | string | boolean>
        const page = strip(
          `return JSON.stringify({ overflowX: getComputedStyle(nav).overflowX, pageScroll: document.documentElement.scrollWidth - innerWidth })`,
        )
        if (page.overflowX !== 'auto' || Number(page.pageScroll) > 0) {
          throw new Error(
            `the strip should scroll itself and the page not sideways, saw ${JSON.stringify(page)}`,
          )
        }
        // More tabs than fit: squeeze the strip the way a long registry would.
        strip(`nav.style.maxWidth = '90px'; return JSON.stringify({})`)
        const squeezed = strip(
          `return JSON.stringify({ scrolls: nav.scrollWidth > nav.clientWidth, pageScroll: document.documentElement.scrollWidth - innerWidth })`,
        )
        if (!squeezed.scrolls || Number(squeezed.pageScroll) > 0) {
          throw new Error(
            `a squeezed strip should scroll sideways, saw ${JSON.stringify(squeezed)}`,
          )
        }
        browser.run(['press', 'Alt+4'])
        waitForLibraryTab(browser, 'notices')
        const inView = (id: string) =>
          strip(
            `const nav2 = nav.getBoundingClientRect(); const b = nav.querySelector('[data-library-tab="${id}"]').getBoundingClientRect(); return JSON.stringify({ inside: b.left >= nav2.left - 1 && b.right <= nav2.right + 1, scrollLeft: nav.scrollLeft })`,
          )
        const last = inView('notices')
        screenshot('console-tab-strip-390')
        if (!last.inside || Number(last.scrollLeft) <= 0) {
          throw new Error(
            `Alt+4 should scroll the strip to Notices, saw ${JSON.stringify(last)}`,
          )
        }
        browser.run(['press', 'Alt+1'])
        waitForLibraryTab(browser, 'quran')
        const quran = inView('quran')
        strip(`nav.style.maxWidth = ''; return JSON.stringify({})`)
        if (!quran.inside) {
          throw new Error(
            `Alt+1 should scroll the strip back to Quran, saw ${JSON.stringify(quran)}`,
          )
        }
        setViewport(browser, 1440, 900)
      },
    },
    ...createTabReviewSteps(windows),
  ]
}
