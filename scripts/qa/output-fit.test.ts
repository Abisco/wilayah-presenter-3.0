import { describe, expect, it } from 'vitest'

import { findFitProblems, type OutputMeasurement } from './output-fit'

const frame = { left: 0, top: 0, right: 1280, bottom: 720 }

function lowerThird(englishBottom: number, englishFontPx = 18): OutputMeasurement {
  return {
    viewport: { width: 1280, height: 720 },
    page: { scrollWidth: 1280, scrollHeight: 720 },
    stage: frame,
    layout: 'lower-third',
    title: 'Al-Baqarah 2:282',
    blocks: [
      {
        kind: 'ar',
        text: 'يَا أَيُّهَا',
        fontPx: 24,
        box: { left: 24, top: 530, right: 1256, bottom: 600 },
        visibleBox: frame,
      },
      {
        kind: 'en',
        text: 'O you who have faith',
        fontPx: englishFontPx,
        box: { left: 24, top: 610, right: 1256, bottom: englishBottom },
        visibleBox: frame,
      },
      {
        kind: 'footer',
        text: 'Al-Baqarah',
        fontPx: 10,
        box: { left: 24, top: 700, right: 1256, bottom: 715 },
        visibleBox: frame,
      },
    ],
  }
}

describe('findFitProblems', () => {
  it('passes text that fits the frame above the footer', () => {
    expect(findFitProblems(lowerThird(690))).toEqual([])
  })

  it('reports text running past the bottom of the frame and into the footer', () => {
    expect(findFitProblems(lowerThird(754))).toEqual([
      {
        kind: 'clipped',
        block: 'en',
        side: 'bottom',
        overflowPx: 34,
        text: 'O you who have faith',
      },
      { kind: 'overlap', blocks: ['en', 'footer'], overlapPx: 15 },
    ])
  })

  it('reports text shrunk below the readable floor but not the small footer', () => {
    expect(findFitProblems(lowerThird(690, 11))).toEqual([
      { kind: 'below_min_font', block: 'en', fontPx: 11, minFontPx: 12 },
    ])
    expect(findFitProblems(lowerThird(690, 11), 10)).toEqual([])
  })

  it('reports a page that scrolls', () => {
    const measurement = {
      ...lowerThird(690),
      page: { scrollWidth: 1280, scrollHeight: 900 },
    }
    expect(findFitProblems(measurement)).toEqual([
      { kind: 'page_scroll', axis: 'y', overflowPx: 180 },
    ])
  })

  it('reports a missing live output and an empty one', () => {
    expect(findFitProblems({ ...lowerThird(690), stage: null })).toEqual([
      { kind: 'no_live_output' },
    ])
    expect(findFitProblems({ ...lowerThird(690), blocks: [] })).toEqual([
      { kind: 'no_text' },
    ])
  })
})
