import type { ModerationState, OutputLookKind, SourceKind, TextDirection } from '../index'

export type CorpusId = string & { readonly __brand: 'CorpusId' }

export const corpusWorkKinds = [
  'quran',
  'hadith',
  'dua',
  'ziyarat',
  'noha',
  'matam',
  'marshiya',
  'qasida',
  'announcement',
  'custom_text',
  'saved_deck',
] as const

export type CorpusWorkKind = (typeof corpusWorkKinds)[number]

export const corpusPassageKinds = [
  'quran_verse',
  'hadith',
  'dua_line_group',
  'ziyarat_line_group',
  'noha_stanza',
  'matam_stanza',
  'marshiya_stanza',
  'qasida_stanza',
  'chorus',
  'announcement',
  'custom_text',
  'deck_slide',
] as const

export type CorpusPassageKind = (typeof corpusPassageKinds)[number]

export const corpusLineRoles = [
  'source',
  'translation',
  'transliteration',
  'note',
  'instruction',
  'chorus',
] as const

export type CorpusLineRole = (typeof corpusLineRoles)[number]

export const corpusLineSemanticRoles = ['hadith_attribution', 'hadith_body'] as const

export type CorpusLineSemanticRole = (typeof corpusLineSemanticRoles)[number]

export const corpusLineSemanticMethods = [
  'manual',
  'deterministic',
  'ai_assisted',
] as const

export type CorpusLineSemanticMethod = (typeof corpusLineSemanticMethods)[number]

export const corpusTextEmphasisKinds = ['highlight', 'color', 'strong', 'soft'] as const

export type CorpusTextEmphasisKind = (typeof corpusTextEmphasisKinds)[number]

export const corpusSourceUsageKinds = [
  'approved_local',
  'approved_public',
  'review_required',
] as const

export type CorpusSourceUsageKind = (typeof corpusSourceUsageKinds)[number]

export interface CorpusTextEmphasis {
  kind: CorpusTextEmphasisKind
  label?: string
  color?: string
  backgroundColor?: string
}

export interface CorpusLine {
  id: CorpusId
  role: CorpusLineRole
  text: string
  language: string
  direction: TextDirection
  semanticRole?: CorpusLineSemanticRole
  semanticConfidence?: number
  semanticMethod?: CorpusLineSemanticMethod
  emphasis?: readonly CorpusTextEmphasis[]
}

export interface CorpusSource {
  sourceKind: SourceKind
  name: string
  citationLabel: string
  url?: string
  importedAt?: string
  license?: string
  provenanceNote?: string
  translator?: string
  usage?: CorpusSourceUsageKind
}

export interface CorpusTranslation {
  id: CorpusId
  language: string
  direction: TextDirection
  source: CorpusSource
  lines: readonly CorpusLine[]
  translator?: string
}

export interface CorpusTag {
  id: CorpusId
  label: string
  category: 'person' | 'event' | 'emotion' | 'occasion' | 'language' | 'ritual' | 'topic'
}

export interface CorpusWorkInfo {
  background?: string
  etiquette?: string
  instructions?: readonly CorpusLine[]
  sourceNotes?: readonly CorpusLine[]
}

export interface CorpusPresentationHints {
  defaultOutputLook?: OutputLookKind
  preferredLineCount?: number
  groupLabel?: string
}

export type CorpusHierarchyKind =
  | 'collection'
  | 'volume'
  | 'book'
  | 'chapter'
  | 'section'
  | 'passage'

export interface CorpusHierarchyNode {
  id: CorpusId
  kind: CorpusHierarchyKind
  label: string
  number?: number
  sourceReference?: string
}

export interface CorpusWork {
  id: CorpusId
  kind: CorpusWorkKind
  title: string
  source: CorpusSource
  tags: readonly CorpusTag[]
  moderationState: ModerationState
  owner: CorpusOwner
  subtitle?: string
  language?: string
  info?: CorpusWorkInfo
  hierarchy?: readonly CorpusHierarchyNode[]
}

export interface CorpusPassage {
  id: CorpusId
  workId: CorpusId
  kind: CorpusPassageKind
  referenceLabel: string
  sortKey: string
  lines: readonly CorpusLine[]
  translations: readonly CorpusTranslation[]
  tags: readonly CorpusTag[]
  presentation?: CorpusPresentationHints
  hierarchy?: readonly CorpusHierarchyNode[]
}

export interface CorpusContentItem {
  id: CorpusId
  work: CorpusWork
  passage: CorpusPassage
}

export type CorpusOwner =
  | { type: 'public' }
  | { type: 'workspace'; workspaceId: string }
  | { type: 'personal'; userId: string }
  | { type: 'local' }

export interface CorpusAccessContext {
  public: boolean
  workspaceIds: readonly string[]
  personalUserId: string | null
  includeDrafts: boolean
  includeLocal: boolean
}

export interface CorpusValidationResult {
  valid: boolean
  errors: readonly string[]
}

export const guestCorpusAccess: CorpusAccessContext = {
  public: true,
  workspaceIds: [],
  personalUserId: null,
  includeDrafts: false,
  includeLocal: true,
}

export function canAccessCorpusWork(
  work: CorpusWork,
  access: CorpusAccessContext,
): boolean {
  if (!canAccessModerationState(work.moderationState, access)) {
    return false
  }

  if (work.owner.type === 'public') {
    return access.public && work.moderationState === 'approved_public'
  }

  if (work.owner.type === 'workspace') {
    return access.workspaceIds.includes(work.owner.workspaceId)
  }

  if (work.owner.type === 'personal') {
    return access.personalUserId === work.owner.userId
  }

  return access.includeLocal
}

export function validateCorpusWork(work: CorpusWork): CorpusValidationResult {
  const errors: string[] = []
  const isReligiousWork = isReligiousCorpusWorkKind(work.kind)

  if (work.title.trim().length === 0) {
    errors.push(`${work.id} must include a title`)
  }

  if (work.source.name.trim().length === 0) {
    errors.push(`${work.id} must include a source name`)
  }

  if (work.source.citationLabel.trim().length === 0) {
    errors.push(`${work.id} must include a source citation label`)
  }

  if (isReligiousWork && work.source.sourceKind === 'manual') {
    errors.push(`${work.id} religious content cannot use manual-only provenance`)
  }

  if (work.owner.type === 'public' && work.moderationState !== 'approved_public') {
    errors.push(`${work.id} public corpus items must be approved_public`)
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

export function isReligiousCorpusWorkKind(kind: CorpusWorkKind): boolean {
  return !['announcement', 'custom_text', 'saved_deck'].includes(kind)
}

export function createCorpusId(...parts: readonly [string, ...string[]]): CorpusId {
  const normalizedParts = parts.map((part) => part.trim())
  const emptyPart = normalizedParts.find((part) => part.length === 0)

  if (emptyPart !== undefined) {
    throw new Error('Corpus ids cannot include empty parts')
  }

  const id = normalizedParts.join(':')

  if (isDatabaseShapedId(id)) {
    throw new Error('Corpus ids must not be raw database ids')
  }

  return id as CorpusId
}

export function parseCorpusId(value: string): CorpusId {
  const normalized = value.trim()

  if (normalized.length === 0) {
    throw new Error('Corpus id cannot be empty')
  }

  if (isDatabaseShapedId(normalized)) {
    throw new Error('Corpus ids must not be raw database ids')
  }

  if (!normalized.includes(':')) {
    throw new Error('Corpus id must include a source prefix')
  }

  return normalized as CorpusId
}

export function isCorpusId(value: string): value is CorpusId {
  try {
    parseCorpusId(value)
    return true
  } catch {
    return false
  }
}

function isDatabaseShapedId(value: string): boolean {
  return uuidPattern.test(value) || numericDatabaseIdPattern.test(value)
}

function canAccessModerationState(
  moderationState: ModerationState,
  access: CorpusAccessContext,
): boolean {
  if (moderationState === 'approved_public' || moderationState === 'private') {
    return true
  }

  return access.includeDrafts
}

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const numericDatabaseIdPattern = /^\d+$/
