import type { KeyValueStorage } from '../../../lib/browser-storage'

export interface OutputViewport {
  width: number
  height: number
}

export const outputViewportStorageKey = 'wilayah-presenter:v3:output-viewport'

export const defaultOutputViewport: OutputViewport = { width: 1920, height: 1080 }

export function saveOutputViewport(
  storage: KeyValueStorage,
  viewport: OutputViewport,
): void {
  const value = JSON.stringify({
    width: Math.round(viewport.width),
    height: Math.round(viewport.height),
  })

  if (storage.getItem(outputViewportStorageKey) !== value) {
    storage.setItem(outputViewportStorageKey, value)
  }
}

export function restoreOutputViewport(storage: KeyValueStorage): OutputViewport {
  try {
    const value: unknown = JSON.parse(storage.getItem(outputViewportStorageKey) ?? 'null')

    if (
      typeof value === 'object' &&
      value !== null &&
      'width' in value &&
      'height' in value &&
      isViewportSide(value.width) &&
      isViewportSide(value.height)
    ) {
      return { width: value.width, height: value.height }
    }
  } catch {
    // A corrupt value falls back to the default canvas, like a missing one.
  }

  return defaultOutputViewport
}

function isViewportSide(value: unknown): value is number {
  return (
    typeof value === 'number' && Number.isInteger(value) && value >= 320 && value <= 7680
  )
}
