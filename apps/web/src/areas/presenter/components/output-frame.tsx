import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'

import {
  type BackgroundAsset,
  type OutputLookKind,
  type PresentationTextDocument,
  type PresentationTextRun,
  type ResolvedDisplayTemplate,
  type TextLayerAlignment,
  type TextLayerPlacementZone,
  type TextStyle,
  defaultPresentationHighlightColor,
  getPresentationTextRuns,
} from '@wilayah/domain'
import type { PresentationFrame } from '@wilayah/presenter'
import { cn } from '@wilayah/ui/lib/cn'

import { useOutputTextFit } from '../hooks'
import {
  getCountdownTimerDisplay,
  getFittedFontSize,
  textFitFloorPx,
  type LanguageLayerGap,
  type PresenterDisplaySettings,
  type TextFitResult,
  type TextPlacementScope,
} from '../services'
import { createThemeStyles, getTemplateTheme } from './output-frame-theme'
import { getVisibleLines } from './output-frame-utils'
import type { VisibleOutputLines } from './output-frame-utils'

type TemplateLayer = keyof ResolvedDisplayTemplate['variant']['layerStyles']

export interface OutputFrameProps {
  frame: PresentationFrame
  display: PresenterDisplaySettings
  busyBackground?: boolean
  className?: string
  backgroundAsset?: BackgroundAsset | null | undefined
  labelPrefix?: string
  mobileOutputMode?: 'scaled-scroll'
  now?: Date
  overlay?: ReactNode
  overlayPlacement?: 'frame' | 'panel'
  template?: ResolvedDisplayTemplate | undefined
  onTextFitChange?: (textFit: TextFitResult) => void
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
    'grid h-[28%] w-full place-items-center overflow-hidden border-y border-white/15 bg-black/85 px-6 py-4 text-center shadow-2xl',
  'lower-third-left':
    'grid h-[28%] w-full max-w-[1080px] items-center overflow-hidden rounded-panel border border-white/15 bg-black/85 px-6 py-4 text-left shadow-2xl md:w-[72%]',
  'transparent-key':
    'w-full px-6 py-5 text-center text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.85)]',
  'alert-banner':
    'grid min-h-[112px] w-full max-w-[1160px] place-items-center rounded-compact border border-black/20 bg-saffron px-10 py-5 text-center text-ink shadow-2xl',
}

const mobileScaledScrollFrameChrome =
  'max-lg:aspect-auto max-lg:min-h-svh max-lg:overflow-visible max-lg:justify-start max-lg:[--presenter-output-font-scale:0.72]'

const mobileScaledScrollPanelChrome =
  'max-lg:h-auto max-lg:min-h-svh max-lg:overflow-visible max-lg:place-items-start'

export function OutputFrame({
  frame,
  display,
  busyBackground = false,
  className,
  backgroundAsset,
  labelPrefix = 'Live output',
  mobileOutputMode,
  now,
  overlay,
  overlayPlacement = 'frame',
  template,
  onTextFitChange,
}: OutputFrameProps) {
  const visibleLines = getVisibleLines(frame.blocks, display)
  const usesMobileScaledScroll = mobileOutputMode === 'scaled-scroll'
  const frameRef = useRef<HTMLElement>(null)
  const textFit = useOutputTextFit(
    frameRef,
    getOutputFontSizeFormatter(usesMobileScaledScroll),
  )
  const look = frame.look.kind
  const theme = getTemplateTheme(template)
  const themeStyles = createThemeStyles(theme, display, backgroundAsset ?? null)
  const hasOutputBackgroundColor = Boolean(display.outputBackgroundColor)
  const renderNow = useCountdownNow({
    enabled: visibleLines.countdowns.length > 0,
    ...(now ? { now } : {}),
  })

  useEffect(() => onTextFitChange?.(textFit), [onTextFitChange, textFit])

  return (
    <section
      aria-label={`${labelPrefix}: ${frame.title}`}
      className={cn(
        'relative flex aspect-video min-h-[320px] overflow-hidden text-white md:min-h-[360px]',
        layoutChrome[look],
        usesMobileScaledScroll && mobileScaledScrollFrameChrome,
        busyBackground &&
          !themeStyles &&
          'bg-[linear-gradient(160deg,rgba(13,20,24,0.86),rgba(13,20,24,0.34)),linear-gradient(90deg,#0c1417,#255a76_56%,#215846)]',
        className,
      )}
      data-layout={look}
      data-mobile-output-mode={mobileOutputMode}
      data-template-family={template?.family.id}
      data-template-source={template?.source}
      data-text-fit-status={textFit.kind}
      ref={frameRef}
      style={themeStyles?.background}
    >
      {!hasOutputBackgroundColor && (busyBackground || theme) ? (
        <BusyBackgroundOrnament />
      ) : null}
      <div
        className={cn(
          'relative z-10',
          panelChrome[look],
          usesMobileScaledScroll && mobileScaledScrollPanelChrome,
          visibleLines.workIdentity.length > 0 && 'pb-10',
        )}
        data-text-fit-panel="true"
        style={themeStyles?.panel}
      >
        <OutputLines
          lines={visibleLines}
          display={display}
          now={renderNow}
          textFit={textFit}
          template={template}
          usesMobileScaledScroll={usesMobileScaledScroll}
        />
        <OutputWorkIdentityFooter
          lines={visibleLines.workIdentity}
          display={display}
          template={template}
          usesMobileScaledScroll={usesMobileScaledScroll}
        />
        {overlay && overlayPlacement === 'panel' ? overlay : null}
      </div>
      {overlay && overlayPlacement === 'frame' ? (
        <div className="pointer-events-none absolute inset-0 z-20">{overlay}</div>
      ) : null}
    </section>
  )
}

function OutputLines({
  lines,
  display,
  now,
  textFit,
  template,
  usesMobileScaledScroll,
}: {
  lines: VisibleOutputLines
  display: PresenterDisplaySettings
  now: Date
  textFit: TextFitResult
  template?: ResolvedDisplayTemplate | undefined
  usesMobileScaledScroll: boolean
}) {
  const activeLanguageLayerGap = getActiveLanguageLayerGap(lines, display)

  return (
    <div
      className={cn('grid w-full gap-3', usesMobileScaledScroll && 'max-lg:gap-2')}
      data-language-layer-gap={display.languageLayerGap}
    >
      {lines.announcements.map((line) => (
        <p
          className="font-bold leading-tight text-ink"
          dir={line.direction === 'auto' ? undefined : line.direction}
          key={line.id}
          lang={line.language}
          {...createFittedTextProps(
            Math.max(display.translationMaxFontSize + 10, 48),
            textFitFloorPx,
            textFit,
            template,
            display,
            'announcement',
            line.style,
            usesMobileScaledScroll,
          )}
          {...createLayerPlacementAttributes(template, display, 'announcement')}
        >
          {renderPresentationText(line)}
        </p>
      ))}

      {lines.countdowns.map((line) => (
        <div
          className="grid w-full min-w-0 gap-1 text-center"
          dir={line.direction === 'auto' ? undefined : line.direction}
          key={line.id}
          lang={line.language}
        >
          <p
            className="font-bold leading-tight"
            {...createFittedTextProps(
              Math.max(display.translationMaxFontSize + 8, 42),
              textFitFloorPx,
              textFit,
              template,
              display,
              'announcement',
              line.style,
              usesMobileScaledScroll,
            )}
          >
            {line.label}
          </p>
          <p
            className="font-black leading-none tracking-normal tabular-nums"
            data-countdown-display="true"
            {...createFittedTextProps(
              Math.max(display.translationMaxFontSize + 28, 58),
              textFitFloorPx,
              textFit,
              template,
              display,
              'announcement',
              line.style,
              usesMobileScaledScroll,
            )}
          >
            {getCountdownTimerDisplay(line, now)}
          </p>
          {line.supportingText ? (
            <p
              className="font-semibold leading-tight opacity-85"
              {...createFittedTextProps(
                Math.max(display.translationMaxFontSize, 26),
                textFitFloorPx,
                textFit,
                template,
                display,
                'announcement',
                line.style,
                usesMobileScaledScroll,
              )}
            >
              {line.supportingText}
            </p>
          ) : null}
        </div>
      ))}

      {lines.arabic.map((line) => (
        <p
          className="font-arabic font-semibold leading-tight"
          dir="rtl"
          key={line.id}
          lang={line.language}
          {...createFittedTextProps(
            display.arabicMaxFontSize,
            textFitFloorPx,
            textFit,
            template,
            display,
            'source',
            line.style,
            usesMobileScaledScroll,
          )}
          {...createLayerPlacementAttributes(template, display, 'source')}
        >
          <span>{renderPresentationText(line)}</span>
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
            {...createFittedTextProps(
              display.translationMaxFontSize,
              textFitFloorPx,
              textFit,
              template,
              display,
              'primary',
              line.style,
              usesMobileScaledScroll,
              languageLayerGap,
            )}
            {...createLayerPlacementAttributes(template, display, 'primary')}
            {...createLanguageLayerGapAttributes(languageLayerGap)}
          >
            {renderPresentationText(line)}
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
            {...createFittedTextProps(
              display.translationMaxFontSize,
              textFitFloorPx,
              textFit,
              template,
              display,
              'translation',
              line.style,
              usesMobileScaledScroll,
              languageLayerGap,
            )}
            {...createLayerPlacementAttributes(template, display, 'translation')}
            {...createLanguageLayerGapAttributes(languageLayerGap)}
          >
            <span>{renderPresentationText(line)}</span>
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
          {...createFittedTextProps(
            22,
            textFitFloorPx,
            textFit,
            template,
            display,
            'instruction',
            line.style,
            usesMobileScaledScroll,
          )}
          {...createLayerPlacementAttributes(template, display, 'instruction')}
        >
          {renderPresentationText(line)}
        </p>
      ))}

      {lines.metadata.map((line) => (
        <p
          className="font-semibold text-white/70"
          key={line.id}
          {...createFittedTextProps(
            14,
            10,
            textFit,
            template,
            display,
            'metadata',
            line.style,
            usesMobileScaledScroll,
          )}
          {...createLayerPlacementAttributes(template, display, 'metadata')}
        >
          {renderPresentationText(line)}
        </p>
      ))}
    </div>
  )
}

function OutputWorkIdentityFooter({
  display,
  lines,
  template,
  usesMobileScaledScroll,
}: {
  display: PresenterDisplaySettings
  lines: VisibleOutputLines['workIdentity']
  template?: ResolvedDisplayTemplate | undefined
  usesMobileScaledScroll: boolean
}) {
  if (lines.length === 0) {
    return null
  }

  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-x-6 bottom-3 flex items-center justify-between gap-4 text-white/70',
        usesMobileScaledScroll && 'max-lg:static max-lg:mt-5 max-lg:w-full',
      )}
      data-output-work-footer="true"
      style={createScaledFontSizeStyle(
        14,
        template,
        display,
        'metadata',
        undefined,
        usesMobileScaledScroll,
      )}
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

function renderPresentationText(line: {
  text: string
  presentationText?: PresentationTextDocument
}): ReactNode {
  if (!line.presentationText || line.presentationText.spans.length === 0) {
    return line.text
  }

  return getPresentationTextRuns(line.presentationText).map((run, index) => {
    if (run.marks.length === 0) {
      return <Fragment key={`${index}:${run.text}`}>{run.text}</Fragment>
    }

    return (
      <span
        className={getPresentationTextRunClassName(run)}
        data-presentation-text-marks={run.marks.join(' ')}
        data-presentation-text-run="true"
        key={`${index}:${run.text}`}
        style={getPresentationTextRunStyle(run)}
      >
        {run.text}
      </span>
    )
  })
}

function getPresentationTextRunClassName(run: PresentationTextRun): string {
  return cn(
    run.marks.includes('bold') && 'font-black',
    run.marks.includes('italic') && 'italic',
    run.marks.includes('underline') &&
      'underline decoration-[0.08em] underline-offset-[0.12em]',
    run.marks.includes('highlight') && 'rounded-[0.1em] px-[0.08em]',
  )
}

function getPresentationTextRunStyle(
  run: PresentationTextRun,
): CSSProperties | undefined {
  if (!run.marks.includes('highlight')) {
    return undefined
  }

  return {
    backgroundColor: run.highlightColor ?? defaultPresentationHighlightColor,
    color: '#101418',
  }
}

function useCountdownNow(input: { enabled: boolean; now?: Date }): Date {
  const [currentNow, setCurrentNow] = useState(() => input.now ?? new Date())

  useEffect(() => {
    if (!input.enabled || input.now) {
      return undefined
    }

    const interval = window.setInterval(() => {
      setCurrentNow(new Date())
    }, 1000)

    return () => window.clearInterval(interval)
  }, [input.enabled, input.now])

  return input.now ?? currentNow
}

function createFittedTextProps(
  maxPx: number,
  floorPx: number,
  textFit: TextFitResult,
  template: ResolvedDisplayTemplate | undefined,
  display: PresenterDisplaySettings,
  layer: keyof ResolvedDisplayTemplate['variant']['layerStyles'],
  lineStyle: TextStyle | undefined,
  usesMobileScaledScroll = false,
  languageLayerGap: LanguageLayerGap | null = null,
): {
  style: CSSProperties
  'data-text-fit-max-px': number
  'data-text-fit-floor-px': number
} {
  const fontScale = template?.variant.layerStyles[layer]?.fontScale ?? 1
  const element = { maxPx: Math.round(maxPx * fontScale), floorPx }

  return {
    'data-text-fit-max-px': element.maxPx,
    'data-text-fit-floor-px': element.floorPx,
    style: {
      ...createLayerStyle(template, display, layer, lineStyle),
      ...createLayerPlacementStyle(template, display, layer),
      ...createLanguageLayerGapStyle(languageLayerGap),
      fontSize: getOutputFontSizeFormatter(usesMobileScaledScroll)(
        getFittedFontSize(element, textFit),
      ),
    },
  }
}

function createScaledFontSizeStyle(
  baseSize: number,
  template?: ResolvedDisplayTemplate,
  display?: PresenterDisplaySettings,
  layer?: keyof ResolvedDisplayTemplate['variant']['layerStyles'],
  lineStyle?: TextStyle,
  usesMobileScaledScroll = false,
): CSSProperties {
  const fontScale = layer ? (template?.variant.layerStyles[layer]?.fontScale ?? 1) : 1
  const fontSize = Math.round(baseSize * fontScale)

  return {
    ...(layer && display ? createLayerStyle(template, display, layer, lineStyle) : {}),
    ...(layer && display ? createLayerPlacementStyle(template, display, layer) : {}),
    fontSize: getOutputFontSizeFormatter(usesMobileScaledScroll)(fontSize),
  }
}

function formatFixedFontSize(px: number): string {
  return `${px}px`
}

function formatScaledScrollFontSize(px: number): string {
  return `calc(${px}px * var(--presenter-output-font-scale, 1))`
}

function getOutputFontSizeFormatter(usesMobileScaledScroll: boolean) {
  return usesMobileScaledScroll ? formatScaledScrollFontSize : formatFixedFontSize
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

function BusyBackgroundOrnament() {
  return (
    <div
      aria-hidden="true"
      className="absolute bottom-[18%] right-[8%] h-[22%] w-[22%] rounded-t-full border-[10px] border-b-0 border-white/20"
    />
  )
}
