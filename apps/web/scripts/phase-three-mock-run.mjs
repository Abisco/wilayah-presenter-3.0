import { spawn } from 'node:child_process'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const appPort = Number(process.env.WILAYAH_MOCK_RUN_PORT ?? 5179)
const debugPort = Number(process.env.WILAYAH_MOCK_RUN_DEBUG_PORT ?? 9340)
const baseUrl = `http://127.0.0.1:${appPort}`
const outputDir =
  process.env.WILAYAH_MOCK_RUN_OUTPUT_DIR ??
  path.join('/tmp', 'wilayah-presenter-phase-3-mock-run')
const chromePath =
  process.env.CHROME_PATH ??
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const repoRoot = path.resolve(new URL('../../..', import.meta.url).pathname)

const stepResults = []
const screenshots = {
  customAlertOperator: path.join(outputDir, 'custom-alert-operator.png'),
  customAlertOutput: path.join(outputDir, 'custom-alert-output.png'),
  announcementTemplates: path.join(outputDir, 'announcement-templates.png'),
  mixedPlaylist: path.join(outputDir, 'mixed-playlist.png'),
  searchFilterMenu: path.join(outputDir, 'search-filter-menu.png'),
  searchHadithFilter: path.join(outputDir, 'search-hadith-filter.png'),
  searchCreatedFilter: path.join(outputDir, 'search-created-filter.png'),
  feedbackDialog: path.join(outputDir, 'feedback-dialog.png'),
  mobileAnnouncements: path.join(outputDir, 'mobile-announcements.png'),
}

let devServer
let chrome

async function main() {
  await fsp.rm(outputDir, { force: true, recursive: true })
  await fsp.mkdir(outputDir, { recursive: true })

  ensureChromeExists()

  devServer = startDevServer()
  await waitForHttp(baseUrl, 'Vite dev server')

  chrome = startChrome()
  const tab = await connectToFirstChromeTab()
  await tab.send('Page.enable')
  await tab.send('Runtime.enable')
  await tab.send('Input.setIgnoreInputEvents', { ignore: false })

  await runStep('fresh operator opens with Phase 3 surfaces available', async () => {
    await setViewport(tab, 1440, 900)
    await navigate(tab, `${baseUrl}/`)
    await clearAppStorage(tab)
    await navigate(tab, `${baseUrl}/`)
    await waitForText(tab, 'Al-Fatihah 1:1')
    await assertPageText(tab, 'Recitations')
    await assertPageText(tab, 'Announcements')
  })

  await runStep('search filter menu can narrow to hadith results', async () => {
    await setSearchValue(tab, 'Seeking knowledge')
    await waitForText(tab, 'Al-Kafi - Hadith 1, Book 2, Chapter 1')
    await clickButtonByAriaLabel(tab, 'Search filters: All sources')
    await waitForText(tab, 'Dua / Ziyarat')
    await captureScreenshot(tab, screenshots.searchFilterMenu)
    await clickButtonByText(tab, 'Hadith')
    await waitForText(tab, 'THAQALAYN')
    await captureScreenshot(tab, screenshots.searchHadithFilter)
    await clickButtonByAriaLabel(tab, 'Search filters: Hadith')
    await clickButtonByText(tab, 'All sources')
    await setSearchValue(tab, '')
    await blurActiveElement(tab)
  })

  await runStep('template alert can be edited and presented', async () => {
    await clickToolSection(tab, 'announcements')
    await waitForToolSection(tab, 'announcements', 'Quick starts')
    await clickButtonByText(tab, 'Parking / towing')
    await setInputValue(tab, 'input[placeholder="Parking notice"]', 'Parking notice')
    await setInputValue(
      tab,
      '#custom-content-primary-text',
      'Mercedes CWWX 995 towing now.',
    )
    await clickFormButtonByText(tab, 'Present')
    await waitForHeading(tab, 'Parking notice')
    await waitForText(tab, 'Mercedes CWWX 995 towing now.')
    await waitForCondition(
      tab,
      `document.querySelector('[data-layout="alert-banner"]') !== null`,
      'alert layout preview',
    )
    await captureScreenshot(tab, screenshots.customAlertOperator)
  })

  await runStep('custom alert output route renders without loading state', async () => {
    await navigate(tab, `${baseUrl}/output`)
    await waitForText(tab, 'Mercedes CWWX 995 towing now.')
    await assertNoPageText(tab, 'Loading')
    await assertNoPageText(tab, 'No live content selected')
    await captureScreenshot(tab, screenshots.customAlertOutput)
    await navigate(tab, `${baseUrl}/`)
    await waitForHeading(tab, 'Parking notice')
  })

  await runStep('created filter finds local custom content', async () => {
    await clickButtonByAriaLabel(tab, 'Search filters: All sources')
    await clickButtonByText(tab, 'Created')
    await setSearchValue(tab, 'Mercedes towing')
    await waitForText(tab, 'LOCAL')
    await waitForText(tab, 'Parking notice')
    await captureScreenshot(tab, screenshots.searchCreatedFilter)
    await clickButtonByAriaLabel(tab, 'Search filters: Created')
    await clickButtonByText(tab, 'All sources')
    await setSearchValue(tab, '')
    await blurActiveElement(tab)
  })

  await runStep('local template can be saved and reused in Announcements', async () => {
    await clickToolSection(tab, 'announcements')
    await waitForToolSection(tab, 'announcements', 'Quick starts')
    await setInputValue(tab, 'input[placeholder="Parking notice"]', 'Ladies overflow')
    await setInputValue(
      tab,
      '#custom-content-primary-text',
      'Please use the upstairs hall for additional seating.',
    )
    await clickFormButtonByText(tab, 'Save')
    await waitForText(tab, 'Ladies overflow saved as a new quick start.')
    await waitForText(tab, 'Ladies overflow')
    await captureScreenshot(tab, screenshots.announcementTemplates)
  })

  await runStep('mixed Quran, ziyarat, and hadith playlist can be prepared', async () => {
    await addSearchResultToPlaylist(tab, 'worthy entrance', 'Al-Isra 17:80')
    await addSearchResultToPlaylist(
      tab,
      'prostrate yourself',
      'Ziyarat Ashura - Instruction 133',
    )
    await addSearchResultToPlaylist(
      tab,
      'Seeking knowledge',
      'Al-Kafi - Hadith 1, Book 2, Chapter 1',
    )
    await assertPageText(tab, 'Al-Isra 17:80')
    await assertPageText(tab, 'Ziyarat Ashura - Instruction 133')
    await assertPageText(tab, 'Al-Kafi - Hadith 1, Book 2, Chapter 1')
    await setSearchValue(tab, '')
    await blurActiveElement(tab)
  })

  await runStep('Playlist Mode advances mixed-source queue explicitly', async () => {
    await clickPresentationMode(tab, 'Playlist')
    await waitForHeading(tab, 'Al-Isra 17:80')
    await pressKey(tab, 'ArrowRight')
    await waitForHeading(tab, 'Ziyarat Ashura - Instruction 133')
    await pressKey(tab, 'ArrowRight')
    await waitForHeading(tab, 'Al-Kafi - Hadith 1, Book 2, Chapter 1')
    await captureScreenshot(tab, screenshots.mixedPlaylist)
  })

  await runStep('feedback dialog stores a local beta report', async () => {
    await clickButtonByAriaLabel(tab, 'Report bug or send feedback')
    await waitForText(tab, 'Report something')
    await setInputValue(
      tab,
      'textarea[placeholder^="Example: Lower third"]',
      'Mock run report: search labels should stay clear.',
    )
    await clickFormButtonByText(tab, 'Submit')
    await waitForText(tab, 'ready for review')
    await captureScreenshot(tab, screenshots.feedbackDialog)
    await clickButtonByAriaLabel(tab, 'Close feedback')
  })

  await runStep(
    'mobile keeps preview first while Announcements are reachable',
    async () => {
      await setViewport(tab, 430, 900)
      await navigate(tab, `${baseUrl}/?operatorTheme=light`)
      await waitForText(tab, 'PREVIEW')
      await clickButtonByText(tab, 'Tools')
      await clickToolSection(tab, 'announcements')
      await waitForToolSection(tab, 'announcements', 'Quick starts')
      await captureScreenshot(tab, screenshots.mobileAnnouncements)
    },
  )

  await writeReport()
  console.log(`Phase 3 mock run passed (${stepResults.length} steps).`)
  console.log(`Report: ${path.join(outputDir, 'report.json')}`)
  Object.values(screenshots).forEach((screenshot) =>
    console.log(`Screenshot: ${screenshot}`),
  )
}

async function addSearchResultToPlaylist(tab, query, expectedCardText) {
  await setSearchValue(tab, query)
  await waitForText(tab, expectedCardText)
  await clickButtonInCard(tab, expectedCardText, 'Add')
  await waitForSearchResultsClosed(tab)
  await waitForText(tab, expectedCardText)
}

async function runStep(name, action) {
  const startedAt = Date.now()

  try {
    await action()
    stepResults.push({
      name,
      status: 'passed',
      durationMs: Date.now() - startedAt,
    })
    console.log(`PASS ${name}`)
  } catch (error) {
    stepResults.push({
      name,
      status: 'failed',
      durationMs: Date.now() - startedAt,
      error: error instanceof Error ? error.message : String(error),
    })
    throw new Error(
      `Mock run failed: ${name}\n${error instanceof Error ? error.stack : error}`,
      { cause: error },
    )
  }
}

function startDevServer() {
  const server = spawn(
    'pnpm',
    ['exec', 'vite', '--host', '127.0.0.1', '--port', String(appPort), '--strictPort'],
    {
      cwd: path.join(repoRoot, 'apps/web'),
      env: { ...process.env, FORCE_COLOR: '0' },
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  )

  server.stdout.on('data', (chunk) => {
    if (process.env.WILAYAH_MOCK_RUN_VERBOSE) {
      process.stdout.write(chunk)
    }
  })
  server.stderr.on('data', (chunk) => {
    if (process.env.WILAYAH_MOCK_RUN_VERBOSE) {
      process.stderr.write(chunk)
    }
  })

  return server
}

function startChrome() {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wilayah-mock-run-chrome-'))

  return spawn(
    chromePath,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      `--remote-debugging-port=${debugPort}`,
      '--window-size=1440,900',
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: 'ignore' },
  )
}

async function connectToFirstChromeTab() {
  const startedAt = Date.now()

  while (Date.now() - startedAt < 10_000) {
    try {
      const tabs = await readJson(`http://127.0.0.1:${debugPort}/json`)
      const tab = tabs.find(isUsablePageTarget)

      if (tab) {
        return createCdpClient(tab.webSocketDebuggerUrl)
      }

      const newTab = await createChromeTab('about:blank')

      if (newTab.webSocketDebuggerUrl) {
        return createCdpClient(newTab.webSocketDebuggerUrl)
      }
    } catch {
      await delay(100)
    }
  }

  throw new Error('Chrome debugging endpoint did not start')
}

function isUsablePageTarget(candidate) {
  return (
    candidate.type === 'page' &&
    candidate.webSocketDebuggerUrl &&
    !candidate.url?.startsWith('chrome-extension:')
  )
}

function createCdpClient(webSocketUrl) {
  const socket = new WebSocket(webSocketUrl)
  let nextId = 1
  const pending = new Map()
  const eventWaiters = new Map()
  const ready = new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true })
    socket.addEventListener('error', reject, { once: true })
  })

  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data)

    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id)
      pending.delete(message.id)

      if (message.error) {
        reject(new Error(message.error.message))
        return
      }

      resolve(message.result)
      return
    }

    const waiters = eventWaiters.get(message.method)

    if (!waiters?.length) {
      return
    }

    waiters.splice(0).forEach((resolve) => resolve(message.params))
  })

  return {
    async send(method, params = {}) {
      await ready
      const id = nextId++
      socket.send(JSON.stringify({ id, method, params }))

      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject })
      })
    },
    waitForEvent(method, timeoutMs = 10_000) {
      return new Promise((resolve, reject) => {
        const timeout = setTimeout(
          () => reject(new Error(`Timed out waiting for ${method}`)),
          timeoutMs,
        )
        const waiters = eventWaiters.get(method) ?? []
        waiters.push((params) => {
          clearTimeout(timeout)
          resolve(params)
        })
        eventWaiters.set(method, waiters)
      })
    },
    close() {
      socket.close()
    },
  }
}

async function navigate(tab, url) {
  const result = await tab.send('Page.navigate', { url })

  if (result.errorText && result.errorText !== 'net::ERR_ABORTED') {
    throw new Error(`Navigation failed: ${result.errorText}`)
  }

  await waitForCondition(
    tab,
    'document.readyState === "complete" && document.body !== null',
    'page ready',
  )
}

async function setViewport(tab, width, height) {
  await tab.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width < 768,
  })
}

async function clearAppStorage(tab) {
  await evaluate(tab, `localStorage.clear()`)
}

async function setSearchValue(tab, value) {
  await evaluate(
    tab,
    `
      (() => {
        const input = document.querySelector('input')
        if (!input) throw new Error('Search input not found')
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
        setter.call(input, ${JSON.stringify(value)})
        input.dispatchEvent(new Event('input', { bubbles: true }))
        input.focus()
      })()
    `,
  )
}

async function setInputValue(tab, selector, value) {
  await evaluate(
    tab,
    `
      (() => {
        const input = document.querySelector(${JSON.stringify(selector)})
        if (!input) throw new Error('Input not found: ${escapeForError(selector)}')
        const prototype = input instanceof HTMLTextAreaElement
          ? HTMLTextAreaElement.prototype
          : HTMLInputElement.prototype
        const setter = Object.getOwnPropertyDescriptor(prototype, 'value').set
        setter.call(input, ${JSON.stringify(value)})
        input.dispatchEvent(new Event('input', { bubbles: true }))
        input.focus()
      })()
    `,
  )
}

async function blurActiveElement(tab) {
  await evaluate(tab, `document.activeElement?.blur()`)
}

async function pressKey(tab, key) {
  await tab.send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    key,
    code: key,
    windowsVirtualKeyCode: getWindowsVirtualKeyCode(key),
    nativeVirtualKeyCode: getWindowsVirtualKeyCode(key),
  })
  await tab.send('Input.dispatchKeyEvent', {
    type: 'keyUp',
    key,
    code: key,
    windowsVirtualKeyCode: getWindowsVirtualKeyCode(key),
    nativeVirtualKeyCode: getWindowsVirtualKeyCode(key),
  })
}

async function clickButtonByText(tab, text) {
  await evaluate(
    tab,
    `
      (() => {
        const button = Array.from(document.querySelectorAll('button'))
          .find((candidate) => candidate.textContent?.includes(${JSON.stringify(text)}))
        if (!button) throw new Error('Button not found: ${escapeForError(text)}')
        button.click()
      })()
    `,
  )
}

async function clickButtonByAriaLabel(tab, label) {
  await evaluate(
    tab,
    `
      (() => {
        const button = Array.from(document.querySelectorAll('button'))
          .find((candidate) => candidate.getAttribute('aria-label') === ${JSON.stringify(label)})
        if (!button) throw new Error('Button aria-label not found: ${escapeForError(label)}')
        button.click()
      })()
    `,
  )
}

async function clickToolSection(tab, sectionId) {
  await evaluate(
    tab,
    `
      (() => {
        const button = document.querySelector(${JSON.stringify(`[data-tool-section-trigger="${sectionId}"]`)})
        if (!button) throw new Error('Tool section trigger not found: ${escapeForError(sectionId)}')
        button.click()
      })()
    `,
  )
}

async function clickFormButtonByText(tab, text) {
  await evaluate(
    tab,
    `
      (() => {
        const button = Array.from(document.querySelectorAll('form button'))
          .find((candidate) => candidate.textContent?.includes(${JSON.stringify(text)}))
        if (!button) throw new Error('Form button not found: ${escapeForError(text)}')
        button.click()
      })()
    `,
  )
}

async function clickButtonInCard(tab, cardText, buttonText) {
  await evaluate(
    tab,
    `
      (() => {
        const cards = Array.from(document.querySelectorAll('div, article, aside'))
          .filter((candidate) => candidate.textContent?.includes(${JSON.stringify(cardText)}))
          .sort((left, right) => (left.textContent?.length ?? 0) - (right.textContent?.length ?? 0))
        const card = cards.find((candidate) =>
          Array.from(candidate.querySelectorAll('button'))
            .some((button) => button.textContent?.includes(${JSON.stringify(buttonText)}))
        )
        if (!card) throw new Error('Card not found: ${escapeForError(cardText)}')
        const button = Array.from(card.querySelectorAll('button'))
          .find((candidate) => candidate.textContent?.includes(${JSON.stringify(buttonText)}))
        if (!button) throw new Error('Card button not found: ${escapeForError(buttonText)}')
        button.click()
      })()
    `,
  )
}

async function clickPresentationMode(tab, label) {
  await evaluate(
    tab,
    `
      (() => {
        const group = document.querySelector('[aria-label="Presentation mode"]')
        if (!group) throw new Error('Presentation mode group not found')
        const button = Array.from(group.querySelectorAll('button'))
          .find((candidate) => candidate.textContent?.includes(${JSON.stringify(label)}))
        if (!button) throw new Error('Presentation mode not found: ${escapeForError(label)}')
        button.click()
      })()
    `,
  )
}

async function waitForText(tab, text) {
  await waitForCondition(
    tab,
    `document.body.innerText.includes(${JSON.stringify(text)})`,
    `text ${text}`,
  )
}

async function waitForHeading(tab, text) {
  await waitForCondition(
    tab,
    `Array.from(document.querySelectorAll('h1,h2')).some((heading) => heading.textContent?.includes(${JSON.stringify(text)}))`,
    `heading ${text}`,
  )
}

async function waitForSearchResultsClosed(tab) {
  await waitForCondition(
    tab,
    `document.querySelector('[data-mobile-search-results="true"]') === null`,
    'search results popover to close',
  )
}

async function waitForToolSection(tab, sectionId, text) {
  await waitForCondition(
    tab,
    `
      (() => {
        const body = document.querySelector('[data-operator-tools-body="true"]')
        const section = document.querySelector(${JSON.stringify(`[data-tool-section="${sectionId}"]`)})
        if (!body || !section || !section.textContent?.includes(${JSON.stringify(text)})) {
          return false
        }
        const bodyRect = body.getBoundingClientRect()
        const sectionRect = section.getBoundingClientRect()
        return sectionRect.bottom > bodyRect.top && sectionRect.top < bodyRect.bottom
      })()
    `,
    `visible tool section ${sectionId}`,
  )
}

async function assertPageText(tab, text) {
  const ok = await evaluateBoolean(
    tab,
    `document.body.innerText.includes(${JSON.stringify(text)})`,
  )

  if (!ok) {
    throw new Error(`Expected page text: ${text}`)
  }
}

async function assertNoPageText(tab, text) {
  const ok = await evaluateBoolean(
    tab,
    `!document.body.innerText.includes(${JSON.stringify(text)})`,
  )

  if (!ok) {
    throw new Error(`Unexpected page text: ${text}`)
  }
}

async function waitForCondition(tab, expression, description, timeoutMs = 10_000) {
  const startedAt = Date.now()

  while (Date.now() - startedAt < timeoutMs) {
    if (await evaluateBoolean(tab, expression)) {
      return
    }

    await delay(100)
  }

  throw new Error(`Timed out waiting for ${description}. ${await getPageDebug(tab)}`)
}

async function evaluateBoolean(tab, expression) {
  const result = await evaluate(tab, `Boolean(${expression})`)

  return result === true
}

async function evaluate(tab, expression) {
  const result = await tab.send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  })

  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.text ?? 'Runtime evaluation failed')
  }

  return result.result.value
}

async function captureScreenshot(tab, filePath) {
  const result = await tab.send('Page.captureScreenshot', {
    captureBeyondViewport: false,
    format: 'png',
  })
  await fsp.writeFile(filePath, Buffer.from(result.data, 'base64'))
}

async function writeReport() {
  await fsp.writeFile(
    path.join(outputDir, 'report.json'),
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        baseUrl,
        steps: stepResults,
        screenshots,
      },
      null,
      2,
    ),
  )
}

async function waitForHttp(url, label) {
  const startedAt = Date.now()

  while (Date.now() - startedAt < 20_000) {
    try {
      const response = await fetch(url)

      if (response.ok) {
        return
      }
    } catch {
      await delay(250)
    }
  }

  throw new Error(`${label} did not become ready at ${url}`)
}

async function readJson(url) {
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(`${url} responded with ${response.status}`)
  }

  return response.json()
}

async function createChromeTab(url) {
  const endpoint = `http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent(url)}`
  let response = await fetch(endpoint, { method: 'PUT' })

  if (response.status === 405) {
    response = await fetch(endpoint)
  }

  if (!response.ok) {
    throw new Error(`${endpoint} responded with ${response.status}`)
  }

  return response.json()
}

function ensureChromeExists() {
  if (!fs.existsSync(chromePath)) {
    throw new Error(
      `Chrome was not found at ${chromePath}. Set CHROME_PATH to run the mock run.`,
    )
  }
}

function getWindowsVirtualKeyCode(key) {
  switch (key) {
    case 'ArrowLeft':
      return 37
    case 'ArrowRight':
      return 39
    case 'Enter':
      return 13
    default:
      return key.length === 1 ? key.toUpperCase().charCodeAt(0) : 0
  }
}

function escapeForError(value) {
  return String(value).replace(/'/g, "\\'")
}

async function getPageDebug(tab) {
  try {
    const debug = await evaluate(
      tab,
      `({
        href: window.location.href,
        readyState: document.readyState,
        text: document.body?.innerText?.slice(0, 500) ?? ''
      })`,
    )

    return `Current page: ${JSON.stringify(debug)}`
  } catch (error) {
    return `Page debug unavailable: ${error instanceof Error ? error.message : String(error)}`
  }
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function cleanup() {
  if (devServer && !devServer.killed) {
    devServer.kill('SIGTERM')
  }

  if (chrome && !chrome.killed) {
    chrome.kill('SIGTERM')
  }
}

process.on('exit', cleanup)
process.on('SIGINT', () => {
  cleanup()
  process.exit(130)
})
process.on('SIGTERM', () => {
  cleanup()
  process.exit(143)
})

main()
  .catch(async (error) => {
    try {
      await writeReport()
    } catch {
      // The thrown error below is more useful than a report-write failure.
    }

    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(cleanup)
