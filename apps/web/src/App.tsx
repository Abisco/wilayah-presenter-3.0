import { useEffect, useMemo } from 'react'

import {
  createBrowserAnalytics,
  trackAppLoaded,
  trackOutputOpened,
  type AnalyticsSurface,
} from './areas/analytics'
import { AuthCallbackPage, hasCloudAuthCallbackDetails } from './areas/auth'
import { MaintainerConsolePage } from './areas/maintainer'
import { BackgroundImageEditorSmokePage } from './areas/maintainer/components/background-image-editor-smoke-page'
import {
  FollowRoomPage,
  FollowRoomSmokePage,
  PresenterApp,
  PresenterOutput,
} from './areas/presenter'
import type { BackgroundAssetCatalogState } from './areas/presenter/hooks'
import {
  ProgramPrepPage,
  WorkspaceInvitationAcceptPage,
  WorkspaceShellPage,
} from './areas/workspaces'
import { getAppRoute } from './lib/route'
import type { AppRoute } from './lib/route'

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
    return <BackgroundImageEditorSmokePage />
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
    return <FollowRoomSmokePage />
  }

  if (route === 'output') {
    return <PresenterOutput />
  }

  if (route === 'follow') {
    return <FollowRoomPage />
  }

  if (route === 'auth-callback' || hasCloudAuthCallbackDetails(window.location.href)) {
    return <AuthCallbackPage />
  }

  if (route === 'maintainer') {
    return <MaintainerConsolePage />
  }

  if (route === 'workspaces') {
    return <WorkspaceShellPage />
  }

  if (route === 'workspace-invite') {
    return <WorkspaceInvitationAcceptPage />
  }

  if (route === 'programs') {
    return <ProgramPrepPage />
  }

  return <PresenterApp />
}

export default App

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
