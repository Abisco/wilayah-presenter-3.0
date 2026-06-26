export type CloudAuthCallbackDetails =
  | {
      type: 'pkce'
      code: string
    }
  | {
      type: 'implicit'
      accessToken: string
      refreshToken: string
    }
  | {
      type: 'missing'
    }

export function parseCloudAuthCallbackUrl(href: string): CloudAuthCallbackDetails {
  const url = new URL(href)
  const code = url.searchParams.get('code')

  if (code) {
    return {
      type: 'pkce',
      code,
    }
  }

  const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''))
  const accessToken = hashParams.get('access_token')
  const refreshToken = hashParams.get('refresh_token')

  if (accessToken && refreshToken) {
    return {
      type: 'implicit',
      accessToken,
      refreshToken,
    }
  }

  return {
    type: 'missing',
  }
}

export function hasCloudAuthCallbackDetails(href: string): boolean {
  return parseCloudAuthCallbackUrl(href).type !== 'missing'
}
