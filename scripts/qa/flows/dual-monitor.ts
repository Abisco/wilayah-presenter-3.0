import {
  openConsole,
  openOutputWindow,
  readLiveTitle,
  setViewport,
  waitForLiveTitle,
  waitForNewLiveTitle,
} from '../operator-console'
import type { Flow } from '../run-flow'

type OutputScreen = {
  stage: number[]
  viewport: number[]
  scroll: number[]
  text: string
}

const readOutputScreen = `(() => {
  const stage = document.querySelector('section[aria-label^="Live output"]').getBoundingClientRect()
  return JSON.stringify({
    stage: [stage.left, stage.top, stage.width, stage.height].map(Math.round),
    viewport: [0, 0, innerWidth, innerHeight],
    scroll: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
    text: document.body.innerText,
  })
})()`

export function createDualMonitorFlow(): Flow {
  let consoleTab = ''
  let outputTab = ''
  let firstTitle = ''

  return {
    title: 'Dual monitor: console on the laptop, /output full screen on the projector',
    steps: [
      {
        name: 'Console opens at 1440x900 with no page scroll',
        async run({ browser, baseUrl, screenshot }) {
          consoleTab = await openConsole(browser, baseUrl)
          firstTitle = readLiveTitle(browser)
          const overflow = browser.evaluate(
            `[document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight].join()`,
          )
          screenshot('console-1440x900')
          if (overflow !== '0,0')
            throw new Error(`console page scrolls by x,y ${String(overflow)}`)
        },
      },
      {
        name: 'Present opens /output in a second window',
        async run({ browser, screenshot }) {
          outputTab = await openOutputWindow(browser)
          setViewport(browser, 1920, 1080)
          screenshot('output-1920x1080')
        },
      },
      {
        name: 'Output fills the screen with no scrollbars, loading text or empty state',
        isIndependentCheck: true,
        run({ browser }) {
          const screen = JSON.parse(
            String(browser.evaluate(readOutputScreen)),
          ) as OutputScreen
          if (screen.stage.join() !== screen.viewport.join()) {
            throw new Error(
              `stage ${screen.stage.join()} does not fill viewport ${screen.viewport.join()}`,
            )
          }
          if (screen.scroll.join() !== screen.viewport.slice(2).join()) {
            throw new Error(`output scrolls to ${screen.scroll.join('x')}`)
          }
          const blocked = /loading|no live content/i.exec(screen.text)
          if (blocked) throw new Error(`output shows "${blocked[0]}"`)
        },
      },
      {
        name: 'Output shows the same item as the console',
        isIndependentCheck: true,
        run({ browser }) {
          const outputTitle = readLiveTitle(browser)
          if (outputTitle !== firstTitle) {
            throw new Error(
              `console shows "${firstTitle}", output shows "${outputTitle}"`,
            )
          }
        },
      },
      {
        name: 'Next on the console moves the output to the next item',
        run({ browser, screenshot }) {
          browser.run(['tab', consoleTab])
          setViewport(browser, 1440, 900)
          browser.run(['click', 'button[aria-label^="Next:"]'])
          const nextTitle = waitForNewLiveTitle(browser, firstTitle)
          screenshot('console-after-next')
          browser.run(['tab', outputTab])
          setViewport(browser, 1920, 1080)
          waitForLiveTitle(browser, nextTitle)
          screenshot('output-after-next')
        },
      },
    ],
  }
}
