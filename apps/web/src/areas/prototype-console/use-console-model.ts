// PROTOTYPE (#200): throwaway. Never merges.
// One in-memory model shared by every layout variant so they differ in structure only.
import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  getSequence,
  getSlide,
  sequencesOf,
  type ContentType,
  type Cursor,
  sameCursor,
  type Slide,
} from './content'

export type OutputLayout = 'third' | 'full'
export type MonitorMode = 'single' | 'dual'

export interface OutputResolution {
  width: number
  height: number
}

export interface FitResult {
  arabicPx: number
  englishPx: number
  belowFloor: boolean
}

export interface PlaylistEntry {
  id: number
  cursor: Cursor
}

export const sizeSteps = Array.from({ length: 39 }, (_, index) => 20 + index * 2)
export const backgroundSwatches = [
  { label: 'Black', value: '#000000' },
  { label: 'Chroma green', value: '#00b140' },
  { label: 'Navy', value: '#0f2a43' },
  { label: 'White', value: '#ffffff' },
]

// `?at=quran:2.281` starts on a given slide (sequence id, dot, zero-based index) for screenshots.
function readStartCursor(): Cursor {
  const raw = new URLSearchParams(window.location.search).get('at') ?? ''
  const [sequenceId, index] = raw.split('.')
  const sequence = sequenceId ? getSequence(sequenceId) : null

  if (sequence && sequence.id === sequenceId) {
    return { sequenceId, index: Math.min(Number(index) || 0, sequence.slides.length - 1) }
  }

  return { sequenceId: 'quran:1', index: 0 }
}

export function useConsoleModel(monitors: MonitorMode, keys = true) {
  const [startCursor] = useState(readStartCursor)
  const [cursor, setCursor] = useState<Cursor>(startCursor)
  const [live, setLive] = useState<Cursor | null>(startCursor)
  const [blank, setBlank] = useState(false)
  const [layout, setLayout] = useState<OutputLayout>('third')
  const [background, setBackground] = useState('#000000')
  const [arabicPx, setArabicPx] = useState(46)
  const [englishPx, setEnglishPx] = useState(30)
  const [lineSpacing, setLineSpacing] = useState(1.4)
  const [showArabic, setShowArabic] = useState(true)
  const [showEnglish, setShowEnglish] = useState(true)
  const [fit, setFit] = useState<FitResult | null>(null)
  const [playlist, setPlaylist] = useState<PlaylistEntry[]>([
    { id: 1, cursor: { sequenceId: 'quran:1', index: 0 } },
    { id: 2, cursor: { sequenceId: 'dua:kumayl', index: 0 } },
    { id: 3, cursor: { sequenceId: 'announcement:tonight', index: 0 } },
  ])
  const [typeMemory, setTypeMemory] = useState<Partial<Record<ContentType, Cursor>>>({})

  const sequence = getSequence(cursor.sequenceId)
  const slide = getSlide(cursor)
  const previous = sequence.slides[cursor.index - 1] ?? null
  const next = sequence.slides[cursor.index + 1] ?? null

  // Both modes: the output (monitor 2, or the on-page region) shows `live`, never the selection.
  // Selecting only moves `cursor`. Present and Next/Previous are what change what is on air.
  const outputSlide: Slide | null = blank || !live ? null : getSlide(live)
  const pending = !live || !sameCursor(cursor, live)

  // Selecting (list click, dropdown, search, type tab) is preview-only.
  const go = useCallback((nextCursor: Cursor) => {
    setCursor(nextCursor)
    setTypeMemory((memory) => ({
      ...memory,
      [getSequence(nextCursor.sequenceId).type]: nextCursor,
    }))
  }, [])

  // v2 behaviour: Next/Previous present immediately once something is on air.
  const step = useCallback(
    (delta: number) => {
      const target = cursor.index + delta
      const length = getSequence(cursor.sequenceId).slides.length

      if (target >= 0 && target < length) {
        const nextCursor = { sequenceId: cursor.sequenceId, index: target }
        go(nextCursor)
        setLive((current) => (current ? nextCursor : current))
        setBlank(false)
      }
    },
    [cursor, go],
  )

  const present = useCallback(() => {
    setLive(cursor)
    setBlank(false)
  }, [cursor])

  const toggleBlank = useCallback(() => setBlank((value) => !value), [])

  const bumpSize = useCallback((language: 'arabic' | 'english', delta: number) => {
    const set = language === 'arabic' ? setArabicPx : setEnglishPx
    set((value) => Math.min(120, Math.max(20, value + delta)))
  }, [])

  const selectType = useCallback(
    (type: ContentType) => {
      const remembered = typeMemory[type]
      go(remembered ?? { sequenceId: sequencesOf(type)[0]!.id, index: 0 })
    },
    [go, typeMemory],
  )

  const addToPlaylist = useCallback(() => {
    setPlaylist((entries) => [...entries, { id: Date.now(), cursor }])
  }, [cursor])

  const removeFromPlaylist = useCallback((id: number) => {
    setPlaylist((entries) => entries.filter((entry) => entry.id !== id))
  }, [])

  useEffect(() => {
    if (!keys) {
      return
    }

    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null

      if (target && target.closest('input, textarea, select, [contenteditable]')) {
        return
      }

      if (event.altKey) {
        const bumps: Record<string, ['arabic' | 'english', number]> = {
          KeyQ: ['arabic', 2],
          KeyW: ['arabic', -2],
          KeyE: ['english', 2],
          KeyR: ['english', -2],
        }
        const bump = bumps[event.code]

        if (bump) {
          event.preventDefault()
          bumpSize(bump[0], bump[1])
        }

        return
      }

      if (event.metaKey || event.ctrlKey) {
        return
      }

      if (event.key === 'ArrowRight' || event.key === ' ') {
        event.preventDefault()
        step(1)
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        step(-1)
      } else if (event.key === 'Enter') {
        present()
      } else if (event.key.toLowerCase() === 'b') {
        toggleBlank()
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [bumpSize, keys, present, step, toggleBlank])

  return useMemo(
    () => ({
      monitors,
      cursor,
      live,
      blank,
      sequence,
      slide,
      previous,
      next,
      outputSlide,
      pending,
      layout,
      background,
      arabicPx,
      englishPx,
      lineSpacing,
      showArabic,
      showEnglish,
      fit,
      playlist,
      go,
      step,
      present,
      toggleBlank,
      bumpSize,
      selectType,
      addToPlaylist,
      removeFromPlaylist,
      setLayout,
      setBackground,
      setArabicPx,
      setEnglishPx,
      setLineSpacing,
      setShowArabic,
      setShowEnglish,
      setFit,
    }),
    [
      monitors,
      cursor,
      live,
      blank,
      sequence,
      slide,
      previous,
      next,
      outputSlide,
      pending,
      layout,
      background,
      arabicPx,
      englishPx,
      lineSpacing,
      showArabic,
      showEnglish,
      fit,
      playlist,
      go,
      step,
      present,
      toggleBlank,
      bumpSize,
      selectType,
      addToPlaylist,
      removeFromPlaylist,
    ],
  )
}

export type ConsoleModel = ReturnType<typeof useConsoleModel>
