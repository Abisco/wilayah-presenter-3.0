import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'

import type {
  CloudFollowRoomAudienceSnapshotReadResult,
} from '@wilayah/data/browser'
import {
  createFollowRoomAudienceViewState,
  createFollowRoomSnapshot,
  normalizeFollowRoomJoinCode,
  validateFollowRoomJoinCode,
} from '@wilayah/domain'
import type {
  FollowRoomAudienceNavigationMode,
  FollowRoomSnapshot,
  FollowRoomSnapshotItem,
  FollowRoomSnapshotSegment,
  FollowRoomSnapshotStripItem,
} from '@wilayah/domain'
import { Badge, Button, Panel, TextField } from '@wilayah/ui/components'
import {
  CheckCircle2,
  Home,
  Radio,
  RefreshCw,
  Search,
  Wifi,
  WifiOff,
} from 'lucide-react'

import { createBrowserFollowRoomServices } from './services'

type FollowRoomReadStatus = Exclude<
  CloudFollowRoomAudienceSnapshotReadResult['status'],
  'found'
>

export type FollowRoomAudiencePageState =
  | {
      status: 'entry'
      message?: string
    }
  | {
      status: 'loading'
      code: string
    }
  | {
      status: 'ready'
      code: string
      detachedContentId?: string
      message?: string
      roomId: string
      snapshot: FollowRoomSnapshot
      syncStatus: 'live' | 'recovering'
    }
  | {
      status: 'denied'
      code: string
      readStatus: FollowRoomReadStatus
      message: string
    }
  | {
      status: 'unconfigured'
      errors: readonly string[]
    }

const followRoomRecoveryRefreshMs = 45_000

export function FollowRoomPage() {
  const services = useMemo(() => createBrowserFollowRoomServices(import.meta.env), [])
  const initialCode = useMemo(() => readFollowRoomCodeFromLocation(), [])
  const [codeInput, setCodeInput] = useState(initialCode)
  const [state, setState] = useState<FollowRoomAudiencePageState>(
    initialCode ? { status: 'loading', code: initialCode } : { status: 'entry' },
  )
  const activeRoomId = state.status === 'ready' ? state.roomId : null

  const joinRoom = useCallback(
    async (rawCode: string): Promise<void> => {
      const code = normalizeFollowRoomJoinCode(rawCode)
      setCodeInput(code)

      if (!services.ok) {
        setState({
          status: 'unconfigured',
          errors: services.errors,
        })
        return
      }

      const validationErrors = validateFollowRoomJoinCode(code)

      if (validationErrors.length > 0) {
        setState({
          status: 'denied',
          code,
          readStatus: 'invalid_code',
          message: getFollowRoomReadStatusMessage('invalid_code'),
        })
        return
      }

      setState({ status: 'loading', code })

      const result = await services.repository.readAudienceSnapshot({
        joinCode: code,
        nowIso: new Date().toISOString(),
      })

      setState(readResultToPageState(code, result))
      updateFollowRoomUrl(code)
    },
    [services],
  )

  const refreshRoom = useCallback(async (): Promise<void> => {
    if (!services.ok || state.status !== 'ready') {
      return
    }

    const code = state.code

    setState((current) =>
      current.status === 'ready' && current.code === code
        ? { ...current, syncStatus: 'recovering' }
        : current,
    )

    const result = await services.repository.readAudienceSnapshot({
      joinCode: code,
      nowIso: new Date().toISOString(),
    })

    setState((current) => {
      if (current.status !== 'ready' || current.code !== code) {
        return current
      }

      if (result.status !== 'found') {
        return readResultToPageState(current.code, result)
      }

      return {
        ...current,
        message: 'Refreshed.',
        roomId: result.roomId,
        snapshot: result.snapshot,
        syncStatus: 'live',
      }
    })
  }, [services, state])

  useEffect(() => {
    if (!initialCode) {
      return
    }

    const timeoutId = window.setTimeout(() => {
      void joinRoom(initialCode)
    }, 0)

    return () => window.clearTimeout(timeoutId)
  }, [initialCode, joinRoom])

  useEffect(() => {
    if (!services.ok || !activeRoomId) {
      return
    }

    const subscription = services.realtimeRepository.subscribeToRoomSnapshots(
      activeRoomId,
      (publishedSnapshot) => {
        setState((current) => {
          if (current.status !== 'ready' || current.roomId !== publishedSnapshot.room.id) {
            return current
          }

          if (publishedSnapshot.snapshot.revision < current.snapshot.revision) {
            return current
          }

          return {
            ...current,
            message: 'Updated live.',
            snapshot: publishedSnapshot.snapshot,
            syncStatus: 'live',
          }
        })
      },
    )

    return () => subscription.unsubscribe()
  }, [activeRoomId, services])

  useEffect(() => {
    if (!services.ok || state.status !== 'ready') {
      return
    }

    const intervalId = window.setInterval(() => {
      void refreshRoom()
    }, followRoomRecoveryRefreshMs)

    return () => window.clearInterval(intervalId)
  }, [refreshRoom, services, state.status])

  function submitJoin(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    void joinRoom(codeInput)
  }

  return (
    <FollowRoomView
      codeInput={codeInput}
      onCodeInputChange={setCodeInput}
      onDetach={(contentId) =>
        setState((current) =>
          current.status === 'ready'
            ? { ...current, detachedContentId: contentId, message: '' }
            : current,
        )
      }
      onGoLive={() =>
        setState((current) => {
          if (current.status !== 'ready') {
            return current
          }

          const { detachedContentId, ...liveState } = current
          void detachedContentId

          return { ...liveState, message: 'Returned live.' }
        })
      }
      onRefresh={() => {
        void refreshRoom()
      }}
      onSubmit={submitJoin}
      state={state}
    />
  )
}

export function FollowRoomSmokePage() {
  const mode = readSmokeMode()
  const snapshot = createSmokeSnapshot(mode)
  const [detachedContentId, setDetachedContentId] = useState<string | undefined>()
  const state: FollowRoomAudiencePageState = {
    status: 'ready',
    code: 'AB7KM9',
    roomId: 'smoke_room',
    snapshot,
    syncStatus: 'live',
    message: mode === 'live_only' ? 'Live-only room.' : 'Updated live.',
    ...(detachedContentId ? { detachedContentId } : {}),
  }

  return (
    <FollowRoomView
      codeInput="AB7KM9"
      onCodeInputChange={() => undefined}
      onDetach={setDetachedContentId}
      onGoLive={() => setDetachedContentId(undefined)}
      onRefresh={() => undefined}
      onSubmit={(event) => event.preventDefault()}
      state={state}
    />
  )
}

export function FollowRoomView({
  codeInput,
  onCodeInputChange,
  onDetach,
  onGoLive,
  onRefresh,
  onSubmit,
  state,
}: {
  codeInput: string
  onCodeInputChange: (code: string) => void
  onDetach: (contentId: string) => void
  onGoLive: () => void
  onRefresh: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  state: FollowRoomAudiencePageState
}) {
  return (
    <main className="min-h-svh bg-paper text-ink">
      <div className="mx-auto flex min-h-svh w-full max-w-4xl flex-col gap-4 px-4 py-4 sm:px-5 md:py-6">
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted">
              Wilayah Presenter
            </p>
            <h1 className="text-xl font-bold leading-tight sm:text-2xl">Follow room</h1>
          </div>
          <div className="flex items-center gap-2">
            {state.status === 'ready' ? <FollowRoomStatusBadge state={state} /> : null}
            <Button
              onClick={() => window.location.assign('/')}
              size="sm"
              title="Open presenter"
            >
              <Home aria-hidden="true" size={15} />
              Presenter
            </Button>
          </div>
        </header>

        {state.status === 'ready' ? (
          <FollowRoomReader
            onDetach={onDetach}
            onGoLive={onGoLive}
            onRefresh={onRefresh}
            state={state}
          />
        ) : (
          <FollowRoomJoinPanel
            codeInput={codeInput}
            onCodeInputChange={onCodeInputChange}
            onSubmit={onSubmit}
            state={state}
          />
        )}
      </div>
    </main>
  )
}

function FollowRoomJoinPanel({
  codeInput,
  onCodeInputChange,
  onSubmit,
  state,
}: {
  codeInput: string
  onCodeInputChange: (code: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  state: FollowRoomAudiencePageState
}) {
  const busy = state.status === 'loading'

  return (
    <Panel className="mx-auto mt-8 w-full max-w-lg p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-compact bg-green/10 text-green">
          <Radio aria-hidden="true" size={22} />
        </span>
        <div className="min-w-0">
          <h2 className="text-lg font-bold">Join a room</h2>
          <p className="mt-1 text-sm text-muted">
            Enter the code from the presenter screen.
          </p>
        </div>
      </div>

      <form className="mt-5 grid gap-3" onSubmit={onSubmit}>
        <TextField
          autoComplete="off"
          autoCapitalize="characters"
          className="font-mono text-lg font-bold tracking-[0.16em]"
          label="Room code"
          leading={<Search aria-hidden="true" size={18} />}
          onChange={(event) =>
            onCodeInputChange(normalizeFollowRoomJoinCode(event.target.value))
          }
          placeholder="AB7KM9"
          value={codeInput}
        />
        <Button disabled={busy} intent="primary" size="lg" type="submit">
          <Radio aria-hidden="true" size={16} />
          {busy ? 'Joining' : 'Join room'}
        </Button>
      </form>

      <FollowRoomJoinStateMessage state={state} />
    </Panel>
  )
}

function FollowRoomReader({
  onDetach,
  onGoLive,
  onRefresh,
  state,
}: {
  onDetach: (contentId: string) => void
  onGoLive: () => void
  onRefresh: () => void
  state: Extract<FollowRoomAudiencePageState, { status: 'ready' }>
}) {
  const viewState = createFollowRoomAudienceViewState({
    snapshot: state.snapshot,
    ...(state.detachedContentId ? { detachedContentId: state.detachedContentId } : {}),
  })

  return (
    <div className="grid min-w-0 flex-1 gap-4">
      <Panel className="flex min-h-[56svh] min-w-0 flex-col p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge tone={viewState.state === 'live' ? 'success' : 'warning'}>
                {viewState.state === 'live' ? 'Live' : 'Browsing'}
              </Badge>
              <span className="text-xs font-semibold text-muted">
                Code {state.code}
              </span>
            </div>
            <h2 className="text-xl font-bold leading-tight sm:text-2xl">
              {viewState.item.title}
            </h2>
            <p className="mt-1 text-sm font-semibold text-muted">
              {viewState.item.sourceLabel}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {viewState.canGoLive ? (
              <Button intent="primary" onClick={onGoLive} size="sm">
                <Wifi aria-hidden="true" size={15} />
                Go live
              </Button>
            ) : null}
            <Button onClick={onRefresh} size="sm" title="Refresh room">
              <RefreshCw aria-hidden="true" size={15} />
              Refresh
            </Button>
          </div>
        </div>

        <div className="mt-5 grid flex-1 content-start gap-4">
          {viewState.item.segments.map((segment) => (
            <FollowRoomSegment key={segment.id} segment={segment} />
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-3 text-xs font-semibold text-muted">
          {state.syncStatus === 'live' ? (
            <Wifi aria-hidden="true" size={14} />
          ) : (
            <WifiOff aria-hidden="true" size={14} />
          )}
          <span>
            Revision {state.snapshot.revision} at{' '}
            {formatFollowRoomTimestamp(state.snapshot.generatedAt)}
          </span>
          {state.message ? <span>{state.message}</span> : null}
        </div>
      </Panel>

      {viewState.visibleStripItems.length > 0 ? (
        <FollowRoomStrip
          currentContentId={viewState.contentId}
          items={viewState.visibleStripItems}
          onDetach={onDetach}
        />
      ) : (
        <Panel className="flex min-w-0 items-center gap-3 p-3" tone="soft">
          <CheckCircle2 aria-hidden="true" className="text-green" size={18} />
          <p className="text-sm font-semibold text-muted">Live-only room</p>
        </Panel>
      )}
    </div>
  )
}

function FollowRoomStrip({
  currentContentId,
  items,
  onDetach,
}: {
  currentContentId: string
  items: readonly FollowRoomSnapshotStripItem[]
  onDetach: (contentId: string) => void
}) {
  return (
    <Panel className="min-w-0 overflow-hidden p-3" tone="soft">
      <div
        aria-label="Visible room items"
        className="flex min-w-0 snap-x gap-2 overflow-x-auto pb-1"
      >
        {items.map((item) => {
          const selected = item.contentId === currentContentId
          const readable = Boolean(item.item)
          const label =
            selected && !item.current
              ? 'Reading'
              : item.current
                ? 'Live item'
                : item.sourceLabel

          return (
            <button
              aria-current={selected ? 'true' : undefined}
              className={[
                'min-h-20 w-52 shrink-0 snap-start rounded-compact border p-3 text-left transition-colors',
                selected && !item.current
                  ? 'border-saffron/70 bg-saffron/10 text-ink'
                  : item.current
                    ? 'border-green/60 bg-green/10 text-ink'
                    : 'border-line bg-surface hover:border-saffron hover:bg-soft',
                readable ? 'cursor-pointer' : 'cursor-not-allowed opacity-60',
              ].join(' ')}
              disabled={!readable}
              key={item.id}
              onClick={() => onDetach(item.contentId)}
              title={item.title}
              type="button"
            >
              <span className="block text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                {label}
              </span>
              <span className="mt-1 line-clamp-2 block text-sm font-bold leading-tight">
                {item.title}
              </span>
              <span className="mt-1 line-clamp-2 block text-xs font-semibold text-muted">
                {item.summary}
              </span>
            </button>
          )
        })}
      </div>
    </Panel>
  )
}

function FollowRoomSegment({ segment }: { segment: FollowRoomSnapshotSegment }) {
  const primary = segment.role === 'primary'
  const rtl = segment.direction === 'rtl'

  return (
    <p
      className={[
        primary
          ? 'text-2xl font-bold leading-loose sm:text-4xl'
          : 'text-base font-semibold leading-relaxed text-muted sm:text-lg',
        rtl ? 'text-right font-arabic' : 'text-left',
      ].join(' ')}
      dir={segment.direction}
      lang={segment.language}
    >
      {segment.text}
    </p>
  )
}

function FollowRoomStatusBadge({
  state,
}: {
  state: Extract<FollowRoomAudiencePageState, { status: 'ready' }>
}) {
  const viewState = createFollowRoomAudienceViewState({
    snapshot: state.snapshot,
    ...(state.detachedContentId ? { detachedContentId: state.detachedContentId } : {}),
  })

  return (
    <Badge tone={viewState.state === 'live' ? 'success' : 'warning'}>
      {viewState.state === 'live' ? 'Live' : 'Browsing'}
    </Badge>
  )
}

function FollowRoomJoinStateMessage({ state }: { state: FollowRoomAudiencePageState }) {
  if (state.status === 'entry') {
    return state.message ? (
      <p className="mt-4 rounded-compact border border-line bg-soft p-3 text-sm font-semibold text-muted">
        {state.message}
      </p>
    ) : null
  }

  if (state.status === 'loading') {
    return (
      <p className="mt-4 rounded-compact border border-line bg-soft p-3 text-sm font-semibold text-muted">
        Looking for room {state.code}.
      </p>
    )
  }

  if (state.status === 'denied') {
    return (
      <p className="mt-4 rounded-compact border border-red/30 bg-red/10 p-3 text-sm font-semibold text-red">
        {state.message}
      </p>
    )
  }

  if (state.status === 'unconfigured') {
    return (
      <p className="mt-4 rounded-compact border border-red/30 bg-red/10 p-3 text-sm font-semibold text-red">
        {state.errors.join(' ')}
      </p>
    )
  }

  return null
}

function readResultToPageState(
  code: string,
  result: CloudFollowRoomAudienceSnapshotReadResult,
): FollowRoomAudiencePageState {
  if (result.status === 'found') {
    return {
      status: 'ready',
      code,
      roomId: result.roomId,
      snapshot: result.snapshot,
      syncStatus: 'live',
    }
  }

  return {
    status: 'denied',
    code,
    readStatus: result.status,
    message: getFollowRoomReadStatusMessage(result.status),
  }
}

function getFollowRoomReadStatusMessage(status: FollowRoomReadStatus): string {
  switch (status) {
    case 'ended':
      return 'This follow room has ended.'
    case 'expired':
      return 'This follow room has expired.'
    case 'invalid_code':
      return 'Check the room code and try again.'
    case 'no_snapshot':
      return 'The room is starting. Try again in a moment.'
    case 'not_found':
      return 'No active follow room was found for that code.'
  }
}

function readFollowRoomCodeFromLocation(): string {
  if (typeof window === 'undefined') {
    return ''
  }

  return normalizeFollowRoomJoinCode(
    new URLSearchParams(window.location.search).get('code') ?? '',
  )
}

function updateFollowRoomUrl(code: string): void {
  if (typeof window === 'undefined') {
    return
  }

  const url = new URL('/follow', window.location.origin)
  url.searchParams.set('code', code)
  window.history.replaceState(null, '', url.toString())
}

function formatFollowRoomTimestamp(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(value))
}

function readSmokeMode(): FollowRoomAudienceNavigationMode {
  if (typeof window === 'undefined') {
    return 'browse_allowed'
  }

  return new URLSearchParams(window.location.search).get('mode') === 'live-only'
    ? 'live_only'
    : 'browse_allowed'
}

function createSmokeSnapshot(
  audienceNavigationMode: FollowRoomAudienceNavigationMode,
): FollowRoomSnapshot {
  return createFollowRoomSnapshot({
    audienceNavigationMode,
    currentItem: createSmokeItem({
      contentId: 'quran:1:1',
      sourceLabel: 'Quran 1:1',
      title: 'Al-Fatihah 1:1',
    }),
    generatedAt: '2026-06-27T16:30:00.000Z',
    revision: 7,
    roomId: 'smoke_room',
    stripItems:
      audienceNavigationMode === 'browse_allowed'
        ? [
            createSmokeStripItem({
              contentId: 'quran:1:1',
              current: true,
              item: createSmokeItem({
                contentId: 'quran:1:1',
                sourceLabel: 'Quran 1:1',
                title: 'Al-Fatihah 1:1',
              }),
            }),
            createSmokeStripItem({
              contentId: 'quran:1:2',
              item: createSmokeItem({
                contentId: 'quran:1:2',
                sourceLabel: 'Quran 1:2',
                title: 'Al-Fatihah 1:2',
              }),
              sourceLabel: 'Quran 1:2',
              summary: 'All praise belongs to Allah, Lord of all the worlds.',
              title: 'Al-Fatihah 1:2',
            }),
            createSmokeStripItem({
              contentId: 'quran:1:3',
              item: createSmokeItem({
                contentId: 'quran:1:3',
                sourceLabel: 'Quran 1:3',
                title: 'Al-Fatihah 1:3',
              }),
              sourceLabel: 'Quran 1:3',
              summary: 'The All-beneficent, the All-merciful.',
              title: 'Al-Fatihah 1:3',
            }),
          ]
        : [],
  })
}

function createSmokeItem(
  overrides: Partial<FollowRoomSnapshotItem> = {},
): FollowRoomSnapshotItem {
  return {
    contentId: 'quran:1:1',
    kind: 'quran_verse',
    sourceLabel: 'Quran 1:1',
    title: 'Al-Fatihah 1:1',
    segments: [
      {
        id: `${overrides.contentId ?? 'quran:1:1'}:arabic`,
        role: 'primary',
        text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
        language: 'ar',
        direction: 'rtl',
      },
      {
        id: `${overrides.contentId ?? 'quran:1:1'}:translation`,
        role: 'translation',
        text: 'In the Name of Allah, the All-beneficent, the All-merciful.',
        language: 'en',
        direction: 'ltr',
      },
    ],
    ...overrides,
  }
}

function createSmokeStripItem(
  overrides: Partial<FollowRoomSnapshotStripItem> = {},
): FollowRoomSnapshotStripItem {
  const contentId = overrides.contentId ?? 'quran:1:1'

  return {
    id: `strip:${contentId}`,
    contentId,
    current: contentId === 'quran:1:1',
    sourceLabel: 'Quran 1:1',
    summary: 'In the Name of Allah, the All-beneficent, the All-merciful.',
    title: 'Al-Fatihah 1:1',
    ...overrides,
  }
}
