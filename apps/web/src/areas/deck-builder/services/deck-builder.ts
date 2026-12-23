import type {
  ContentItem,
  ContentKind,
  ContentTag,
  OutputLookKind,
  TextDirection,
  TextSegment,
  TextStyle,
} from '@wilayah/domain'
import { getDefaultDirection } from '@wilayah/domain'
import type { CloudRecordSyncMetadata } from '@wilayah/data/browser'

export type DeckContentKind = Extract<
  ContentKind,
  'noha' | 'matam' | 'marshiya' | 'qasida'
>

export interface StyledDeckLine {
  id: string
  text: string
  style?: TextStyle
}

export interface DeckChorusDraft {
  id: string
  label: string
  sourceLines: readonly StyledDeckLine[]
  transliterationLines: readonly StyledDeckLine[]
  translationLines: readonly StyledDeckLine[]
}

export interface DeckSlideDraft {
  id: string
  title?: string
  sourceLines: readonly StyledDeckLine[]
  transliterationLines: readonly StyledDeckLine[]
  translationLines: readonly StyledDeckLine[]
  chorusRefId?: string
  notes?: string
}

export interface DeckSectionDraft {
  id: string
  label: string
  slides: readonly DeckSlideDraft[]
}

export interface DeckSetDraft {
  schemaVersion: 1
  id: string
  title: string
  kind: DeckContentKind
  language: string
  transliterationLanguage: string
  translationLanguage: string
  preferredOutputLook: OutputLookKind
  themeId: string
  tags: readonly ContentTag[]
  sections: readonly DeckSectionDraft[]
  choruses: readonly DeckChorusDraft[]
  sourceNote?: string
  sync?: CloudRecordSyncMetadata
  createdAt: string
  updatedAt: string
}

export interface DeckParseWarning {
  lineNumber: number
  message: string
}

export interface DeckParseResult {
  draft: DeckSetDraft
  warnings: readonly DeckParseWarning[]
}

export interface DeckParseOptions {
  id?: string
  now?: Date
}

interface ParsedDeckMetadata {
  title: string
  kind: DeckContentKind
  language: string
  transliterationLanguage: string
  translationLanguage: string
  preferredOutputLook: OutputLookKind
  themeId: string
  tags: readonly ContentTag[]
  sourceNote?: string
}

interface MutableBlock {
  sourceLines: StyledDeckLine[]
  transliterationLines: StyledDeckLine[]
  translationLines: StyledDeckLine[]
  notes: string[]
}

type ParseMode = 'verse' | 'chorus'

const deckSchemaVersion = 1
const defaultDeckKind: DeckContentKind = 'noha'
const defaultDeckLanguage = 'auto'
const defaultTranslationLanguage = 'en'
const defaultTransliterationLanguage = 'en'
const defaultDeckThemeId = 'theme:karbala-dark'
const defaultDeckOutputLook: OutputLookKind = 'full'
const validDeckKinds: readonly DeckContentKind[] = ['noha', 'matam', 'marshiya', 'qasida']
const maxDeckTitleLength = 160
const maxDeckLineLength = 500

export function parseDeckSetDraft(
  rawText: string,
  options: DeckParseOptions = {},
): DeckParseResult {
  const warnings: DeckParseWarning[] = []
  const normalizedLines = rawText.replace(/\r\n?/g, '\n').split('\n')
  const { metadata, firstContentLineIndex } = parseDeckMetadata(normalizedLines, warnings)
  const now = options.now ?? new Date()
  const deckId = options.id ?? createDeckSetDraftId(metadata.kind, now)
  const sections: DeckSectionDraft[] = []
  const choruses: DeckChorusDraft[] = []
  let currentMode: ParseMode = 'verse'
  let currentLabel = 'Verse'
  let currentBlock = createMutableBlock()
  let slideCount = 0

  function ensureMainSection(): DeckSectionDraft {
    const existingSection = sections[0]

    if (existingSection) {
      return existingSection
    }

    const section = {
      id: `${deckId}:section:main`,
      label: 'Main',
      slides: [],
    }
    sections.push(section)

    return section
  }

  function appendSlide(slide: DeckSlideDraft): void {
    const section = ensureMainSection()
    const nextSlides = [...section.slides, slide]
    sections[0] = {
      ...section,
      slides: nextSlides,
    }
  }

  function createSlideId(): string {
    slideCount += 1

    return `${deckId}:slide:${String(slideCount).padStart(2, '0')}`
  }

  function finalizeCurrentBlock(input: {
    lineNumber: number
    allowEmptyChorusInsert: boolean
  }): void {
    if (currentMode === 'chorus') {
      finalizeChorusBlock({
        deckId,
        block: currentBlock,
        choruses,
        appendSlide,
        createSlideId,
        label: currentLabel,
        lineNumber: input.lineNumber,
        allowEmptyChorusInsert: input.allowEmptyChorusInsert,
        warnings,
      })
    } else {
      finalizeVerseBlock({
        block: currentBlock,
        appendSlide,
        createSlideId,
        label: currentLabel,
      })
    }

    currentBlock = createMutableBlock()
  }

  for (let index = firstContentLineIndex; index < normalizedLines.length; index += 1) {
    const rawLine = normalizedLines[index] ?? ''
    const trimmedLine = rawLine.trim()
    const lineNumber = index + 1
    const marker = parseBlockMarker(trimmedLine)

    if (marker) {
      finalizeCurrentBlock({
        lineNumber,
        allowEmptyChorusInsert: false,
      })
      currentMode = marker.mode
      currentLabel = marker.label
      continue
    }

    if (trimmedLine === '---') {
      finalizeCurrentBlock({
        lineNumber,
        allowEmptyChorusInsert: true,
      })
      continue
    }

    if (!trimmedLine) {
      if (currentMode === 'verse' && hasBlockContent(currentBlock)) {
        finalizeCurrentBlock({
          lineNumber,
          allowEmptyChorusInsert: false,
        })
      }
      continue
    }

    appendParsedLine({
      block: currentBlock,
      line: trimmedLine,
      lineNumber,
      warnings,
      lineId: `${deckId}:line:${index + 1}`,
    })
  }

  finalizeCurrentBlock({
    lineNumber: normalizedLines.length,
    allowEmptyChorusInsert: true,
  })

  const fallbackTitle = inferDeckTitleFromSections(sections) || metadata.title
  const createdAt = now.toISOString()
  const draft: DeckSetDraft = {
    schemaVersion: deckSchemaVersion,
    id: deckId,
    ...metadata,
    title: metadata.title || fallbackTitle,
    sections,
    choruses,
    createdAt,
    updatedAt: createdAt,
  }

  validateDeckSetDraft(draft)

  return {
    draft,
    warnings,
  }
}

export function createContentItemsFromDeckSetDraft(
  draft: DeckSetDraft,
): readonly ContentItem[] {
  validateDeckSetDraft(draft)

  const sequenceId = getDeckSequenceId(draft.id)
  const slides = draft.sections.flatMap((section) => section.slides)

  return slides.map((slide, index) =>
    createContentItemFromDeckSlide({
      draft,
      slide,
      index,
      sequenceId,
    }),
  )
}

export function rebaseDeckSetDraftId(draft: DeckSetDraft, id: string): DeckSetDraft {
  if (draft.id === id) {
    return draft
  }

  const rebaseId = (value: string): string =>
    value.startsWith(draft.id) ? `${id}${value.slice(draft.id.length)}` : value

  return {
    ...draft,
    id,
    sections: draft.sections.map((section) => ({
      ...section,
      id: rebaseId(section.id),
      slides: section.slides.map((slide) => ({
        ...slide,
        id: rebaseId(slide.id),
        ...(slide.chorusRefId ? { chorusRefId: rebaseId(slide.chorusRefId) } : {}),
        sourceLines: slide.sourceLines.map((line) => ({
          ...line,
          id: rebaseId(line.id),
        })),
        transliterationLines: slide.transliterationLines.map((line) => ({
          ...line,
          id: rebaseId(line.id),
        })),
        translationLines: slide.translationLines.map((line) => ({
          ...line,
          id: rebaseId(line.id),
        })),
      })),
    })),
    choruses: draft.choruses.map((chorus) => ({
      ...chorus,
      id: rebaseId(chorus.id),
      sourceLines: chorus.sourceLines.map((line) => ({
        ...line,
        id: rebaseId(line.id),
      })),
      transliterationLines: chorus.transliterationLines.map((line) => ({
        ...line,
        id: rebaseId(line.id),
      })),
      translationLines: chorus.translationLines.map((line) => ({
        ...line,
        id: rebaseId(line.id),
      })),
    })),
  }
}

export function validateDeckSetDraft(draft: DeckSetDraft): void {
  if (!draft.title.trim()) {
    throw new DeckValidationError('Deck title is required.')
  }

  if (draft.title.length > maxDeckTitleLength) {
    throw new DeckValidationError(
      `Deck title must be under ${maxDeckTitleLength} characters.`,
    )
  }

  if (!validDeckKinds.includes(draft.kind)) {
    throw new DeckValidationError('Deck type must be noha, matam, marshiya, or qasida.')
  }

  const slides = draft.sections.flatMap((section) => section.slides)

  if (slides.length === 0) {
    throw new DeckValidationError('Deck needs at least one slide.')
  }

  for (const slide of slides) {
    const chorus = slide.chorusRefId
      ? draft.choruses.find((candidate) => candidate.id === slide.chorusRefId)
      : null
    const hasLines =
      slide.sourceLines.length > 0 ||
      slide.translationLines.length > 0 ||
      slide.transliterationLines.length > 0 ||
      Boolean(chorus)

    if (!hasLines) {
      throw new DeckValidationError(`Deck slide ${slide.id} has no presentable lines.`)
    }

    for (const line of [
      ...slide.sourceLines,
      ...slide.translationLines,
      ...slide.transliterationLines,
      ...(chorus?.sourceLines ?? []),
      ...(chorus?.translationLines ?? []),
      ...(chorus?.transliterationLines ?? []),
    ]) {
      if (line.text.length > maxDeckLineLength) {
        throw new DeckValidationError(
          `Deck line ${line.id} must be under ${maxDeckLineLength} characters.`,
        )
      }
    }
  }
}

export class DeckValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'DeckValidationError'
  }
}

function parseDeckMetadata(
  lines: readonly string[],
  warnings: DeckParseWarning[],
): { metadata: ParsedDeckMetadata; firstContentLineIndex: number } {
  const rawMetadata = new Map<string, string>()
  let firstContentLineIndex = 0

  for (let index = 0; index < lines.length; index += 1) {
    const trimmedLine = (lines[index] ?? '').trim()

    if (!trimmedLine) {
      firstContentLineIndex = index + 1
      continue
    }

    if (parseBlockMarker(trimmedLine) || trimmedLine === '---') {
      firstContentLineIndex = index
      break
    }

    const keyValue = parseKeyValueLine(trimmedLine)

    if (!keyValue) {
      firstContentLineIndex = index
      break
    }

    rawMetadata.set(normalizeMetadataKey(keyValue.key), keyValue.value)
    firstContentLineIndex = index + 1
  }

  const kind = normalizeDeckKind(
    rawMetadata.get('type') ?? rawMetadata.get('kind'),
    warnings,
  )
  const tags = createDeckTagsFromInput(rawMetadata.get('tags') ?? '')
  const sourceNote = rawMetadata.get('notes')?.trim()

  return {
    metadata: {
      title: rawMetadata.get('title')?.trim() ?? '',
      kind,
      language: normalizeLanguage(
        rawMetadata.get('language') ??
          rawMetadata.get('source_language') ??
          defaultDeckLanguage,
      ),
      transliterationLanguage: normalizeLanguage(
        rawMetadata.get('transliteration_language') ?? defaultTransliterationLanguage,
      ),
      translationLanguage: normalizeLanguage(
        rawMetadata.get('translation_language') ?? defaultTranslationLanguage,
      ),
      preferredOutputLook: normalizeOutputLook(rawMetadata.get('layout')),
      themeId: rawMetadata.get('theme')?.trim() || defaultDeckThemeId,
      tags,
      ...(sourceNote ? { sourceNote } : {}),
    },
    firstContentLineIndex,
  }
}

function normalizeDeckKind(
  rawKind: string | undefined,
  warnings: DeckParseWarning[],
): DeckContentKind {
  const kind = rawKind?.trim().toLowerCase().replace(/\s+/g, '_')

  if (kind && validDeckKinds.includes(kind as DeckContentKind)) {
    return kind as DeckContentKind
  }

  if (kind) {
    warnings.push({
      lineNumber: 1,
      message: `Unknown deck type "${rawKind}". Defaulted to noha.`,
    })
  }

  return defaultDeckKind
}

export function createDeckTagsFromInput(rawTags: string): readonly ContentTag[] {
  return rawTags
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)
    .map((tag) => ({
      id: `tag:${slugify(tag)}`,
      label: tag,
      category: inferTagCategory(tag),
    }))
}

function inferTagCategory(label: string): ContentTag['category'] {
  const normalized = label.toLowerCase()

  if (
    normalized.includes('fatim') ||
    normalized.includes('hussain') ||
    normalized.includes('abbas') ||
    normalized.includes('zahra')
  ) {
    return 'person'
  }

  if (
    normalized.includes('ashura') ||
    normalized.includes('karbala') ||
    normalized.includes('door')
  ) {
    return 'event'
  }

  if (
    normalized.includes('sad') ||
    normalized.includes('grief') ||
    normalized.includes('happy')
  ) {
    return 'emotion'
  }

  if (normalized === 'ur' || normalized === 'en' || normalized === 'ar') {
    return 'language'
  }

  if (
    normalized.includes('noha') ||
    normalized.includes('matam') ||
    normalized.includes('marshiya')
  ) {
    return 'ritual'
  }

  return 'topic'
}

function parseBlockMarker(line: string): { mode: ParseMode; label: string } | null {
  const marker = /^\[(.+)]$/.exec(line)

  if (!marker) {
    return null
  }

  const label = marker[1]?.trim() || 'Verse'
  const normalizedLabel = label.toLowerCase()

  if (normalizedLabel.startsWith('chorus')) {
    return { mode: 'chorus', label }
  }

  return { mode: 'verse', label }
}

function appendParsedLine(input: {
  block: MutableBlock
  line: string
  lineId: string
  lineNumber: number
  warnings: DeckParseWarning[]
}): void {
  const parsedLine = parseKeyValueLine(input.line)

  if (!parsedLine) {
    input.block.sourceLines.push(createStyledDeckLine(input.lineId, input.line))
    return
  }

  const key = normalizeMetadataKey(parsedLine.key)

  if (key === 'translation' || key === 't') {
    input.block.translationLines.push(
      createStyledDeckLine(`${input.lineId}:translation`, parsedLine.value),
    )
    return
  }

  if (key === 'transliteration' || key === 'translit' || key === 'roman' || key === 'r') {
    input.block.transliterationLines.push(
      createStyledDeckLine(`${input.lineId}:transliteration`, parsedLine.value),
    )
    return
  }

  if (key === 'note' || key === 'notes') {
    input.block.notes.push(parsedLine.value)
    return
  }

  input.warnings.push({
    lineNumber: input.lineNumber,
    message: `Unknown line label "${parsedLine.key}" preserved as note.`,
  })
  input.block.notes.push(input.line)
}

function finalizeVerseBlock(input: {
  block: MutableBlock
  appendSlide: (slide: DeckSlideDraft) => void
  createSlideId: () => string
  label: string
}): void {
  if (!hasBlockContent(input.block)) {
    return
  }

  input.appendSlide({
    id: input.createSlideId(),
    title: input.label,
    sourceLines: input.block.sourceLines,
    transliterationLines: input.block.transliterationLines,
    translationLines: input.block.translationLines,
    ...(input.block.notes.length > 0 ? { notes: input.block.notes.join('\n') } : {}),
  })
}

function finalizeChorusBlock(input: {
  deckId: string
  block: MutableBlock
  choruses: DeckChorusDraft[]
  appendSlide: (slide: DeckSlideDraft) => void
  createSlideId: () => string
  label: string
  lineNumber: number
  allowEmptyChorusInsert: boolean
  warnings: DeckParseWarning[]
}): void {
  if (!hasBlockContent(input.block)) {
    const previousChorus = input.choruses.at(-1)

    if (previousChorus && input.allowEmptyChorusInsert) {
      input.appendSlide(
        createChorusSlide(input.createSlideId(), previousChorus.id, input.label),
      )
    } else if (input.allowEmptyChorusInsert) {
      input.warnings.push({
        lineNumber: input.lineNumber,
        message: 'Empty chorus block ignored because no chorus exists yet.',
      })
    }
    return
  }

  const signature = getBlockSignature(input.block)
  const existingChorus = input.choruses.find(
    (chorus) => getChorusSignature(chorus) === signature,
  )
  const chorus =
    existingChorus ??
    createDeckChorusDraft({
      deckId: input.deckId,
      label: input.label,
      block: input.block,
      index: input.choruses.length,
    })

  if (!existingChorus) {
    input.choruses.push(chorus)
  }

  input.appendSlide(createChorusSlide(input.createSlideId(), chorus.id, input.label))
}

function createDeckChorusDraft(input: {
  deckId: string
  label: string
  block: MutableBlock
  index: number
}): DeckChorusDraft {
  return {
    id: `${input.deckId}:chorus:${String(input.index + 1).padStart(2, '0')}`,
    label: input.label,
    sourceLines: input.block.sourceLines,
    transliterationLines: input.block.transliterationLines,
    translationLines: input.block.translationLines,
  }
}

function createChorusSlide(
  slideId: string,
  chorusRefId: string,
  label: string,
): DeckSlideDraft {
  return {
    id: slideId,
    title: label,
    sourceLines: [],
    transliterationLines: [],
    translationLines: [],
    chorusRefId,
  }
}

function createContentItemFromDeckSlide(input: {
  draft: DeckSetDraft
  slide: DeckSlideDraft
  index: number
  sequenceId: string
}): ContentItem {
  const chorus = input.slide.chorusRefId
    ? input.draft.choruses.find((candidate) => candidate.id === input.slide.chorusRefId)
    : null
  const title = getSlideTitle(input.draft, input.slide, input.index)
  const segments = [
    ...createTextSegmentsFromLines({
      lines: input.slide.sourceLines,
      role: 'primary',
      language: input.draft.language,
      segmentIdPrefix: input.slide.id,
    }),
    ...createTextSegmentsFromLines({
      lines: chorus?.sourceLines ?? [],
      role: 'chorus',
      language: input.draft.language,
      segmentIdPrefix: input.slide.id,
    }),
    ...createTextSegmentsFromLines({
      lines: input.slide.transliterationLines,
      role: 'transliteration',
      language: input.draft.transliterationLanguage,
      segmentIdPrefix: input.slide.id,
    }),
    ...createTextSegmentsFromLines({
      lines: chorus?.transliterationLines ?? [],
      role: 'transliteration',
      language: input.draft.transliterationLanguage,
      segmentIdPrefix: input.slide.id,
    }),
    ...createTextSegmentsFromLines({
      lines: input.slide.translationLines,
      role: 'translation',
      language: input.draft.translationLanguage,
      segmentIdPrefix: input.slide.id,
    }),
    ...createTextSegmentsFromLines({
      lines: chorus?.translationLines ?? [],
      role: 'translation',
      language: input.draft.translationLanguage,
      segmentIdPrefix: input.slide.id,
    }),
  ]

  return {
    id: input.slide.id,
    kind: input.draft.kind,
    title,
    segments,
    source: {
      sourceKind: 'manual',
      label: 'Local deck',
      workLabel: input.draft.title,
      referenceLabel: input.slide.chorusRefId
        ? `Chorus ${input.index + 1}`
        : `Slide ${input.index + 1}`,
      sourceDetailLabel: getDeckKindLabel(input.draft.kind),
    },
    tags: input.draft.tags,
    moderationState: 'private',
    createdAt: input.draft.createdAt,
    updatedAt: input.draft.updatedAt,
    sequence: {
      id: input.sequenceId,
      sortKey: String(input.index + 1).padStart(4, '0'),
    },
  }
}

function createTextSegmentsFromLines(input: {
  lines: readonly StyledDeckLine[]
  role: TextSegment['role']
  language: string
  segmentIdPrefix: string
}): readonly TextSegment[] {
  return input.lines.map((line, index) => ({
    id: `${input.segmentIdPrefix}:${input.role}:${index + 1}`,
    role: input.role,
    text: line.text,
    language: input.language,
    direction: getDirection(input.language),
    ...(line.style ? { style: line.style } : {}),
  }))
}

function getDirection(language: string): TextDirection {
  return language === 'auto' ? 'auto' : getDefaultDirection(language)
}

function getSlideTitle(
  draft: DeckSetDraft,
  slide: DeckSlideDraft,
  index: number,
): string {
  const slideLabel = slide.title?.trim() || (slide.chorusRefId ? 'Chorus' : 'Slide')

  return `${draft.title} · ${slideLabel} ${index + 1}`
}

function createMutableBlock(): MutableBlock {
  return {
    sourceLines: [],
    transliterationLines: [],
    translationLines: [],
    notes: [],
  }
}

function createStyledDeckLine(id: string, text: string): StyledDeckLine {
  return {
    id,
    text: text.trim(),
  }
}

function hasBlockContent(block: MutableBlock): boolean {
  return (
    block.sourceLines.length > 0 ||
    block.transliterationLines.length > 0 ||
    block.translationLines.length > 0 ||
    block.notes.length > 0
  )
}

function getBlockSignature(block: MutableBlock): string {
  return [
    ...block.sourceLines.map((line) => `source:${normalizeSignature(line.text)}`),
    ...block.transliterationLines.map(
      (line) => `transliteration:${normalizeSignature(line.text)}`,
    ),
    ...block.translationLines.map(
      (line) => `translation:${normalizeSignature(line.text)}`,
    ),
  ].join('|')
}

function getChorusSignature(chorus: DeckChorusDraft): string {
  return getBlockSignature({
    sourceLines: [...chorus.sourceLines],
    transliterationLines: [...chorus.transliterationLines],
    translationLines: [...chorus.translationLines],
    notes: [],
  })
}

function parseKeyValueLine(line: string): { key: string; value: string } | null {
  const match = /^([^:]+):\s*(.*)$/.exec(line)

  if (!match?.[1]) {
    return null
  }

  return {
    key: match[1],
    value: match[2]?.trim() ?? '',
  }
}

function normalizeMetadataKey(key: string): string {
  return key
    .trim()
    .toLowerCase()
    .replace(/[-\s]+/g, '_')
}

function normalizeLanguage(language: string): string {
  return language.trim().toLowerCase() || 'auto'
}

function normalizeOutputLook(layout: string | undefined): OutputLookKind {
  const normalizedLayout = layout?.trim().toLowerCase().replace(/\s+/g, '-')

  if (normalizedLayout === 'lower-third') {
    return 'lower-third'
  }

  if (normalizedLayout === 'lower-third-left') {
    return 'lower-third-left'
  }

  if (normalizedLayout === 'transparent-key' || normalizedLayout === 'keyable') {
    return 'transparent-key'
  }

  return defaultDeckOutputLook
}

function inferDeckTitleFromSections(sections: readonly DeckSectionDraft[]): string {
  const firstSlide = sections[0]?.slides[0]
  const firstLine =
    firstSlide?.sourceLines[0]?.text ??
    firstSlide?.transliterationLines[0]?.text ??
    firstSlide?.translationLines[0]?.text

  if (!firstLine) {
    return ''
  }

  return firstLine.length <= 48 ? firstLine : `${firstLine.slice(0, 45)}...`
}

function createDeckSetDraftId(kind: DeckContentKind, now: Date): string {
  const timestamp = now.toISOString().replaceAll(/[-:.TZ]/g, '')
  const random = Math.random().toString(36).slice(2, 8)

  return `${kind}:${timestamp}:${random}`
}

/** The id of a set's slides' sequence: a bare cloud uuid and a local `deck:` id both map to `deck:<id>`. */
export function getDeckSequenceId(draftId: string): string {
  return draftId.startsWith('deck:') ? draftId : `deck:${draftId}`
}

function getDeckKindLabel(kind: DeckContentKind): string {
  if (kind === 'marshiya') {
    return 'Marshiya'
  }

  if (kind === 'matam') {
    return 'Matam'
  }

  if (kind === 'qasida') {
    return 'Qasida'
  }

  return 'Noha'
}

function normalizeSignature(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}
