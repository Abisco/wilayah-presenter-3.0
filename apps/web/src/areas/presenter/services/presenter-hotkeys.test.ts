import { describe, expect, it } from 'vitest'

import {
  addQueueEntry,
  applyPresenterHotkeyAction,
  createPresenterSessionState,
  defaultPresenterDisplaySettings,
  getPresenterHotkeyAction,
  selectQueueIndex,
} from './index'
import type { PresenterQueueEntry } from './index'

const firstEntry: PresenterQueueEntry = {
  id: 'queue:first',
  contentId: 'quran:1:1',
  contentKind: 'quran_verse',
  title: 'Al-Fatihah 1:1',
}

const secondEntry: PresenterQueueEntry = {
  id: 'queue:second',
  contentId: 'quran:17:80',
  contentKind: 'quran_verse',
  title: 'Al-Isra 17:80',
}

const navigation = {
  getNextContentId: () => 'quran:1:2',
  getPreviousContentId: () => 'quran:1:1',
}

describe('presenter hotkeys', () => {
  it('maps v2 hotkeys to actions', () => {
    expect(getPresenterHotkeyAction({ key: 'ArrowRight' })).toBe('next')
    expect(getPresenterHotkeyAction({ key: 'ArrowLeft' })).toBe('previous')
    expect(getPresenterHotkeyAction({ key: 'q', altKey: true })).toBe('source-balance-up')
    expect(getPresenterHotkeyAction({ key: 'w', altKey: true })).toBe(
      'source-balance-down',
    )
    expect(getPresenterHotkeyAction({ key: 'e', altKey: true })).toBe('text-amount-up')
    expect(getPresenterHotkeyAction({ key: 'r', altKey: true })).toBe('text-amount-down')
    expect(getPresenterHotkeyAction({ key: 'q', shiftKey: true })).toBe('toggle-arabic')
    expect(getPresenterHotkeyAction({ key: 'e', shiftKey: true })).toBe(
      'toggle-translation',
    )
    expect(getPresenterHotkeyAction({ key: 'f' })).toBe('open-output')
    expect(getPresenterHotkeyAction({ key: '3' })).toBe('focus-search')
  })

  it('uses physical key codes when alt-key characters are localized by the OS', () => {
    expect(getPresenterHotkeyAction({ key: 'œ', code: 'KeyQ', altKey: true })).toBe(
      'source-balance-up',
    )
    expect(getPresenterHotkeyAction({ key: 'Dead', code: 'KeyE', altKey: true })).toBe(
      'text-amount-up',
    )
  })

  it('does not trigger while typing in editable controls', () => {
    expect(
      getPresenterHotkeyAction({
        key: 'ArrowRight',
        targetTagName: 'input',
      }),
    ).toBeNull()
    expect(
      getPresenterHotkeyAction({
        key: 'q',
        altKey: true,
        targetIsContentEditable: true,
      }),
    ).toBeNull()
  })

  it('applies navigation and display actions to session state', () => {
    const state = selectQueueIndex(
      addQueueEntry(
        addQueueEntry(createPresenterSessionState(), firstEntry),
        secondEntry,
      ),
      0,
    )

    const nextState = applyPresenterHotkeyAction(state, 'next', navigation)
    const moreArabicState = applyPresenterHotkeyAction(
      nextState,
      'source-balance-up',
      navigation,
    )
    const noTranslationState = applyPresenterHotkeyAction(
      moreArabicState,
      'toggle-translation',
      navigation,
    )

    expect(nextState.activeIndex).toBe(1)
    expect(moreArabicState.display.sourceTextSharePercent).toBe(
      state.display.sourceTextSharePercent + 5,
    )
    expect(noTranslationState.display.showTranslation).toBe(false)
  })

  it('clamps text-fit intent controls to safe renderer bounds', () => {
    const largeState = createPresenterSessionState({
      display: {
        ...defaultPresenterDisplaySettings,
        sourceTextSharePercent: 80,
        textFillPercent: 60,
      },
    })

    expect(
      applyPresenterHotkeyAction(largeState, 'source-balance-up', navigation).display
        .sourceTextSharePercent,
    ).toBe(80)
    expect(
      applyPresenterHotkeyAction(largeState, 'text-amount-down', navigation).display
        .textFillPercent,
    ).toBe(60)
  })

  it('keeps hotkey language toggles from hiding all slide languages', () => {
    const arabicOnlyState = createPresenterSessionState({
      display: {
        ...defaultPresenterDisplaySettings,
        showArabic: true,
        showTranslation: false,
      },
    })
    const englishOnlyState = createPresenterSessionState({
      display: {
        ...defaultPresenterDisplaySettings,
        showArabic: false,
        showTranslation: true,
      },
    })

    expect(
      applyPresenterHotkeyAction(arabicOnlyState, 'toggle-arabic', navigation).display,
    ).toMatchObject({
      showArabic: false,
      showTranslation: true,
    })
    expect(
      applyPresenterHotkeyAction(englishOnlyState, 'toggle-translation', navigation)
        .display,
    ).toMatchObject({
      showArabic: true,
      showTranslation: false,
    })
  })

  it('navigates Browse Mode without requiring playlist items', () => {
    expect(
      applyPresenterHotkeyAction(createPresenterSessionState(), 'next', navigation),
    ).toMatchObject({
      mode: 'source-browse',
      selectedContentId: 'quran:1:2',
    })
  })
})
