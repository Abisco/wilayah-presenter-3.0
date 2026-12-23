import { describe, expect, it } from 'vitest'

import { splitTextByQuery } from './library-search'

describe('splitTextByQuery', () => {
  it('marks each match, ignoring case', () => {
    expect(splitTextByQuery('Praise be, praise', 'PRAISE')).toEqual([
      { highlighted: true, text: 'Praise' },
      { highlighted: false, text: ' be, ' },
      { highlighted: true, text: 'praise' },
    ])
  })

  it('returns the text unchanged for an empty query', () => {
    expect(splitTextByQuery('Praise', '  ')).toEqual([
      { highlighted: false, text: 'Praise' },
    ])
  })
})
