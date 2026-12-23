import type { Browser } from './agent-browser'

export const hadithSearchInput = 'input[aria-label="Search hadith"]'
export const hadithPrefix = 'hadith:thaqalayn:al-kafi:volume:1:book:2:chapter:1:hadith:'
const hadithList = '[data-library-browse="hadith"] [data-library-slide-list]'

/** A registered tab's id. The ids come from the registry: the DOM carries them in `data-library-tab`, and a name that no tab has fails the wait. */
export type LibraryTabId = string

export const hadithTitle = (number: number) =>
  `Al-Kafi - Hadith ${number}, Book 2, Chapter 1`
export const hadithRow = (number: number) =>
  `${hadithList} button[data-library-slide-id="${hadithPrefix}${number}"]`

/** Clicks a Library tab and waits until it is the pressed one. Console tab active. */
export function openLibraryTab(browser: Browser, id: LibraryTabId) {
  browser.run(['click', `[data-library-tab="${id}"]`])
  waitForLibraryTab(browser, id)
}

export function waitForLibraryTab(browser: Browser, id: LibraryTabId) {
  browser.run([
    'wait',
    '--fn',
    `document.querySelector('[data-library-tab="${id}"]')?.getAttribute('aria-pressed') === 'true'`,
  ])
}

export function readPressedTab(browser: Browser): string {
  return String(
    browser.evaluate(
      `document.querySelector('[data-library-tab][aria-pressed="true"]')?.getAttribute('data-library-tab') ?? ''`,
    ),
  )
}

export type HadithBrowseReading = {
  numbers: number[]
  selected: number | null
  /** How many rows are in the tab order: one, the selected row, or the first until a pick. */
  tabStops: number
  earlier: string
  later: string
  heading: string
}

/** What the Hadith list shows: its numbers, the selected one, both edges. */
export function readHadithBrowse(browser: Browser): HadithBrowseReading {
  return JSON.parse(
    String(
      browser.evaluate(`(() => {
        const list = document.querySelector('${hadithList}')
        const rows = [...(list?.querySelectorAll('button[data-library-slide-id]') ?? [])]
        const number = (row) => Number(row.getAttribute('data-library-slide-id').split(':').pop())
        const selected = rows.find((row) => row.getAttribute('aria-current') === 'true')
        const edge = (name) => {
          const node = document.querySelector('[data-library-browse="hadith"] [data-library-edge="' + name + '"]')
          return node ? node.getAttribute('data-library-edge-state') : 'none'
        }
        return JSON.stringify({
          numbers: rows.map(number),
          selected: selected ? number(selected) : null,
          tabStops: rows.filter((row) => row.tabIndex === 0).length,
          earlier: edge('earlier'),
          later: edge('later'),
          heading: document.querySelector('[data-library-sequence-heading]')?.textContent?.trim() ?? '',
        })
      })()`),
    ),
  ) as HadithBrowseReading
}

export function waitForHadithList(browser: Browser) {
  browser.run(['wait', `${hadithList} button[data-library-slide-id]`])
}

/** The ids of the rows in the search results, in order. */
export function readSearchResultIds(browser: Browser): string[] {
  return JSON.parse(
    String(
      browser.evaluate(
        `JSON.stringify([...document.querySelectorAll('[data-library-search-results] button[data-library-slide-id]')].map((row) => row.getAttribute('data-library-slide-id')))`,
      ),
    ),
  ) as string[]
}

/** Waits until the results for the typed term have landed, empty or not. */
export function waitForSearchSettled(browser: Browser) {
  browser.run([
    'wait',
    '--fn',
    `(() => { const r = document.querySelector('[data-library-search-results]'); return Boolean(r) && r.getAttribute('aria-busy') === 'false' && (r.querySelector('li') !== null || r.querySelector('[data-library-search-status="empty"]') !== null) })()`,
  ])
}

/** The console's selection and on-air line. The output title is read by the caller on its own tab. */
export function readSelectionAndOnAir(browser: Browser): {
  selected: string
  onAir: string
} {
  return JSON.parse(
    String(
      browser.evaluate(`(() => {
        const label = document.querySelector('section[aria-label^="Selected slide"]')?.getAttribute('aria-label') ?? ''
        const text = document.querySelector('p[data-on-air-state] [data-on-air-label]')?.textContent?.trim() ?? ''
        return JSON.stringify({ selected: label.replace('Selected slide: ', ''), onAir: text })
      })()`),
    ),
  ) as { selected: string; onAir: string }
}

/**
 * Empties the open tab's search through its Clear button. `fill ''` only sets the DOM value
 * and can leave the app's own copy of the query behind, which a tab switch then brings back.
 */
export function clearLibrarySearch(browser: Browser) {
  browser.evaluate(
    `document.querySelector('[data-console-library] button[aria-label="Clear search"]')?.click()`,
  )
  browser.run([
    'wait',
    '--fn',
    `document.querySelector('[data-console-library] input[aria-label^="Search"]').value === ''`,
  ])
}
