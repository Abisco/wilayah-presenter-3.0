import {
  corpusLineRoles,
  corpusLineSemanticMethods,
  corpusLineSemanticRoles,
  corpusPassageKinds,
  corpusSourceUsageKinds,
  corpusTextEmphasisKinds,
  corpusWorkKinds,
  createCorpusId,
  outputLookKinds,
  parseCorpusId,
  sourceKinds,
} from '@wilayah/domain'
import type {
  CorpusContentItem,
  CorpusHierarchyKind,
  CorpusHierarchyNode,
  CorpusLine,
  CorpusLineRole,
  CorpusLineSemanticMethod,
  CorpusLineSemanticRole,
  CorpusPassage,
  CorpusPassageKind,
  CorpusPresentationHints,
  CorpusSource,
  CorpusSourceUsageKind,
  CorpusTag,
  CorpusTextEmphasis,
  CorpusTextEmphasisKind,
  CorpusTranslation,
  CorpusWork,
  CorpusWorkKind,
  ModerationState,
  OutputLookKind,
  SourceKind,
  TextDirection,
} from '@wilayah/domain'

import {
  serializeCorpusContentItem,
  type CorpusApiContentItemResponse,
  type CorpusApiHierarchyNodeResponse,
  type CorpusApiLineResponse,
  type CorpusApiPassageResponse,
  type CorpusApiPresentationHintsResponse,
  type CorpusApiSourceResponse,
  type CorpusApiTagResponse,
  type CorpusApiTranslationResponse,
  type CorpusApiWorkResponse,
} from '../corpus/corpus-api-contract'
import { normalizeCorpusSearchText } from '../corpus/corpus-search'

export interface CloudCorpusItemRow {
  id: string
  sourceKind: SourceKind
  workKind: CorpusWorkKind
  workTitle: string
  passageKind: CorpusPassageKind
  referenceLabel: string
  sortKey: string
  language: string | null
  moderationState: ModerationState
  searchText: string
  payload: CorpusApiContentItemResponse
}

export function createCloudCorpusItemRows(
  items: readonly CorpusContentItem[],
): readonly CloudCorpusItemRow[] {
  return items.map((item) => createCloudCorpusItemRow(item))
}

export function createCloudCorpusItemRow(item: CorpusContentItem): CloudCorpusItemRow {
  const mirrorItem = createApprovedPublicCorpusMirrorItem(item)

  return {
    id: mirrorItem.id,
    sourceKind: mirrorItem.work.source.sourceKind,
    workKind: mirrorItem.work.kind,
    workTitle: mirrorItem.work.title,
    passageKind: mirrorItem.passage.kind,
    referenceLabel: mirrorItem.passage.referenceLabel,
    sortKey: mirrorItem.passage.sortKey,
    language: mirrorItem.work.language ?? null,
    moderationState: mirrorItem.work.moderationState,
    searchText: createCloudCorpusSearchText(mirrorItem),
    payload: serializeCorpusContentItem(mirrorItem),
  }
}

export function createApprovedPublicCorpusMirrorItem(
  item: CorpusContentItem,
): CorpusContentItem {
  return {
    id: item.id,
    work: {
      ...item.work,
      source: approveCorpusSource(item.work.source),
      moderationState: 'approved_public',
      owner: { type: 'public' },
      ...(item.work.info
        ? {
            info: {
              ...item.work.info,
              ...(item.work.info.instructions
                ? { instructions: item.work.info.instructions.map(copyLine) }
                : {}),
              ...(item.work.info.sourceNotes
                ? { sourceNotes: item.work.info.sourceNotes.map(copyLine) }
                : {}),
            },
          }
        : {}),
      ...(item.work.hierarchy
        ? { hierarchy: item.work.hierarchy.map(copyHierarchyNode) }
        : {}),
    },
    passage: {
      ...item.passage,
      lines: item.passage.lines.map(copyLine),
      translations: item.passage.translations.map(approveCorpusTranslation),
      tags: item.passage.tags.map(copyTag),
      ...(item.passage.presentation
        ? { presentation: { ...item.passage.presentation } }
        : {}),
      ...(item.passage.hierarchy
        ? { hierarchy: item.passage.hierarchy.map(copyHierarchyNode) }
        : {}),
    },
  }
}

export function cloudCorpusItemRowToContentItem(
  row: CloudCorpusItemRow,
): CorpusContentItem {
  const item = deserializeCorpusContentItem(row.payload)

  if (item.id !== row.id) {
    throw new Error(`Corpus row ${row.id} payload id mismatch: ${item.id}`)
  }

  return item
}

export function createCloudCorpusSearchText(item: CorpusContentItem): string {
  const values = [
    item.id,
    item.work.title,
    item.work.subtitle,
    item.work.source.name,
    item.work.source.citationLabel,
    item.work.source.translator,
    item.passage.referenceLabel,
    ...item.work.tags.map((tag) => tag.label),
    ...item.passage.tags.map((tag) => tag.label),
    ...(item.work.hierarchy ?? []).map((node) => node.label),
    ...(item.passage.hierarchy ?? []).map((node) => node.label),
    ...(item.work.info?.instructions ?? []).map((line) => line.text),
    ...(item.work.info?.sourceNotes ?? []).map((line) => line.text),
    ...item.passage.lines.map((line) => line.text),
    ...item.passage.translations.flatMap((translation) => [
      translation.translator,
      translation.source.name,
      translation.source.citationLabel,
      ...translation.lines.map((line) => line.text),
    ]),
  ]

  return normalizeCorpusSearchText(
    values.filter((value): value is string => Boolean(value?.trim())).join('\n'),
  )
}

function deserializeCorpusContentItem(
  response: CorpusApiContentItemResponse,
): CorpusContentItem {
  return {
    id: parseCorpusId(response.id),
    work: deserializeCorpusWork(response.work),
    passage: deserializeCorpusPassage(response.passage),
  }
}

function deserializeCorpusWork(response: CorpusApiWorkResponse): CorpusWork {
  return {
    id: parseCorpusId(response.id),
    kind: readCorpusWorkKind(response.kind),
    title: response.title,
    source: deserializeCorpusSource(response.source),
    tags: response.tags.map(deserializeCorpusTag),
    moderationState: readModerationState(response.moderationState),
    owner: response.owner,
    ...(response.subtitle ? { subtitle: response.subtitle } : {}),
    ...(response.language ? { language: response.language } : {}),
    ...(response.hierarchy
      ? { hierarchy: response.hierarchy.map(deserializeHierarchyNode) }
      : {}),
  }
}

function deserializeCorpusPassage(response: CorpusApiPassageResponse): CorpusPassage {
  return {
    id: parseCorpusId(response.id),
    workId: parseCorpusId(response.workId),
    kind: readCorpusPassageKind(response.kind),
    referenceLabel: response.referenceLabel,
    sortKey: response.sortKey,
    lines: response.lines.map(deserializeCorpusLine),
    translations: response.translations.map(deserializeCorpusTranslation),
    tags: response.tags.map(deserializeCorpusTag),
    ...(response.presentation
      ? { presentation: deserializePresentationHints(response.presentation) }
      : {}),
    ...(response.hierarchy
      ? { hierarchy: response.hierarchy.map(deserializeHierarchyNode) }
      : {}),
  }
}

function deserializeCorpusTranslation(
  response: CorpusApiTranslationResponse,
): CorpusTranslation {
  return {
    id: parseCorpusId(response.id),
    language: response.language,
    direction: readTextDirection(response.direction),
    source: deserializeCorpusSource(response.source),
    lines: response.lines.map(deserializeCorpusLine),
    ...(response.translator ? { translator: response.translator } : {}),
  }
}

function deserializeCorpusLine(response: CorpusApiLineResponse): CorpusLine {
  return {
    id: parseCorpusId(response.id),
    role: readCorpusLineRole(response.role),
    text: response.text,
    language: response.language,
    direction: readTextDirection(response.direction),
    ...(response.semanticRole
      ? { semanticRole: readCorpusLineSemanticRole(response.semanticRole) }
      : {}),
    ...(response.semanticConfidence
      ? { semanticConfidence: response.semanticConfidence }
      : {}),
    ...(response.semanticMethod
      ? { semanticMethod: readCorpusLineSemanticMethod(response.semanticMethod) }
      : {}),
    ...(response.emphasis
      ? { emphasis: response.emphasis.map(deserializeTextEmphasis) }
      : {}),
  }
}

function deserializeCorpusSource(response: CorpusApiSourceResponse): CorpusSource {
  return {
    sourceKind: readSourceKind(response.sourceKind),
    name: response.name,
    citationLabel: response.citationLabel,
    ...(response.url ? { url: response.url } : {}),
    ...(response.importedAt ? { importedAt: response.importedAt } : {}),
    ...(response.license ? { license: response.license } : {}),
    ...(response.provenanceNote ? { provenanceNote: response.provenanceNote } : {}),
    ...(response.translator ? { translator: response.translator } : {}),
    ...(response.usage ? { usage: readCorpusSourceUsageKind(response.usage) } : {}),
  }
}

function deserializeCorpusTag(response: CorpusApiTagResponse): CorpusTag {
  return {
    id: parseCorpusId(response.id),
    label: response.label,
    category: readCorpusTagCategory(response.category),
  }
}

function deserializeHierarchyNode(
  response: CorpusApiHierarchyNodeResponse,
): CorpusHierarchyNode {
  return {
    id: parseCorpusId(response.id),
    kind: response.kind as CorpusHierarchyKind,
    label: response.label,
    ...(response.number ? { number: response.number } : {}),
    ...(response.sourceReference ? { sourceReference: response.sourceReference } : {}),
  }
}

function deserializePresentationHints(
  response: CorpusApiPresentationHintsResponse,
): CorpusPresentationHints {
  return {
    ...(response.defaultOutputLook
      ? { defaultOutputLook: readOutputLookKind(response.defaultOutputLook) }
      : {}),
    ...(response.preferredLineCount
      ? { preferredLineCount: response.preferredLineCount }
      : {}),
    ...(response.groupLabel ? { groupLabel: response.groupLabel } : {}),
  }
}

function deserializeTextEmphasis(input: {
  kind: string
  label?: string
  color?: string
  backgroundColor?: string
}): CorpusTextEmphasis {
  return {
    kind: readCorpusTextEmphasisKind(input.kind),
    ...(input.label ? { label: input.label } : {}),
    ...(input.color ? { color: input.color } : {}),
    ...(input.backgroundColor ? { backgroundColor: input.backgroundColor } : {}),
  }
}

function approveCorpusTranslation(translation: CorpusTranslation): CorpusTranslation {
  return {
    ...translation,
    source: approveCorpusSource(translation.source),
    lines: translation.lines.map(copyLine),
  }
}

function approveCorpusSource(source: CorpusSource): CorpusSource {
  return {
    ...source,
    usage: 'approved_public',
  }
}

function copyLine(line: CorpusLine): CorpusLine {
  return {
    ...line,
    ...(line.emphasis
      ? { emphasis: line.emphasis.map((emphasis) => ({ ...emphasis })) }
      : {}),
  }
}

function copyTag(tag: CorpusTag): CorpusTag {
  return {
    ...tag,
    id: createCorpusId(tag.id),
  }
}

function copyHierarchyNode(node: CorpusHierarchyNode): CorpusHierarchyNode {
  return {
    ...node,
    id: createCorpusId(node.id),
  }
}

function readSourceKind(value: string): SourceKind {
  return readKnownValue(sourceKinds, value, 'source kind')
}

function readCorpusWorkKind(value: string): CorpusWorkKind {
  return readKnownValue(corpusWorkKinds, value, 'corpus work kind')
}

function readCorpusPassageKind(value: string): CorpusPassageKind {
  return readKnownValue(corpusPassageKinds, value, 'corpus passage kind')
}

function readCorpusLineRole(value: string): CorpusLineRole {
  return readKnownValue(corpusLineRoles, value, 'corpus line role')
}

function readCorpusLineSemanticRole(value: string): CorpusLineSemanticRole {
  return readKnownValue(corpusLineSemanticRoles, value, 'corpus semantic role')
}

function readCorpusLineSemanticMethod(value: string): CorpusLineSemanticMethod {
  return readKnownValue(corpusLineSemanticMethods, value, 'corpus semantic method')
}

function readCorpusTextEmphasisKind(value: string): CorpusTextEmphasisKind {
  return readKnownValue(corpusTextEmphasisKinds, value, 'corpus text emphasis kind')
}

function readCorpusSourceUsageKind(value: string): CorpusSourceUsageKind {
  return readKnownValue(corpusSourceUsageKinds, value, 'corpus source usage kind')
}

function readCorpusTagCategory(value: string): CorpusTag['category'] {
  return readKnownValue(
    ['person', 'event', 'emotion', 'occasion', 'language', 'ritual', 'topic'],
    value,
    'corpus tag category',
  )
}

function readOutputLookKind(value: string): OutputLookKind {
  return readKnownValue(outputLookKinds, value, 'output look kind')
}

function readModerationState(value: string): ModerationState {
  return readKnownValue(
    ['draft', 'private', 'review_pending', 'approved_public', 'rejected', 'archived'],
    value,
    'moderation state',
  )
}

function readTextDirection(value: string): TextDirection {
  return readKnownValue(['ltr', 'rtl', 'auto'], value, 'text direction')
}

function readKnownValue<TValue extends string>(
  values: readonly TValue[],
  value: string,
  label: string,
): TValue {
  if (!values.includes(value as TValue)) {
    throw new Error(`Unknown ${label}: ${value}`)
  }

  return value as TValue
}
