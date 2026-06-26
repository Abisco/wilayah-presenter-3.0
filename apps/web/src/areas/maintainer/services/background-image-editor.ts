export const backgroundImageEditVariants = ['desktop', 'mobile'] as const

export type BackgroundImageEditVariant = (typeof backgroundImageEditVariants)[number]

export type BackgroundImageOutputMime = 'image/webp' | 'image/jpeg' | 'image/png'

export interface BackgroundImageOutputTarget {
  height: number
  mime: BackgroundImageOutputMime
  quality: number
  width: number
}

export interface BackgroundImageFocalPoint {
  x: number
  y: number
}

export interface BackgroundImageEditRecipe {
  blurRadius: number
  focalPoint: BackgroundImageFocalPoint
  output: BackgroundImageOutputTarget
  variant: BackgroundImageEditVariant
  zoom: number
}

export interface BackgroundImageSourceSize {
  height: number
  width: number
}

export interface BackgroundImageDrawPlan {
  drawHeight: number
  drawWidth: number
  offsetX: number
  offsetY: number
  scale: number
  targetHeight: number
  targetWidth: number
}

export interface BackgroundImageDragInput {
  deltaX: number
  deltaY: number
  image: BackgroundImageSourceSize
  previewHeight: number
  previewWidth: number
  recipe: BackgroundImageEditRecipe
}

export const backgroundImageOutputTargets: Record<
  BackgroundImageEditVariant,
  BackgroundImageOutputTarget
> = {
  desktop: {
    height: 1080,
    mime: 'image/webp',
    quality: 0.86,
    width: 1920,
  },
  mobile: {
    height: 1920,
    mime: 'image/webp',
    quality: 0.86,
    width: 1080,
  },
}

const minZoom = 1
const maxZoom = 4
const minBlurRadius = 0
const maxBlurRadius = 24

export function createDefaultBackgroundImageEditRecipe(
  variant: BackgroundImageEditVariant,
): BackgroundImageEditRecipe {
  return {
    blurRadius: 0,
    focalPoint: {
      x: 0.5,
      y: 0.5,
    },
    output: backgroundImageOutputTargets[variant],
    variant,
    zoom: 1,
  }
}

export function normalizeBackgroundImageEditRecipe(
  recipe: BackgroundImageEditRecipe,
): BackgroundImageEditRecipe {
  return {
    ...recipe,
    blurRadius: clamp(recipe.blurRadius, minBlurRadius, maxBlurRadius),
    focalPoint: {
      x: clamp(recipe.focalPoint.x, 0, 1),
      y: clamp(recipe.focalPoint.y, 0, 1),
    },
    output: {
      ...recipe.output,
      height: Math.max(1, Math.round(recipe.output.height)),
      quality: clamp(recipe.output.quality, 0.1, 1),
      width: Math.max(1, Math.round(recipe.output.width)),
    },
    zoom: clamp(recipe.zoom, minZoom, maxZoom),
  }
}

export function createBackgroundImageDrawPlan(input: {
  image: BackgroundImageSourceSize
  recipe: BackgroundImageEditRecipe
}): BackgroundImageDrawPlan {
  const recipe = normalizeBackgroundImageEditRecipe(input.recipe)
  const targetWidth = recipe.output.width
  const targetHeight = recipe.output.height
  const coverScale = Math.max(
    targetWidth / input.image.width,
    targetHeight / input.image.height,
  )
  const scale = coverScale * recipe.zoom
  const drawWidth = input.image.width * scale
  const drawHeight = input.image.height * scale

  return {
    drawHeight,
    drawWidth,
    offsetX: clampDrawOffset(
      targetWidth / 2 - recipe.focalPoint.x * drawWidth,
      targetWidth,
      drawWidth,
    ),
    offsetY: clampDrawOffset(
      targetHeight / 2 - recipe.focalPoint.y * drawHeight,
      targetHeight,
      drawHeight,
    ),
    scale,
    targetHeight,
    targetWidth,
  }
}

export function moveBackgroundImageFocalPoint(
  input: BackgroundImageDragInput,
): BackgroundImageEditRecipe {
  if (input.previewWidth <= 0 || input.previewHeight <= 0) {
    return normalizeBackgroundImageEditRecipe(input.recipe)
  }

  const plan = createBackgroundImageDrawPlan({
    image: input.image,
    recipe: input.recipe,
  })
  const outputDeltaX = (input.deltaX / input.previewWidth) * plan.targetWidth
  const outputDeltaY = (input.deltaY / input.previewHeight) * plan.targetHeight
  const nextOffsetX = plan.offsetX + outputDeltaX
  const nextOffsetY = plan.offsetY + outputDeltaY

  return normalizeBackgroundImageEditRecipe({
    ...input.recipe,
    focalPoint: {
      x: (plan.targetWidth / 2 - nextOffsetX) / plan.drawWidth,
      y: (plan.targetHeight / 2 - nextOffsetY) / plan.drawHeight,
    },
  })
}

function clampDrawOffset(offset: number, targetSize: number, drawSize: number): number {
  if (drawSize <= targetSize) {
    return (targetSize - drawSize) / 2
  }

  return clamp(offset, targetSize - drawSize, 0)
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min
  }

  return Math.min(Math.max(value, min), max)
}
