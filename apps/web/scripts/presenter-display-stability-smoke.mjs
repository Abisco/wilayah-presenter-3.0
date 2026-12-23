import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import fsp from 'node:fs/promises'
import net from 'node:net'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

import { chromium } from '@playwright/test'

const repoRoot = path.resolve(new URL('../../..', import.meta.url).pathname)
const preferredPort = Number(process.env.WILAYAH_DISPLAY_STABILITY_PORT ?? 5190)
const outputDir =
  process.env.WILAYAH_DISPLAY_STABILITY_OUTPUT_DIR ??
  path.join('/tmp', 'wilayah-presenter-display-stability')
// `layout` runs only the layout-survives-announcement pass (issue #183),
// `preview` only the preview stability passes, `all` (default) both.
const scenario = process.env.WILAYAH_DISPLAY_STABILITY_SCENARIO ?? 'all'
const screenshots = {
  desktop: path.join(outputDir, 'desktop-display-stability.png'),
  mobile: path.join(outputDir, 'mobile-display-stability.png'),
  layoutBefore: path.join(outputDir, 'layout-1-lower-third.png'),
  layoutAnnouncement: path.join(outputDir, 'layout-2-announcement.png'),
  layoutAnnouncementNarrow: path.join(outputDir, 'layout-2-announcement-narrow.png'),
  layoutVerseAgain: path.join(outputDir, 'layout-3-verse-again.png'),
  layoutOperatorWins: path.join(outputDir, 'layout-4-operator-wins.png'),
}
const steps = []

let baseUrl = ''
let devServer

async function main() {
  await fsp.rm(outputDir, { force: true, recursive: true })
  await fsp.mkdir(outputDir, { recursive: true })

  const port = await findFreePort(preferredPort)
  baseUrl = `http://127.0.0.1:${port}`
  devServer = startDevServer(port)
  await waitForHttp(baseUrl, 'Presenter dev server')

  const browser = await chromium.launch()

  try {
    if (scenario === 'all' || scenario === 'layout') {
      await runLayoutSurvivesAnnouncementPass(browser)
    }

    if (scenario === 'all' || scenario === 'preview') {
      await runDesktopStabilityPass(browser)
      await runMobileLayoutPass(browser)
    }
  } finally {
    await browser.close()
    stopDevServer()
  }

  await writeReport()
  console.log(`Presenter display stability smoke passed (${steps.length} checks).`)
  console.log(`Report: ${path.join(outputDir, 'report.json')}`)
  Object.values(screenshots).forEach((screenshot) => {
    if (existsSync(screenshot)) {
      console.log(`Screenshot: ${screenshot}`)
    }
  })
}

async function runDesktopStabilityPass(browser) {
  const context = await browser.newContext({
    viewport: { height: 900, width: 1440 },
  })
  const page = await context.newPage()

  try {
    await preparePage(page)
    await runStep('desktop has an exact preview and the language controls', async () => {
      await expectNoRoleButton(page, 'Readable')
      await expectNoRoleButton(page, 'Exact')
      await expectText(page, 'Output languages')
      await expectText(page, 'Both')
      await expectText(page, 'Arabic')
      await expectText(page, 'English')
      await primePreviewMarker(page)
      await assertPreviewStable(page, 'initial desktop preview')
    })

    await runStep('language output modes do not remount preview', async () => {
      await assertPreviewStableDuring(page, 'rapid language output changes', async () => {
        await clickLanguageOutputMode(page, 'english')
        await page.waitForTimeout(80)
        await clickLanguageOutputMode(page, 'both')
        await page.waitForTimeout(80)
        await clickLanguageOutputMode(page, 'arabic')
        await page.waitForTimeout(80)
        await clickLanguageOutputMode(page, 'both')
      })
      await clickLanguageOutputMode(page, 'english')
      await assertPreviewStable(page, 'English-only output')
      await expectStepperHidden(page, 'arabic', true)
      await expectStepperHidden(page, 'translation', false)
      await clickLanguageOutputMode(page, 'arabic')
      await assertPreviewStable(page, 'Arabic-only output')
      await expectStepperHidden(page, 'arabic', false)
      await expectStepperHidden(page, 'translation', true)
      await clickLanguageOutputMode(page, 'both')
      await assertPreviewStable(page, 'dual-language output restored')
      await expectStepperHidden(page, 'arabic', false)
      await expectStepperHidden(page, 'translation', false)
    })

    await runStep('text size steppers do not remount preview', async () => {
      const arabicBefore = await readStepperValue(page, 'arabic')
      const readableBefore = await readStepperValue(page, 'translation')

      await assertPreviewStableDuring(page, 'rapid text size changes', async () => {
        await clickStepper(page, 'Arabic', 'Decrease')
        await page.waitForTimeout(80)
        await clickStepper(page, 'English/readable', 'Decrease')
        await page.waitForTimeout(80)
        await clickStepper(page, 'Arabic', 'Increase')
        await page.waitForTimeout(80)
        await clickStepper(page, 'English/readable', 'Increase')
      })
      await clickStepper(page, 'Arabic', 'Decrease')
      await assertPreviewStable(page, 'Arabic maximum size decreased')
      await clickStepper(page, 'English/readable', 'Decrease')
      await assertPreviewStable(page, 'English/readable maximum size decreased')

      if (
        (await readStepperValue(page, 'arabic')) >= arabicBefore ||
        (await readStepperValue(page, 'translation')) >= readableBefore
      ) {
        throw new Error('The text size steppers did not lower the maximum sizes.')
      }

      await clickStepper(page, 'Arabic', 'Increase')
      await clickStepper(page, 'English/readable', 'Increase')
      await assertPreviewStable(page, 'maximum sizes restored')
    })

    await runStep('huge verse preview stays exact and bounded', async () => {
      const stageBefore = await readGeometry(page)

      await presentSearchResult(page, '2:282', 'quran:2:282')
      await expectText(page, 'Al-Baqarah 2:282')
      await primePreviewMarker(page)
      await assertPreviewStable(page, 'huge verse preview')
      await assertOperatorSurfaceBounded(page, 'huge verse operator surface', stageBefore)
    })

    await page.screenshot({ fullPage: true, path: screenshots.desktop })
  } finally {
    await context.close()
  }
}

async function runLayoutSurvivesAnnouncementPass(browser) {
  const context = await browser.newContext({
    viewport: { height: 900, width: 1440 },
  })
  const page = await context.newPage()

  try {
    await preparePage(page)
    const outputPage = await context.newPage()
    await outputPage.goto(`${baseUrl}/output`)
    await runStep(
      'lower third survives presenting an announcement and presenting the verse again',
      async () => {
        await openToolSection(page, 'Display')
        await page.getByRole('button', { name: 'Use Lower third layout' }).click()
        await presentSearchResult(page, '33:33', 'quran:33:33')
        await expectText(page, 'Al-Ahzab 33:33')
        await expectOnAirLayout(page, 'lower-third', 'verse before the announcement')
        await page.screenshot({ path: screenshots.layoutBefore })

        await presentProgramStartingAnnouncement(page)
        await expectOnAirLayout(page, 'full', 'announcement that asks for Full')
        await expectOnAirLayout(
          outputPage,
          'full',
          'output window showing the announcement',
        )
        await openToolSection(page, 'Display')
        await expectLayoutButtonPressed(page, 'Full', 'announcement that asks for Full')
        const hintVisible = await page
          .locator('[data-output-look-source="present-now"]')
          .isVisible()
        await showLayoutControls(page)
        await page.screenshot({ path: screenshots.layoutAnnouncement })
        await page.setViewportSize({ height: 844, width: 390 })
        await showLayoutControls(page)
        await page.screenshot({
          fullPage: true,
          path: screenshots.layoutAnnouncementNarrow,
        })
        await page.setViewportSize({ height: 900, width: 1440 })

        await presentVerseAgain(page)
        await expectText(page, 'Al-Ahzab 33:33')
        await expectOnAirLayout(page, 'lower-third', 'verse presented again')
        await expectOnAirLayout(
          outputPage,
          'lower-third',
          'output window after the verse is presented again',
        )
        await expectLayoutButtonPressed(page, 'Lower third', 'verse presented again')
        await presentVerseAgain(page)
        await expectOnAirLayout(page, 'lower-third', 'verse presented a second time')
        await page.screenshot({ path: screenshots.layoutVerseAgain })

        if (!hintVisible) {
          throw new Error(
            'Display > Layout did not say the announcement set its own layout.',
          )
        }
      },
    )

    await runStep(
      'the operator wins over an announcement that asks for Full',
      async () => {
        await presentProgramStartingAnnouncement(page)
        await expectOnAirLayout(page, 'full', 'announcement before the operator picks')
        await openToolSection(page, 'Display')
        await page.getByRole('button', { name: 'Use Lower third layout' }).click()
        await expectOnAirLayout(
          page,
          'lower-third',
          'announcement after the operator picks',
        )
        await expectOnAirLayout(outputPage, 'lower-third', 'output window after the pick')
        await expectLayoutButtonPressed(page, 'Lower third', 'announcement after picking')
        await showLayoutControls(page)
        await page.screenshot({ path: screenshots.layoutOperatorWins })
        await presentVerseAgain(page)
        await expectOnAirLayout(page, 'lower-third', 'verse after the operator pick')
      },
    )
  } finally {
    await context.close()
  }
}

async function presentProgramStartingAnnouncement(page) {
  // Announcements live in the Library's Notices tab (#233): load the quick start, then Present now.
  await page.locator('[data-library-tab="notices"]').click()
  await page
    .getByRole('button', { name: /^Program starting/ })
    .first()
    .click()

  const replace = page.getByRole('button', { exact: true, name: 'Replace draft' })

  if (await replace.isVisible()) {
    await replace.click()
  }

  await page.locator('[data-custom-content-action="present"]').click()
}

// Presenting the verse again is how the operator goes back to the layout they chose (no Return button).
async function presentVerseAgain(page) {
  await presentSearchResult(page, '33:33', 'quran:33:33')
}

async function openToolSection(page, title) {
  const toggle = page.getByRole('button', { name: new RegExp(`^${title}:`) })

  // The three-column console (#230) lists the sections in the right column with no toggle.
  if (await toggle.count()) {
    await toggle.first().click()
    return
  }

  await page
    .getByRole('heading', { exact: true, name: title })
    .first()
    .scrollIntoViewIfNeeded()
}

async function showLayoutControls(page) {
  const full = page.getByRole('button', { name: 'Use Full layout' })

  await full.scrollIntoViewIfNeeded({ timeout: 5_000 })
  await page.waitForTimeout(500)
}

function onAirLayoutSelector(page) {
  return page.url().endsWith('/output')
    ? '[data-layout]'
    : '[data-output-preview-canvas="scaled"] [data-layout]'
}

async function expectOnAirLayout(page, expected, label) {
  const selector = onAirLayoutSelector(page)
  await page
    .waitForFunction(
      ({ look, selector }) =>
        document.querySelector(selector)?.getAttribute('data-layout') === look,
      { look: expected, selector },
      { timeout: 4_000 },
    )
    .catch(() => undefined)
  const actual = await page.locator(selector).first().getAttribute('data-layout')

  if (actual !== expected) {
    await page.screenshot({
      path: path.join(outputDir, `failed-${label.replace(/\W+/g, '-')}.png`),
    })
    throw new Error(`${label}: expected the ${expected} layout on air, got ${actual}.`)
  }
}

async function expectLayoutButtonPressed(page, title, label) {
  const pressed = await page
    .getByRole('button', { name: `Use ${title} layout` })
    .getAttribute('aria-pressed')

  if (pressed !== 'true') {
    throw new Error(`${label}: Display > Layout does not show ${title} as pressed.`)
  }
}

async function runMobileLayoutPass(browser) {
  const context = await browser.newContext({
    isMobile: true,
    viewport: { height: 844, width: 390 },
  })
  const page = await context.newPage()

  try {
    await preparePage(page)
    await runStep(
      'mobile hides the preview mode toggle and keeps the stage preview visible',
      async () => {
        await expectNoRoleButton(page, 'Readable')
        await expectNoRoleButton(page, 'Exact')
        await primePreviewMarker(page)
        await assertPreviewStable(page, 'mobile preview')
        const geometry = await readGeometry(page)

        if (geometry.document.scrollWidth > geometry.viewport.width + 2) {
          throw new Error('Mobile operator surface has horizontal overflow.')
        }

        if (!geometry.stagePreview || geometry.stagePreview.height <= 0) {
          throw new Error('The stage preview slot was not visible on mobile.')
        }
      },
    )

    await page.screenshot({ fullPage: true, path: screenshots.mobile })
  } finally {
    await context.close()
  }
}

async function preparePage(page) {
  await page.goto(baseUrl)
  await page.evaluate(() => {
    localStorage.clear()
    sessionStorage.clear()
  })
  await page.goto(baseUrl)
  await expectText(page, 'Al-Fatihah 1:1')
  await page.locator('[data-output-preview-canvas="scaled"]').waitFor({
    state: 'visible',
  })
}

async function presentSearchResult(page, term, resultId) {
  await page.locator('[data-library-tab="quran"]').click()
  await page.getByLabel('Search Quran', { exact: true }).fill(term)
  const result = page.locator(
    `[data-library-search-results] li:has(button[data-library-slide-id="${resultId}"])`,
  )
  await result.waitFor({ state: 'visible', timeout: 10_000 })
  await result.locator('[data-search-result-action="present"]').click()
}

async function primePreviewMarker(page) {
  await page.evaluate(() => {
    const frame = document.querySelector(
      '[data-output-preview-canvas="scaled"] [aria-label^="Selected slide:"]',
    )

    if (!(frame instanceof HTMLElement)) {
      throw new Error('Preview output frame was not found.')
    }

    frame.dataset.stabilityMarker = 'preview-frame-stability-marker'
  })
}

async function assertPreviewStable(page, label) {
  await page.waitForFunction(() => {
    const frame = document.querySelector(
      '[data-output-preview-canvas="scaled"] [aria-label^="Selected slide:"]',
    )

    return Boolean(frame?.textContent?.trim())
  })
  const geometry = await readGeometry(page)

  if (!geometry.preview || !geometry.previewFrame || !geometry.previewCanvas) {
    throw new Error(`${label}: preview structure was missing.`)
  }

  if (geometry.previewFrame.marker !== 'preview-frame-stability-marker') {
    throw new Error(`${label}: preview output frame remounted.`)
  }

  if (!geometry.previewFrame.text) {
    throw new Error(`${label}: preview output frame was blank.`)
  }

  if (geometry.preview.mode !== 'exact') {
    throw new Error(`${label}: preview mode changed to ${geometry.preview.mode}.`)
  }

  const widthRatio = geometry.previewCanvas.width / Math.max(geometry.preview.width, 1)
  const heightRatio = geometry.previewCanvas.height / Math.max(geometry.preview.height, 1)

  if (widthRatio > 1.08 || heightRatio > 1.08) {
    throw new Error(
      `${label}: preview canvas is not exact (${geometry.previewCanvas.width}x${geometry.previewCanvas.height} inside ${geometry.preview.width}x${geometry.preview.height}).`,
    )
  }
}

async function assertPreviewStableDuring(page, label, action) {
  await page.evaluate(() => {
    window.__wilayahPreviewStabilitySamples = []
    window.__wilayahPreviewStabilityActive = true

    function samplePreviewFrame() {
      const preview = document.querySelector('[data-output-preview-canvas="scaled"]')
      const canvas = preview?.firstElementChild
      const frame = preview?.querySelector('[aria-label^="Selected slide:"]')
      const rectOf = (element) => {
        if (!element) {
          return null
        }

        const rect = element.getBoundingClientRect()

        return {
          height: Math.round(rect.height),
          width: Math.round(rect.width),
        }
      }

      window.__wilayahPreviewStabilitySamples.push({
        canvas: rectOf(canvas),
        frame: rectOf(frame),
        marker: frame?.dataset.stabilityMarker ?? null,
        text: frame?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      })

      if (window.__wilayahPreviewStabilityActive) {
        window.requestAnimationFrame(samplePreviewFrame)
      }
    }

    window.requestAnimationFrame(samplePreviewFrame)
  })

  await action()
  await page.waitForTimeout(120)

  const samples = await page.evaluate(() => {
    window.__wilayahPreviewStabilityActive = false
    return window.__wilayahPreviewStabilitySamples ?? []
  })

  if (samples.length < 3) {
    throw new Error(`${label}: preview stability sampling did not run.`)
  }

  const missingSamples = samples.filter((sample) => !sample.frame || !sample.canvas)

  if (missingSamples.length > 0) {
    throw new Error(`${label}: preview structure disappeared during update.`)
  }

  const blankSamples = samples.filter((sample) => !sample.text)

  if (blankSamples.length > 0) {
    throw new Error(`${label}: preview text went blank during update.`)
  }

  const remountedSamples = samples.filter(
    (sample) => sample.marker !== 'preview-frame-stability-marker',
  )

  if (remountedSamples.length > 0) {
    throw new Error(`${label}: preview output frame remounted during update.`)
  }

  const widths = samples.map((sample) => sample.canvas.width)
  const heights = samples.map((sample) => sample.canvas.height)
  const widthDelta = Math.max(...widths) - Math.min(...widths)
  const heightDelta = Math.max(...heights) - Math.min(...heights)

  if (widthDelta > 4 || heightDelta > 4) {
    throw new Error(
      `${label}: preview canvas jumped by ${widthDelta}x${heightDelta}px during update.`,
    )
  }
}

// A long verse must neither widen the page nor resize the stage: the preview slot is fixed.
async function assertOperatorSurfaceBounded(page, label, before) {
  const geometry = await readGeometry(page)

  if (geometry.document.scrollWidth > geometry.viewport.width + 2) {
    throw new Error(`${label}: operator surface has horizontal overflow.`)
  }

  if (!geometry.stagePreview || !before.stagePreview) {
    throw new Error(`${label}: the stage preview slot was missing.`)
  }

  const moved = ['height', 'width', 'top', 'left'].filter(
    (edge) => Math.abs(geometry.stagePreview[edge] - before.stagePreview[edge]) > 2,
  )

  if (moved.length > 0) {
    throw new Error(`${label}: the stage preview slot changed its ${moved.join(', ')}.`)
  }
}

async function readGeometry(page) {
  return page.evaluate(() => {
    const rectOf = (element) => {
      if (!element) {
        return null
      }

      const rect = element.getBoundingClientRect()

      return {
        bottom: Math.round(rect.bottom),
        height: Math.round(rect.height),
        left: Math.round(rect.left),
        right: Math.round(rect.right),
        top: Math.round(rect.top),
        width: Math.round(rect.width),
      }
    }
    const preview = document.querySelector('[data-output-preview-canvas="scaled"]')
    const previewCanvas = preview?.firstElementChild
    const previewFrame = preview?.querySelector('[aria-label^="Selected slide:"]')
    const stagePreview = document.querySelector('[data-console-preview="true"]')

    return {
      document: {
        scrollWidth: document.documentElement.scrollWidth,
      },
      preview: preview
        ? {
            ...rectOf(preview),
            mode: preview.getAttribute('data-output-preview-mode'),
          }
        : null,
      previewCanvas: rectOf(previewCanvas),
      previewFrame: previewFrame
        ? {
            ...rectOf(previewFrame),
            marker: previewFrame.dataset.stabilityMarker ?? null,
            text: previewFrame.textContent?.replace(/\s+/g, ' ').trim() ?? '',
          }
        : null,
      stagePreview: rectOf(stagePreview),
      viewport: {
        height: window.innerHeight,
        width: window.innerWidth,
      },
    }
  })
}

async function clickLanguageOutputMode(page, mode) {
  await page.locator(`[data-language-output-mode="${mode}"]`).click()
}

async function expectText(page, text) {
  await page.waitForFunction(
    (expected) => document.body.innerText.toLowerCase().includes(expected),
    text.toLowerCase(),
  )
}

// Exact, because Playwright matches a role name as a substring: 'Readable' alone also hits the
// 'Decrease/Increase English/readable maximum size' buttons, which are meant to be there.
async function expectNoRoleButton(page, name) {
  const count = await page.getByRole('button', { exact: true, name }).count()

  if (count > 0) {
    throw new Error(`Expected no visible button named ${name}.`)
  }
}

async function expectStepperHidden(page, language, hidden) {
  const stepper = page.locator(`[data-max-font-size-stepper="${language}"]`)

  await stepper.waitFor({ state: 'visible' })
  const text = (await stepper.innerText()).toLowerCase()

  if (text.includes('hidden') !== hidden) {
    throw new Error(
      `Expected the ${language} text size to ${hidden ? 'say Hidden' : 'not say Hidden'}.`,
    )
  }
}

async function readStepperValue(page, language) {
  const text = await page
    .locator(`[data-max-font-size-stepper="${language}"]`)
    .innerText()
  const match = /(\d+)px/.exec(text)

  if (!match) {
    throw new Error(`The ${language} text size stepper shows no px value.`)
  }

  return Number(match[1])
}

async function clickStepper(page, label, direction) {
  await page
    .getByRole('button', { exact: true, name: `${direction} ${label} maximum size` })
    .click()
}

async function runStep(name, action) {
  const startedAt = Date.now()

  try {
    await action()
    steps.push({ durationMs: Date.now() - startedAt, name, status: 'passed' })
    console.log(`PASS ${name}`)
  } catch (error) {
    steps.push({
      durationMs: Date.now() - startedAt,
      error: error instanceof Error ? error.message : String(error),
      name,
      status: 'failed',
    })
    await writeReport()
    throw error
  }
}

function startDevServer(port) {
  const server = spawn(
    'pnpm',
    ['exec', 'vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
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

function stopDevServer() {
  if (devServer && !devServer.killed) {
    devServer.kill('SIGTERM')
  }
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
      // Retry while Vite is still starting.
    }

    await delay(250)
  }

  throw new Error(`${label} did not become ready at ${url}`)
}

async function findFreePort(preferredPort) {
  for (let port = preferredPort; port < preferredPort + 20; port += 1) {
    if (await isPortAvailable(port)) {
      return port
    }
  }

  throw new Error(`No free port found starting at ${preferredPort}.`)
}

function isPortAvailable(port) {
  return new Promise((resolve) => {
    const server = net.createServer()

    server.once('error', () => resolve(false))
    server.once('listening', () => {
      server.close(() => resolve(true))
    })
    server.listen(port, '127.0.0.1')
  })
}

async function writeReport() {
  await fsp.mkdir(outputDir, { recursive: true })
  await fsp.writeFile(
    path.join(outputDir, 'report.json'),
    `${JSON.stringify(
      {
        baseUrl,
        generatedAt: new Date().toISOString(),
        screenshots,
        steps,
      },
      null,
      2,
    )}\n`,
  )
}

main().catch((error) => {
  stopDevServer()
  console.error(error instanceof Error ? error.stack : error)
  process.exitCode = 1
})
