import { createCorpusId } from '@wilayah/domain'
import type {
  CorpusContentItem,
  CorpusLine,
  CorpusPassageKind,
  CorpusSource,
  CorpusTag,
  CorpusWorkKind,
  ModerationState,
} from '@wilayah/domain'

export interface DuasOrgV2Data {
  id: string
  title: string
  featured?: boolean
  relatedLinks?: readonly DuasOrgV2Link[]
  duas?: readonly DuasOrgV2Block[]
  meta?: Record<string, unknown>
}

export interface DuasOrgV2Block {
  type?: string
  id?: string
  title?: string
  description?: string
  content?: string
  arabic?: string
  transliteration?: string
  translation?: string
  segments?: readonly DuasOrgV2Segment[]
  audio?: string
  youtube?: string
  reference?: string
  tags?: readonly string[]
  meta?: Record<string, unknown>
  buttons?: readonly DuasOrgV2Link[]
}

export interface DuasOrgV2Link {
  text: string
  url?: string
  link?: string
  color?: string
}

export type DuasOrgV2Segment =
  | {
      readonly type: 'instruction'
      readonly text: string
    }
  | {
      readonly type?: undefined
      readonly arabic: string
      readonly transliteration: string
      readonly translation: string
    }

export interface CreateDuasOrgV2CorpusItemsInput {
  data: DuasOrgV2Data
  workId: string
  workKind: Extract<CorpusWorkKind, 'dua' | 'ziyarat'>
  source: CorpusSource
  tags: readonly CorpusTag[]
  title?: string
  subtitle?: string
  moderationState?: ModerationState
  passageKind?: Extract<CorpusPassageKind, 'dua_line_group' | 'ziyarat_line_group'>
}

export function createDuasOrgV2CorpusItems(
  input: CreateDuasOrgV2CorpusItemsInput,
): readonly CorpusContentItem[] {
  const blocks = getStandardDuaBlocks(input.data)
  const segments = blocks.flatMap((block) => block.segments ?? [])

  if (segments.length === 0) {
    throw new Error(`${input.data.id} must include at least one dua segment`)
  }

  return segments.map((segment, index) =>
    createDuasOrgV2CorpusItem(input, segment, index + 1),
  )
}

export function validateDuasOrgV2Data(data: DuasOrgV2Data): readonly string[] {
  const errors: string[] = []
  const blocks = getStandardDuaBlocks(data)

  if (blocks.length === 0) {
    errors.push(`${data.id} must include at least one standard dua block`)
  }

  for (const block of blocks) {
    if (!block.segments?.length) {
      errors.push(`${data.id}:${block.id ?? 'block'} must include segments`)
      continue
    }

    block.segments.forEach((segment, index) => {
      const segmentLabel = `${data.id}:${block.id ?? 'block'}:segment:${index + 1}`

      if (isDuasOrgInstructionSegment(segment)) {
        if (!segment.text.trim()) {
          errors.push(`${segmentLabel} instruction text is required`)
        }
        return
      }

      if (!segment.arabic.trim()) {
        errors.push(`${segmentLabel} Arabic text is required`)
      }

      if (!segment.transliteration.trim()) {
        errors.push(`${segmentLabel} transliteration is required`)
      }

      if (!segment.translation.trim()) {
        errors.push(`${segmentLabel} translation is required`)
      }
    })
  }

  return errors
}

function createDuasOrgV2CorpusItem(
  input: CreateDuasOrgV2CorpusItemsInput,
  segment: DuasOrgV2Segment,
  position: number,
): CorpusContentItem {
  const workId = createCorpusId(input.workId)
  const sortKey = String(position).padStart(3, '0')
  const passageId = createCorpusId(workId, 'passage', sortKey)

  return {
    id: passageId,
    work: {
      id: workId,
      kind: input.workKind,
      title: input.title ?? input.data.title,
      source: input.source,
      tags: input.tags,
      moderationState: input.moderationState ?? 'review_pending',
      owner: { type: 'local' },
      language: 'ar',
      ...(input.subtitle ? { subtitle: input.subtitle } : {}),
    },
    passage: {
      id: passageId,
      workId,
      kind: input.passageKind ?? getDefaultPassageKind(input.workKind),
      referenceLabel: isDuasOrgInstructionSegment(segment)
        ? `Instruction ${position}`
        : `Line ${position}`,
      sortKey,
      lines: createDuasOrgV2PassageLines(passageId, segment),
      translations: isDuasOrgInstructionSegment(segment)
        ? []
        : [
            {
              id: createCorpusId(passageId, 'translation-layer', 'en-duas-org'),
              language: 'en',
              direction: 'ltr',
              source: input.source,
              lines: [
                {
                  id: createCorpusId(passageId, 'translation', 'en', '1'),
                  role: 'translation',
                  text: segment.translation,
                  language: 'en',
                  direction: 'ltr',
                },
              ],
              ...(input.source.translator ? { translator: input.source.translator } : {}),
            },
            {
              id: createCorpusId(passageId, 'transliteration-layer', 'duas-org'),
              language: 'en',
              direction: 'ltr',
              source: input.source,
              lines: [
                {
                  id: createCorpusId(passageId, 'transliteration', '1'),
                  role: 'transliteration',
                  text: segment.transliteration,
                  language: 'en',
                  direction: 'ltr',
                },
              ],
              ...(input.source.translator ? { translator: input.source.translator } : {}),
            },
          ],
      tags: [],
      presentation: {
        defaultOutputLook: 'full',
        preferredLineCount: 1,
        ...(isDuasOrgInstructionSegment(segment) ? { groupLabel: 'Instruction' } : {}),
      },
    },
  }
}

function createDuasOrgV2PassageLines(
  passageId: string,
  segment: DuasOrgV2Segment,
): readonly CorpusLine[] {
  if (isDuasOrgInstructionSegment(segment)) {
    return [
      {
        id: createCorpusId(passageId, 'instruction', '1'),
        role: 'instruction',
        text: segment.text,
        language: 'en',
        direction: 'ltr',
      },
    ]
  }

  return [
    {
      id: createCorpusId(passageId, 'source', '1'),
      role: 'source',
      text: segment.arabic,
      language: 'ar',
      direction: 'rtl',
    },
  ]
}

function getStandardDuaBlocks(data: DuasOrgV2Data): readonly DuasOrgV2Block[] {
  const blocks = data.duas?.length
    ? data.duas
    : [{ type: 'dua', id: data.id, title: data.title, segments: [] }]

  return blocks.filter((block) => !block.type || block.type === 'dua')
}

function getDefaultPassageKind(
  workKind: Extract<CorpusWorkKind, 'dua' | 'ziyarat'>,
): Extract<CorpusPassageKind, 'dua_line_group' | 'ziyarat_line_group'> {
  return workKind === 'ziyarat' ? 'ziyarat_line_group' : 'dua_line_group'
}

function isDuasOrgInstructionSegment(
  segment: DuasOrgV2Segment,
): segment is Extract<DuasOrgV2Segment, { readonly type: 'instruction' }> {
  return segment.type === 'instruction'
}
