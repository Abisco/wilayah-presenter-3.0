import { spawn } from 'node:child_process'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const appPort = Number(process.env.WILAYAH_MOBILE_MOCK_RUN_PORT ?? 5180)
const debugPort = Number(process.env.WILAYAH_MOBILE_MOCK_RUN_DEBUG_PORT ?? 9341)
const baseUrl = `http://127.0.0.1:${appPort}`
const outputDir =
  process.env.WILAYAH_MOBILE_MOCK_RUN_OUTPUT_DIR ??
  path.join('/tmp', 'wilayah-presenter-mobile-mock-run')
const chromePath =
  process.env.CHROME_PATH ??
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const repoRoot = path.resolve(new URL('../../..', import.meta.url).pathname)

const viewports = [
  {
    name: 'phone-portrait',
    width: 390,
    height: 844,
    mobile: true,
    description: 'Closed phone portrait controller',
  },
  {
    name: 'foldable-portrait',
    width: 884,
    height: 1104,
    mobile: true,
    description: 'Opened foldable or small tablet portrait controller',
  },
  {
    name: 'foldable-landscape',
    width: 1104,
    height: 884,
    mobile: false,
    description: 'Opened foldable landscape compact desktop controller',
  },
  {
    name: 'desktop-reference',
    width: 1440,
    height: 900,
    mobile: false,
    description: 'Desktop booth reference',
  },
]

const stepResults = []
const observations = []
const findings = []
const screenshots = {
  phoneCollapsed: path.join(outputDir, 'phone-portrait-collapsed.png'),
  phoneSearchOpen: path.join(outputDir, 'phone-portrait-search-open.png'),
  phoneContextOpen: path.join(outputDir, 'phone-portrait-live-flow-open.png'),
  phoneToolsOpen: path.join(outputDir, 'phone-portrait-tools-open.png'),
  phoneDisplayOpen: path.join(outputDir, 'phone-portrait-display-open.png'),
  foldablePortraitSearchOpen: path.join(outputDir, 'foldable-portrait-search-open.png'),
  foldableLandscape: path.join(outputDir, 'foldable-landscape.png'),
  desktopReference: path.join(outputDir, 'desktop-reference.png'),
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

  await runStep('phone portrait baseline keeps preview visible first', async () => {
    await prepareViewport(tab, 'phone-portrait')
    await waitForText(tab, 'PREVIEW')
    await recordGeometryFinding(tab, 'phone collapsed')
    await captureScreenshot(tab, screenshots.phoneCollapsed)
  })

  await runStep('phone portrait search panel does not hide live preview', async () => {
    await prepareViewport(tab, 'phone-portrait')
    await openCollapsibleSection(tab, 'Quran search')
    await waitForText(tab, 'Find and present')
    await recordGeometryFinding(tab, 'phone search open')
    await captureScreenshot(tab, screenshots.phoneSearchOpen)
  })

  await runStep('phone portrait live flow keeps controls reachable', async () => {
    await prepareViewport(tab, 'phone-portrait')
    await openCollapsibleSection(tab, 'live flow')
    await waitForText(tab, 'LIVE NOW')
    await recordGeometryFinding(tab, 'phone live flow open')
    await captureScreenshot(tab, screenshots.phoneContextOpen)
  })

  await runStep('phone portrait tools panel stays below preview', async () => {
    await prepareViewport(tab, 'phone-portrait')
    await openCollapsibleSection(tab, 'operator tools')
    await waitForText(tab, 'Recitations')
    await recordGeometryFinding(tab, 'phone tools open')
    await captureScreenshot(tab, screenshots.phoneToolsOpen)
  })

  await runStep('phone portrait display panel can tune output', async () => {
    await prepareViewport(tab, 'phone-portrait')
    await openCollapsibleSection(tab, 'operator tools')
    await clickButtonByText(tab, 'Display')
    await waitForText(tab, 'Box and text colors')
    await recordGeometryFinding(tab, 'phone display open')
    await captureScreenshot(tab, screenshots.phoneDisplayOpen)
  })

  await runStep('foldable portrait search remains below preview', async () => {
    await prepareViewport(tab, 'foldable-portrait')
    await openCollapsibleSection(tab, 'Quran search')
    await recordGeometryFinding(tab, 'foldable portrait search open')
    await captureScreenshot(tab, screenshots.foldablePortraitSearchOpen)
  })

  await runStep(
    'foldable landscape has compact desktop-like control surface',
    async () => {
      await prepareViewport(tab, 'foldable-landscape')
      await recordGeometryFinding(tab, 'foldable landscape')
      await captureScreenshot(tab, screenshots.foldableLandscape)
    },
  )

  await runStep('desktop reference remains available after mobile passes', async () => {
    await prepareViewport(tab, 'desktop-reference')
    await recordGeometryFinding(tab, 'desktop reference')
    await captureScreenshot(tab, screenshots.desktopReference)
  })

  await writeReport()
  console.log(
    `Mobile operator mock run completed (${stepResults.length} scripted steps, ${observations.length} geometry observations).`,
  )
  console.log(`Report: ${path.join(outputDir, 'report.json')}`)
  Object.values(screenshots).forEach((screenshot) =>
    console.log(`Screenshot: ${screenshot}`),
  )

  if (findings.length) {
    console.log(`Findings: ${findings.length}`)
    findings.forEach((finding) =>
      console.log(
        `${finding.severity.toUpperCase()} ${finding.step}: ${finding.message}`,
      ),
    )
    throw new Error(
      `Mobile operator mock run found ${findings.length} geometry issue(s). See ${path.join(outputDir, 'report.json')}.`,
    )
  }
}

async function prepareViewport(tab, viewportName) {
  const viewport = getViewport(viewportName)
  await setViewport(tab, viewport)
  await navigate(tab, `${baseUrl}/`)
  await clearAppStorage(tab)
  await navigate(tab, `${baseUrl}/`)
  await waitForText(tab, 'Al-Fatihah 1:1')
}

async function recordGeometryFinding(tab, step) {
  const geometry = await readOperatorGeometry(tab)
  const viewport = geometry.viewport

  if (!geometry.preview) {
    findings.push({
      step,
      severity: 'critical',
      message: 'Live preview region was not found.',
      geometry,
    })
    return
  }

  if (geometry.preview.top < 0 || geometry.preview.bottom > viewport.height) {
    findings.push({
      step,
      severity: 'high',
      message: 'Preview extends outside the visible viewport.',
      geometry,
    })
  }

  if (geometry.overlapsPreview.length) {
    findings.push({
      step,
      severity: 'high',
      message: `Open controls overlap the preview: ${geometry.overlapsPreview.join(', ')}.`,
      geometry,
    })
  }

  if (geometry.header && geometry.header.height > viewport.height * 0.22) {
    findings.push({
      step,
      severity: 'medium',
      message: 'Header consumes more than 22% of the viewport height.',
      geometry,
    })
  }

  if (geometry.document.scrollWidth > viewport.width + 2) {
    findings.push({
      step,
      severity: 'high',
      message: 'Document has horizontal overflow.',
      geometry,
    })
  }

  if (viewport.width < 768 && geometry.preview.height > viewport.height * 0.4) {
    findings.push({
      step,
      severity: 'medium',
      message: 'Phone preview is likely too tall for a controller-first layout.',
      geometry,
    })
  }

  observations.push({
    name: `${step} geometry`,
    status: 'observed',
    geometry,
  })
}

async function readOperatorGeometry(tab) {
  return evaluate(
    tab,
    `
      (() => {
        const rectOf = (element) => {
          if (!element) return null
          const rect = element.getBoundingClientRect()
          return {
            top: Math.round(rect.top),
            right: Math.round(rect.right),
            bottom: Math.round(rect.bottom),
            left: Math.round(rect.left),
            width: Math.round(rect.width),
            height: Math.round(rect.height),
          }
        }
        const intersects = (a, b) =>
          Boolean(a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)
        const preview = rectOf(document.querySelector('[aria-label="live output preview"]'))
        const candidates = [
          ['search section', document.querySelector('[aria-label="Quran search"]')],
          ['live flow section', document.querySelector('[aria-label="live flow"]')],
          ['tools section', document.querySelector('[aria-label="operator tools"]')],
          ['search results', document.querySelector('[data-mobile-search-results]')],
          ['feedback dialog', document.querySelector('[role="dialog"]')],
          ['help popover', document.querySelector('[data-operator-help-popover]')],
        ]
        const overlapsPreview = candidates
          .map(([name, element]) => [name, rectOf(element)])
          .filter(([, rect]) => intersects(rect, preview))
          .map(([name]) => name)
        return {
          viewport: {
            width: window.innerWidth,
            height: window.innerHeight,
          },
          document: {
            scrollWidth: document.documentElement.scrollWidth,
            scrollHeight: document.documentElement.scrollHeight,
          },
          header: rectOf(document.querySelector('header')),
          preview,
          outputCanvas: rectOf(document.querySelector('[data-output-preview-canvas="scaled"]')),
          searchSection: rectOf(document.querySelector('[aria-label="Quran search"]')),
          liveFlowSection: rectOf(document.querySelector('[aria-label="live flow"]')),
          toolsSection: rectOf(document.querySelector('[aria-label="operator tools"]')),
          overlapsPreview,
        }
      })()
    `,
  )
}

async function openCollapsibleSection(tab, ariaLabel) {
  await evaluate(
    tab,
    `
      (() => {
        const section = document.querySelector('[aria-label="${escapeForSelector(ariaLabel)}"]')
        if (!section) throw new Error('Section not found: ${escapeForError(ariaLabel)}')
        const button = section.querySelector('button[aria-expanded="false"]')
        if (button) button.click()
      })()
    `,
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
      `Mobile mock run failed: ${name}\\n${error instanceof Error ? error.stack : error}`,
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
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wilayah-mobile-chrome-'))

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
  const ready = new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true })
    socket.addEventListener('error', reject, { once: true })
  })

  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data)

    if (!message.id || !pending.has(message.id)) {
      return
    }

    const { resolve, reject } = pending.get(message.id)
    pending.delete(message.id)

    if (message.error) {
      reject(new Error(message.error.message))
      return
    }

    resolve(message.result)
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

async function setViewport(tab, viewport) {
  await tab.send('Emulation.setDeviceMetricsOverride', {
    width: viewport.width,
    height: viewport.height,
    deviceScaleFactor: 1,
    mobile: viewport.mobile,
  })
}

async function clearAppStorage(tab) {
  await evaluate(tab, `localStorage.clear()`)
}

async function clickButtonByText(tab, text) {
  await evaluate(
    tab,
    `
      (() => {
        const button = Array.from(document.querySelectorAll('button'))
          .find((candidate) => candidate.textContent?.trim() === ${JSON.stringify(text)})
        if (!button) throw new Error('Button not found: ${escapeForError(text)}')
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
        viewports,
        steps: stepResults,
        observations,
        findings,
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

function getViewport(name) {
  const viewport = viewports.find((candidate) => candidate.name === name)

  if (!viewport) {
    throw new Error(`Unknown viewport: ${name}`)
  }

  return viewport
}

function ensureChromeExists() {
  if (!fs.existsSync(chromePath)) {
    throw new Error(
      `Chrome was not found at ${chromePath}. Set CHROME_PATH to run the mock run.`,
    )
  }
}

function escapeForSelector(value) {
  return String(value).replace(/"/g, '\\"')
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
