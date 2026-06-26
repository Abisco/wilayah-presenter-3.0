import { describe, expect, it } from 'vitest'

import {
  createBackgroundImageDrawPlan,
  createDefaultBackgroundImageEditRecipe,
  moveBackgroundImageFocalPoint,
  normalizeBackgroundImageEditRecipe,
} from './background-image-editor'

describe('background image editor recipes', () => {
  it('creates desktop and mobile output recipes with presenter-safe sizes', () => {
    expect(createDefaultBackgroundImageEditRecipe('desktop')).toMatchObject({
      variant: 'desktop',
      output: {
        width: 1920,
        height: 1080,
        mime: 'image/webp',
      },
      zoom: 1,
      blurRadius: 0,
    })
    expect(createDefaultBackgroundImageEditRecipe('mobile')).toMatchObject({
      variant: 'mobile',
      output: {
        width: 1080,
        height: 1920,
        mime: 'image/webp',
      },
    })
  })

  it('normalizes crop, zoom, blur, and output settings into safe ranges', () => {
    expect(
      normalizeBackgroundImageEditRecipe({
        ...createDefaultBackgroundImageEditRecipe('desktop'),
        blurRadius: 200,
        focalPoint: {
          x: -1,
          y: 3,
        },
        output: {
          height: 0,
          mime: 'image/webp',
          quality: 5,
          width: 0,
        },
        zoom: 100,
      }),
    ).toMatchObject({
      blurRadius: 24,
      focalPoint: {
        x: 0,
        y: 1,
      },
      output: {
        height: 1,
        quality: 1,
        width: 1,
      },
      zoom: 4,
    })
  })

  it('plans a cover crop around the focal point', () => {
    const plan = createBackgroundImageDrawPlan({
      image: {
        width: 1200,
        height: 1200,
      },
      recipe: {
        ...createDefaultBackgroundImageEditRecipe('desktop'),
        focalPoint: {
          x: 0.25,
          y: 0.5,
        },
      },
    })

    expect(plan).toMatchObject({
      drawHeight: 1920,
      drawWidth: 1920,
      offsetX: 0,
      offsetY: -420,
      scale: 1.6,
      targetHeight: 1080,
      targetWidth: 1920,
    })
  })

  it('moves the focal point opposite to preview drag direction', () => {
    const recipe = createDefaultBackgroundImageEditRecipe('desktop')
    const moved = moveBackgroundImageFocalPoint({
      deltaX: 100,
      deltaY: -50,
      image: {
        width: 1200,
        height: 1200,
      },
      previewHeight: 270,
      previewWidth: 480,
      recipe,
    })

    expect(moved.focalPoint.x).toBeLessThan(recipe.focalPoint.x)
    expect(moved.focalPoint.y).toBeGreaterThan(recipe.focalPoint.y)
  })
})
