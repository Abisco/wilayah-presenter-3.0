import { useEffect, useRef } from 'react'

import type { Cursor, DSequence, DSlide } from './corpus'
import type { Look } from './look'
import type { Mark } from './marks'

const STATE_KEY = 'wp-proto-d-state'
const OUTPUT_KEY = 'wp-proto-d-output'
const CHANNEL = 'wp-proto-d-output'

interface SavedEntry {
  id: number
  cursor: Cursor
  end?: number | undefined
}

// Everything the console needs to come back after a refresh, as plain data.
export interface Saved {
  cursor: Cursor
  live: Cursor | null
  blank: boolean
  layout: 'third' | 'full' | 'keyable' | 'alert'
  background: string
  arabicPx: number
  englishPx: number
  showArabic: boolean
  showEnglish: boolean
  look: Look
  queue: SavedEntry[]
  activeEntry: number | null
  selectedEntry: number | null
  returnTo: Cursor | null
  extras: Record<string, DSequence>
  savedExtra: string[]
  marks: Record<string, Mark[]>
  history: { key: string; before: Mark[] }[]
  nextId: number
}

// What a second window needs to draw the hall. It carries the slide text itself, so the output page needs no corpus.
export interface OutputState {
  slide: DSlide | null
  marks: Mark[]
  layout: Saved['layout']
  background: string
  arabicPx: number
  englishPx: number
  showArabic: boolean
  showEnglish: boolean
  look: Look
}

function parse<T>(raw: string | null): T | null {
  try {
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

// An explicit ?at= is a fresh start (the tour and the measurements rely on it); otherwise a refresh restores.
export function readSaved(
  has: (id: string, extras: Saved['extras']) => boolean,
): Saved | null {
  if (new URLSearchParams(window.location.search).has('at')) {
    return null
  }

  const saved = parse<Saved>(window.sessionStorage.getItem(STATE_KEY))
  const cursors = saved ? [saved.cursor, saved.live, saved.returnTo] : []

  return saved && cursors.every((at) => at === null || has(at.sequenceId, saved.extras))
    ? saved
    : null
}

export function readOutput(): OutputState | null {
  return parse<OutputState>(window.localStorage.getItem(OUTPUT_KEY))
}

export function subscribeOutput(onState: (state: OutputState) => void): () => void {
  const channel = new BroadcastChannel(CHANNEL)
  const onStorage = (event: StorageEvent) => {
    const next = event.key === OUTPUT_KEY ? readOutput() : null

    if (next) onState(next)
  }

  channel.onmessage = (event: MessageEvent<OutputState>) => onState(event.data)
  window.addEventListener('storage', onStorage)

  return () => {
    channel.close()
    window.removeEventListener('storage', onStorage)
  }
}

// Writes the restore state to sessionStorage and the hall state to localStorage plus a BroadcastChannel, after any
// render in which they changed.
export function usePersist(saved: Saved, output: OutputState) {
  const last = useRef({ saved: '', output: '' })
  const channel = useRef<BroadcastChannel | null>(null)

  useEffect(() => {
    channel.current = new BroadcastChannel(CHANNEL)
    return () => channel.current?.close()
  }, [])

  useEffect(() => {
    const savedJson = JSON.stringify(saved)
    const outputJson = JSON.stringify(output)

    if (savedJson !== last.current.saved) {
      last.current.saved = savedJson
      window.sessionStorage.setItem(STATE_KEY, savedJson)
    }

    if (outputJson !== last.current.output) {
      last.current.output = outputJson
      window.localStorage.setItem(OUTPUT_KEY, outputJson)
      channel.current?.postMessage(output)
    }
  })
}
