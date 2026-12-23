import {
  librarySearchInput,
  waitForOutputTitle,
  waitForSearchResult,
  waitForSelectedTitle,
} from '../operator-console'
import { clearLibrarySearch, hadithSearchInput } from '../library-tabs-console'
import type { FlowStep, StepContext } from '../run-flow'

type Browser = StepContext['browser']

type SelectionReading = {
  selectedState: string
  presentState: string
}

export type LibraryStepHelpers = {
  dropFocus: (browser: Browser) => void
  onConsole: (browser: Browser) => void
  onOutput: (browser: Browser) => void
  readSelection: (browser: Browser) => SelectionReading
  verseTitle: (verse: number) => string
}

const libraryParts = (browser: Browser) =>
  JSON.parse(
    String(
      browser.evaluate(`JSON.stringify({
        list: [...document.querySelectorAll('[data-library-slide-list]')].some((list) => list.offsetParent !== null),
        results: Boolean(document.querySelector('[data-library-search-results]')),
      })`),
    ),
  ) as { list: boolean; results: boolean }

/** Steps of quick-present for the Library: browse, search, select and present from the left column. */
export function createLibraryFlowSteps({
  dropFocus,
  onConsole,
  onOutput,
  readSelection,
  verseTitle,
}: LibraryStepHelpers): FlowStep[] {
  return [
    {
      name: 'The Library lists every verse of the surah, keeps the selected verse in view and marks the one on air',
      run({ browser, screenshot }) {
        onConsole(browser)
        const reading = JSON.parse(
          String(
            browser.evaluate(`(() => {
                const list = document.querySelector('[data-library-slide-list]')
                const box = list.getBoundingClientRect()
                const selected = list.querySelector('button[aria-current="true"]')?.getBoundingClientRect()
                const onAir = list.querySelector('[data-library-on-air="live"]')
                return JSON.stringify({
                  verses: list.querySelectorAll('button[data-library-slide-id^="quran:2:"]').length,
                  bismillah: Boolean(list.querySelector('button[data-library-slide-id="quran:bismillah:2"]')),
                  selectedInView: Boolean(selected) && selected.top >= box.top - 1 && selected.bottom <= box.bottom + 1,
                  onAirId: onAir?.getAttribute('data-library-slide-id') ?? '',
                  missing: list.querySelector('[data-library-missing-verses]')?.textContent ?? '',
                })
              })()`),
          ),
        ) as {
          verses: number
          bismillah: boolean
          selectedInView: boolean
          onAirId: string
          missing: string
        }
        screenshot('console-library')
        if (reading.verses !== 286 || !reading.bismillah || reading.missing) {
          throw new Error(
            `Al-Baqarah should list its Bismillah and 286 verses, saw ${JSON.stringify(reading)}`,
          )
        }
        if (!reading.selectedInView) {
          throw new Error('the selected verse is scrolled out of the Library list')
        }
        if (reading.onAirId !== 'quran:2:255') {
          throw new Error(`the on-air dot should be on 2:255, saw "${reading.onAirId}"`)
        }
      },
    },
    {
      name: 'Typing in the search box replaces the verse list with the results, and clearing it brings the list back',
      run({ browser, screenshot }) {
        onConsole(browser)
        browser.run(['fill', librarySearchInput, 'Kawthar'])
        waitForSearchResult(browser, 'Al-Kawthar 108:1')
        const searching = libraryParts(browser)
        screenshot('console-library-search')
        browser.run(['click', 'button[aria-label="Clear search"]'])
        browser.run(['wait', '[data-library-slide-list]'])
        const cleared = libraryParts(browser)
        if (searching.list || !searching.results) {
          throw new Error(
            `results should replace the list while searching, saw ${JSON.stringify(searching)}`,
          )
        }
        if (!cleared.list || cleared.results) {
          throw new Error(
            `clearing should bring the list back, saw ${JSON.stringify(cleared)}`,
          )
        }
      },
    },
    {
      name: 'Clicking a search result only selects it and leaves the hall where it was',
      run({ browser, screenshot }) {
        onConsole(browser)
        browser.run(['fill', librarySearchInput, 'Kawthar'])
        waitForSearchResult(browser, 'Al-Kawthar 108:1')
        browser.run([
          'click',
          `[data-library-search-results] button[aria-label^="Show Al-Kawthar 108:1."]`,
        ])
        waitForSelectedTitle(browser, 'Al-Kawthar 108:1')
        const reading = readSelection(browser)
        if (reading.selectedState !== 'pending' || reading.presentState !== 'pending') {
          throw new Error(
            `the click should leave 108:1 pending, saw ${JSON.stringify(reading)}`,
          )
        }
        screenshot('console-result-selected')
        onOutput(browser)
        waitForOutputTitle(browser, verseTitle(255))
      },
    },
    {
      name: 'Enter presents the keyboard-highlighted result, never the one under the mouse (#185)',
      run({ browser, screenshot }) {
        onConsole(browser)
        browser.run(['fill', librarySearchInput, 'Kawthar'])
        waitForSearchResult(browser, 'Al-Kawthar 108:3')
        const thirdRow = JSON.parse(
          String(
            browser.evaluate(`(() => {
                const box = document.querySelectorAll('[data-library-search-results] li button[data-library-slide-id]')[2].getBoundingClientRect()
                return JSON.stringify([Math.round(box.left + box.width / 2), Math.round(box.top + box.height / 2)])
              })()`),
          ),
        ) as number[]
        browser.run(['mouse', 'move', String(thirdRow[0]), String(thirdRow[1])])
        browser.run(['press', 'ArrowDown'])
        browser.run(['press', 'Enter'])
        onOutput(browser)
        waitForOutputTitle(browser, 'Al-Kawthar 108:2')
        onConsole(browser)
        const after = JSON.parse(
          String(
            browser.evaluate(`JSON.stringify({
                query: document.querySelector(${JSON.stringify(librarySearchInput)}).value,
                onAir: document.querySelector('[data-library-slide-list] [data-library-on-air="live"]')?.getAttribute('data-library-slide-id') ?? '',
              })`),
          ),
        ) as { query: string; onAir: string }
        screenshot('console-after-enter')
        if (after.query !== '' || after.onAir !== 'quran:108:2') {
          throw new Error(
            `Enter should clear the search and show 108:2 on air in its surah, saw ${JSON.stringify(after)}`,
          )
        }
      },
    },
    {
      name: 'Enter straight after typing a longer reference presents that reference, not the results of the shorter one',
      run({ browser }) {
        onConsole(browser)
        browser.run(['fill', librarySearchInput, '2:25'])
        waitForSearchResult(browser, 'Al-Baqarah 2:25')
        // One page task: the debounce has not fired when Enter arrives, as with fast typing.
        browser.evaluate(`(async () => {
            const input = document.querySelector(${JSON.stringify(librarySearchInput)})
            const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
            setValue.call(input, '2:255')
            input.dispatchEvent(new Event('input', { bubbles: true }))
            await new Promise((resolve) => setTimeout(resolve, 0))
            input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
          })()`)
        onOutput(browser)
        waitForOutputTitle(browser, verseTitle(255))
      },
    },
    {
      name: 'A bare digit outside any field starts a Quran reference search, and Enter presents it',
      run({ browser }) {
        onConsole(browser)
        browser.run(['click', '[data-library-tab="hadith"]'])
        dropFocus(browser)
        browser.run(['press', '1'])
        browser.run(['type', librarySearchInput, ':3'])
        waitForSearchResult(browser, 'Al-Fatihah 1:3')
        const pressed = String(
          browser.evaluate(
            `document.querySelector('[data-library-tab="quran"]').getAttribute('aria-pressed')`,
          ),
        )
        if (pressed !== 'true') {
          throw new Error('a bare digit should switch the Library to the Quran tab')
        }
        browser.run(['press', 'Enter'])
        onOutput(browser)
        waitForOutputTitle(browser, 'Al-Fatihah 1:3')
      },
    },
    {
      name: 'Enter while the results are for an earlier word presents nothing, then presents the first result once they land',
      run({ browser, screenshot }) {
        onConsole(browser)
        browser.run(['fill', librarySearchInput, 'Kawthar'])
        waitForSearchResult(browser, 'Al-Kawthar 108:1')
        // One page task: Enter arrives before the 220 ms debounce, with the old results on screen.
        browser.evaluate(`(async () => {
            const input = document.querySelector(${JSON.stringify(librarySearchInput)})
            const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
            setValue.call(input, 'Kawtha')
            input.dispatchEvent(new Event('input', { bubbles: true }))
            await new Promise((resolve) => setTimeout(resolve, 0))
            input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
            const results = document.querySelector('[data-library-search-results]')
            window.__staleEnterReading = JSON.stringify({
              query: input.value,
              highlighted: document.querySelectorAll('[data-library-highlighted="true"]').length,
              busy: results?.getAttribute('aria-busy') ?? '',
              status: results?.querySelector('[role="status"]')?.textContent ?? '',
            })
          })()`)
        const stale = JSON.parse(
          String(browser.evaluate('window.__staleEnterReading')),
        ) as { query: string; highlighted: number; busy: string; status: string }
        screenshot('console-stale-results')
        if (
          stale.query !== 'Kawtha' ||
          stale.highlighted !== 0 ||
          stale.busy !== 'true' ||
          !stale.status.includes('Searching')
        ) {
          throw new Error(
            `stale results should be dimmed with no highlight and "Searching", saw ${JSON.stringify(stale)}`,
          )
        }
        browser.run(['wait', '[data-library-search-results][aria-busy="false"]'])
        onOutput(browser)
        waitForOutputTitle(browser, 'Al-Fatihah 1:3')
        onConsole(browser)
        browser.run(['click', librarySearchInput])
        browser.run(['press', 'Enter'])
        onOutput(browser)
        waitForOutputTitle(browser, 'Al-Kawthar 108:1')
      },
    },
    {
      name: "A result's own Present button puts it on air and clears the search, like Enter",
      run({ browser }) {
        onConsole(browser)
        browser.run(['fill', librarySearchInput, 'Kawthar'])
        waitForSearchResult(browser, 'Al-Kawthar 108:3')
        browser.run([
          'click',
          '[data-library-search-results] button[aria-label="Present Al-Kawthar 108:3 now"]',
        ])
        onOutput(browser)
        waitForOutputTitle(browser, 'Al-Kawthar 108:3')
        onConsole(browser)
        const after = JSON.parse(
          String(
            browser.evaluate(`JSON.stringify({
                query: document.querySelector(${JSON.stringify(librarySearchInput)}).value,
                inSearchBox: document.activeElement === document.querySelector(${JSON.stringify(librarySearchInput)}),
              })`),
          ),
        ) as { query: string; inSearchBox: boolean }
        if (after.query !== '' || after.inSearchBox) {
          throw new Error(
            `Present on a result should clear the search and leave the box, saw ${JSON.stringify(after)}`,
          )
        }
      },
    },
    {
      name: 'Arrow keys keep their row after the results of the Hadith tab settle',
      run({ browser }) {
        onConsole(browser)
        browser.run(['click', '[data-library-tab="hadith"]'])
        browser.run(['fill', hadithSearchInput, 'Kafi'])
        browser.run(['wait', '[data-library-search-results] li'])
        browser.run(['wait', '[data-library-search-results][aria-busy="false"]'])
        browser.run(['press', 'ArrowDown'])
        // Past the debounce and the corpus cache update that follows a search.
        browser.run(['wait', '800'])
        const index = Number(
          browser.evaluate(
            `[...document.querySelectorAll('[data-library-search-results] li button[data-library-slide-id]')].findIndex((row) => row.getAttribute('data-library-highlighted') === 'true')`,
          ),
        )
        clearLibrarySearch(browser)
        browser.run(['click', '[data-library-tab="quran"]'])
        if (index !== 1) {
          throw new Error(
            `ArrowDown should leave row 1 highlighted once the results settle, saw row ${index}`,
          )
        }
      },
    },
    {
      name: 'Clicking a deep Library row straight after the list jumps there selects that row, five times in a row',
      run({ browser }) {
        onConsole(browser)
        browser.run(['click', '[data-library-tab="quran"]'])
        browser.run(['wait', '[data-library-slide-list]'])
        browser.run(['select', 'select[aria-label="Surah"]', '2'])
        browser.run([
          'click',
          '[data-library-slide-list] button[data-library-slide-id="quran:2:1"]',
        ])
        for (let attempt = 1; attempt <= 5; attempt += 1) {
          // One page task: the jump, then the click lands on whatever the layout settled to.
          browser.evaluate(`(() => {
              const list = document.querySelector('[data-library-slide-list]')
              list.scrollTop = 0
              const row = list.querySelector('button[data-library-slide-id="quran:2:255"]')
              list.scrollTop = row.getBoundingClientRect().top - list.getBoundingClientRect().top - 40
            })()`)
          browser.run([
            'click',
            '[data-library-slide-list] button[data-library-slide-id="quran:2:255"]',
          ])
          const selected = String(
            browser.evaluate(
              `document.querySelector('[data-library-slide-list] button[aria-current="true"]')?.getAttribute('data-library-slide-id') ?? ''`,
            ),
          )
          if (selected !== 'quran:2:255') {
            throw new Error(
              `attempt ${attempt}: clicking 2:255 selected ${selected}, the layout moved under the pointer`,
            )
          }
          browser.run([
            'click',
            '[data-library-slide-list] button[data-library-slide-id="quran:2:1"]',
          ])
        }
      },
    },
    {
      name: 'Present after clicking a search result clears the search, like Enter in the box',
      run({ browser }) {
        onConsole(browser)
        browser.run(['fill', librarySearchInput, 'Kawthar'])
        waitForSearchResult(browser, 'Al-Kawthar 108:1')
        browser.run([
          'click',
          '[data-library-search-results] button[aria-label^="Show Al-Kawthar 108:1."]',
        ])
        waitForSelectedTitle(browser, 'Al-Kawthar 108:1')
        browser.run(['press', 'Enter'])
        onOutput(browser)
        waitForOutputTitle(browser, 'Al-Kawthar 108:1')
        onConsole(browser)
        browser.run(['wait', '[data-library-slide-list]'])
        const query = String(
          browser.evaluate(
            `document.querySelector(${JSON.stringify(librarySearchInput)}).value`,
          ),
        )
        if (query !== '') {
          throw new Error(
            `Present should clear the search, the box still holds "${query}"`,
          )
        }
      },
    },
    {
      name: 'With the Quran data blocked the Library says so with a Retry, the preview says the slide cannot load, Present is unavailable with its reason, and Retry brings the list back',
      run({ browser, screenshot }) {
        onConsole(browser)
        browser.run(['select', 'select[aria-label="Surah"]', '2'])
        browser.run([
          'click',
          '[data-library-slide-list] button[data-library-slide-id="quran:2:255"]',
        ])
        browser.run(['network', 'route', '**/quran-full-data.json', '--abort'])
        try {
          browser.run(['reload'])
          browser.run(['wait', '[data-library-retry]'])
          const failed = JSON.parse(
            String(
              browser.evaluate(`JSON.stringify({
                  alert: document.querySelector('[data-console-library] [role="alert"]')?.textContent ?? '',
                  list: [...document.querySelectorAll('[data-library-slide-list]')].some((list) => list.offsetParent !== null),
                  empty: document.querySelector('[data-library-state="empty"]')?.textContent ?? '',
                  picker: document.querySelector('select[aria-label="Surah"]')?.selectedOptions[0]?.textContent ?? '',
                  header: document.querySelector('h1')?.textContent ?? '',
                  preview: document.querySelector('[data-console-preview-state]')?.getAttribute('data-console-preview-state') ?? '',
                })`),
            ),
          ) as {
            alert: string
            list: boolean
            empty: string
            picker: string
            header: string
            preview: string
          }
          screenshot('console-quran-failed')
          const blocked = JSON.parse(
            String(
              browser.evaluate(`JSON.stringify({
                  present: document.querySelector('[data-present-state]')?.getAttribute('aria-disabled') ?? '',
                  reason: document.querySelector('[data-present-block]')?.textContent ?? '',
                })`),
            ),
          ) as { present: string; reason: string }
          if (
            blocked.present !== 'true' ||
            !blocked.reason.includes('Retry from the Library')
          ) {
            throw new Error(
              `Present should be unavailable with a visible reason, saw ${JSON.stringify(blocked)}`,
            )
          }
          dropFocus(browser)
          browser.run(['press', 'Enter'])
          browser.run(['click', '[data-present-state]'])
          browser.run(['wait', '600'])
          if (readSelection(browser).presentState === 'on-air') {
            throw new Error('Enter or a click on Present put an unloaded slide on air')
          }
          if (
            !failed.alert.includes('could not be loaded') ||
            failed.list ||
            !failed.empty
          ) {
            throw new Error(
              `a failed Quran load should show a notice and an explanation, not a blank list: ${JSON.stringify(failed)}`,
            )
          }
          if (failed.picker !== 'Surah 2 (not loaded)') {
            throw new Error(`the picker should show surah 2, saw "${failed.picker}"`)
          }
          if (failed.preview !== 'failed' || failed.header !== 'Not loaded') {
            throw new Error(
              `the preview and header should say the slide cannot load, saw ${JSON.stringify(failed)}`,
            )
          }
        } finally {
          browser.run(['network', 'unroute'])
        }
        browser.run(['click', '[data-library-retry]'])
        browser.run(['wait', '[data-library-slide-list]'])
        browser.run(['wait', '[data-library-slide-list] button[aria-current="true"]'])
        if (
          String(
            browser.evaluate("document.querySelector('[data-present-blocked]') === null"),
          ) !== 'true'
        ) {
          throw new Error('Present stayed unavailable after the Quran data loaded')
        }
      },
    },
  ]
}
