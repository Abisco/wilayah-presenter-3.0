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
    expect(getPresenterHotkeyAction({ key: 'q', altKey: true })).toBe('arabic-size-up')
    expect(getPresenterHotkeyAction({ key: 'w', altKey: true })).toBe('arabic-size-down')
    expect(getPresenterHotkeyAction({ key: 'e', altKey: true })).toBe(
      'translation-size-up',
    )
    expect(getPresenterHotkeyAction({ key: 'r', altKey: true })).toBe(
      'translation-size-down',
    )
    expect(getPresenterHotkeyAction({ key: 'q', shiftKey: true })).toBe('toggle-arabic')
    expect(getPresenterHotkeyAction({ key: 'e', shiftKey: true })).toBe(
      'toggle-translation',
    )
    expect(getPresenterHotkeyAction({ key: 'f' })).toBe('open-output')
    expect(getPresenterHotkeyAction({ key: '3' })).toBe('focus-search')
  })

  it('uses physical key codes when alt-key characters are localized by the OS', () => {
    expect(getPresenterHotkeyAction({ key: 'œ', code: 'KeyQ', altKey: true })).toBe(
      'arabic-size-up',
    )
    expect(getPresenterHotkeyAction({ key: 'Dead', code: 'KeyE', altKey: true })).toBe(
      'translation-size-up',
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
    const largerArabicState = applyPresenterHotkeyAction(
      nextState,
      'arabic-size-up',
      navigation,
    )
    const noTranslationState = applyPresenterHotkeyAction(
      largerArabicState,
      'toggle-translation',
      navigation,
    )

    expect(nextState.activeIndex).toBe(1)
    expect(largerArabicState.display.arabicFontSize).toBe(
      state.display.arabicFontSize + 2,
    )
    expect(noTranslationState.display.showTranslation).toBe(false)
  })

  it('clamps font sizes to safe renderer bounds', () => {
    const largeState = createPresenterSessionState({
      display: {
        ...defaultPresenterDisplaySettings,
        arabicFontSize: 100,
        translationFontSize: 2,
      },
    })

    expect(
      applyPresenterHotkeyAction(largeState, 'arabic-size-up', navigation).display
        .arabicFontSize,
    ).toBe(88)
    expect(
      applyPresenterHotkeyAction(largeState, 'translation-size-down', navigation).display
        .translationFontSize,
    ).toBe(18)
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
