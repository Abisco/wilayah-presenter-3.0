import { useCallback, useEffect, useMemo, useState } from 'react'

import type { FitResult, OutputResolution } from '../use-console-model'
import {
  noticeSequence,
  parseSetText,
  sameCursor,
  setSequence,
  type Corpus,
  type Cursor,
  type DSequence,
  type DSlide,
} from './corpus'

export type { FitResult, OutputResolution }
export type Layout = 'third' | 'full' | 'keyable' | 'alert'
export type MonitorMode = 'single' | 'dual'

export interface Look {
  bgImage: string
  preset: string
  boxColor: string
  arabicColor: string
  englishColor: string
  metaColor: string
  boxOpacity: number
  spacing: number
  placement: 'auto' | 'english' | 'arabic' | 'both'
  corner: 'none' | 'left' | 'right'
  font: 'naskh' | 'kufi' | 'amiri'
}

export const defaultLook: Look = {
  bgImage: 'auto',
  preset: 'karbala-dark',
  boxColor: '#000000',
  arabicColor: '#ffffff',
  englishColor: '#f7e19a',
  metaColor: '#b8b8b8',
  boxOpacity: 86,
  spacing: 1.4,
  placement: 'auto',
  corner: 'none',
  font: 'naskh',
}

export interface QueueEntry {
  id: number
  cursor: Cursor
  whole?: boolean | undefined
}

interface TextOverride {
  arabic: string
  english: string
}

const sameFit = (a: FitResult | null, b: FitResult) =>
  a !== null &&
  a.arabicPx === b.arabicPx &&
  a.englishPx === b.englishPx &&
  a.belowFloor === b.belowFloor

const cursorKey = (cursor: Cursor) => `${cursor.sequenceId}#${cursor.index}`

function readStart(corpus: Corpus): Cursor {
  const raw = new URLSearchParams(window.location.search).get('at') ?? ''
  const [sequenceId, index] = raw.split('.')
  const sequence = sequenceId ? corpus.byId.get(sequenceId) : undefined

  if (sequence) {
    return {
      sequenceId: sequence.id,
      index: Math.min(Number(index) || 0, sequence.slides.length - 1),
    }
  }

  return { sequenceId: 'quran:1', index: 0 }
}

function stepWithin(
  at: Cursor,
  delta: number,
  lookup: (id: string) => DSequence,
): Cursor | null {
  const index = at.index + delta

  return index >= 0 && index < lookup(at.sequenceId).slides.length
    ? { sequenceId: at.sequenceId, index }
    : null
}

const swatches = [
  { label: 'Black', value: '#000000' },
  { label: 'Chroma green', value: '#00b140' },
  { label: 'Navy', value: '#0f2a43' },
  { label: 'White', value: '#ffffff' },
]

export const backgroundSwatches = swatches

export function backgroundName(value: string): string {
  return swatches.find((swatch) => swatch.value === value)?.label ?? 'Custom'
}

export const fontFamilies: Record<Look['font'], string> = {
  naskh: "'Noto Naskh Arabic','Scheherazade New','Geeza Pro',serif",
  kufi: "'Noto Kufi Arabic','Geeza Pro',sans-serif",
  amiri: "Amiri,'Geeza Pro',serif",
}

export function useConsoleModelD(corpus: Corpus, monitors: MonitorMode) {
  const [start] = useState(() => readStart(corpus))
  const [cursor, setCursor] = useState<Cursor>(start)
  const [live, setLive] = useState<Cursor | null>(start)
  const [liveText, setLiveText] = useState<TextOverride | null>(null)
  const [savedExtra, setSavedExtra] = useState<string[]>([])
  const [blank, setBlank] = useState(false)
  const [layout, setLayout] = useState<Layout>('third')
  const [background, setBackground] = useState('#000000')
  const [arabicPx, setArabicPx] = useState(46)
  const [englishPx, setEnglishPx] = useState(30)
  const [showArabic, setShowArabic] = useState(true)
  const [showEnglish, setShowEnglish] = useState(true)
  const [look, setLookState] = useState<Look>(defaultLook)
  const [selFit, setSelFitState] = useState<FitResult | null>(null)
  const [liveFit, setLiveFitState] = useState<FitResult | null>(null)
  const [queue, setQueue] = useState<QueueEntry[]>([])
  const [activeEntry, setActiveEntry] = useState<number | null>(null)
  const [extras, setExtras] = useState<Record<string, DSequence>>({})
  const [overrides, setOverrides] = useState<Record<string, TextOverride>>({})
  const [returnTo, setReturnTo] = useState<Cursor | null>(null)
  const [nextId, setNextId] = useState(1)

  const setSelFit = useCallback(
    (fit: FitResult) =>
      setSelFitState((current) => (sameFit(current, fit) ? current : fit)),
    [],
  )
  const setLiveFit = useCallback(
    (fit: FitResult) =>
      setLiveFitState((current) => (sameFit(current, fit) ? current : fit)),
    [],
  )

  const lookup = useCallback(
    (id: string): DSequence => extras[id] ?? corpus.byId.get(id) ?? corpus.surahs[0]!,
    [corpus, extras],
  )

  const slideAt = useCallback(
    (at: Cursor | null): DSlide | null => {
      const base = at ? (lookup(at.sequenceId).slides[at.index] ?? null) : null
      const edit = at ? overrides[cursorKey(at)] : undefined
      return base && edit ? { ...base, ...edit } : base
    },
    [lookup, overrides],
  )

  const liveSlide = useCallback(
    (at: Cursor): DSlide | null => {
      const base = lookup(at.sequenceId).slides[at.index] ?? null
      return base && liveText ? { ...base, ...liveText } : base
    },
    [liveText, lookup],
  )

  const goLive = useCallback(
    (target: Cursor, text?: TextOverride | null) => {
      setLive(target)
      setLiveText(text !== undefined ? text : (overrides[cursorKey(target)] ?? null))
      setBlank(false)
    },
    [overrides],
  )

  const sequence = lookup(cursor.sequenceId)
  const slide = useMemo(() => slideAt(cursor), [slideAt, cursor])
  const activePos = queue.findIndex((entry) => entry.id === activeEntry)
  const targetOf = useCallback(
    (delta: number): Cursor | null => {
      const entry = activePos >= 0 ? queue[activePos] : null

      if (!entry || (entry.whole && cursor.sequenceId !== entry.cursor.sequenceId)) {
        return activePos >= 0
          ? (queue[activePos + delta]?.cursor ?? null)
          : stepWithin(cursor, delta, lookup)
      }

      if (entry.whole) {
        const inside = stepWithin(cursor, delta, lookup)

        if (inside) {
          return inside
        }
      }

      const adjacent = queue[activePos + delta]

      if (!adjacent) {
        return null
      }

      const last = lookup(adjacent.cursor.sequenceId).slides.length - 1

      return adjacent.whole && delta < 0
        ? { sequenceId: adjacent.cursor.sequenceId, index: last }
        : adjacent.cursor
    },
    [activePos, cursor, lookup, queue],
  )
  const previousTarget = targetOf(-1)
  const nextTarget = targetOf(1)
  const previous = previousTarget ? slideAt(previousTarget) : null
  const next = nextTarget ? slideAt(nextTarget) : null
  const outputSlide = useMemo(
    () => (blank || !live ? null : liveSlide(live)),
    [blank, live, liveSlide],
  )
  const selectedEdit = overrides[cursorKey(cursor)] ?? null
  const pending =
    !live ||
    !sameCursor(cursor, live) ||
    JSON.stringify(selectedEdit) !== JSON.stringify(liveText)
  const isSaved = useCallback(
    (target: Cursor | null) => {
      const entry = target ? lookup(target.sequenceId) : null
      return (
        !entry ||
        entry.group !== 'set' ||
        entry.saved !== false ||
        savedExtra.includes(entry.id)
      )
    },
    [lookup, savedExtra],
  )
  const canPresent = isSaved(cursor)

  const go = useCallback((target: Cursor) => {
    setCursor(target)
    setActiveEntry(null)
  }, [])

  const goQueue = useCallback((entry: QueueEntry, at?: Cursor) => {
    setCursor(at ?? entry.cursor)
    setActiveEntry(entry.id)
  }, [])

  const present = useCallback(() => {
    if (isSaved(cursor)) {
      goLive(cursor)
    }
  }, [cursor, goLive, isSaved])

  const step = useCallback(
    (delta: number) => {
      const target = delta < 0 ? previousTarget : nextTarget

      if (!target) {
        return
      }

      if (activePos >= 0) {
        const current = queue[activePos]!
        const inside = current.whole && target.sequenceId === current.cursor.sequenceId
        const owner = inside ? current : queue[activePos + delta]

        if (owner) {
          goQueue(owner, target)
        }
      } else {
        go(target)
      }

      if (live && isSaved(target)) {
        goLive(target)
      }
    },
    [activePos, go, goLive, goQueue, isSaved, live, nextTarget, previousTarget, queue],
  )

  const addToQueue = useCallback(
    (target: Cursor, whole?: boolean) => {
      if (isSaved(target)) {
        setQueue((entries) => [
          ...entries,
          { id: Date.now() + Math.random(), cursor: target, whole },
        ])
      }
    },
    [isSaved],
  )

  const removeFromQueue = useCallback((id: number) => {
    setQueue((entries) => entries.filter((entry) => entry.id !== id))
    setActiveEntry((current) => (current === id ? null : current))
  }, [])

  const moveInQueue = useCallback((from: number, to: number) => {
    setQueue((entries) => {
      if (to < 0 || to >= entries.length || from === to) {
        return entries
      }

      const copy = [...entries]
      copy.splice(to, 0, copy.splice(from, 1)[0]!)
      return copy
    })
  }, [])

  const startQueue = useCallback(() => {
    const first = queue[0]

    if (first) {
      goQueue(first)
      goLive(first.cursor)
    }
  }, [goLive, goQueue, queue])

  const registerNotice = useCallback(
    (text: string): Cursor => {
      const id = `notice:n${nextId}`
      setNextId((value) => value + 1)
      setExtras((current) => ({ ...current, [id]: noticeSequence(id, text) }))
      return { sequenceId: id, index: 0 }
    },
    [nextId],
  )

  const presentNotice = useCallback(
    (text: string) => {
      const target = registerNotice(text)
      const here =
        live && !lookup(live.sequenceId).group.startsWith('notice') ? live : null

      setReturnTo((current) => here ?? current)
      setCursor(target)
      goLive(target, null)
    },
    [goLive, live, lookup, registerNotice],
  )

  const presentCursor = useCallback(
    (target: Cursor) => {
      go(target)
      goLive(target, null)
    },
    [go, goLive],
  )

  const returnToPrevious = useCallback(() => {
    if (returnTo) {
      go(returnTo)
      goLive(returnTo)
      setReturnTo(null)
    }
  }, [go, goLive, returnTo])

  const createSet = useCallback(
    (title: string, text: string): DSequence | null => {
      const slides = parseSetText(text)

      if (slides.length === 0) {
        return null
      }

      const created = setSequence(`set:u${nextId}`, title.trim() || 'New set', slides)
      setNextId((value) => value + 1)
      setExtras((current) => ({ ...current, [created.id]: created }))
      return created
    },
    [nextId],
  )

  const showEdited = useCallback(
    (target: Cursor, edit: TextOverride) => {
      setOverrides((current) => ({ ...current, [cursorKey(target)]: edit }))
      goLive(target, edit)
    },
    [goLive],
  )

  const saveSet = useCallback(
    (id: string) => setSavedExtra((current) => [...current, id]),
    [],
  )

  const setOverride = useCallback((target: Cursor, edit: TextOverride | null) => {
    setOverrides((current) => {
      const copy = { ...current }

      if (edit) {
        copy[cursorKey(target)] = edit
      } else {
        delete copy[cursorKey(target)]
      }

      return copy
    })
  }, [])

  const setLook = useCallback(
    (patch: Partial<Look>) => setLookState((current) => ({ ...current, ...patch })),
    [],
  )

  const resetLook = useCallback(() => {
    setLookState(defaultLook)
    setBackground('#000000')
    setLayout('third')
  }, [])

  const bump = useCallback((language: 'arabic' | 'english', delta: number) => {
    const set = language === 'arabic' ? setArabicPx : setEnglishPx
    set((value) => Math.min(120, Math.max(20, value + delta)))
  }, [])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null

      if (
        target?.closest('input, textarea, select, [contenteditable]') ||
        document.querySelector('[aria-modal="true"]')
      ) {
        return
      }

      if (event.altKey) {
        const bumps: Record<string, ['arabic' | 'english', number]> = {
          KeyQ: ['arabic', 2],
          KeyW: ['arabic', -2],
          KeyE: ['english', 2],
          KeyR: ['english', -2],
        }
        const hit = bumps[event.code]

        if (hit) {
          event.preventDefault()
          bump(hit[0], hit[1])
        }

        return
      }

      if (event.metaKey || event.ctrlKey) {
        return
      }

      if (event.key === 'Enter' && event.shiftKey) {
        event.preventDefault()
        addToQueue(cursor)
      } else if (event.key === 'ArrowRight' || event.key === ' ') {
        event.preventDefault()
        step(1)
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        step(-1)
      } else if (event.key === 'Enter' && !target?.closest('[data-no-present]')) {
        present()
      } else if (event.key.toLowerCase() === 'b' && !event.shiftKey) {
        setBlank((value) => !value)
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [addToQueue, bump, cursor, present, step])

  const sets = useMemo(
    () => [
      ...corpus.sets,
      ...Object.values(extras).filter((entry) => entry.group === 'set'),
    ],
    [corpus.sets, extras],
  )
  const notices = useMemo(
    () => [
      ...corpus.notices,
      ...Object.values(extras).filter((entry) => entry.group === 'notice'),
    ],
    [corpus.notices, extras],
  )

  return {
    corpus,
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
    showArabic,
    showEnglish,
    look,
    selFit,
    liveFit,
    queue,
    activeEntry,
    returnTo,
    sets,
    notices,
    lookup,
    slideAt,
    go,
    goQueue,
    present,
    step,
    addToQueue,
    removeFromQueue,
    moveInQueue,
    showEdited,
    saveSet,
    isSaved,
    canPresent,
    previousTarget,
    nextTarget,
    following: activePos >= 0 ? ('queue' as const) : ('library' as const),
    startQueue,
    presentNotice,
    presentCursor,
    registerNotice,
    returnToPrevious,
    createSet,
    setOverride,
    overrideFor: (target: Cursor) => overrides[cursorKey(target)] ?? null,
    toggleBlank: () => setBlank((value) => !value),
    setLayout,
    setBackground,
    setArabicPx,
    setEnglishPx,
    setShowArabic,
    setShowEnglish,
    setLook,
    resetLook,
    bump,
    setSelFit,
    setLiveFit,
  }
}

export type ModelD = ReturnType<typeof useConsoleModelD>
