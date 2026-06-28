import { createCorpusId } from '@wilayah/domain'
import type {
  CorpusContentItem,
  CorpusHierarchyNode,
  CorpusLine,
  CorpusLineRole,
  CorpusSource,
  TextDirection,
} from '@wilayah/domain'
import { segmentHadithText } from '@wilayah/importers'

import { alKafiKnowledgeChapterHadiths } from './al-kafi-source-data'

const source: CorpusSource = {
  sourceKind: 'thaqalayn',
  name: 'Thaqalayn',
  citationLabel: 'Al-Kafi, Volume 1, Book 2, Chapter 1, Hadith 1',
  url: 'https://thaqalayn.net/hadith/1/2/1/1',
  importedAt: '2026-06-21T00:00:00.000Z',
  translator: 'Muhammad Sarwar',
  usage: 'review_required',
}

const chapterSource: CorpusSource = {
  sourceKind: 'thaqalayn',
  name: 'Thaqalayn',
  citationLabel: 'Al-Kafi, Volume 1, Book 2, Chapter 1',
  url: 'https://thaqalayn.net/book/1',
  importedAt: '2026-06-21T00:00:00.000Z',
  translator: 'Muhammad Sarwar',
  usage: 'review_required',
}

const collectionId = createCorpusId('hadith', 'thaqalayn', 'al-kafi')
const volumeId = createCorpusId(collectionId, 'volume', '1')
const bookId = createCorpusId(volumeId, 'book', '2')
const chapterId = createCorpusId(bookId, 'chapter', '1')
const passageId = createCorpusId(chapterId, 'hadith', '1')

const hierarchy: readonly CorpusHierarchyNode[] = [
  {
    id: collectionId,
    kind: 'collection',
    label: 'Al-Kafi',
  },
  {
    id: volumeId,
    kind: 'volume',
    label: 'Volume 1',
    number: 1,
    sourceReference: '1',
  },
  {
    id: bookId,
    kind: 'book',
    label: 'The Book on Virtue of Knowledge',
    number: 2,
    sourceReference: 'Book 2',
  },
  {
    id: chapterId,
    kind: 'chapter',
    label: 'Chapter on the necessity to seek knowledge and the recommendations to learn',
    number: 1,
    sourceReference: 'Chapter 1',
  },
]

const arabicLines: readonly CorpusLine[] = [
  {
    id: createCorpusId(passageId, 'source', '1'),
    role: 'source',
    text: 'قَالَ رَسُولُ اللهِ صَلَّى اللهُ عَلَيْهِ وَآلِهِ طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ',
    language: 'ar',
    direction: 'rtl',
  },
  {
    id: createCorpusId(passageId, 'source', '2'),
    role: 'source',
    text: 'أَلَا إِنَّ اللهَ يُحِبُّ بُغَاةَ الْعِلْمِ',
    language: 'ar',
    direction: 'rtl',
  },
]

export function createAlKafiHadithFixture(): CorpusContentItem {
  return {
    id: passageId,
    work: {
      id: chapterId,
      kind: 'hadith',
      title:
        'Chapter on the necessity to seek knowledge and the recommendations to learn',
      subtitle: 'Al-Kafi | Volume 1 | Book 2 | Chapter 1',
      language: 'ar',
      source,
      tags: [
        {
          id: createCorpusId(chapterId, 'tag', 'knowledge'),
          label: 'Knowledge',
          category: 'topic',
        },
        {
          id: createCorpusId(chapterId, 'tag', 'al-kafi'),
          label: 'Al-Kafi',
          category: 'ritual',
        },
      ],
      moderationState: 'review_pending',
      owner: { type: 'local' },
      hierarchy,
    },
    passage: {
      id: passageId,
      workId: chapterId,
      kind: 'hadith',
      referenceLabel: 'Hadith 1, Book 2, Chapter 1',
      sortKey: '001:002:001:001',
      lines: arabicLines,
      translations: [
        {
          id: createCorpusId(passageId, 'translation-layer', 'en-sarwar'),
          language: 'en',
          direction: 'ltr',
          source,
          translator: 'Muhammad Sarwar',
          lines: [
            {
              id: createCorpusId(passageId, 'translation', 'en', '1'),
              role: 'translation',
              text: 'Seeking knowledge is obligatory for every Muslim.',
              language: 'en',
              direction: 'ltr',
            },
            {
              id: createCorpusId(passageId, 'translation', 'en', '2'),
              role: 'translation',
              text: 'Allah loves those who seek knowledge.',
              language: 'en',
              direction: 'ltr',
            },
          ],
        },
      ],
      tags: [],
      hierarchy: [
        ...hierarchy,
        {
          id: passageId,
          kind: 'passage',
          label: 'Hadith 1',
          number: 1,
          sourceReference: '1/2/1/1',
        },
      ],
    },
  }
}

export function createAlKafiKnowledgeChapterFixtures(): readonly CorpusContentItem[] {
  return alKafiKnowledgeChapterHadiths.map((hadith) => {
    const hadithNumber = String(hadith.number)
    const sortKey = String(hadith.number).padStart(3, '0')
    const hadithPassageId = createCorpusId(chapterId, 'hadith', hadithNumber)
    const hadithSource = createAlKafiHadithSource(hadith.number, hadith.thaqalaynUrl)

    return {
      id: hadithPassageId,
      work: createAlKafiKnowledgeChapterWork(),
      passage: {
        id: hadithPassageId,
        workId: chapterId,
        kind: 'hadith',
        referenceLabel: `Hadith ${hadith.number}, Book 2, Chapter 1`,
        sortKey: `001:002:001:${sortKey}`,
        lines: [
          ...createSegmentedHadithLines({
            passageId: hadithPassageId,
            idPrefix: 'source',
            role: 'source',
            text: hadith.arabic,
            language: 'ar',
            direction: 'rtl',
          }),
        ],
        translations: [
          {
            id: createCorpusId(hadithPassageId, 'translation-layer', 'en-sarwar'),
            language: 'en',
            direction: 'ltr',
            source: hadithSource,
            translator: 'Muhammad Sarwar',
            lines: createSegmentedHadithLines({
              passageId: hadithPassageId,
              idPrefix: 'translation',
              role: 'translation',
              text: hadith.english,
              language: 'en',
              direction: 'ltr',
            }),
          },
        ],
        tags: [],
        hierarchy: [
          ...hierarchy,
          {
            id: hadithPassageId,
            kind: 'passage',
            label: `Hadith ${hadith.number}`,
            number: hadith.number,
            sourceReference: `1/2/1/${hadith.number}`,
          },
        ],
      },
    }
  })
}

function createSegmentedHadithLines(input: {
  passageId: CorpusContentItem['id']
  idPrefix: string
  role: CorpusLineRole
  text: string
  language: string
  direction: TextDirection
}): readonly CorpusLine[] {
  const segmentation = segmentHadithText({
    text: input.text,
    language: input.language,
    direction: input.direction,
  })

  return segmentation.segments.map((segment, index) => ({
    id: createCorpusId(
      input.passageId,
      input.idPrefix,
      input.language,
      String(index + 1),
    ),
    role: input.role,
    text: segment.text,
    language: input.language,
    direction: input.direction,
    ...(segment.semanticRole ? { semanticRole: segment.semanticRole } : {}),
    ...(segment.confidence ? { semanticConfidence: segment.confidence } : {}),
    ...(segment.method ? { semanticMethod: segment.method } : {}),
  }))
}

function createAlKafiKnowledgeChapterWork(): CorpusContentItem['work'] {
  return {
    id: chapterId,
    kind: 'hadith',
    title: 'Chapter on the necessity to seek knowledge and the recommendations to learn',
    subtitle: 'Al-Kafi | Volume 1 | Book 2 | Chapter 1',
    language: 'ar',
    source: chapterSource,
    tags: [
      {
        id: createCorpusId(chapterId, 'tag', 'knowledge'),
        label: 'Knowledge',
        category: 'topic',
      },
      {
        id: createCorpusId(chapterId, 'tag', 'al-kafi'),
        label: 'Al-Kafi',
        category: 'ritual',
      },
    ],
    moderationState: 'review_pending',
    owner: { type: 'local' },
    hierarchy,
  }
}

function createAlKafiHadithSource(number: number, url: string): CorpusSource {
  return {
    sourceKind: 'thaqalayn',
    name: 'Thaqalayn',
    citationLabel: `Al-Kafi, Volume 1, Book 2, Chapter 1, Hadith ${number}`,
    url,
    importedAt: '2026-06-21T00:00:00.000Z',
    translator: 'Muhammad Sarwar',
    usage: 'review_required',
  }
}
