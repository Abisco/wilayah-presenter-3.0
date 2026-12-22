import { setTimeout as delay } from 'node:timers/promises'

import type { Browser } from './agent-browser'

// The output window labels its frame "Live output"; the console previews the selection.
const liveOutput =
  'section[aria-label^="Live output"], section[aria-label^="Selected slide"]'
const labelPrefixes = /^(Live output|Selected slide): /
const readyTimeoutMs = 120_000

export function setViewport(browser: Browser, width: number, height: number) {
  browser.run(['set', 'viewport', String(width), String(height)])
}

async function waitForLiveOutput(browser: Browser) {
  const deadline = Date.now() + readyTimeoutMs
  for (;;) {
    try {
      browser.run(['wait', liveOutput])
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
  await waitForLiveOutput(browser)
  const consoleTab = findTab(browser, '/')
  if (!consoleTab) {
    throw new Error(`console is not open; tabs: ${listTabUrls(browser).join(', ')}`)
  }
  return consoleTab
}

export async function openOutputWindow(browser: Browser) {
  browser.run(['click', 'button[title="Open the live output window"]'])
  const deadline = Date.now() + readyTimeoutMs
  let outputTab = findTab(browser, '/output')
  while (!outputTab) {
    if (Date.now() > deadline) {
      throw new Error(
        `Present opened no /output tab; tabs: ${listTabUrls(browser).join(', ')}`,
      )
    }
    await delay(250)
    outputTab = findTab(browser, '/output')
  }
  // Background tabs are throttled by default, which stalls BroadcastChannel sync.
  browser.run(['tab', 'keep', 'live', outputTab])
  browser.run(['tab', outputTab])
  await waitForLiveOutput(browser)
  return outputTab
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

export function readLiveTitle(browser: Browser) {
  const label = browser.evaluate(
    `document.querySelector('${liveOutput}')?.getAttribute('aria-label') ?? ''`,
  )
  return String(label).replace(labelPrefixes, '')
}

export function waitForLiveTitle(browser: Browser, title: string) {
  const expected = JSON.stringify(title)
  try {
    browser.run([
      'wait',
      '--fn',
      `(document.querySelector('${liveOutput}')?.getAttribute('aria-label') ?? '').replace(${labelPrefixes}, '') === ${expected}`,
    ])
  } catch {
    throw new Error(`expected live output "${title}", saw "${readLiveTitle(browser)}"`)
  }
}

export function waitForNewLiveTitle(browser: Browser, previous: string) {
  const label = JSON.stringify(previous)
  try {
    browser.run([
      'wait',
      '--fn',
      `(document.querySelector('${liveOutput}')?.getAttribute('aria-label') ?? '').replace(${labelPrefixes}, '') !== ${label}`,
    ])
  } catch {
    throw new Error(`live output stayed on "${previous}"`)
  }
  return readLiveTitle(browser)
}

export function presentFromSearch(browser: Browser, query: string, title: string) {
  browser.run(['fill', '[aria-label="Quran search"] input', query])
  const heading = JSON.stringify(title)
  browser.run([
    'wait',
    '--fn',
    `[...document.querySelectorAll('[aria-label="Quran search"] h2')].some((h) => h.textContent.trim() === ${heading})`,
  ])
  browser.run(['press', 'Enter'])
  waitForLiveTitle(browser, title)
}
