import { describe, expect, it } from 'vitest'

import { getPhaseOneContentItem, searchPhaseOneContent } from './phase-one-content'

describe('phase one presenter content', () => {
  it('finds Quran content by reference and translation text', () => {
    const referenceResults = searchPhaseOneContent('17:80')

    expect(referenceResults[0]?.item.id).toBe('quran:17:80')
    expect(referenceResults[0]?.matchedFields).toContain('title')

    expect(searchPhaseOneContent('worthy entrance')).toMatchObject([
      {
        item: { id: 'quran:17:80' },
        matchedFields: ['segment'],
      },
    ])
  })

  it('resolves content by persisted queue id', () => {
    expect(getPhaseOneContentItem('quran:17:80')).toMatchObject({
      kind: 'quran_verse',
      title: 'Al-Isra 17:80',
    })
    expect(getPhaseOneContentItem('quran:99:99')).toBeNull()
  })
})
