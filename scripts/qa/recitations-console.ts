import type { Browser } from './agent-browser'

const deckStorageKey = 'wilayah-presenter:v3:deck-library'
const setId = 'deck:qa:recitation'
export const recitationSetTitle = 'QA recitation set'
export const recitationSetId = setId

const line = (number: number, text: string) => ({ id: `${setId}:line:${number}`, text })
const slide = (number: number, title: string, source: string, translation: string) => ({
  id: `${setId}:slide:0${number}`,
  sourceLines: [line(number * 2, source)],
  title,
  transliterationLines: [],
  translationLines: [line(number * 2 + 1, translation)],
})

// What the parser makes from text with the chorus first, so Edit round-trips it unchanged.
const seededDeck = {
  choruses: [
    {
      id: `${setId}:chorus:01`,
      label: 'Chorus',
      sourceLines: [line(20, 'Ya Hussain, ya Hussain')],
      transliterationLines: [],
      translationLines: [line(21, 'O Hussain, O Hussain')],
    },
  ],
  createdAt: '2026-12-02T00:00:00.000Z',
  id: setId,
  kind: 'noha',
  language: 'ur',
  preferredOutputLook: 'full',
  schemaVersion: 1,
  sections: [
    {
      id: `${setId}:section:main`,
      label: 'Main',
      slides: [
        {
          chorusRefId: `${setId}:chorus:01`,
          id: `${setId}:slide:01`,
          sourceLines: [],
          title: 'Chorus',
          transliterationLines: [],
          translationLines: [],
        },
        slide(2, 'Verse 1', 'Ya Fatima, ya Zahra', 'O Fatima, O Zahra'),
        slide(3, 'Verse 2', 'Salaam alayki ya Zahra', 'Peace be upon you, Zahra'),
      ],
    },
  ],
  tags: [],
  themeId: 'theme:karbala-dark',
  title: recitationSetTitle,
  transliterationLanguage: 'en',
  translationLanguage: 'en',
  updatedAt: '2026-12-02T00:00:00.000Z',
}

/** The title the console and /output give a slide of the seeded set: "<set> · <label> <number>". */
export const recitationSlideTitle = (number: 1 | 2 | 3) =>
  `${recitationSetTitle} · ${['Chorus', 'Verse 1', 'Verse 2'][number - 1]} ${number}`

export const recitationRow = (number: 1 | 2 | 3) =>
  `[data-library-browse="recitations"] button[data-library-slide-id="${setId}:slide:0${number}"]`

export const newSetButton = 'button[data-library-editor-open="set"]'

export const recitationBlockedNote = '[data-library-recitation-blocked]'

export function seedRecitationSet(browser: Browser) {
  browser.evaluate(
    `localStorage.setItem(${JSON.stringify(deckStorageKey)}, ${JSON.stringify(JSON.stringify([seededDeck]))})`,
  )
}

// Another window's write fires `storage` here; writing from this window does not, so it is sent by hand.
export function removeRecitationSet(browser: Browser) {
  browser.evaluate(
    `localStorage.removeItem(${JSON.stringify(deckStorageKey)}); window.dispatchEvent(new StorageEvent('storage', { key: ${JSON.stringify(deckStorageKey)} }))`,
  )
}

/** Whether an editor is showing: the dialog exists, is not hidden, and is named by its kind. */
export function readOpenEditor(browser: Browser): string {
  return String(
    browser.evaluate(
      `document.querySelector('[data-library-editor]:not([hidden])')?.getAttribute('data-library-editor') ?? ''`,
    ),
  )
}

/** Which editor holds focus, or the focused element's tag when none does. */
export function readFocusedEditor(browser: Browser): string {
  return String(
    browser.evaluate(
      `document.activeElement?.closest('[data-library-editor]')?.getAttribute('data-library-editor') ?? (document.activeElement?.getAttribute('data-library-editor-open') ? 'opener:' + document.activeElement.getAttribute('data-library-editor-open') : document.activeElement?.tagName ?? '')`,
    ),
  )
}

/** The text lines one surface draws, in order: the `lang` elements of a Library row or of a slide frame. */
export function readLines(browser: Browser, scope: string): string[] {
  return JSON.parse(
    String(
      browser.evaluate(
        `JSON.stringify([...document.querySelectorAll(${JSON.stringify(`${scope} [lang]`)})].map((node) => node.textContent.replace(/\\s+/g, ' ').trim()).filter(Boolean))`,
      ),
    ),
  ) as string[]
}

export const selectedFrameScope = 'section[aria-label^="Selected slide"]'
export const liveFrameScope = 'section[aria-label^="Live output"]'

/** Throws unless the list row, the preview and /output draw exactly the expected lines. */
export function expectSameLines(
  surfaces: Record<string, string[]>,
  expected: string[],
  what: string,
) {
  for (const [surface, lines] of Object.entries(surfaces)) {
    if (JSON.stringify(lines) !== JSON.stringify(expected)) {
      throw new Error(
        `${what}: the ${surface} draws ${JSON.stringify(lines)}, not ${JSON.stringify(expected)}`,
      )
    }
  }
}
