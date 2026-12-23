import {
  createLivePointerFromSelection,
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
  PresenterLivePointer,
  PresenterMode,
  PresenterQueueEntry,
  PresenterSessionState,
} from './presenter-state'
import type { KeyValueStorage } from '../../../lib/browser-storage'

export const presenterSessionStorageKey = 'wilayah-presenter:v3:presenter-session'

const presenterSessionVersion = 6

interface PersistedPresenterSession {
  version: 6
  state: PresenterSessionState
}

export function savePresenterSessionState(
  storage: KeyValueStorage,
  state: PresenterSessionState,
): void {
  const persisted: PersistedPresenterSession = {
    version: 6,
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
  if (!isRecord(value) || !isRecord(value.state) || !isReadableVersion(value.version)) {
    return createPresenterSessionState()
  }

  const queue = parseQueue(value.state.queue)
  const display = parseDisplay(value.state.display, value.version)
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
  const temporaryOutputLook = readString(value.state.temporaryOutputLook)

  // `blanked` is an additive version 6 field: absent means unblanked, and so do older
  // versions and a newer build's (whose live pointer is not trusted either). Any present
  // value other than a literal `false` counts as blanked, so a corrupt value fails closed
  // and a refresh never turns a blank into text.
  const blanked =
    value.version === presenterSessionVersion &&
    value.state.blanked !== undefined &&
    value.state.blanked !== false

  const session = followStoredList(
    mode,
    createPresenterSessionState({
      queue,
      blanked,
      ...(mode ? { mode } : {}),
      ...(activeIndex !== undefined ? { activeIndex } : {}),
      display,
      followRoomInvite,
      ...(selectedContentId ? { selectedContentId } : {}),
      ...(browseContentId ? { browseContentId } : {}),
      ...(activeContentSnapshot ? { activeContentSnapshot } : {}),
    }),
  )

  if (value.version === presenterSessionVersion) {
    const live = parseLivePointer(value.state.live, session)

    if (live !== undefined) {
      return { ...session, live }
    }
  }

  // Before version 6, or from a build newer than this one that an open window cannot
  // read, whatever was selected was on air. A refresh keeps the selection on air
  // rather than dropping to the default session.
  return {
    ...session,
    live: createLivePointerFromSelection(session, {
      outputLook:
        temporaryOutputLook && isOutputLookKind(temporaryOutputLook)
          ? temporaryOutputLook
          : undefined,
    }),
  }
}

/** `undefined` means unreadable: the caller falls back to the selection, never to a blank hall. */
function parseLivePointer(
  value: unknown,
  session: PresenterSessionState,
): PresenterLivePointer | null | undefined {
  if (value === null) {
    return null
  }

  if (!isRecord(value)) {
    return undefined
  }

  const contentId = readString(value.contentId)
  const mode = parseMode(value.mode)

  if (!contentId || !mode) {
    return undefined
  }

  const parsedSnapshot = parseContentItem(value.contentSnapshot)
  const hadSnapshot =
    value.contentSnapshot !== undefined && value.contentSnapshot !== null
  const readableSnapshot = parsedSnapshot?.id === contentId ? parsedSnapshot : undefined
  const contentSnapshot = readableSnapshot ?? getSelectionSnapshotFor(session, contentId)

  // A snapshot that was saved but cannot be read would leave custom content with
  // nothing to show, so use the selection's copy or fall back to the selection.
  if (hadSnapshot && !readableSnapshot && !contentSnapshot) {
    return undefined
  }

  const queueEntryId = readString(value.queueEntryId)
  const outputLook = readString(value.outputLook)

  return {
    contentId,
    mode,
    ...(contentSnapshot ? { contentSnapshot } : {}),
    ...(queueEntryId && session.queue.some((entry) => entry.id === queueEntryId)
      ? { queueEntryId }
      : {}),
    ...(outputLook && isOutputLookKind(outputLook) && mode !== 'playlist'
      ? { outputLook }
      : {}),
  }
}

function getSelectionSnapshotFor(
  session: PresenterSessionState,
  contentId: string,
): ContentItem | undefined {
  return session.selectedContentId === contentId &&
    session.activeContentSnapshot?.id === contentId
    ? session.activeContentSnapshot
    : undefined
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

function parseDisplay(value: unknown, version: number): PresenterDisplaySettings {
  if (!isRecord(value)) {
    return defaultPresenterDisplaySettings
  }

  const outputLook = readString(value.outputLook)
  const templateFamilyId = readString(value.templateFamilyId)
  const backgroundAssetId = readString(value.backgroundAssetId)
  const backgroundAssetMode = readString(value.backgroundAssetMode)
  const outputBackgroundColor = parseOutputBackgroundColor(
    value,
    version,
    backgroundAssetId,
    backgroundAssetMode,
  )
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
    arabicMaxFontSize:
      readPositiveNumber(value.arabicMaxFontSize) ??
      readPositiveNumber(value.arabicFontSize) ??
      defaultPresenterDisplaySettings.arabicMaxFontSize,
    translationMaxFontSize:
      readPositiveNumber(value.translationMaxFontSize) ??
      readPositiveNumber(value.translationFontSize) ??
      defaultPresenterDisplaySettings.translationMaxFontSize,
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

/** Every version up to this build's, and any newer one, whose selection fields stay readable. */
function isReadableVersion(version: unknown): version is number {
  return typeof version === 'number' && Number.isInteger(version) && version >= 1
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

/**
 * Version 5 stores the pattern choice as an explicit `null`. Earlier versions
 * saved `null` for the untouched default, so a session with no asset or style
 * choice reads as the black default; one that picked an asset or style keeps it.
 */
function parseOutputBackgroundColor(
  value: Record<string, unknown>,
  version: number,
  backgroundAssetId: string | null,
  backgroundAssetMode: string | null,
): string | null {
  const color = readHexColor(value.outputBackgroundColor)

  if (color) {
    return color
  }

  if (version >= 5) {
    return value.outputBackgroundColor === null
      ? null
      : defaultPresenterDisplaySettings.outputBackgroundColor
  }

  const hasBackgroundChoice =
    Boolean(backgroundAssetId) ||
    (backgroundAssetMode !== null && backgroundAssetMode !== 'automatic')

  return hasBackgroundChoice
    ? null
    : defaultPresenterDisplaySettings.outputBackgroundColor
}

function readHexColor(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }

  const normalizedValue = value.trim()

  return /^#[0-9a-fA-F]{6}$/.test(normalizedValue) ? normalizedValue : null
}

/**
 * A stored 'playlist' session is only trusted when the arrows would start from the row the
 * selection is on. Otherwise (rows that no longer read, an index that points elsewhere) they
 * follow the Library, anchored at the selection, so a stale browse position can never carry
 * the hall to a slide nobody chose. Live and the selection are not touched.
 */
function followStoredList(
  storedMode: PresenterMode | undefined,
  session: PresenterSessionState,
): PresenterSessionState {
  if (storedMode !== 'playlist') {
    return session
  }

  const trusted =
    session.mode === 'playlist' &&
    session.queue[session.activeIndex]?.contentId === session.selectedContentId

  return trusted
    ? session
    : { ...session, mode: 'source-browse', browseContentId: session.selectedContentId }
}
