export const textFitFloorPx = 12
export const textFitLastResortPx = 8

export interface TextFitElement {
  maxPx: number
  floorPx: number
}

export type TextFitStep =
  | { kind: 'scaled'; scale: number }
  | { kind: 'below_floor'; px: number }

export type TextFitResult = TextFitStep | { kind: 'overflow'; px: number }

const textFitAtMaximumStep: TextFitStep = { kind: 'scaled', scale: 1 }

export const textFitAtMaximum: TextFitResult = textFitAtMaximumStep

// Absorbs float error so a scale of p / maxPx always renders exactly p px.
const scaleEpsilon = 1e-9

export function getFittedFontSize(
  element: TextFitElement,
  result: TextFitResult,
): number {
  const floorPx = Math.min(element.floorPx, element.maxPx)

  if (result.kind !== 'scaled') {
    return Math.min(floorPx, result.px)
  }

  return Math.max(floorPx, Math.floor(element.maxPx * result.scale + scaleEpsilon))
}

// `fits` must be monotonic: when a step fits, every later, smaller step fits too.
export function fitText(
  elements: readonly TextFitElement[],
  fits: (step: TextFitStep) => boolean,
): TextFitResult {
  const steps = listTextFitSteps(elements)

  if (fits(textFitAtMaximumStep)) {
    return textFitAtMaximumStep
  }

  let low = 1
  let high = steps.length

  while (low < high) {
    const middle = Math.floor((low + high) / 2)

    if (fits(steps[middle]!)) {
      high = middle
    } else {
      low = middle + 1
    }
  }

  return steps[low] ?? { kind: 'overflow', px: textFitLastResortPx }
}

function listTextFitSteps(elements: readonly TextFitElement[]): TextFitStep[] {
  const scales = new Set([1])

  for (const { maxPx, floorPx } of elements) {
    for (let px = Math.min(floorPx, maxPx); px < maxPx; px += 1) {
      scales.add(px / maxPx)
    }
  }

  const scaledSteps = [...scales]
    .sort((left, right) => right - left)
    .map((scale): TextFitStep => ({ kind: 'scaled', scale }))
  const belowFloorSteps = Array.from(
    { length: textFitFloorPx - textFitLastResortPx },
    (_, index): TextFitStep => ({ kind: 'below_floor', px: textFitFloorPx - 1 - index }),
  )

  return [...scaledSteps, ...belowFloorSteps]
}
