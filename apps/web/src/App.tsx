import { AuthCallbackPage } from './areas/auth'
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

  return <PresenterApp />
}

export default App
