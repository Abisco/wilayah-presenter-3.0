export type AppRoute =
  | 'auth-callback'
  | 'follow'
  | 'maintainer'
  | 'operator'
  | 'output'
  | 'programs'
  | 'workspace-invite'
  | 'workspaces'

export function getAppRoute(pathname: string): AppRoute {
  const normalizedPath = pathname.replace(/\/+$/, '') || '/'

  if (normalizedPath === '/output') {
    return 'output'
  }

  if (normalizedPath === '/follow') {
    return 'follow'
  }

  if (normalizedPath === '/auth/callback') {
    return 'auth-callback'
  }

  if (normalizedPath === '/maintainer') {
    return 'maintainer'
  }

  if (normalizedPath === '/workspaces') {
    return 'workspaces'
  }

  if (normalizedPath === '/workspaces/invite') {
    return 'workspace-invite'
  }

  if (normalizedPath === '/programs') {
    return 'programs'
  }

  return 'operator'
}
