import { spawn } from 'node:child_process'
import fsp from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import type { FormEvent } from 'react'

import { chromium } from '@playwright/test'
import type {
  CloudAuthRepository,
  CloudWorkspaceAccessSnapshot,
} from '@wilayah/data/browser'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import type { UseCloudAuthResult } from '../src/areas/auth'

const repoRoot = path.resolve(new URL('../../..', import.meta.url).pathname)
const webRoot = path.join(repoRoot, 'apps/web')
const outputDir = path.join(repoRoot, 'tmp/screenshots/account-popover')
;(globalThis as unknown as { React: typeof React }).React = React

async function main() {
  await fsp.rm(outputDir, { force: true, recursive: true })
  await fsp.mkdir(outputDir, { recursive: true })

  if (process.env.WILAYAH_SCREENSHOT_SKIP_BUILD !== '1') {
    await runCommand('pnpm', ['--filter', '@wilayah/web', 'build'])
  }

  const css = await readBuiltCss()
  const { AccountPopover } = await import('../src/areas/auth')
  const htmlPath = path.join(outputDir, 'account-popover-preview.html')

  await fsp.writeFile(
    htmlPath,
    createHtmlDocument({
      body: renderToStaticMarkup(
        <AccountPopover
          auth={createSignedInAuth()}
          onClose={() => {}}
          workspaceAccessSnapshot={createWorkspaceAccessSnapshot()}
        />,
      ),
      css,
    }),
    'utf8',
  )

  const browser = await chromium.launch()

  try {
    await captureScreenshot({
      browser,
      htmlPath,
      name: 'desktop.png',
      viewport: { height: 900, width: 900 },
    })
    await captureScreenshot({
      browser,
      htmlPath,
      name: 'mobile.png',
      viewport: { height: 900, width: 390 },
    })
  } finally {
    await browser.close()
  }

  console.log(`Wrote account popover screenshots to ${outputDir}`)
}

async function captureScreenshot({
  browser,
  htmlPath,
  name,
  viewport,
}: {
  browser: Awaited<ReturnType<typeof chromium.launch>>
  htmlPath: string
  name: string
  viewport: { width: number; height: number }
}) {
  const page = await browser.newPage({ viewport })

  try {
    await page.goto(pathToFileURL(htmlPath).href)
    await page.screenshot({
      fullPage: true,
      path: path.join(outputDir, name),
    })
  } finally {
    await page.close()
  }
}

async function readBuiltCss(): Promise<string> {
  const assetsDir = path.join(webRoot, 'dist/assets')
  const files = await fsp.readdir(assetsDir)
  const cssFile = files.find((file) => file.endsWith('.css'))

  if (!cssFile) {
    throw new Error('No built CSS file found. Run pnpm --filter @wilayah/web build.')
  }

  return fsp.readFile(path.join(assetsDir, cssFile), 'utf8')
}

async function runCommand(command: string, args: readonly string[]) {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: repoRoot,
      stdio: 'inherit',
    })

    child.on('error', reject)
    child.on('exit', (code) => {
      if (code === 0) {
        resolve()
        return
      }

      reject(new Error(`${command} ${args.join(' ')} exited with code ${code ?? 1}`))
    })
  })
}

function createHtmlDocument({ body, css }: { body: string; css: string }): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Account Popover Screenshot</title>
    <style>${css}</style>
  </head>
  <body class="min-h-screen bg-soft">
    <div class="relative ml-4 mt-4 h-4 w-[360px]">
      ${body}
    </div>
  </body>
</html>`
}

function createSignedInAuth(): UseCloudAuthResult {
  return {
    email: '',
    sendMagicLink(event: FormEvent<HTMLFormElement>) {
      event.preventDefault()
    },
    setEmail() {},
    signOut() {},
    state: {
      status: 'signed-in',
      repository: createRepository(),
      session: {
        accessToken: 'token',
        user: { id: 'user_1', email: 'admin@example.com' },
      },
      message: '',
    },
  }
}

function createRepository(): CloudAuthRepository {
  return {
    getSession: () => Promise.resolve(null),
    onSessionChange: () => ({ unsubscribe() {} }),
    sendMagicLink: async () => {},
    signOut: async () => {},
  }
}

function createWorkspaceAccessSnapshot(): CloudWorkspaceAccessSnapshot {
  return {
    userId: 'user_1',
    platformAdmin: true,
    memberships: [
      {
        workspaceId: 'workspace_1',
        userId: 'user_1',
        role: 'workspace_admin',
        status: 'active',
      },
      {
        workspaceId: 'workspace_2',
        userId: 'user_1',
        role: 'workspace_viewer',
        status: 'active',
      },
      {
        workspaceId: 'workspace_3',
        userId: 'user_1',
        role: 'workspace_editor',
        status: 'active',
      },
    ],
    workspaces: [
      {
        approvalStatus: 'approved',
        createdAt: '2026-06-26T12:00:00.000Z',
        id: 'workspace_1',
        name: 'Downtown Center',
        slug: 'downtown-center',
        updatedAt: '2026-06-26T12:00:00.000Z',
      },
      {
        approvalStatus: 'approved',
        createdAt: '2026-06-26T12:00:00.000Z',
        id: 'workspace_2',
        name: 'Northside Group',
        slug: 'northside-group',
        updatedAt: '2026-06-26T12:00:00.000Z',
      },
      {
        approvalStatus: 'approved',
        createdAt: '2026-06-26T12:00:00.000Z',
        id: 'workspace_3',
        name: 'Friday Program Team',
        slug: 'friday-program-team',
        updatedAt: '2026-06-26T12:00:00.000Z',
      },
    ],
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack : error)
  process.exitCode = 1
})
