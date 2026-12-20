// PROTOTYPE (#200): throwaway. A look-alike of /output on fixed-resolution fixture text.
// It is NOT the real renderer; it only needs to be close enough to judge console layout.
import { useLayoutEffect, useRef, useState } from 'react'

import type { Slide } from './content'
import type { FitResult, OutputLayout, OutputResolution } from './use-console-model'

export const FIT_FLOOR_PX = 12

interface MockOutputProps {
  slide: Slide | null
  layout: OutputLayout
  background: string
  arabicPx: number
  englishPx: number
  lineSpacing: number
  showArabic: boolean
  showEnglish: boolean
  resolution: OutputResolution
  onFit?: (fit: FitResult) => void
  className?: string
}

export function MockOutput({
  slide,
  layout,
  background,
  arabicPx,
  englishPx,
  lineSpacing,
  showArabic,
  showEnglish,
  resolution,
  onFit,
  className,
}: MockOutputProps) {
  const frameRef = useRef<HTMLDivElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const arabicRef = useRef<HTMLParagraphElement>(null)
  const englishRef = useRef<HTMLParagraphElement>(null)
  const [scale, setScale] = useState(0.4)

  useLayoutEffect(() => {
    const frame = frameRef.current

    if (!frame) {
      return
    }

    const observer = new ResizeObserver(() => setScale(frame.clientWidth / resolution.width))
    observer.observe(frame)
    setScale(frame.clientWidth / resolution.width)
    return () => observer.disconnect()
  }, [resolution.width])

  // Engine only shrinks (decided in #199): step both sizes down until the box stops overflowing.
  useLayoutEffect(() => {
    const box = boxRef.current
    const arabic = arabicRef.current
    const english = englishRef.current

    if (!box || !slide) {
      return
    }

    let a = arabicPx
    let e = englishPx
    const apply = () => {
      if (arabic) arabic.style.fontSize = `${a}px`
      if (english) english.style.fontSize = `${e}px`
    }

    apply()

    for (let guard = 0; guard < 80 && box.scrollHeight > box.clientHeight + 1; guard += 1) {
      a *= 0.96
      e *= 0.96
      apply()
    }

    const used = [showArabic && slide.arabic ? a : Infinity, showEnglish ? e : Infinity]
    onFit?.({
      arabicPx: Math.round(a),
      englishPx: Math.round(e),
      belowFloor: Math.min(...used) < FIT_FLOOR_PX,
    })
  }, [slide, layout, arabicPx, englishPx, lineSpacing, showArabic, showEnglish, resolution, onFit])

  const bandHeight = Math.round(resolution.height * 0.28)
  const isThird = layout === 'third'

  return (
    <div
      ref={frameRef}
      className={className}
      style={{ height: resolution.height * scale, position: 'relative', overflow: 'hidden' }}
    >
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: resolution.width,
          height: resolution.height,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          background,
          fontFamily: 'Inter, system-ui, sans-serif',
        }}
      >
        {slide ? (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              top: isThird ? undefined : 0,
              height: isThird ? bandHeight : undefined,
              background: isThird ? 'rgba(0,0,0,0.86)' : 'transparent',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              ref={boxRef}
              style={{
                flex: 1,
                minHeight: 0,
                overflow: 'hidden',
                padding: isThird ? '14px 120px 0' : '48px 160px 0',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                gap: 8,
                textAlign: 'center',
                lineHeight: lineSpacing,
              }}
            >
              {showArabic && slide.arabic ? (
                <p
                  ref={arabicRef}
                  dir="rtl"
                  style={{
                    margin: 0,
                    color: '#fff',
                    fontSize: arabicPx,
                    fontFamily: "'Noto Naskh Arabic','Scheherazade New','Geeza Pro','Al Nile',serif",
                  }}
                >
                  {slide.arabic}
                </p>
              ) : null}
              {showEnglish ? (
                <p
                  ref={englishRef}
                  style={{ margin: 0, color: '#f7e19a', fontWeight: 600, fontSize: englishPx }}
                >
                  {slide.english}
                </p>
              ) : null}
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '0 24px 8px',
                fontSize: 13,
                color: 'rgba(255,255,255,0.7)',
              }}
            >
              <span>{slide.footerLeft}</span>
              <span>{slide.footerRight}</span>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
