import { PresenterApp, PresenterOutput, PresenterStageView } from './areas/presenter'
import { getAppRoute } from './lib/route'

function App() {
  const route = getAppRoute(window.location.pathname)

  if (route === 'output') {
    return <PresenterOutput />
  }

  if (route === 'presenter') {
    return <PresenterStageView />
  }

  return <PresenterApp />
}

export default App
