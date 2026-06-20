import { describe, expect, it } from 'vitest'

import { getAppRoute } from './route'

describe('getAppRoute', () => {
  it('maps known presenter paths and falls back to operator', () => {
    expect(getAppRoute('/')).toBe('operator')
    expect(getAppRoute('/output')).toBe('output')
    expect(getAppRoute('/output/')).toBe('output')
    expect(getAppRoute('/presenter')).toBe('presenter')
    expect(getAppRoute('/something-else')).toBe('operator')
  })
})
