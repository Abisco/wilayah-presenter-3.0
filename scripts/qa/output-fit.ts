import { readFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

import { type Browser, createBrowser } from './agent-browser'

type Box = { left: number; top: number; right: number; bottom: number }

export type OutputMeasurement = {
  viewport: { width: number; height: number }
  page: { scrollWidth: number; scrollHeight: number }
  stage: Box | null
  layout: string | null
  title: string | null
  blocks: { kind: string; text: string; fontPx: number; box: Box; visibleBox: Box }[]
}

export type FitProblem =
  | { kind: 'no_live_output' }
  | { kind: 'no_text' }
  | { kind: 'page_scroll'; axis: 'x' | 'y'; overflowPx: number }
  | { kind: 'clipped'; block: string; side: keyof Box; overflowPx: number; text: string }
  | { kind: 'overlap'; blocks: [string, string]; overlapPx: number }
  | { kind: 'below_min_font'; block: string; fontPx: number; minFontPx: number }

export const defaultMinFontPx = 12
const tolerancePx = 1
const measureScript = readFileSync(
  new URL('./measure-output-fit.js', import.meta.url),
  'utf8',
)

export function findFitProblems(
  measurement: OutputMeasurement,
  minFontPx = defaultMinFontPx,
): FitProblem[] {
  if (!measurement.stage) return [{ kind: 'no_live_output' }]

  const problems: FitProblem[] = []
  const { viewport, page, blocks } = measurement
  if (page.scrollWidth - viewport.width > tolerancePx) {
    problems.push({
      kind: 'page_scroll',
      axis: 'x',
      overflowPx: page.scrollWidth - viewport.width,
    })
  }
  if (page.scrollHeight - viewport.height > tolerancePx) {
    problems.push({
      kind: 'page_scroll',
      axis: 'y',
      overflowPx: page.scrollHeight - viewport.height,
    })
  }
  if (blocks.length === 0) problems.push({ kind: 'no_text' })

  for (const block of blocks) {
    const overflowBySide = {
      left: block.visibleBox.left - block.box.left,
      top: block.visibleBox.top - block.box.top,
      right: block.box.right - block.visibleBox.right,
      bottom: block.box.bottom - block.visibleBox.bottom,
    }
    for (const [side, overflowPx] of Object.entries(overflowBySide) as [
      keyof Box,
      number,
    ][]) {
      if (overflowPx > tolerancePx) {
        problems.push({
          kind: 'clipped',
          block: block.kind,
          side,
          overflowPx,
          text: block.text,
        })
      }
    }
    if (block.kind !== 'footer' && block.fontPx < minFontPx) {
      problems.push({
        kind: 'below_min_font',
        block: block.kind,
        fontPx: block.fontPx,
        minFontPx,
      })
    }
  }

  blocks.forEach((first, index) => {
    for (const second of blocks.slice(index + 1)) {
      const overlapPx = Math.min(
        Math.min(first.box.right, second.box.right) -
          Math.max(first.box.left, second.box.left),
        Math.min(first.box.bottom, second.box.bottom) -
          Math.max(first.box.top, second.box.top),
      )
      if (overlapPx > tolerancePx) {
        problems.push({ kind: 'overlap', blocks: [first.kind, second.kind], overlapPx })
      }
    }
  })

  return problems
}

function measureOutput(browser: Browser) {
  return JSON.parse(String(browser.evaluate(measureScript))) as OutputMeasurement
}

export async function checkOutputFit(browser: Browser, minFontPx = defaultMinFontPx) {
  let measurement = measureOutput(browser)
  // Auto-fit re-measures after a resize, so wait for two identical readings.
  for (let attempt = 0; attempt < 10; attempt += 1) {
    await delay(200)
    const next = measureOutput(browser)
    if (JSON.stringify(next) === JSON.stringify(measurement)) break
    measurement = next
  }
  const problems = findFitProblems(measurement, minFontPx)
  return {
    pass: problems.length === 0,
    title: measurement.title,
    layout: measurement.layout,
    viewport: measurement.viewport,
    fontPx: Object.fromEntries(
      measurement.blocks.map((block) => [block.kind, block.fontPx]),
    ),
    problems,
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values } = parseArgs({
    options: { session: { type: 'string' }, 'min-font': { type: 'string' } },
  })
  if (!values.session) {
    console.error('Usage: pnpm qa:fit --session <name> [--min-font 12]')
    process.exit(2)
  }
  const minFontPx = Number(values['min-font'] ?? defaultMinFontPx)
  const result = await checkOutputFit(createBrowser(values.session), minFontPx)
  console.log(JSON.stringify(result, null, 2))
  process.exitCode = result.pass ? 0 : 1
}
