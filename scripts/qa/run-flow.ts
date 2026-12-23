import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

import { type Browser, createBrowser } from './agent-browser'
import { createAnnouncementsFlow } from './flows/announcements'
import { createBlankAndPresentFlow } from './flows/blank-and-present'
import { createDualMonitorFlow } from './flows/dual-monitor'
import { createLongTextFitFlow } from './flows/long-text-fit'
import { createQuickPresentFlow } from './flows/quick-present'

export type StepContext = {
  browser: Browser
  baseUrl: string
  screenshot: (name: string) => void
}

export type FlowStep = {
  name: string
  isIndependentCheck?: boolean
  run: (context: StepContext) => void | Promise<void>
}

export type Flow = { title: string; steps: FlowStep[] }

export type StepResult = {
  number: number
  name: string
  status: 'pass' | 'fail' | 'skip'
  error?: string
  screenshots: string[]
}

export const flows: Record<string, () => Flow> = {
  announcements: createAnnouncementsFlow,
  'blank-and-present': createBlankAndPresentFlow,
  'dual-monitor': createDualMonitorFlow,
  'long-text-fit': createLongTextFitFlow,
  'quick-present': createQuickPresentFlow,
}

export async function runSteps(
  steps: FlowStep[],
  context: Omit<StepContext, 'screenshot'>,
  capture: (fileName: string) => string,
  log: (line: string) => void,
) {
  const results: StepResult[] = []
  let hasBlockingFailure = false
  for (const [index, step] of steps.entries()) {
    const number = index + 1
    const prefix = String(number).padStart(2, '0')
    const screenshots: string[] = []
    const screenshot = (name: string) => {
      screenshots.push(capture(`${prefix}-${name}.png`))
    }
    let result: StepResult
    if (hasBlockingFailure) {
      result = { number, name: step.name, status: 'skip', screenshots }
    } else {
      try {
        await step.run({ ...context, screenshot })
        result = { number, name: step.name, status: 'pass', screenshots }
      } catch (error) {
        let message = error instanceof Error ? error.message : String(error)
        try {
          screenshot('failed')
        } catch (captureError) {
          message += ` (no failure screenshot: ${String(captureError)})`
        }
        hasBlockingFailure = !step.isIndependentCheck
        result = { number, name: step.name, status: 'fail', error: message, screenshots }
      }
    }
    results.push(result)
    log(`${result.status.toUpperCase()} ${number}. ${step.name}`)
    if (result.error) log(`     ${result.error}`)
    for (const file of screenshots) log(`     screenshot ${file}`)
  }
  return results
}

export function summarize(flowId: string, results: StepResult[]) {
  const count = (status: StepResult['status']) =>
    results.filter((result) => result.status === status).length
  return `${flowId}: ${count('pass')} passed, ${count('fail')} failed, ${count('skip')} skipped`
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      port: { type: 'string', default: '5173' },
      session: { type: 'string' },
      out: { type: 'string' },
    },
  })
  const [flowId] = positionals
  const createFlow = flowId ? flows[flowId] : undefined
  if (!flowId || !createFlow) {
    console.error('Usage: pnpm qa:flow <flow> [--port 5173] [--session name] [--out dir]')
    console.error(`Flows: ${Object.keys(flows).join(', ')}`)
    process.exit(2)
  }

  const repoRoot = fileURLToPath(new URL('../..', import.meta.url))
  const outDir = path.resolve(values.out ?? path.join(repoRoot, 'tmp', 'qa', flowId))
  rmSync(outDir, { force: true, recursive: true })
  mkdirSync(outDir, { recursive: true })

  const browser = createBrowser(values.session ?? `qa-${flowId}`)
  const baseUrl = `http://127.0.0.1:${values.port}`
  const capture = (fileName: string) => {
    const file = path.join(outDir, fileName)
    browser.run(['screenshot', file])
    return path.relative(process.cwd(), file)
  }

  const flow = createFlow()
  console.log(`${flow.title}\n${baseUrl}`)
  browser.close()
  const results = await runSteps(flow.steps, { browser, baseUrl }, capture, console.log)
  browser.close()

  const report = path.join(outDir, 'report.json')
  writeFileSync(
    report,
    `${JSON.stringify({ flow: flowId, baseUrl, results }, null, 2)}\n`,
  )
  console.log(
    `${summarize(flowId, results)}\nreport ${path.relative(process.cwd(), report)}`,
  )
  process.exitCode = results.every((result) => result.status === 'pass') ? 0 : 1
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main()
}
