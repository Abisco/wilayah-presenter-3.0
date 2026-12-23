import { setTimeout as delay } from 'node:timers/promises'

import {
  librarySearchInput,
  librarySlide,
  openConsole,
  openOutputWindow,
  setViewport,
  waitForOutputTitle,
  waitForSearchResult,
} from '../operator-console'
import type { Flow, FlowStep, StepContext } from '../run-flow'
import { createLibraryFlowSteps } from './quick-present-library-steps'
import {
  createDuasNoticesKeySteps,
  createDuasSteps,
} from './quick-present-duas-notices-steps'
import { createNoticesReviewSteps } from './quick-present-notices-review-steps'
import { createNoticesSteps } from './quick-present-notices-steps'
import { createQueueSteps } from './quick-present-queue'
import { createRecitationGuardSteps } from './quick-present-recitations-guard-steps'
import { createRecitationSteps } from './quick-present-recitations-steps'
import { createTabSteps } from './quick-present-tab-steps'

type Expectation = {
  /** Live output title, such as "Al-Baqarah 2:255". */
  title: string
  arabic: boolean
  english: boolean
}

type OutputReading = {
  title: string
  arabicScript: boolean
  text: string
}

const surahNumber = 2
const waitTimeoutHint = 'the output did not reach the expected state'

const readOutput = `(() => {
  const text = document.body.innerText
  const label = document.querySelector('section[aria-label^="Live output"]')?.getAttribute('aria-label') ?? ''
  return JSON.stringify({
    title: label.replace('Live output: ', ''),
    arabicScript: /[\\u0600-\\u06FF]/.test(text),
    text,
  })
})()`

const arabicIndicDigits = '٠١٢٣٤٥٦٧٨٩'

/**
 * Opening words of each verse, copied from the served corpus. The title and
 * verse-number markers alone would still pass if the right title sat over the
 * wrong body, so the body is pinned too. Update these only if the corpus text
 * changes.
 */
const verseOpening: Record<number, { arabic: string; english: string }> = {
  254: { arabic: 'يَا أَيُّهَا الَّذِينَ', english: 'O you who have faith! Spend' },
  255: { arabic: 'اللَّهُ لَا إِلَٰهَ', english: 'Allah—there is no god except Him—is' },
  256: { arabic: 'لَا إِكْرَاهَ فِي', english: 'There is no compulsion in religion:' },
}

/** Collapses whitespace and drops Arabic diacritics, which vary between text variants. */
function openingOf(verse: number) {
  const opening = verseOpening[verse]
  if (!opening) {
    throw new Error(`no pinned opening text for 2:${verse}`)
  }
  return opening
}

function skeleton(value: string) {
  return value.replace(/[\u064B-\u065F\u0670]/g, '').replace(/\s+/g, ' ')
}

const skeletonInPage = `(value) => value.replace(/[\\u064B-\\u065F\\u0670]/g, '').replace(/\\s+/g, ' ')`

function arabicMarker(verse: number) {
  const digits = [...String(verse)].map((digit) => arabicIndicDigits[Number(digit)])
  return `(${digits.join('')})`
}

function englishMarker(verse: number) {
  return `(${surahNumber}:${verse})`
}

function verseTitle(verse: number) {
  return `Al-Baqarah ${surahNumber}:${verse}`
}

function verseOf(title: string) {
  return Number(title.split(':')[1])
}

function describe(reading: OutputReading) {
  const body = reading.text.replace(/\s+/g, ' ').trim()
  return `title "${reading.title}", Arabic ${reading.arabicScript ? 'shown' : 'absent'}, text "${body.slice(0, 400)}${body.length > 400 ? '…' : ''}"`
}

function readFromOutput(browser: StepContext['browser']) {
  return JSON.parse(String(browser.evaluate(readOutput))) as OutputReading
}

function matches(reading: OutputReading, { title, arabic, english }: Expectation) {
  const verse = verseOf(title)
  const body = skeleton(reading.text)
  const opening = openingOf(verse)
  const hasEnglish = reading.text.includes(englishMarker(verse))
  const hasArabic = reading.text.includes(arabicMarker(verse))
  return (
    reading.title === title &&
    hasEnglish === english &&
    hasArabic === arabic &&
    body.includes(opening.english) === english &&
    body.includes(skeleton(opening.arabic)) === arabic &&
    // Arabic-only and English-only must not leave any of the other language behind.
    (arabic || !reading.arabicScript)
  )
}

/** Waits for the active tab (the output) to show exactly what the step expects. */
function waitForOutput(browser: StepContext['browser'], expected: Expectation) {
  const verse = verseOf(expected.title)
  const title = JSON.stringify(expected.title)
  const opening = openingOf(verse)
  try {
    browser.run([
      'wait',
      '--fn',
      `(() => {
        const text = document.body.innerText
        const label = document.querySelector('section[aria-label^="Live output"]')?.getAttribute('aria-label')
        return label === ${JSON.stringify(`Live output: ${expected.title}`)} &&
          text.includes(${JSON.stringify(englishMarker(verse))}) === ${expected.english} &&
          text.includes(${JSON.stringify(arabicMarker(verse))}) === ${expected.arabic} &&
          (${skeletonInPage})(text).includes(${JSON.stringify(skeleton(opening.english))}) === ${expected.english} &&
          (${skeletonInPage})(text).includes(${JSON.stringify(skeleton(opening.arabic))}) === ${expected.arabic} &&
          (${expected.arabic} || !/[\\u0600-\\u06FF]/.test(text))
      })()`,
    ])
  } catch {
    const reading = readFromOutput(browser)
    throw new Error(
      `${waitTimeoutHint}: expected ${title}, Arabic ${expected.arabic ? 'shown' : 'hidden'}, English ${expected.english ? 'shown' : 'hidden'}; saw ${describe(reading)}`,
    )
  }
  const reading = readFromOutput(browser)
  if (!matches(reading, expected)) {
    throw new Error(`output changed after settling: ${describe(reading)}`)
  }
  if (/loading|no live content/i.test(reading.text)) {
    throw new Error(`output shows loading or empty text: ${describe(reading)}`)
  }
}

export function createQuickPresentFlow(): Flow {
  let consoleTab = ''
  let outputTab = ''

  const onConsole = (browser: StepContext['browser']) => {
    browser.run(['tab', consoleTab])
    setViewport(browser, 1440, 900)
  }

  const onOutput = (browser: StepContext['browser']) => {
    browser.run(['tab', outputTab])
    setViewport(browser, 1920, 1080)
  }

  // Hotkeys ignore form fields, and the language radios the earlier steps click keep
  // focus, so the hotkey steps drop focus first. Steps about Enter and clicks never do:
  // they must work with focus wherever the operator's last click left it.
  const dropFocus = (browser: StepContext['browser']) => {
    browser.evaluate(
      'document.activeElement instanceof HTMLElement && document.activeElement.blur()',
    )
  }

  const languageRadio = (
    name: string,
    label: string,
    expected: Expectation,
  ): FlowStep => ({
    name,
    run({ browser, screenshot }) {
      onConsole(browser)
      // The radio inputs are visually hidden; the label is what an operator clicks.
      browser.run(['click', `label:has(input[aria-label="${label}"])`])
      onOutput(browser)
      waitForOutput(browser, expected)
      screenshot('output')
    },
  })

  const hotkey = (name: string, key: string, expected: Expectation): FlowStep => ({
    name,
    run({ browser, screenshot }) {
      onConsole(browser)
      dropFocus(browser)
      browser.run(['press', key])
      onOutput(browser)
      waitForOutput(browser, expected)
      screenshot('output')
    },
  })

  const both = (verse: number): Expectation => ({
    title: verseTitle(verse),
    arabic: true,
    english: true,
  })

  const stepVerse = (
    name: string,
    action: (browser: StepContext['browser']) => void,
    verse: number,
  ): FlowStep => ({
    name,
    run({ browser, screenshot }) {
      onConsole(browser)
      action(browser)
      onOutput(browser)
      waitForOutput(browser, both(verse))
      screenshot('output')
    },
  })

  const selectTile = (browser: StepContext['browser'], verse: number) => {
    browser.run(['click', librarySlide(verseTitle(verse))])
  }

  /** Reads the console's two status cards and the Present button state. */
  const readSelection = (browser: StepContext['browser']) =>
    JSON.parse(
      String(
        browser.evaluate(`JSON.stringify({
          onAir: document.querySelector('p[data-on-air-state]')?.textContent?.replace(/\\s+/g, ' ').trim() ?? '',
          selected: document.querySelector('[data-selection-state]')?.textContent?.replace(/\\s+/g, ' ').trim() ?? '',
          selectedState: document.querySelector('[data-selection-state]')?.getAttribute('data-selection-state') ?? '',
          presentState: document.querySelector('[data-present-state]')?.getAttribute('data-present-state') ?? '',
          preview: document.querySelector('section[aria-label^="Selected slide"]')?.getAttribute('aria-label') ?? '',
        })`),
      ),
    ) as {
      onAir: string
      selected: string
      selectedState: string
      presentState: string
      preview: string
    }

  const expectSelection = (
    browser: StepContext['browser'],
    verse: number,
    state: 'pending' | 'on-air',
  ) => {
    const reading = readSelection(browser)
    const title = verseTitle(verse)
    if (
      reading.selectedState !== state ||
      reading.presentState !== state ||
      !reading.selected.includes(title) ||
      reading.preview !== `Selected slide: ${title}`
    ) {
      throw new Error(
        `expected ${title} selected and ${state}; saw ${JSON.stringify(reading)}`,
      )
    }
  }

  /** After a select-only click, focus must sit on Present so the next Enter presents. */
  const expectFocusOnPresent = (browser: StepContext['browser']) => {
    const focus = String(
      browser.evaluate(
        `document.activeElement?.hasAttribute('data-present-state') ? 'present' : (document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName ?? 'nothing')`,
      ),
    )
    if (focus !== 'present') {
      throw new Error(`focus should be on the Present button after a click, saw ${focus}`)
    }
  }

  /** Where focus is, as the accessible name of the control that has it. */
  const focusedControl = (browser: StepContext['browser']) =>
    String(
      browser.evaluate(
        `document.activeElement?.hasAttribute('data-present-state') ? 'Present' : (document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName ?? 'nothing')`,
      ),
    )

  const expectFocusOn = (browser: StepContext['browser'], control: string) => {
    const focus = focusedControl(browser)
    if (!focus.startsWith(control)) {
      throw new Error(`focus should be on ${control}, saw ${focus}`)
    }
  }

  const selectOnly = (name: string, verse: number, liveVerse: number): FlowStep => ({
    name,
    run({ browser, screenshot }) {
      onConsole(browser)
      selectTile(browser, verse)
      browser.run([
        'wait',
        '--fn',
        `document.querySelector('section[aria-label^="Selected slide"]')?.getAttribute('aria-label') === ${JSON.stringify(`Selected slide: ${verseTitle(verse)}`)}`,
      ])
      expectSelection(browser, verse, 'pending')
      screenshot('console-pending')
      onOutput(browser)
      waitForOutput(browser, both(liveVerse))
    },
  })

  return {
    title:
      'Quick present: type a reference, Enter, switch languages, step with Previous and Next',
    steps: [
      {
        name: 'Console opens and Present opens /output in a second window',
        async run({ browser, baseUrl }) {
          consoleTab = await openConsole(browser, baseUrl)
          outputTab = await openOutputWindow(browser)
          // openOutputWindow leaves the output tab active.
          waitForOutputTitle(browser, 'Al-Fatihah 1:1')
        },
      },
      {
        name: 'Typing 2:255 in search and pressing Enter puts Al-Baqarah 2:255 on /output in Arabic and English',
        run({ browser, screenshot }) {
          onConsole(browser)
          browser.run(['fill', librarySearchInput, '2:255'])
          waitForSearchResult(browser, verseTitle(255))
          browser.run(['press', 'Enter'])
          onOutput(browser)
          waitForOutput(browser, both(255))
          screenshot('output')
        },
      },
      languageRadio(
        'Arabic only shows the Arabic and hides the English translation',
        'Show Arabic only on output',
        { title: verseTitle(255), arabic: true, english: false },
      ),
      languageRadio(
        'English only shows the translation and hides the Arabic',
        'Show English only on output',
        { title: verseTitle(255), arabic: false, english: true },
      ),
      languageRadio(
        'Both shows Arabic and English again',
        'Show Arabic and English on output',
        both(255),
      ),
      hotkey('Shift+Q hides the Arabic and leaves the English', 'Shift+Q', {
        title: verseTitle(255),
        arabic: false,
        english: true,
      }),
      hotkey('Shift+Q again brings the Arabic back', 'Shift+Q', both(255)),
      hotkey('Shift+E hides the English and leaves the Arabic', 'Shift+E', {
        title: verseTitle(255),
        arabic: true,
        english: false,
      }),
      hotkey('Shift+E again brings the English back', 'Shift+E', both(255)),
      stepVerse(
        'Next moves the output one verse on, to 2:256',
        (browser) => browser.run(['click', 'button[aria-label^="Next:"]']),
        256,
      ),
      stepVerse(
        'Previous moves the output back to 2:255',
        (browser) => browser.run(['click', 'button[aria-label^="Previous:"]']),
        255,
      ),
      stepVerse(
        'Previous again moves the output to 2:254',
        (browser) => browser.run(['click', 'button[aria-label^="Previous:"]']),
        254,
      ),
      stepVerse(
        'The right arrow key steps the output forward to 2:255',
        (browser) => browser.run(['press', 'ArrowRight']),
        255,
      ),
      selectOnly(
        'Clicking the 2:256 Library row only selects it: Present turns pending and /output stays on 2:255',
        256,
        255,
      ),
      {
        name: 'Present puts the selected 2:256 on /output and the console shows it on air',
        run({ browser, screenshot }) {
          onConsole(browser)
          browser.run(['click', 'button[data-present-state="pending"]'])
          onOutput(browser)
          waitForOutput(browser, both(256))
          onConsole(browser)
          expectSelection(browser, 256, 'on-air')
          screenshot('console-on-air')
        },
      },
      selectOnly('Selecting 2:255 again leaves /output on 2:256', 255, 256),
      stepVerse(
        'Previous with 2:256 on air carries the output to 2:254, past the unpresented 2:255',
        (browser) => browser.run(['click', 'button[aria-label^="Previous:"]']),
        254,
      ),
      {
        name: 'Clicking the 2:255 Library row and pressing Enter puts it on /output, with no blur in between',
        run({ browser }) {
          onConsole(browser)
          selectTile(browser, 255)
          expectFocusOnPresent(browser)
          browser.run(['press', 'Enter'])
          onOutput(browser)
          waitForOutput(browser, both(255))
          onConsole(browser)
          expectSelection(browser, 255, 'on-air')
        },
      },
      {
        name: 'Enter after clicking Next or Previous leaves the output where the step put it and never steps again',
        async run({ browser }) {
          onConsole(browser)
          for (const [button, verse] of [
            ['Next', 256],
            ['Previous', 255],
          ] as const) {
            browser.run(['click', `button[aria-label^="${button}:"]`])
            onOutput(browser)
            waitForOutput(browser, both(verse))
            onConsole(browser)
            expectFocusOnPresent(browser)
            browser.run(['press', 'Enter'])
            // A second step would land within a few frames; give it far longer.
            await delay(600)
            onOutput(browser)
            waitForOutput(browser, both(verse))
            onConsole(browser)
            expectSelection(browser, verse, 'on-air')
          }
        },
      },
      stepVerse(
        'Next with 2:255 on air carries the output to 2:256',
        (browser) => browser.run(['click', 'button[aria-label^="Next:"]']),
        256,
      ),
      selectOnly('Selecting 2:255 leaves /output on 2:256', 255, 256),
      {
        name: 'Space on a focused Previous steps again each time and never just presents the selection',
        run({ browser }) {
          onConsole(browser)
          browser.run(['focus', 'button[aria-label^="Previous:"]'])
          browser.run(['press', 'Space'])
          onOutput(browser)
          waitForOutput(browser, both(254))
          onConsole(browser)
          expectFocusOn(browser, 'Previous:')
          browser.run(['press', 'Space'])
          // Presenting instead of stepping would leave 2:254 selected and on air.
          onOutput(browser)
          waitForOutputTitle(browser, verseTitle(253))
          onConsole(browser)
          expectSelection(browser, 253, 'on-air')
          expectFocusOn(browser, 'Previous:')
        },
      },
      stepVerse(
        'Next with 2:253 on air carries the output back to 2:254',
        (browser) => browser.run(['click', 'button[aria-label^="Next:"]']),
        254,
      ),
      selectOnly('Selecting 2:255 leaves /output on 2:254', 255, 254),
      {
        name: 'A Prepared text edit on a slide that is off air stays out of the hall until Present, then shows',
        run({ browser, screenshot }) {
          const token = 'PREPARED-EDIT-CHECK'
          onConsole(browser)
          const note = String(
            browser.evaluate(
              `document.querySelector('[data-prepared-text-target]')?.parentElement?.textContent ?? ''`,
            ),
          )
          if (
            !note.includes('Not on air. The hall sees these edits when you present it')
          ) {
            throw new Error(`the panel should promise edits at Present, saw "${note}"`)
          }
          browser.run(['fill', '[data-prepared-text-editor]', token])
          screenshot('console-edit-pending')
          onOutput(browser)
          if (
            String(browser.evaluate(`document.body.innerText.includes('${token}')`)) ===
            'true'
          ) {
            throw new Error('the edit reached the hall before Present')
          }
          waitForOutput(browser, both(254))
          onConsole(browser)
          browser.run(['click', 'button[data-present-state="pending"]'])
          onOutput(browser)
          browser.run([
            'wait',
            '--fn',
            `document.body.innerText.includes('${token}') && document.querySelector('section[aria-label^="Live output"]')?.getAttribute('aria-label') === ${JSON.stringify(`Live output: ${verseTitle(255)}`)}`,
          ])
          screenshot('output-edited')
          onConsole(browser)
          expectSelection(browser, 255, 'on-air')
        },
      },
      ...createLibraryFlowSteps({
        dropFocus,
        onConsole,
        onOutput,
        readSelection,
        verseTitle,
      }),
      ...createQueueSteps({ onConsole, onOutput }),
      ...createTabSteps({ onConsole, onOutput }),
      ...createDuasSteps({ onConsole, onOutput }),
      ...createDuasNoticesKeySteps({ onConsole, onOutput }),
      ...createNoticesSteps({ onConsole, onOutput }),
      ...createNoticesReviewSteps({ onConsole, onOutput }),
      ...createRecitationSteps({ onConsole, onOutput }),
      ...createRecitationGuardSteps({ onConsole, onOutput }),
    ],
  }
}
