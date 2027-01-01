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
} from './text-preview-store'

// Arabic and English sizes in px. The preview starts at the first and steps down only while the text does not fit.
const tiers = [
  { arabic: 28, english: 15 },
  { arabic: 22, english: 14 },
  { arabic: 18, english: 13 },
] as const

const chipTone = {
  air: 'bg-green text-surface',
  selected: 'bg-green/15 text-ink ring-1 ring-inset ring-green/70',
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
    const close = () => store.close()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') store.close()
    }

    window.addEventListener('scroll', close, true)
    window.addEventListener('wheel', close, { passive: true })
    window.addEventListener('pointerdown', close, true)
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('dragstart', () => store.suppress(true), true)
    window.addEventListener('dragend', () => store.suppress(false), true)
    window.addEventListener('drop', () => store.suppress(false), true)
    return () => {
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('wheel', close)
      window.removeEventListener('pointerdown', close, true)
      window.removeEventListener('keydown', onKey, true)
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

  return open ? <Bubble key={open.key} model={model} open={open} /> : null
}

function Bubble({ model, open }: { model: ModelD; open: OpenPreview }) {
  const content = previewContent(model, open.source)
  const box = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const arabic = useRef<HTMLParagraphElement>(null)
  const english = useRef<HTMLParagraphElement>(null)
  const note = useRef<HTMLParagraphElement>(null)

  // After every render, and before paint: step the text size down until it fits (or show the "full text" line), then
  // place the box beside the anchor, clear of the stage and the On air strip. It writes to the DOM directly, so it
  // never re-renders and the position cannot lag a frame behind the content.
  useLayoutEffect(() => {
    const element = box.current
    const text = body.current

    if (!element || !text) return

    element.style.visibility = 'hidden'
    if (note.current) note.current.hidden = true

    const fits = tiers.some((tier) => {
      if (arabic.current) arabic.current.style.fontSize = `${tier.arabic}px`
      if (english.current) english.current.style.fontSize = `${tier.english}px`

      return text.scrollHeight <= text.clientHeight + 1
    })

    if (!fits && note.current) note.current.hidden = false

    const avoid = [...document.querySelectorAll<HTMLElement>('[data-preview-avoid]')].map(
      (node) => toBox(node.getBoundingClientRect()),
    )
    const spot = placePreview(
      toBox(open.element.getBoundingClientRect()),
      { width: element.offsetWidth, height: element.offsetHeight },
      { width: window.innerWidth, height: window.innerHeight },
      avoid,
    )

    element.style.left = `${spot.left}px`
    element.style.top = `${spot.top}px`
    element.style.visibility = 'visible'
  })

  if (!content) return null

  return (
    <div
      ref={box}
      id={previewId}
      role="tooltip"
      data-text-preview
      className="pointer-events-none fixed left-0 top-0 z-50 flex max-h-[70vh] w-[min(460px,calc(100vw-16px))] flex-col overflow-hidden rounded-panel border border-green/70 bg-surface text-ink shadow-xl"
    >
      <Header content={content} />
      <div ref={body} className="min-h-0 flex-1 overflow-hidden px-3.5 py-3">
        {content.arabic ? (
          <p
            ref={arabic}
            dir="rtl"
            lang="ar"
            className="mb-2 break-words font-arabic leading-[1.7]"
          >
            {content.arabic}
          </p>
        ) : null}
        <p ref={english} className="whitespace-pre-line break-words leading-[1.45]">
          {content.english}
        </p>
      </div>
      <p
        ref={note}
        hidden
        className="shrink-0 border-t border-line bg-soft px-3.5 py-1.5 text-xs font-medium"
      >
        Continues. Full text in the Selected card.
      </p>
      {content.more ? (
        <p className="shrink-0 border-t border-line px-3.5 py-1.5 text-xs text-muted">
          {content.more}
        </p>
      ) : null}
    </div>
  )
}

function Header({ content }: { content: PreviewContent }) {
  return (
    <div className="shrink-0 border-b border-green/40 bg-green/15 px-3.5 py-2">
      <div className="flex items-start gap-2">
        <p className="min-w-0 flex-1 text-sm font-semibold">{content.reference}</p>
        {content.chips.map((chip) => (
          <span
            key={chip.text}
            className={`shrink-0 rounded-compact px-1.5 py-0.5 text-[11px] font-semibold ${chipTone[chip.tone]}`}
          >
            {chip.text}
          </span>
        ))}
      </div>
      {content.title ? <p className="text-xs text-muted">{content.title}</p> : null}
    </div>
  )
}
