import type { Browser } from './agent-browser'

const editor = '[data-library-notice-editor]'
const parts = {
  add: `${editor} button[data-custom-content-action="add"]`,
  clear: `${editor} button[title="Clear draft"]`,
  present: `${editor} button[data-custom-content-action="present"]`,
  textarea: '#custom-content-primary-text',
  timerLabel: '#custom-content-timer-label',
  timerMinutes: `${editor} input[aria-label="Timer minutes"]`,
  title: `${editor} input[placeholder="Parking notice"]`,
} as const

export type EditorPart = keyof typeof parts

export const replaceAction = (action: 'replace' | 'keep') =>
  `[data-custom-content-replace-action="${action}"]`

/** Clicks the first button in `scope` whose label is exactly `text`; throws when there is none. */
export function clickButtonLabelled(browser: Browser, scope: string, text: string) {
  const found = browser.evaluate(`(() => {
    const button = [...document.querySelectorAll(${JSON.stringify(`${editor} ${scope} button`)})]
      .find((node) => node.textContent.replace(/\\s+/g, ' ').trim().startsWith(${JSON.stringify(text)}))
    button?.click()
    return Boolean(button)
  })()`)
  if (String(found) !== 'true') {
    throw new Error(`no button labelled "${text}" in ${scope}`)
  }
}

export const clickQuickStart = (browser: Browser, title: string) =>
  clickButtonLabelled(browser, 'section[aria-label="Announcement templates"]', title)
export const clickMode = (browser: Browser, mode: 'Text' | 'Timer') =>
  clickButtonLabelled(browser, 'div[aria-label="Announcement mode"][role="group"]', mode)

export function clickEditor(browser: Browser, part: EditorPart) {
  browser.run(['click', parts[part]])
}

export function fillEditor(browser: Browser, part: EditorPart, value: string) {
  browser.run(['fill', parts[part], value])
}

export type EditorReading = {
  title: string
  text: string
  timerLabel: string
  replacePrompt: string
  /** The line under Present now ("Saved and presented." and the like). */
  status: string
  focus: string
}

/** What the notice editor holds and says. Console tab active. */
export function readEditor(browser: Browser): EditorReading {
  return JSON.parse(
    String(
      browser.evaluate(`(() => {
        const value = (selector) => document.querySelector(selector)?.value ?? ''
        const status = [...document.querySelectorAll('${editor} p')].find((p) => /presented|added|saved|Check the/i.test(p.textContent ?? ''))
        return JSON.stringify({
          title: value(${JSON.stringify(parts.title)}),
          text: value(${JSON.stringify(parts.textarea)}),
          timerLabel: value(${JSON.stringify(parts.timerLabel)}),
          replacePrompt: document.querySelector('[data-custom-content-replace]')?.textContent?.trim() ?? '',
          status: status?.textContent?.trim() ?? '',
          focus: document.activeElement?.getAttribute('data-custom-content-replace-action') ?? '',
        })
      })()`),
    ),
  ) as EditorReading
}

/** The text on /output. Output tab active. */
export function readOutputText(browser: Browser): string {
  return String(browser.evaluate(`document.body.innerText`))
}

/** [left, top, width, height] of Present now, to prove nothing moves under the pointer. */
export function readPresentButtonRect(browser: Browser): number[] {
  return JSON.parse(
    String(
      browser.evaluate(`(() => {
        const box = document.querySelector(${JSON.stringify(parts.present)})?.getBoundingClientRect()
        return JSON.stringify(box ? [box.left, box.top, box.width, box.height].map(Math.round) : [])
      })()`),
    ),
  ) as number[]
}
