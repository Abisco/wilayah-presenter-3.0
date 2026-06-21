import {
  goToNextPresenterItem,
  goToPreviousPresenterItem,
  updatePresenterDisplaySettings,
} from './presenter-state'
import type { PresenterSessionState, PresenterSourceNavigation } from './presenter-state'

export type PresenterHotkeyAction =
  | 'next'
  | 'previous'
  | 'arabic-size-up'
  | 'arabic-size-down'
  | 'translation-size-up'
  | 'translation-size-down'
  | 'toggle-arabic'
  | 'toggle-translation'
  | 'open-output'
  | 'focus-search'

export interface PresenterKeyboardDescriptor {
  key: string
  altKey?: boolean
  shiftKey?: boolean
  ctrlKey?: boolean
  metaKey?: boolean
  targetTagName?: string
  targetIsContentEditable?: boolean
}

const fontSizeStep = 2
const minimumArabicFontSize = 24
const maximumArabicFontSize = 88
const minimumTranslationFontSize = 18
const maximumTranslationFontSize = 64

export function getPresenterHotkeyAction(
  descriptor: PresenterKeyboardDescriptor,
): PresenterHotkeyAction | null {
  if (isTypingTarget(descriptor)) {
    return null
  }

  const key = descriptor.key.toLowerCase()

  if (descriptor.altKey) {
    if (key === 'q') {
      return 'arabic-size-up'
    }

    if (key === 'w') {
      return 'arabic-size-down'
    }

    if (key === 'e') {
      return 'translation-size-up'
    }

    if (key === 'r') {
      return 'translation-size-down'
    }
  }

  if (descriptor.shiftKey) {
    if (key === 'q') {
      return 'toggle-arabic'
    }

    if (key === 'e') {
      return 'toggle-translation'
    }
  }

  if (
    descriptor.ctrlKey ||
    descriptor.metaKey ||
    descriptor.altKey ||
    descriptor.shiftKey
  ) {
    return null
  }

  if (key === 'arrowright') {
    return 'next'
  }

  if (key === 'arrowleft') {
    return 'previous'
  }

  if (key === 'f') {
    return 'open-output'
  }

  if (/^\d$/.test(key)) {
    return 'focus-search'
  }

  return null
}

export function applyPresenterHotkeyAction(
  state: PresenterSessionState,
  action: Exclude<PresenterHotkeyAction, 'focus-search' | 'open-output'>,
  navigation: PresenterSourceNavigation,
): PresenterSessionState {
  switch (action) {
    case 'next':
      return goToNextPresenterItem(state, navigation)
    case 'previous':
      return goToPreviousPresenterItem(state, navigation)
    case 'arabic-size-up':
      return updatePresenterDisplaySettings(state, {
        arabicFontSize: clampFontSize(
          state.display.arabicFontSize + fontSizeStep,
          minimumArabicFontSize,
          maximumArabicFontSize,
        ),
      })
    case 'arabic-size-down':
      return updatePresenterDisplaySettings(state, {
        arabicFontSize: clampFontSize(
          state.display.arabicFontSize - fontSizeStep,
          minimumArabicFontSize,
          maximumArabicFontSize,
        ),
      })
    case 'translation-size-up':
      return updatePresenterDisplaySettings(state, {
        translationFontSize: clampFontSize(
          state.display.translationFontSize + fontSizeStep,
          minimumTranslationFontSize,
          maximumTranslationFontSize,
        ),
      })
    case 'translation-size-down':
      return updatePresenterDisplaySettings(state, {
        translationFontSize: clampFontSize(
          state.display.translationFontSize - fontSizeStep,
          minimumTranslationFontSize,
          maximumTranslationFontSize,
        ),
      })
    case 'toggle-arabic':
      return updatePresenterDisplaySettings(state, {
        showArabic: !state.display.showArabic,
      })
    case 'toggle-translation':
      return updatePresenterDisplaySettings(state, {
        showTranslation: !state.display.showTranslation,
      })
  }
}

function isTypingTarget(descriptor: PresenterKeyboardDescriptor): boolean {
  if (descriptor.targetIsContentEditable) {
    return true
  }

  const tagName = descriptor.targetTagName?.toLowerCase()

  return tagName === 'input' || tagName === 'textarea' || tagName === 'select'
}

function clampFontSize(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}
