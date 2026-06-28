import {
  goToNextPresenterItem,
  goToPreviousPresenterItem,
  updatePresenterDisplaySettings,
} from './presenter-state'
import type { PresenterSessionState, PresenterSourceNavigation } from './presenter-state'

export type PresenterHotkeyAction =
  | 'next'
  | 'previous'
  | 'source-balance-up'
  | 'source-balance-down'
  | 'text-amount-up'
  | 'text-amount-down'
  | 'toggle-arabic'
  | 'toggle-translation'
  | 'open-output'
  | 'focus-search'

export interface PresenterKeyboardDescriptor {
  key: string
  code?: string
  altKey?: boolean
  shiftKey?: boolean
  ctrlKey?: boolean
  metaKey?: boolean
  targetTagName?: string
  targetIsContentEditable?: boolean
}

export interface PresenterHotkeyHelpGroup {
  title: string
  items: readonly PresenterHotkeyHelpItem[]
}

export interface PresenterHotkeyHelpItem {
  label: string
  keys: readonly string[]
}

export const presenterHotkeyHelpGroups: readonly PresenterHotkeyHelpGroup[] = [
  {
    title: 'Search',
    items: [{ label: 'Start reference search', keys: ['0-9'] }],
  },
  {
    title: 'Navigation',
    items: [
      { label: 'Previous', keys: ['←'] },
      { label: 'Next', keys: ['→'] },
      { label: 'Open output', keys: ['F'] },
    ],
  },
  {
    title: 'Display',
    items: [
      { label: 'Toggle Arabic', keys: ['Shift', 'Q'] },
      { label: 'Toggle translation', keys: ['Shift', 'E'] },
    ],
  },
  {
    title: 'Text fit',
    items: [
      { label: 'More Arabic balance', keys: ['Alt', 'Q'] },
      { label: 'More translation balance', keys: ['Alt', 'W'] },
      { label: 'Increase text amount', keys: ['Alt', 'E'] },
      { label: 'Decrease text amount', keys: ['Alt', 'R'] },
    ],
  },
]

const textAmountStep = 5
const balanceStep = 5

export function getPresenterHotkeyAction(
  descriptor: PresenterKeyboardDescriptor,
): PresenterHotkeyAction | null {
  if (isTypingTarget(descriptor)) {
    return null
  }

  const key = getShortcutKey(descriptor)

  if (descriptor.altKey) {
    if (key === 'q') {
      return 'source-balance-up'
    }

    if (key === 'w') {
      return 'source-balance-down'
    }

    if (key === 'e') {
      return 'text-amount-up'
    }

    if (key === 'r') {
      return 'text-amount-down'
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
    case 'source-balance-up':
      return updatePresenterDisplaySettings(state, {
        sourceTextSharePercent: clampValue(
          state.display.sourceTextSharePercent + balanceStep,
          20,
          80,
        ),
      })
    case 'source-balance-down':
      return updatePresenterDisplaySettings(state, {
        sourceTextSharePercent: clampValue(
          state.display.sourceTextSharePercent - balanceStep,
          20,
          80,
        ),
      })
    case 'text-amount-up':
      return updatePresenterDisplaySettings(state, {
        textFillPercent: clampValue(
          state.display.textFillPercent + textAmountStep,
          60,
          100,
        ),
      })
    case 'text-amount-down':
      return updatePresenterDisplaySettings(state, {
        textFillPercent: clampValue(
          state.display.textFillPercent - textAmountStep,
          60,
          100,
        ),
      })
    case 'toggle-arabic':
      return updatePresenterDisplaySettings(
        state,
        getLanguageVisibilityTogglePatch(state.display, 'arabic'),
      )
    case 'toggle-translation':
      return updatePresenterDisplaySettings(
        state,
        getLanguageVisibilityTogglePatch(state.display, 'translation'),
      )
  }
}

function getLanguageVisibilityTogglePatch(
  display: PresenterSessionState['display'],
  language: 'arabic' | 'translation',
): Pick<PresenterSessionState['display'], 'showArabic' | 'showTranslation'> {
  if (language === 'arabic') {
    const showArabic = !display.showArabic

    return {
      showArabic,
      showTranslation:
        showArabic || display.showTranslation ? display.showTranslation : true,
    }
  }

  const showTranslation = !display.showTranslation

  return {
    showArabic: showTranslation || display.showArabic ? display.showArabic : true,
    showTranslation,
  }
}

function getShortcutKey(descriptor: PresenterKeyboardDescriptor): string {
  const key = descriptor.key.toLowerCase()

  if (/^[a-z0-9]$/.test(key) || key.startsWith('arrow')) {
    return key
  }

  const code = descriptor.code?.toLowerCase()

  if (code?.startsWith('key') && code.length === 4) {
    return code.slice(3)
  }

  if (code?.startsWith('digit') && code.length === 6) {
    return code.slice(5)
  }

  return key
}

function isTypingTarget(descriptor: PresenterKeyboardDescriptor): boolean {
  if (descriptor.targetIsContentEditable) {
    return true
  }

  const tagName = descriptor.targetTagName?.toLowerCase()

  return tagName === 'input' || tagName === 'textarea' || tagName === 'select'
}

function clampValue(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}
