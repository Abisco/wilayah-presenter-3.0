import {
  useLayoutEffect,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react'

import type { ModelD } from './model'
import { previewContent, type PreviewContent } from './text-preview-content'
import { placePreview, type Box } from './text-preview-place'
import {
  createPreviewStore,
  PreviewContext,
  previewId,
  type OpenPreview,
  type PreviewStore,
} from './text-preview-store'

const chipTone = {
  air: 'bg-green text-surface',
  selected: 'bg-slate/15 text-ink ring-1 ring-inset ring-slate/70',
  queue: 'border border-line bg-soft text-ink',
} as const

const toBox = (rect: DOMRect): Box => ({
  left: rect.left,
  top: rect.top,
  width: rect.width,
  height: rect.height,
})

// One provider for the whole console: rows, Queue entries, the transport cards and the header strips bind to it.
export function TextPreviewProvider({
  model,
  children,
}: {
  model: ModelD
  children: ReactNode
}) {
  const store = useMemo(() => createPreviewStore(), [])

  useEffect(() => {
    const inCard = (target: EventTarget | null) =>
      target instanceof Node &&
      Boolean(document.querySelector('[data-text-preview]')?.contains(target))
    // Everything except the card's own scrolling and clicking closes it.
    const close = (event: Event) => {
      if (!inCard(event.target)) store.close()
    }
    const typing = (target: EventTarget | null) =>
      target instanceof HTMLElement &&
      Boolean(target.closest('input, textarea, select, [contenteditable]'))
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        store.close()
      } else if (
        (event.key === 'PageDown' || event.key === 'PageUp') &&
        !typing(event.target)
      ) {
        const body = document.querySelector<HTMLElement>('[data-preview-body]')

        // While a preview is open the page keys scroll it, not the list underneath.
        if (body) {
          event.preventDefault()
          body.scrollBy({
            top: (event.key === 'PageDown' ? 1 : -1) * body.clientHeight * 0.9,
          })
        }
      }
    }
    const suppress = () => store.suppress(true)
    const allow = () => store.suppress(false)

    window.addEventListener('scroll', close, true)
    window.addEventListener('wheel', close, { passive: true })
    window.addEventListener('pointerdown', close, true)
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('dragstart', suppress, true)
    window.addEventListener('dragend', allow, true)
    window.addEventListener('drop', allow, true)
    return () => {
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('wheel', close)
      window.removeEventListener('pointerdown', close, true)
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('dragstart', suppress, true)
      window.removeEventListener('dragend', allow, true)
      window.removeEventListener('drop', allow, true)
    }
  }, [store])

  return (
    <PreviewContext.Provider value={store}>
      {children}
      <PreviewLayer model={model} store={store} />
    </PreviewContext.Provider>
  )
}

function PreviewLayer({
  model,
  store,
}: {
  model: ModelD
  store: ReturnType<typeof createPreviewStore>
}) {
  const open = useSyncExternalStore(store.subscribe, store.get)

  return open ? <Bubble key={open.key} model={model} open={open} store={store} /> : null
}

function Bubble({
  model,
  open,
  store,
}: {
  model: ModelD
  open: OpenPreview
  store: PreviewStore
}) {
  const content = previewContent(model, open.source)
  const box = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const cue = useRef<HTMLParagraphElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const thumb = useRef<HTMLDivElement>(null)

  // The cue, and a thin always-visible scroll thumb (overlay scrollbars on a Mac hide the native one until you scroll).
  function updateCue() {
    const text = body.current
    const bar = track.current
    const knob = thumb.current

    if (!text || !cue.current || !bar || !knob) return

    const overflows = text.scrollHeight > text.clientHeight + 2

    cue.current.hidden = text.scrollHeight - text.scrollTop - text.clientHeight <= 2
    bar.hidden = !overflows
    bar.style.top = `${text.offsetTop + 4}px`
    bar.style.height = `${Math.max(0, text.clientHeight - 8)}px`

    const room = text.clientHeight - 8
    const size = Math.max(24, (text.clientHeight / text.scrollHeight) * room)

    knob.style.height = `${size}px`
    knob.style.top = `${(text.scrollTop / (text.scrollHeight - text.clientHeight || 1)) * (room - size)}px`
  }

  // After every render, and before paint: measure the card at its natural height (capped by CSS at 42% of the
  // window), let `placePreview` choose where it goes and how tall it may be, clear of the stage, the On air strip and
  // the transport cards. It writes to the DOM directly, so it never re-renders and the position cannot lag a frame.
  useLayoutEffect(() => {
    const element = box.current

    if (!element) return

    element.style.visibility = 'hidden'
    element.style.maxHeight = ''

    const avoid = [...document.querySelectorAll<HTMLElement>('[data-preview-avoid]')].map(
      (node) => ({
        ...toBox(node.getBoundingClientRect()),
        weight: Number(node.dataset.previewAvoid) || 1,
      }),
    )
    const spot = placePreview(
      toBox(open.element.getBoundingClientRect()),
      { width: element.offsetWidth, height: element.offsetHeight },
      { width: window.innerWidth, height: window.innerHeight },
      avoid,
    )

    element.style.maxHeight = `${spot.height}px`
    element.style.left = `${spot.left}px`
    element.style.top = `${spot.top}px`
    element.style.visibility = 'visible'
    updateCue()
  })

  if (!content) return null

  return (
    <div
      ref={box}
      id={previewId}
      role="tooltip"
      data-text-preview
      onPointerEnter={store.hold}
      onPointerLeave={store.release}
      className="fixed left-0 top-0 z-50 flex max-h-[42vh] w-[min(400px,calc(100vw-16px))] flex-col overflow-hidden rounded-panel border border-slate/70 bg-surface text-ink shadow-xl"
    >
      <Header content={content} />
      <div
        ref={body}
        data-preview-body
        onScroll={updateCue}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2.5 py-2 pr-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {content.arabic ? (
          <p
            dir="rtl"
            lang="ar"
            className="mb-1.5 break-words font-arabic text-[20px] leading-[1.7]"
          >
            {content.arabic}
          </p>
        ) : null}
        <p className="whitespace-pre-line break-words text-[13px] leading-[1.45]">
          {content.english}
        </p>
        {content.more ? (
          <p className="mt-1.5 text-xs text-muted">{content.more}</p>
        ) : null}
      </div>
      <div
        ref={track}
        hidden
        aria-hidden
        className="pointer-events-none absolute right-1 w-1.5 rounded-full bg-line"
      >
        <div ref={thumb} className="absolute inset-x-0 rounded-full bg-muted" />
      </div>
      <p
        ref={cue}
        hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-surface via-surface/90 to-transparent px-2.5 pb-1 pt-5 text-right text-[11px] font-medium text-muted"
      >
        Scroll for more ↓
      </p>
    </div>
  )
}

function Header({ content }: { content: PreviewContent }) {
  return (
    <div className="shrink-0 border-b border-slate/40 bg-slate/15 px-2.5 py-1.5">
      <div className="flex items-start gap-2">
        <p className="min-w-0 flex-1 text-xs font-semibold">{content.reference}</p>
        {content.chips.map((chip) => (
          <span
            key={chip.text}
            className={`shrink-0 rounded-compact px-1.5 py-px text-[11px] font-semibold ${chipTone[chip.tone]}`}
          >
            {chip.text}
          </span>
        ))}
      </div>
      {content.title ? <p className="text-[11px] text-muted">{content.title}</p> : null}
    </div>
  )
}
