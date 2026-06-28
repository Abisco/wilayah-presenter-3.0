import type { RenderBlock } from '@wilayah/domain'
import type { PresentationFrame } from '@wilayah/presenter'

import type { PresenterDisplaySettings } from '../services'

type TextFitLayer =
  | 'announcement'
  | 'source'
  | 'primary'
  | 'translation'
  | 'instruction'
  | 'metadata'

export type BoundedTextFit = Record<TextFitLayer, number>

export interface VisibleOutputLines {
  announcements: readonly Extract<RenderBlock, { type: 'announcementText' }>[]
  countdowns: readonly Extract<RenderBlock, { type: 'countdownTimer' }>[]
  arabic: readonly Extract<RenderBlock, { type: 'arabicLine' }>[]
  primary: readonly Extract<RenderBlock, { type: 'primaryLine' }>[]
  translations: readonly Extract<RenderBlock, { type: 'translationLine' }>[]
  instructions: readonly Extract<RenderBlock, { type: 'instruction' }>[]
  metadata: readonly Extract<RenderBlock, { type: 'metadata' }>[]
  workIdentity: readonly Extract<RenderBlock, { type: 'workIdentity' }>[]
}

const defaultTextFit: BoundedTextFit = {
  announcement: 1,
  source: 1,
  primary: 1,
  translation: 1,
  instruction: 1,
  metadata: 1,
}

const layoutTextFitProfiles: Record<
  PresentationFrame['look']['kind'],
  {
    maximumScale: { dualLanguage: number; singleLanguage: number }
    maximumSize: Record<TextFitLayer, number>
    grow: readonly [
      { density: number; scale: number },
      { density: number; scale: number },
      { density: number; scale: number },
    ]
    shrink: readonly [
      { density: number; scale: number },
      { density: number; scale: number },
      { density: number; scale: number },
      { density: number; scale: number },
    ]
  }
> = {
  full: {
    maximumScale: { dualLanguage: 1.75, singleLanguage: 2.35 },
    maximumSize: {
      announcement: 110,
      source: 88,
      primary: 96,
      translation: 96,
      instruction: 34,
      metadata: 16,
    },
    grow: [
      { density: 180, scale: 2.25 },
      { density: 320, scale: 1.75 },
      { density: 520, scale: 1.3 },
    ],
    shrink: [
      { density: 1120, scale: 0.5 },
      { density: 860, scale: 0.62 },
      { density: 640, scale: 0.78 },
      { density: 520, scale: 0.92 },
    ],
  },
  'presenter-left': {
    maximumScale: { dualLanguage: 1.25, singleLanguage: 1.55 },
    maximumSize: {
      announcement: 84,
      source: 74,
      primary: 70,
      translation: 70,
      instruction: 28,
      metadata: 16,
    },
    grow: [
      { density: 150, scale: 1.35 },
      { density: 260, scale: 1.2 },
      { density: 420, scale: 1.08 },
    ],
    shrink: [
      { density: 820, scale: 0.42 },
      { density: 620, scale: 0.56 },
      { density: 440, scale: 0.72 },
      { density: 300, scale: 0.9 },
    ],
  },
  'lower-third': {
    maximumScale: { dualLanguage: 1, singleLanguage: 1 },
    maximumSize: {
      announcement: 64,
      source: 60,
      primary: 48,
      translation: 48,
      instruction: 22,
      metadata: 14,
    },
    grow: [
      { density: 0, scale: 1 },
      { density: 0, scale: 1 },
      { density: 0, scale: 1 },
    ],
    shrink: [
      { density: 700, scale: 0.32 },
      { density: 480, scale: 0.42 },
      { density: 360, scale: 0.56 },
      { density: 220, scale: 0.78 },
    ],
  },
  'lower-third-left': {
    maximumScale: { dualLanguage: 1, singleLanguage: 1 },
    maximumSize: {
      announcement: 62,
      source: 56,
      primary: 44,
      translation: 44,
      instruction: 22,
      metadata: 14,
    },
    grow: [
      { density: 0, scale: 1 },
      { density: 0, scale: 1 },
      { density: 0, scale: 1 },
    ],
    shrink: [
      { density: 620, scale: 0.3 },
      { density: 420, scale: 0.4 },
      { density: 300, scale: 0.54 },
      { density: 180, scale: 0.76 },
    ],
  },
  'transparent-key': {
    maximumScale: { dualLanguage: 1, singleLanguage: 1 },
    maximumSize: {
      announcement: 64,
      source: 58,
      primary: 48,
      translation: 48,
      instruction: 22,
      metadata: 14,
    },
    grow: [
      { density: 0, scale: 1 },
      { density: 0, scale: 1 },
      { density: 0, scale: 1 },
    ],
    shrink: [
      { density: 620, scale: 0.32 },
      { density: 420, scale: 0.44 },
      { density: 300, scale: 0.58 },
      { density: 200, scale: 0.78 },
    ],
  },
  'alert-banner': {
    maximumScale: { dualLanguage: 1.08, singleLanguage: 1.18 },
    maximumSize: {
      announcement: 72,
      source: 48,
      primary: 58,
      translation: 58,
      instruction: 22,
      metadata: 14,
    },
    grow: [
      { density: 90, scale: 1.16 },
      { density: 140, scale: 1.08 },
      { density: 220, scale: 1 },
    ],
    shrink: [
      { density: 520, scale: 0.34 },
      { density: 360, scale: 0.46 },
      { density: 240, scale: 0.62 },
      { density: 160, scale: 0.82 },
    ],
  },
}

const defaultTextFillPercent = 80
const defaultSourceTextSharePercent = 40
const defaultReadableTextSharePercent = 60

export function getVisibleLines(
  blocks: readonly RenderBlock[],
  display: PresenterDisplaySettings,
): VisibleOutputLines {
  return {
    announcements: blocks.filter(
      (block): block is Extract<RenderBlock, { type: 'announcementText' }> =>
        block.type === 'announcementText',
    ),
    countdowns: blocks.filter(
      (block): block is Extract<RenderBlock, { type: 'countdownTimer' }> =>
        block.type === 'countdownTimer',
    ),
    arabic: display.showArabic
      ? blocks.filter(
          (block): block is Extract<RenderBlock, { type: 'arabicLine' }> =>
            block.type === 'arabicLine',
        )
      : [],
    primary: blocks.filter(
      (block): block is Extract<RenderBlock, { type: 'primaryLine' }> =>
        block.type === 'primaryLine',
    ),
    translations: display.showTranslation
      ? blocks.filter(
          (block): block is Extract<RenderBlock, { type: 'translationLine' }> =>
            block.type === 'translationLine',
        )
      : [],
    instructions: blocks.filter(
      (block): block is Extract<RenderBlock, { type: 'instruction' }> =>
        block.type === 'instruction',
    ),
    metadata: blocks.filter(
      (block): block is Extract<RenderBlock, { type: 'metadata' }> =>
        block.type === 'metadata',
    ),
    workIdentity: blocks.filter(
      (block): block is Extract<RenderBlock, { type: 'workIdentity' }> =>
        block.type === 'workIdentity',
    ),
  }
}

export function getBoundedTextScale(
  frame: PresentationFrame,
  display: PresenterDisplaySettings,
): number {
  const fit = getBoundedTextFit(frame, display)

  return Math.max(fit.announcement, fit.source, fit.primary, fit.translation)
}

export function getBoundedTextFit(
  frame: PresentationFrame,
  display: PresenterDisplaySettings,
): BoundedTextFit {
  if (!display.autoResize || display.textFitMode === 'fixed') {
    return defaultTextFit
  }

  const visibleLines = getVisibleLines(frame.blocks, display)
  const profile = layoutTextFitProfiles[frame.look.kind]

  if (display.textFitMode !== 'target-region-autofit') {
    return getLegacyBoundedTextFit(visibleLines, profile, display)
  }

  const hasSourceLanguage = visibleLines.arabic.length > 0
  const hasReadableLanguage = getReadableTextDensity(visibleLines) > 0
  const autoFitSource = display.autoResizeArabic
  const autoFitReadable = display.autoResizeTranslation
  const density =
    getVisibleTextDensity(visibleLines) +
    getLanguageLayerGapDensity(display, hasSourceLanguage, hasReadableLanguage)
  const languageMode =
    hasSourceLanguage && hasReadableLanguage ? 'dualLanguage' : 'singleLanguage'
  const textFillRatio = clamp(display.textFillPercent, 60, 100) / defaultTextFillPercent
  const preferredScale = getPreferredLayoutScale(density, profile) * textFillRatio
  const layoutMaximumScale = profile.maximumScale[languageMode]
  const languageShares = getEffectiveLanguageShares(visibleLines, display)
  const sourceScaleMultiplier = hasSourceLanguage
    ? Math.sqrt(languageShares.source / defaultSourceTextSharePercent)
    : 1
  const readableScaleMultiplier = hasReadableLanguage
    ? Math.sqrt(languageShares.readable / defaultReadableTextSharePercent)
    : 1

  return {
    announcement: getAutoLayerScale(
      autoFitReadable,
      preferredScale * readableScaleMultiplier,
      layoutMaximumScale,
      Math.max(display.translationFontSize + 10, 48),
      display.minimumAutoResizeFontSize,
      profile.maximumSize.announcement,
    ),
    source: getAutoLayerScale(
      autoFitSource,
      preferredScale * sourceScaleMultiplier,
      layoutMaximumScale,
      display.arabicFontSize,
      display.minimumAutoResizeFontSize,
      profile.maximumSize.source,
    ),
    primary: getAutoLayerScale(
      autoFitReadable,
      preferredScale * readableScaleMultiplier,
      layoutMaximumScale,
      display.translationFontSize,
      display.minimumAutoResizeFontSize,
      profile.maximumSize.primary,
    ),
    translation: getAutoLayerScale(
      autoFitReadable,
      preferredScale * readableScaleMultiplier,
      layoutMaximumScale,
      display.translationFontSize,
      display.minimumAutoResizeFontSize,
      profile.maximumSize.translation,
    ),
    instruction: getAutoLayerScale(
      autoFitReadable,
      preferredScale,
      Math.min(layoutMaximumScale, 1.2),
      22,
      Math.min(display.minimumAutoResizeFontSize, 14),
      profile.maximumSize.instruction,
    ),
    metadata: getAutoLayerScale(
      autoFitReadable,
      Math.min(preferredScale, 1),
      1,
      14,
      10,
      profile.maximumSize.metadata,
    ),
  }
}

function getLegacyBoundedTextFit(
  visibleLines: VisibleOutputLines,
  profile: (typeof layoutTextFitProfiles)[PresentationFrame['look']['kind']],
  display: PresenterDisplaySettings,
): BoundedTextFit {
  const hasSourceLanguage = visibleLines.arabic.length > 0
  const hasReadableLanguage = getReadableTextDensity(visibleLines) > 0
  const density =
    getVisibleTextDensity(visibleLines) +
    getLanguageLayerGapDensity(display, hasSourceLanguage, hasReadableLanguage)
  const languageMode =
    hasSourceLanguage && hasReadableLanguage ? 'dualLanguage' : 'singleLanguage'
  const preferredScale = getPreferredLayoutScale(density, profile)
  const layoutMaximumScale = profile.maximumScale[languageMode]
  const autoFitSource = display.autoResizeArabic
  const autoFitReadable = display.autoResizeTranslation

  return {
    announcement: getAutoLayerScale(
      autoFitReadable,
      preferredScale,
      layoutMaximumScale,
      Math.max(display.translationFontSize + 10, 48),
      display.minimumAutoResizeFontSize,
      profile.maximumSize.announcement,
    ),
    source: getAutoLayerScale(
      autoFitSource,
      preferredScale,
      layoutMaximumScale,
      display.arabicFontSize,
      display.minimumAutoResizeFontSize,
      profile.maximumSize.source,
    ),
    primary: getAutoLayerScale(
      autoFitReadable,
      preferredScale,
      layoutMaximumScale,
      display.translationFontSize,
      display.minimumAutoResizeFontSize,
      profile.maximumSize.primary,
    ),
    translation: getAutoLayerScale(
      autoFitReadable,
      preferredScale,
      layoutMaximumScale,
      display.translationFontSize,
      display.minimumAutoResizeFontSize,
      profile.maximumSize.translation,
    ),
    instruction: getAutoLayerScale(
      autoFitReadable,
      preferredScale,
      Math.min(layoutMaximumScale, 1.2),
      22,
      Math.min(display.minimumAutoResizeFontSize, 14),
      profile.maximumSize.instruction,
    ),
    metadata: getAutoLayerScale(
      autoFitReadable,
      Math.min(preferredScale, 1),
      1,
      14,
      10,
      profile.maximumSize.metadata,
    ),
  }
}

function getEffectiveLanguageShares(
  lines: VisibleOutputLines,
  display: PresenterDisplaySettings,
): { source: number; readable: number } {
  const hasSourceLanguage = lines.arabic.length > 0
  const hasReadableLanguage = getReadableTextDensity(lines) > 0

  if (hasSourceLanguage && !hasReadableLanguage) {
    return { source: 100, readable: 0 }
  }

  if (!hasSourceLanguage && hasReadableLanguage) {
    return { source: 0, readable: 100 }
  }

  if (!hasSourceLanguage && !hasReadableLanguage) {
    return {
      source: defaultSourceTextSharePercent,
      readable: defaultReadableTextSharePercent,
    }
  }

  const preferredSourceShare = clamp(display.sourceTextSharePercent, 20, 80)
  const sourceDensity = getSourceTextDensity(lines)
  const readableDensity = getReadableTextDensity(lines)
  const totalDensity = Math.max(sourceDensity + readableDensity, 1)
  const pressureSourceShare = (sourceDensity / totalDensity) * 100
  const pressureDelta = pressureSourceShare - preferredSourceShare
  const borrowingThreshold = 12
  let effectiveSourceShare = preferredSourceShare

  if (pressureDelta < -borrowingThreshold) {
    effectiveSourceShare -= Math.min(
      Math.abs(pressureDelta) * 0.5,
      preferredSourceShare - 20,
    )
  } else if (pressureDelta > borrowingThreshold) {
    effectiveSourceShare += Math.min(pressureDelta * 0.35, 80 - preferredSourceShare)
  }

  const source = clamp(effectiveSourceShare, 20, 80)

  return {
    source,
    readable: 100 - source,
  }
}

function getVisibleTextDensity(lines: VisibleOutputLines): number {
  const textDensity =
    getReadableTextDensity(lines) +
    getSourceTextDensity(lines) +
    lines.instructions.reduce((total, line) => total + line.text.length * 1.08, 0) +
    lines.metadata.reduce((total, line) => total + line.text.length * 0.7, 0) +
    lines.workIdentity.reduce(
      (total, line) =>
        total + line.primaryLabel.length * 0.3 + (line.secondaryLabel?.length ?? 0) * 0.3,
      0,
    )
  const lineCount =
    lines.announcements.length +
    lines.countdowns.length +
    lines.arabic.length +
    lines.primary.length +
    lines.translations.length +
    lines.instructions.length

  return textDensity + Math.max(0, lineCount - 2) * 72
}

function getSourceTextDensity(lines: VisibleOutputLines): number {
  return lines.arabic.reduce((total, line) => total + line.text.length * 1.18, 0)
}

function getReadableTextDensity(lines: VisibleOutputLines): number {
  return (
    lines.announcements.reduce((total, line) => total + line.text.length * 1.05, 0) +
    lines.countdowns.reduce(
      (total, line) =>
        total + line.label.length * 1.05 + (line.supportingText?.length ?? 0) * 0.9 + 24,
      0,
    ) +
    lines.primary.reduce((total, line) => total + line.text.length, 0) +
    lines.translations.reduce((total, line) => total + line.text.length, 0)
  )
}

function getLanguageLayerGapDensity(
  display: PresenterDisplaySettings,
  hasSourceLanguage: boolean,
  hasReadableLanguage: boolean,
): number {
  if (!hasSourceLanguage || !hasReadableLanguage) {
    return 0
  }

  if (display.languageLayerGap === 'wide') {
    return 44
  }

  if (display.languageLayerGap === 'very-wide') {
    return 88
  }

  return 0
}

function getPreferredLayoutScale(
  density: number,
  profile: (typeof layoutTextFitProfiles)[PresentationFrame['look']['kind']],
): number {
  const shrinkMatch = profile.shrink.find((entry) => density > entry.density)

  if (shrinkMatch) {
    return shrinkMatch.scale
  }

  return profile.grow.find((entry) => density <= entry.density)?.scale ?? 1
}

function getLayerScale(
  preferredScale: number,
  layoutMaximumScale: number,
  baseSize: number,
  configuredMinimum: number,
  maximumSize: number,
): number {
  const safeBaseSize = Math.max(baseSize, 1)
  const minimumScale = clamp(configuredMinimum, 8, safeBaseSize) / safeBaseSize
  const maximumScale = maximumSize / safeBaseSize

  return clamp(
    preferredScale,
    minimumScale,
    Math.max(minimumScale, Math.min(layoutMaximumScale, maximumScale)),
  )
}

function getAutoLayerScale(
  autoFit: boolean,
  preferredScale: number,
  layoutMaximumScale: number,
  baseSize: number,
  configuredMinimum: number,
  maximumSize: number,
): number {
  return autoFit
    ? getLayerScale(
        preferredScale,
        layoutMaximumScale,
        baseSize,
        configuredMinimum,
        maximumSize,
      )
    : 1
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}
