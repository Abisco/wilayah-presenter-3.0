import type { CSSProperties } from 'react'

import {
  builtInBackgroundAssets,
  builtInThemePresets,
  type BackgroundAsset,
  type ResolvedDisplayTemplate,
} from '@wilayah/domain'

import type { PresenterDisplaySettings } from '../services'

export function getTemplateTheme(template: ResolvedDisplayTemplate | undefined) {
  if (!template?.family.themeId) {
    return null
  }

  return builtInThemePresets.find((theme) => theme.id === template.family.themeId) ?? null
}

export function createThemeStyles(
  theme: (typeof builtInThemePresets)[number] | null,
  display: PresenterDisplaySettings,
  selectedBackgroundAsset: BackgroundAsset | null,
): {
  background: CSSProperties
  panel: CSSProperties
} | null {
  const panelOverride = createPanelBackgroundOverride(display)

  if (
    !theme &&
    !selectedBackgroundAsset &&
    !display.outputBackgroundColor &&
    Object.keys(panelOverride).length === 0
  ) {
    return null
  }

  const asset = theme?.background.assetId
    ? builtInBackgroundAssets.find(
        (candidate) => candidate.id === theme.background.assetId,
      )
    : null
  const backgroundImage = display.outputBackgroundColor
    ? undefined
    : selectedBackgroundAsset
      ? createSelectedBackgroundImage(selectedBackgroundAsset)
      : createThemeBackgroundImage(theme, asset ?? null)

  return {
    background: {
      backgroundColor:
        display.outputBackgroundColor ?? theme?.palette.background ?? '#000000',
      ...(backgroundImage
        ? {
            backgroundImage,
            backgroundPosition: 'center',
            backgroundSize: 'cover',
          }
        : {}),
    },
    panel: {
      ...(theme?.palette.surface ? { backgroundColor: theme.palette.surface } : {}),
      ...panelOverride,
    },
  }
}

function createThemeBackgroundImage(
  theme: (typeof builtInThemePresets)[number] | null,
  asset: (typeof builtInBackgroundAssets)[number] | null,
): string | undefined {
  if (!theme) {
    return undefined
  }

  if (theme.background.style === 'image' && asset) {
    return `${theme.background.cssValue}, url("${asset.src}")`
  }

  if (theme.background.style === 'gradient') {
    return theme.background.cssValue
  }

  return undefined
}

function createSelectedBackgroundImage(asset: BackgroundAsset): string {
  return `${createBackgroundAssetOverlay(asset)}, url("${asset.src}")`
}

function createBackgroundAssetOverlay(asset: BackgroundAsset): string {
  const opacity = clampOverlayOpacity(
    asset.readability?.recommendedOverlayOpacity ?? 0.48,
  )

  switch (asset.recommendedOverlay) {
    case 'light':
      return `linear-gradient(rgba(255,255,255,${opacity}), rgba(255,255,255,${opacity}))`
    case 'gradient':
      return `linear-gradient(135deg, rgba(0,0,0,${opacity}), rgba(17,24,39,${Math.max(opacity - 0.12, 0)}))`
    case 'solid-panel':
    case 'dark':
      return `linear-gradient(rgba(0,0,0,${opacity}), rgba(0,0,0,${opacity}))`
  }
}

function clampOverlayOpacity(value: number): number {
  if (!Number.isFinite(value)) {
    return 0.48
  }

  return Math.min(Math.max(value, 0), 1)
}

function createPanelBackgroundOverride(display: PresenterDisplaySettings): CSSProperties {
  if (!display.panelBackgroundColor && display.panelBackgroundOpacity === 85) {
    return {}
  }

  return {
    backgroundColor: hexToRgba(
      display.panelBackgroundColor ?? '#000000',
      display.panelBackgroundOpacity / 100,
    ),
  }
}

function hexToRgba(hexColor: string, opacity: number): string {
  const hex = hexColor.replace('#', '')
  const red = Number.parseInt(hex.slice(0, 2), 16)
  const green = Number.parseInt(hex.slice(2, 4), 16)
  const blue = Number.parseInt(hex.slice(4, 6), 16)
  const safeOpacity = Math.min(Math.max(opacity, 0), 1)

  return `rgba(${red}, ${green}, ${blue}, ${safeOpacity})`
}
