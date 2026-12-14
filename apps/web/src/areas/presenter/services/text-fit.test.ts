import { createDuaKumaylFixtures, createQuranFullDataSet } from '@wilayah/data'
import { describe, expect, it } from 'vitest'

import quranJson from '../../../../public/data/quran-full-data.json?raw'

import {
  fitText,
  getFittedFontSize,
  textFitFloorPx,
  textFitLastResortPx,
  type TextFitElement,
  type TextFitResult,
  type TextFitStep,
} from './text-fit'

type Language = 'ar' | 'en'
type Look = 'lower-third' | 'full'
type LanguageMode = 'both' | 'arabic_only' | 'english_only'

interface Passage {
  name: string
  arabic: string
  english: string
}

interface Output {
  width: number
  height: number
}

interface Maxima {
  arabic: number
  english: number
}

const outputs: readonly Output[] = [
  { width: 640, height: 360 },
  { width: 1024, height: 576 },
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
  { width: 3840, height: 2160 },
]
const looks: readonly Look[] = ['lower-third', 'full']
const modes: readonly LanguageMode[] = ['both', 'arabic_only', 'english_only']
const maximaGrid: readonly Maxima[] = [
  { arabic: 46, english: 30 },
  { arabic: 72, english: 48 },
  { arabic: 120, english: 96 },
]
const quran = createQuranFullDataSet(JSON.parse(quranJson))
const longVerse = readVerse('2:282')
const shortVerse = readVerse('1:1')
const longDuaLine = readLongestDuaKumaylLine()
const passages = [longVerse, shortVerse, longDuaLine]

const glyphAdvanceEm: Record<Language, number> = { ar: 0.42, en: 0.52 }
const spaceAdvanceEm = 0.28
const lineHeightEm: Record<Language, number> = { ar: 1.25, en: 1.375 }
const paragraphGapPx = 12

describe('fitText invariants', () => {
  const scenarios = passages.flatMap((passage) =>
    outputs.flatMap((output) =>
      looks.flatMap((look) =>
        modes.flatMap((mode) =>
          maximaGrid.map((maxima) => ({ passage, output, look, mode, maxima })),
        ),
      ),
    ),
  )
  const runs = scenarios.map((scenario) => {
    const lines = createLines(scenario.passage, scenario.mode, scenario.maxima)
    const fits = createFitsOracle(lines, getTextBox(scenario.output, scenario.look))
    const result = fitText(
      lines.map((line) => line.element),
      fits,
    )

    return { ...scenario, lines, fits, result }
  })

  it('covers text at its maximum, shrunk text, text below the floor and overflow', () => {
    const kinds = new Set(runs.map(({ result }) => describeResult(result)))

    expect([...kinds].sort()).toEqual(['at_maximum', 'below_floor', 'overflow', 'shrunk'])
  })

  it('never renders text above the maximum the operator set', () => {
    for (const { lines, result } of runs) {
      for (const { element } of lines) {
        expect(getFittedFontSize(element, result)).toBeLessThanOrEqual(element.maxPx)
      }
    }
  })

  it('keeps every fitted result inside the text box', () => {
    for (const { fits, result } of runs) {
      if (result.kind !== 'overflow') {
        expect(fits(result)).toBe(true)
      }
    }
  })

  it('shrinks only as far as needed: one more px on any line overflows', () => {
    for (const { lines, fits, result } of runs) {
      if (result.kind !== 'scaled' || result.scale === 1) {
        continue
      }

      expect(fits(getNextLargerStep(lines, result))).toBe(false)
    }
  })

  it('holds the 12px floor unless the floor itself overflows, and then reports it', () => {
    for (const { lines, fits, result } of runs) {
      const atFloor: TextFitStep = { kind: 'below_floor', px: textFitFloorPx }

      if (result.kind === 'scaled') {
        for (const { element } of lines) {
          expect(getFittedFontSize(element, result)).toBeGreaterThanOrEqual(
            Math.min(textFitFloorPx, element.maxPx),
          )
        }
        continue
      }

      expect(fits(atFloor)).toBe(false)

      if (result.kind === 'overflow') {
        expect(result.px).toBe(textFitLastResortPx)
        expect(fits({ kind: 'below_floor', px: textFitLastResortPx })).toBe(false)
      }
    }
  })

  it('keeps 2:282 in a 1920x1080 lower third at or above the floor', () => {
    const run = runs.find(
      (candidate) =>
        candidate.passage === longVerse &&
        candidate.output.width === 1920 &&
        candidate.look === 'lower-third' &&
        candidate.mode === 'both' &&
        candidate.maxima.arabic === 46,
    )

    expect(run?.result.kind).toBe('scaled')
  })
})

describe('fitText response to the maximums', () => {
  const sweep = Array.from({ length: 54 }, (_, index) => 14 + index * 2)

  it.each(passages.flatMap((passage) => outputs.map((output) => ({ passage, output }))))(
    'is monotonic for $passage.name at $output.width px wide',
    ({ passage, output }) => {
      const box = getTextBox(output, 'lower-third')
      const arabicSweep = sweep.map((arabic) =>
        fitSizes(passage, 'both', { arabic, english: 30 }, box),
      )
      const englishSweep = sweep.map((english) =>
        fitSizes(passage, 'both', { arabic: 46, english }, box),
      )

      expect(isNonDecreasing(arabicSweep.map((sizes) => sizes.ar))).toBe(true)
      expect(isNonIncreasing(arabicSweep.map((sizes) => sizes.en))).toBe(true)
      expect(isNonDecreasing(englishSweep.map((sizes) => sizes.en))).toBe(true)
      expect(isNonIncreasing(englishSweep.map((sizes) => sizes.ar))).toBe(true)
    },
  )

  it('has no dead zone: a larger maximum shows larger text until the text fills the box', () => {
    const box = getTextBox({ width: 1920, height: 1080 }, 'lower-third')

    for (const arabic of sweep.slice(0, -1)) {
      const current = fitSizes(shortVerse, 'both', { arabic, english: 30 }, box)
      const raised = fitSizes(
        shortVerse,
        'both',
        { arabic: arabic + 2, english: 30 },
        box,
      )

      if (raised.result.kind === 'scaled' && raised.result.scale === 1) {
        expect(raised.ar).toBe(current.ar + 2)
      }
    }

    expect(fitSizes(shortVerse, 'both', { arabic: 100, english: 30 }, box).ar).toBe(100)
  })

  it('keeps English off the floor on a long verse while a larger size still fits', () => {
    const box = getTextBox({ width: 1920, height: 1080 }, 'full')
    const sizes = fitSizes(readVerse('33:33'), 'both', { arabic: 46, english: 30 }, box)

    expect(sizes.en).toBe(30)
  })

  it('gives a single visible language the whole box', () => {
    const box = getTextBox({ width: 1280, height: 720 }, 'lower-third')
    const both = fitSizes(longVerse, 'both', { arabic: 46, english: 30 }, box)
    const englishOnly = fitSizes(
      longVerse,
      'english_only',
      { arabic: 46, english: 30 },
      box,
    )

    expect(englishOnly.en).toBeGreaterThan(both.en)
  })
})

interface ModelLine {
  language: Language
  text: string
  element: TextFitElement
}

function createLines(passage: Passage, mode: LanguageMode, maxima: Maxima): ModelLine[] {
  const arabic: ModelLine = {
    language: 'ar',
    text: passage.arabic,
    element: { maxPx: maxima.arabic, floorPx: textFitFloorPx },
  }
  const english: ModelLine = {
    language: 'en',
    text: passage.english,
    element: { maxPx: maxima.english, floorPx: textFitFloorPx },
  }

  return mode === 'both'
    ? [arabic, english]
    : mode === 'arabic_only'
      ? [arabic]
      : [english]
}

function getTextBox(output: Output, look: Look): Output {
  if (look === 'lower-third') {
    return { width: output.width - 48, height: output.height * 0.28 - 34 }
  }

  return {
    width: output.width * 0.86 - 64,
    height: output.height - output.width * 0.14 - 56,
  }
}

function createFitsOracle(lines: readonly ModelLine[], box: Output) {
  return (step: TextFitStep): boolean => {
    const height = lines.reduce(
      (total, line, index) =>
        total +
        (index > 0 ? paragraphGapPx : 0) +
        layoutHeight(line, getFittedFontSize(line.element, step), box.width),
      0,
    )

    return height <= box.height
  }
}

function layoutHeight(line: ModelLine, px: number, width: number): number {
  const spaceWidth = spaceAdvanceEm * px
  let lineCount = 1
  let lineWidth = 0

  for (const word of line.text.split(/\s+/).filter(Boolean)) {
    const wordWidth = word.length * glyphAdvanceEm[line.language] * px

    if (wordWidth > width) {
      return Number.POSITIVE_INFINITY
    }

    const nextWidth = lineWidth === 0 ? wordWidth : lineWidth + spaceWidth + wordWidth

    if (nextWidth > width) {
      lineCount += 1
      lineWidth = wordWidth
    } else {
      lineWidth = nextWidth
    }
  }

  return lineCount * lineHeightEm[line.language] * px
}

function fitSizes(passage: Passage, mode: LanguageMode, maxima: Maxima, box: Output) {
  const lines = createLines(passage, mode, maxima)
  const result = fitText(
    lines.map((line) => line.element),
    createFitsOracle(lines, box),
  )
  const sizeOf = (language: Language) => {
    const line = lines.find((candidate) => candidate.language === language)

    return line ? getFittedFontSize(line.element, result) : 0
  }

  return { result, ar: sizeOf('ar'), en: sizeOf('en') }
}

function getNextLargerStep(
  lines: readonly ModelLine[],
  result: Extract<TextFitResult, { kind: 'scaled' }>,
): TextFitStep {
  const growthScales = lines
    .map(({ element }) => ({ element, px: getFittedFontSize(element, result) }))
    .filter(({ element, px }) => px < element.maxPx)
    .map(({ element, px }) => (px + 1) / element.maxPx)

  return { kind: 'scaled', scale: Math.min(...growthScales) }
}

function describeResult(result: TextFitResult): string {
  if (result.kind === 'scaled') {
    return result.scale === 1 ? 'at_maximum' : 'shrunk'
  }

  return result.kind
}

function isNonDecreasing(values: readonly number[]): boolean {
  return values.every((value, index) => index === 0 || value >= values[index - 1]!)
}

function isNonIncreasing(values: readonly number[]): boolean {
  return values.every((value, index) => index === 0 || value <= values[index - 1]!)
}

function readVerse(verseKey: string): Passage {
  const verse = quran.verses.find(
    (candidate) => candidate.reference.verseKey === verseKey,
  )

  if (!verse) {
    throw new Error(`Missing verse ${verseKey}`)
  }

  return {
    name: verseKey,
    arabic: verse.arabicText,
    english: verse.translations[0]?.text ?? '',
  }
}

function readLongestDuaKumaylLine(): Passage {
  const lines = createDuaKumaylFixtures().map((item) => ({
    name: item.id,
    arabic: item.passage.lines.map((line) => line.text).join(' '),
    english: item.passage.translations
      .flatMap((translation) => translation.lines)
      .map((line) => line.text)
      .join(' '),
  }))

  return lines.reduce((longest, line) =>
    line.arabic.length + line.english.length >
    longest.arabic.length + longest.english.length
      ? line
      : longest,
  )
}
