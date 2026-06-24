import type { CorpusMatchedField, CorpusSearchResult } from '@wilayah/data/browser'
import type {
  ContentItem,
  CorpusContentItem,
  CorpusLine,
  CorpusLineRole,
  CorpusTextEmphasis,
  SegmentRole,
  SourceCitation,
  TextSegment,
  TextStyle,
} from '@wilayah/domain'

import type { PresenterSearchResult } from './presenter-search'

interface CorpusPresenterAdapterOptions {
  now?: string
}

export function corpusItemToPresenterContentItem(
  item: CorpusContentItem,
  options: CorpusPresenterAdapterOptions = {},
): ContentItem {
  const timestamp = getPresenterTimestamp(item, options)

  return {
    id: item.id,
    kind: getPresenterContentKind(item),
    title: getPresenterTitle(item),
    segments: [
      ...item.passage.lines.map(corpusLineToPresenterSegment),
      ...item.passage.translations.flatMap((translation) =>
        translation.lines.map(corpusLineToPresenterSegment),
      ),
    ],
    source: getPresenterSourceCitation(item),
    tags: getPresenterTags(item),
    moderationState: item.work.moderationState,
    createdAt: timestamp,
    updatedAt: timestamp,
    sequence: {
      id: item.work.id,
      sortKey: item.passage.sortKey,
    },
  }
}

export function corpusSearchResultToPresenterSearchResult(
  result: CorpusSearchResult,
  options: CorpusPresenterAdapterOptions = {},
): PresenterSearchResult {
  return {
    item: corpusItemToPresenterContentItem(result.item, options),
    matchedFields: corpusMatchedFieldsToPresenterMatchedFields(result.matchedFields),
  }
}

export function corpusMatchedFieldsToPresenterMatchedFields(
  fields: readonly CorpusMatchedField[],
): PresenterSearchResult['matchedFields'] {
  return [...new Set(fields.map(corpusMatchedFieldToPresenterMatchedField))]
}

function corpusLineToPresenterSegment(line: CorpusLine): TextSegment {
  const style = corpusTextEmphasisToPresenterStyle(line.emphasis)

  return {
    id: line.id,
    role: corpusLineRoleToPresenterRole(line.role),
    text: line.text,
    language: line.language,
    direction: line.direction,
    ...(line.semanticRole ? { semanticRole: line.semanticRole } : {}),
    ...(line.semanticConfidence ? { semanticConfidence: line.semanticConfidence } : {}),
    ...(line.semanticMethod ? { semanticMethod: line.semanticMethod } : {}),
    ...(style ? { style } : {}),
  }
}

function corpusLineRoleToPresenterRole(role: CorpusLineRole): SegmentRole {
  if (role === 'source') {
    return 'primary'
  }

  if (role === 'note') {
    return 'metadata'
  }

  return role
}

function corpusTextEmphasisToPresenterStyle(
  emphasis: readonly CorpusTextEmphasis[] | undefined,
): TextStyle | undefined {
  if (!emphasis?.length) {
    return undefined
  }

  const style: TextStyle = {}

  for (const item of emphasis) {
    if (item.kind === 'highlight') {
      style.highlighted = true
    }

    if (item.kind === 'strong' || item.kind === 'soft') {
      style.emphasis = item.kind
    }

    if (item.color) {
      style.color = item.color
    }

    if (item.backgroundColor) {
      style.backgroundColor = item.backgroundColor
    }
  }

  return Object.keys(style).length > 0 ? style : undefined
}

function getPresenterContentKind(item: CorpusContentItem): ContentItem['kind'] {
  if (item.work.kind === 'quran') {
    return 'quran_verse'
  }

  return item.work.kind
}

function getPresenterTitle(item: CorpusContentItem): string {
  const workLabel = getPresenterWorkLabel(item)

  if (!item.passage.referenceLabel) {
    return workLabel
  }

  if (item.work.kind === 'quran') {
    return `${workLabel} ${item.passage.referenceLabel}`
  }

  return `${workLabel} - ${item.passage.referenceLabel}`
}

function getPresenterSourceCitation(item: CorpusContentItem): SourceCitation {
  const translator = getPresenterTranslator(item)

  return {
    sourceKind: item.work.source.sourceKind,
    label: item.work.source.citationLabel,
    referenceLabel: item.passage.referenceLabel,
    workLabel: getPresenterWorkLabel(item),
    ...(item.work.subtitle ? { workSecondaryLabel: item.work.subtitle } : {}),
    sourceDetailLabel: translator
      ? `${item.work.source.name} - ${translator}`
      : item.work.source.name,
    ...(item.work.source.url ? { url: item.work.source.url } : {}),
    ...(translator ? { translator } : {}),
    sourceId: item.id,
  }
}

function getPresenterWorkLabel(item: CorpusContentItem): string {
  if (item.work.kind === 'hadith') {
    return (
      item.work.hierarchy?.find((node) => node.kind === 'collection')?.label ??
      item.work.title
    )
  }

  return item.work.title
}

function getPresenterTranslator(item: CorpusContentItem): string | undefined {
  return (
    item.work.source.translator ??
    item.passage.translations.find((translation) => translation.translator)?.translator ??
    item.passage.translations.find((translation) => translation.source.translator)?.source
      .translator
  )
}

function getPresenterTimestamp(
  item: CorpusContentItem,
  options: CorpusPresenterAdapterOptions,
): string {
  return options.now ?? item.work.source.importedAt ?? new Date().toISOString()
}

function getPresenterTags(item: CorpusContentItem): ContentItem['tags'] {
  const tagsById = new Map(
    [...item.work.tags, ...item.passage.tags].map((tag) => [tag.id, tag]),
  )

  return [...tagsById.values()]
}

function corpusMatchedFieldToPresenterMatchedField(
  field: CorpusMatchedField,
): PresenterSearchResult['matchedFields'][number] {
  if (field === 'source_text' || field === 'translation' || field === 'transliteration') {
    return 'segment'
  }

  if (field === 'reference' || field === 'source') {
    return 'source'
  }

  return field
}
