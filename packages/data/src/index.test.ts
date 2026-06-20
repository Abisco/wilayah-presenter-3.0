import { describe, expect, it } from 'vitest'

import { createInMemoryContentRepository } from './index'
import { createSampleContentItem } from '@wilayah/test-utils'

describe('in-memory content repository', () => {
  it('searches across titles, text segments, tags, and sources', async () => {
    const repository = createInMemoryContentRepository([
      createSampleContentItem({
        id: 'announcement_1',
        kind: 'announcement',
        title: 'Parking update',
        text: 'Please move forward in the parking lot.',
        tagLabel: 'Parking',
      }),
    ])

    await expect(repository.searchContent({ term: 'forward' })).resolves.toHaveLength(1)
    await expect(repository.searchContent({ term: 'parking' })).resolves.toMatchObject([
      {
        matchedFields: ['title', 'segment', 'tag'],
      },
    ])
  })
})
