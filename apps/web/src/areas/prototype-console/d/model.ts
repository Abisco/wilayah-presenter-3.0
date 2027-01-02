import { useCallback, useEffect, useMemo, useState } from 'react'

import { defaultLook, type Look } from './look'
import type { Mark, MarkPatch, MarkRange } from './marks'
import { inEntry, placeIn, stepTarget } from './queue-nav'
import { useMarks } from './use-marks'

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

export {
  backgroundName,
  backgroundSwatches,
  defaultLook,
  fontFamilies,
  type Look,
} from './look'

// `end` makes the entry a span (a range of slides, or a whole item) that steps as one Queue entry.
export interface QueueEntry {
  id: number
  cursor: Cursor
  end?: number | undefined
}

const noMarks: Mark[] = []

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

export function useConsoleModelD(corpus: Corpus, monitors: MonitorMode) {
  const [start] = useState(() => readStart(corpus))
  const [cursor, setCursor] = useState<Cursor>(start)
  const [live, setLive] = useState<Cursor | null>(start)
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
  // The Queue entry the operator is looking at. Only ever moved by selecting or by an explicit run action.
  const [selectedEntry, setSelectedEntry] = useState<number | null>(null)
  const [extras, setExtras] = useState<Record<string, DSequence>>({})
  const { marks, format: formatKey, undo: undoMarks, undoKey } = useMarks()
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
    (at: Cursor | null): DSlide | null =>
      at ? (lookup(at.sequenceId).slides[at.index] ?? null) : null,
    [lookup],
  )

  const goLive = useCallback((target: Cursor) => {
    setLive(target)
    setBlank(false)
  }, [])

  const sequence = lookup(cursor.sequenceId)
  const slide = useMemo(() => slideAt(cursor), [slideAt, cursor])
  const activePos = queue.findIndex((entry) => entry.id === activeEntry)
  // Previous and Next always step from what is on air. A Queue run only steers them while the hall is inside the
  // run's entry; once something else went on air (a notice, a row's play button) the run is paused.
  const activeObject = activePos >= 0 ? queue[activePos] : undefined
  const following = inEntry(live, activeObject)
  const paused = activePos >= 0 && !following
  const targetOf = useCallback(
    (delta: number): Cursor | null =>
      stepTarget(
        live ?? cursor,
        delta,
        following ? { queue, pos: activePos } : null,
        lookup,
      ),
    [activePos, cursor, following, live, lookup, queue],
  )
  const previousTarget = targetOf(-1)
  const nextTarget = targetOf(1)
  const previous = previousTarget ? slideAt(previousTarget) : null
  const next = nextTarget ? slideAt(nextTarget) : null
  const outputSlide = useMemo(
    () => (blank || !live ? null : slideAt(live)),
    [blank, live, slideAt],
  )
  const selMarks = marks[cursorKey(cursor)] ?? noMarks
  const liveMarks = (live ? marks[cursorKey(live)] : undefined) ?? noMarks
  const pending = !live || !sameCursor(cursor, live)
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

  // Selecting never touches the hall or the run.
  const go = useCallback((target: Cursor) => {
    setCursor(target)
    setSelectedEntry(null)
  }, [])

  const selectEntry = useCallback((entry: QueueEntry) => {
    setCursor(entry.cursor)
    setSelectedEntry(entry.id)
  }, [])

  // Moves the run to an entry: the only way the run's place changes besides Start and Next.
  const goQueue = useCallback((entry: QueueEntry, at?: Cursor) => {
    setCursor(at ?? entry.cursor)
    setActiveEntry(entry.id)
    setSelectedEntry(entry.id)
  }, [])

  // Anything that puts a slide on air from outside the run pauses it, and remembers where it was, like a notice does.
  const putLive = useCallback(
    (target: Cursor) => {
      if (following && live && !inEntry(target, activeObject)) {
        setReturnTo(live)
      }

      goLive(target)
    },
    [activeObject, following, goLive, live],
  )

  // The one present path: the Present button, Enter and a row's play button all end here, with the same guard.
  const presentAt = useCallback(
    (target: Cursor) => {
      if (isSaved(target)) {
        go(target)
        putLive(target)
      }
    },
    [go, isSaved, putLive],
  )
  // Present on a selected Queue entry is an explicit "go here": the run moves to that entry.
  const present = useCallback(() => {
    const picked = queue.find((entry) => entry.id === selectedEntry)

    if (!isSaved(cursor)) {
      return
    }

    if (picked && inEntry(cursor, picked)) {
      goQueue(picked, cursor)
      goLive(cursor)
      setReturnTo(null)
    } else {
      putLive(cursor)
    }
  }, [cursor, goLive, goQueue, isSaved, putLive, queue, selectedEntry])

  const step = useCallback(
    (delta: number) => {
      const target = delta < 0 ? previousTarget : nextTarget

      if (!target) {
        return
      }

      const owner = following
        ? inEntry(target, activeObject)
          ? activeObject
          : queue[activePos + delta]
        : undefined

      if (owner) {
        goQueue(owner, target)
      } else {
        go(target)
      }

      if (live && isSaved(target)) {
        goLive(target)
      }
    },
    [
      activeObject,
      activePos,
      following,
      go,
      goLive,
      goQueue,
      isSaved,
      live,
      nextTarget,
      previousTarget,
      queue,
    ],
  )

  // Skip to the next or previous Queue entry while a run is active (running or paused). Goes on air like Next does.
  const skipEntry = useCallback(
    (delta: number) => {
      const entry = activePos >= 0 ? queue[activePos + delta] : undefined

      if (entry) {
        goQueue(entry)

        if (live && isSaved(entry.cursor)) {
          goLive(entry.cursor)
          setReturnTo(null)
        }
      }
    },
    [activePos, goLive, goQueue, isSaved, live, queue],
  )

  // "Go here" on a Queue entry: the run moves to it and it goes on air.
  const presentEntry = useCallback(
    (entry: QueueEntry) => {
      goQueue(entry)

      if (isSaved(entry.cursor)) {
        goLive(entry.cursor)
        setReturnTo(null)
      }
    },
    [goLive, goQueue, isSaved],
  )

  const addToQueue = useCallback(
    (target: Cursor, end?: number) => {
      if (isSaved(target)) {
        setQueue((entries) => [
          ...entries,
          { id: Date.now() + Math.random(), cursor: target, end },
        ])
      }
    },
    [isSaved],
  )

  const removeFromQueue = useCallback((id: number) => {
    setQueue((entries) => entries.filter((entry) => entry.id !== id))
    setActiveEntry((current) => (current === id ? null : current))
  }, [])

  const insertInQueue = useCallback((entry: QueueEntry, index: number) => {
    setQueue((entries) => {
      const copy = [...entries]
      copy.splice(Math.min(index, copy.length), 0, entry)
      return copy
    })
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

  const stopQueue = useCallback(() => setActiveEntry(null), [])

  // Start begins at the first entry; with a paused run it carries on at the entry it was on, never entry 1.
  const startQueue = useCallback(() => {
    const entry = activeObject ?? queue[0]

    if (entry) {
      const target = returnTo && inEntry(returnTo, entry) ? returnTo : entry.cursor

      goQueue(entry, target)
      goLive(target)
      setReturnTo(null)
    }
  }, [activeObject, goLive, goQueue, queue, returnTo])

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
      goLive(target)
    },
    [goLive, live, lookup, registerNotice],
  )

  const presentCursor = useCallback(
    (target: Cursor) => {
      go(target)
      putLive(target)
    },
    [go, putLive],
  )

  // Returning keeps the Queue run: only the cursor and the hall move back, activeEntry stays.
  const returnToPrevious = useCallback(() => {
    if (returnTo) {
      setCursor(returnTo)
      goLive(returnTo)
      setReturnTo(null)
    }
  }, [goLive, returnTo])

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

  const saveSet = useCallback(
    (id: string) => setSavedExtra((current) => [...current, id]),
    [],
  )

  const format = useCallback(
    (target: Cursor, range: MarkRange | null, patch: MarkPatch) =>
      formatKey(cursorKey(target), range, patch),
    [formatKey],
  )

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

      if (event.key === ' ' && target?.closest('button, a, [role="button"]')) {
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
        if (event.key.toLowerCase() === 'z' && !event.shiftKey) {
          event.preventDefault()
          undoMarks()
        }

        return
      }

      if (event.key === 'Enter' && event.shiftKey) {
        event.preventDefault()
        addToQueue(cursor)
      } else if (
        event.shiftKey &&
        (event.key === 'ArrowRight' || event.key === 'ArrowLeft')
      ) {
        if (!target?.closest('[data-card-text]')) {
          event.preventDefault()
          skipEntry(event.key === 'ArrowRight' ? 1 : -1)
        }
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
  }, [addToQueue, bump, cursor, present, skipEntry, step, undoMarks])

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
    selectedEntry,
    selectEntry,
    presentEntry,
    skipEntry,
    runPlace: following && activeObject ? placeIn(live, activeObject, lookup) : null,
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
    insertInQueue,
    moveInQueue,
    saveSet,
    isSaved,
    canPresent,
    previousTarget,
    nextTarget,
    following: following ? ('queue' as const) : ('library' as const),
    undoMarks,
    undoKey,
    startQueue,
    stopQueue,
    runningPos: following ? activePos : -1,
    pausedPos: paused ? activePos : -1,
    format,
    presentAt,
    selMarks,
    liveMarks,
    presentNotice,
    presentCursor,
    registerNotice,
    returnToPrevious,
    createSet,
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
