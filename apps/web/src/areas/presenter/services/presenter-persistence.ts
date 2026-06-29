import {
  createPresenterSessionState,
  defaultPresenterDisplaySettings,
  isContentKind,
  isPresenterBackgroundAssetMode,
  isLanguageLayerGap,
  isOutputLookKind,
  isPresenterTextPlacementZone,
  isTextPlacementScope,
} from './presenter-state'
import type { ContentItem } from '@wilayah/domain'
import type {
  PresenterDisplaySettings,
  PresenterFollowRoomInvite,
  PresenterFollowRoomInviteDisplayMode,
  PresenterMode,
  PresenterQueueEntry,
  PresenterSessionState,
} from './presenter-state'
import type { KeyValueStorage } from '../../../lib/browser-storage'

export const presenterSessionStorageKey = 'wilayah-presenter:v3:presenter-session'

interface PersistedPresenterSession {
  version: 4
  state: PresenterSessionState
}

export function savePresenterSessionState(
  storage: KeyValueStorage,
  state: PresenterSessionState,
): void {
  const persisted: PersistedPresenterSession = {
    version: 4,
    state,
  }

  storage.setItem(presenterSessionStorageKey, JSON.stringify(persisted))
}

export function restorePresenterSessionState(
  storage: KeyValueStorage,
): PresenterSessionState {
  const rawValue = storage.getItem(presenterSessionStorageKey)

  if (!rawValue) {
    return createPresenterSessionState()
  }

  try {
    return parsePresenterSessionState(JSON.parse(rawValue))
  } catch {
    return createPresenterSessionState()
  }
}

export function clearPresenterSessionState(storage: KeyValueStorage): void {
  storage.removeItem(presenterSessionStorageKey)
}

export function parsePresenterSessionState(value: unknown): PresenterSessionState {
  if (
    !isRecord(value) ||
    !isRecord(value.state) ||
    (value.version !== 1 &&
      value.version !== 2 &&
      value.version !== 3 &&
      value.version !== 4)
  ) {
    return createPresenterSessionState()
  }

  const queue = parseQueue(value.state.queue)
  const display = parseDisplay(value.state.display)
  const mode = parseMode(value.state.mode)
  const activeIndex =
    typeof value.state.activeIndex === 'number' &&
    Number.isInteger(value.state.activeIndex)
      ? value.state.activeIndex
      : undefined
  const selectedContentId =
    typeof value.state.selectedContentId === 'string'
      ? value.state.selectedContentId
      : undefined
  const browseContentId =
    readString(value.state.browseContentId) ??
    readString(value.state.quranBrowseContentId) ??
    undefined
  const activeContentSnapshot = parseContentItem(value.state.activeContentSnapshot)
  const followRoomInvite = parseFollowRoomInvite(value.state.followRoomInvite)

  return createPresenterSessionState({
    queue,
    ...(mode ? { mode } : {}),
    ...(activeIndex !== undefined ? { activeIndex } : {}),
    display,
    followRoomInvite,
    ...(selectedContentId ? { selectedContentId } : {}),
    ...(browseContentId ? { browseContentId } : {}),
    ...(activeContentSnapshot ? { activeContentSnapshot } : {}),
  })
}

function parseFollowRoomInvite(value: unknown): PresenterFollowRoomInvite | null {
  if (!isRecord(value)) {
    return null
  }

  const expiresAt = readString(value.expiresAt)
  const joinCode = readString(value.joinCode)
  const joinUrl = readString(value.joinUrl)

  if (!expiresAt || !joinCode || !joinUrl) {
    return null
  }

  const displayMode = parseFollowRoomInviteDisplayMode(value.displayMode)

  return {
    displayMode: displayMode ?? 'overlay',
    expiresAt,
    joinCode,
    joinUrl,
  }
}

function parseFollowRoomInviteDisplayMode(
  value: unknown,
): PresenterFollowRoomInviteDisplayMode | null {
  return value === 'overlay' || value === 'full_slide' ? value : null
}

function parseQueue(value: unknown): readonly PresenterQueueEntry[] {
  if (!Array.isArray(value)) {
    return []
  }

  return value.flatMap((entry) => {
    if (!isRecord(entry)) {
      return []
    }

    const id = readString(entry.id)
    const contentId = readString(entry.contentId)
    const contentKind = readString(entry.contentKind)
    const title = readString(entry.title)

    if (!id || !contentId || !contentKind || !isContentKind(contentKind) || !title) {
      return []
    }

    const outputLookOverride = readString(entry.outputLookOverride)
    const sourceLabel = readString(entry.sourceLabel)
    const contentSnapshot = parseContentItem(entry.contentSnapshot)

    return [
      {
        id,
        contentId,
        contentKind,
        title,
        ...(contentSnapshot?.id === contentId ? { contentSnapshot } : {}),
        ...(sourceLabel ? { sourceLabel } : {}),
        ...(outputLookOverride && isOutputLookKind(outputLookOverride)
          ? { outputLookOverride }
          : {}),
      },
    ]
  })
}

function parseDisplay(value: unknown): PresenterDisplaySettings {
  if (!isRecord(value)) {
    return defaultPresenterDisplaySettings
  }

  const outputLook = readString(value.outputLook)
  const templateFamilyId = readString(value.templateFamilyId)
  const backgroundAssetId = readString(value.backgroundAssetId)
  const backgroundAssetMode = readString(value.backgroundAssetMode)
  const outputBackgroundColor = readHexColor(value.outputBackgroundColor)
  const textFitMode = readString(value.textFitMode)
  const textPlacementScope = readString(value.textPlacementScope)
  const textPlacementZone =
    readString(value.textPlacementZone) ?? readString(value.readableTextPlacement)
  const languageLayerGap = readString(value.languageLayerGap)

  return {
    outputLook:
      outputLook && isOutputLookKind(outputLook)
        ? outputLook
        : defaultPresenterDisplaySettings.outputLook,
    templateFamilyId,
    backgroundAssetMode:
      backgroundAssetMode && isPresenterBackgroundAssetMode(backgroundAssetMode)
        ? backgroundAssetMode
        : backgroundAssetId
          ? 'manual'
          : defaultPresenterDisplaySettings.backgroundAssetMode,
    backgroundAssetId,
    outputBackgroundColor,
    showArabic:
      readBoolean(value.showArabic) ?? defaultPresenterDisplaySettings.showArabic,
    showTranslation:
      readBoolean(value.showTranslation) ??
      defaultPresenterDisplaySettings.showTranslation,
    arabicFontSize:
      readPositiveNumber(value.arabicFontSize) ??
      defaultPresenterDisplaySettings.arabicFontSize,
    translationFontSize:
      readPositiveNumber(value.translationFontSize) ??
      defaultPresenterDisplaySettings.translationFontSize,
    panelBackgroundColor: readHexColor(value.panelBackgroundColor),
    panelBackgroundOpacity:
      readPercentage(value.panelBackgroundOpacity) ??
      defaultPresenterDisplaySettings.panelBackgroundOpacity,
    arabicTextColor: readHexColor(value.arabicTextColor),
    translationTextColor: readHexColor(value.translationTextColor),
    metadataTextColor: readHexColor(value.metadataTextColor),
    textPlacementScope:
      textPlacementScope && isTextPlacementScope(textPlacementScope)
        ? textPlacementScope
        : defaultPresenterDisplaySettings.textPlacementScope,
    textPlacementZone:
      textPlacementZone && isPresenterTextPlacementZone(textPlacementZone)
        ? textPlacementZone
        : defaultPresenterDisplaySettings.textPlacementZone,
    languageLayerGap:
      languageLayerGap && isLanguageLayerGap(languageLayerGap)
        ? languageLayerGap
        : defaultPresenterDisplaySettings.languageLayerGap,
    textFitMode: isTextFitMode(textFitMode)
      ? textFitMode
      : defaultPresenterDisplaySettings.textFitMode,
    autoResize:
      readBoolean(value.autoResize) ?? defaultPresenterDisplaySettings.autoResize,
    autoResizeArabic:
      readBoolean(value.autoResizeArabic) ??
      defaultPresenterDisplaySettings.autoResizeArabic,
    autoResizeTranslation:
      readBoolean(value.autoResizeTranslation) ??
      defaultPresenterDisplaySettings.autoResizeTranslation,
    textFillPercent:
      readNumberInRange(value.textFillPercent, 60, 100) ??
      defaultPresenterDisplaySettings.textFillPercent,
    sourceTextSharePercent:
      readNumberInRange(value.sourceTextSharePercent, 20, 80) ??
      defaultPresenterDisplaySettings.sourceTextSharePercent,
    minimumAutoResizeFontSize:
      readPositiveNumber(value.minimumAutoResizeFontSize) ??
      defaultPresenterDisplaySettings.minimumAutoResizeFontSize,
  }
}

function parseMode(value: unknown): PresenterMode | undefined {
  if (value === 'quran-browse' || value === 'source-browse') {
    return 'source-browse'
  }

  return value === 'playlist' ? value : undefined
}

function parseContentItem(value: unknown): ContentItem | undefined {
  if (
    !isRecord(value) ||
    !readString(value.id) ||
    !readString(value.title) ||
    !readString(value.kind) ||
    !isContentKind(readString(value.kind) ?? '') ||
    !Array.isArray(value.segments) ||
    !isRecord(value.source) ||
    !readString(value.source.label) ||
    !Array.isArray(value.tags) ||
    !readString(value.moderationState) ||
    !readString(value.createdAt) ||
    !readString(value.updatedAt)
  ) {
    return undefined
  }

  return value as unknown as ContentItem
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null
}

function readBoolean(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null
}

function readPositiveNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null
}

function readPercentage(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null
  }

  return Math.min(Math.max(Math.round(value), 0), 100)
}

function readNumberInRange(value: unknown, min: number, max: number): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null
  }

  return Math.min(Math.max(Math.round(value), min), max)
}

function readHexColor(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }

  const normalizedValue = value.trim()

  return /^#[0-9a-fA-F]{6}$/.test(normalizedValue) ? normalizedValue : null
}

function isTextFitMode(
  value: string | null,
): value is PresenterDisplaySettings['textFitMode'] {
  return (
    value === 'fixed' || value === 'bounded-autofit' || value === 'target-region-autofit'
  )
}
