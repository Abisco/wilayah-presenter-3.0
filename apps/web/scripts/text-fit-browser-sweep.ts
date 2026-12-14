import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

import { chromium, type Browser, type Page } from '@playwright/test'
import {
  createDuaKumaylFixtures,
  createQuranFullDataSet,
  quranVerseToContentItem,
} from '@wilayah/data'
import { createTextSegment, type ContentItem } from '@wilayah/domain'

export interface OutputSize {
  width: number
  height: number
}

export interface OutputMeasurement {
  arabicPx: number | null
  englishPx: number | null
  arabicMaxPx: number | null
  englishMaxPx: number | null
  clipped: boolean
  status: string | null
}

type DisplayPatch = Record<string, unknown>

const repoRoot = path.resolve(new URL('../../..', import.meta.url).pathname)
const baseUrl = process.env.WILAYAH_TEXT_FIT_URL ?? 'http://127.0.0.1:5202'
const reportDir = path.join(repoRoot, 'tmp/text-fit-sweep')
const sessionKey = 'wilayah-presenter:v3:presenter-session'

export const fittedOutputSizes: readonly OutputSize[] = [
  { width: 1024, height: 576 },
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
  { width: 3840, height: 2160 },
]

const quran = createQuranFullDataSet(
  JSON.parse(
    readFileSync(
      path.join(repoRoot, 'apps/web/public/data/quran-full-data.json'),
      'utf8',
    ),
  ),
)

// A string, because tsx renames inner functions with a helper the page does not have.
const measureScript = `(() => {
  const frame = document.querySelector('section[aria-label^="Live output"]')
  const panel = frame?.querySelector(':scope > div.z-10')
  if (!frame || !panel) throw new Error('Live output frame not rendered')
  const frameBox = frame.getBoundingClientRect()
  const panelBox = panel.getBoundingClientRect()
  const clipBox = getComputedStyle(panel).overflow === 'hidden' ? panelBox : frameBox
  const visible = {
    top: Math.max(frameBox.top, clipBox.top),
    bottom: Math.min(frameBox.bottom, clipBox.bottom),
    left: Math.max(frameBox.left, clipBox.left),
    right: Math.min(frameBox.right, clipBox.right),
  }
  const lines = [...frame.querySelectorAll('p[lang]')]
  const clipped = lines.some((line) => {
    const box = line.getBoundingClientRect()
    return box.top < visible.top - 1 || box.bottom > visible.bottom + 1 ||
      box.left < visible.left - 1 || box.right > visible.right + 1 ||
      line.scrollWidth > line.clientWidth + 1
  })
  const lineOf = (language) => lines.find((candidate) => candidate.lang === language)
  const fontPx = (language) => {
    const line = lineOf(language)
    return line ? Number.parseFloat(getComputedStyle(line).fontSize) : null
  }
  const maxPx = (language) => {
    const value = lineOf(language)?.getAttribute('data-text-fit-max-px')
    return value ? Number(value) : null
  }
  return {
    arabicPx: fontPx('ar'),
    englishPx: fontPx('en'),
    arabicMaxPx: maxPx('ar'),
    englishMaxPx: maxPx('en'),
    clipped,
    status: frame.dataset.textFitStatus ?? null,
  }
})()`

export const passages = {
  longVerse: readVerse('2:282'),
  shortVerse: readVerse('1:1'),
  denseVerse: readVerse('33:33'),
  longDuaLine: readLongestDuaKumaylLine(),
}

export async function launchSweepBrowser(): Promise<Browser> {
  return chromium.launch(
    process.env.WILAYAH_CHROME_PATH
      ? { executablePath: process.env.WILAYAH_CHROME_PATH }
      : {},
  )
}

export async function openOutput(browser: Browser, size: OutputSize): Promise<Page> {
  const page = await browser.newPage({ viewport: size })

  await page.goto(`${baseUrl}/output`)
  return page
}

export async function measureOutput(
  page: Page,
  content: ContentItem,
  display: DisplayPatch,
): Promise<OutputMeasurement> {
  await page.evaluate(
    ({ key, value }) => {
      window.localStorage.setItem(key, value)
      window.dispatchEvent(new StorageEvent('storage', { key }))
    },
    { key: sessionKey, value: JSON.stringify(createSession(content, display)) },
  )
  await page.waitForFunction(
    (id) =>
      document
        .querySelector('section[aria-label^="Live output"]')
        ?.getAttribute('aria-label')
        ?.includes(id),
    content.title,
  )
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  )

  return page.evaluate<OutputMeasurement>(measureScript)
}

export function writeSweepReport(name: string, report: unknown): string {
  mkdirSync(reportDir, { recursive: true })
  const file = path.join(reportDir, `${name}.json`)

  writeFileSync(file, `${JSON.stringify(report, null, 2)}\n`)
  return file
}

function createSession(content: ContentItem, display: DisplayPatch) {
  return {
    version: 4,
    state: {
      mode: 'source-browse',
      queue: [],
      activeIndex: -1,
      display,
      followRoomInvite: null,
      selectedContentId: content.id,
      browseContentId: content.id,
      activeContentSnapshot: content,
    },
  }
}

function readVerse(verseKey: string): ContentItem {
  const verse = quran.verses.find(
    (candidate) => candidate.reference.verseKey === verseKey,
  )

  if (!verse) {
    throw new Error(`Missing verse ${verseKey}`)
  }

  return quranVerseToContentItem(verse)
}

function readLongestDuaKumaylLine(): ContentItem {
  const line = createDuaKumaylFixtures()
    .map((item) => ({
      id: item.id,
      arabic: item.passage.lines.map((sourceLine) => sourceLine.text).join(' '),
      english: item.passage.translations
        .flatMap((translation) => translation.lines)
        .map((translationLine) => translationLine.text)
        .join(' '),
    }))
    .reduce((longest, candidate) =>
      candidate.arabic.length + candidate.english.length >
      longest.arabic.length + longest.english.length
        ? candidate
        : longest,
    )
  const now = '2026-12-14T00:00:00.000Z'

  return {
    id: line.id,
    kind: 'dua',
    title: `Dua Kumayl ${line.id}`,
    segments: [
      createTextSegment({
        id: `${line.id}:ar`,
        role: 'primary',
        text: line.arabic,
        language: 'ar',
      }),
      createTextSegment({
        id: `${line.id}:en`,
        role: 'translation',
        text: line.english,
        language: 'en',
      }),
    ],
    source: { sourceKind: 'manual', label: 'Duas.org' },
    tags: [],
    moderationState: 'private',
    createdAt: now,
    updatedAt: now,
  }
}

const looks = ['lower-third', 'full'] as const
const languageModes = {
  both: { showArabic: true, showTranslation: true },
  arabic_only: { showArabic: true, showTranslation: false },
  english_only: { showArabic: false, showTranslation: true },
} as const
const maximaSweep = Array.from({ length: 54 }, (_, index) => 14 + index * 2)

async function main() {
  const browser = await launchSweepBrowser()
  const failures: string[] = []
  const rows: Record<string, unknown>[] = []

  try {
    for (const size of fittedOutputSizes) {
      const page = await openOutput(browser, size)

      for (const [passage, content] of Object.entries(passages)) {
        for (const outputLook of looks) {
          for (const [mode, visibility] of Object.entries(languageModes)) {
            for (const maxima of [
              { arabicMaxFontSize: 46, translationMaxFontSize: 30 },
              { arabicMaxFontSize: 120, translationMaxFontSize: 96 },
            ]) {
              const label = `${size.width}x${size.height} ${passage} ${outputLook} ${mode} ${maxima.arabicMaxFontSize}/${maxima.translationMaxFontSize}`
              const result = await measureOutput(page, content, {
                outputLook,
                ...visibility,
                ...maxima,
              })

              rows.push({ label, ...result })
              failures.push(...checkInvariants(label, result))
            }
          }
        }
      }

      await page.close()
    }

    const page = await openOutput(browser, { width: 1920, height: 1080 })

    for (const [passage, content] of Object.entries(passages)) {
      const sweep = []

      for (const arabicMaxFontSize of maximaSweep) {
        sweep.push(
          await measureOutput(page, content, {
            outputLook: 'lower-third',
            arabicMaxFontSize,
            translationMaxFontSize: 30,
          }),
        )
      }

      rows.push({ label: `arabic max sweep ${passage}`, sweep })
      failures.push(...checkMonotonic(`arabic max sweep ${passage}`, sweep))

      const englishOnly = []

      for (const arabicMaxFontSize of [14, 120]) {
        englishOnly.push(
          await measureOutput(page, content, {
            outputLook: 'lower-third',
            showArabic: false,
            arabicMaxFontSize,
          }),
        )
      }

      if (englishOnly[0]?.englishPx !== englishOnly[1]?.englishPx) {
        failures.push(`${passage}: hidden Arabic maximum changed English-only text`)
      }
    }
  } finally {
    await browser.close()
  }

  console.log(`Report: ${writeSweepReport('after', { failures, rows })}`)
  console.log(`${rows.length} scenarios, ${failures.length} invariant failures`)
  failures.forEach((failure) => console.error(failure))
  process.exitCode = failures.length > 0 ? 1 : 0
}

function checkInvariants(label: string, result: OutputMeasurement): string[] {
  const failures: string[] = []
  const lines = [
    { px: result.arabicPx, maxPx: result.arabicMaxPx },
    { px: result.englishPx, maxPx: result.englishMaxPx },
  ].filter((line): line is { px: number; maxPx: number } => line.px !== null)

  if (result.clipped && result.status !== 'overflow') {
    failures.push(`${label}: text clipped without an overflow status`)
  }

  for (const { px, maxPx } of lines) {
    if (px > maxPx) {
      failures.push(`${label}: ${px}px is above the ${maxPx}px maximum`)
    }

    if (result.status === 'scaled' && px < Math.min(12, maxPx)) {
      failures.push(`${label}: ${px}px is under the floor without a status`)
    }
  }

  return failures
}

function checkMonotonic(label: string, sweep: readonly OutputMeasurement[]): string[] {
  const failures: string[] = []

  sweep.forEach((result, index) => {
    const previous = sweep[index - 1]

    if (!previous) {
      return
    }

    if ((result.arabicPx ?? 0) < (previous.arabicPx ?? 0)) {
      failures.push(`${label}: Arabic shrank when its maximum grew (step ${index})`)
    }

    if ((result.englishPx ?? 0) > (previous.englishPx ?? 0)) {
      failures.push(`${label}: English grew when the Arabic maximum grew (step ${index})`)
    }
  })

  return failures
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main()
}
