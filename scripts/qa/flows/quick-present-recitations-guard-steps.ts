import { setTimeout as delay } from 'node:timers/promises'

import type { Browser } from '../agent-browser'
import { openLibraryTab, readSelectionAndOnAir } from '../library-tabs-console'
import {
  presentFromSearch,
  readOnAirTitle,
  readOutputTitle,
  waitForOnAirTitle,
  waitForSelectedTitle,
} from '../operator-console'
import {
  recitationRow,
  recitationSetId,
  recitationSlideTitle,
  removeRecitationSet,
} from '../recitations-console'
import type { FlowStep } from '../run-flow'
import { loadWithSeededSet } from './quick-present-recitations-steps'
import type { Windows } from './quick-present-recitations-steps'

const verse = { query: '2:255', title: 'Al-Baqarah 2:255' }
const editor = `[data-library-editor="set:${recitationSetId}"]:not([hidden])`

/** Clicks a button of the open set editor by its visible name; throws when there is none. */
function clickEditorButton(browser: Browser, name: string) {
  const found = browser.evaluate(
    `(() => { const b = [...document.querySelectorAll('${editor} button')].find((n) => n.textContent.trim() === ${JSON.stringify(name)}); b?.click(); return b ? 'yes' : 'no' })()`,
  )

  if (found !== 'yes') {
    throw new Error(`the open editor has no "${name}" button`)
  }
}

const readEditorAlerts = (browser: Browser) =>
  String(
    browser.evaluate(
      `[...document.querySelectorAll('${editor} [role="alert"]')].map((n) => n.textContent.trim()).join(' | ')`,
    ),
  )

/**
 * Steps 66 to 68 of quick-present, from the #235 review: no way of stepping puts a set the
 * output cannot load on air (#182), Edit on a set that only this browser holds says what Save
 * does, and a set edited but not saved cannot go on air with words the hall does not hold.
 */
export function createRecitationGuardSteps(windows: Windows): FlowStep[] {
  const { onConsole, onOutput } = windows

  return [
    {
      name: 'With a verse on air and a set the output cannot load previewed, the right arrow and Next move the selection only, and the hall stays on the verse (#182)',
      async run({ browser, screenshot }) {
        loadWithSeededSet(browser, windows)
        openLibraryTab(browser, 'quran')
        presentFromSearch(browser, verse.query, verse.title)
        onOutput(browser)
        const outputBefore = readOutputTitle(browser)
        onConsole(browser)
        removeRecitationSet(browser)
        openLibraryTab(browser, 'recitations')
        browser.run(['click', recitationRow(1)])
        waitForSelectedTitle(browser, recitationSlideTitle(1))
        browser.run(['press', 'ArrowRight'])
        waitForSelectedTitle(browser, recitationSlideTitle(2))
        browser.run(['click', 'button[aria-label^="Next:"]'])
        waitForSelectedTitle(browser, recitationSlideTitle(3))
        browser.run(['press', 'ArrowLeft'])
        waitForSelectedTitle(browser, recitationSlideTitle(2))
        await delay(800)
        const reading = readSelectionAndOnAir(browser)
        const reason = String(
          browser.evaluate(
            `document.querySelector('[data-present-block]')?.textContent?.trim() ?? ''`,
          ),
        )
        screenshot('console-recitation-stepping-refused')
        onOutput(browser)
        const outputAfter = readOutputTitle(browser)
        onConsole(browser)
        if (readOnAirTitle(browser) !== verse.title || outputAfter !== outputBefore) {
          throw new Error(
            `stepping moved the hall onto a set the output cannot load: ${JSON.stringify({ reading, outputBefore, outputAfter })}`,
          )
        }
        if (!/cannot load this set/i.test(reason)) {
          throw new Error(
            `the status card does not say why the slide is not on air: "${reason}"`,
          )
        }
      },
    },
    {
      name: 'Edit on a set only this browser holds says so, names Save as a copy to the cloud, and refuses it with the reason cloud saves give',
      async run({ browser, screenshot }) {
        loadWithSeededSet(browser, windows)
        openLibraryTab(browser, 'recitations')
        browser.run(['click', 'button[aria-label^="Edit "]'])
        browser.run(['wait', editor])
        const text = String(
          browser.evaluate(`document.querySelector('${editor}').innerText`),
        )
        if (!/only in this browser/i.test(text) || !text.includes('Save copy to cloud')) {
          throw new Error(
            'the editor does not say where this set lives and what Save does',
          )
        }
        if (/\nSave set\n/.test(text)) {
          throw new Error(
            'the editor still offers Save set for a set that cannot be saved in place',
          )
        }
        clickEditorButton(browser, 'Save copy to cloud')
        await delay(400)
        const alerts = readEditorAlerts(browser)
        if (!/only in this browser/i.test(alerts)) {
          throw new Error(`Save did not refuse with a reason: "${alerts}"`)
        }
        screenshot('console-editor-browser-only')
        browser.run(['press', 'Escape'])
      },
    },
    {
      name: 'An unedited set presents from its editor, and the same set edited but not saved is refused with a reason and leaves the hall alone',
      async run({ browser, screenshot }) {
        loadWithSeededSet(browser, windows)
        openLibraryTab(browser, 'recitations')
        browser.run(['click', 'button[aria-label^="Edit "]'])
        browser.run(['wait', editor])
        clickEditorButton(browser, 'Present')
        waitForOnAirTitle(browser, recitationSlideTitle(1))
        onOutput(browser)
        const outputBefore = readOutputTitle(browser)
        onConsole(browser)
        const original = String(
          browser.evaluate(`document.querySelector('${editor} textarea').value`),
        )
        const edited = original.replace('Ya Fatima, ya Zahra', 'Ya Fatima, ya Zahraa')
        if (edited === original) {
          throw new Error(
            'the editor text does not hold the first line of the seeded set',
          )
        }
        browser.run(['fill', `${editor} textarea`, edited])
        clickEditorButton(browser, 'Present')
        await delay(500)
        const alerts = readEditorAlerts(browser)
        if (!/differs/i.test(alerts)) {
          throw new Error(
            `Present on an edited, unsaved set did not say why: "${alerts}"`,
          )
        }
        screenshot('console-editor-edited-refused')
        onOutput(browser)
        if (readOutputTitle(browser) !== outputBefore) {
          throw new Error('/output changed for an edited, unsaved set')
        }
        onConsole(browser)
        if (readOnAirTitle(browser) !== recitationSlideTitle(1)) {
          throw new Error('what is on air changed for an edited, unsaved set')
        }
        browser.run(['press', 'Escape'])
      },
    },
  ]
}
