import { checkConsoleFitWarning } from '../console-fit-warning'
import {
  openConsole,
  openOutputWindow,
  presentFromSearch,
  setViewport,
  waitForOutputTitle,
} from '../operator-console'
import { checkOutputFit } from '../output-fit'
import { openLibraryTab } from '../library-tabs-console'
import type { Flow, FlowStep } from '../run-flow'

type LongText = {
  slug: string
  query: string
  title: string
  tab: 'quran' | 'hadith'
}

const outputSizes: [number, number][] = [
  [1920, 1080],
  [1280, 720],
  [1024, 768],
]

const longTexts: LongText[] = [
  { slug: 'verse-2-282', query: '2:282', tab: 'quran', title: 'Al-Baqarah 2:282' },
  {
    slug: 'hadith-kafi-2-1-4',
    query: 'Hadith 4, Book 2',
    tab: 'hadith',
    title: 'Al-Kafi - Hadith 4, Book 2, Chapter 1',
  },
]

export function createLongTextFitFlow(): Flow {
  let consoleTab = ''
  let outputTab = ''

  const presentStep = ({ query, tab, title }: LongText): FlowStep => ({
    name: `Present "${title}" from console search`,
    run({ browser }) {
      browser.run(['tab', consoleTab])
      openLibraryTab(browser, tab)
      presentFromSearch(browser, query, title)
      browser.run(['tab', outputTab])
      waitForOutputTitle(browser, title)
    },
  })

  const fitStep = (
    { slug, title }: LongText,
    [width, height]: [number, number],
  ): FlowStep => ({
    name: `"${title}" fits ${width}x${height} output with no clipping or overlap, and any text under 12px flagged in the console with Show only actions`,
    isIndependentCheck: true,
    async run({ browser, screenshot }) {
      setViewport(browser, width, height)
      const fit = await checkOutputFit(browser)
      screenshot(`${slug}-${width}x${height}`)
      const blocking = fit.problems.filter((problem) => problem.kind !== 'below_min_font')
      if (blocking.length > 0) {
        throw new Error(
          `font px ${JSON.stringify(fit.fontPx)}, problems ${JSON.stringify(fit.problems)}`,
        )
      }
      if (fit.problems.length === 0) return

      browser.run(['tab', consoleTab])
      const { warning, problems } = await checkConsoleFitWarning(browser)
      screenshot(`${slug}-${width}x${height}-console`)
      browser.run(['tab', outputTab])
      if (problems.length > 0) {
        throw new Error(
          `font px ${JSON.stringify(fit.fontPx)} is under 12px but ${problems.join('; ')}; console ${JSON.stringify(warning)}`,
        )
      }
    },
  })

  return {
    title: 'Long verse and hadith auto-fit at projector, OBS and 4:3 output sizes',
    steps: [
      {
        name: 'Console opens and Present opens /output in a second window',
        async run({ browser, baseUrl }) {
          consoleTab = await openConsole(browser, baseUrl)
          outputTab = await openOutputWindow(browser)
        },
      },
      ...longTexts.flatMap((text) => [
        presentStep(text),
        ...outputSizes.map((size) => fitStep(text, size)),
      ]),
    ],
  }
}
