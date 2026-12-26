// PROTOTYPE (#200): throwaway. A look-alike of /output on fixed-resolution fixture text.
// It is NOT the real renderer; it only needs to be close enough to judge console layout.
import { useLayoutEffect, useRef, useState } from 'react'

import type { Slide } from './content'
import { MarkedText } from './d/marked-text'
import type { Mark } from './d/marks'
import type { FitResult, OutputResolution } from './use-console-model'

export interface MockLook {
  boxColor: string
  boxOpacity: number
  arabicColor: string
  englishColor: string
  metaColor: string
  arabicFont: string
}

export const FIT_FLOOR_PX = 12

interface MockOutputProps {
  slide: Slide | null
  layout: 'third' | 'full' | 'keyable' | 'alert'
  background: string
  arabicPx: number
  englishPx: number
  lineSpacing: number
  showArabic: boolean
  showEnglish: boolean
  resolution: OutputResolution
  onFit?: ((fit: FitResult) => void) | undefined
  className?: string | undefined
  look?: MockLook | undefined
  marks?: readonly Mark[] | undefined
  // When set, the fit stops shrinking here and marks the text as continuing instead of printing it tiny.
  minPx?: { arabic: number; english: number } | undefined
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
  look,
  marks,
  minPx,
}: MockOutputProps) {
  const frameRef = useRef<HTMLDivElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const arabicRef = useRef<HTMLParagraphElement>(null)
  const englishRef = useRef<HTMLParagraphElement>(null)
  const badgeRef = useRef<HTMLDivElement>(null)
  const fadeRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.4)

  useLayoutEffect(() => {
    const frame = frameRef.current

    if (!frame) {
      return
    }

    const observer = new ResizeObserver(() =>
      setScale(frame.clientWidth / resolution.width),
    )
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
    box.style.justifyContent = 'center'

    for (
      let guard = 0;
      guard < 80 && box.scrollHeight > box.clientHeight + 1;
      guard += 1
    ) {
      const nextA = a * 0.96
      const nextE = e * 0.96

      if (
        minPx &&
        ((showArabic && slide.arabic && nextA < minPx.arabic) ||
          (showEnglish && nextE < minPx.english))
      ) {
        break
      }

      a = nextA
      e = nextE
      apply()
    }

    const overflowing = box.scrollHeight > box.clientHeight + 1
    const pages =
      minPx && overflowing ? Math.ceil(box.scrollHeight / box.clientHeight) : 1
    const badge = badgeRef.current
    const fade = fadeRef.current

    if (badge) {
      badge.style.display = pages > 1 ? 'block' : 'none'
      badge.textContent = `Part 1 of about ${pages} · continues`
    }

    if (fade) fade.style.display = pages > 1 ? 'block' : 'none'
    // Part 1 starts at the top of the box instead of being cropped equally at both ends.
    if (pages > 1) box.style.justifyContent = 'flex-start'

    const used = [showArabic && slide.arabic ? a : Infinity, showEnglish ? e : Infinity]
    onFit?.({
      arabicPx: Math.round(a),
      englishPx: Math.round(e),
      belowFloor: Math.min(...used) < FIT_FLOOR_PX,
      pages,
    })
  }, [
    slide,
    layout,
    arabicPx,
    englishPx,
    lineSpacing,
    showArabic,
    showEnglish,
    resolution,
    onFit,
    minPx,
  ])

  const bandHeight = Math.round(resolution.height * (layout === 'alert' ? 0.45 : 0.28))
  const isThird = layout !== 'full'
  const boxBackground = look
    ? hexToRgba(look.boxColor, layout === 'keyable' ? 1 : look.boxOpacity / 100)
    : 'rgba(0,0,0,0.86)'
  const arabicFamily =
    look?.arabicFont ??
    "'Noto Naskh Arabic','Scheherazade New','Geeza Pro','Al Nile',serif"

  return (
    <div
      ref={frameRef}
      className={className}
      style={{
        height: resolution.height * scale,
        position: 'relative',
        overflow: 'hidden',
      }}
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
          background: layout === 'keyable' ? '#00b140' : background,
          fontFamily: 'Inter, system-ui, sans-serif',
        }}
      >
        {slide ? (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: isThird ? undefined : 0,
              height: isThird ? bandHeight : undefined,
              bottom: layout === 'alert' ? '27%' : 0,
              border: layout === 'alert' ? '8px solid #d93025' : undefined,
              background: isThird ? boxBackground : 'transparent',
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
                    color: look?.arabicColor ?? '#fff',
                    fontSize: arabicPx,
                    fontFamily: arabicFamily,
                  }}
                >
                  <MarkedText
                    text={slide.arabic}
                    marks={(marks ?? []).filter((mark) => mark.lang === 'arabic')}
                  />
                </p>
              ) : null}
              {showEnglish ? (
                <p
                  ref={englishRef}
                  style={{
                    margin: 0,
                    color: look?.englishColor ?? '#f7e19a',
                    fontWeight: 600,
                    fontSize: englishPx,
                    whiteSpace: 'pre-line',
                  }}
                >
                  <MarkedText
                    text={slide.english}
                    marks={(marks ?? []).filter((mark) => mark.lang === 'english')}
                  />
                </p>
              ) : null}
            </div>
            <div
              ref={badgeRef}
              style={{
                display: 'none',
                position: 'absolute',
                top: 10,
                right: 24,
                padding: '4px 14px',
                borderRadius: 6,
                background: '#d93025',
                color: '#fff',
                fontSize: 22,
                fontWeight: 700,
              }}
            />
            <div
              ref={fadeRef}
              style={{
                display: 'none',
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 36,
                height: 60,
                background: 'linear-gradient(transparent, rgba(0,0,0,0.9))',
              }}
            />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '0 24px 8px',
                fontSize: 13,
                color: look?.metaColor ?? 'rgba(255,255,255,0.7)',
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

function hexToRgba(hex: string, alpha: number): string {
  const value = hex.replace('#', '')
  const channel = (start: number) =>
    Number.parseInt(value.slice(start, start + 2), 16) || 0

  return `rgba(${channel(0)},${channel(2)},${channel(4)},${alpha})`
}
