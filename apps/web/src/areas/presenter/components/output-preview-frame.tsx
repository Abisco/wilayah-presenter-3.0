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

import { textFitAtMaximum } from '../services'
import type { PresenterDisplaySettings, TextFitResult } from '../services'
import { OutputFrame } from './output-frame'
import { TextFitNotice } from './text-fit-notice'

// Layout on the same 16:9 canvas as output, then scale the whole renderer.
const previewCanvasWidth = 1920
const previewCanvasHeight = 1080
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
  backgroundAsset?: BackgroundAsset | null | undefined
  mode?: OutputPreviewMode | undefined
  overlay?: ReactNode
  overlayPlacement?: 'frame' | 'panel'
  template?: ResolvedDisplayTemplate | undefined
}

export function OutputPreviewFrame({
  frame,
  display,
  busyBackground = false,
  className,
  backgroundAsset,
  mode = 'exact',
  overlay,
  overlayPlacement,
  template,
}: OutputPreviewFrameProps) {
  const viewportRef = useRef<HTMLDivElement>(null)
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
        setScale(width / previewCanvasWidth)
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
  }, [])

  const readableCrop = mode === 'readable' ? readablePreviewCrops[frame.look.kind] : null
  const zoom = readableCrop?.zoom ?? (readableCrop ? readablePreviewModeZoom : 1)
  const displayScale = scale * zoom
  const offsetX = readableCrop
    ? roundPreviewPixel(
        previewCanvasWidth *
          scale *
          (readableCrop.destinationX - readableCrop.anchorX * zoom),
      )
    : 0
  const offsetY = readableCrop
    ? roundPreviewPixel(
        previewCanvasHeight *
          scale *
          (readableCrop.destinationY - readableCrop.anchorY * zoom),
      )
    : 0

  const canvasStyle: CSSProperties = {
    height: `${previewCanvasHeight}px`,
    left: `${offsetX}px`,
    top: `${offsetY}px`,
    transform: `scale(${displayScale})`,
    width: `${previewCanvasWidth}px`,
  }

  return (
    <div
      className={cn(
        'relative aspect-video w-full overflow-hidden rounded-panel bg-ink',
        className,
      )}
      data-output-preview-canvas="scaled"
      data-output-preview-mode={mode}
      ref={viewportRef}
    >
      <div className="pointer-events-none absolute origin-top-left" style={canvasStyle}>
        <OutputFrame
          busyBackground={busyBackground}
          className="h-[1080px] min-h-0 w-[1920px] max-w-none"
          display={display}
          frame={frame}
          backgroundAsset={backgroundAsset}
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
