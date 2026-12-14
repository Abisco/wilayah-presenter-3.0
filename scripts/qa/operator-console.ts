import { setTimeout as delay } from 'node:timers/promises'

import type { Browser } from './agent-browser'

const liveOutput = 'section[aria-label^="Live output"]'
const liveLabelPrefix = 'Live output: '
const readyTimeoutMs = 90_000

export function setViewport(browser: Browser, width: number, height: number) {
  browser.run(['set', 'viewport', String(width), String(height)])
}

export async function openConsole(browser: Browser, baseUrl: string) {
  setViewport(browser, 1440, 900)
  const deadline = Date.now() + readyTimeoutMs
  for (;;) {
    try {
      browser.run(['open', `${baseUrl}/`])
      browser.run(['wait', liveOutput])
      const consoleTab = findTab(browser, '/')
      if (consoleTab) return consoleTab
    } catch (error) {
      // Vite's first cold load can outlast one wait while it optimizes dependencies.
      if (Date.now() > deadline) throw error
      await delay(1000)
    }
  }
}

export async function openOutputWindow(browser: Browser) {
  browser.run(['click', 'button[title="Open the live output window"]'])
  const deadline = Date.now() + readyTimeoutMs
  let outputTab = findTab(browser, '/output')
  while (!outputTab) {
    if (Date.now() > deadline) throw new Error('Present did not open an /output tab')
    await delay(250)
    outputTab = findTab(browser, '/output')
  }
  // Background tabs are throttled by default, which stalls BroadcastChannel sync.
  browser.run(['tab', 'keep', 'live', outputTab])
  browser.run(['tab', outputTab])
  browser.run(['wait', liveOutput])
  return outputTab
}

export function findTab(browser: Browser, pathname: string) {
  const { tabs } = browser.run(['tab', 'list']) as {
    tabs: { tabId: string; url: string }[]
  }
  return tabs.find((tab) => URL.parse(tab.url)?.pathname === pathname)?.tabId
}

export function readLiveTitle(browser: Browser) {
  const label = browser.evaluate(
    `document.querySelector('${liveOutput}')?.getAttribute('aria-label') ?? ''`,
  )
  return String(label).replace(liveLabelPrefix, '')
}

export function waitForLiveTitle(browser: Browser, title: string) {
  const expected = JSON.stringify(`${liveLabelPrefix}${title}`)
  try {
    browser.run([
      'wait',
      '--fn',
      `document.querySelector('${liveOutput}')?.getAttribute('aria-label') === ${expected}`,
    ])
  } catch {
    throw new Error(`expected live output "${title}", saw "${readLiveTitle(browser)}"`)
  }
}

export function waitForNewLiveTitle(browser: Browser, previous: string) {
  const label = JSON.stringify(`${liveLabelPrefix}${previous}`)
  try {
    browser.run([
      'wait',
      '--fn',
      `document.querySelector('${liveOutput}')?.getAttribute('aria-label') !== ${label}`,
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
