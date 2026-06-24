export type AppRoute = 'auth-callback' | 'maintainer' | 'operator' | 'output'

export function getAppRoute(pathname: string): AppRoute {
  const normalizedPath = pathname.replace(/\/+$/, '') || '/'

  if (normalizedPath === '/output') {
    return 'output'
  }

  if (normalizedPath === '/auth/callback') {
    return 'auth-callback'
  }

  if (normalizedPath === '/maintainer') {
    return 'maintainer'
  }

  return 'operator'
}
