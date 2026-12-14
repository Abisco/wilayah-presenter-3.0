import {
  useLayoutEffect,
  useState,
  type Dispatch,
  type RefObject,
  type SetStateAction,
} from 'react'

import {
  fitText,
  getFittedFontSize,
  textFitAtMaximum,
  type TextFitElement,
  type TextFitResult,
} from '../services'

interface FittedLine {
  node: HTMLElement
  element: TextFitElement
}

interface Box {
  top: number
  right: number
  bottom: number
  left: number
}

const textFitMaxAttribute = 'data-text-fit-max-px'
const textFitFloorAttribute = 'data-text-fit-floor-px'
const textFitPanelAttribute = 'data-text-fit-panel'

export function useOutputTextFit(
  frameRef: RefObject<HTMLElement | null>,
  formatFontSize: (px: number) => string,
): TextFitResult {
  const [fit, setFit] = useState<TextFitResult>(textFitAtMaximum)

  // eslint-disable-next-line react-hooks/exhaustive-deps -- Any render can change text or sizes; an unchanged fit skips the update.
  useLayoutEffect(() => {
    const frame = frameRef.current

    if (frame) {
      updateTextFit(frame, formatFontSize, setFit)
    }
  })

  useLayoutEffect(() => {
    const frame = frameRef.current

    if (!frame) {
      return undefined
    }

    const activeFrame = frame
    const refit = () => updateTextFit(activeFrame, formatFontSize, setFit)
    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(refit)

    observer?.observe(activeFrame)
    document.fonts.addEventListener('loadingdone', refit)

    return () => {
      observer?.disconnect()
      document.fonts.removeEventListener('loadingdone', refit)
    }
  }, [frameRef, formatFontSize])

  return fit
}

function updateTextFit(
  frame: HTMLElement,
  formatFontSize: (px: number) => string,
  setFit: Dispatch<SetStateAction<TextFitResult>>,
): void {
  const next = measureTextFit(frame, formatFontSize)

  setFit((current) => (isSameTextFit(current, next) ? current : next))
}

function measureTextFit(
  frame: HTMLElement,
  formatFontSize: (px: number) => string,
): TextFitResult {
  const lines = [...frame.querySelectorAll<HTMLElement>(`[${textFitMaxAttribute}]`)].map(
    (node): FittedLine => ({
      node,
      element: {
        maxPx: Number(node.getAttribute(textFitMaxAttribute)),
        floorPx: Number(node.getAttribute(textFitFloorAttribute)),
      },
    }),
  )
  const panel = frame.querySelector<HTMLElement>(`[${textFitPanelAttribute}]`)
  const applyFit = (fit: TextFitResult) => {
    for (const line of lines) {
      line.node.style.fontSize = formatFontSize(getFittedFontSize(line.element, fit))
    }
  }
  const fit = fitText(
    lines.map((line) => line.element),
    (step) => {
      applyFit(step)
      return isTextContained(frame, panel, lines)
    },
  )

  applyFit(fit)
  return fit
}

function isTextContained(
  frame: HTMLElement,
  panel: HTMLElement | null,
  lines: readonly FittedLine[],
): boolean {
  const boxes = [getContentBox(frame), ...(panel ? [getContentBox(panel)] : [])]
  const tolerance = getLayoutScale(frame)

  return lines.every(({ node }) => {
    const line = node.getBoundingClientRect()

    return (
      node.scrollWidth <= node.clientWidth + 1 &&
      boxes.every(
        (box) =>
          line.top >= box.top - tolerance &&
          line.bottom <= box.bottom + tolerance &&
          line.left >= box.left - tolerance &&
          line.right <= box.right + tolerance,
      )
    )
  })
}

function getContentBox(node: HTMLElement): Box {
  const rect = node.getBoundingClientRect()
  const scale = getLayoutScale(node)
  const style = getComputedStyle(node)
  const inset = (border: number, padding: string) =>
    (border + Number.parseFloat(padding)) * scale

  return {
    top: rect.top + inset(node.clientTop, style.paddingTop),
    right: rect.right - inset(node.clientLeft, style.paddingRight),
    bottom: rect.bottom - inset(node.clientTop, style.paddingBottom),
    left: rect.left + inset(node.clientLeft, style.paddingLeft),
  }
}

// The preview scales its 1920x1080 canvas with a CSS transform.
function getLayoutScale(node: HTMLElement): number {
  return node.offsetWidth > 0 ? node.getBoundingClientRect().width / node.offsetWidth : 1
}

function isSameTextFit(left: TextFitResult, right: TextFitResult): boolean {
  if (left.kind === 'scaled' && right.kind === 'scaled') {
    return left.scale === right.scale
  }

  return left.kind === right.kind && 'px' in left && 'px' in right && left.px === right.px
}
