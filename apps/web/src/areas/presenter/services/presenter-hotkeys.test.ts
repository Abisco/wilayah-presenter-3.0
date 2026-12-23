import { describe, expect, it } from 'vitest'

import {
  applyPresenterHotkeyAction,
  createPresenterSessionState,
  defaultPresenterDisplaySettings,
  doesTargetChainUseEnter,
  getPresenterHotkeyAction,
  isImeComposition,
  presenterHotkeyHelpGroups,
} from './index'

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
    expect(getPresenterHotkeyAction({ key: 'b' })).toBe('toggle-blank')
    expect(getPresenterHotkeyAction({ key: 'B', code: 'KeyB' })).toBe('toggle-blank')
  })

  it('does not take Alt+digit for a bare-digit search, so tab keys and Quran search never collide', () => {
    expect(
      getPresenterHotkeyAction({ key: '2', code: 'Digit2', altKey: true }),
    ).toBeNull()
    expect(
      getPresenterHotkeyAction({ key: '™', code: 'Digit2', altKey: true }),
    ).toBeNull()
    expect(getPresenterHotkeyAction({ key: '2', code: 'Digit2' })).toBe('focus-search')
  })

  it('lists the Library tab keys in the shortcut help', () => {
    const tabs = presenterHotkeyHelpGroups.find((group) => group.title === 'Library tabs')

    expect(tabs?.items.map((item) => item.keys)).toEqual([
      ['Alt', '1'],
      ['Alt', '2'],
      ['Alt', '3'],
      ['Alt', '4'],
      ['Alt', '5'],
    ])
    expect(tabs?.items.map((item) => item.label.split(' tab')[0])).toEqual([
      'Quran',
      'Hadith',
      'Duas',
      'Notices',
      'Recitations',
    ])
  })

  it('reads B from the physical key on other keyboard layouts and ignores modified B', () => {
    expect(getPresenterHotkeyAction({ key: 'и', code: 'KeyB' })).toBe('toggle-blank')
    expect(getPresenterHotkeyAction({ key: 'b', ctrlKey: true })).toBeNull()
    expect(getPresenterHotkeyAction({ key: 'b', metaKey: true })).toBeNull()
    expect(getPresenterHotkeyAction({ key: 'b', altKey: true })).toBeNull()
    expect(getPresenterHotkeyAction({ key: 'b', shiftKey: true })).toBeNull()
  })

  it('ignores the auto-repeat of a held B but lets arrows keep repeating', () => {
    expect(getPresenterHotkeyAction({ key: 'b', repeat: false })).toBe('toggle-blank')
    expect(getPresenterHotkeyAction({ key: 'b', repeat: true })).toBeNull()
    expect(getPresenterHotkeyAction({ key: 'и', code: 'KeyB', repeat: true })).toBeNull()
    expect(getPresenterHotkeyAction({ key: 'ArrowRight', repeat: true })).toBe('next')
    expect(getPresenterHotkeyAction({ key: 'ArrowLeft', repeat: true })).toBe('previous')
  })

  it('presents the selection on Enter, outside controls that already use Enter', () => {
    expect(getPresenterHotkeyAction({ key: 'Enter' })).toBe('present-selection')
    expect(getPresenterHotkeyAction({ key: 'Enter', code: 'NumpadEnter' })).toBe(
      'present-selection',
    )
    expect(getPresenterHotkeyAction({ key: 'Enter', targetUsesEnter: true })).toBeNull()
    expect(getPresenterHotkeyAction({ key: 'Enter', repeat: true })).toBeNull()
    expect(getPresenterHotkeyAction({ key: 'Enter', targetTagName: 'input' })).toBeNull()
    expect(
      getPresenterHotkeyAction({ key: 'Enter', targetTagName: 'textarea' }),
    ).toBeNull()
    expect(
      getPresenterHotkeyAction({ key: 'Enter', targetIsContentEditable: true }),
    ).toBeNull()
  })

  it('never presents from the projector window, but keeps the other keys', () => {
    expect(getPresenterHotkeyAction({ key: 'Enter' }, 'output')).toBeNull()
    expect(getPresenterHotkeyAction({ key: 'Enter' }, 'console')).toBe(
      'present-selection',
    )
    expect(getPresenterHotkeyAction({ key: 'ArrowRight' }, 'output')).toBe('next')
    expect(getPresenterHotkeyAction({ key: 'b' }, 'output')).toBe('toggle-blank')
  })

  it('ignores keys that confirm or continue an input method composition', () => {
    expect(getPresenterHotkeyAction({ key: 'Enter', isComposing: true })).toBeNull()
    expect(getPresenterHotkeyAction({ key: 'Enter', keyCode: 229 })).toBeNull()
    expect(getPresenterHotkeyAction({ key: 'b', isComposing: true })).toBeNull()
    expect(isImeComposition({ isComposing: false, keyCode: 13 })).toBe(false)
    expect(isImeComposition({ keyCode: 229 })).toBe(true)
  })

  it('treats ancestry that uses Enter itself as a reason not to present', () => {
    const usesEnter = (...chain: Parameters<typeof doesTargetChainUseEnter>[0]) =>
      doesTargetChainUseEnter(chain)
    const roles = ['button', 'tab', 'option', 'menuitem', 'switch', 'checkbox', 'dialog']

    expect(usesEnter({ tagName: 'BUTTON' })).toBe(true)
    expect(usesEnter({ tagName: 'A', hasHref: true })).toBe(true)
    expect(usesEnter({ tagName: 'A', hasHref: false })).toBe(false)
    expect(usesEnter({ tagName: 'SUMMARY' })).toBe(true)
    expect(usesEnter({ tagName: 'DIALOG' })).toBe(true)
    expect(usesEnter({ tagName: 'DIV', ariaModal: 'true' })).toBe(true)
    for (const role of roles) {
      expect(usesEnter({ tagName: 'DIV', role })).toBe(true)
    }
    expect(usesEnter({ tagName: 'SPAN' }, { tagName: 'LI', role: 'option' })).toBe(true)
    expect(usesEnter({ tagName: 'DIV' }, { tagName: 'MAIN' })).toBe(false)
    expect(usesEnter({ tagName: 'DIV', role: 'region' })).toBe(false)
    expect(usesEnter()).toBe(false)
  })

  it('leaves modified Enter to the page', () => {
    for (const modifier of ['shiftKey', 'ctrlKey', 'metaKey', 'altKey'] as const) {
      expect(getPresenterHotkeyAction({ key: 'Enter', [modifier]: true })).toBeNull()
    }
  })

  it('ignores B while typing in a field', () => {
    for (const targetTagName of ['input', 'textarea', 'select']) {
      expect(getPresenterHotkeyAction({ key: 'b', targetTagName })).toBeNull()
    }
    expect(
      getPresenterHotkeyAction({ key: 'b', targetIsContentEditable: true }),
    ).toBeNull()
  })

  it('lists B in the shortcut help', () => {
    const keys = presenterHotkeyHelpGroups.flatMap((group) =>
      group.items.map((item) => item.keys.join('+')),
    )

    expect(keys).toContain('B')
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

  it('applies display actions to session state', () => {
    const state = createPresenterSessionState()

    const largerArabicState = applyPresenterHotkeyAction(state, 'arabic-size-up')
    const noTranslationState = applyPresenterHotkeyAction(
      largerArabicState,
      'toggle-translation',
    )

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
      applyPresenterHotkeyAction(arabicOnlyState, 'toggle-arabic').display,
    ).toMatchObject({
      showArabic: false,
      showTranslation: true,
    })
    expect(
      applyPresenterHotkeyAction(englishOnlyState, 'toggle-translation').display,
    ).toMatchObject({
      showArabic: true,
      showTranslation: false,
    })
  })
})
