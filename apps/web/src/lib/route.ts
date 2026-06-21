export type AppRoute = 'operator' | 'output'

export function getAppRoute(pathname: string): AppRoute {
  const normalizedPath = pathname.replace(/\/+$/, '') || '/'

  if (normalizedPath === '/output') {
    return 'output'
  }

  return 'operator'
}
