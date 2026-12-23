import type { Browser } from './agent-browser'

const searchInput = 'input[aria-label="Search Quran"]'
const resultRow = (contentId: string) =>
  `[data-library-search-results] [data-library-slide-id="${contentId}"]`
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

/** Types a reference in the Library's Quran search and waits for the result with this id. */
export function searchFor(browser: Browser, query: string, contentId: string) {
  browser.run(['fill', searchInput, query])
  browser.run(['wait', resultRow(contentId)])
}

/** Adds a verse to the Queue from the search results, waiting for the new row. */
export function addToQueue(browser: Browser, query: string, contentId: string) {
  const before = readQueue(browser).rows.length
  searchFor(browser, query, contentId)
  browser.run([
    'click',
    `[data-library-search-results] li:has(> [data-library-slide-id="${contentId}"]) [data-search-result-action="add"]`,
  ])
  browser.run([
    'wait',
    '--fn',
    `document.querySelectorAll('${queueRow}').length === ${before + 1}`,
  ])
}

/** Clicks a search result, which selects it and puts nothing on air. */
export function selectSearchResult(browser: Browser, query: string, contentId: string) {
  searchFor(browser, query, contentId)
  browser.run(['click', resultRow(contentId)])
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

export type StepButtonReading = {
  tag: string
  /** The tag, the reference and the arrow all lie inside the button and nothing is cut off. */
  contained: boolean
  referenceVisible: boolean
  /** WCAG contrast of the tag's text on its own fill. */
  contrast: number
}

const readStepButtonsScript = `(() => {
  const toRgb = (css) => {
    const ctx = document.createElement('canvas').getContext('2d')
    ctx.fillStyle = '#000'
    ctx.fillStyle = css
    ctx.fillRect(0, 0, 1, 1)
    return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3)
  }
  const luminance = (rgb) => {
    const [r, g, b] = rgb.map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const read = (selector) => {
    const button = document.querySelector(selector)
    const tag = button?.querySelector('[data-step-tag]')
    if (!button || !tag) return null
    const outer = button.getBoundingClientRect()
    const box = tag.getBoundingClientRect()
    const holder = tag.parentElement.parentElement.getBoundingClientRect()
    const within = (r, o) => r.left >= o.left - 0.5 && r.right <= o.right + 0.5 && r.top >= o.top - 0.5 && r.bottom <= o.bottom + 0.5
    const inside = (r) => within(r, outer) && within(r, holder)
    const reference = button.querySelector('[data-step-reference]')
    const referenceBox = reference?.getBoundingClientRect()
    const style = getComputedStyle(tag)
    const [a, b] = [luminance(toRgb(style.color)), luminance(toRgb(style.backgroundColor))]
    return {
      tag: tag.textContent.trim(),
      contained: inside(box) && tag.scrollWidth <= tag.clientWidth + 1,
      referenceVisible: !reference || (referenceBox.width > 0 && inside(referenceBox)),
      contrast: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
    }
  }
  return JSON.stringify({ next: read('button[aria-label^="Next:"]'), previous: read('button[aria-label^="Previous:"]') })
})()`

/** The list tag, reference and contrast of the Next and Previous buttons. Console tab active. */
export function readStepButtons(browser: Browser) {
  return JSON.parse(String(browser.evaluate(readStepButtonsScript))) as Record<
    'next' | 'previous',
    StepButtonReading | null
  >
}

/** Where the compact Start bar sits against the visible window; null where it is hidden. */
export function readStartBar(browser: Browser) {
  return JSON.parse(
    String(
      browser.evaluate(`(() => {
        const bar = document.querySelector('[data-queue-start-bar]')
        const box = bar?.getBoundingClientRect()
        const visible = box && box.width > 0 && getComputedStyle(bar).display !== 'none'
        return JSON.stringify(visible ? { top: box.top, bottom: box.bottom, height: window.innerHeight, scrollX: window.scrollX } : null)
      })()`),
    ),
  ) as { top: number; bottom: number; height: number; scrollX: number } | null
}

/** WCAG contrast of a button's own text on its own fill, as it is drawn right now. */
export function readButtonContrast(browser: Browser, selector: string) {
  return Number(
    browser.evaluate(`(() => {
      const toRgb = (css) => {
        const ctx = document.createElement('canvas').getContext('2d')
        ctx.fillStyle = '#000'
        ctx.fillStyle = css
        ctx.fillRect(0, 0, 1, 1)
        return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3)
      }
      const luminance = (rgb) => {
        const [r, g, b] = rgb.map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
      }
      const style = getComputedStyle(document.querySelector(${JSON.stringify(selector)}))
      const [a, b] = [luminance(toRgb(style.color)), luminance(toRgb(style.backgroundColor))]
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
    })()`),
  )
}
