import { describe, expect, it } from 'vitest'

import { resolveLibraryTabKey } from './library-tab-keys'
import type { LibraryTabKeyTarget } from './library-tab-keys'

const altDigit2 = { altKey: true, code: 'Digit2', key: '™' }
const threeTabs = (digit: number) => digit >= 1 && digit <= 3

function resolve(
  target: LibraryTabKeyTarget | null,
  overrides: {
    descriptor?: object
    surface?: 'console' | 'output'
    tabs?: (d: number) => boolean
  } = {},
) {
  return resolveLibraryTabKey({
    descriptor: { ...altDigit2, ...overrides.descriptor },
    surface: overrides.surface ?? 'console',
    tabExists: overrides.tabs ?? threeTabs,
    target,
  })
}

describe('resolveLibraryTabKey', () => {
  it('handles Alt plus a digit from the Library search box, where Option would type a symbol', () => {
    expect(resolve({ isLibrarySearch: true, tagName: 'INPUT' })).toBe(2)
  })

  it('handles it from the page body and from a non-editable control', () => {
    expect(resolve(null)).toBe(2)
    expect(resolve({ tagName: 'BODY' })).toBe(2)
    expect(resolve({ tagName: 'BUTTON' })).toBe(2)
  })

  it('leaves every other text field alone, so the prepared text keeps its Option symbols', () => {
    expect(resolve({ tagName: 'TEXTAREA' })).toBeNull()
    expect(resolve({ tagName: 'INPUT' })).toBeNull()
    expect(resolve({ tagName: 'SELECT' })).toBeNull()
    expect(resolve({ isContentEditable: true, tagName: 'DIV' })).toBeNull()
  })

  it('does not switch tabs behind a dialog, modal or not', () => {
    expect(resolve({ inDialog: true, tagName: 'BUTTON' })).toBeNull()
    expect(resolve({ inDialog: true, tagName: 'INPUT' })).toBeNull()
  })

  it('does not handle, so does not swallow, a digit that has no tab', () => {
    expect(
      resolve(
        { isLibrarySearch: true, tagName: 'INPUT' },
        { descriptor: { code: 'Digit9' } },
      ),
    ).toBeNull()
    expect(resolve(null, { tabs: () => false })).toBeNull()
  })

  it('never acts on the output surface', () => {
    expect(resolve(null, { surface: 'output' })).toBeNull()
  })

  it('needs Alt alone on a physical digit key', () => {
    expect(resolve(null, { descriptor: { altKey: false } })).toBeNull()
    expect(resolve(null, { descriptor: { shiftKey: true } })).toBeNull()
    expect(resolve(null, { descriptor: { isComposing: true } })).toBeNull()
  })
})
