import type { Browser } from '../agent-browser'
import {
  expectGeometryUnmoved,
  readConsoleGeometry,
  setViewport,
  simulateOutputViewport,
} from '../operator-console'
import { waitForLibraryTab } from '../library-tabs-console'
import {
  readOpenEditor,
  recitationEditorOpen,
  recitationRow,
  seedRecitationSet,
} from '../recitations-console'
import type { FlowStep } from '../run-flow'

const sizes = [
  [1440, 900],
  [1280, 720],
  [1024, 768],
  [1440, 600],
  [390, 844],
] as const

type Target = { name: string; act: () => void; selector?: string; expectOpen?: string }

/**
 * Step 14 of dual-monitor: opening and closing New text, New set and Edit, and picking a
 * Recitations slide, move no stage slot and no scroll container at every supported size.
 */
export function createRecitationsGeometryStep({
  getConsoleTab,
}: {
  getConsoleTab: () => string
}): FlowStep {
  return {
    name: 'A real click or key on the Recitations tab, a set slide, New text, New set, Edit or Back moves no slot and no scroll container, at 1440x900, 1280x720, 1024x768, 1440x600 and 390x844',
    async run({ browser, baseUrl, screenshot }) {
      browser.run(['tab', getConsoleTab()])
      for (const [width, height] of sizes) {
        setViewport(browser, width, height)
        simulateOutputViewport(browser, 1920, 1080)
        seedRecitationSet(browser)
        reloadConsole(browser, baseUrl)
        await settle()
        const click = (selector: string) => () => browser.run(['click', selector])
        const targets: Target[] = [
          {
            name: 'the Recitations tab',
            selector: '[data-library-tab="recitations"]',
            act: click('[data-library-tab="recitations"]'),
          },
          {
            name: 'a set slide',
            selector: recitationRow(2),
            act: click(recitationRow(2)),
          },
          {
            name: 'New text',
            selector: recitationEditorOpen('text'),
            act: click(recitationEditorOpen('text')),
            expectOpen: 'text',
          },
          { name: 'Esc', act: () => browser.run(['press', 'Escape']), expectOpen: '' },
          {
            name: 'New set',
            selector: recitationEditorOpen('set'),
            act: click(recitationEditorOpen('set')),
            expectOpen: 'set:new',
          },
          {
            name: 'Back',
            selector: '[data-library-editor="set:new"] button[title^="Back"]',
            act: click('[data-library-editor="set:new"] button[title^="Back"]'),
            expectOpen: '',
          },
          {
            name: 'Edit',
            selector: 'button[aria-label^="Edit "]',
            act: click('button[aria-label^="Edit "]'),
            expectOpen: 'set:deck:qa:recitation',
          },
          {
            name: 'Esc from Edit',
            act: () => browser.run(['press', 'Escape']),
            expectOpen: '',
          },
        ]
        for (const { act, expectOpen, name, selector } of targets) {
          if (selector) browser.run(['scrollintoview', selector])
          const baseline = readConsoleGeometry(browser)
          act()
          await settle()
          screenshot(
            `console-recitations-${width}x${height}-${name.replace(/\W+/g, '-')}`,
          )
          expectGeometryUnmoved(
            baseline,
            readConsoleGeometry(browser),
            `after ${name} at ${width}x${height}`,
          )
          if (name === 'the Recitations tab') waitForLibraryTab(browser, 'recitations')
          if (expectOpen !== undefined && readOpenEditor(browser) !== expectOpen) {
            throw new Error(
              `after ${name} at ${width}x${height} the open editor is "${readOpenEditor(browser)}", not "${expectOpen}"`,
            )
          }
        }
      }
      setViewport(browser, 1440, 900)
    },
  }
}

function reloadConsole(browser: Browser, baseUrl: string) {
  try {
    browser.run(['open', `${baseUrl}/`])
  } catch (error) {
    if (!String(error).includes('waiting for load state')) throw error
  }
  browser.run(['wait', '[data-console-status-row]'])
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 900))
