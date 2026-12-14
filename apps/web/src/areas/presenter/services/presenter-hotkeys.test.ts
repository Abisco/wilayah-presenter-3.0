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
    expect(largerArabicState.display.arabicMaxFontSize).toBe(48)
    expect(largerArabicState.display.translationMaxFontSize).toBe(30)
    expect(noTranslationState.display.showTranslation).toBe(false)
  })

  it('steps each language maximum by 2px, as in v2, within 14px to 120px', () => {
    const apply = (
      display: Partial<typeof defaultPresenterDisplaySettings>,
      action: Parameters<typeof applyPresenterHotkeyAction>[1],
    ) =>
      applyPresenterHotkeyAction(
        createPresenterSessionState({
          display: { ...defaultPresenterDisplaySettings, ...display },
        }),
        action,
        navigation,
      ).display

    expect(apply({}, 'arabic-size-down').arabicMaxFontSize).toBe(44)
    expect(apply({}, 'translation-size-up').translationMaxFontSize).toBe(32)
    expect(apply({}, 'translation-size-down').translationMaxFontSize).toBe(28)
    expect(apply({ arabicMaxFontSize: 120 }, 'arabic-size-up').arabicMaxFontSize).toBe(
      120,
    )
    expect(
      apply({ translationMaxFontSize: 14 }, 'translation-size-down')
        .translationMaxFontSize,
    ).toBe(14)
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
