import { createWriteStream } from 'node:fs'
import fsp from 'node:fs/promises'
import net from 'node:net'
import path from 'node:path'
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'

const repoRoot = path.resolve(new URL('../../..', import.meta.url).pathname)
const outputDir = path.join(repoRoot, 'tmp/screenshots/background-image-editor-smoke')
const sessionName = `background-image-editor-smoke-${process.pid}`
const preferredPort = Number(process.env.WILAYAH_BACKGROUND_EDITOR_SMOKE_PORT ?? 5173)
const smokeAccessToken =
  process.env.WILAYAH_BACKGROUND_EDITOR_SMOKE_ACCESS_TOKEN?.trim() ?? ''
const smokeMode = smokeAccessToken ? 'r2' : 'export-only'
const smokeUploadTokenStorageKey = 'wilayah-presenter:background-upload-smoke-token'

interface DevServerHandle {
  child: ChildProcessWithoutNullStreams
  kind: 'pages' | 'vite'
  logPath: string
}

async function main() {
  await fsp.rm(outputDir, { force: true, recursive: true })
  await fsp.mkdir(outputDir, { recursive: true })

  const fixturePath = path.join(outputDir, 'source-background.svg')
  await fsp.writeFile(fixturePath, createFixtureSvg(), 'utf8')

  const port = await findFreePort(preferredPort)
  const server =
    smokeMode === 'r2'
      ? await startPagesFunctionsDevServer(port)
      : startViteDevServer(port)
  const smokeUrl = `http://127.0.0.1:${port}/__smoke/background-image-editor`

  try {
    await waitForHttp(smokeUrl, server, 30_000)
    await runBrowser(['set', 'viewport', '1440', '1100'])
    await runBrowser(['open', smokeUrl])

    if (smokeAccessToken) {
      await browserEval(`
        sessionStorage.setItem('${smokeUploadTokenStorageKey}', '${smokeAccessToken}');
        return true;
      `)
      await runBrowser(['reload'])
    }

    await waitForBrowserCondition('smoke page to render', async () => {
      const state = await readBrowserState()

      return Boolean(
        state.hasEditor &&
          state.hasFileInput &&
          state.smokeState?.mode === smokeMode,
      )
    })

    await runBrowser([
      'upload',
      '[data-testid="background-image-editor-file-input"]',
      fixturePath,
    ])
    await waitForBrowserCondition('uploaded image to load', async () => {
      const state = await readBrowserState()

      return state.editorStatus === 'Image ready for editing.'
    })

    const initialPreview = await readPreviewState('desktop')
    await assertCanvasPixels()
    await assertVerseOverlayVisible()
    await dragDesktopPreview()
    await waitForBrowserCondition('desktop focal point to change after drag', async () => {
      const nextPreview = await readPreviewState('desktop')

      return nextPreview.focalY !== initialPreview.focalY
    })

    await setActiveRangeValue('background-image-editor-zoom-input', '1.42')
    await waitForBrowserCondition('desktop zoom to update', async () => {
      const nextPreview = await readPreviewState('desktop')

      return nextPreview.zoom === '1.42'
    })

    await setActiveRangeValue('background-image-editor-blur-input', '6')
    await waitForBrowserCondition('desktop blur to update', async () => {
      const nextPreview = await readPreviewState('desktop')

      return nextPreview.blurRadius === '6'
    })

    await runBrowser(['screenshot', '--full', path.join(outputDir, 'desktop-loaded.png')])
    await runBrowser(['click', '[data-testid="background-image-editor-prepare-button"]'])
    await waitForBrowserCondition('processed variants to finish', async () => {
      const state = await readBrowserState()

      return (
        state.editorStatus === expectedProcessedStatusMessage() &&
        state.smokeState?.form.processedUploadStatus === expectedProcessedUploadStatus()
      )
    })
    await assertProcessedState()

    await runBrowser(['set', 'viewport', '390', '1100'])
    await runBrowser(['screenshot', '--full', path.join(outputDir, 'mobile-exported.png')])

    console.log(
      `Background image editor ${smokeMode} browser smoke passed on ${smokeUrl}`,
    )
    console.log(`Screenshots: ${outputDir}`)
  } finally {
    await runBrowser(['close']).catch(() => {})
    await stopDevServer(server)
  }
}

async function assertCanvasPixels() {
  const pixels = await browserEval<{
    desktop: CanvasPixelProbe
    mobile: CanvasPixelProbe
  }>(`
    function probeCanvas(testId) {
      const canvas = document.querySelector('[data-testid="' + testId + '"]');
      if (!(canvas instanceof HTMLCanvasElement)) {
        return { found: false, height: 0, nonBlankSamples: 0, samples: [], width: 0 };
      }

      const context = canvas.getContext('2d');
      if (!context) {
        return { found: true, height: canvas.height, nonBlankSamples: 0, samples: [], width: canvas.width };
      }

      const points = [
        [0.2, 0.2],
        [0.5, 0.5],
        [0.8, 0.8],
        [0.8, 0.2],
      ];
      const samples = points.map(([x, y]) => {
        const data = context.getImageData(
          Math.max(0, Math.min(canvas.width - 1, Math.floor(canvas.width * x))),
          Math.max(0, Math.min(canvas.height - 1, Math.floor(canvas.height * y))),
          1,
          1,
        ).data;

        return Array.from(data);
      });

      return {
        found: true,
        height: canvas.height,
        nonBlankSamples: samples.filter(([red, green, blue, alpha]) => alpha > 0 && red + green + blue > 50).length,
        samples,
        width: canvas.width,
      };
    }

    return {
      desktop: probeCanvas('background-image-preview-desktop-canvas'),
      mobile: probeCanvas('background-image-preview-mobile-canvas'),
    };
  `)

  assertCanvasProbe('desktop', pixels.desktop)
  assertCanvasProbe('mobile', pixels.mobile)
}

function assertCanvasProbe(name: string, probe: CanvasPixelProbe) {
  if (!probe.found) {
    throw new Error(`${name} canvas was not found.`)
  }

  if (probe.width <= 1 || probe.height <= 1) {
    throw new Error(`${name} canvas has invalid dimensions.`)
  }

  if (probe.nonBlankSamples < 2) {
    throw new Error(`${name} canvas did not render the uploaded image.`)
  }
}

async function assertVerseOverlayVisible() {
  const overlayState = await browserEval<{
    desktop: boolean
    mobile: boolean
    toggleChecked: boolean
  }>(`
    return {
      desktop: Boolean(document.querySelector('[data-testid="background-image-editor-verse-overlay-desktop"]')),
      mobile: Boolean(document.querySelector('[data-testid="background-image-editor-verse-overlay-mobile"]')),
      toggleChecked: document.querySelector('[data-testid="background-image-editor-verse-toggle"]')?.checked === true,
    };
  `)

  if (!overlayState.desktop || !overlayState.mobile || !overlayState.toggleChecked) {
    throw new Error('Verse overlay preview was not visible by default.')
  }
}

async function assertProcessedState() {
  const state = await readBrowserState()
  const form = state.smokeState?.form

  if (!form) {
    throw new Error('Smoke state was not exposed on window.')
  }

  if (form.processedUploadStatus !== expectedProcessedUploadStatus()) {
    throw new Error(
      `Expected ${expectedProcessedUploadStatus()} status, got ${form.processedUploadStatus}.`,
    )
  }

  if (state.smokeState?.isReadyToSave !== (smokeMode === 'r2')) {
    throw new Error(
      smokeMode === 'r2'
        ? 'Uploaded processed assets should be ready to save.'
        : 'Export-only processed assets must not be ready to save.',
    )
  }

  if (form.processedUploadVariants.length !== 2) {
    throw new Error(
      `Expected desktop and mobile variants, got ${form.processedUploadVariants.length}.`,
    )
  }

  if (!form.src.startsWith('/background-assets/')) {
    throw new Error(`Expected same-origin processed asset URL, got ${form.src}.`)
  }

  if (form.src.startsWith('data:') || form.src.startsWith('blob:')) {
    throw new Error('Processed background src must not be a data: or blob: URL.')
  }

  for (const variant of form.processedUploadVariants) {
    if (!variant.objectKey.startsWith('background-assets/')) {
      throw new Error(`Unexpected object key: ${variant.objectKey}.`)
    }

    if (variant.byteSize <= 0) {
      throw new Error(`Variant ${variant.variant} did not produce a blob.`)
    }
  }

  if (smokeMode === 'r2') {
    await assertPublicAssetRoute()
  }
}

async function assertPublicAssetRoute() {
  const result = await browserEval<{
    ok: boolean
    size: number
    status: number
    type: string
  }>(`
    const src = window.__backgroundImageEditorSmokeState?.form.src;
    if (!src) {
      throw new Error('Uploaded background source is missing.');
    }

    const response = await fetch(src);
    const blob = await response.blob();

    return {
      ok: response.ok,
      size: blob.size,
      status: response.status,
      type: response.headers.get('Content-Type') ?? blob.type,
    };
  `)

  if (!result.ok || result.status !== 200) {
    throw new Error(`Uploaded background public route returned ${result.status}.`)
  }

  if (result.size <= 0 || !result.type.startsWith('image/')) {
    throw new Error('Uploaded background public route did not return an image.')
  }
}

function expectedProcessedStatusMessage(): string {
  return smokeMode === 'r2'
    ? 'Processed variants uploaded.'
    : 'Processed variants exported. R2 persistence is pending.'
}

function expectedProcessedUploadStatus(): 'export_only' | 'uploaded' {
  return smokeMode === 'r2' ? 'uploaded' : 'export_only'
}

async function dragDesktopPreview() {
  const box = await browserEval<{ x: number; y: number }>(`
    const element = document.querySelector('[data-testid="background-image-preview-desktop"]');
    if (!element) {
      throw new Error('Desktop preview is missing.');
    }

    const rect = element.getBoundingClientRect();

    return {
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    };
  `)

  await runBrowser(['mouse', 'move', String(box.x), String(box.y)])
  await runBrowser(['mouse', 'down'])
  await runBrowser(['mouse', 'move', String(box.x), String(box.y + 90)])
  await runBrowser(['mouse', 'up'])
}

async function setActiveRangeValue(testId: string, value: string) {
  await browserEval(`
    const input = document.querySelector('[data-testid="${testId}"]');
    if (!(input instanceof HTMLInputElement)) {
      throw new Error('Range input ${testId} is missing.');
    }

    const valueSetter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value',
    )?.set;

    if (!valueSetter) {
      throw new Error('Unable to set range input ${testId}.');
    }

    valueSetter.call(input, '${value}');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));

    return input.value;
  `)
}

async function readPreviewState(variant: 'desktop' | 'mobile') {
  return browserEval<{
    blurRadius: string
    focalX: string
    focalY: string
    zoom: string
  }>(`
    const element = document.querySelector('[data-testid="background-image-preview-${variant}"]');
    if (!(element instanceof HTMLElement)) {
      throw new Error('Preview ${variant} is missing.');
    }

    return {
      blurRadius: element.dataset.blurRadius ?? '',
      focalX: element.dataset.focalX ?? '',
      focalY: element.dataset.focalY ?? '',
      zoom: element.dataset.zoom ?? '',
    };
  `)
}

async function readBrowserState() {
  return browserEval<BrowserSmokeState>(`
    const statusElement = document.querySelector('[data-testid="background-image-editor-status"]');

    return {
      editorStatus: statusElement?.textContent?.trim() ?? '',
      hasEditor: Boolean(document.querySelector('[data-testid="background-image-editor"]')),
      hasFileInput: Boolean(document.querySelector('[data-testid="background-image-editor-file-input"]')),
      smokeState: window.__backgroundImageEditorSmokeState ?? null,
    };
  `)
}

async function waitForBrowserCondition(
  description: string,
  predicate: () => Promise<boolean>,
  timeoutMs = 15_000,
) {
  const startedAt = Date.now()
  let lastError = ''

  while (Date.now() - startedAt < timeoutMs) {
    try {
      if (await predicate()) {
        return
      }
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error)
    }

    await delay(250)
  }

  throw new Error(
    `Timed out waiting for ${description}.${lastError ? ` Last error: ${lastError}` : ''}`,
  )
}

async function browserEval<T>(script: string): Promise<T> {
  const output = await runBrowser(
    ['eval', '--stdin'],
    `;(async () => {
  const value = await (async () => {
${script}
  })();

  return JSON.stringify(value);
})()`,
    { silent: true },
  )
  const raw = output.trim().split('\n').at(-1) ?? ''
  const parsed = JSON.parse(raw) as T | string

  return (typeof parsed === 'string' ? JSON.parse(parsed) : parsed) as T
}

async function startPagesFunctionsDevServer(port: number): Promise<DevServerHandle> {
  const webEnv = await readWebEnvironment()

  if (!webEnv.VITE_SUPABASE_URL || !webEnv.VITE_SUPABASE_PUBLISHABLE_KEY) {
    throw new Error(
      'Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY before running the R2 browser smoke.',
    )
  }

  await runCommand(
    'corepack',
    ['pnpm', '--filter', '@wilayah/web', 'build'],
    {
      cwd: repoRoot,
      env: {
        ...process.env,
        VITE_ENABLE_SMOKE_ROUTES: '1',
        VITE_SUPABASE_PUBLISHABLE_KEY: webEnv.VITE_SUPABASE_PUBLISHABLE_KEY,
        VITE_SUPABASE_URL: webEnv.VITE_SUPABASE_URL,
      },
    },
  )

  const logPath = path.join(outputDir, `wrangler-pages-${port}.log`)
  const logStream = createWriteStream(logPath, { flags: 'a' })
  const child = spawn(
    'corepack',
    [
      'pnpm',
      'dlx',
      'wrangler',
      'pages',
      'dev',
      'apps/web/dist',
      '--ip',
      '127.0.0.1',
      '--port',
      String(port),
      '--compatibility-date',
      '2026-06-20',
      '--r2',
      'BACKGROUND_ASSETS',
      '--binding',
      `VITE_SUPABASE_URL=${webEnv.VITE_SUPABASE_URL}`,
      '--binding',
      `VITE_SUPABASE_PUBLISHABLE_KEY=${webEnv.VITE_SUPABASE_PUBLISHABLE_KEY}`,
      '--show-interactive-dev-session=false',
    ],
    {
      cwd: repoRoot,
      env: {
        ...process.env,
        BROWSER: 'none',
      },
    },
  )

  child.stdout.pipe(logStream)
  child.stderr.pipe(logStream)

  child.on('exit', () => {
    logStream.end()
  })

  return {
    child,
    kind: 'pages',
    logPath,
  }
}

function startViteDevServer(port: number): DevServerHandle {
  const logPath = path.join(outputDir, `vite-${port}.log`)
  const logStream = createWriteStream(logPath, { flags: 'a' })
  const child = spawn(
    'corepack',
    ['pnpm', '--filter', '@wilayah/web', 'dev', '--', '--port', String(port)],
    {
      cwd: repoRoot,
      env: {
        ...process.env,
        BROWSER: 'none',
      },
    },
  )

  child.stdout.pipe(logStream)
  child.stderr.pipe(logStream)

  child.on('exit', () => {
    logStream.end()
  })

  return {
    child,
    kind: 'vite',
    logPath,
  }
}

async function stopDevServer(server: DevServerHandle) {
  if (server.child.exitCode !== null) {
    return
  }

  server.child.kill('SIGTERM')
  await waitForExit(server.child, 5_000).catch(() => {
    server.child.kill('SIGKILL')
  })
}

async function waitForHttp(
  url: string,
  server: DevServerHandle,
  timeoutMs: number,
) {
  const startedAt = Date.now()

  while (Date.now() - startedAt < timeoutMs) {
    if (server.child.exitCode !== null) {
      throw new Error(
        `${server.kind} dev server exited early. Log:\n${await readFileIfExists(server.logPath)}`,
      )
    }

    try {
      const response = await fetch(url)

      if (response.ok) {
        return
      }
    } catch {
      // Server is still starting.
    }

    await delay(500)
  }

  throw new Error(
    `${server.kind} dev server did not start. Log:\n${await readFileIfExists(server.logPath)}`,
  )
}

async function runBrowser(
  args: readonly string[],
  input?: string,
  options: { silent?: boolean } = {},
): Promise<string> {
  return runCommand('agent-browser', ['--session', sessionName, ...args], {
    cwd: repoRoot,
    input,
    silent: options.silent,
  })
}

async function runCommand(
  command: string,
  args: readonly string[],
  options: {
    cwd: string
    env?: NodeJS.ProcessEnv
    input?: string
    silent?: boolean
  },
): Promise<string> {
  const printableCommand = `${command} ${args.join(' ')}`

  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd,
      env: options.env,
      stdio: ['pipe', 'pipe', 'pipe'],
    })
    let stdout = ''
    let stderr = ''

    child.stdout.on('data', (chunk) => {
      stdout += String(chunk)
    })
    child.stderr.on('data', (chunk) => {
      stderr += String(chunk)
    })
    child.on('error', reject)
    child.on('exit', (code) => {
      if (code === 0) {
        if (!options.silent && stdout.trim()) {
          console.log(stdout.trim())
        }

        resolve(stdout)
        return
      }

      reject(
        new Error(
          `${printableCommand} exited with code ${code ?? 1}\n${stdout}${stderr}`,
        ),
      )
    })

    child.stdin.end(options.input ?? '')
  })
}

async function readWebEnvironment(): Promise<{
  VITE_SUPABASE_PUBLISHABLE_KEY?: string
  VITE_SUPABASE_URL?: string
}> {
  const env = {
    VITE_SUPABASE_PUBLISHABLE_KEY:
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim(),
    VITE_SUPABASE_URL: process.env.VITE_SUPABASE_URL?.trim(),
  }
  const envPaths = [
    path.join(repoRoot, 'apps/web/.env'),
    path.join(repoRoot, 'apps/web/.env.local'),
    path.join(repoRoot, '.env'),
    path.join(repoRoot, '.env.local'),
  ]

  for (const envPath of envPaths) {
    const parsed = parseEnvFile(await readFileIfExists(envPath))

    env.VITE_SUPABASE_URL ||= parsed.VITE_SUPABASE_URL
    env.VITE_SUPABASE_PUBLISHABLE_KEY ||=
      parsed.VITE_SUPABASE_PUBLISHABLE_KEY
  }

  return env
}

function parseEnvFile(contents: string): Record<string, string> {
  const values: Record<string, string> = {}

  for (const line of contents.split('\n')) {
    const trimmedLine = line.trim()

    if (!trimmedLine || trimmedLine.startsWith('#')) {
      continue
    }

    const separatorIndex = trimmedLine.indexOf('=')

    if (separatorIndex <= 0) {
      continue
    }

    const key = trimmedLine.slice(0, separatorIndex).trim()
    const rawValue = trimmedLine.slice(separatorIndex + 1).trim()

    values[key] = rawValue.replace(/^['"]|['"]$/g, '')
  }

  return values
}

async function findFreePort(startPort: number): Promise<number> {
  for (let port = startPort; port < startPort + 100; port += 1) {
    if (await canListen(port)) {
      return port
    }
  }

  throw new Error(`Unable to find a free port starting at ${startPort}.`)
}

function canListen(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = net.createServer()

    server.once('error', () => {
      resolve(false)
    })
    server.once('listening', () => {
      server.close(() => resolve(true))
    })
    server.listen(port, '127.0.0.1')
  })
}

function waitForExit(child: ChildProcessWithoutNullStreams, timeoutMs: number) {
  return new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Process did not exit before timeout.'))
    }, timeoutMs)

    child.once('exit', () => {
      clearTimeout(timeout)
      resolve()
    })
  })
}

async function readFileIfExists(filePath: string): Promise<string> {
  try {
    return await fsp.readFile(filePath, 'utf8')
  } catch {
    return ''
  }
}

function createFixtureSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000">
  <defs>
    <linearGradient id="sky" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0" stop-color="#143b5d" />
      <stop offset="0.48" stop-color="#287071" />
      <stop offset="1" stop-color="#d9a441" />
    </linearGradient>
  </defs>
  <rect width="1600" height="1000" fill="url(#sky)" />
  <rect x="0" y="0" width="420" height="1000" fill="#781f32" opacity="0.78" />
  <rect x="1180" y="0" width="420" height="1000" fill="#f2cf6f" opacity="0.82" />
  <circle cx="800" cy="500" r="250" fill="#f7f3df" opacity="0.5" />
  <circle cx="800" cy="500" r="125" fill="#17202d" opacity="0.65" />
  <text x="800" y="515" text-anchor="middle" font-family="Arial, sans-serif" font-size="64" font-weight="700" fill="#ffffff">WP</text>
</svg>`
}

interface CanvasPixelProbe {
  found: boolean
  height: number
  nonBlankSamples: number
  samples: readonly (readonly number[])[]
  width: number
}

interface BrowserSmokeState {
  editorStatus: string
  hasEditor: boolean
  hasFileInput: boolean
  smokeState: {
    form: {
      processedUploadStatus: string
      processedUploadVariants: readonly {
        byteSize: number
        objectKey: string
        publicUrl: string
        variant: string
      }[]
      src: string
    }
    isReadyToSave: boolean
    mode: 'export-only' | 'r2'
  } | null
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
