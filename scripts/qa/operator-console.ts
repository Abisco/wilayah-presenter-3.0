import { setTimeout as delay } from 'node:timers/promises'

import type { Browser } from './agent-browser'

// The two windows name different things. /output labels its frame "Live output: <title>".
// The console labels its preview "Selected slide: <title>", which follows the selection,
// not the hall, and reports what is on air in `p[data-on-air-state]`. Every reader and
// waiter below says which of them it reads, so a console check never reads the selection.
const outputFrame = 'section[aria-label^="Live output"]'
const selectedFrame = 'section[aria-label^="Selected slide"]'
const onAirLabel = 'p[data-on-air-state] [data-on-air-label]'
const readyTimeoutMs = 120_000

export function setViewport(browser: Browser, width: number, height: number) {
  browser.run(['set', 'viewport', String(width), String(height)])
}

async function waitForFrame(browser: Browser, selector: string) {
  const deadline = Date.now() + readyTimeoutMs
  for (;;) {
    try {
      browser.run(['wait', selector])
      return
    } catch (error) {
      if (Date.now() > deadline) throw error
      await delay(1000)
    }
  }
}

export async function openConsole(browser: Browser, baseUrl: string) {
  setViewport(browser, 1440, 900)
  try {
    browser.run(['open', `${baseUrl}/`])
  } catch (error) {
    // A cold Vite cache or a swapping machine can outlast the load timeout.
    // The page keeps loading, and navigating again would restart it.
    if (!String(error).includes('waiting for load state')) throw error
  }
  await waitForFrame(browser, selectedFrame)
  const consoleTab = findTab(browser, '/')
  if (!consoleTab) {
    throw new Error(`console is not open; tabs: ${listTabUrls(browser).join(', ')}`)
  }
  return consoleTab
}

// A cold start can leave Present's popup blank for good, so retry the click instead of waiting.
const outputTabAttempts = 4
const outputTabPollMs = 10_000

export async function openOutputWindow(browser: Browser) {
  let outputTab: string | undefined

  for (let attempt = 1; attempt <= outputTabAttempts && !outputTab; attempt += 1) {
    browser.run(['click', 'button[title="Open the live output window"]'])
    const deadline = Date.now() + outputTabPollMs
    outputTab = findTab(browser, '/output')
    while (!outputTab && Date.now() < deadline) {
      await delay(250)
      outputTab = findTab(browser, '/output')
    }
    if (!outputTab) {
      closeBlankTabs(browser)
    }
  }
  if (!outputTab) {
    throw new Error(
      `Present opened no /output tab after ${outputTabAttempts} tries; tabs: ${listTabUrls(browser).join(', ')}`,
    )
  }
  // Background tabs are throttled by default, which stalls BroadcastChannel sync.
  browser.run(['tab', 'keep', 'live', outputTab])
  browser.run(['tab', outputTab])
  await waitForFrame(browser, outputFrame)
  return outputTab
}

function closeBlankTabs(browser: Browser) {
  const consoleTab = findTab(browser, '/')
  for (const tab of listTabs(browser)) {
    if (tab.tabId !== consoleTab && (!tab.url || tab.url === 'about:blank')) {
      browser.run(['tab', 'close', tab.tabId])
    }
  }
  if (consoleTab) {
    browser.run(['tab', consoleTab])
  }
}

function listTabs(browser: Browser) {
  return (browser.run(['tab', 'list']) as { tabs: { tabId: string; url: string }[] }).tabs
}

function listTabUrls(browser: Browser) {
  return listTabs(browser).map((tab) => `${tab.tabId} ${tab.url}`)
}

export function findTab(browser: Browser, pathname: string) {
  return listTabs(browser).find((tab) => URL.parse(tab.url)?.pathname === pathname)?.tabId
}

function frameTitle(selector: string, prefix: string) {
  return `(document.querySelector('${selector}')?.getAttribute('aria-label') ?? '').replace(${JSON.stringify(prefix)}, '')`
}

/** The on-air line of the console, such as `Al-Baqarah 2:255`; '' when nothing is on air. */
const onAirTitleInPage = `(() => {
  const text = document.querySelector('${onAirLabel}')?.textContent?.trim() ?? ''
  return text.startsWith('On air: ') ? text.slice('On air: '.length) : ''
})()`

function readInPage(browser: Browser, expression: string) {
  return String(browser.evaluate(expression))
}

function waitFor(browser: Browser, expression: string, failure: () => string) {
  try {
    browser.run(['wait', '--fn', expression])
  } catch {
    throw new Error(failure())
  }
}

/** The title on `/output`. Run it with the output tab active. */
export function readOutputTitle(browser: Browser) {
  return readInPage(browser, frameTitle(outputFrame, 'Live output: '))
}

/** The title the console says is on air. Run it with the console tab active. */
export function readOnAirTitle(browser: Browser) {
  return readInPage(browser, onAirTitleInPage)
}

/** The title of the console preview, which is the selection. Console tab active. */
export function readSelectedTitle(browser: Browser) {
  return readInPage(browser, frameTitle(selectedFrame, 'Selected slide: '))
}

export function waitForOutputTitle(browser: Browser, title: string) {
  waitFor(
    browser,
    `${frameTitle(outputFrame, 'Live output: ')} === ${JSON.stringify(title)}`,
    () => `expected /output to show "${title}", saw "${readOutputTitle(browser)}"`,
  )
}

export function waitForOnAirTitle(browser: Browser, title: string) {
  waitFor(
    browser,
    `${onAirTitleInPage} === ${JSON.stringify(title)}`,
    () =>
      `expected the console to say "${title}" is on air, saw "${readOnAirTitle(browser)}"`,
  )
}

export function waitForSelectedTitle(browser: Browser, title: string) {
  waitFor(
    browser,
    `${frameTitle(selectedFrame, 'Selected slide: ')} === ${JSON.stringify(title)}`,
    () =>
      `expected the console to select "${title}", saw "${readSelectedTitle(browser)}"`,
  )
}

export function waitForNewOutputTitle(browser: Browser, previous: string) {
  waitFor(
    browser,
    `${frameTitle(outputFrame, 'Live output: ')} !== ${JSON.stringify(previous)}`,
    () => `/output stayed on "${previous}"`,
  )
  return readOutputTitle(browser)
}

/** Waits for the console's on-air line to leave `previous` and returns the new title. */
export function waitForNewOnAirTitle(browser: Browser, previous: string) {
  waitFor(
    browser,
    `(() => { const title = ${onAirTitleInPage}; return title !== '' && title !== ${JSON.stringify(previous)} })()`,
    () => `the console stayed on "${previous}" as on air`,
  )
  return readOnAirTitle(browser)
}

export const librarySearchInput = 'input[aria-label="Search Quran"]'
export const otherSearchInput = 'input[aria-label="Search hadith, duas and more"]'

/** Waits until the Library's search results list the slide with this title. */
export function waitForSearchResult(browser: Browser, title: string) {
  browser.run([
    'wait',
    '--fn',
    `[...document.querySelectorAll('[data-library-search-results] button[data-library-slide-id]')].some((b) => b.getAttribute('aria-label').startsWith(${JSON.stringify(`Show ${title}.`)}))`,
  ])
}

/** The select button of a Library slide row, by the title the console shows for it. */
export function librarySlide(title: string) {
  return `[data-console-library] button[aria-label^="${`Show ${title}.`}"]`
}

/** Types in the search of a Library tab and presses Enter. Console tab active. */
export function presentFromSearch(
  browser: Browser,
  query: string,
  title: string,
  tab: 'quran' | 'other' = 'quran',
) {
  browser.run(['click', `[data-library-tab="${tab}"]`])
  browser.run(['fill', tab === 'quran' ? librarySearchInput : otherSearchInput, query])
  waitForSearchResult(browser, title)
  browser.run(['press', 'Enter'])
  waitForOnAirTitle(browser, title)
}

const stageSlotSelectors = {
  status: '[data-console-status-row]',
  preview: '[data-console-preview]',
  actions: '[data-console-action-row]',
  warning: '[data-text-fit-warning-slot]',
}

export type StageRects = Record<keyof typeof stageSlotSelectors, number[]>

/** The fixed slots of the console stage as [left, top, width, height], rounded to a pixel. */
export function readStageRects(browser: Browser): StageRects {
  return JSON.parse(
    String(
      browser.evaluate(`(() => {
        const selectors = ${JSON.stringify(stageSlotSelectors)}
        const rects = {}
        for (const [name, selector] of Object.entries(selectors)) {
          const box = document.querySelector(selector)?.getBoundingClientRect()
          rects[name] = box ? [box.left, box.top, box.width, box.height].map(Math.round) : []
        }
        return JSON.stringify(rects)
      })()`),
    ),
  ) as StageRects
}

/** Throws unless every stage slot has exactly the rect it had in the baseline. */
export function expectStageUnmoved(baseline: StageRects, now: StageRects, what: string) {
  const moved = (Object.keys(stageSlotSelectors) as (keyof StageRects)[]).filter(
    (slot) => baseline[slot].length === 0 || baseline[slot].join() !== now[slot].join(),
  )
  if (moved.length > 0) {
    throw new Error(
      `the console stage moved ${what}: ${moved
        .map((slot) => `${slot} ${baseline[slot].join(',')} -> ${now[slot].join(',')}`)
        .join('; ')}`,
    )
  }
}

/**
 * Makes the console believe the output window is `width` x `height`, the way the real output
 * window's report arrives, and waits for the preview to adopt it. The harness shares one
 * viewport between tabs, so a real second window cannot be held at another size while the
 * console is measured. Run it with the console tab active.
 */
export function simulateOutputViewport(browser: Browser, width: number, height: number) {
  browser.evaluate(`(() => {
    const key = 'wilayah-presenter:v3:output-viewport'
    const newValue = JSON.stringify({ width: ${width}, height: ${height} })
    localStorage.setItem(key, newValue)
    window.dispatchEvent(new StorageEvent('storage', { key, newValue }))
  })()`)
  waitFor(
    browser,
    `document.querySelector('[data-output-preview-canvas]')?.style.aspectRatio === '${width} / ${height}'`,
    () => `the console preview did not adopt a ${width}x${height} output`,
  )
}

/** The output canvas inside the preview slot: its aspect ratio and size, to prove it letterboxes. */
export function readPreviewCanvas(browser: Browser) {
  return JSON.parse(
    String(
      browser.evaluate(`(() => {
        const canvas = document.querySelector('[data-output-preview-canvas]').getBoundingClientRect()
        const slot = document.querySelector('[data-console-preview]').getBoundingClientRect()
        return JSON.stringify({
          canvas: [canvas.width, canvas.height].map(Math.round),
          slot: [slot.width, slot.height].map(Math.round),
        })
      })()`),
    ),
  ) as { canvas: number[]; slot: number[] }
}

const readRegionClipping = (label: string) => `(() => {
  const root = document.querySelector('[aria-label="${label}"]')
  if (!root) return JSON.stringify(['no ${label} region'])
  const column = root.getBoundingClientRect()
  const problems = []
  for (const el of root.querySelectorAll('input, select, textarea, button, summary')) {
    const box = el.getBoundingClientRect()
    // Visually hidden radios are 1px; scrolling tab strips clip by design.
    if (box.width <= 2 || box.height <= 2 || el.closest('.overflow-x-auto')) continue
    const name = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || el.tagName).trim().slice(0, 30)
    if (box.left < column.left - 1 || box.right > column.right + 1)
      problems.push(name + ' sticks out of the column')
    if ((el.tagName === 'INPUT' || el.tagName === 'SELECT') && el.scrollWidth > el.clientWidth + 1)
      problems.push(name + ' clips its value')
    if (el.tagName === 'BUTTON' && el.scrollWidth > el.clientWidth + 1)
      problems.push(name + ' clips its label')
  }
  if (root.scrollWidth - root.clientWidth > 1) problems.push('the column scrolls sideways')
  return JSON.stringify(problems)
})()`

/**
 * Controls in a left-column panel that stick out of it or clip their text; empty when none.
 * Defaults to the tools panel; pass `Library` for the Library.
 */
export function readLeftColumnClipping(
  browser: Browser,
  region: 'operator tools' | 'Library' = 'operator tools',
): string[] {
  return JSON.parse(String(browser.evaluate(readRegionClipping(region)))) as string[]
}

const readScrollPositions = `(() => {
  const positions = { document: document.scrollingElement.scrollTop }
  let depth = 0
  for (let el = document.querySelector('[data-console-status-row]')?.parentElement; el; el = el.parentElement) {
    if (el.scrollHeight > el.clientHeight + 1) positions[el.tagName.toLowerCase() + '#' + depth] = el.scrollTop
    depth += 1
  }
  return JSON.stringify(positions)
})()`

export type ConsoleGeometry = { rects: StageRects; scroll: Record<string, number> }

/** The stage slot rects and the scrollTop of the page and every scrollable ancestor of the stage. */
export function readConsoleGeometry(browser: Browser): ConsoleGeometry {
  return {
    rects: readStageRects(browser),
    scroll: JSON.parse(String(browser.evaluate(readScrollPositions))) as Record<
      string,
      number
    >,
  }
}

/** Throws unless the stage slots and every ancestor scroll offset are exactly where they were. */
export function expectGeometryUnmoved(
  baseline: ConsoleGeometry,
  now: ConsoleGeometry,
  what: string,
) {
  expectStageUnmoved(baseline.rects, now.rects, what)
  const scrolled = Object.keys({ ...baseline.scroll, ...now.scroll }).filter(
    (key) => (baseline.scroll[key] ?? 0) !== (now.scroll[key] ?? 0),
  )
  if (scrolled.length > 0) {
    throw new Error(
      `a scroll container moved ${what}: ${scrolled
        .map((key) => `${key} ${baseline.scroll[key] ?? 0} -> ${now.scroll[key] ?? 0}`)
        .join('; ')}`,
    )
  }
}
