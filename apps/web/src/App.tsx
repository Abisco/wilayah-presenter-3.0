import { AuthCallbackPage } from './areas/auth'
import { MaintainerConsolePage } from './areas/maintainer'
import { PresenterApp, PresenterOutput } from './areas/presenter'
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

  return <PresenterApp />
}

export default App
