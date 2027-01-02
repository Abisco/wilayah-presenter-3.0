import { Suspense, lazy, useEffect, useMemo } from 'react'
import type { ReactNode } from 'react'

import {
  createBrowserAnalytics,
  trackAppLoaded,
  trackOutputOpened,
  type AnalyticsSurface,
} from './areas/analytics'
import { hasCloudAuthCallbackDetails } from './areas/auth/services/auth-callback-url'
import { PresenterApp } from './areas/presenter/presenter-app'
import { PrototypeOutputPage } from './areas/prototype-console/output-page'
import { PresenterOutput } from './areas/presenter/presenter-output'
import type { BackgroundAssetCatalogState } from './areas/presenter/hooks'
import { getAppRoute } from './lib/route'
import type { AppRoute } from './lib/route'

const AuthCallbackPage = lazy(() =>
  import('./areas/auth/components/auth-callback-page').then((module) => ({
    default: module.AuthCallbackPage,
  })),
)
const BackgroundImageEditorSmokePage = lazy(() =>
  import('./areas/maintainer/components/background-image-editor-smoke-page').then(
    (module) => ({ default: module.BackgroundImageEditorSmokePage }),
  ),
)
const PrototypeConsolePage = lazy(() =>
  import('./areas/prototype-console/prototype-console-page').then((module) => ({
    default: module.PrototypeConsolePage,
  })),
)
const FollowRoomPage = lazy(() =>
  import('./areas/presenter/follow-room-page').then((module) => ({
    default: module.FollowRoomPage,
  })),
)
const FollowRoomSmokePage = lazy(() =>
  import('./areas/presenter/follow-room-page').then((module) => ({
    default: module.FollowRoomSmokePage,
  })),
)
const MaintainerConsolePage = lazy(() =>
  import('./areas/maintainer/components/maintainer-console-page').then((module) => ({
    default: module.MaintainerConsolePage,
  })),
)
const ProgramPrepPage = lazy(() =>
  import('./areas/workspaces/components/program-prep-page').then((module) => ({
    default: module.ProgramPrepPage,
  })),
)
const WorkspaceInvitationAcceptPage = lazy(() =>
  import('./areas/workspaces/components/workspace-invitation-accept-page').then(
    (module) => ({ default: module.WorkspaceInvitationAcceptPage }),
  ),
)
const WorkspaceShellPage = lazy(() =>
  import('./areas/workspaces/components/workspace-shell-page').then((module) => ({
    default: module.WorkspaceShellPage,
  })),
)

const smokeRoutesEnabled =
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_SMOKE_ROUTES === '1'

const smokeBackgroundAssetCatalog: BackgroundAssetCatalogState = {
  status: 'ready',
  message: 'Smoke approved backgrounds loaded.',
  catalog: {
    assets: [
      {
        id: 'background:uploaded:smoke-quran-night',
        title: 'Quran Night Smoke',
        kind: 'image',
        storage: 'admin-upload',
        src: '/background-assets/smoke-quran-night/desktop.webp',
        tags: [{ id: 'background-tag:quran', label: 'quran', category: 'topic' }],
        source: {
          label: 'Smoke fixture',
          license: 'Local test fixture',
        },
        recommendedOverlay: 'gradient',
        allowedOutputLooks: ['full', 'lower-third'],
        moderationState: 'approved_public',
        readability: {
          recommendedOverlayOpacity: 0.52,
        },
      },
      {
        id: 'background:uploaded:smoke-majlis-pattern',
        title: 'Majlis Pattern Smoke',
        kind: 'image',
        storage: 'admin-upload',
        src: '/background-assets/smoke-majlis-pattern/desktop.webp',
        tags: [{ id: 'background-tag:majlis', label: 'majlis', category: 'topic' }],
        source: {
          label: 'Smoke fixture',
          license: 'Local test fixture',
        },
        recommendedOverlay: 'dark',
        moderationState: 'approved_public',
      },
    ],
    recommendationRules: [
      {
        id: 'background-rule:smoke-quran',
        assetId: 'background:uploaded:smoke-quran-night',
        target: { type: 'source_kind', sourceKind: 'quran' },
        priority: 5,
      },
      {
        id: 'background-rule:smoke-global',
        assetId: 'background:uploaded:smoke-majlis-pattern',
        target: { type: 'global' },
        priority: 0,
      },
    ],
  },
}

const trackedAppLoads = new Set<string>()

function App() {
  const route = getAppRoute(window.location.pathname)
  const analytics = useMemo(() => createBrowserAnalytics(), [])

  useEffect(() => {
    const key = `${route}:${window.location.pathname}`

    if (trackedAppLoads.has(key)) {
      return
    }

    trackedAppLoads.add(key)
    void trackAppLoaded(analytics, {
      route: window.location.pathname,
      surface: getAnalyticsSurfaceForRoute(route),
    })

    if (route === 'output') {
      void trackOutputOpened(analytics, {
        route: window.location.pathname,
        trigger: 'route',
      })
    }
  }, [analytics, route])

  if (
    smokeRoutesEnabled &&
    window.location.pathname.replace(/\/+$/, '') === '/__smoke/background-image-editor'
  ) {
    return renderDeferredRoute(<BackgroundImageEditorSmokePage />)
  }

  if (
    smokeRoutesEnabled &&
    window.location.pathname.replace(/\/+$/, '') ===
      '/__smoke/presenter-background-picker'
  ) {
    return <PresenterApp backgroundAssetCatalogOverride={smokeBackgroundAssetCatalog} />
  }

  if (
    smokeRoutesEnabled &&
    window.location.pathname.replace(/\/+$/, '') === '/__smoke/follow-room'
  ) {
    return renderDeferredRoute(<FollowRoomSmokePage />)
  }

  // PROTOTYPE (#200): throwaway route. Ungated on this branch so the Pages preview can serve it.
  // This branch never merges to main.
  if (window.location.pathname.replace(/\/+$/, '') === '/prototype/console') {
    return renderDeferredRoute(<PrototypeConsolePage />)
  }

  // PROTOTYPE: the second monitor of the console prototype. A plain import, so there is no lazy-load gap.
  if (window.location.pathname.replace(/\/+$/, '') === '/prototype/output') {
    return <PrototypeOutputPage />
  }

  if (route === 'output') {
    return <PresenterOutput />
  }

  if (route === 'follow') {
    return renderDeferredRoute(<FollowRoomPage />)
  }

  if (route === 'auth-callback' || hasCloudAuthCallbackDetails(window.location.href)) {
    return renderDeferredRoute(<AuthCallbackPage />)
  }

  if (route === 'maintainer') {
    return renderDeferredRoute(<MaintainerConsolePage />)
  }

  if (route === 'workspaces') {
    return renderDeferredRoute(<WorkspaceShellPage />)
  }

  if (route === 'workspace-invite') {
    return renderDeferredRoute(<WorkspaceInvitationAcceptPage />)
  }

  if (route === 'programs') {
    return renderDeferredRoute(<ProgramPrepPage />)
  }

  return <PresenterApp />
}

export default App

function renderDeferredRoute(element: ReactNode): ReactNode {
  return <Suspense fallback={null}>{element}</Suspense>
}

function getAnalyticsSurfaceForRoute(route: AppRoute): AnalyticsSurface {
  switch (route) {
    case 'follow':
      return 'follow'
    case 'maintainer':
      return 'admin_page'
    case 'output':
      return 'output'
    case 'programs':
      return 'programs'
    case 'workspace-invite':
      return 'workspace_invite'
    case 'workspaces':
      return 'workspace_settings'
    case 'auth-callback':
    case 'operator':
      return 'operator'
  }
}
