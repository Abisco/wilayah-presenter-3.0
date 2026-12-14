import {
  goToNextPresenterItem,
  goToPreviousPresenterItem,
  stepTextMaxFontSize,
  updatePresenterDisplaySettings,
} from './presenter-state'
import type {
  PresenterSessionState,
  PresenterSourceNavigation,
  TextFitLanguage,
} from './presenter-state'

export type PresenterHotkeyAction =
  | 'next'
  | 'previous'
  | TextSizeHotkeyAction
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
    title: 'Text size',
    items: [
      { label: 'Larger Arabic', keys: ['Alt', 'Q'] },
      { label: 'Smaller Arabic', keys: ['Alt', 'W'] },
      { label: 'Larger translation', keys: ['Alt', 'E'] },
      { label: 'Smaller translation', keys: ['Alt', 'R'] },
    ],
  },
]

const textSizeHotkeys = {
  'arabic-size-up': { key: 'q', language: 'arabic', direction: 1 },
  'arabic-size-down': { key: 'w', language: 'arabic', direction: -1 },
  'translation-size-up': { key: 'e', language: 'translation', direction: 1 },
  'translation-size-down': { key: 'r', language: 'translation', direction: -1 },
} as const satisfies Record<
  string,
  { key: string; language: TextFitLanguage; direction: 1 | -1 }
>

type TextSizeHotkeyAction = keyof typeof textSizeHotkeys

export function getPresenterHotkeyAction(
  descriptor: PresenterKeyboardDescriptor,
): PresenterHotkeyAction | null {
  if (isTypingTarget(descriptor)) {
    return null
  }

  const key = getShortcutKey(descriptor)

  if (descriptor.altKey) {
    const textSizeAction = (Object.keys(textSizeHotkeys) as TextSizeHotkeyAction[]).find(
      (action) => textSizeHotkeys[action].key === key,
    )

    if (textSizeAction) {
      return textSizeAction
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
    case 'arabic-size-down':
    case 'translation-size-up':
    case 'translation-size-down': {
      const { language, direction } = textSizeHotkeys[action]

      return updatePresenterDisplaySettings(
        state,
        stepTextMaxFontSize(state.display, language, direction),
      )
    }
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
