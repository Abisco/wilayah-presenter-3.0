import { spawn } from 'node:child_process'
import fsp from 'node:fs/promises'
import net from 'node:net'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

import { chromium } from '@playwright/test'

const repoRoot = path.resolve(new URL('../../..', import.meta.url).pathname)
const preferredPort = Number(process.env.WILAYAH_PHASE_7_5_SMOKE_PORT ?? 5185)
const outputDir =
  process.env.WILAYAH_PHASE_7_5_SMOKE_OUTPUT_DIR ??
  path.join('/tmp', 'wilayah-presenter-phase-7-5-follow-rooms')
const stepResults = []
const screenshots = {
  browseLive: path.join(outputDir, 'follow-room-browse-live.png'),
  browseDetached: path.join(outputDir, 'follow-room-browse-detached.png'),
  liveOnlyMobile: path.join(outputDir, 'follow-room-live-only-mobile.png'),
}

let baseUrl = ''
let devServer

async function main() {
  await fsp.rm(outputDir, { force: true, recursive: true })
  await fsp.mkdir(outputDir, { recursive: true })

  await runCommandStep('Follow room domain and cloud contracts pass', 'pnpm', [
    'vitest',
    'run',
    'packages/domain/src/follow-rooms.test.ts',
    'packages/data/src/cloud/follow-room-repositories.test.ts',
    'packages/data/src/cloud/follow-room-qa-clients.test.ts',
  ])

  await runCommandStep(
    'Follow room Supabase adapters and migration guards pass',
    'pnpm',
    [
      'vitest',
      'run',
      'packages/data/src/supabase/follow-room-repository.test.ts',
      'packages/data/src/supabase/follow-room-realtime-repository.test.ts',
      'supabase/follow-room-schema.test.ts',
      'supabase/follow-room-publish-rpc.test.ts',
      'supabase/follow-room-inactivity-timeout.test.ts',
    ],
  )

  await runCommandStep('Follow room presenter services and route render pass', 'pnpm', [
    'vitest',
    'run',
    'apps/web/src/areas/presenter/follow-room-page.test.tsx',
    'apps/web/src/areas/presenter/services/follow-room-presenter-adapter.test.ts',
    'apps/web/src/areas/presenter/services/follow-room-qr-code.test.ts',
    'apps/web/src/areas/presenter/services/supabase-follow-room-services.test.ts',
  ])

  const port = await findFreePort(preferredPort)
  baseUrl = `http://127.0.0.1:${port}`
  devServer = startDevServer(port)
  await waitForHttp(`${baseUrl}/__smoke/follow-room`, 'follow room smoke route')

  const browser = await chromium.launch()

  try {
    await runStep('Browse-allowed follower can detach and return live', async () => {
      const context = await browser.newContext({
        viewport: { width: 1280, height: 900 },
      })
      const page = await context.newPage()

      try {
        await page.goto(`${baseUrl}/__smoke/follow-room`)
        await expectText(page, 'Follow room')
        await expectSelector(page, '[aria-label="Visible room items"]')
        await expectText(page, 'Al-Fatihah 1:2')
        await page.screenshot({ fullPage: true, path: screenshots.browseLive })
        await page.locator('button[title="Al-Fatihah 1:2"]').click()
        await expectText(page, 'Browsing')
        await expectText(page, 'Go live')
        await page.screenshot({ fullPage: true, path: screenshots.browseDetached })
        await page.getByRole('button', { name: /Go live/ }).click()
        await expectText(page, 'Live')
        await expectNoText(page, 'Browsing')
      } finally {
        await context.close()
      }
    })

    await runStep('Live-only follower cannot see or detach to strip items', async () => {
      const context = await browser.newContext({
        isMobile: true,
        viewport: { width: 390, height: 844 },
      })
      const page = await context.newPage()

      try {
        await page.goto(`${baseUrl}/__smoke/follow-room?mode=live-only`)
        await expectText(page, 'Follow room')
        await expectText(page, 'Live-only room')
        await expectNoSelector(page, '[aria-label="Visible room items"]')
        await expectNoText(page, 'Go live')
        await expectNoText(page, 'Al-Fatihah 1:2')
        await page.screenshot({ fullPage: true, path: screenshots.liveOnlyMobile })
      } finally {
        await context.close()
      }
    })
  } finally {
    await browser.close()
    stopDevServer()
  }

  await writeReport()
  console.log(`Phase 7.5 follow-room mock run passed (${stepResults.length} checks).`)
  console.log(`Report: ${path.join(outputDir, 'report.json')}`)
  Object.values(screenshots).forEach((screenshot) =>
    console.log(`Screenshot: ${screenshot}`),
  )
}

async function runCommandStep(name, command, args) {
  await runStep(name, () => runCommand(command, args))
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
    const message = error instanceof Error ? error.message : String(error)
    stepResults.push({
      name,
      status: 'failed',
      durationMs: Date.now() - startedAt,
      error: message,
    })
    await writeReport()
    throw new Error(`Phase 7.5 follow-room mock run failed: ${name}\n${message}`, {
      cause: error,
    })
  }
}

function runCommand(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: repoRoot,
      env: process.env,
      stdio: 'inherit',
    })

    child.on('error', reject)
    child.on('close', (code) => {
      if (code === 0) {
        resolve()
        return
      }

      reject(new Error(`${command} ${args.join(' ')} exited with code ${code}`))
    })
  })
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

async function expectText(page, text) {
  await page.waitForFunction(
    (expected) => document.body.innerText.includes(expected),
    text,
  )
}

async function expectSelector(page, selector) {
  await page.locator(selector).waitFor({ state: 'visible' })
}

async function expectNoText(page, text) {
  const bodyText = await page.locator('body').innerText()

  if (bodyText.includes(text)) {
    throw new Error(`Expected page not to include text: ${text}`)
  }
}

async function expectNoSelector(page, selector) {
  const count = await page.locator(selector).count()

  if (count > 0) {
    throw new Error(`Expected page not to include selector: ${selector}`)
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
      // Ignore transient startup failures and retry with the same bounded cadence
      // used for non-OK responses.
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
  await fsp.writeFile(
    path.join(outputDir, 'report.json'),
    `${JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        baseUrl,
        steps: stepResults,
        screenshots,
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
