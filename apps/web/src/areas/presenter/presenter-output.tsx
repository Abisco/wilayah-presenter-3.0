import { useEffect, useMemo } from 'react'

import { buildPresentationFrame, defaultOutputLooks } from '@wilayah/presenter'

import { useLocalCustomContentLibrary } from '../custom-content'
import { useLocalDeckLibrary } from '../deck-builder'
import { FollowRoomInviteOverlay, OutputFrame } from './components'
import {
  useBackgroundAssetCatalog,
  useOutputDocumentBackground,
  useOutputViewportReport,
  usePhaseOneContentLibrary,
  usePresenterHotkeys,
  usePresenterSession,
} from './hooks'
import {
  getEffectivePresenterBackgroundAsset,
  getOutputDocumentBackgroundColor,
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
  usePresenterHotkeys(presenter, { surface: 'output' })
  useOutputViewportReport()
  useOutputDocumentBackground(getOutputDocumentBackgroundColor(presenter.state.display))
  const liveContent = presenter.liveContent
  const followRoomInvite = presenter.state.followRoomInvite
  const setFollowRoomInvite = presenter.setFollowRoomInvite
  const followRoomInviteOverlayPlacement =
    followRoomInvite?.displayMode === 'full_slide' ? 'frame' : 'panel'

  useEffect(() => {
    if (!followRoomInvite) {
      return
    }

    const expiresAtMs = new Date(followRoomInvite.expiresAt).getTime()

    if (!Number.isFinite(expiresAtMs)) {
      return
    }

    const remainingMs = expiresAtMs - Date.now()

    if (remainingMs <= 0) {
      setFollowRoomInvite(null)
      return
    }

    const timeoutId = window.setTimeout(() => setFollowRoomInvite(null), remainingMs)

    return () => window.clearTimeout(timeoutId)
  }, [followRoomInvite, setFollowRoomInvite])

  if (presenter.state.blanked) {
    // Painted by the markup itself: the document effect runs after the first paint, so a
    // blank that relied on it would flash the operator page colour first.
    return (
      <main
        aria-label="Output blank"
        className="min-h-svh"
        data-output-state="blank"
        style={{ background: getOutputDocumentBackgroundColor(presenter.state.display) }}
      />
    )
  }

  if (!liveContent && presenter.state.live) {
    // Something is on air but its content has not been hydrated yet. Show the output
    // background only: no loading text, and never the idle message, which would say
    // that nothing was presented.
    return (
      <main
        aria-label="Output loading"
        aria-busy="true"
        className="min-h-svh"
        data-output-state="hydrating"
        style={{ background: getOutputDocumentBackgroundColor(presenter.state.display) }}
      />
    )
  }

  if (!liveContent) {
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
    content: liveContent,
    look,
  })
  const template = resolvePresenterDisplayTemplate({
    content: liveContent,
    outputLook: presenter.state.display.outputLook,
    templateFamilyId: presenter.state.display.templateFamilyId,
  })
  const effectiveBackgroundAsset = getEffectivePresenterBackgroundAsset({
    catalog: backgroundAssetCatalog.catalog,
    content: liveContent,
    display: presenter.state.display,
  })

  return (
    <main className="min-h-svh overflow-y-auto overflow-x-hidden bg-transparent lg:h-svh lg:overflow-hidden">
      <OutputFrame
        className="min-h-svh w-screen lg:h-svh"
        frame={frame}
        display={presenter.state.display}
        busyBackground
        backgroundAsset={effectiveBackgroundAsset}
        mobileOutputMode="scaled-scroll"
        overlay={
          followRoomInvite ? <FollowRoomInviteOverlay invite={followRoomInvite} /> : null
        }
        overlayPlacement={followRoomInviteOverlayPlacement}
        template={template}
      />
    </main>
  )
}
