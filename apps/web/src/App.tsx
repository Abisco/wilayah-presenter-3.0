import { PresenterApp, PresenterOutput } from './areas/presenter'
import { getAppRoute } from './lib/route'

function App() {
  const route = getAppRoute(window.location.pathname)

  if (route === 'output') {
    return <PresenterOutput />
  }

  return <PresenterApp />
}

export default App
