import { useEffect, useId, useRef } from 'react'

import { Button } from '@wilayah/ui/components'
import { Building2, LogOut, Mail, UserCircle, X } from 'lucide-react'

import type { UseCloudAuthResult } from '../hooks'

export interface AccountPopoverProps {
  auth: UseCloudAuthResult
  onClose: () => void
}

export function AccountPopover({ auth, onClose }: AccountPopoverProps) {
  const titleId = useId()
  const popoverRef = useRef<HTMLElement>(null)
  const state = auth.state

  useEffect(() => {
    function handlePointerDown(event: PointerEvent): void {
      if (event.target instanceof Node && !popoverRef.current?.contains(event.target)) {
        onClose()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)

    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [onClose])

  return (
    <section
      aria-labelledby={titleId}
      className="fixed left-4 right-4 top-24 z-40 rounded-panel border border-line bg-surface p-3 text-ink shadow-2xl sm:absolute sm:left-0 sm:right-auto sm:top-[calc(100%+8px)] sm:w-[min(360px,calc(100vw-32px))]"
      ref={popoverRef}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">
            Account
          </p>
          <h2 className="text-sm font-bold" id={titleId}>
            {getAccountTitle(state)}
          </h2>
        </div>
        <Button aria-label="Close account" onClick={onClose} size="icon" title="Close">
          <X aria-hidden="true" size={16} />
        </Button>
      </div>

      <div className="mt-3 rounded-compact border border-line bg-soft p-3 text-sm text-muted">
        Guest mode can still search, browse, and present. Signing in is for cloud saves.
      </div>

      {state.status === 'unconfigured' ? (
        <div className="mt-3 rounded-compact border border-red/30 bg-red/10 p-3 text-sm font-semibold text-red">
          Supabase is not configured for this environment.
        </div>
      ) : null}

      {state.status === 'signed-in' ? (
        <div className="mt-3 grid gap-3">
          <div className="rounded-compact border border-line bg-surface p-3 text-sm">
            <p className="font-bold text-ink">
              {state.session.user.email ?? 'Signed in user'}
            </p>
            <p className="mt-1 text-xs text-muted">Personal cloud saves enabled.</p>
          </div>
          <Button onClick={() => window.location.assign('/workspaces')}>
            <Building2 aria-hidden="true" size={16} />
            Workspaces
          </Button>
          <Button onClick={auth.signOut}>
            <LogOut aria-hidden="true" size={16} />
            Sign out
          </Button>
        </div>
      ) : (
        <form className="mt-3 grid gap-3" onSubmit={auth.sendMagicLink}>
          <label className="grid gap-1.5">
            <span className="text-sm font-semibold text-ink">Email</span>
            <span className="flex h-10 items-center gap-2 rounded-compact border border-line bg-surface px-3 text-sm focus-within:border-saffron focus-within:ring-2 focus-within:ring-saffron/20">
              <Mail aria-hidden="true" className="text-muted" size={16} />
              <input
                className="min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-muted/70"
                disabled={state.status === 'unconfigured' || state.status === 'loading'}
                inputMode="email"
                onChange={(event) => auth.setEmail(event.target.value)}
                placeholder="you@example.com"
                type="email"
                value={auth.email}
              />
            </span>
          </label>
          <Button
            disabled={state.status === 'unconfigured' || state.status === 'loading'}
            intent="primary"
            type="submit"
          >
            <UserCircle aria-hidden="true" size={16} />
            {state.status === 'loading' ? 'Checking' : 'Send magic link'}
          </Button>
        </form>
      )}

      {getAccountMessage(state) ? (
        <p className="mt-3 rounded-compact border border-line bg-soft p-3 text-sm font-semibold text-muted">
          {getAccountMessage(state)}
        </p>
      ) : null}
    </section>
  )
}

function getAccountTitle(state: UseCloudAuthResult['state']): string {
  if (state.status === 'signed-in') {
    return 'Signed in'
  }

  if (state.status === 'loading') {
    return 'Checking account'
  }

  return 'Guest mode'
}

function getAccountMessage(state: UseCloudAuthResult['state']): string {
  if (state.status === 'unconfigured') {
    return state.errors.join(' ')
  }

  if (state.status === 'signed-out' || state.status === 'signed-in') {
    return state.message
  }

  if (state.status === 'error') {
    return state.message
  }

  return ''
}
