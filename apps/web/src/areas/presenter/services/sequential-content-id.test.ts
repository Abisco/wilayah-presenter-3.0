import { describe, expect, it } from 'vitest'

import {
  formatSequentialContentId,
  getSequentialContentIdAt,
  parseSequentialContentId,
} from './sequential-content-id'

const hadith = 'hadith:thaqalayn:al-kafi:volume:1:book:2:chapter:1:hadith:9'

describe('sequential content ids', () => {
  it('reads hadith and passage ids', () => {
    expect(parseSequentialContentId(hadith)).toEqual({
      number: 9,
      prefix: 'hadith:thaqalayn:al-kafi:volume:1:book:2:chapter:1:hadith:',
      width: 1,
    })
    expect(parseSequentialContentId('ziyarat:ashura:passage:007')).toEqual({
      number: 7,
      prefix: 'ziyarat:ashura:passage:',
      width: 3,
    })
  })

  it('does not read ids that only contain the marker', () => {
    expect(parseSequentialContentId('quran:2:255')).toBeNull()
    expect(parseSequentialContentId(`${hadith}:source:1`)).toBeNull()
    expect(parseSequentialContentId('hadith:thaqalayn:al-kafi')).toBeNull()
  })

  it('finds the neighbours of a hadith and stops below one', () => {
    expect(getSequentialContentIdAt(hadith, 1)).toBe(hadith.replace(':9', ':10'))
    expect(getSequentialContentIdAt(hadith, -1)).toBe(hadith.replace(':9', ':8'))
    expect(getSequentialContentIdAt(hadith.replace(':9', ':1'), -1)).toBeNull()
    expect(getSequentialContentIdAt('ziyarat:ashura:passage:007', 1)).toBe(
      'ziyarat:ashura:passage:008',
    )
  })

  it('formats nothing for a number the source cannot have', () => {
    const sequence = { prefix: 'hadith:a:hadith:', width: 1 }

    expect(formatSequentialContentId(sequence, 0)).toBeNull()
    expect(formatSequentialContentId(sequence, 1.5)).toBeNull()
    expect(formatSequentialContentId(sequence, 12)).toBe('hadith:a:hadith:12')
  })
})
