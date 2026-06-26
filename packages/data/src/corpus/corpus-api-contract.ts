import type {
  CorpusContentItem,
  CorpusHierarchyNode,
  CorpusLine,
  CorpusPassage,
  CorpusPresentationHints,
  CorpusSource,
  CorpusTag,
  CorpusTranslation,
  CorpusWork,
} from '@wilayah/domain'

import type {
  CorpusMatchedField,
  CorpusSearchQuery,
  CorpusSearchResult,
  CorpusSourceSummary,
} from './corpus-repository'

export interface CorpusApiSourceResponse {
  sourceKind: string
  name: string
  citationLabel: string
  url?: string
  importedAt?: string
  license?: string
  provenanceNote?: string
  translator?: string
  usage?: string
}

export interface CorpusApiTagResponse {
  id: string
  label: string
  category: string
}

export interface CorpusApiHierarchyNodeResponse {
  id: string
  kind: string
  label: string
  number?: number
  sourceReference?: string
}

export interface CorpusApiLineResponse {
  id: string
  role: string
  text: string
  language: string
  direction: string
  semanticRole?: string
  semanticConfidence?: number
  semanticMethod?: string
  emphasis?: readonly {
    kind: string
    label?: string
    color?: string
    backgroundColor?: string
  }[]
}

export interface CorpusApiTranslationResponse {
  id: string
  language: string
  direction: string
  source: CorpusApiSourceResponse
  lines: readonly CorpusApiLineResponse[]
  translator?: string
}

export interface CorpusApiPresentationHintsResponse {
  defaultOutputLook?: string
  preferredLineCount?: number
  groupLabel?: string
}

export interface CorpusApiWorkResponse {
  id: string
  kind: string
  title: string
  source: CorpusApiSourceResponse
  tags: readonly CorpusApiTagResponse[]
  moderationState: string
  owner: CorpusWork['owner']
  subtitle?: string
  language?: string
  hierarchy?: readonly CorpusApiHierarchyNodeResponse[]
}

export interface CorpusApiPassageResponse {
  id: string
  workId: string
  kind: string
  referenceLabel: string
  sortKey: string
  lines: readonly CorpusApiLineResponse[]
  translations: readonly CorpusApiTranslationResponse[]
  tags: readonly CorpusApiTagResponse[]
  presentation?: CorpusApiPresentationHintsResponse
  hierarchy?: readonly CorpusApiHierarchyNodeResponse[]
}

export interface CorpusApiContentItemResponse {
  id: string
  work: CorpusApiWorkResponse
  passage: CorpusApiPassageResponse
}

export interface CorpusApiSearchResultResponse {
  item: CorpusApiContentItemResponse
  matchedFields: readonly CorpusMatchedField[]
}

export interface CorpusApiSearchResponse {
  query: {
    term: string
    limit?: number
    sourceKinds?: readonly string[]
    workKinds?: readonly string[]
  }
  results: readonly CorpusApiSearchResultResponse[]
}

export interface CorpusApiSourcesResponse {
  sources: readonly (CorpusApiSourceResponse & { id: string; language?: string })[]
}

export function createCorpusApiSearchResponse(
  query: CorpusSearchQuery,
  results: readonly CorpusSearchResult[],
): CorpusApiSearchResponse {
  return {
    query: {
      term: query.term,
      ...(query.limit ? { limit: query.limit } : {}),
      ...(query.sourceKinds ? { sourceKinds: query.sourceKinds } : {}),
      ...(query.workKinds ? { workKinds: query.workKinds } : {}),
    },
    results: results.map(serializeCorpusSearchResult),
  }
}

export function createCorpusApiSourcesResponse(
  sources: readonly CorpusSourceSummary[],
): CorpusApiSourcesResponse {
  return {
    sources: sources.map((source) => ({
      id: source.id,
      ...serializeCorpusSource(source),
      ...(source.language ? { language: source.language } : {}),
    })),
  }
}

export function serializeCorpusSearchResult(
  result: CorpusSearchResult,
): CorpusApiSearchResultResponse {
  return {
    item: serializeCorpusContentItem(result.item),
    matchedFields: result.matchedFields,
  }
}

export function serializeCorpusContentItem(
  item: CorpusContentItem,
): CorpusApiContentItemResponse {
  return {
    id: item.id,
    work: serializeCorpusWork(item.work),
    passage: serializeCorpusPassage(item.passage),
  }
}

export function serializeCorpusWork(work: CorpusWork): CorpusApiWorkResponse {
  return {
    id: work.id,
    kind: work.kind,
    title: work.title,
    source: serializeCorpusSource(work.source),
    tags: work.tags.map(serializeCorpusTag),
    moderationState: work.moderationState,
    owner: work.owner,
    ...(work.subtitle ? { subtitle: work.subtitle } : {}),
    ...(work.language ? { language: work.language } : {}),
    ...(work.hierarchy ? { hierarchy: work.hierarchy.map(serializeHierarchyNode) } : {}),
  }
}

export function serializeCorpusPassage(passage: CorpusPassage): CorpusApiPassageResponse {
  return {
    id: passage.id,
    workId: passage.workId,
    kind: passage.kind,
    referenceLabel: passage.referenceLabel,
    sortKey: passage.sortKey,
    lines: passage.lines.map(serializeCorpusLine),
    translations: passage.translations.map(serializeCorpusTranslation),
    tags: passage.tags.map(serializeCorpusTag),
    ...(passage.presentation
      ? { presentation: serializePresentationHints(passage.presentation) }
      : {}),
    ...(passage.hierarchy
      ? { hierarchy: passage.hierarchy.map(serializeHierarchyNode) }
      : {}),
  }
}

function serializeCorpusTranslation(
  translation: CorpusTranslation,
): CorpusApiTranslationResponse {
  return {
    id: translation.id,
    language: translation.language,
    direction: translation.direction,
    source: serializeCorpusSource(translation.source),
    lines: translation.lines.map(serializeCorpusLine),
    ...(translation.translator ? { translator: translation.translator } : {}),
  }
}

function serializeCorpusLine(line: CorpusLine): CorpusApiLineResponse {
  return {
    id: line.id,
    role: line.role,
    text: line.text,
    language: line.language,
    direction: line.direction,
    ...(line.semanticRole ? { semanticRole: line.semanticRole } : {}),
    ...(line.semanticConfidence ? { semanticConfidence: line.semanticConfidence } : {}),
    ...(line.semanticMethod ? { semanticMethod: line.semanticMethod } : {}),
    ...(line.emphasis ? { emphasis: line.emphasis } : {}),
  }
}

function serializeCorpusSource(source: CorpusSource): CorpusApiSourceResponse {
  return {
    sourceKind: source.sourceKind,
    name: source.name,
    citationLabel: source.citationLabel,
    ...(source.url ? { url: source.url } : {}),
    ...(source.importedAt ? { importedAt: source.importedAt } : {}),
    ...(source.license ? { license: source.license } : {}),
    ...(source.provenanceNote ? { provenanceNote: source.provenanceNote } : {}),
    ...(source.translator ? { translator: source.translator } : {}),
    ...(source.usage ? { usage: source.usage } : {}),
  }
}

function serializeCorpusTag(tag: CorpusTag): CorpusApiTagResponse {
  return {
    id: tag.id,
    label: tag.label,
    category: tag.category,
  }
}

function serializeHierarchyNode(
  node: CorpusHierarchyNode,
): CorpusApiHierarchyNodeResponse {
  return {
    id: node.id,
    kind: node.kind,
    label: node.label,
    ...(node.number ? { number: node.number } : {}),
    ...(node.sourceReference ? { sourceReference: node.sourceReference } : {}),
  }
}

function serializePresentationHints(
  presentation: CorpusPresentationHints,
): CorpusApiPresentationHintsResponse {
  return {
    ...(presentation.defaultOutputLook
      ? { defaultOutputLook: presentation.defaultOutputLook }
      : {}),
    ...(presentation.preferredLineCount
      ? { preferredLineCount: presentation.preferredLineCount }
      : {}),
    ...(presentation.groupLabel ? { groupLabel: presentation.groupLabel } : {}),
  }
}
