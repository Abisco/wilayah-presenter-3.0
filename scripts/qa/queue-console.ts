import type { Browser } from './agent-browser'

const searchInput = '[aria-label="Quran search"] input'
const queueRow = '[data-queue-row]'
const startButton = 'button[data-queue-start]'

export type QueueReading = {
  /** Which list the arrows follow, as the Queue panel says it. */
  arrowsFollow: string
  /** Row titles in order. */
  rows: string[]
  /** The 1-based row the arrows continue from; 0 when none is marked. */
  followingRow: number
  startDisabled: boolean
  /** Text that explains a disabled Start, empty when the Queue has rows. */
  startReason: string
  /** Console cards: the selection title and whether Present is pending. */
  selectedTitle: string
  presentState: string
  nextLabel: string
  /** The list tag on the Next and Previous buttons. */
  nextFollows: string
  previousFollows: string
}

const readQueueScript = `(() => {
  const rows = [...document.querySelectorAll('${queueRow}')]
  const start = document.querySelector('${startButton}')
  const reasonId = start?.getAttribute('aria-describedby')
  return JSON.stringify({
    arrowsFollow: document.querySelector('[data-arrows-follow]')?.getAttribute('data-arrows-follow') ?? '',
    rows: rows.map((row) => row.querySelector('[data-queue-row-title]')?.textContent?.trim() ?? ''),
    followingRow: Number(rows.find((row) => row.hasAttribute('data-queue-row-following'))?.getAttribute('data-queue-row') ?? 0),
    startDisabled: start?.disabled ?? false,
    startReason: reasonId ? (document.getElementById(reasonId)?.textContent?.trim() ?? '') : '',
    selectedTitle: (document.querySelector('section[aria-label^="Selected slide"]')?.getAttribute('aria-label') ?? '').replace('Selected slide: ', ''),
    presentState: document.querySelector('[data-present-state]')?.getAttribute('data-present-state') ?? '',
    nextLabel: document.querySelector('button[aria-label^="Next:"]')?.getAttribute('aria-label') ?? '',
    nextFollows: document.querySelector('button[aria-label^="Next:"]')?.getAttribute('data-arrows-follow') ?? '',
    previousFollows: document.querySelector('button[aria-label^="Previous:"]')?.getAttribute('data-arrows-follow') ?? '',
  })
})()`

/** The Queue panel and the console cards that show where the arrows go. Console tab active. */
export function readQueue(browser: Browser) {
  return JSON.parse(String(browser.evaluate(readQueueScript))) as QueueReading
}

/** What is focused, as `Present` or the accessible name of the control. */
export function readFocus(browser: Browser) {
  return String(
    browser.evaluate(
      `document.activeElement?.hasAttribute('data-present-state') ? 'Present' : (document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName ?? 'nothing')`,
    ),
  )
}

/** Types a reference and waits for the result with this id. Console tab active. */
export function searchFor(browser: Browser, query: string, contentId: string) {
  // Below 1024px the search section is collapsed behind its header, as for an operator.
  const collapsed = String(
    browser.evaluate(
      `(() => { const toggle = document.querySelector('[aria-label="Quran search"] > button[aria-expanded="false"]'); return toggle !== null && toggle.offsetParent !== null })()`,
    ),
  )
  if (collapsed === 'true') {
    browser.run(['click', '[aria-label="Quran search"] > button[aria-expanded="false"]'])
  }
  browser.run(['fill', searchInput, query])
  browser.run(['wait', `[data-search-result-id="${contentId}"]`])
}

/** Adds a verse to the Queue from the search results, waiting for the new row. */
export function addToQueue(browser: Browser, query: string, contentId: string) {
  const before = readQueue(browser).rows.length
  searchFor(browser, query, contentId)
  browser.run([
    'click',
    `[data-search-result-id="${contentId}"] [data-search-result-action="add"]`,
  ])
  browser.run([
    'wait',
    '--fn',
    `document.querySelectorAll('${queueRow}').length === ${before + 1}`,
  ])
}

/** Clicks a search result's preview button, which selects it and puts nothing on air. */
export function selectSearchResult(browser: Browser, query: string, contentId: string) {
  searchFor(browser, query, contentId)
  browser.run([
    'click',
    `[data-search-result-id="${contentId}"] button[title="Preview this result without putting it on air"]`,
  ])
}

export function clickQueueRow(browser: Browser, row: number) {
  browser.run(['click', `[data-queue-row="${row}"] [data-queue-row-select]`])
}

export function removeQueueRow(browser: Browser, title: string) {
  const before = readQueue(browser).rows.length
  browser.run(['click', `button[aria-label="Remove ${title} from the Queue"]`])
  browser.run([
    'wait',
    '--fn',
    `document.querySelectorAll('${queueRow}').length === ${before - 1}`,
  ])
}

export function clickStart(browser: Browser) {
  browser.run(['click', startButton])
}

export function expectQueue(
  browser: Browser,
  expected: Partial<QueueReading>,
  what: string,
) {
  const reading = readQueue(browser)
  const wrong = (Object.keys(expected) as (keyof QueueReading)[]).filter(
    (key) => JSON.stringify(reading[key]) !== JSON.stringify(expected[key]),
  )
  if (wrong.length > 0) {
    throw new Error(
      `${what}: expected ${JSON.stringify(expected)}; saw ${JSON.stringify(reading)}`,
    )
  }
}

const readQueueClippingScript = `(() => {
  const panel = document.querySelector('[data-queue-panel]')
  if (!panel) return JSON.stringify(['no Queue panel'])
  const box = panel.getBoundingClientRect()
  const problems = []
  for (const el of panel.querySelectorAll('button, p, span, li, ol')) {
    const rect = el.getBoundingClientRect()
    if (rect.width === 0) continue
    const name = (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 30)
    if (rect.left < box.left - 1 || rect.right > box.right + 1) problems.push(name + ' sticks out of the Queue')
    if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline')
      problems.push(name + ' clips its text')
  }
  if (document.documentElement.scrollWidth > innerWidth) problems.push('the page scrolls sideways')
  return JSON.stringify(problems)
})()`

/** Controls or text in the Queue panel that stick out of it or are cut off; empty when none. */
export function readQueueClipping(browser: Browser): string[] {
  return JSON.parse(String(browser.evaluate(readQueueClippingScript))) as string[]
}
