import type { Browser } from './agent-browser'

export const hadithSearchInput = 'input[aria-label="Search hadith"]'
export const hadithPrefix = 'hadith:thaqalayn:al-kafi:volume:1:book:2:chapter:1:hadith:'
const hadithList = '[data-library-browse="hadith"] [data-library-slide-list]'

export const duasSearchInput = 'input[aria-label="Search duas and ziyarat"]'
export const noticesSearchInput = 'input[aria-label="Search saved notices"]'
export const ashuraPrefix = 'ziyarat:ashura:passage:'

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

export const ashuraTitle = (line: number) => `Ziyarat Ashura - Line ${line}`
export const ashuraId = (line: number) =>
  `${ashuraPrefix}${String(line).padStart(3, '0')}`
export const ashuraRow = (line: number) =>
  `[data-library-browse="duas"] [data-library-slide-list] button[data-library-slide-id="${ashuraId(line)}"]`

export type HadithBrowseReading = {
  numbers: number[]
  selected: number | null
  /** How many rows are in the tab order: one, the selected row, or the first until a pick. */
  tabStops: number
  earlier: string
  /** What the earlier end says, buttons included. */
  earlierText: string
  later: string
  heading: string
}

/** What a paged tab's list shows: its numbers, the selected one, both edges. */
export function readSequenceBrowse(browser: Browser, tab: string): HadithBrowseReading {
  return JSON.parse(
    String(
      browser.evaluate(`(() => {
        const root = document.querySelector('[data-library-browse="${tab}"]')
        const list = root?.querySelector('[data-library-slide-list]')
        const rows = [...(list?.querySelectorAll('button[data-library-slide-id]') ?? [])]
        const number = (row) => Number(row.getAttribute('data-library-slide-id').split(':').pop())
        const selected = rows.find((row) => row.getAttribute('aria-current') === 'true')
        const edge = (name) => {
          const node = root?.querySelector('[data-library-edge="' + name + '"]')
          return node ? node.getAttribute('data-library-edge-state') : 'none'
        }
        return JSON.stringify({
          numbers: rows.map(number),
          selected: selected ? number(selected) : null,
          tabStops: rows.filter((row) => row.tabIndex === 0).length,
          earlier: edge('earlier'),
          earlierText: (root?.querySelector('[data-library-edge="earlier"]')?.textContent ?? '').replace(/\\s+/g, ' ').trim(),
          later: edge('later'),
          heading: root?.querySelector('[data-library-sequence-heading]')?.textContent?.trim() ?? '',
        })
      })()`),
    ),
  ) as HadithBrowseReading
}

/** What the Hadith list shows: its numbers, the selected one, both edges. */
export function readHadithBrowse(browser: Browser): HadithBrowseReading {
  return readSequenceBrowse(browser, 'hadith')
}

export function waitForHadithList(browser: Browser) {
  browser.run(['wait', `${hadithList} button[data-library-slide-id]`])
}

export function waitForDuasList(browser: Browser) {
  browser.run([
    'wait',
    '[data-library-browse="duas"] [data-library-slide-list] button[data-library-slide-id]',
  ])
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

/** Throws unless the earlier end of a list that opens at item 1 says it is the start, with no doubt about the connection. */
export function expectKnownStart(reading: HadithBrowseReading, where: string) {
  if (
    !reading.earlierText.startsWith('Start of') ||
    /fail|slow|check again|nothing found|either/i.test(reading.earlierText)
  ) {
    throw new Error(
      `${where} should say it is the start without doubting the connection, saw "${reading.earlierText}"`,
    )
  }
}
