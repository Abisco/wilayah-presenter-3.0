import { setTimeout as delay } from 'node:timers/promises'

import type { Browser } from './agent-browser'

export type ConsoleFitWarning = {
  alert: { kind: string; text: string } | null
  actions: { language: string; label: string; disabled: boolean }[]
}

const readScript = `JSON.stringify((() => {
  const alert = document.querySelector('[data-text-fit-warning]')
  return {
    alert: alert
      ? { kind: alert.getAttribute('data-text-fit-warning'), text: alert.textContent.trim() }
      : null,
    actions: [...document.querySelectorAll('[data-text-fit-show-only]')].map((button) => ({
      language: button.getAttribute('data-text-fit-show-only'),
      label: button.textContent.trim(),
      disabled: button.disabled,
    })),
  }
})())`

const waitTimeoutMs = 8000

// A below-minimum fit is accepted only when the operator can see it and has a
// way out: the warning, plus an enabled Show-only action for each language.
export function judgeConsoleFitWarning(warning: ConsoleFitWarning): string[] {
  if (!warning.alert) return ['the console shows no text-size warning']

  const missing = ['Show only Arabic', 'Show only English'].filter(
    (label) => !warning.actions.some((action) => action.label === label),
  )
  const problems = missing.map((label) => `the console has no "${label}" action`)
  const enabled = warning.actions.filter((action) => !action.disabled)
  if (missing.length === 0 && enabled.length === 0) {
    problems.push('every Show-only action is disabled')
  }
  return problems
}

export function readConsoleFitWarning(browser: Browser) {
  return JSON.parse(String(browser.evaluate(readScript))) as ConsoleFitWarning
}

export async function checkConsoleFitWarning(browser: Browser) {
  const deadline = Date.now() + waitTimeoutMs
  let warning = readConsoleFitWarning(browser)
  // The console preview re-measures after the output reports its new size.
  while (!warning.alert && Date.now() < deadline) {
    await delay(250)
    warning = readConsoleFitWarning(browser)
  }
  return { warning, problems: judgeConsoleFitWarning(warning) }
}
