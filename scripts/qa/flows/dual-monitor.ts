import {
  expectGeometryUnmoved,
  expectStageUnmoved,
  openConsole,
  openOutputWindow,
  librarySlide,
  presentFromSearch,
  readConsoleGeometry,
  readOnAirTitle,
  readOutputTitle,
  readLeftColumnClipping,
  readPreviewCanvas,
  readStageRects,
  setViewport,
  simulateOutputViewport,
  waitForNewOnAirTitle,
  waitForOutputTitle,
} from '../operator-console'
import {
  addToQueue,
  clickQueueRow,
  clickStart,
  readQueueClipping,
  removeQueueRow,
} from '../queue-console'
import { openLibraryTab } from '../library-tabs-console'
import { clickEditor, clickMode } from '../notices-console'
import { newSetButton } from '../recitations-console'
import type { Flow } from '../run-flow'
import { createRecitationsGeometryStep } from './dual-monitor-recitations-step'
import { createTabGeometryStep } from './dual-monitor-tab-steps'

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

const otherTileLabelPrefix = `(() => {
  const tile = document.querySelector('[data-library-slide-list] button[data-library-slide-id]:not([aria-current])')
  return tile ? tile.getAttribute('aria-label').match(/^Show .+?\\.(?= |$)/)[0] : ''
})()`

const outputSizes: [string, number, number][] = [
  ['16:9', 1920, 1080],
  ['16:10', 1920, 1200],
  ['4:3', 1024, 768],
]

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
          // The on-air line, not the preview: the preview follows the selection.
          firstTitle = readOnAirTitle(browser)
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
          const outputTitle = readOutputTitle(browser)
          if (outputTitle !== firstTitle) {
            throw new Error(
              `console says "${firstTitle}" is on air, output shows "${outputTitle}"`,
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
          const nextTitle = waitForNewOnAirTitle(browser, firstTitle)
          screenshot('console-after-next')
          browser.run(['tab', outputTab])
          setViewport(browser, 1920, 1080)
          waitForOutputTitle(browser, nextTitle)
          screenshot('output-after-next')
        },
      },
      {
        name: 'The console stage does not move when the selection differs from what is on air',
        run({ browser, screenshot }) {
          browser.run(['tab', consoleTab])
          setViewport(browser, 1440, 900)
          const onAir = readStageRects(browser)
          browser.run(['click', librarySlide('Al-Fatihah 1:3')])
          browser.run(['wait', '[data-selection-state="pending"]'])
          screenshot('console-selection-differs')
          expectStageUnmoved(
            onAir,
            readStageRects(browser),
            'when the selection stopped being what is on air',
          )
        },
      },
      {
        name: 'The console stage does not move or resize for a 16:9, 16:10 or 4:3 output window',
        run({ browser, screenshot }) {
          browser.run(['tab', consoleTab])
          setViewport(browser, 1440, 900)
          simulateOutputViewport(browser, 1920, 1080)
          const baseline = readStageRects(browser)
          for (const [name, width, height] of outputSizes) {
            simulateOutputViewport(browser, width, height)
            const { canvas, slot } = readPreviewCanvas(browser)
            const drawn = (canvas[0] ?? 0) / (canvas[1] ?? 1)
            if (
              Math.abs(drawn - width / height) > 0.03 ||
              (canvas[0] ?? 0) > (slot[0] ?? 0) + 1 ||
              (canvas[1] ?? 0) > (slot[1] ?? 0) + 1
            ) {
              throw new Error(
                `a ${name} output should be letterboxed inside the ${slot.join('x')} slot, drawn ${canvas.join('x')}`,
              )
            }
            screenshot(`console-${name.replace(':', 'x')}`)
            expectStageUnmoved(baseline, readStageRects(browser), `for a ${name} output`)
          }
          simulateOutputViewport(browser, 1920, 1080)
        },
      },
      {
        name: 'The console stage does not move when the text-size warning appears or goes',
        run({ browser, screenshot }) {
          browser.run(['tab', consoleTab])
          setViewport(browser, 1440, 900)
          simulateOutputViewport(browser, 1024, 768)
          const idle = readStageRects(browser)
          presentFromSearch(browser, '2:282', 'Al-Baqarah 2:282')
          try {
            browser.run(['wait', '[data-text-fit-warning]'])
          } catch {
            throw new Error(
              '2:282 in a 1024x768 output should raise the text-size warning',
            )
          }
          screenshot('console-warning')
          expectStageUnmoved(idle, readStageRects(browser), 'when the warning appeared')
          presentFromSearch(browser, '1:1', 'Al-Fatihah 1:1')
          browser.run(['wait', '[data-text-fit-warning-idle]'])
          expectStageUnmoved(idle, readStageRects(browser), 'when the warning went')
          simulateOutputViewport(browser, 1920, 1080)
        },
      },
      {
        name: 'The left column clips nothing in the Library, the set form and the Notices tab with every section open, at 1280, 1440, 1024 and 390',
        run({ browser, screenshot }) {
          browser.run(['tab', consoleTab])
          for (const [width, height] of [
            [1280, 720],
            [1440, 900],
            [1024, 768],
            [390, 844],
          ] as const) {
            setViewport(browser, width, height)
            const library = readLeftColumnClipping(browser)
            screenshot(`console-library-${width}`)
            if (library.length > 0) {
              throw new Error(`at ${width}px the Library clips: ${library.join('; ')}`)
            }
            const openSections = `[...document.querySelectorAll('summary')].filter((s) => /more options|details/i.test(s.textContent) && !s.parentElement.open).forEach((s) => s.click())`
            // New set sits in the Recitations tab's header.
            openLibraryTab(browser, 'recitations')
            browser.run(['click', newSetButton])
            browser.run(['wait', '[data-library-editor="set:new"]:not([hidden])'])
            browser.evaluate(openSections)
            const sets = readLeftColumnClipping(browser)
            screenshot(`console-left-column-${width}-set-builder`)
            if (sets.length > 0) {
              throw new Error(`at ${width}px the set builder clips: ${sets.join('; ')}`)
            }
            // The set editor hides the tab strip, so the same button closes it first. The
            // announcement form lives in the Library's Notices tab.
            browser.run(['click', newSetButton])
            openLibraryTab(browser, 'notices')
            browser.evaluate(openSections)
            for (const mode of ['Text', 'Timer'] as const) {
              clickMode(browser, mode)
              const clipped = readLeftColumnClipping(browser)
              screenshot(`console-left-column-${width}-${mode.toLowerCase()}`)
              if (clipped.length > 0) {
                throw new Error(
                  `at ${width}px the left column clips (${mode} mode): ${clipped.join('; ')}`,
                )
              }
            }
          }
          // The console remembers its tab across reloads; later steps start on the Quran.
          openLibraryTab(browser, 'quran')
          setViewport(browser, 1440, 900)
        },
      },
      {
        name: 'A real click on Next or a Library row moves no slot and no scroll container, at 1024x768 and 1440x600',
        async run({ browser, baseUrl, screenshot }) {
          browser.run(['tab', consoleTab])
          for (const [width, height] of [
            [1024, 768],
            [1440, 600],
          ] as const) {
            setViewport(browser, width, height)
            simulateOutputViewport(browser, 1920, 1080)
            for (const target of ['load', 'Next', 'a tile']) {
              // Every case starts from a fresh load, where nothing has been scrolled.
              try {
                browser.run(['open', `${baseUrl}/`])
              } catch (error) {
                if (!String(error).includes('waiting for load state')) throw error
              }
              browser.run(['wait', '[data-console-status-row]'])
              await new Promise((resolve) => setTimeout(resolve, 900))
              const loaded = readConsoleGeometry(browser)
              const untouched = Object.keys(loaded.scroll).filter(
                (key) => loaded.scroll[key] !== 0,
              )
              if (untouched.length > 0) {
                throw new Error(
                  `loading at ${width}x${height} scrolled ${untouched.join(', ')}`,
                )
              }
              if (target === 'load') continue
              const label =
                target === 'Next'
                  ? 'button[aria-label^="Next:"]'
                  : `button[aria-label^="${String(browser.evaluate(otherTileLabelPrefix))}"]`
              // The tile can sit below the fold, so the operator scrolls to it first.
              const baseline =
                target === 'Next'
                  ? loaded
                  : (browser.run(['scrollintoview', label]), readConsoleGeometry(browser))
              browser.run(['click', label])
              // The strip centres the current tile with a smooth scroll of its own.
              await new Promise((resolve) => setTimeout(resolve, 900))
              screenshot(
                `console-click-${width}x${height}-${target === 'Next' ? 'next' : 'tile'}`,
              )
              expectGeometryUnmoved(
                baseline,
                readConsoleGeometry(browser),
                `after a real click on ${target} at ${width}x${height}`,
              )
            }
          }
          setViewport(browser, 1440, 900)
        },
      },
      {
        name: 'A real click on Add, Start, a Queue row or Remove moves no slot and no scroll container, and the Queue clips nothing, at 1440x900, 1280x720, 1024x768, 1440x600 and 390x844',
        async run({ browser, baseUrl, screenshot }) {
          browser.run(['tab', consoleTab])
          for (const [width, height] of [
            [1440, 900],
            [1280, 720],
            [1024, 768],
            [1440, 600],
            [390, 844],
          ] as const) {
            setViewport(browser, width, height)
            simulateOutputViewport(browser, 1920, 1080)
            try {
              browser.run(['open', `${baseUrl}/`])
            } catch (error) {
              if (!String(error).includes('waiting for load state')) throw error
            }
            browser.run(['wait', '[data-console-status-row]'])
            await new Promise((resolve) => setTimeout(resolve, 900))
            // The Queue sits below the fold at narrow widths, so the operator scrolls to it.
            addToQueue(browser, '2:255', 'quran:2:255')
            addToQueue(browser, '2:260', 'quran:2:260')
            browser.run(['scrollintoview', 'button[data-queue-start]'])
            const clipped = readQueueClipping(browser)
            if (clipped.length > 0) {
              throw new Error(
                `the Queue clips at ${width}x${height}: ${clipped.join('; ')}`,
              )
            }
            const clicks: [string, () => void][] = [
              ['Start', () => clickStart(browser)],
              ['a Queue row', () => clickQueueRow(browser, 2)],
              ['Remove', () => removeQueueRow(browser, 'Al-Baqarah 2:260')],
            ]
            for (const [target, click] of clicks) {
              const baseline = readConsoleGeometry(browser)
              click()
              await new Promise((resolve) => setTimeout(resolve, 900))
              screenshot(
                `console-queue-${width}x${height}-${target.replace(/\W+/g, '-')}`,
              )
              expectGeometryUnmoved(
                baseline,
                readConsoleGeometry(browser),
                `after a real click on ${target} at ${width}x${height}`,
              )
            }
            removeQueueRow(browser, 'Al-Baqarah 2:255')
          }
          setViewport(browser, 1440, 900)
        },
      },
      {
        name: 'Add to Queue and Present now sit apart and do not move for 600ms after typing in the Notices tab, at 1440x900, 1280x720, 1024x768 and 390x844',
        async run({ browser, baseUrl, screenshot }) {
          browser.run(['tab', consoleTab])
          const readActions = () =>
            String(
              browser.evaluate(
                `JSON.stringify(Object.fromEntries([...document.querySelectorAll('[data-custom-content-action]')].map((b) => { const r = b.getBoundingClientRect(); return [b.dataset.customContentAction, [Math.round(r.top), Math.round(r.left), Math.round(r.bottom)]] })))`,
              ),
            )
          for (const [width, height] of [
            [1440, 900],
            [1280, 720],
            [1024, 768],
            [390, 844],
          ] as const) {
            setViewport(browser, width, height)
            try {
              browser.run(['open', `${baseUrl}/`])
            } catch (error) {
              if (!String(error).includes('waiting for load state')) throw error
            }
            browser.run(['wait', '[data-console-status-row]'])
            openLibraryTab(browser, 'notices')
            // An unsent draft from an earlier step comes back after a reload, as it should.
            clickEditor(browser, 'clear')
            await new Promise((resolve) => setTimeout(resolve, 900))
            browser.run(['fill', 'input[placeholder="Parking notice"]', 'Hall notice'])
            browser.run(['type', '#custom-content-primary-text', 'Doors open at seven'])
            // Focus may scroll the field into view once, at typing time; nothing after that.
            await new Promise((resolve) => setTimeout(resolve, 150))
            const baseline = readActions()
            await new Promise((resolve) => setTimeout(resolve, 600))
            const later = readActions()
            screenshot(`console-announcement-actions-${width}x${height}`)
            if (baseline !== later) {
              throw new Error(
                `at ${width}x${height} the form moved after typing: ${baseline} then ${later}`,
              )
            }
            const rects = JSON.parse(later) as Record<string, number[]>
            const gap = Math.abs((rects.present?.[0] ?? 0) - (rects.add?.[2] ?? 0))
            if (!rects.add || !rects.present || gap < 40) {
              throw new Error(
                `at ${width}x${height} Add to Queue and Present now are ${gap}px apart (${later})`,
              )
            }
          }
          openLibraryTab(browser, 'quran')
          setViewport(browser, 1440, 900)
        },
      },
      createTabGeometryStep({ getConsoleTab: () => consoleTab }),
      createRecitationsGeometryStep({ getConsoleTab: () => consoleTab }),
    ],
  }
}
