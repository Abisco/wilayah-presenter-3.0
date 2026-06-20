import { contentKinds, outputLookKinds } from '@wilayah/domain'
import type {
  ContentItem,
  ContentKind,
  OutputLookKind,
  TextFitMode,
} from '@wilayah/domain'

export interface PresenterDisplaySettings {
  outputLook: OutputLookKind
  showArabic: boolean
  showTranslation: boolean
  arabicFontSize: number
  translationFontSize: number
  textFitMode: TextFitMode
  autoResize: boolean
}

export interface PresenterQueueEntry {
  id: string
  contentId: string
  contentKind: ContentKind
  title: string
  sourceLabel?: string
  outputLookOverride?: OutputLookKind
}

export interface PresenterSessionState {
  queue: readonly PresenterQueueEntry[]
  activeIndex: number
  display: PresenterDisplaySettings
  selectedContentId?: string
}

export const defaultPresenterDisplaySettings: PresenterDisplaySettings = {
  outputLook: 'lower-third',
  showArabic: true,
  showTranslation: true,
  arabicFontSize: 46,
  translationFontSize: 30,
  textFitMode: 'bounded-autofit',
  autoResize: true,
}

export const emptyPresenterSessionState: PresenterSessionState = {
  queue: [],
  activeIndex: -1,
  display: defaultPresenterDisplaySettings,
}

export function createPresenterSessionState(
  input: Partial<PresenterSessionState> = {},
): PresenterSessionState {
  const queue = input.queue ?? emptyPresenterSessionState.queue
  const activeIndex =
    input.activeIndex === undefined
      ? getDefaultActiveIndex(queue)
      : clampActiveIndex(input.activeIndex, queue)

  return {
    queue,
    activeIndex,
    display: {
      ...defaultPresenterDisplaySettings,
      ...input.display,
    },
    ...(input.selectedContentId ? { selectedContentId: input.selectedContentId } : {}),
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
    sourceLabel: content.source.label,
    ...(input.outputLookOverride ? { outputLookOverride: input.outputLookOverride } : {}),
  }
}

export function addQueueEntry(
  state: PresenterSessionState,
  entry: PresenterQueueEntry,
): PresenterSessionState {
  const queue = [...state.queue, entry]

  return {
    ...state,
    queue,
    activeIndex: state.activeIndex === -1 ? 0 : state.activeIndex,
    selectedContentId: state.selectedContentId ?? entry.contentId,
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

  return withActiveSelection(state, queue, activeIndex, activeEntry)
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

  return {
    ...state,
    activeIndex: safeIndex,
    ...(activeEntry ? { selectedContentId: activeEntry.contentId } : {}),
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

export function updatePresenterDisplaySettings(
  state: PresenterSessionState,
  display: Partial<PresenterDisplaySettings>,
): PresenterSessionState {
  return {
    ...state,
    display: {
      ...state.display,
      ...display,
    },
  }
}

export function getActiveQueueEntry(
  state: PresenterSessionState,
): PresenterQueueEntry | null {
  return state.queue[state.activeIndex] ?? null
}

export function isContentKind(value: string): value is ContentKind {
  return contentKinds.includes(value as ContentKind)
}

export function isOutputLookKind(value: string): value is OutputLookKind {
  return outputLookKinds.includes(value as OutputLookKind)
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

function withActiveSelection(
  state: PresenterSessionState,
  queue: readonly PresenterQueueEntry[],
  activeIndex: number,
  activeEntry: PresenterQueueEntry | undefined,
): PresenterSessionState {
  if (activeEntry) {
    return {
      ...state,
      queue,
      activeIndex,
      selectedContentId: activeEntry.contentId,
    }
  }

  return {
    queue,
    activeIndex,
    display: state.display,
  }
}
