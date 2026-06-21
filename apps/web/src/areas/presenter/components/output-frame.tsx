import { Fragment, type CSSProperties } from 'react'

import type { OutputLookKind } from '@wilayah/domain'
import type { PresentationFrame } from '@wilayah/presenter'
import { cn } from '@wilayah/ui/lib/cn'

import type { PresenterDisplaySettings } from '../services'
import { getBoundedTextScale, getVisibleLines } from './output-frame-utils'
import type { VisibleOutputLines } from './output-frame-utils'

export interface OutputFrameProps {
  frame: PresentationFrame
  display: PresenterDisplaySettings
  busyBackground?: boolean
  className?: string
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
}: OutputFrameProps) {
  const visibleLines = getVisibleLines(frame.blocks, display)
  const textScale = getBoundedTextScale(frame, display)
  const look = frame.look.kind

  return (
    <section
      aria-label={`Live output: ${frame.title}`}
      className={cn(
        'relative flex aspect-video min-h-[320px] overflow-hidden text-white md:min-h-[360px]',
        layoutChrome[look],
        busyBackground &&
          'bg-[linear-gradient(160deg,rgba(13,20,24,0.86),rgba(13,20,24,0.34)),linear-gradient(90deg,#0c1417,#255a76_56%,#215846)]',
        className,
      )}
      data-layout={look}
    >
      {busyBackground ? <BusyBackgroundOrnament /> : null}
      <div className={cn('relative z-10', panelChrome[look])}>
        <OutputLines lines={visibleLines} display={display} textScale={textScale} />
        <OutputWorkIdentityFooter lines={visibleLines.workIdentity} />
      </div>
    </section>
  )
}

function OutputLines({
  lines,
  display,
  textScale,
}: {
  lines: VisibleOutputLines
  display: PresenterDisplaySettings
  textScale: number
}) {
  return (
    <div className="grid w-full gap-3">
      {lines.announcements.map((line) => (
        <p
          className="font-bold leading-tight text-ink"
          dir={line.direction === 'auto' ? undefined : line.direction}
          key={line.id}
          lang={line.language}
          style={createFontSizeStyle(
            Math.max(display.translationFontSize + 10, 48),
            textScale,
            display.minimumAutoResizeFontSize,
          )}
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
            textScale,
            display.minimumAutoResizeFontSize,
          )}
        >
          <span>{line.text}</span>
          {line.referenceMarker ? (
            <span className="mr-3 inline-block text-[0.72em] font-bold text-white/85">
              {line.referenceMarker}
            </span>
          ) : null}
        </p>
      ))}

      {lines.primary.map((line) => (
        <p
          className="font-bold leading-snug text-[#f6e7bc]"
          dir={line.direction === 'auto' ? undefined : line.direction}
          key={line.id}
          lang={line.language}
          style={createFontSizeStyle(
            display.translationFontSize,
            textScale,
            display.minimumAutoResizeFontSize,
          )}
        >
          {line.text}
        </p>
      ))}

      {lines.translations.map((line) => (
        <p
          className="font-bold leading-snug text-[#f6e7bc]"
          dir={line.direction === 'auto' ? undefined : line.direction}
          key={line.id}
          lang={line.language}
          style={createFontSizeStyle(
            display.translationFontSize,
            textScale,
            display.minimumAutoResizeFontSize,
          )}
        >
          <span>{line.text}</span>
          {line.referenceLabel ? (
            <span className="ml-2 inline-block text-[0.78em] text-[#f6e7bc]/85">
              {line.referenceLabel}
            </span>
          ) : null}
        </p>
      ))}

      {lines.instructions.map((line) => (
        <p
          className="rounded-compact bg-saffron/15 px-4 py-2 font-semibold text-saffron"
          dir={line.direction === 'auto' ? undefined : line.direction}
          key={line.id}
          lang={line.language}
          style={createScaledFontSizeStyle(22)}
        >
          {line.text}
        </p>
      ))}

      {lines.metadata.map((line) => (
        <p
          className="font-semibold text-white/70"
          key={line.id}
          style={createScaledFontSizeStyle(14)}
        >
          {line.text}
        </p>
      ))}
    </div>
  )
}

function OutputWorkIdentityFooter({
  lines,
}: {
  lines: VisibleOutputLines['workIdentity']
}) {
  if (lines.length === 0) {
    return null
  }

  return (
    <div
      className="pointer-events-none absolute inset-x-6 bottom-3 flex items-center justify-between gap-4 text-white/70"
      data-output-work-footer="true"
      style={createScaledFontSizeStyle(14)}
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
): CSSProperties {
  const safeMinimumSize = Math.min(Math.max(minimumSize, 8), baseSize)

  return {
    fontSize: `${Math.max(safeMinimumSize, Math.round(baseSize * textScale))}px`,
  }
}

function createScaledFontSizeStyle(baseSize: number): CSSProperties {
  return {
    fontSize: `${baseSize}px`,
  }
}

function BusyBackgroundOrnament() {
  return (
    <div
      aria-hidden="true"
      className="absolute bottom-[18%] right-[8%] h-[22%] w-[22%] rounded-t-full border-[10px] border-b-0 border-white/20"
    />
  )
}
