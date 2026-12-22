import { useEffect, useId, useMemo, useRef, useState } from 'react'

import {
  defaultPresentationHighlightColor,
  getPresentationTextRangeFromCodeUnitSelection,
} from '@wilayah/domain'
import type {
  ContentItem,
  PresentationTextMark,
  PresentationTextRange,
} from '@wilayah/domain'
import { Button } from '@wilayah/ui/components'
import { Bold, Highlighter, Italic, RotateCcw, Type, Underline } from 'lucide-react'

import type { PreparedTextTarget, PresenterDisplaySettings } from '../services'
import {
  clearPresentationTextLayerMarks,
  getPresentationTextLayers,
  getPresentationTextSelectionLabel,
  hasPresentationTextLayerChanges,
  resetPresentationTextLayer,
  togglePresentationTextLayerMark,
  updatePresentationTextLayerPlainText,
} from './presentation-text-controls-state'

export interface PresentationTextControlsProps {
  content: ContentItem | null
  display: PresenterDisplaySettings
  onChange: (content: ContentItem) => void
  /** Which slide the editor is changing, so it is never mistaken for what is on air. */
  target?: PreparedTextTarget | null
}

interface SelectedPresentationTextRange {
  layerId: string
  range: PresentationTextRange
}

const presentationMarkControls: ReadonlyArray<{
  icon: typeof Bold
  label: string
  mark: Exclude<PresentationTextMark, 'highlight'>
}> = [
  { icon: Bold, label: 'Bold', mark: 'bold' },
  { icon: Italic, label: 'Italic', mark: 'italic' },
  { icon: Underline, label: 'Underline', mark: 'underline' },
]

const presentationHighlightSwatches = [
  defaultPresentationHighlightColor,
  '#fff2a8',
  '#bde0fe',
  '#c7f9cc',
  '#f8b4b4',
] as const

export function PresentationTextControls({
  content,
  display,
  onChange,
  target = null,
}: PresentationTextControlsProps) {
  const layerGroupName = useId()
  const textAreaRef = useRef<HTMLTextAreaElement>(null)
  const layers = useMemo(() => getPresentationTextLayers(content), [content])
  const [selectedLayerId, setSelectedLayerId] = useState(layers[0]?.id ?? '')
  const [selectedRangeState, setSelectedRangeState] =
    useState<SelectedPresentationTextRange | null>(null)
  const selectedLayer =
    layers.find((layer) => layer.id === selectedLayerId) ?? layers[0] ?? null
  const selectedRange =
    selectedLayer && selectedRangeState?.layerId === selectedLayer.id
      ? selectedRangeState.range
      : null
  const hasSelectedText = Boolean(selectedRange)
  const hasLayerChanges = layers.some(hasPresentationTextLayerChanges)

  useEffect(() => {
    if (!selectedLayer) {
      return undefined
    }

    const activeLayer = selectedLayer

    function handleSelectionChange(): void {
      const textArea = textAreaRef.current

      if (!textArea || document.activeElement !== textArea) {
        return
      }

      const range = getPresentationTextRangeFromCodeUnitSelection(
        activeLayer.preparedText.plainText,
        textArea.selectionStart,
        textArea.selectionEnd,
      )

      setSelectedRangeState(range ? { layerId: activeLayer.id, range } : null)
    }

    document.addEventListener('selectionchange', handleSelectionChange)

    return () => document.removeEventListener('selectionchange', handleSelectionChange)
  }, [selectedLayer])

  if (!content || layers.length === 0 || !selectedLayer) {
    return (
      <section className="rounded-panel border border-line bg-surface p-3">
        <h2 className="flex items-center gap-2 text-sm font-bold">
          <Type aria-hidden="true" size={16} />
          Prepared text
        </h2>
        <p className="mt-3 rounded-compact border border-dashed border-line bg-soft p-3 text-sm font-semibold text-muted">
          The selected slide has no editable text layer.
        </p>
      </section>
    )
  }

  const layerHidden = isPresentationTextLayerHidden(selectedLayer.group, display)

  function refreshSelection(): void {
    const textArea = textAreaRef.current

    if (!textArea || !selectedLayer) {
      setSelectedRangeState(null)
      return
    }

    const range = getPresentationTextRangeFromCodeUnitSelection(
      selectedLayer.preparedText.plainText,
      textArea.selectionStart,
      textArea.selectionEnd,
    )

    setSelectedRangeState(range ? { layerId: selectedLayer.id, range } : null)
  }

  function updatePreparedText(plainText: string): void {
    if (!content || !selectedLayer) {
      return
    }

    onChange(
      updatePresentationTextLayerPlainText({
        content,
        plainText,
        segmentId: selectedLayer.segmentId,
      }),
    )
    setSelectedRangeState(null)
  }

  function toggleMark(mark: PresentationTextMark, highlightColor?: string): void {
    const textArea = textAreaRef.current

    if (!content || !selectedLayer || !textArea) {
      return
    }

    const selectionStart = textArea.selectionStart
    const selectionEnd = textArea.selectionEnd
    const nextContent = togglePresentationTextLayerMark({
      codeUnitSelectionEnd: selectionEnd,
      codeUnitSelectionStart: selectionStart,
      content,
      ...(highlightColor ? { highlightColor } : {}),
      mark,
      segmentId: selectedLayer.segmentId,
    })

    onChange(nextContent)
    window.requestAnimationFrame(() => {
      textArea.focus({ preventScroll: true })
      textArea.setSelectionRange(selectionStart, selectionEnd)
      refreshSelection()
    })
  }

  function clearMarks(): void {
    if (!content || !selectedLayer) {
      return
    }

    onChange(
      clearPresentationTextLayerMarks({
        content,
        segmentId: selectedLayer.segmentId,
      }),
    )
  }

  function resetLayer(): void {
    if (!content || !selectedLayer) {
      return
    }

    onChange(
      resetPresentationTextLayer({
        content,
        segmentId: selectedLayer.segmentId,
      }),
    )
    setSelectedRangeState(null)
  }

  return (
    <section className="rounded-panel border border-line bg-surface p-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <Type aria-hidden="true" size={16} />
            Prepared text
          </h2>
          <p
            className="mt-1 text-xs font-semibold text-ink"
            data-prepared-text-target="true"
          >
            {target?.label ?? 'Editing the selected slide'}
          </p>
          <p className="text-xs font-semibold text-muted">
            {target?.note ?? 'Presentation copy for the selected slide.'}
          </p>
        </div>
        <span className="rounded-full border border-saffron/40 bg-saffron/10 px-2 py-1 text-[11px] font-bold uppercase text-muted">
          {hasLayerChanges ? 'Edited' : 'Original text'}
        </span>
      </div>

      <div
        aria-label="Prepared text layer"
        className="mt-3 grid gap-2 sm:grid-cols-2"
        role="radiogroup"
      >
        {layers.map((layer) => {
          const active = layer.id === selectedLayer.id
          const changed = hasPresentationTextLayerChanges(layer)
          const hidden = isPresentationTextLayerHidden(layer.group, display)

          return (
            <label
              className={[
                'relative grid min-h-12 cursor-pointer content-center rounded-compact border px-3 py-2 text-left transition-colors',
                active
                  ? 'border-saffron bg-saffron/15 text-ink ring-1 ring-saffron/55'
                  : 'border-line bg-soft text-muted hover:text-ink',
              ].join(' ')}
              data-prepared-text-layer={layer.id}
              key={layer.id}
            >
              <input
                checked={active}
                className="peer sr-only"
                name={layerGroupName}
                onChange={() => {
                  setSelectedLayerId(layer.id)
                  setSelectedRangeState(null)
                }}
                type="radio"
                value={layer.id}
              />
              <span className="pointer-events-none absolute inset-0 rounded-compact peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-saffron" />
              <span className="flex min-w-0 flex-wrap items-start justify-between gap-x-2 gap-y-1">
                <span className="min-w-0 break-words text-sm font-bold">
                  {layer.label}
                </span>
                <span className="flex flex-wrap items-center gap-1">
                  {hidden ? (
                    <span className="rounded-full bg-ink/10 px-1.5 py-0.5 text-[10px] font-bold uppercase">
                      Hidden
                    </span>
                  ) : null}
                  {changed ? (
                    <span className="rounded-full bg-saffron/25 px-1.5 py-0.5 text-[10px] font-bold uppercase">
                      Edited
                    </span>
                  ) : null}
                </span>
              </span>
              <span className="mt-1 truncate text-[11px] font-semibold uppercase">
                {layer.language}
              </span>
            </label>
          )
        })}
      </div>

      <div className="mt-3 grid gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-compact border border-line bg-soft px-2 py-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {presentationMarkControls.map((control) => {
              const Icon = control.icon

              return (
                <button
                  aria-label={control.label}
                  aria-disabled={!hasSelectedText}
                  className={[
                    'grid size-9 cursor-pointer place-items-center rounded-compact border border-line bg-surface text-ink transition-colors hover:border-saffron hover:bg-saffron/10',
                    hasSelectedText ? '' : 'opacity-50',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  key={control.mark}
                  onClick={() => toggleMark(control.mark)}
                  onMouseDown={(event) => event.preventDefault()}
                  title={hasSelectedText ? control.label : 'Select text first'}
                  type="button"
                >
                  <Icon aria-hidden="true" size={16} />
                </button>
              )
            })}
            <div className="ml-1 flex items-center gap-1 border-l border-line pl-2">
              <Highlighter aria-hidden="true" className="text-muted" size={15} />
              {presentationHighlightSwatches.map((swatch) => (
                <button
                  aria-label={`Highlight ${swatch}`}
                  aria-disabled={!hasSelectedText}
                  className={[
                    'size-7 cursor-pointer rounded-full border border-line ring-offset-2 ring-offset-soft transition hover:ring-2 hover:ring-saffron',
                    hasSelectedText ? '' : 'opacity-50',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  key={swatch}
                  onClick={() => toggleMark('highlight', swatch)}
                  onMouseDown={(event) => event.preventDefault()}
                  style={{ backgroundColor: swatch }}
                  title={hasSelectedText ? `Highlight ${swatch}` : 'Select text first'}
                  type="button"
                />
              ))}
            </div>
          </div>
          <span className="text-xs font-bold uppercase text-muted">
            {getPresentationTextSelectionLabel(selectedRange)}
          </span>
        </div>

        <textarea
          className={[
            'min-h-28 resize-y rounded-compact border border-line bg-surface px-3 py-2 text-base text-ink placeholder:text-muted/70 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20',
            selectedLayer.group === 'source'
              ? 'font-arabic text-right leading-loose'
              : '',
          ]
            .filter(Boolean)
            .join(' ')}
          data-prepared-text-editor="true"
          dir={selectedLayer.direction === 'auto' ? undefined : selectedLayer.direction}
          lang={selectedLayer.language}
          onChange={(event) => updatePreparedText(event.target.value)}
          onKeyUp={refreshSelection}
          onPointerUp={refreshSelection}
          onSelect={refreshSelection}
          ref={textAreaRef}
          value={selectedLayer.preparedText.plainText}
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-muted">
            {layerHidden
              ? 'This layer is currently hidden by Output languages.'
              : 'Source text stays unchanged; this prepares the presented copy.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={selectedLayer.preparedText.spans.length === 0}
              onClick={clearMarks}
              size="sm"
              title="Remove styling from this prepared layer"
              type="button"
            >
              Clear styles
            </Button>
            <Button
              disabled={!hasPresentationTextLayerChanges(selectedLayer)}
              intent="quiet"
              onClick={resetLayer}
              size="sm"
              title="Reset this layer to source text"
              type="button"
            >
              <RotateCcw aria-hidden="true" size={14} />
              Reset layer
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}

function isPresentationTextLayerHidden(
  group: 'source' | 'readable' | 'other',
  display: PresenterDisplaySettings,
): boolean {
  if (group === 'source') {
    return !display.showArabic
  }

  if (group === 'readable') {
    return !display.showTranslation
  }

  return false
}
