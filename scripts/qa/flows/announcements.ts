import { setTimeout as delay } from 'node:timers/promises'

import type { Browser } from '../agent-browser'
import {
  librarySlide,
  openConsole,
  openOutputWindow,
  setViewport,
  waitForOnAirTitle,
  waitForOutputTitle,
  waitForSelectedTitle,
} from '../operator-console'
import { openLibraryTab } from '../library-tabs-console'
import { clickEditor, fillEditor, readEditor } from '../notices-console'
import { checkOutputFit } from '../output-fit'
import { newSetButton } from '../recitations-console'
import type { Flow } from '../run-flow'

const verse = 'Al-Fatihah 1:1'
const notice = { body: 'Please move cars from the side road.', title: 'Parking notice' }
const setEditor = '[data-library-editor="set:new"]:not([hidden])'
const pastedSet = '[Verse 1]\nYa Hussain\nTranslation: O Hussain'

export function createAnnouncementsFlow(): Flow {
  let consoleTab = ''
  let outputTab = ''
  let earlierLayout: string | null = null

  const onConsole = (browser: Browser) => {
    browser.run(['tab', consoleTab])
    setViewport(browser, 1440, 900)
  }
  const onOutput = (browser: Browser) => {
    browser.run(['tab', outputTab])
    setViewport(browser, 1920, 1080)
  }

  return {
    title:
      'Announcements: write a notice in the Notices tab, put it on /output, return to the earlier slide, and keep the notice and set drafts',
    steps: [
      {
        name: 'Console opens, Present opens /output, and the live item and its layout are noted',
        async run({ browser, baseUrl }) {
          consoleTab = await openConsole(browser, baseUrl)
          outputTab = await openOutputWindow(browser)
          waitForOutputTitle(browser, verse)
          earlierLayout = (await checkOutputFit(browser)).layout

          if (!earlierLayout) {
            throw new Error('the live output has no data-layout to compare against')
          }
        },
      },
      {
        name: 'The Notices tab takes a notice, and Present now puts it on /output in its own layout, fitting',
        async run({ browser, screenshot }) {
          onConsole(browser)
          openLibraryTab(browser, 'notices')
          fillEditor(browser, 'title', notice.title)
          fillEditor(browser, 'textarea', notice.body)
          clickEditor(browser, 'present')
          waitForOnAirTitle(browser, notice.title)
          screenshot('console-notice-on-air')
          onOutput(browser)
          waitForOutputTitle(browser, notice.title)
          const fit = await checkOutputFit(browser)
          screenshot('output-notice')

          if (fit.problems.length > 0) {
            throw new Error(`the notice does not fit: ${JSON.stringify(fit.problems)}`)
          }
          if (fit.layout === earlierLayout) {
            throw new Error(`the notice kept the earlier layout "${earlierLayout}"`)
          }
        },
      },
      {
        name: 'Presenting the earlier slide again restores its item and layout, and the notice draft is still in the Notices tab',
        async run({ browser, screenshot }) {
          onConsole(browser)
          openLibraryTab(browser, 'quran')
          browser.run(['wait', `${librarySlide(verse)}`])
          browser.run(['click', librarySlide(verse)])
          waitForSelectedTitle(browser, verse)
          browser.run(['click', 'button[data-present-state="pending"]'])
          waitForOnAirTitle(browser, verse)
          onOutput(browser)
          waitForOutputTitle(browser, verse)
          const fit = await checkOutputFit(browser)
          screenshot('output-returned')

          if (fit.layout !== earlierLayout) {
            throw new Error(
              `returning left layout "${fit.layout}", not "${earlierLayout}"`,
            )
          }

          onConsole(browser)
          openLibraryTab(browser, 'notices')
          const draft = readEditor(browser).title

          if (draft !== notice.title) {
            throw new Error(`the notice draft was cleared: "${draft}"`)
          }
        },
      },
      {
        name: 'New set keeps a pasted set across closing, and neither editor clears without its own button',
        async run({ browser, screenshot }) {
          onConsole(browser)
          openLibraryTab(browser, 'recitations')
          browser.run(['click', newSetButton])
          browser.run(['wait', setEditor])
          browser.run(['fill', `${setEditor} textarea`, pastedSet])
          browser.run(['press', 'Escape'])
          await delay(300)
          browser.run(['click', newSetButton])
          browser.run(['wait', setEditor])
          const kept = String(
            browser.evaluate(`document.querySelector('${setEditor} textarea').value`),
          )

          if (kept !== pastedSet) {
            throw new Error(`the New set draft was cleared: "${kept}"`)
          }

          screenshot('console-new-set-kept')
          browser.run(['press', 'Escape'])
        },
      },
    ],
  }
}
