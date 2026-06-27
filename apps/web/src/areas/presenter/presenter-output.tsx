import { useMemo } from 'react'

import { buildPresentationFrame, defaultOutputLooks } from '@wilayah/presenter'

import { useLocalCustomContentLibrary } from '../custom-content'
import { useLocalDeckLibrary } from '../deck-builder'
import { OutputFrame } from './components'
import {
  useBackgroundAssetCatalog,
  usePhaseOneContentLibrary,
  usePresenterHotkeys,
  usePresenterSession,
} from './hooks'
import {
  getSelectedPresenterBackgroundAsset,
  resolvePresenterDisplayTemplate,
} from './services'

export function PresenterOutput() {
  const phaseOneContentLibrary = usePhaseOneContentLibrary()
  const customContentLibrary = useLocalCustomContentLibrary()
  const deckLibrary = useLocalDeckLibrary()
  const contentLibrary = useMemo(
    () => ({
      ...phaseOneContentLibrary,
      items: [
        ...phaseOneContentLibrary.items,
        ...customContentLibrary.items,
        ...deckLibrary.items,
      ],
    }),
    [customContentLibrary.items, deckLibrary.items, phaseOneContentLibrary],
  )
  const presenter = usePresenterSession(contentLibrary)
  const backgroundAssetCatalog = useBackgroundAssetCatalog()
  usePresenterHotkeys(presenter)
  const activeContent = presenter.activeContent

  if (!activeContent) {
    return (
      <main className="grid min-h-svh place-items-center bg-transparent p-6 text-white">
        <p className="rounded-panel bg-black/80 px-5 py-3 text-xl font-bold">
          No live content selected
        </p>
      </main>
    )
  }

  const look = defaultOutputLooks[presenter.state.display.outputLook]
  const frame = buildPresentationFrame({
    content: activeContent,
    look,
  })
  const template = resolvePresenterDisplayTemplate({
    content: activeContent,
    outputLook: presenter.state.display.outputLook,
    templateFamilyId: presenter.state.display.templateFamilyId,
  })
  const selectedBackgroundAsset = getSelectedPresenterBackgroundAsset({
    assetId: presenter.state.display.backgroundAssetId,
    catalog: backgroundAssetCatalog.catalog,
    outputLook: presenter.state.display.outputLook,
  })

  return (
    <main className="min-h-svh overflow-y-auto overflow-x-hidden bg-transparent lg:h-svh lg:overflow-hidden">
      <OutputFrame
        className="min-h-svh w-screen lg:h-svh"
        frame={frame}
        display={presenter.state.display}
        busyBackground
        backgroundAsset={selectedBackgroundAsset}
        mobileOutputMode="scaled-scroll"
        template={template}
      />
    </main>
  )
}
