import {
  openConsole,
  openOutputWindow,
  setViewport,
  waitForOutputTitle,
} from '../operator-console'
import { addToQueue, clickStart, removeQueueRow } from '../queue-console'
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

/** Rewrites the stored session to have nothing on air (`live: null`, as if never presented). */
const nothingOnAir = (blanked: boolean) => `(() => {
  const key = 'wilayah-presenter:v3:presenter-session'
  const stored = JSON.parse(localStorage.getItem(key))
  stored.state.live = null
  stored.state.blanked = ${blanked}
  localStorage.setItem(key, JSON.stringify(stored))
})()`

const readOutput = `(() => JSON.stringify({
  blank: document.querySelector('main[data-output-state="blank"]') !== null,
  liveTitle: (document.querySelector('section[aria-label^="Live output"]')?.getAttribute('aria-label') ?? '').replace('Live output: ', ''),
  text: document.body.innerText,
  background: getComputedStyle(document.body).backgroundColor,
}))()`

const readConsole = `(() => JSON.stringify({
  status: document.querySelector('p[data-on-air-state] > span:nth-child(2)')?.textContent?.trim() ?? '',
  announced: document.querySelector('p[data-on-air-state] [role="status"]')?.textContent?.trim() ?? '',
  pressed: document.querySelector('button[title="${blankTitle}"], button[title="${unblankTitle}"]')?.getAttribute('aria-pressed') ?? '',
}))()`

/** Lets a wrongly fired hotkey reach the other window before a negative check reads it. */
function settle(browser: Browser) {
  browser.run(['wait', '400'])
}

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

type LoadWatch = { sawBlank: boolean; samples: number; violations: string[] }

/**
 * Loads /output again in a full-window iframe on the output tab and watches every
 * document it creates, from the moment the document exists. A MutationObserver is
 * attached to each new document, with a 1ms poll and a frame loop as backstops. It
 * records any state that shows text, a "Live output" section or a loading message,
 * and any sampled frame whose document element is not painted the blank colour once the
 * document has a body (the operator cream before React mounts), which a reload-then-read check could miss because it only sees the end state.
 * agent-browser cannot install an init script on a running session, so the reload
 * happens in an iframe of the same origin; it runs the same code on the same storage.
 */
const watchOutputLoad = `(async () => {
  const blankColor = ${JSON.stringify(blackBackground)}
  const violations = []
  let sawBlank = false
  let samples = 0
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;border:0;z-index:2147483647;background:#fff'
  const inspect = (doc) => {
    if (!doc || !doc.body || doc.location.pathname !== '/output') return
    samples += 1
    const text = (doc.body.innerText || '').trim()
    const live = doc.querySelector('section[aria-label^="Live output"]')
    if (doc.querySelector('main[data-output-state="blank"]')) sawBlank = true
    if (text || live) violations.push((live ? 'live section' : 'text') + ': ' + text.slice(0, 80))
    const background = doc.defaultView.getComputedStyle(doc.documentElement).backgroundColor
    if (background !== blankColor) violations.push('document background ' + background + ' instead of ' + blankColor)
  }
  let watched = null
  const watch = () => {
    const doc = frame.contentDocument
    if (doc && doc !== watched && doc.location.pathname === '/output') {
      watched = doc
      new MutationObserver(() => inspect(doc)).observe(doc, { subtree: true, childList: true, characterData: true, attributes: true })
    }
    inspect(doc)
  }
  const poll = setInterval(watch, 1)
  let frameId = 0
  const loop = () => { watch(); frameId = requestAnimationFrame(loop) }
  loop()
  document.body.appendChild(frame)
  frame.src = '/output'
  const deadline = Date.now() + 15000
  while (Date.now() < deadline && !sawBlank) await new Promise((r) => setTimeout(r, 20))
  await new Promise((r) => setTimeout(r, 500))
  clearInterval(poll)
  cancelAnimationFrame(frameId)
  frame.remove()
  return JSON.stringify({ sawBlank, samples, violations: violations.slice(0, 3) })
})()`

/** A reload while blanked must never show a frame with verse text or a loading message. */
function expectNoTextWhileLoading(browser: Browser) {
  const watch = JSON.parse(String(browser.evaluate(watchOutputLoad))) as LoadWatch
  if (!watch.sawBlank) {
    throw new Error(`the reloaded output never went blank (${watch.samples} samples)`)
  }
  if (watch.violations.length > 0) {
    throw new Error(
      `the reloading output showed content before or instead of the blank: ${watch.violations.join(' | ')}`,
    )
  }
}

function expectOutputShows(browser: Browser, title: string) {
  waitForOutputTitle(browser, title)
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
        return (c.status === 'On air: Blank') === ${expected} && c.pressed === '${expected}' &&
          c.announced === '${expected ? 'Output is blank' : 'Output is live'}'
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
      'Blank and present: blank the output, see On air: Blank, present or step to unblank, B toggles, refresh keeps it blank, other keys and browsing do not blank',
    steps: [
      {
        name: 'Console opens and Present opens /output in a second window',
        async run({ browser, baseUrl }) {
          consoleTab = await openConsole(browser, baseUrl)
          outputTab = await openOutputWindow(browser)
          waitForOutputTitle(browser, 'Al-Fatihah 1:1')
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
        name: 'Refreshing /output while blanked keeps it blank, and no frame ever shows text or a loading message',
        run({ browser, screenshot }) {
          onOutput(browser)
          expectNoTextWhileLoading(browser)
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
      {
        name: 'Enter while blanked, with 2:256 selected and on air, only unblanks it',
        run({ browser, screenshot }) {
          onConsole(browser)
          leaveSearchBox(browser)
          browser.run(['press', 'b'])
          expectConsoleBlank(browser, true)
          browser.run(['press', 'Enter'])
          expectConsoleBlank(browser, false)
          onOutput(browser)
          expectOutputShows(browser, 'Al-Baqarah 2:256')
          screenshot('output')
        },
      },
      showing(
        'Ctrl+B and Cmd+B do not blank the output',
        'Al-Baqarah 2:256',
        (browser) => {
          browser.run(['press', 'Control+b'])
          browser.run(['press', 'Meta+b'])
          settle(browser)
        },
      ),
      {
        name: 'B while typing in the search field types the letter and does not blank',
        run({ browser, screenshot }) {
          onConsole(browser)
          browser.run(['fill', searchInput, ''])
          browser.run(['click', searchInput])
          browser.run(['press', 'b'])
          settle(browser)
          const typed = browser.evaluate(
            `document.querySelector(${JSON.stringify(searchInput)}).value`,
          )
          if (typed !== 'b') {
            throw new Error(
              `B should have been typed into the search field, saw "${String(typed)}"`,
            )
          }
          expectConsoleBlank(browser, false)
          screenshot('console')
          onOutput(browser)
          expectOutputShows(browser, 'Al-Baqarah 2:256')
        },
      },
      {
        name: 'Browsing another result while blanked keeps the output blank',
        run({ browser, screenshot }) {
          onConsole(browser)
          browser.run(['fill', searchInput, ''])
          leaveSearchBox(browser)
          browser.run(['press', 'b'])
          expectConsoleBlank(browser, true)
          browser.run(['fill', searchInput, '1:1'])
          browser.run([
            'wait',
            '--fn',
            `[...document.querySelectorAll('[aria-label="Quran search"] h2')].some((h) => h.textContent.trim() === 'Al-Fatihah 1:1')`,
          ])
          // Pick the result by its id: typing 1:1 also ranks Al-Baqarah 2:1 above it.
          browser.run([
            'click',
            '[data-search-result-id="quran:1:1"] button[title="Preview this result without putting it on air"]',
          ])
          browser.run([
            'wait',
            '--fn',
            `document.querySelector('[data-selection-state]')?.textContent?.includes('Al-Fatihah 1:1') === true`,
          ])
          settle(browser)
          expectConsoleBlank(browser, true)
          screenshot('console')
          onOutput(browser)
          expectOutputBlank(browser)
        },
      },
      {
        name: 'Start while blanked unblanks and puts the first Queue row, 2:255, on /output',
        run({ browser, screenshot }) {
          onConsole(browser)
          // Step 16 left the hall blanked with 2:256 on air and 1:1 only selected.
          addToQueue(browser, '2:255', 'quran:2:255')
          expectConsoleBlank(browser, true)
          clickStart(browser)
          expectConsoleBlank(browser, false)
          screenshot('console')
          onOutput(browser)
          expectOutputShows(browser, 'Al-Baqarah 2:255')
          onConsole(browser)
          // Leave the Queue as it was found; the on-air row keeps its content on air.
          removeQueueRow(browser, 'Al-Baqarah 2:255')
        },
      },
      {
        name: 'A blank with nothing on air shows a blank output, not "No live content selected"',
        run({ browser, screenshot }) {
          onOutput(browser)
          // First prove the edit leaves nothing on air, so the blank below is not vacuous.
          browser.evaluate(nothingOnAir(false))
          browser.run(['reload'])
          browser.run(['wait', '--text', 'No live content selected'])
          browser.evaluate(nothingOnAir(true))
          browser.run(['reload'])
          expectOutputBlank(browser)
          screenshot('output')
        },
      },
    ],
  }
}
