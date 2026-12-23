import type { Browser } from '../agent-browser'
import {
  expectGeometryUnmoved,
  readConsoleGeometry,
  setViewport,
  simulateOutputViewport,
} from '../operator-console'
import { hadithRow, waitForHadithList, waitForLibraryTab } from '../library-tabs-console'
import type { FlowStep } from '../run-flow'

const sizes = [
  [1440, 900],
  [1280, 720],
  [1024, 768],
  [1440, 600],
  [390, 844],
] as const

/**
 * Step 13 of dual-monitor: the Library's tab strip and hadith list move no stage slot and no
 * scroll container when really clicked or keyed, at every window size the console supports.
 */
export function createTabGeometryStep({
  getConsoleTab,
}: {
  getConsoleTab: () => string
}): FlowStep {
  return {
    name: 'A real click or key on a Library tab, a hadith row or Load later hadith moves no slot and no scroll container, at 1440x900, 1280x720, 1024x768, 1440x600 and 390x844',
    async run({ browser, baseUrl, screenshot }) {
      browser.run(['tab', getConsoleTab()])
      for (const [width, height] of sizes) {
        setViewport(browser, width, height)
        simulateOutputViewport(browser, 1920, 1080)
        reloadConsole(browser, baseUrl)
        await settle()
        const targets: [string, () => void][] = [
          ['the Hadith tab', () => browser.run(['click', '[data-library-tab="hadith"]'])],
          [
            'Load later hadith',
            () =>
              browser.run([
                'click',
                '[data-library-browse="hadith"] [data-library-edge="later"] button',
              ]),
          ],
          ['a hadith row', () => browser.run(['click', hadithRow(3)])],
          ['Alt+1', () => browser.run(['press', 'Alt+1'])],
          ['Alt+2', () => browser.run(['press', 'Alt+2'])],
        ]
        for (const [name, act] of targets) {
          if (name === 'Load later hadith') {
            waitForHadithList(browser)
          }
          if (name !== 'Alt+1' && name !== 'Alt+2') {
            browser.run([
              'scrollintoview',
              name === 'the Hadith tab'
                ? '[data-library-tab="hadith"]'
                : name === 'a hadith row'
                  ? hadithRow(3)
                  : '[data-library-browse="hadith"] [data-library-edge="later"] button',
            ])
          }
          const baseline = readConsoleGeometry(browser)
          act()
          await settle()
          screenshot(`console-tabs-${width}x${height}-${name.replace(/\W+/g, '-')}`)
          expectGeometryUnmoved(
            baseline,
            readConsoleGeometry(browser),
            `after ${name} at ${width}x${height}`,
          )
          if (name === 'Alt+1') waitForLibraryTab(browser, 'quran')
          if (name === 'Alt+2' || name === 'the Hadith tab') {
            waitForLibraryTab(browser, 'hadith')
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
