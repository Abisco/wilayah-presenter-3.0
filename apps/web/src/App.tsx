import { AuthCallbackPage, hasCloudAuthCallbackDetails } from './areas/auth'
import { MaintainerConsolePage } from './areas/maintainer'
import { BackgroundImageEditorSmokePage } from './areas/maintainer/components/background-image-editor-smoke-page'
import { PresenterApp, PresenterOutput } from './areas/presenter'
import { ProgramPrepPage, WorkspaceShellPage } from './areas/workspaces'
import { getAppRoute } from './lib/route'

function App() {
  if (
    (import.meta.env.DEV || import.meta.env.VITE_ENABLE_SMOKE_ROUTES === '1') &&
    window.location.pathname.replace(/\/+$/, '') === '/__smoke/background-image-editor'
  ) {
    return <BackgroundImageEditorSmokePage />
  }

  const route = getAppRoute(window.location.pathname)

  if (route === 'output') {
    return <PresenterOutput />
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

  if (route === 'programs') {
    return <ProgramPrepPage />
  }

  return <PresenterApp />
}

export default App
