import { Fragment, type CSSProperties } from 'react'

import {
  builtInBackgroundAssets,
  builtInThemePresets,
  type OutputLookKind,
  type ResolvedDisplayTemplate,
  type TextLayerAlignment,
  type TextLayerPlacementZone,
  type TextStyle,
} from '@wilayah/domain'
import type { PresentationFrame } from '@wilayah/presenter'
import { cn } from '@wilayah/ui/lib/cn'

import type {
  LanguageLayerGap,
  PresenterDisplaySettings,
  TextPlacementScope,
} from '../services'
import { getBoundedTextFit, getVisibleLines } from './output-frame-utils'
import type { VisibleOutputLines } from './output-frame-utils'

type TemplateLayer = keyof ResolvedDisplayTemplate['variant']['layerStyles']

export interface OutputFrameProps {
  frame: PresentationFrame
  display: PresenterDisplaySettings
  busyBackground?: boolean
  className?: string
  template?: ResolvedDisplayTemplate | undefined
}

const layoutChrome: Record<OutputLookKind, string> = {
  full: 'flex-col items-center justify-center bg-[#101418] px-[7%] py-[7%] text-center',
  'presenter-left':
    'flex-col items-start justify-center bg-[#101418] px-[5%] py-[6%] text-left md:pr-[34%]',
  'lower-third': 'flex-col items-stretch justify-end bg-transparent p-0',
  'lower-third-left': 'flex-col items-start justify-end bg-transparent p-[4%]',
  'transparent-key': 'flex-col items-stretch justify-end bg-transparent p-[4%]',
  'alert-banner': 'flex-col items-center justify-end bg-transparent p-[4%]',
}

const panelChrome: Record<OutputLookKind, string> = {
  full: 'grid h-full w-full max-w-none place-items-center border-0 bg-black/45 px-8 py-7 text-center shadow-none',
  'presenter-left':
    'w-full max-w-[980px] rounded-panel border border-white/10 bg-black/55 px-7 py-6 shadow-2xl md:w-[68%]',
  'lower-third':
    'grid h-[28%] min-h-[112px] w-full place-items-center border-y border-white/15 bg-black/85 px-6 py-4 text-center shadow-2xl md:min-h-[150px]',
  'lower-third-left':
    'grid h-[28%] min-h-[112px] w-full max-w-[1080px] items-center rounded-panel border border-white/15 bg-black/85 px-6 py-4 text-left shadow-2xl md:min-h-[150px] md:w-[72%]',
  'transparent-key':
    'w-full px-6 py-5 text-center text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.85)]',
  'alert-banner':
    'grid min-h-[112px] w-full max-w-[1160px] place-items-center rounded-compact border border-black/20 bg-saffron px-10 py-5 text-center text-ink shadow-2xl',
}

export function OutputFrame({
  frame,
  display,
  busyBackground = false,
  className,
  template,
}: OutputFrameProps) {
  const visibleLines = getVisibleLines(frame.blocks, display)
  const textFit = getBoundedTextFit(frame, display)
  const look = frame.look.kind
  const theme = getTemplateTheme(template)
  const themeStyles = createThemeStyles(theme, display)

  return (
    <section
      aria-label={`Live output: ${frame.title}`}
      className={cn(
        'relative flex aspect-video min-h-[320px] overflow-hidden text-white md:min-h-[360px]',
        layoutChrome[look],
        busyBackground &&
          !themeStyles &&
          'bg-[linear-gradient(160deg,rgba(13,20,24,0.86),rgba(13,20,24,0.34)),linear-gradient(90deg,#0c1417,#255a76_56%,#215846)]',
        className,
      )}
      data-layout={look}
      data-template-family={template?.family.id}
      data-template-source={template?.source}
      style={themeStyles?.background}
    >
      {busyBackground || theme ? <BusyBackgroundOrnament /> : null}
      <div className={cn('relative z-10', panelChrome[look])} style={themeStyles?.panel}>
        <OutputLines
          lines={visibleLines}
          display={display}
          textFit={textFit}
          template={template}
        />
        <OutputWorkIdentityFooter
          lines={visibleLines.workIdentity}
          display={display}
          template={template}
        />
      </div>
    </section>
  )
}

function OutputLines({
  lines,
  display,
  textFit,
  template,
}: {
  lines: VisibleOutputLines
  display: PresenterDisplaySettings
  textFit: ReturnType<typeof getBoundedTextFit>
  template?: ResolvedDisplayTemplate | undefined
}) {
  const activeLanguageLayerGap = getActiveLanguageLayerGap(lines, display)

  return (
    <div
      className="grid w-full gap-3"
      data-language-layer-gap={display.languageLayerGap}
    >
      {lines.announcements.map((line) => (
        <p
          className="font-bold leading-tight text-ink"
          dir={line.direction === 'auto' ? undefined : line.direction}
          key={line.id}
          lang={line.language}
          style={createFontSizeStyle(
            Math.max(display.translationFontSize + 10, 48),
            textFit.announcement,
            display.minimumAutoResizeFontSize,
            template,
            display,
            'announcement',
            line.style,
          )}
          {...createLayerPlacementAttributes(template, display, 'announcement')}
        >
          {line.text}
        </p>
      ))}

      {lines.arabic.map((line) => (
        <p
          className="font-arabic font-semibold leading-tight"
          dir="rtl"
          key={line.id}
          lang={line.language}
          style={createFontSizeStyle(
            display.arabicFontSize,
            textFit.source,
            display.minimumAutoResizeFontSize,
            template,
            display,
            'source',
            line.style,
          )}
          {...createLayerPlacementAttributes(template, display, 'source')}
        >
          <span>{line.text}</span>
          {line.referenceMarker ? (
            <span className="mr-3 inline-block text-[0.72em] font-bold text-white/85">
              {line.referenceMarker}
            </span>
          ) : null}
        </p>
      ))}

      {lines.primary.map((line, index) => {
        const languageLayerGap =
          activeLanguageLayerGap && index === 0 ? activeLanguageLayerGap : null

        return (
          <p
            className="font-bold leading-snug text-[#f6e7bc]"
            dir={line.direction === 'auto' ? undefined : line.direction}
            key={line.id}
            lang={line.language}
            style={createFontSizeStyle(
              display.translationFontSize,
              textFit.primary,
              display.minimumAutoResizeFontSize,
              template,
              display,
              'primary',
              line.style,
              languageLayerGap,
            )}
            {...createLayerPlacementAttributes(template, display, 'primary')}
            {...createLanguageLayerGapAttributes(languageLayerGap)}
          >
            {line.text}
          </p>
        )
      })}

      {lines.translations.map((line, index) => {
        const languageLayerGap =
          activeLanguageLayerGap && lines.primary.length === 0 && index === 0
            ? activeLanguageLayerGap
            : null

        return (
          <p
            className="font-bold leading-snug text-[#f6e7bc]"
            dir={line.direction === 'auto' ? undefined : line.direction}
            key={line.id}
            lang={line.language}
            style={createFontSizeStyle(
              display.translationFontSize,
              textFit.translation,
              display.minimumAutoResizeFontSize,
              template,
              display,
              'translation',
              line.style,
              languageLayerGap,
            )}
            {...createLayerPlacementAttributes(template, display, 'translation')}
            {...createLanguageLayerGapAttributes(languageLayerGap)}
          >
            <span>{line.text}</span>
            {line.referenceLabel ? (
              <span className="ml-2 inline-block text-[0.78em] text-[#f6e7bc]/85">
                {line.referenceLabel}
              </span>
            ) : null}
          </p>
        )
      })}

      {lines.instructions.map((line) => (
        <p
          className="rounded-compact bg-saffron/15 px-4 py-2 font-semibold text-saffron"
          dir={line.direction === 'auto' ? undefined : line.direction}
          key={line.id}
          lang={line.language}
          style={createFontSizeStyle(
            22,
            textFit.instruction,
            Math.min(display.minimumAutoResizeFontSize, 14),
            template,
            display,
            'instruction',
            line.style,
          )}
          {...createLayerPlacementAttributes(template, display, 'instruction')}
        >
          {line.text}
        </p>
      ))}

      {lines.metadata.map((line) => (
        <p
          className="font-semibold text-white/70"
          key={line.id}
          style={createFontSizeStyle(
            14,
            textFit.metadata,
            10,
            template,
            display,
            'metadata',
            line.style,
          )}
          {...createLayerPlacementAttributes(template, display, 'metadata')}
        >
          {line.text}
        </p>
      ))}
    </div>
  )
}

function OutputWorkIdentityFooter({
  display,
  lines,
  template,
}: {
  display: PresenterDisplaySettings
  lines: VisibleOutputLines['workIdentity']
  template?: ResolvedDisplayTemplate | undefined
}) {
  if (lines.length === 0) {
    return null
  }

  return (
    <div
      className="pointer-events-none absolute inset-x-6 bottom-3 flex items-center justify-between gap-4 text-white/70"
      data-output-work-footer="true"
      style={createScaledFontSizeStyle(14, template, display, 'metadata')}
    >
      {lines.map((line) => (
        <Fragment key={line.id}>
          <span className="min-w-0 truncate text-left font-semibold">
            {line.primaryLabel}
          </span>
          {line.secondaryLabel ? (
            <span className="min-w-0 truncate text-right font-semibold">
              {line.secondaryLabel}
            </span>
          ) : null}
        </Fragment>
      ))}
    </div>
  )
}

function createFontSizeStyle(
  baseSize: number,
  textScale: number,
  minimumSize: number,
  template: ResolvedDisplayTemplate | undefined,
  display: PresenterDisplaySettings,
  layer: keyof ResolvedDisplayTemplate['variant']['layerStyles'],
  lineStyle: TextStyle | undefined,
  languageLayerGap: LanguageLayerGap | null = null,
): CSSProperties {
  const safeMinimumSize = Math.min(Math.max(minimumSize, 8), baseSize)
  const layerStyle = template?.variant.layerStyles[layer]
  const fontScale = layerStyle?.fontScale ?? 1

  return {
    ...createLayerStyle(template, display, layer, lineStyle),
    ...createLayerPlacementStyle(template, display, layer),
    ...createLanguageLayerGapStyle(languageLayerGap),
    fontSize: `${Math.max(
      safeMinimumSize,
      Math.round(baseSize * textScale * fontScale),
    )}px`,
  }
}

function createScaledFontSizeStyle(
  baseSize: number,
  template?: ResolvedDisplayTemplate,
  display?: PresenterDisplaySettings,
  layer?: keyof ResolvedDisplayTemplate['variant']['layerStyles'],
  lineStyle?: TextStyle,
): CSSProperties {
  const fontScale = layer ? (template?.variant.layerStyles[layer]?.fontScale ?? 1) : 1

  return {
    ...(layer && display ? createLayerStyle(template, display, layer, lineStyle) : {}),
    ...(layer && display ? createLayerPlacementStyle(template, display, layer) : {}),
    fontSize: `${Math.round(baseSize * fontScale)}px`,
  }
}

function getActiveLanguageLayerGap(
  lines: VisibleOutputLines,
  display: PresenterDisplaySettings,
): LanguageLayerGap | null {
  if (
    display.languageLayerGap !== 'normal' &&
    lines.arabic.length > 0 &&
    (lines.primary.length > 0 || lines.translations.length > 0)
  ) {
    return display.languageLayerGap
  }

  return null
}

function createLanguageLayerGapStyle(
  languageLayerGap: LanguageLayerGap | null,
): CSSProperties {
  if (!languageLayerGap || languageLayerGap === 'normal') {
    return {}
  }

  if (languageLayerGap === 'small') {
    return { marginBlockStart: 'clamp(-6px, -0.4vw, -3px)' }
  }

  if (languageLayerGap === 'wide') {
    return { marginBlockStart: 'clamp(12px, 1.6vw, 26px)' }
  }

  return { marginBlockStart: 'clamp(24px, 2.6vw, 44px)' }
}

function createLanguageLayerGapAttributes(
  languageLayerGap: LanguageLayerGap | null,
): Record<string, string> {
  if (!languageLayerGap || languageLayerGap === 'normal') {
    return {}
  }

  return {
    'data-language-layer-gap-size': languageLayerGap,
    'data-language-layer-gap-target': 'readable',
  }
}

function createLayerStyle(
  template: ResolvedDisplayTemplate | undefined,
  display: PresenterDisplaySettings,
  layer: keyof ResolvedDisplayTemplate['variant']['layerStyles'],
  lineStyle: TextStyle | undefined,
): CSSProperties {
  const layerStyle = template?.variant.layerStyles[layer]
  const overrideColor = getDisplayLayerColorOverride(display, layer)

  return {
    ...(layerStyle?.color ? { color: layerStyle.color } : {}),
    ...(layerStyle?.backgroundColor
      ? { backgroundColor: layerStyle.backgroundColor }
      : {}),
    ...(overrideColor ? { color: overrideColor } : {}),
    ...(lineStyle?.color ? { color: lineStyle.color } : {}),
    ...(lineStyle?.backgroundColor ? { backgroundColor: lineStyle.backgroundColor } : {}),
  }
}

function getTemplateTheme(template: ResolvedDisplayTemplate | undefined) {
  if (!template?.family.themeId) {
    return null
  }

  return builtInThemePresets.find((theme) => theme.id === template.family.themeId) ?? null
}

function createThemeStyles(
  theme: (typeof builtInThemePresets)[number] | null,
  display: PresenterDisplaySettings,
): {
  background: CSSProperties
  panel: CSSProperties
} | null {
  const panelOverride = createPanelBackgroundOverride(display)

  if (!theme && Object.keys(panelOverride).length === 0) {
    return null
  }

  const asset = theme?.background.assetId
    ? builtInBackgroundAssets.find(
        (candidate) => candidate.id === theme.background.assetId,
      )
    : null
  const backgroundImage =
    theme?.background.style === 'image' && asset
      ? `${theme.background.cssValue}, url("${asset.src}")`
      : theme?.background.style === 'gradient'
        ? theme.background.cssValue
        : undefined

  return {
    background: {
      ...(theme ? { backgroundColor: theme.palette.background } : {}),
      ...(backgroundImage
        ? {
            backgroundImage,
            backgroundPosition: 'center',
            backgroundSize: 'cover',
          }
        : {}),
    },
    panel: {
      ...(theme?.palette.surface ? { backgroundColor: theme.palette.surface } : {}),
      ...panelOverride,
    },
  }
}

function getDisplayLayerColorOverride(
  display: PresenterDisplaySettings,
  layer: keyof ResolvedDisplayTemplate['variant']['layerStyles'],
): string | null {
  if (layer === 'source') {
    return display.arabicTextColor
  }

  if (
    layer === 'primary' ||
    layer === 'translation' ||
    layer === 'announcement' ||
    layer === 'instruction'
  ) {
    return display.translationTextColor
  }

  if (layer === 'metadata') {
    return display.metadataTextColor
  }

  return null
}

function createLayerPlacementStyle(
  template: ResolvedDisplayTemplate | undefined,
  display: PresenterDisplaySettings,
  layer: TemplateLayer,
): CSSProperties {
  const placement = resolveLayerPlacement(template, display, layer)

  return {
    ...getPlacementZoneStyle(placement.zone),
    ...getTextAlignmentStyle(placement.align),
  }
}

function createLayerPlacementAttributes(
  template: ResolvedDisplayTemplate | undefined,
  display: PresenterDisplaySettings,
  layer: TemplateLayer,
): Record<string, string> {
  const placement = resolveLayerPlacement(template, display, layer)

  return {
    'data-layer-align': placement.align,
    'data-layer-placement': placement.zone,
  }
}

function resolveLayerPlacement(
  template: ResolvedDisplayTemplate | undefined,
  display: PresenterDisplaySettings,
  layer: TemplateLayer,
): { align: TextLayerAlignment; zone: TextLayerPlacementZone } {
  const layerStyle = template?.variant.layerStyles[layer]
  const displayOverride = getDisplayLayerPlacement(display, layer)
  const zone = displayOverride?.zone ?? layerStyle?.placementZone ?? 'auto'
  const align =
    displayOverride?.align ??
    layerStyle?.textAlign ??
    getDefaultAlignmentForPlacementZone(zone)

  return { align, zone }
}

function getDisplayLayerPlacement(
  display: PresenterDisplaySettings,
  layer: TemplateLayer,
): { align: TextLayerAlignment; zone: TextLayerPlacementZone } | null {
  if (
    display.textPlacementZone === 'auto' ||
    !isLayerInTextPlacementScope(layer, display.textPlacementScope)
  ) {
    return null
  }

  return {
    align: getDefaultAlignmentForPlacementZone(display.textPlacementZone),
    zone: display.textPlacementZone,
  }
}

function isLayerInTextPlacementScope(
  layer: TemplateLayer,
  scope: TextPlacementScope,
): boolean {
  if (scope === 'source') {
    return layer === 'source'
  }

  if (scope === 'translation') {
    return isTranslationPlacementLayer(layer)
  }

  return layer === 'source' || isTranslationPlacementLayer(layer)
}

function isTranslationPlacementLayer(layer: TemplateLayer): boolean {
  return (
    layer === 'primary' ||
    layer === 'translation' ||
    layer === 'transliteration' ||
    layer === 'chorus' ||
    layer === 'announcement'
  )
}

function getDefaultAlignmentForPlacementZone(
  zone: TextLayerPlacementZone,
): TextLayerAlignment {
  if (zone === 'camera-safe-lower-right') {
    return 'left'
  }

  if (zone === 'camera-safe-lower-left') {
    return 'right'
  }

  return 'auto'
}

function getPlacementZoneStyle(zone: TextLayerPlacementZone): CSSProperties {
  if (zone === 'camera-safe-lower-right') {
    return {
      justifySelf: 'start',
      maxWidth: '68%',
      width: '100%',
    }
  }

  if (zone === 'camera-safe-lower-left') {
    return {
      justifySelf: 'end',
      maxWidth: '68%',
      width: '100%',
    }
  }

  if (zone === 'full') {
    return {
      justifySelf: 'stretch',
      width: '100%',
    }
  }

  return {}
}

function getTextAlignmentStyle(align: TextLayerAlignment): CSSProperties {
  if (align === 'auto') {
    return {}
  }

  return { textAlign: align }
}

function createPanelBackgroundOverride(display: PresenterDisplaySettings): CSSProperties {
  if (!display.panelBackgroundColor && display.panelBackgroundOpacity === 85) {
    return {}
  }

  return {
    backgroundColor: hexToRgba(
      display.panelBackgroundColor ?? '#000000',
      display.panelBackgroundOpacity / 100,
    ),
  }
}

function hexToRgba(hexColor: string, opacity: number): string {
  const hex = hexColor.replace('#', '')
  const red = Number.parseInt(hex.slice(0, 2), 16)
  const green = Number.parseInt(hex.slice(2, 4), 16)
  const blue = Number.parseInt(hex.slice(4, 6), 16)
  const safeOpacity = Math.min(Math.max(opacity, 0), 1)

  return `rgba(${red}, ${green}, ${blue}, ${safeOpacity})`
}

function BusyBackgroundOrnament() {
  return (
    <div
      aria-hidden="true"
      className="absolute bottom-[18%] right-[8%] h-[22%] w-[22%] rounded-t-full border-[10px] border-b-0 border-white/20"
    />
  )
}
