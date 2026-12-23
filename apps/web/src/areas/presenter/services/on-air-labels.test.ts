import { describe, expect, it } from 'vitest'

import {
  getOnAirDetail,
  getOnAirTitle,
  getPresentBlock,
  getSelectedTitle,
  quranNotLoadedPresentBlock,
} from './on-air-labels'

const live = { contentId: 'quran:2:255', startedAt: 1 } as never

describe('titles for content that has not loaded', () => {
  it('says Loading while the library loads', () => {
    expect(getSelectedTitle(null, false)).toBe('Loading')
    expect(getOnAirTitle({ blanked: false, live, liveContent: null })).toBe('Loading')
  })

  it('says Not loaded once the library failed, rather than Loading forever', () => {
    expect(getSelectedTitle(null, true)).toBe('Not loaded')
    expect(
      getOnAirTitle({ blanked: false, contentFailed: true, live, liveContent: null }),
    ).toBe('Not loaded')
  })

  it('says the text failed instead of "still loading" for the on-air detail', () => {
    const input = { blanked: false, live, liveContent: null }

    expect(getOnAirDetail(input)).toBe('Content is still loading')
    expect(getOnAirDetail({ ...input, contentFailed: true })).toContain('failed to load')
  })

  it('keeps nothing-yet when nothing is on air', () => {
    expect(
      getOnAirTitle({
        blanked: false,
        contentFailed: true,
        live: null,
        liveContent: null,
      }),
    ).toBe('Nothing yet')
  })
})

describe('when Present has nothing it can put on air', () => {
  const item = { id: 'quran:2:255' } as never

  it('blocks a Quran slide whose text failed to load', () => {
    expect(getPresentBlock('quran:2:255', null, true)).toBe(quranNotLoadedPresentBlock)
  })

  it('does not block while the text is still loading, once it loaded, or for other content', () => {
    expect(getPresentBlock('quran:2:255', null, false)).toBeNull()
    expect(getPresentBlock('quran:2:255', item, true)).toBeNull()
    expect(getPresentBlock('hadith:1', null, true)).toBeNull()
    expect(getPresentBlock(null, null, true)).toBeNull()
  })

  it('blocks a set the output cannot load, with the reason it was given', () => {
    expect(getPresentBlock('deck:a:slide:01', item, false, 'Cannot load')).toBe(
      'Cannot load',
    )
    expect(getPresentBlock('deck:a:slide:01', item, false, null)).toBeNull()
  })
})
