import { useEffect, useState } from 'react'

import { Button } from '@wilayah/ui/components'

import {
  completeBrowserCloudAuthCallback,
  getCloudAuthCallbackNextPath,
} from '../services'

type CallbackState =
  | {
      status: 'loading'
      message: string
    }
  | {
      status: 'success'
      message: string
    }
  | {
      status: 'error'
      message: string
    }

export function AuthCallbackPage() {
  const [state, setState] = useState<CallbackState>({
    status: 'loading',
    message: 'Completing sign-in...',
  })

  useEffect(() => {
    let active = true

    void completeBrowserCloudAuthCallback(import.meta.env).then(
      (result) => {
        if (!active) {
          return
        }

        if (!result.ok) {
          setState({
            status: 'error',
            message: result.message,
          })
          return
        }

        setState({
          status: 'success',
          message: result.message,
        })

        const nextPath = getCloudAuthCallbackNextPath(window.location.href) ?? '/'

        window.setTimeout(() => {
          window.location.replace(nextPath)
        }, 350)
      },
      (error: unknown) => {
        if (!active) {
          return
        }

        setState({
          status: 'error',
          message: getErrorMessage(error),
        })
      },
    )

    return () => {
      active = false
    }
  }, [])

  return (
    <main className="grid min-h-svh place-items-center bg-paper p-4 text-ink">
      <section className="w-full max-w-md rounded-panel border border-line bg-surface p-5 shadow-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">
          Account
        </p>
        <h1 className="mt-1 text-xl font-bold">{getTitle(state.status)}</h1>
        <p className="mt-3 text-sm font-semibold text-muted">{state.message}</p>

        {state.status === 'error' ? (
          <Button className="mt-4" onClick={() => window.location.replace('/')}>
            Return to presenter
          </Button>
        ) : null}
      </section>
    </main>
  )
}

function getTitle(status: CallbackState['status']): string {
  if (status === 'success') {
    return 'Signed in'
  }

  if (status === 'error') {
    return 'Sign-in failed'
  }

  return 'Signing in'
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Cloud sign-in could not be completed.'
}
