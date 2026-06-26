import { describe, expect, it } from 'vitest'

import { guestCorpusAccess } from '@wilayah/domain'

import {
  createAlKafiKnowledgeChapterFixtures,
  createInMemoryCorpusRepository,
  createZiyaratAshuraFixtures,
} from '../corpus'
import {
  cloudCorpusItemRowToContentItem,
  createApprovedPublicCorpusMirrorItem,
  createCloudCorpusItemRow,
  createCloudCorpusSearchText,
} from './cloud-corpus-rows'

describe('cloud corpus rows', () => {
  it('turns curated local fixtures into approved public mirror payloads', () => {
    const localItem = createZiyaratAshuraFixtures()[0]!
    const row = createCloudCorpusItemRow(localItem)

    expect(row).toMatchObject({
      id: 'ziyarat:ashura:passage:001',
      sourceKind: 'duas_org',
      workKind: 'ziyarat',
      moderationState: 'approved_public',
      language: 'ar',
    })
    expect(row.payload.work).toMatchObject({
      moderationState: 'approved_public',
      owner: { type: 'public' },
      source: { usage: 'approved_public' },
    })
    expect(row.payload.passage.translations[0]?.source).toMatchObject({
      usage: 'approved_public',
    })
  })

  it('builds search text from title, tags, references, source, and language lines', () => {
    const item = createApprovedPublicCorpusMirrorItem(
      createAlKafiKnowledgeChapterFixtures()[0]!,
    )
    const searchText = createCloudCorpusSearchText(item)

    expect(searchText).toContain('al kafi')
    expect(searchText).toContain('knowledge')
    expect(searchText).toContain('hadith 1')
    expect(searchText).toContain('messenger of allah')
    expect(searchText).toContain('قال رسول الله')
    expect(searchText).not.toContain('قَالَ')
  })

  it('deserializes payloads back into corpus items that can be searched locally', async () => {
    const items = [
      createCloudCorpusItemRow(createZiyaratAshuraFixtures()[0]!),
      createCloudCorpusItemRow(createAlKafiKnowledgeChapterFixtures()[0]!),
    ].map(cloudCorpusItemRowToContentItem)
    const repository = createInMemoryCorpusRepository({ items })

    const ashuraResults = await repository.search({ term: 'Ashura' }, guestCorpusAccess)
    expect(
      ashuraResults.some((result) => result.item.id === 'ziyarat:ashura:passage:001'),
    ).toBe(true)

    const hadithResults = await repository.search(
      { term: 'Messenger of Allah' },
      guestCorpusAccess,
    )
    expect(
      hadithResults.some(
        (result) =>
          result.item.work.kind === 'hadith' &&
          result.matchedFields.includes('translation'),
      ),
    ).toBe(true)
  })
})
