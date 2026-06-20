import { spawn } from 'node:child_process'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const appPort = Number(process.env.WILAYAH_MOCK_RUN_PORT ?? 5178)
const debugPort = Number(process.env.WILAYAH_MOCK_RUN_DEBUG_PORT ?? 9339)
const baseUrl = `http://127.0.0.1:${appPort}`
const outputDir =
  process.env.WILAYAH_MOCK_RUN_OUTPUT_DIR ??
  path.join('/tmp', 'wilayah-presenter-phase-1-mock-run')
const chromePath =
  process.env.CHROME_PATH ??
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const repoRoot = path.resolve(new URL('../../..', import.meta.url).pathname)

const stepResults = []
const screenshots = {
  operatorLight: path.join(outputDir, 'operator-light.png'),
  operatorDark: path.join(outputDir, 'operator-dark.png'),
  operatorMobile: path.join(outputDir, 'operator-mobile.png'),
  outputLowerThird: path.join(outputDir, 'output-lower-third.png'),
}

let devServer
let chrome
let expectedArabicFontSizeAfterDisplayStep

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

  await runStep('fresh operator opens to Al-Fatihah in Quran Browse Mode', async () => {
    await setViewport(tab, 1440, 900)
    await navigate(tab, `${baseUrl}/`)
    await clearAppStorage(tab)
    await navigate(tab, `${baseUrl}/`)
    await waitForText(tab, 'Al-Fatihah 1:1')
    await assertPageText(tab, 'Quran browse')
    await assertPageText(tab, 'Al-Fatihah 1:2')
    await assertNoPageScroll(tab)
    await captureScreenshot(tab, screenshots.operatorLight)
  })

  await runStep('translation text search presents a verse immediately', async () => {
    await setSearchValue(tab, 'worthy entrance')
    await waitForText(tab, 'Al-Isra 17:80')
    await pressKey(tab, 'Enter')
    await waitForHeading(tab, 'Al-Isra 17:80')
    await assertPageText(tab, 'Quran browse')
  })

  await runStep('surah-only search presents virtual Bismillah first', async () => {
    await setSearchValue(tab, '36')
    await waitForText(tab, 'Surah Yasin')
    await pressKey(tab, 'Enter')
    await waitForHeading(tab, 'Surah Yasin')
    await assertPageText(tab, 'Quran browse')
  })

  await runStep(
    'Quran Browse next advances virtual Bismillah to verse 36:1',
    async () => {
      await pressKey(tab, 'ArrowRight')
      await waitForHeading(tab, 'Yasin 36:1')
      await assertPageText(tab, 'Quran browse')
    },
  )

  await runStep('add to playlist does not change live Quran Browse item', async () => {
    await setSearchValue(tab, '17:80')
    await waitForText(tab, 'Al-Isra 17:80')
    await clickButtonInCard(tab, 'Al-Isra 17:80', 'Add')
    await waitForText(tab, 'Session playlist')
    await assertHeading(tab, 'Yasin 36:1')
    await clickButtonByText(tab, 'Close')
  })

  await runStep(
    'playlist mode is explicit and playlist arrows stay in playlist',
    async () => {
      await setSearchValue(tab, '2:255')
      await waitForText(tab, 'Al-Baqarah 2:255')
      await clickButtonInCard(tab, 'Al-Baqarah 2:255', 'Add')
      await waitForText(tab, 'Session playlist')
      await clickButtonByText(tab, 'Al-Isra 17:80')
      await waitForHeading(tab, 'Al-Isra 17:80')
      await assertPageText(tab, 'Playlist')
      await pressKey(tab, 'ArrowRight')
      await waitForHeading(tab, 'Al-Baqarah 2:255')
      await assertPageText(tab, 'Playlist')
      await clickButtonByText(tab, 'Close')
    },
  )

  await runStep('present now exits Playlist Mode back to Quran Browse Mode', async () => {
    await setSearchValue(tab, '36')
    await waitForText(tab, 'Surah Yasin')
    await pressKey(tab, 'Enter')
    await waitForHeading(tab, 'Surah Yasin')
    await assertPageText(tab, 'Quran browse')
  })

  await runStep(
    'operator dark mode toggles without changing live output content',
    async () => {
      await clickButtonByTitle(tab, 'Use dark operator theme')
      await waitForCondition(
        tab,
        "document.querySelector('main')?.dataset.theme === 'dark'",
        'operator dark theme',
      )
      await assertHeading(tab, 'Surah Yasin')
      await captureScreenshot(tab, screenshots.operatorDark)
    },
  )

  await runStep('display drawer changes layouts and exposes font controls', async () => {
    await clickButtonByText(tab, 'Display')
    await waitForText(tab, 'Output settings')
    await selectLayout(tab, 'Full', 'full')
    await selectLayout(tab, 'Presenter left', 'presenter-left')
    await selectLayout(tab, 'Lower left', 'lower-third-left')
    await selectLayout(tab, 'Keyable', 'transparent-key')
    await selectLayout(tab, 'Alert', 'alert-banner')
    await selectLayout(tab, 'Lower third', 'lower-third')
    await assertPageText(tab, 'Auto resize oversized text')

    const arabicSize = await getFontStepperValue(tab, 'Arabic')
    await clickFontStepper(tab, 'Arabic', '+')
    expectedArabicFontSizeAfterDisplayStep = arabicSize + 2
    await waitForCondition(
      tab,
      `(() => {
        const rows = Array.from(document.querySelectorAll('div'))
        const row = rows.find((candidate) => candidate.textContent?.includes('Arabic'))
        return row?.textContent?.includes(String(${expectedArabicFontSizeAfterDisplayStep})) ?? false
      })()`,
      'Arabic font size increment',
    )
    await clickButtonByText(tab, 'Close')
  })

  await runStep('local reload keeps queue, layout, and display settings', async () => {
    await navigate(tab, `${baseUrl}/?operatorTheme=dark`)
    await waitForHeading(tab, 'Surah Yasin')
    await assertButtonText(tab, '2')
    await waitForCondition(
      tab,
      `document.querySelector('[data-layout="lower-third"]') !== null`,
      'persisted lower-third layout preview',
    )
    await clickButtonByText(tab, 'Display')
    await waitForText(tab, 'Output settings')
    await assertFontStepperValue(tab, 'Arabic', expectedArabicFontSizeAfterDisplayStep)
    await clickButtonByText(tab, 'Close')
  })

  await runStep(
    'mobile keeps live preview first and collapses support sections',
    async () => {
      await setViewport(tab, 430, 900)
      await navigate(tab, `${baseUrl}/?operatorTheme=light`)
      await waitForText(tab, 'PREVIEW')
      await waitForCondition(
        tab,
        `Array.from(document.querySelectorAll('button[aria-expanded]')).every((button) => button.getAttribute('aria-expanded') === 'false')`,
        'collapsed mobile support sections',
      )
      await captureScreenshot(tab, screenshots.operatorMobile)
    },
  )

  await runStep(
    'direct output route defaults to Al-Fatihah and accepts hotkeys',
    async () => {
      await setViewport(tab, 1440, 900)
      await navigate(tab, `${baseUrl}/`)
      await clearAppStorage(tab)
      await navigate(tab, `${baseUrl}/output`)
      await waitForText(tab, "Qur'an 1:1")
      await assertNoPageText(tab, 'No live content selected')
      await assertNoPageText(tab, 'Loading')
      await pressKey(tab, 'ArrowRight')
      await waitForText(tab, "Qur'an 1:2")
      await captureScreenshot(tab, screenshots.outputLowerThird)
    },
  )

  await writeReport()
  console.log(`Phase 1 mock run passed (${stepResults.length} steps).`)
  console.log(`Report: ${path.join(outputDir, 'report.json')}`)
  Object.values(screenshots).forEach((screenshot) =>
    console.log(`Screenshot: ${screenshot}`),
  )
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

async function pressKey(tab, key) {
  const code = key.startsWith('Arrow') ? key : key
  await tab.send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    key,
    code,
    windowsVirtualKeyCode: getWindowsVirtualKeyCode(key),
    nativeVirtualKeyCode: getWindowsVirtualKeyCode(key),
  })
  await tab.send('Input.dispatchKeyEvent', {
    type: 'keyUp',
    key,
    code,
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

async function clickButtonByTitle(tab, title) {
  await evaluate(
    tab,
    `
      (() => {
        const button = Array.from(document.querySelectorAll('button'))
          .find((candidate) => candidate.getAttribute('title') === ${JSON.stringify(title)})
        if (!button) throw new Error('Button title not found: ${escapeForError(title)}')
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

async function selectLayout(tab, buttonText, layout) {
  await clickButtonByAriaLabel(tab, `Use ${buttonText} layout`)
  await waitForCondition(
    tab,
    `document.querySelector('[data-layout="${layout}"]') !== null`,
    `${layout} layout preview`,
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

async function clickFontStepper(tab, label, buttonText) {
  await evaluate(
    tab,
    `
      (() => {
        const rows = Array.from(document.querySelectorAll('div'))
          .filter((candidate) => candidate.textContent?.includes(${JSON.stringify(label)}))
        const row = rows.find((candidate) =>
          Array.from(candidate.querySelectorAll('button'))
            .some((button) => button.textContent?.trim() === ${JSON.stringify(buttonText)})
        )
        if (!row) throw new Error('Font stepper not found: ${escapeForError(label)}')
        const button = Array.from(row.querySelectorAll('button'))
          .find((candidate) => candidate.textContent?.trim() === ${JSON.stringify(buttonText)})
        if (!button) throw new Error('Font stepper button not found: ${escapeForError(buttonText)}')
        button.click()
      })()
    `,
  )
}

async function assertButtonText(tab, text) {
  const ok = await evaluateBoolean(
    tab,
    `Array.from(document.querySelectorAll('button')).some((button) => button.textContent?.trim() === ${JSON.stringify(text)})`,
  )

  if (!ok) {
    throw new Error(`Expected button text: ${text}`)
  }
}

async function getFontStepperValue(tab, label) {
  const value = await evaluate(
    tab,
    `
      (() => {
        const rows = Array.from(document.querySelectorAll('div'))
          .filter((candidate) => candidate.textContent?.includes(${JSON.stringify(label)}))
        const row = rows.find((candidate) =>
          Array.from(candidate.querySelectorAll('button'))
            .some((button) => button.textContent?.trim() === '+')
        )
        if (!row) throw new Error('Font stepper not found: ${escapeForError(label)}')
        const value = Array.from(row.querySelectorAll('span'))
          .map((candidate) => candidate.textContent?.trim())
          .find((candidate) => candidate && /^\\d+$/.test(candidate))
        if (!value) throw new Error('Font stepper value not found: ${escapeForError(label)}')
        return Number(value)
      })()
    `,
  )

  if (typeof value !== 'number') {
    throw new Error(`Font stepper value was not numeric: ${label}`)
  }

  return value
}

async function assertFontStepperValue(tab, label, expectedValue) {
  const value = await getFontStepperValue(tab, label)

  if (value !== expectedValue) {
    throw new Error(
      `Expected ${label} font stepper value ${expectedValue}, received ${value}`,
    )
  }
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

async function assertHeading(tab, text) {
  const ok = await evaluateBoolean(
    tab,
    `Array.from(document.querySelectorAll('h1,h2')).some((heading) => heading.textContent?.includes(${JSON.stringify(text)}))`,
  )

  if (!ok) {
    throw new Error(`Expected heading: ${text}`)
  }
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

async function assertNoPageScroll(tab) {
  const ok = await evaluateBoolean(
    tab,
    `
      document.documentElement.scrollHeight <= window.innerHeight + 2 &&
      document.body.scrollHeight <= window.innerHeight + 2
    `,
  )

  if (!ok) {
    throw new Error('Document has page-level scrolling')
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
