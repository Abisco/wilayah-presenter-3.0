import { AuthCallbackPage, hasCloudAuthCallbackDetails } from './areas/auth'
import { MaintainerConsolePage } from './areas/maintainer'
import { PresenterApp, PresenterOutput } from './areas/presenter'
import { ProgramPrepPage, WorkspaceShellPage } from './areas/workspaces'
import { getAppRoute } from './lib/route'

function App() {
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
