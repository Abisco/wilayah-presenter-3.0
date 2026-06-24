import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'

import type { CloudAuthRepository, CloudAuthSession } from '@wilayah/data/browser'

import { createBrowserCloudAuthRepository, getCloudAuthRedirectUrl } from '../services'

export type CloudAuthState =
  | { status: 'unconfigured'; errors: readonly string[] }
  | { status: 'loading'; repository: CloudAuthRepository }
  | {
      status: 'signed-out'
      repository: CloudAuthRepository
      message: string
    }
  | {
      status: 'signed-in'
      repository: CloudAuthRepository
      session: CloudAuthSession
      message: string
    }
  | {
      status: 'error'
      repository: CloudAuthRepository
      message: string
    }

export interface UseCloudAuthResult {
  email: string
  sendMagicLink: (event: FormEvent<HTMLFormElement>) => void
  setEmail: (email: string) => void
  signOut: () => void
  state: CloudAuthState
}

export function useCloudAuth(): UseCloudAuthResult {
  const setup = useMemo(() => createBrowserCloudAuthRepository(import.meta.env), [])
  const [email, setEmail] = useState('')
  const [state, setState] = useState<CloudAuthState>(() =>
    setup.ok
      ? { status: 'loading', repository: setup.repository }
      : { status: 'unconfigured', errors: setup.errors },
  )

  useEffect(() => {
    if (!setup.ok) {
      return
    }

    let active = true

    setup.repository.getSession().then(
      (session) => {
        if (!active) {
          return
        }

        setState(
          session
            ? {
                status: 'signed-in',
                repository: setup.repository,
                session,
                message: '',
              }
            : {
                status: 'signed-out',
                repository: setup.repository,
                message: '',
              },
        )
      },
      (error) => {
        if (!active) {
          return
        }

        setState({
          status: 'error',
          repository: setup.repository,
          message: getErrorMessage(error),
        })
      },
    )

    const subscription = setup.repository.onSessionChange((session) => {
      setState(
        session
          ? {
              status: 'signed-in',
              repository: setup.repository,
              session,
              message: '',
            }
          : {
              status: 'signed-out',
              repository: setup.repository,
              message: '',
            },
      )
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [setup])

  function sendMagicLink(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()

    if (state.status === 'unconfigured' || !email.trim()) {
      return
    }

    const repository = state.repository
    const redirectTo = getCloudAuthRedirectUrl()
    setState({ status: 'loading', repository })

    repository
      .sendMagicLink({
        email: email.trim(),
        ...(redirectTo ? { redirectTo } : {}),
      })
      .then(
        () => {
          setState({
            status: 'signed-out',
            repository,
            message: 'Check your email for a sign-in link.',
          })
        },
        (error) => {
          setState({
            status: 'error',
            repository,
            message: getErrorMessage(error),
          })
        },
      )
  }

  function signOut(): void {
    if (state.status === 'unconfigured') {
      return
    }

    const repository = state.repository
    setState({ status: 'loading', repository })

    repository.signOut().catch((error) => {
      setState({
        status: 'error',
        repository,
        message: getErrorMessage(error),
      })
    })
  }

  return {
    email,
    sendMagicLink,
    setEmail,
    signOut,
    state,
  }
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Cloud account is unavailable. Presenting still works.'
}
