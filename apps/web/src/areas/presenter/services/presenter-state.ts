import { contentKinds, isReligiousContent, outputLookKinds } from '@wilayah/domain'
import type {
  ContentItem,
  ContentKind,
  OutputLookKind,
  TextLayerPlacementZone,
} from '@wilayah/domain'

import { defaultOutputBackgroundColor } from './presenter-background-colors'
import { defaultQuranBrowseContentId } from './quran-navigation'

export interface PresenterDisplaySettings {
  outputLook: OutputLookKind
  templateFamilyId: string | null
  backgroundAssetMode: PresenterBackgroundAssetMode
  backgroundAssetId: string | null
  outputBackgroundColor: string | null
  showArabic: boolean
  showTranslation: boolean
  arabicMaxFontSize: number
  translationMaxFontSize: number
  panelBackgroundColor: string | null
  panelBackgroundOpacity: number
  arabicTextColor: string | null
  translationTextColor: string | null
  metadataTextColor: string | null
  textPlacementScope: TextPlacementScope
  textPlacementZone: PresenterTextPlacementZone
  languageLayerGap: LanguageLayerGap
}

export type PresenterFollowRoomInviteDisplayMode = 'overlay' | 'full_slide'

export const presenterBackgroundAssetModes = ['automatic', 'manual', 'style'] as const

export type PresenterBackgroundAssetMode = (typeof presenterBackgroundAssetModes)[number]

export interface PresenterFollowRoomInvite {
  displayMode: PresenterFollowRoomInviteDisplayMode
  expiresAt: string
  joinCode: string
  joinUrl: string
}

export interface PresenterQueueEntry {
  id: string
  contentId: string
  contentKind: ContentKind
  title: string
  contentSnapshot?: ContentItem
  sourceLabel?: string
  outputLookOverride?: OutputLookKind
}

export type PresenterMode = 'source-browse' | 'playlist'

export interface PresenterSourceNavigation {
  getNextContentId: (contentId: string) => string
  getPreviousContentId: (contentId: string) => string
}

export interface PresenterLivePointer {
  contentId: string
  contentSnapshot?: ContentItem
  mode: PresenterMode
  queueEntryId?: string
  /**
   * Look requested by "present now" for the temporary content on air. It never
   * touches `display.outputLook` and is dropped as soon as anything else goes
   * on air. See `output-look-resolution.ts`.
   */
  outputLook?: OutputLookKind
}

export interface PresenterSessionState {
  mode: PresenterMode
  queue: readonly PresenterQueueEntry[]
  activeIndex: number
  display: PresenterDisplaySettings
  followRoomInvite: PresenterFollowRoomInvite | null
  selectedContentId: string
  browseContentId: string
  activeContentSnapshot?: ContentItem
  live: PresenterLivePointer | null
  /**
   * The operator has blanked the output. Separate from `live` on purpose: `live`
   * keeps what unblank brings back, and `live: null` means nothing was ever put
   * on air, which is not the same as a deliberate blank.
   */
  blanked: boolean
}

export const defaultPresenterDisplaySettings: PresenterDisplaySettings = {
  outputLook: 'lower-third',
  templateFamilyId: null,
  backgroundAssetMode: 'automatic',
  backgroundAssetId: null,
  outputBackgroundColor: defaultOutputBackgroundColor,
  showArabic: true,
  showTranslation: true,
  arabicMaxFontSize: 46,
  translationMaxFontSize: 30,
  panelBackgroundColor: null,
  panelBackgroundOpacity: 85,
  arabicTextColor: null,
  translationTextColor: null,
  metadataTextColor: null,
  textPlacementScope: 'translation',
  textPlacementZone: 'auto',
  languageLayerGap: 'normal',
}

export type TextFitLanguage = 'arabic' | 'translation'

export const textMaxFontSizeRangePx = { min: 14, max: 120 } as const

const textMaxFontSizeStepPx = 2

const textMaxFontSizeKeys = {
  arabic: 'arabicMaxFontSize',
  translation: 'translationMaxFontSize',
} as const satisfies Record<TextFitLanguage, keyof PresenterDisplaySettings>

export const languageLayerGapKinds = ['small', 'normal', 'wide', 'very-wide'] as const

export type LanguageLayerGap = (typeof languageLayerGapKinds)[number]

export const textPlacementScopeKinds = ['translation', 'source', 'both'] as const

export type TextPlacementScope = (typeof textPlacementScopeKinds)[number]

export const presenterTextPlacementZoneKinds = [
  'auto',
  'camera-safe-lower-right',
  'camera-safe-lower-left',
] as const satisfies readonly TextLayerPlacementZone[]

export type PresenterTextPlacementZone = (typeof presenterTextPlacementZoneKinds)[number]

export const emptyPresenterSessionState: PresenterSessionState = {
  mode: 'source-browse',
  queue: [],
  activeIndex: -1,
  display: defaultPresenterDisplaySettings,
  followRoomInvite: null,
  selectedContentId: defaultQuranBrowseContentId,
  browseContentId: defaultQuranBrowseContentId,
  live: {
    contentId: defaultQuranBrowseContentId,
    mode: 'source-browse',
  },
  blanked: false,
}

export function createPresenterSessionState(
  input: Partial<PresenterSessionState> = {},
): PresenterSessionState {
  const queue = input.queue ?? emptyPresenterSessionState.queue
  const activeIndex =
    input.activeIndex === undefined
      ? getDefaultActiveIndex(queue)
      : clampActiveIndex(input.activeIndex, queue)

  const selectedContentId =
    input.selectedContentId ??
    input.browseContentId ??
    emptyPresenterSessionState.selectedContentId
  const browseContentId =
    input.browseContentId ??
    input.selectedContentId ??
    emptyPresenterSessionState.browseContentId

  const selection = {
    mode: resolveFollowedList(input.mode, queue),
    queue,
    activeIndex,
    display: normalizePresenterDisplaySettings({
      ...defaultPresenterDisplaySettings,
      ...input.display,
    }),
    followRoomInvite: input.followRoomInvite ?? null,
    selectedContentId,
    browseContentId,
    ...(input.activeContentSnapshot?.id === selectedContentId
      ? { activeContentSnapshot: input.activeContentSnapshot }
      : {}),
  }

  const blanked = input.blanked ?? false

  return {
    ...selection,
    live:
      input.live === undefined
        ? createLivePointerFromSelection({ ...selection, live: null, blanked })
        : input.live,
    blanked,
  }
}

/**
 * Which list Next and Previous follow, set by where the last selection came from. A
 * Queue with no rows has nothing to follow, so a stored 'playlist' session whose rows
 * are gone follows the Library instead; the selection and what is on air stay as they were.
 */
function resolveFollowedList(
  mode: PresenterMode | undefined,
  queue: readonly PresenterQueueEntry[],
): PresenterMode {
  return mode === 'playlist' && queue.length > 0 ? 'playlist' : 'source-browse'
}

export function createLivePointerFromSelection(
  state: PresenterSessionState,
  options: { outputLook?: OutputLookKind | undefined } = {},
): PresenterLivePointer {
  const playlistEntry = getActivePlaylistEntry(state)
  const queueEntryId =
    playlistEntry?.contentId === state.selectedContentId ? playlistEntry.id : undefined

  return {
    contentId: state.selectedContentId,
    ...(state.activeContentSnapshot?.id === state.selectedContentId
      ? { contentSnapshot: state.activeContentSnapshot }
      : {}),
    mode: state.mode,
    ...(queueEntryId ? { queueEntryId } : {}),
    ...(options.outputLook && state.mode !== 'playlist'
      ? { outputLook: options.outputLook }
      : {}),
  }
}

export function createQueueEntryFromContent(
  content: ContentItem,
  input: { id?: string; outputLookOverride?: OutputLookKind } = {},
): PresenterQueueEntry {
  return {
    id: input.id ?? `queue:${content.id}`,
    contentId: content.id,
    contentKind: content.kind,
    title: content.title,
    ...(!isReligiousContent(content.kind) ? { contentSnapshot: content } : {}),
    sourceLabel: content.source.label,
    ...(input.outputLookOverride ? { outputLookOverride: input.outputLookOverride } : {}),
  }
}

let queueEntrySequence = 0

/** Unique even for two Adds in the same millisecond, which Date.now() alone is not. */
export function createQueueEntryId(contentId: string, now: number = Date.now()): string {
  queueEntrySequence += 1

  return `queue:${contentId}:${now}:${queueEntrySequence}`
}

export function addQueueEntry(
  state: PresenterSessionState,
  entry: PresenterQueueEntry,
): PresenterSessionState {
  const queue = [...state.queue, entry]

  return {
    ...state,
    queue,
    activeIndex: clampActiveIndex(state.activeIndex, queue),
  }
}

export function removeQueueEntry(
  state: PresenterSessionState,
  entryId: string,
): PresenterSessionState {
  const index = state.queue.findIndex((entry) => entry.id === entryId)

  if (index === -1) {
    return state
  }

  const queue = state.queue.filter((entry) => entry.id !== entryId)
  const activeIndex = clampActiveIndex(
    index < state.activeIndex ? state.activeIndex - 1 : state.activeIndex,
    queue,
  )
  const activeEntry = queue[activeIndex]

  if (state.mode === 'playlist') {
    return withPlaylistSelection(state, queue, activeIndex, activeEntry)
  }

  return {
    ...state,
    queue,
    activeIndex,
  }
}

export function moveQueueEntry(
  state: PresenterSessionState,
  entryId: string,
  toIndex: number,
): PresenterSessionState {
  const fromIndex = state.queue.findIndex((entry) => entry.id === entryId)

  if (fromIndex === -1) {
    return state
  }

  const queue = [...state.queue]
  const [entry] = queue.splice(fromIndex, 1)

  if (!entry) {
    return state
  }

  queue.splice(clampIndex(toIndex, 0, queue.length), 0, entry)

  return {
    ...state,
    queue,
    activeIndex: queue.findIndex(
      (candidate) => candidate.id === state.queue[state.activeIndex]?.id,
    ),
  }
}

export function selectQueueIndex(
  state: PresenterSessionState,
  activeIndex: number,
): PresenterSessionState {
  const safeIndex = clampActiveIndex(activeIndex, state.queue)
  const activeEntry = state.queue[safeIndex]

  return withPlaylistSelection(state, state.queue, safeIndex, activeEntry)
}

export function setPresenterFollowRoomInvite(
  state: PresenterSessionState,
  invite: PresenterFollowRoomInvite | null,
): PresenterSessionState {
  return {
    ...state,
    followRoomInvite: invite,
  }
}

export function goToNextQueueItem(state: PresenterSessionState): PresenterSessionState {
  return selectQueueIndex(state, state.activeIndex + 1)
}

export function goToPreviousQueueItem(
  state: PresenterSessionState,
): PresenterSessionState {
  return selectQueueIndex(state, state.activeIndex - 1)
}

export function withoutActiveContentSnapshot(
  state: PresenterSessionState,
): PresenterSessionState {
  const next = { ...state }
  delete next.activeContentSnapshot

  return next
}

export function selectSourceBrowseContent(
  state: PresenterSessionState,
  contentId: string,
): PresenterSessionState {
  return {
    ...state,
    mode: 'source-browse',
    selectedContentId: contentId,
    browseContentId: contentId,
  }
}

export function selectTemporaryContent(
  state: PresenterSessionState,
  contentId: string,
): PresenterSessionState {
  return {
    ...state,
    mode: 'source-browse',
    selectedContentId: contentId,
  }
}

export function goToNextPresenterItem(
  state: PresenterSessionState,
  navigation: PresenterSourceNavigation,
): PresenterSessionState {
  if (state.mode === 'playlist') {
    return goToNextQueueItem(state)
  }

  return selectSourceBrowseContent(
    state,
    navigation.getNextContentId(state.browseContentId),
  )
}

export function goToPreviousPresenterItem(
  state: PresenterSessionState,
  navigation: PresenterSourceNavigation,
): PresenterSessionState {
  if (state.mode === 'playlist') {
    return goToPreviousQueueItem(state)
  }

  return selectSourceBrowseContent(
    state,
    navigation.getPreviousContentId(state.browseContentId),
  )
}

export function updatePresenterDisplaySettings(
  state: PresenterSessionState,
  display: Partial<PresenterDisplaySettings>,
): PresenterSessionState {
  return {
    ...state,
    display: normalizePresenterDisplaySettings({
      ...state.display,
      ...display,
    }),
  }
}

export function normalizePresenterDisplaySettings(
  display: PresenterDisplaySettings,
): PresenterDisplaySettings {
  return ensureVisiblePresenterLanguages(
    normalizeBackgroundAssetSelection({
      ...display,
      arabicMaxFontSize: clampTextMaxFontSize(display.arabicMaxFontSize),
      translationMaxFontSize: clampTextMaxFontSize(display.translationMaxFontSize),
    }),
  )
}

export function getTextMaxFontSize(
  display: PresenterDisplaySettings,
  language: TextFitLanguage,
): number {
  return display[textMaxFontSizeKeys[language]]
}

export function stepTextMaxFontSize(
  display: PresenterDisplaySettings,
  language: TextFitLanguage,
  direction: 1 | -1,
): Partial<PresenterDisplaySettings> {
  return {
    [textMaxFontSizeKeys[language]]: clampTextMaxFontSize(
      getTextMaxFontSize(display, language) + direction * textMaxFontSizeStepPx,
    ),
  }
}

function clampTextMaxFontSize(px: number): number {
  return Math.min(
    Math.max(Math.round(px), textMaxFontSizeRangePx.min),
    textMaxFontSizeRangePx.max,
  )
}

export function ensureVisiblePresenterLanguages(
  display: PresenterDisplaySettings,
): PresenterDisplaySettings {
  if (display.showArabic || display.showTranslation) {
    return display
  }

  return {
    ...display,
    showArabic: defaultPresenterDisplaySettings.showArabic,
    showTranslation: defaultPresenterDisplaySettings.showTranslation,
  }
}

export function getActiveQueueEntry(
  state: PresenterSessionState,
): PresenterQueueEntry | null {
  return state.queue[state.activeIndex] ?? null
}

export function getActivePlaylistEntry(
  state: PresenterSessionState,
): PresenterQueueEntry | null {
  return state.mode === 'playlist' ? getActiveQueueEntry(state) : null
}

export function isContentKind(value: string): value is ContentKind {
  return contentKinds.includes(value as ContentKind)
}

export function isOutputLookKind(value: string): value is OutputLookKind {
  return outputLookKinds.includes(value as OutputLookKind)
}

export function isTextPlacementScope(value: string): value is TextPlacementScope {
  return textPlacementScopeKinds.includes(value as TextPlacementScope)
}

export function isPresenterTextPlacementZone(
  value: string,
): value is PresenterTextPlacementZone {
  return presenterTextPlacementZoneKinds.includes(value as PresenterTextPlacementZone)
}

export function isLanguageLayerGap(value: string): value is LanguageLayerGap {
  return languageLayerGapKinds.includes(value as LanguageLayerGap)
}

export function isPresenterBackgroundAssetMode(
  value: string,
): value is PresenterBackgroundAssetMode {
  return presenterBackgroundAssetModes.includes(value as PresenterBackgroundAssetMode)
}

function normalizeBackgroundAssetSelection(
  display: PresenterDisplaySettings,
): PresenterDisplaySettings {
  if (display.backgroundAssetMode === 'style') {
    return {
      ...display,
      backgroundAssetId: null,
    }
  }

  if (display.backgroundAssetId) {
    return {
      ...display,
      backgroundAssetMode: 'manual',
    }
  }

  if (display.backgroundAssetMode === 'manual') {
    return {
      ...display,
      backgroundAssetMode: defaultPresenterDisplaySettings.backgroundAssetMode,
    }
  }

  return display
}

function getDefaultActiveIndex(queue: readonly PresenterQueueEntry[]): number {
  return queue.length > 0 ? 0 : -1
}

function clampActiveIndex(index: number, queue: readonly PresenterQueueEntry[]): number {
  if (queue.length === 0) {
    return -1
  }

  return clampIndex(index, 0, queue.length - 1)
}

function clampIndex(index: number, min: number, max: number): number {
  return Math.min(Math.max(index, min), max)
}

function withPlaylistSelection(
  state: PresenterSessionState,
  queue: readonly PresenterQueueEntry[],
  activeIndex: number,
  activeEntry: PresenterQueueEntry | undefined,
): PresenterSessionState {
  if (activeEntry) {
    return {
      ...state,
      mode: 'playlist',
      queue,
      activeIndex,
      selectedContentId: activeEntry.contentId,
    }
  }

  return {
    ...state,
    mode: 'source-browse',
    queue,
    activeIndex,
    selectedContentId: state.browseContentId,
  }
}
