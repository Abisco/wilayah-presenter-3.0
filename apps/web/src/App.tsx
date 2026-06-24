import { AuthCallbackPage } from './areas/auth'
import { MaintainerConsolePage } from './areas/maintainer'
import { PresenterApp, PresenterOutput } from './areas/presenter'
import { WorkspaceShellPage } from './areas/workspaces'
import { getAppRoute } from './lib/route'

function App() {
  const route = getAppRoute(window.location.pathname)

  if (route === 'output') {
    return <PresenterOutput />
  }

  if (route === 'auth-callback') {
    return <AuthCallbackPage />
  }

  if (route === 'maintainer') {
    return <MaintainerConsolePage />
  }

  if (route === 'workspaces') {
    return <WorkspaceShellPage />
  }

  return <PresenterApp />
}

export default App
