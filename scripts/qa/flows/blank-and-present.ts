import {
  openConsole,
  openOutputWindow,
  setViewport,
  waitForLiveTitle,
} from '../operator-console'
import type { Flow, FlowStep, StepContext } from '../run-flow'

type Browser = StepContext['browser']

type OutputReading = {
  blank: boolean
  liveTitle: string
  text: string
  background: string
}

const searchInput = '[aria-label="Quran search"] input'
const blankTitle = 'Blank the output (B)'
const unblankTitle = 'Unblank the output (B)'
const blackBackground = 'rgb(0, 0, 0)'

const readOutput = `(() => JSON.stringify({
  blank: document.querySelector('main[data-output-state="blank"]') !== null,
  liveTitle: (document.querySelector('section[aria-label^="Live output"]')?.getAttribute('aria-label') ?? '').replace('Live output: ', ''),
  text: document.body.innerText,
  background: getComputedStyle(document.body).backgroundColor,
}))()`

const readConsole = `(() => JSON.stringify({
  status: document.querySelector('[role="status"]')?.textContent?.trim() ?? '',
  pressed: document.querySelector('button[title="${blankTitle}"], button[title="${unblankTitle}"]')?.getAttribute('aria-pressed') ?? '',
}))()`

function readOutputTab(browser: Browser) {
  return JSON.parse(String(browser.evaluate(readOutput))) as OutputReading
}

function describeOutput(reading: OutputReading) {
  const body = reading.text.replace(/\s+/g, ' ').trim()
  return `${reading.blank ? 'blank' : `live "${reading.liveTitle}"`}, background ${reading.background}, text "${body.slice(0, 120)}"`
}

/** The output the hall sees: its background and nothing else, never a message. */
function expectOutputBlank(browser: Browser) {
  try {
    browser.run([
      'wait',
      '--fn',
      `document.querySelector('main[data-output-state="blank"]') !== null`,
    ])
  } catch {
    throw new Error(
      `the output did not go blank; saw ${describeOutput(readOutputTab(browser))}`,
    )
  }
  const reading = readOutputTab(browser)
  if (reading.liveTitle || reading.text.trim() !== '') {
    throw new Error(`a blank output still shows text: ${describeOutput(reading)}`)
  }
  if (reading.background !== blackBackground) {
    throw new Error(
      `a blank output should show the black background: ${describeOutput(reading)}`,
    )
  }
  if (/loading|no live content/i.test(reading.text)) {
    throw new Error(
      `a blank output shows a loading or idle message: ${describeOutput(reading)}`,
    )
  }
}

function expectOutputShows(browser: Browser, title: string) {
  waitForLiveTitle(browser, title)
  const reading = readOutputTab(browser)
  if (reading.blank || reading.liveTitle !== title || reading.text.trim() === '') {
    throw new Error(`expected "${title}" on air: ${describeOutput(reading)}`)
  }
}

function expectConsoleBlank(browser: Browser, blanked: boolean) {
  const expected = blanked
  try {
    browser.run([
      'wait',
      '--fn',
      `(() => {
        const r = ${readConsole}
        const c = JSON.parse(r)
        return (c.status === 'On air: Blank') === ${expected} && c.pressed === '${expected}'
      })()`,
    ])
  } catch {
    throw new Error(
      `the console should ${blanked ? 'say "On air: Blank" with Blank pressed' : 'not say Blank'}; saw ${String(browser.evaluate(readConsole))}`,
    )
  }
}

export function createBlankAndPresentFlow(): Flow {
  let consoleTab = ''
  let outputTab = ''

  const onConsole = (browser: Browser) => {
    browser.run(['tab', consoleTab])
    setViewport(browser, 1440, 900)
  }

  const onOutput = (browser: Browser) => {
    browser.run(['tab', outputTab])
    setViewport(browser, 1920, 1080)
  }

  // Hotkeys ignore typing targets, so drop focus from the search box first.
  const leaveSearchBox = (browser: Browser) => {
    browser.evaluate(
      'document.activeElement instanceof HTMLElement && document.activeElement.blur()',
    )
  }

  const presentVerse = (browser: Browser, reference: string, title: string) => {
    onConsole(browser)
    // Enter presents the hovered result (#185), so keep the pointer clear of the list.
    browser.run(['mouse', 'move', '0', '0'])
    browser.run(['fill', searchInput, reference])
    browser.run([
      'wait',
      '--fn',
      `[...document.querySelectorAll('[aria-label="Quran search"] h2')].some((h) => h.textContent.trim() === ${JSON.stringify(title)})`,
    ])
    browser.run(['press', 'Enter'])
  }

  const blankedBy = (name: string, action: (browser: Browser) => void): FlowStep => ({
    name,
    run({ browser, screenshot }) {
      onConsole(browser)
      leaveSearchBox(browser)
      action(browser)
      expectConsoleBlank(browser, true)
      screenshot('console')
      onOutput(browser)
      expectOutputBlank(browser)
      screenshot('output')
    },
  })

  const showing = (
    name: string,
    title: string,
    action: (browser: Browser) => void,
  ): FlowStep => ({
    name,
    run({ browser, screenshot }) {
      onConsole(browser)
      leaveSearchBox(browser)
      action(browser)
      expectConsoleBlank(browser, false)
      onOutput(browser)
      expectOutputShows(browser, title)
      screenshot('output')
    },
  })

  return {
    title:
      'Blank and present: blank the output, see On air: Blank, present or step to unblank, B toggles, refresh keeps it blank',
    steps: [
      {
        name: 'Console opens and Present opens /output in a second window',
        async run({ browser, baseUrl }) {
          consoleTab = await openConsole(browser, baseUrl)
          outputTab = await openOutputWindow(browser)
          waitForLiveTitle(browser, 'Al-Fatihah 1:1')
        },
      },
      {
        name: 'Typing 2:255 in search and pressing Enter puts Al-Baqarah 2:255 on /output',
        run({ browser, screenshot }) {
          presentVerse(browser, '2:255', 'Al-Baqarah 2:255')
          onOutput(browser)
          expectOutputShows(browser, 'Al-Baqarah 2:255')
          screenshot('output')
        },
      },
      blankedBy(
        'The Blank button empties /output and the console says On air: Blank',
        (browser) => browser.run(['click', `button[title="${blankTitle}"]`]),
      ),
      showing(
        'Presenting 2:255 again unblanks and puts it back on /output',
        'Al-Baqarah 2:255',
        (browser) => presentVerse(browser, '2:255', 'Al-Baqarah 2:255'),
      ),
      blankedBy('B blanks the output', (browser) => browser.run(['press', 'b'])),
      showing('B again unblanks and brings 2:255 back', 'Al-Baqarah 2:255', (browser) =>
        browser.run(['press', 'b']),
      ),
      blankedBy('B blanks the output once more', (browser) =>
        browser.run(['press', 'b']),
      ),
      showing(
        'Next while blanked unblanks and shows 2:256',
        'Al-Baqarah 2:256',
        (browser) => browser.run(['click', 'button[aria-label^="Next:"]']),
      ),
      blankedBy('B blanks the output before a refresh', (browser) =>
        browser.run(['press', 'b']),
      ),
      {
        name: 'Refreshing /output while blanked keeps it blank, with no loading state',
        run({ browser, screenshot }) {
          onOutput(browser)
          browser.run(['reload'])
          expectOutputBlank(browser)
          screenshot('output')
        },
      },
      {
        name: 'Refreshing the console while blanked still says On air: Blank',
        run({ browser, screenshot }) {
          onConsole(browser)
          browser.run(['reload'])
          expectConsoleBlank(browser, true)
          screenshot('console')
          onOutput(browser)
          expectOutputBlank(browser)
        },
      },
      showing(
        'B after the refresh unblanks and brings 2:256 back',
        'Al-Baqarah 2:256',
        (browser) => browser.run(['press', 'b']),
      ),
    ],
  }
}
