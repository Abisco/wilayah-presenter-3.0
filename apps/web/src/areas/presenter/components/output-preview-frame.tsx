import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'

import type { BackgroundAsset, ResolvedDisplayTemplate } from '@wilayah/domain'
import type { PresentationFrame } from '@wilayah/presenter'
import { cn } from '@wilayah/ui/lib/cn'

import type { PresenterDisplaySettings } from '../services'
import { OutputFrame } from './output-frame'

// Layout on the same 16:9 canvas as output, then scale the whole renderer.
const previewCanvasWidth = 1920
const previewCanvasHeight = 1080

const usePreviewLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export interface OutputPreviewFrameProps {
  frame: PresentationFrame
  display: PresenterDisplaySettings
  busyBackground?: boolean
  className?: string
  backgroundAsset?: BackgroundAsset | null | undefined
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
  overlay,
  overlayPlacement,
  template,
}: OutputPreviewFrameProps) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)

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

  const canvasStyle: CSSProperties = {
    height: `${previewCanvasHeight}px`,
    transform: `scale(${scale})`,
    width: `${previewCanvasWidth}px`,
  }

  return (
    <div
      className={cn(
        'relative aspect-video w-full overflow-hidden rounded-panel bg-ink',
        className,
      )}
      data-output-preview-canvas="scaled"
      ref={viewportRef}
    >
      <div
        className="absolute left-0 top-0 origin-top-left pointer-events-none"
        style={canvasStyle}
      >
        <OutputFrame
          busyBackground={busyBackground}
          className="h-[1080px] min-h-0 w-[1920px] max-w-none"
          display={display}
          frame={frame}
          backgroundAsset={backgroundAsset}
          overlay={overlay}
          {...(overlayPlacement ? { overlayPlacement } : {})}
          template={template}
        />
      </div>
    </div>
  )
}
