export type AppRoute = 'operator' | 'output' | 'presenter'

export function getAppRoute(pathname: string): AppRoute {
  const normalizedPath = pathname.replace(/\/+$/, '') || '/'

  if (normalizedPath === '/output') {
    return 'output'
  }

  if (normalizedPath === '/presenter') {
    return 'presenter'
  }

  return 'operator'
}
