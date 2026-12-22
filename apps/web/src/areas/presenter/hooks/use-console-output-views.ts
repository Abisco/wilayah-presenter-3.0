import { useMemo } from 'react'

import type {
  BackgroundAsset,
  ContentItem,
  ResolvedDisplayTemplate,
} from '@wilayah/domain'
import { buildPresentationFrame, defaultOutputLooks } from '@wilayah/presenter'
import type { PresentationFrame } from '@wilayah/presenter'

import {
  getEffectivePresenterBackgroundAsset,
  getPresenterBackgroundAssetOptions,
  getSelectedPresenterBackgroundAsset,
  resolvePresenterDisplayTemplate,
} from '../services'
import type {
  PresenterBackgroundAssetOption,
  PresenterDisplaySettings,
} from '../services'
import type { BackgroundAssetCatalogState } from './use-background-asset-catalog'
import type { UsePresenterSessionResult } from './use-presenter-session'

const emptyBackgroundAssetCatalog = {
  assets: [],
  recommendationRules: [],
} as const

export interface ConsoleOnAirView {
  automaticBackgroundAsset: BackgroundAsset | null
  automaticTemplate: ResolvedDisplayTemplate | null
  backgroundAssetOptions: readonly PresenterBackgroundAssetOption[]
  frame: PresentationFrame | null
  pickedBackgroundAsset: BackgroundAsset | null
  template: ResolvedDisplayTemplate | null
}

export interface ConsoleSelectedView {
  backgroundAsset: BackgroundAsset | null
  display: PresenterDisplaySettings
  frame: PresentationFrame | null
  template: ResolvedDisplayTemplate | null
}

/**
 * Two deliberate views of the session. The stage previews the selection. The Display panel
 * describes and edits what the hall sees, so every read in it follows the live item.
 */
export function useConsoleOutputViews(
  presenter: UsePresenterSessionResult,
  catalogState: BackgroundAssetCatalogState,
): { onAir: ConsoleOnAirView; selected: ConsoleSelectedView } {
  const catalog = catalogState.catalog
  const { liveContent, selectedContent, selectedDisplay } = presenter
  const onAirDisplay = presenter.state.display

  const onAir = useMemo<ConsoleOnAirView>(() => {
    const backgroundAssetOptions = getPresenterBackgroundAssetOptions({
      catalog: catalog ?? emptyBackgroundAssetCatalog,
      content: liveContent,
      outputLook: onAirDisplay.outputLook,
    })

    return {
      automaticBackgroundAsset:
        backgroundAssetOptions.find((option) => option.recommendation)?.asset ?? null,
      automaticTemplate: resolveTemplate(liveContent, onAirDisplay, false),
      backgroundAssetOptions,
      frame: buildFrame(liveContent, onAirDisplay),
      pickedBackgroundAsset: getSelectedPresenterBackgroundAsset({
        assetId: onAirDisplay.backgroundAssetId,
        catalog,
        outputLook: onAirDisplay.outputLook,
      }),
      template: resolveTemplate(liveContent, onAirDisplay, true),
    }
  }, [catalog, liveContent, onAirDisplay])

  const selected = useMemo<ConsoleSelectedView>(
    () => ({
      backgroundAsset: getEffectivePresenterBackgroundAsset({
        catalog,
        content: selectedContent,
        display: selectedDisplay,
      }),
      display: selectedDisplay,
      frame: buildFrame(selectedContent, selectedDisplay),
      template: resolveTemplate(selectedContent, selectedDisplay, true),
    }),
    [catalog, selectedContent, selectedDisplay],
  )

  return { onAir, selected }
}

function buildFrame(
  content: ContentItem | null,
  display: PresenterDisplaySettings,
): PresentationFrame | null {
  return content
    ? buildPresentationFrame({ content, look: defaultOutputLooks[display.outputLook] })
    : null
}

function resolveTemplate(
  content: ContentItem | null,
  display: PresenterDisplaySettings,
  useChosenFamily: boolean,
): ResolvedDisplayTemplate | null {
  return content
    ? resolvePresenterDisplayTemplate({
        content,
        outputLook: display.outputLook,
        ...(useChosenFamily ? { templateFamilyId: display.templateFamilyId } : {}),
      })
    : null
}
