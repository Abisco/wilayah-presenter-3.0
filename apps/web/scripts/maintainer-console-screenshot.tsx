import fsp from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { spawn } from 'node:child_process'

import { chromium } from '@playwright/test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import type {
  MaintainerConsoleTabId,
  MaintainerConsoleViewProps,
} from '../src/areas/maintainer/components/maintainer-console-page'
import { createEmptyBackgroundAssetIntakeFormState } from '../src/areas/maintainer/services/background-asset-intake'
import { createEmptyBackgroundAssetRuleFormState } from '../src/areas/maintainer/services/background-asset-rules'

const repoRoot = path.resolve(new URL('../../..', import.meta.url).pathname)
const webRoot = path.join(repoRoot, 'apps/web')
const outputDir = path.join(repoRoot, 'tmp/screenshots/maintainer-console')
;(globalThis as unknown as { React: typeof React }).React = React

async function main() {
  await fsp.rm(outputDir, { force: true, recursive: true })
  await fsp.mkdir(outputDir, { recursive: true })

  if (process.env.WILAYAH_SCREENSHOT_SKIP_BUILD !== '1') {
    await runCommand('pnpm', ['--filter', '@wilayah/web', 'build'])
  }

  const css = await readBuiltCss()
  const { MaintainerConsoleView } =
    await import('../src/areas/maintainer/components/maintainer-console-page')
  const previews: readonly {
    htmlName: string
    tab: MaintainerConsoleTabId
    screenshots: readonly {
      name: string
      viewport: { width: number; height: number }
    }[]
  }[] = [
    {
      htmlName: 'maintainer-console-corpus-preview.html',
      tab: 'corpus',
      screenshots: [
        { name: 'desktop.png', viewport: { width: 1440, height: 1200 } },
        { name: 'mobile.png', viewport: { width: 390, height: 1200 } },
      ],
    },
    {
      htmlName: 'maintainer-console-platform-preview.html',
      tab: 'platform',
      screenshots: [
        { name: 'desktop-platform.png', viewport: { width: 1440, height: 1200 } },
        { name: 'mobile-platform.png', viewport: { width: 390, height: 1200 } },
      ],
    },
    {
      htmlName: 'maintainer-console-intake-preview.html',
      tab: 'intake',
      screenshots: [
        { name: 'desktop-intake.png', viewport: { width: 1440, height: 1200 } },
        { name: 'mobile-intake.png', viewport: { width: 390, height: 1200 } },
      ],
    },
    {
      htmlName: 'maintainer-console-backgrounds-preview.html',
      tab: 'backgrounds',
      screenshots: [
        {
          name: 'desktop-backgrounds.png',
          viewport: { width: 1440, height: 1200 },
        },
        { name: 'mobile-backgrounds.png', viewport: { width: 390, height: 1200 } },
      ],
    },
    {
      htmlName: 'maintainer-console-feedback-preview.html',
      tab: 'feedback',
      screenshots: [
        { name: 'desktop-feedback.png', viewport: { width: 1440, height: 1200 } },
        { name: 'mobile-feedback.png', viewport: { width: 390, height: 1200 } },
      ],
    },
  ]

  const htmlPaths = await Promise.all(
    previews.map(async (preview) => {
      const htmlPath = path.join(outputDir, preview.htmlName)
      const html = createHtmlDocument({
        body: renderToStaticMarkup(
          <MaintainerConsoleView {...createProps(preview.tab)} />,
        ),
        css,
      })

      await fsp.writeFile(htmlPath, html, 'utf8')

      return { ...preview, htmlPath }
    }),
  )

  const browser = await chromium.launch()

  try {
    for (const preview of htmlPaths) {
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

  console.log(`Wrote maintainer console screenshots to ${outputDir}`)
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
    <title>Maintainer Console Screenshot</title>
    <style>${css}</style>
  </head>
  <body>
    <div id="root">${body}</div>
  </body>
</html>`
}

function createProps(initialTab: MaintainerConsoleTabId): MaintainerConsoleViewProps {
  const appContext = {
    schemaVersion: 1,
    appVersion: '0.0.0-test',
    appSurface: 'operator',
    route: '/maintainer',
    path: '/maintainer',
    userAgent: 'playwright',
    language: 'en',
    viewport: {
      width: 1440,
      height: 1200,
    },
    presentationMode: 'source-browse',
    outputLook: 'full',
    createdAtIso: '2026-06-25T21:00:00.000Z',
  } as const

  return {
    initialTab,
    adminState: {
      status: 'ready',
      workspaceRequests: [
        {
          id: 'workspace-request-1',
          requesterUserId: 'auth-user-1',
          requestedWorkspaceName: 'Downtown Center',
          status: 'new',
          contact: 'ops@example.com',
          message: 'Need a shared workspace for Muharram prep and beta testing.',
          createdAt: '2026-06-25T21:00:00.000Z',
          updatedAt: '2026-06-25T21:00:00.000Z',
        },
      ],
      backendFeedbackReports: [
        {
          id: 'feedback-1',
          appContext,
          clientReportId: 'feedback:mobile-arabic-search',
          contact: '',
          createdAt: '2026-06-25T21:03:00.000Z',
          kind: 'bug',
          message: 'Arabic search froze briefly on mobile keyboard input.',
          reproductionSteps: 'Switch to Arabic keyboard, type in Find and present.',
          status: 'new',
          updatedAt: '2026-06-25T21:03:00.000Z',
        },
      ],
      auditEvents: [
        {
          id: 'audit-1',
          actorUserId: 'platform-admin',
          kind: 'workspace_requested',
          target: { type: 'workspace', id: 'downtown-center' },
          reason: 'Access request created from beta console.',
          createdAt: '2026-06-25T21:05:00.000Z',
        },
      ],
    },
    backgroundAssetForm: createEmptyBackgroundAssetIntakeFormState(),
    backgroundAssetRuleForm: {
      ...createEmptyBackgroundAssetRuleFormState(),
      assetId: 'background-asset-ashura-dome',
      priority: '10',
      reason: 'Prefer reviewed Ashura artwork for ziyarat programs.',
      targetType: 'work',
      targetValue: 'ziyarat:ashura',
    },
    backgroundAssetRuleSubmissionState: {
      status: 'idle',
    },
    backgroundAssetReviewNotes: {
      'background-asset-dua-soft-pattern': 'Readable with dark overlay.',
    },
    backgroundAssetReviewSubmissionState: {
      status: 'idle',
    },
    backgroundAssetSubmissionState: {
      status: 'idle',
    },
    backgroundAssetState: {
      status: 'ready',
      assets: [
        {
          id: 'background-asset-ashura-dome',
          title: 'Ashura Dome',
          kind: 'image',
          storage: 'admin-upload',
          src: 'https://assets.example.com/ashura-dome.jpg',
          tags: [
            { id: 'tag-ashura', label: 'Ashura', category: 'occasion' },
            { id: 'tag-karbala', label: 'Karbala', category: 'event' },
          ],
          source: {
            label: 'Local photographer',
            license: 'Used with permission',
            url: 'https://example.com/license',
          },
          recommendedOverlay: 'dark',
          moderationState: 'approved_public',
          allowedOutputLooks: ['full', 'lower-third'],
          createdAt: '2026-06-25T21:00:00.000Z',
          updatedAt: '2026-06-25T21:00:00.000Z',
        },
        {
          id: 'background-asset-dua-soft-pattern',
          title: 'Dua Soft Pattern',
          kind: 'image',
          storage: 'admin-upload',
          src: 'https://assets.example.com/dua-soft-pattern.jpg',
          tags: [
            { id: 'tag-dua', label: 'Dua', category: 'ritual' },
            { id: 'tag-calm', label: 'Calm', category: 'emotion' },
          ],
          source: {
            label: 'Generated design study',
            license: 'Internal beta review',
          },
          recommendedOverlay: 'light',
          moderationState: 'review_pending',
          allowedOutputLooks: ['full'],
          createdAt: '2026-06-25T21:10:00.000Z',
          updatedAt: '2026-06-25T21:10:00.000Z',
        },
      ],
      rules: [
        {
          id: 'background-rule:work:ziyarat-ashura:background-asset-ashura-dome',
          assetId: 'background-asset-ashura-dome',
          target: { type: 'work', workId: 'ziyarat:ashura' },
          priority: 10,
          createdAt: '2026-06-25T21:12:00.000Z',
          updatedAt: '2026-06-25T21:12:00.000Z',
        },
        {
          id: 'background-rule:tag:karbala:background-asset-ashura-dome',
          assetId: 'background-asset-ashura-dome',
          target: { type: 'tag', tagId: 'tag-karbala' },
          priority: 4,
          createdAt: '2026-06-25T21:13:00.000Z',
          updatedAt: '2026-06-25T21:13:00.000Z',
        },
      ],
    },
    contentIntakeState: {
      status: 'ready',
      reviewableKinds: ['dua', 'hadith', 'marshiya', 'noha', 'qasida'],
      requiredMetadata: [
        'source label',
        'source URL, source ID, or provenance note',
        'language codes',
        'translator when applicable',
        'review status',
        'target moderation state',
      ],
      packages: [
        {
          id: 'content-import-package:beta-ashura:v1',
          title: 'Beta Ashura Review Pack',
          sourceKind: 'duas_org',
          sourceName: 'Duas.org',
          sourceUrl: 'https://www.duas.org/ziyarat-imam-hussain-ashura.html',
          importedAt: '2026-06-26T02:00:00.000Z',
          contentKinds: ['ziyarat', 'hadith'],
          reviewStatus: 'ready_for_review',
          targetModerationState: 'review_pending',
          itemCount: 149,
          validationIssueCount: 0,
          publishableItemCount: 0,
          createdAt: '2026-06-26T02:00:00.000Z',
          updatedAt: '2026-06-26T02:05:00.000Z',
        },
      ],
    },
    filters: {
      moderationState: 'approved_public',
      sourceKind: 'all',
      term: 'Ashura',
      workKind: 'all',
    },
    localFeedbackReports: [
      {
        schemaVersion: 1,
        id: 'feedback-local',
        kind: 'bug',
        message: 'Local fallback message waiting to sync.',
        contact: '',
        reproductionSteps: '',
        appContext,
        createdAtIso: '2026-06-25T20:59:00.000Z',
      },
    ],
    onBackgroundAssetFormChange() {},
    onBackgroundAssetRuleFormChange() {},
    onBackgroundAssetRuleSubmit() {},
    onBackgroundAssetReview() {},
    onBackgroundAssetReviewNoteChange() {},
    onBackgroundAssetSubmit() {},
    onFiltersChange() {},
    onRefresh() {},
    onSubmit() {},
    onWorkspaceRequestApprove() {},
    onWorkspaceRequestReject() {},
    onWorkspaceRequestReviewFormChange() {},
    state: {
      status: 'ready',
      overview: {
        totalRows: 6385,
        generatedAtIso: '2026-06-25T21:00:00.000Z',
        moderationStateCounts: [
          { id: 'approved_public', count: 6385 },
          { id: 'review_pending', count: 0 },
        ],
        sourceKindCounts: [
          { id: 'tanzil', count: 6236 },
          { id: 'duas_org', count: 140 },
          { id: 'manual_seed', count: 9 },
        ],
        workKindCounts: [
          { id: 'quran', count: 6236 },
          { id: 'ziyarat', count: 140 },
          { id: 'hadith', count: 9 },
        ],
      },
      items: [
        {
          id: 'ziyarat:ashura:line:133',
          sourceKind: 'duas_org',
          workKind: 'ziyarat',
          workTitle: 'Ziyarat Ashura',
          passageKind: 'ziyarat_line_group',
          referenceLabel: 'Instruction 133',
          sortKey: '133',
          language: 'en',
          moderationState: 'approved_public',
          textPreview: 'You may then prostrate yourself and say what is prescribed.',
          payloadPreview: '{ "work": "Ziyarat Ashura", "line": 133 }',
        },
      ],
    },
    workspaceRequestReviewForms: {
      'workspace-request-1': {
        locationLabel: 'Toronto',
        reviewNote: 'Known beta partner.',
        workspaceSlug: 'downtown-center',
      },
    },
    workspaceRequestReviewSubmissionState: {
      status: 'idle',
    },
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
