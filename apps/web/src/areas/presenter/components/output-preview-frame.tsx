import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'

import type {
  BackgroundAsset,
  OutputLookKind,
  ResolvedDisplayTemplate,
} from '@wilayah/domain'
import type { PresentationFrame } from '@wilayah/presenter'
import { cn } from '@wilayah/ui/lib/cn'

import { useReportedOutputViewport } from '../hooks'
import { textFitAtMaximum } from '../services'
import type { PresenterDisplaySettings, TextFitResult } from '../services'
import { OutputFrame } from './output-frame'
import { TextFitNotice } from './text-fit-notice'

const readablePreviewModeZoom = 1.78

const usePreviewLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export type OutputPreviewMode = 'exact' | 'readable'

interface OutputReadablePreviewCrop {
  anchorX: number
  anchorY: number
  destinationX: number
  destinationY: number
  zoom?: number
}

const readablePreviewCrops: Record<OutputLookKind, OutputReadablePreviewCrop> = {
  full: {
    anchorX: 0.5,
    anchorY: 0.5,
    destinationX: 0.5,
    destinationY: 0.5,
  },
  'presenter-left': {
    anchorX: 0.34,
    anchorY: 0.52,
    destinationX: 0.42,
    destinationY: 0.5,
    zoom: 1.62,
  },
  'lower-third': {
    anchorX: 0.5,
    anchorY: 0.84,
    destinationX: 0.5,
    destinationY: 0.74,
  },
  'lower-third-left': {
    anchorX: 0.36,
    anchorY: 0.84,
    destinationX: 0.42,
    destinationY: 0.74,
  },
  'transparent-key': {
    anchorX: 0.5,
    anchorY: 0.78,
    destinationX: 0.5,
    destinationY: 0.72,
  },
  'alert-banner': {
    anchorX: 0.5,
    anchorY: 0.84,
    destinationX: 0.5,
    destinationY: 0.74,
  },
}

export interface OutputPreviewFrameProps {
  frame: PresentationFrame
  display: PresenterDisplaySettings
  busyBackground?: boolean
  className?: string
  /** Fit inside a sized container query box, letterboxed, instead of filling its width. */
  contain?: boolean
  backgroundAsset?: BackgroundAsset | null | undefined
  labelPrefix?: string
  mode?: OutputPreviewMode | undefined
  overlay?: ReactNode
  onTextFitChange?: (textFit: TextFitResult) => void
  overlayPlacement?: 'frame' | 'panel'
  template?: ResolvedDisplayTemplate | undefined
}

export function OutputPreviewFrame({
  frame,
  display,
  busyBackground = false,
  className,
  contain = false,
  backgroundAsset,
  labelPrefix,
  mode = 'exact',
  onTextFitChange,
  overlay,
  overlayPlacement,
  template,
}: OutputPreviewFrameProps) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const canvas = useReportedOutputViewport()
  const [scale, setScale] = useState(1)
  const [textFit, setTextFit] = useState<TextFitResult>(textFitAtMaximum)

  usePreviewLayoutEffect(() => {
    const viewport = viewportRef.current

    if (!viewport || typeof window === 'undefined') {
      return undefined
    }

    const activeViewport = viewport

    function updateScale(): void {
      const width = activeViewport.getBoundingClientRect().width

      if (width > 0) {
        setScale(width / canvas.width)
      }
    }

    updateScale()

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateScale)
      return () => window.removeEventListener('resize', updateScale)
    }

    const observer = new ResizeObserver(updateScale)
    observer.observe(activeViewport)

    return () => observer.disconnect()
  }, [canvas.width])

  usePreviewLayoutEffect(() => onTextFitChange?.(textFit), [onTextFitChange, textFit])

  const readableCrop = mode === 'readable' ? readablePreviewCrops[frame.look.kind] : null
  const zoom = readableCrop?.zoom ?? (readableCrop ? readablePreviewModeZoom : 1)
  const displayScale = scale * zoom
  const offsetX = readableCrop
    ? roundPreviewPixel(
        canvas.width * scale * (readableCrop.destinationX - readableCrop.anchorX * zoom),
      )
    : 0
  const offsetY = readableCrop
    ? roundPreviewPixel(
        canvas.height * scale * (readableCrop.destinationY - readableCrop.anchorY * zoom),
      )
    : 0

  const canvasStyle: CSSProperties = {
    height: `${canvas.height}px`,
    left: `${offsetX}px`,
    top: `${offsetY}px`,
    transform: `scale(${displayScale})`,
    width: `${canvas.width}px`,
  }

  return (
    <div
      className={cn('relative w-full overflow-hidden rounded-panel bg-ink', className)}
      data-output-preview-canvas="scaled"
      data-output-preview-mode={mode}
      ref={viewportRef}
      style={{
        aspectRatio: `${canvas.width} / ${canvas.height}`,
        ...(contain
          ? { width: `min(100cqw, calc(100cqh * ${canvas.width} / ${canvas.height}))` }
          : {}),
      }}
    >
      <div className="pointer-events-none absolute origin-top-left" style={canvasStyle}>
        <OutputFrame
          busyBackground={busyBackground}
          className="h-full min-h-0 w-full max-w-none md:min-h-0"
          display={display}
          frame={frame}
          backgroundAsset={backgroundAsset}
          {...(labelPrefix ? { labelPrefix } : {})}
          onTextFitChange={setTextFit}
          overlay={overlay}
          {...(overlayPlacement ? { overlayPlacement } : {})}
          template={template}
        />
      </div>
      <TextFitNotice textFit={textFit} />
    </div>
  )
}

function roundPreviewPixel(value: number): number {
  return Math.round(value * 1000) / 1000
}
