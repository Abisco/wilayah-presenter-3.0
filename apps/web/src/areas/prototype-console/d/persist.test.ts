import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { readOutput, readSaved, type OutputState } from './persist'

const saved = {
  cursor: { sequenceId: 'quran:2', index: 254 },
  live: { sequenceId: 'quran:2', index: 254 },
  blank: false,
  layout: 'third',
  background: '#000000',
  arabicPx: 46,
  englishPx: 30,
  showArabic: true,
  showEnglish: true,
  queue: [],
  activeEntry: null,
  selectedEntry: null,
  returnTo: null,
  extras: {},
  savedExtra: [],
  marks: {},
  history: [],
  nextId: 1,
}

// The tests run in node, so window is a small stand-in with the two storages and a location.
function memoryStorage() {
  const items = new Map<string, string>()

  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    clear: () => items.clear(),
  }
}

let fake: {
  sessionStorage: ReturnType<typeof memoryStorage>
  localStorage: ReturnType<typeof memoryStorage>
  location: { search: string }
}

function setUrl(search: string) {
  fake.location.search = search
}

beforeEach(() => {
  fake = {
    sessionStorage: memoryStorage(),
    localStorage: memoryStorage(),
    location: { search: '' },
  }
  vi.stubGlobal('window', fake)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('readSaved', () => {
  it('restores the saved console state after a refresh', () => {
    fake.sessionStorage.setItem('wp-proto-d-state', JSON.stringify(saved))

    expect(readSaved(() => true)?.cursor.index).toBe(254)
  })

  it('starts fresh when the URL names a start with ?at=', () => {
    fake.sessionStorage.setItem('wp-proto-d-state', JSON.stringify(saved))
    setUrl('?at=quran:2.0')

    expect(readSaved(() => true)).toBeNull()
  })

  it('starts fresh when a saved position points at an unknown sequence', () => {
    fake.sessionStorage.setItem('wp-proto-d-state', JSON.stringify(saved))

    expect(readSaved(() => false)).toBeNull()
  })

  it('ignores damaged storage', () => {
    fake.sessionStorage.setItem('wp-proto-d-state', '{nope')

    expect(readSaved(() => true)).toBeNull()
  })
})

describe('readOutput', () => {
  it('reads the last hall state for a new output window', () => {
    const state = { slide: null, marks: [], layout: 'full' } as unknown as OutputState

    fake.localStorage.setItem('wp-proto-d-output', JSON.stringify(state))

    expect(readOutput()?.layout).toBe('full')
  })

  it('is null before anything was on air', () => {
    expect(readOutput()).toBeNull()
  })
})
