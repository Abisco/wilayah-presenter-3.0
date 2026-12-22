import { describe, expect, it } from 'vitest'

import { createPresentationTextDocument } from '@wilayah/domain'

import { createMemoryStorage } from '../../../lib/browser-storage'

import {
  isCacheablePresenterContentItem,
  mergePresenterContentCacheItems,
  readPresenterContentCache,
  writePresenterContentCache,
} from './presenter-content-cache'
import type { ContentItem } from '@wilayah/domain'

describe('presenter content cache', () => {
  it('ignores malformed storage values', () => {
    const storage = createMemoryStorage({
      'wilayah-presenter:v3:presenter-content-cache': '{not-json',
    })

    expect(readPresenterContentCache(storage)).toEqual([])
  })

  it('keeps the newest copy of a content item by id', () => {
    const first = createContentItem({
      id: 'corpus:hadith:1',
      title: 'Knowledge',
      text: 'Knowledge is life.',
      updatedAt: '2026-06-20T00:00:00.000Z',
    })
    const updated = createContentItem({
      id: 'corpus:hadith:1',
      title: 'Knowledge Updated',
      text: 'Knowledge is life for the heart.',
      updatedAt: '2026-06-21T00:00:00.000Z',
    })

    expect(mergePresenterContentCacheItems([first], [updated])).toEqual([updated])
  })

  it('round trips approved public corpus content', () => {
    const storage = createMemoryStorage()
    const item = createContentItem({
      id: 'corpus:hadith:2',
      title: 'Intellect',
      text: 'The intellect is a proof.',
      updatedAt: '2026-06-22T00:00:00.000Z',
    })

    writePresenterContentCache(storage, [item])

    expect(readPresenterContentCache(storage)).toEqual([item])
  })

  it('refuses an edited hadith, and drops one already stored by an earlier build', () => {
    const plain = createContentItem({
      id: 'corpus:hadith:3',
      title: 'Plain',
      text: 'Library text.',
      updatedAt: '2026-06-22T00:00:00.000Z',
    })
    const edited = withEdit(plain)
    const storage = createMemoryStorage({
      'wilayah-presenter:v3:presenter-content-cache': JSON.stringify({
        schemaVersion: 1,
        items: [edited, { ...plain, id: 'corpus:hadith:4' }],
      }),
    })

    expect(isCacheablePresenterContentItem(edited)).toBe(false)
    expect(isCacheablePresenterContentItem(plain)).toBe(true)
    expect(readPresenterContentCache(storage).map((item) => item.id)).toEqual([
      'corpus:hadith:4',
    ])
    expect(mergePresenterContentCacheItems([plain], [edited])).toEqual([plain])
  })

  it('does not store Quran items because the Quran library is already local', () => {
    const storage = createMemoryStorage()
    const quranItem = {
      ...createContentItem({
        id: 'quran:2:255',
        title: 'Al-Baqarah 2:255',
        text: 'Allah, there is no god except Him.',
        updatedAt: '2026-06-22T00:00:00.000Z',
      }),
      kind: 'quran_verse' as const,
    }

    writePresenterContentCache(storage, [quranItem])

    expect(readPresenterContentCache(storage)).toEqual([])
  })
})

function withEdit(item: ContentItem): ContentItem {
  const [first, ...rest] = item.segments

  return {
    ...item,
    segments: [
      {
        ...first!,
        presentationText: createPresentationTextDocument({ plainText: 'Edited' })
          .document!,
      },
      ...rest,
    ],
  }
}

function createContentItem(input: {
  id: string
  title: string
  text: string
  updatedAt: string
}): ContentItem {
  return {
    id: input.id,
    kind: 'hadith',
    title: input.title,
    segments: [
      {
        id: `${input.id}:primary`,
        role: 'primary',
        text: input.text,
        language: 'en',
        direction: 'ltr',
      },
    ],
    source: {
      sourceKind: 'thaqalayn',
      label: 'Al-Kafi',
      referenceLabel: 'Book of Intellect',
    },
    tags: [],
    moderationState: 'approved_public',
    createdAt: '2026-06-20T00:00:00.000Z',
    updatedAt: input.updatedAt,
    sequence: {
      id: 'al-kafi:intellect',
      sortKey: input.id,
    },
  }
}
