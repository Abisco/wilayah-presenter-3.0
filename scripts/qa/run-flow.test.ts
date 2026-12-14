import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import type { Browser } from './agent-browser'
import { type FlowStep, flows, runSteps, summarize } from './run-flow'

const context = { browser: {} as Browser, baseUrl: 'http://127.0.0.1:5197' }

function run(steps: FlowStep[]) {
  const lines: string[] = []
  return runSteps(
    steps,
    context,
    (fileName) => `tmp/qa/test/${fileName}`,
    (line) => lines.push(line),
  ).then((results) => ({ results, lines }))
}

const failing = (message: string) => () => {
  throw new Error(message)
}

describe('runSteps', () => {
  it('names screenshots after their step number', async () => {
    const { results } = await run([
      { name: 'open', run: () => {} },
      { name: 'present', run: ({ screenshot }) => screenshot('output-1920x1080') },
    ])
    expect(results.map((result) => [result.status, result.screenshots])).toEqual([
      ['pass', []],
      ['pass', ['tmp/qa/test/02-output-1920x1080.png']],
    ])
  })

  it('skips the remaining steps after a setup step fails', async () => {
    const { results, lines } = await run([
      { name: 'open console', run: failing('no live output') },
      { name: 'present', run: () => {} },
    ])
    expect(results).toEqual([
      {
        number: 1,
        name: 'open console',
        status: 'fail',
        error: 'no live output',
        screenshots: ['tmp/qa/test/01-failed.png'],
      },
      { number: 2, name: 'present', status: 'skip', screenshots: [] },
    ])
    expect(lines).toContain('FAIL 1. open console')
    expect(summarize('dual-monitor', results)).toBe(
      'dual-monitor: 0 passed, 1 failed, 1 skipped',
    )
  })

  it('keeps going after an independent check fails', async () => {
    const { results } = await run([
      { name: 'fits 1280x720', isIndependentCheck: true, run: failing('clipped') },
      { name: 'fits 1024x768', isIndependentCheck: true, run: () => {} },
    ])
    expect(results.map((result) => result.status)).toEqual(['fail', 'pass'])
  })

  it('still reports the failure when the failure screenshot cannot be taken', async () => {
    const results = await runSteps(
      [{ name: 'open console', run: failing('browser gone') }],
      context,
      failing('no session'),
      () => {},
    )
    expect(results[0]).toMatchObject({
      status: 'fail',
      error: 'browser gone (no failure screenshot: Error: no session)',
    })
  })
})

describe('flow docs', () => {
  it.each(Object.entries(flows))(
    '%s doc lists the steps the runner reports',
    (flowId, createFlow) => {
      const doc = readFileSync(
        new URL(`../../docs/qa/flows/${flowId}.md`, import.meta.url),
        'utf8',
      )
      const stepsSection = doc.split('\n## Steps\n')[1]?.split('\n## ')[0] ?? ''
      const docSteps = [...stepsSection.matchAll(/^\d+\. (.+)$/gm)].map(
        (match) => match[1],
      )
      expect(docSteps).toEqual(createFlow().steps.map((step) => step.name))
    },
  )
})
