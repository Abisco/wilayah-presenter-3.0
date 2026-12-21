import { describe, expect, it } from 'vitest'

import { textFitAtMaximum } from './text-fit'
import {
  getShowOnlyActions,
  getShowOnlyChange,
  getTextFitWarning,
} from './text-fit-warning'

const bothLanguages = { hasSourceText: true, hasTranslationText: true }

describe('getTextFitWarning', () => {
  it('stays quiet while the text fits at or above the floor', () => {
    expect(getTextFitWarning(textFitAtMaximum)).toBeNull()
    expect(getTextFitWarning({ kind: 'scaled', scale: 0.4 })).toBeNull()
  })

  it('warns when the text had to go under the floor', () => {
    expect(getTextFitWarning({ kind: 'below_floor', px: 10 })).toEqual({
      kind: 'below_floor',
      px: 10,
    })
  })

  it('warns, more severely, when nothing fits at the last-resort size', () => {
    expect(getTextFitWarning({ kind: 'overflow', px: 8 })).toEqual({
      kind: 'overflow',
      px: 8,
    })
  })
})

describe('getShowOnlyChange', () => {
  it('shows one language and hides the other', () => {
    expect(getShowOnlyChange('arabic')).toEqual({
      showArabic: true,
      showTranslation: false,
    })
    expect(getShowOnlyChange('translation')).toEqual({
      showArabic: false,
      showTranslation: true,
    })
  })
})

describe('getShowOnlyActions', () => {
  it('offers both actions while both languages are showing', () => {
    expect(
      getShowOnlyActions({
        display: { showArabic: true, showTranslation: true },
        ...bothLanguages,
      }),
    ).toEqual({ arabic: { disabled: false }, translation: { disabled: false } })
  })

  it('disables the action for the language that is already the only one showing', () => {
    expect(
      getShowOnlyActions({
        display: { showArabic: true, showTranslation: false },
        ...bothLanguages,
      }),
    ).toEqual({ arabic: { disabled: true }, translation: { disabled: false } })
  })

  it('disables an action when the slide has no text in that language', () => {
    expect(
      getShowOnlyActions({
        display: { showArabic: true, showTranslation: true },
        hasSourceText: true,
        hasTranslationText: false,
      }),
    ).toEqual({ arabic: { disabled: true }, translation: { disabled: true } })
  })
})
