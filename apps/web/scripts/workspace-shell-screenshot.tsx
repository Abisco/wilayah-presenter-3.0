import { spawn } from 'node:child_process'
import fsp from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

import { chromium } from '@playwright/test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import type { WorkspaceInvitationAcceptViewProps } from '../src/areas/workspaces/components/workspace-invitation-accept-page'
import type { WorkspaceShellViewProps } from '../src/areas/workspaces/components/workspace-shell-page'

const repoRoot = path.resolve(new URL('../../..', import.meta.url).pathname)
const webRoot = path.join(repoRoot, 'apps/web')
const outputDir = path.join(repoRoot, 'tmp/screenshots/workspace-shell')
;(globalThis as unknown as { React: typeof React }).React = React

async function main() {
  await fsp.rm(outputDir, { force: true, recursive: true })
  await fsp.mkdir(outputDir, { recursive: true })

  if (process.env.WILAYAH_SCREENSHOT_SKIP_BUILD !== '1') {
    await runCommand('pnpm', ['--filter', '@wilayah/web', 'build'])
  }

  const css = await readBuiltCss()
  const { WorkspaceInvitationAcceptView } =
    await import('../src/areas/workspaces/components/workspace-invitation-accept-page')
  const { WorkspaceShellView } =
    await import('../src/areas/workspaces/components/workspace-shell-page')
  const previews = [
    {
      htmlPath: path.join(outputDir, 'workspace-shell-team-preview.html'),
      body: renderToStaticMarkup(<WorkspaceShellView {...createProps()} />),
      screenshots: [
        { name: 'desktop-team.png', viewport: { height: 1200, width: 1440 } },
        { name: 'mobile-team.png', viewport: { height: 1400, width: 390 } },
      ],
    },
    {
      htmlPath: path.join(outputDir, 'workspace-invite-accepted-preview.html'),
      body: renderToStaticMarkup(
        <WorkspaceInvitationAcceptView {...createInviteAcceptProps()} />,
      ),
      screenshots: [
        {
          name: 'desktop-invite-accepted.png',
          viewport: { height: 900, width: 1440 },
        },
        { name: 'mobile-invite-accepted.png', viewport: { height: 900, width: 390 } },
      ],
    },
  ] as const

  await Promise.all(
    previews.map((preview) =>
      fsp.writeFile(
        preview.htmlPath,
        createHtmlDocument({
          body: preview.body,
          css,
        }),
        'utf8',
      ),
    ),
  )

  const browser = await chromium.launch()

  try {
    for (const preview of previews) {
      for (const screenshot of preview.screenshots) {
        await captureScreenshot({
          browser,
          htmlPath: preview.htmlPath,
          name: screenshot.name,
          viewport: screenshot.viewport,
        })
      }
    }
  } finally {
    await browser.close()
  }

  console.log(`Wrote workspace shell screenshots to ${outputDir}`)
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
    <style>${css}</style>
  </head>
  <body>${body}</body>
</html>`
}

function createProps(): WorkspaceShellViewProps {
  return {
    authEmail: 'admin@example.com',
    authStatus: 'signed-in',
    form: {
      contact: '',
      message: '',
      requestedWorkspaceName: '',
    },
    invitationForm: {
      email: 'new.member@example.com',
      role: 'workspace_editor',
    },
    invitationSubmissionState: {
      status: 'success',
      message: 'Invite created and emailed.',
    },
    onFormChange() {},
    onInvitationFormChange() {},
    onInvitationSubmit(event) {
      event.preventDefault()
    },
    onRefresh() {},
    onRequestSubmit(event) {
      event.preventDefault()
    },
    onSelectWorkspace() {},
    selectedWorkspaceId: 'workspace_1',
    state: {
      status: 'ready',
      snapshot: {
        userId: 'user_admin',
        platformAdmin: false,
        memberships: [
          {
            role: 'workspace_admin',
            status: 'active',
            userId: 'user_admin',
            workspaceId: 'workspace_1',
          },
        ],
        workspaces: [
          {
            approvalStatus: 'approved',
            createdAt: '2026-06-24T12:00:00.000Z',
            id: 'workspace_1',
            locationLabel: 'Toronto',
            name: 'Downtown Center',
            slug: 'downtown-center',
            updatedAt: '2026-06-24T12:00:00.000Z',
          },
        ],
      },
    },
    teamState: {
      status: 'ready',
      workspaceId: 'workspace_1',
      memberships: [
        {
          role: 'workspace_admin',
          status: 'active',
          userId: 'user_admin',
          workspaceId: 'workspace_1',
        },
        {
          role: 'workspace_editor',
          status: 'active',
          userId: 'user_editor',
          workspaceId: 'workspace_1',
        },
      ],
      invitations: [
        {
          createdAt: '2026-06-26T12:00:00.000Z',
          email: 'member@example.com',
          expiresAt: '2026-07-10T12:00:00.000Z',
          id: 'invite_1',
          invitedByUserId: 'user_admin',
          role: 'workspace_viewer',
          status: 'pending',
          updatedAt: '2026-06-26T12:00:00.000Z',
          workspaceId: 'workspace_1',
        },
      ],
    },
  }
}

function createInviteAcceptProps(): WorkspaceInvitationAcceptViewProps {
  return {
    authEmail: 'member@example.com',
    authInputEmail: '',
    authStatus: 'signed-in',
    onAuthEmailChange() {},
    onMagicLinkSubmit(event) {
      event.preventDefault()
    },
    state: {
      status: 'success',
      membership: {
        role: 'workspace_editor',
        status: 'active',
        userId: 'user_editor',
        workspaceId: 'workspace_1',
      },
    },
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack : error)
  process.exitCode = 1
})
