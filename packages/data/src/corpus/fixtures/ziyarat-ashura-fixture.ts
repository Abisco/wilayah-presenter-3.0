import { createCorpusId } from '@wilayah/domain'
import type { CorpusContentItem, CorpusLine, CorpusSource } from '@wilayah/domain'

import {
  type ZiyaratAshuraSegmentData,
  ziyaratAshuraSegments,
} from './ziyarat-ashura-source-data'

const source: CorpusSource = {
  sourceKind: 'duas_org',
  name: 'Duas.org',
  citationLabel: 'Ziyarat Ashura of Imam Hussain (as), Duas.org',
  url: 'https://www.duas.org/ashura/z_ashura.htm',
  importedAt: '2026-06-21T00:00:00.000Z',
  usage: 'review_required',
}

const workId = createCorpusId('ziyarat', 'ashura')

const instructionLines: readonly CorpusLine[] = [
  {
    id: createCorpusId(workId, 'instruction', 'distance-method'),
    role: 'instruction',
    text: 'The source includes a method for reciting Ziyarat Ashura from a distance and repeating selected salutations one hundred times.',
    language: 'en',
    direction: 'ltr',
  },
]

const fullZiyaratSource: CorpusSource = {
  sourceKind: 'duas_org',
  name: 'Duas.org',
  citationLabel: 'Ziyarat Ashura of Imam Hussain (as), Duas.org',
  url: 'https://www.duas.org/ziyarat-imam-hussain-ashura.html',
  importedAt: '2026-06-21T00:00:00.000Z',
  usage: 'review_required',
}

export function createZiyaratAshuraFixture(): CorpusContentItem {
  const passageId = createCorpusId(workId, 'passage', 'opening-salams')

  return {
    id: passageId,
    work: {
      id: workId,
      kind: 'ziyarat',
      title: 'Ziyarat Ashura',
      subtitle: 'Imam Hussain (as)',
      language: 'ar',
      source,
      tags: [
        {
          id: createCorpusId(workId, 'tag', 'imam-hussain'),
          label: 'Imam Hussain',
          category: 'person',
        },
        {
          id: createCorpusId(workId, 'tag', 'ashura'),
          label: 'Ashura',
          category: 'occasion',
        },
      ],
      moderationState: 'review_pending',
      owner: { type: 'local' },
      info: {
        instructions: instructionLines,
        sourceNotes: [
          {
            id: createCorpusId(workId, 'source-note', 'recommendation'),
            role: 'note',
            text: 'Duas.org describes this ziyarat as highly recommended for continuous recitation over forty days.',
            language: 'en',
            direction: 'ltr',
          },
        ],
      },
    },
    passage: {
      id: passageId,
      workId,
      kind: 'ziyarat_line_group',
      referenceLabel: 'Opening salutations',
      sortKey: '001',
      lines: [
        {
          id: createCorpusId(passageId, 'source', '1'),
          role: 'source',
          text: 'ٱلسَّلَامُ عَلَيْكَ يَا أَبَا عَبْدِ ٱللَّهِ',
          language: 'ar',
          direction: 'rtl',
        },
        {
          id: createCorpusId(passageId, 'source', '2'),
          role: 'source',
          text: 'ٱلسَّلَامُ عَلَيْكَ يَا بْنَ رَسُولِ ٱللَّهِ',
          language: 'ar',
          direction: 'rtl',
        },
      ],
      translations: [
        {
          id: createCorpusId(passageId, 'translation-layer', 'en-duas-org'),
          language: 'en',
          direction: 'ltr',
          source,
          lines: [
            {
              id: createCorpusId(passageId, 'translation', 'en', '1'),
              role: 'translation',
              text: 'Peace be upon you, O Aba-Abdullah.',
              language: 'en',
              direction: 'ltr',
            },
            {
              id: createCorpusId(passageId, 'translation', 'en', '2'),
              role: 'translation',
              text: "Peace be upon you, O son of Allah's Messenger.",
              language: 'en',
              direction: 'ltr',
            },
          ],
        },
        {
          id: createCorpusId(passageId, 'transliteration-layer', 'duas-org'),
          language: 'en',
          direction: 'ltr',
          source,
          lines: [
            {
              id: createCorpusId(passageId, 'transliteration', '1'),
              role: 'transliteration',
              text: 'alssalamu `alayka ya aba `abdillahi',
              language: 'en',
              direction: 'ltr',
            },
            {
              id: createCorpusId(passageId, 'transliteration', '2'),
              role: 'transliteration',
              text: 'alssalamu `alayka yabna rasuli allahi',
              language: 'en',
              direction: 'ltr',
            },
          ],
        },
      ],
      tags: [],
      presentation: {
        defaultOutputLook: 'full',
        preferredLineCount: 2,
      },
    },
  }
}

export function createZiyaratAshuraFixtures(): readonly CorpusContentItem[] {
  return ziyaratAshuraSegments.map((segment, index) =>
    createFullZiyaratAshuraItem(segment, index),
  )
}

function createFullZiyaratAshuraItem(
  segment: ZiyaratAshuraSegmentData,
  index: number,
): CorpusContentItem {
  const position = index + 1
  const sortKey = String(position).padStart(3, '0')
  const passageId = createCorpusId(workId, 'passage', sortKey)

  if (isZiyaratInstructionSegment(segment)) {
    return {
      id: passageId,
      work: createFullZiyaratAshuraWork(),
      passage: {
        id: passageId,
        workId,
        kind: 'ziyarat_line_group',
        referenceLabel: `Instruction ${position}`,
        sortKey,
        lines: [
          {
            id: createCorpusId(passageId, 'instruction', '1'),
            role: 'instruction',
            text: normalizeInstructionText(segment.text),
            language: 'en',
            direction: 'ltr',
          },
        ],
        translations: [],
        tags: [],
        presentation: {
          defaultOutputLook: 'full',
          preferredLineCount: 1,
          groupLabel: 'Instruction',
        },
      },
    }
  }

  return {
    id: passageId,
    work: createFullZiyaratAshuraWork(),
    passage: {
      id: passageId,
      workId,
      kind: 'ziyarat_line_group',
      referenceLabel: `Line ${position}`,
      sortKey,
      lines: [
        {
          id: createCorpusId(passageId, 'source', '1'),
          role: 'source',
          text: segment.arabic,
          language: 'ar',
          direction: 'rtl',
        },
      ],
      translations: [
        {
          id: createCorpusId(passageId, 'translation-layer', 'en-duas-org'),
          language: 'en',
          direction: 'ltr',
          source: fullZiyaratSource,
          lines: [
            {
              id: createCorpusId(passageId, 'translation', 'en', '1'),
              role: 'translation',
              text: segment.translation,
              language: 'en',
              direction: 'ltr',
            },
          ],
        },
        {
          id: createCorpusId(passageId, 'transliteration-layer', 'duas-org'),
          language: 'en',
          direction: 'ltr',
          source: fullZiyaratSource,
          lines: [
            {
              id: createCorpusId(passageId, 'transliteration', '1'),
              role: 'transliteration',
              text: segment.transliteration,
              language: 'en',
              direction: 'ltr',
            },
          ],
        },
      ],
      tags: [],
      presentation: {
        defaultOutputLook: 'full',
        preferredLineCount: 1,
      },
    },
  }
}

function createFullZiyaratAshuraWork(): CorpusContentItem['work'] {
  return {
    id: workId,
    kind: 'ziyarat',
    title: 'Ziyarat Ashura',
    subtitle: 'Imam Hussain (as)',
    language: 'ar',
    source: fullZiyaratSource,
    tags: [
      {
        id: createCorpusId(workId, 'tag', 'imam-hussain'),
        label: 'Imam Hussain',
        category: 'person',
      },
      {
        id: createCorpusId(workId, 'tag', 'ashura'),
        label: 'Ashura',
        category: 'occasion',
      },
      {
        id: createCorpusId(workId, 'tag', 'karbala'),
        label: 'Karbala',
        category: 'event',
      },
    ],
    moderationState: 'review_pending',
    owner: { type: 'local' },
    info: {
      sourceNotes: [
        {
          id: createCorpusId(workId, 'source-note', 'ordered-instructions'),
          role: 'note',
          text: 'Recitation instructions are represented as ordered passages so browse mode can present them at the correct point.',
          language: 'en',
          direction: 'ltr',
        },
      ],
    },
  }
}

function normalizeInstructionText(text: string): string {
  return text.replaceAll('**', '').replace(/\s+/g, ' ').trim()
}

function isZiyaratInstructionSegment(
  segment: ZiyaratAshuraSegmentData,
): segment is Extract<ZiyaratAshuraSegmentData, { readonly type: 'instruction' }> {
  return segment.type === 'instruction'
}
