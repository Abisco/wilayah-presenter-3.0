import { libraryTabs } from './library-tabs'
import { stepTextMaxFontSize, updatePresenterDisplaySettings } from './presenter-state'
import type { PresenterSessionState, TextFitLanguage } from './presenter-state'

export type PresenterHotkeyAction =
  | 'next'
  | 'previous'
  | TextSizeHotkeyAction
  | 'toggle-arabic'
  | 'toggle-translation'
  | 'open-output'
  | 'focus-search'
  | 'toggle-blank'
  | 'present-selection'

export interface PresenterKeyboardDescriptor {
  key: string
  code?: string
  altKey?: boolean
  shiftKey?: boolean
  ctrlKey?: boolean
  metaKey?: boolean
  /** True for the auto-repeat keydowns of a held key. */
  repeat?: boolean
  targetTagName?: string
  targetIsContentEditable?: boolean
  /** A control or dialog that uses Enter itself, so Enter must not also present. */
  targetUsesEnter?: boolean
  /** Set while an input method editor owns the key, such as choosing a kana or pinyin. */
  isComposing?: boolean
  /** Browsers that report a composition keydown as keyCode 229 and nothing else. */
  keyCode?: number
}

/** Where the keydown happened. Console-only keys do nothing on the projector window. */
export type PresenterHotkeySurface = 'console' | 'output'

/** The parts of one element the Enter guard reads, so it runs without a DOM. */
export interface PresenterKeyTargetShape {
  tagName: string
  role?: string | null | undefined
  ariaModal?: string | null | undefined
  hasHref?: boolean | undefined
}

const enterUsingRoles = new Set([
  'button',
  'tab',
  'option',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'switch',
  'checkbox',
  'radio',
  'dialog',
])

/**
 * Whether Enter on this target, or inside this ancestry, already does something for the
 * control or dialog it belongs to. The chain is the target first, then each ancestor.
 */
export function doesTargetChainUseEnter(
  chain: readonly PresenterKeyTargetShape[],
): boolean {
  return chain.some((element) => {
    const tagName = element.tagName.toLowerCase()

    return (
      tagName === 'button' ||
      tagName === 'summary' ||
      tagName === 'dialog' ||
      (tagName === 'a' && element.hasHref === true) ||
      element.ariaModal === 'true' ||
      (element.role ? enterUsingRoles.has(element.role.toLowerCase()) : false)
    )
  })
}

/** Enter that confirms an IME candidate is not a command, however the browser reports it. */
export function isImeComposition(event: {
  isComposing?: boolean | undefined
  keyCode?: number | undefined
}): boolean {
  return event.isComposing === true || event.keyCode === 229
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
    items: [
      { label: 'Start a Quran reference search', keys: ['0-9'] },
      {
        label: 'Present the highlighted result (the first until you move)',
        keys: ['Enter'],
      },
      { label: 'Move the highlight', keys: ['↑', '↓'] },
      { label: 'Add the highlighted result to the Queue', keys: ['Shift', 'Enter'] },
      { label: 'Clear the search', keys: ['Esc'] },
    ],
  },
  {
    title: 'Library tabs',
    items: libraryTabs.flatMap((tab) =>
      tab.shortcut === null
        ? []
        : [
            {
              label: `${tab.label} tab (works from the search box too)`,
              keys: ['Alt', String(tab.shortcut)],
            },
          ],
    ),
  },
  {
    title: 'New set',
    items: [
      {
        label: 'Close the editor and go back to the Library (your draft is kept)',
        keys: ['Esc'],
      },
      {
        label:
          'Leave the editor for a tab (focus returns to the button that opened it); typing in its fields is not affected',
        keys: ['Alt', '1-9'],
      },
    ],
  },
  {
    title: 'Library list',
    items: [
      { label: 'Move between slides in the list', keys: ['↑', '↓'] },
      { label: 'Jump to the first or last slide', keys: ['Home', 'End'] },
      { label: 'Move a screenful at a time', keys: ['PgUp', 'PgDn'] },
      {
        label: 'Select the focused slide (it stays off air until Present)',
        keys: ['Enter'],
      },
    ],
  },
  {
    title: 'Navigation',
    items: [
      { label: 'Previous in the Library or Queue (carries live)', keys: ['←'] },
      { label: 'Next in the Library or Queue (carries live)', keys: ['→'] },
      { label: 'Present the selected slide', keys: ['Enter'] },
      { label: 'Blank / unblank output', keys: ['B'] },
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
  surface: PresenterHotkeySurface = 'console',
): PresenterHotkeyAction | null {
  if (isTypingTarget(descriptor) || isImeComposition(descriptor)) {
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

  if (key === 'enter') {
    // Enter on a button, link or dialog already acts on that control. A held Enter
    // re-presents nothing new, so repeats are ignored like B.
    // The projector window only follows the console. It never puts anything on air.
    return surface === 'output' || descriptor.targetUsesEnter || descriptor.repeat
      ? null
      : 'present-selection'
  }

  if (key === 'b') {
    // A held B must not strobe the hall; arrows may keep repeating.
    return descriptor.repeat ? null : 'toggle-blank'
  }

  if (/^\d$/.test(key)) {
    return 'focus-search'
  }

  return null
}

/** Display hotkeys only. Stepping stays in the session hook, which also hydrates sparse sources. */
export type PresenterDisplayHotkeyAction = Exclude<
  PresenterHotkeyAction,
  | 'next'
  | 'previous'
  | 'focus-search'
  | 'open-output'
  | 'toggle-blank'
  | 'present-selection'
>

export function applyPresenterHotkeyAction(
  state: PresenterSessionState,
  action: PresenterDisplayHotkeyAction,
): PresenterSessionState {
  switch (action) {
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
