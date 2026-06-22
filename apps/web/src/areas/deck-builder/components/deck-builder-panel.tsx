import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'

import type { ContentItem, OutputLookKind } from '@wilayah/domain'
import { Button } from '@wilayah/ui/components'
import {
  AlertCircle,
  BookOpenText,
  FileStack,
  ListPlus,
  Play,
  RotateCcw,
  Save,
  Tags,
} from 'lucide-react'

import {
  createDeckTagsFromInput,
  deckValidationSamples,
  parseDeckSetDraft,
  validateDeckSetDraft,
} from '../services'
import type {
  DeckContentKind,
  DeckParseWarning,
  DeckSetDraft,
  DeckSlideDraft,
} from '../services'

export interface DeckBuilderSaveResult {
  draft: DeckSetDraft
  items: readonly ContentItem[]
}

export interface DeckBuilderPanelProps {
  savedDecks: readonly DeckSetDraft[]
  onAddSetToPlaylist: (
    items: readonly ContentItem[],
    preferredOutputLook: OutputLookKind,
  ) => void
  onPresentSetNow: (item: ContentItem, preferredOutputLook: OutputLookKind) => void
  onSaveDeck: (draft: DeckSetDraft) => DeckBuilderSaveResult
}

interface DeckBuilderFormState {
  id: string
  title: string
  kind: DeckContentKind
  kindTouched: boolean
  rawText: string
  tagText: string
  language: string
  transliterationLanguage: string
  translationLanguage: string
  preferredOutputLook: OutputLookKind
  themeId: string
}

type StatusMessage = { tone: 'info' | 'error'; text: string }

const initialForm: DeckBuilderFormState = {
  id: createDraftId(),
  title: '',
  kind: 'noha',
  kindTouched: false,
  rawText: '',
  tagText: '',
  language: 'auto',
  transliterationLanguage: 'en',
  translationLanguage: 'en',
  preferredOutputLook: 'full',
  themeId: 'theme:karbala-dark',
}

const kindOptions: ReadonlyArray<{ label: string; value: DeckContentKind }> = [
  { label: 'Noha', value: 'noha' },
  { label: 'Matam', value: 'matam' },
  { label: 'Marshiya', value: 'marshiya' },
  { label: 'Qasida', value: 'qasida' },
]

const outputOptions: ReadonlyArray<{ label: string; value: OutputLookKind }> = [
  { label: 'Full', value: 'full' },
  { label: 'Lower third', value: 'lower-third' },
  { label: 'Lower left', value: 'lower-third-left' },
  { label: 'Keyable', value: 'transparent-key' },
]

export function DeckBuilderPanel({
  onAddSetToPlaylist,
  onPresentSetNow,
  onSaveDeck,
  savedDecks,
}: DeckBuilderPanelProps) {
  const [form, setForm] = useState<DeckBuilderFormState>(initialForm)
  const [statusMessage, setStatusMessage] = useState<StatusMessage | null>(null)
  const parsedDeck = useMemo(() => parseFormDeck(form), [form])
  const parsedDraft = parsedDeck.draft
  const activeKind = form.kindTouched ? form.kind : (parsedDraft?.kind ?? form.kind)
  const slideCount = parsedDraft
    ? parsedDraft.sections.reduce((count, section) => count + section.slides.length, 0)
    : 0

  function updateForm(patch: Partial<DeckBuilderFormState>): void {
    setStatusMessage(null)
    setForm((value) => ({
      ...value,
      ...patch,
    }))
  }

  function applySample(index: number): void {
    const sample = deckValidationSamples[index]

    if (!sample) {
      return
    }

    const parsed = parseDeckSetDraft(sample.rawText, {
      id: createDraftId(),
    }).draft

    setStatusMessage(null)
    setForm({
      id: parsed.id,
      title: parsed.title,
      kind: parsed.kind,
      kindTouched: true,
      rawText: sample.rawText,
      tagText: parsed.tags.map((tag) => tag.label).join(', '),
      language: parsed.language,
      transliterationLanguage: parsed.transliterationLanguage,
      translationLanguage: parsed.translationLanguage,
      preferredOutputLook: parsed.preferredOutputLook,
      themeId: parsed.themeId,
    })
  }

  function clearDraft(): void {
    setForm({
      ...initialForm,
      id: createDraftId(),
    })
    setStatusMessage(null)
  }

  function saveDeck(): DeckBuilderSaveResult | null {
    if (!parsedDeck.draft) {
      setStatusMessage({
        tone: 'error',
        text: parsedDeck.error ?? 'Add deck text before saving.',
      })
      return null
    }

    try {
      const result = onSaveDeck(parsedDeck.draft)

      setStatusMessage({
        tone: 'info',
        text: `${result.draft.title} saved with ${result.items.length} slides.`,
      })

      return result
    } catch (error) {
      setStatusMessage({
        tone: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'Could not save this set. Presenting is unaffected.',
      })
      return null
    }
  }

  function handlePresent(): void {
    const result = saveDeck()
    const firstItem = result?.items[0]

    if (!result || !firstItem) {
      return
    }

    onPresentSetNow(firstItem, result.draft.preferredOutputLook)
    setStatusMessage({
      tone: 'info',
      text: `Presenting ${result.draft.title}.`,
    })
  }

  function handleAddAll(): void {
    const result = saveDeck()

    if (!result || result.items.length === 0) {
      return
    }

    onAddSetToPlaylist(result.items, result.draft.preferredOutputLook)
    setStatusMessage({
      tone: 'info',
      text: `Added ${result.items.length} slides to playlist.`,
    })
  }

  return (
    <section className="grid gap-2.5" aria-label="Create noha or marshiya set">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2">
        <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
          Samples
        </h3>
        <div className="flex gap-1 overflow-x-auto pb-1">
          {deckValidationSamples.map((sample, index) => (
            <button
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-line bg-soft px-2 py-0.5 text-[11px] font-bold text-ink transition-colors hover:border-saffron hover:bg-saffron/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron"
              key={sample.id}
              onClick={() => applySample(index)}
              title={sample.inspirationLabel}
              type="button"
            >
              <BookOpenText aria-hidden="true" size={12} />
              {sample.title.replace(' validation sample', '')}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Type</p>
        <div
          aria-label="Set type"
          className="grid grid-cols-2 gap-1 rounded-compact border border-line bg-soft p-0.5 sm:grid-cols-4"
          role="group"
        >
          {kindOptions.map((option) => (
            <ToggleButton
              active={activeKind === option.value}
              key={option.value}
              onClick={() =>
                updateForm({
                  kind: option.value,
                  kindTouched: true,
                })
              }
            >
              {option.label}
            </ToggleButton>
          ))}
        </div>
      </div>

      <label className="grid grid-cols-[56px_minmax(0,1fr)] items-center gap-2">
        <span className="text-sm font-semibold text-ink">Title</span>
        <input
          className="h-9 rounded-compact border border-line bg-surface px-3 text-base text-ink placeholder:text-muted/70 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
          onChange={(event) => updateForm({ title: event.target.value })}
          placeholder="Fatimiyyah noha"
          value={form.title}
        />
      </label>

      <label className="grid gap-1.5">
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
          <Tags aria-hidden="true" size={14} />
          Tags
        </span>
        <input
          className="h-9 rounded-compact border border-line bg-surface px-3 text-sm text-ink placeholder:text-muted/70 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
          onChange={(event) => updateForm({ tagText: event.target.value })}
          placeholder="Bibi Fatimah, Ashura, sad, Urdu"
          value={form.tagText}
        />
      </label>

      <div className="grid gap-2 sm:grid-cols-2">
        <label className="grid gap-1.5">
          <span className="text-sm font-semibold text-ink">Layout</span>
          <select
            className="h-9 cursor-pointer rounded-compact border border-line bg-surface px-3 text-sm font-semibold text-ink focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
            onChange={(event) =>
              updateForm({
                preferredOutputLook: event.target.value as OutputLookKind,
              })
            }
            value={form.preferredOutputLook}
          >
            {outputOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5">
          <span className="text-sm font-semibold text-ink">Language</span>
          <input
            className="h-9 rounded-compact border border-line bg-surface px-3 text-sm text-ink focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
            onChange={(event) => updateForm({ language: event.target.value })}
            value={form.language}
          />
        </label>
      </div>

      <label className="grid gap-1.5">
        <span className="text-sm font-semibold text-ink">Structured text</span>
        <textarea
          className="h-28 min-h-24 resize-y rounded-compact border border-line bg-surface px-3 py-2 font-mono text-sm text-ink placeholder:text-muted/70 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
          onChange={(event) => updateForm({ rawText: event.target.value })}
          placeholder={`[Chorus]\nRepeated response line\nTranslation: English meaning\n---\n\n[Verse 1]\nLine one\nLine two`}
          value={form.rawText}
        />
      </label>

      <div className="flex flex-wrap justify-end gap-1.5">
        <Button onClick={clearDraft} size="sm" title="Clear set draft" type="button">
          <RotateCcw aria-hidden="true" size={15} />
          Clear
        </Button>
        <Button onClick={saveDeck} size="sm" type="button">
          <Save aria-hidden="true" size={15} />
          Save set
        </Button>
        <Button onClick={handleAddAll} size="sm" type="button">
          <ListPlus aria-hidden="true" size={15} />
          Add all
        </Button>
        <Button intent="success" onClick={handlePresent} size="sm" type="button">
          <Play aria-hidden="true" size={15} />
          Present
        </Button>
      </div>

      <div className="rounded-panel border border-line bg-surface p-2.5">
        <div className="mb-2 flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
              Parsed set
            </p>
            <h4 className="text-sm font-bold text-ink">
              {parsedDraft?.title || 'No set parsed yet'}
            </h4>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-soft px-2 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
            <FileStack aria-hidden="true" size={12} />
            {slideCount} slides
          </span>
        </div>

        {parsedDeck.error ? (
          <p className="flex items-center gap-2 rounded-compact border border-red/30 bg-red/10 p-2 text-sm font-semibold text-red">
            <AlertCircle aria-hidden="true" size={15} />
            {parsedDeck.error}
          </p>
        ) : null}

        {parsedDeck.warnings.length > 0 ? (
          <div className="mb-2 grid gap-1">
            {parsedDeck.warnings.slice(0, 3).map((warning) => (
              <p
                className="rounded-compact border border-saffron/30 bg-saffron/10 p-2 text-xs font-semibold text-ink"
                key={`${warning.lineNumber}:${warning.message}`}
              >
                Line {warning.lineNumber}: {warning.message}
              </p>
            ))}
          </div>
        ) : null}

        {parsedDraft ? (
          <div className="grid gap-1.5">
            {parsedDraft.sections[0]?.slides.slice(0, 4).map((slide, index) => (
              <ParsedSlidePreview
                draft={parsedDraft}
                index={index}
                key={slide.id}
                slide={slide}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm font-semibold text-muted">
            Paste or type a set to see slide breaks and chorus reuse.
          </p>
        )}
      </div>

      <p className="text-[11px] font-semibold text-muted">
        {savedDecks.length} saved locally on this device.
      </p>

      {statusMessage ? (
        <p
          className={[
            'rounded-compact border p-2.5 text-sm font-semibold',
            statusMessage.tone === 'error'
              ? 'border-red/30 bg-red/10 text-red'
              : 'border-blue/30 bg-blue/10 text-ink',
          ].join(' ')}
        >
          {statusMessage.text}
        </p>
      ) : null}
    </section>
  )
}

function ToggleButton({
  active,
  children,
  onClick,
}: {
  active: boolean
  children: ReactNode
  onClick: () => void
}) {
  return (
    <button
      aria-pressed={active}
      className={[
        'h-7 cursor-pointer rounded-compact border px-2 text-[12px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron',
        active
          ? 'border-ink bg-ink text-surface'
          : 'border-transparent text-muted hover:bg-surface hover:text-ink',
      ].join(' ')}
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  )
}

function ParsedSlidePreview({
  draft,
  index,
  slide,
}: {
  draft: DeckSetDraft
  index: number
  slide: DeckSlideDraft
}) {
  const chorus = slide.chorusRefId
    ? draft.choruses.find((candidate) => candidate.id === slide.chorusRefId)
    : null
  const previewText =
    slide.sourceLines[0]?.text ??
    chorus?.sourceLines[0]?.text ??
    slide.translationLines[0]?.text ??
    chorus?.translationLines[0]?.text ??
    'Empty slide'

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 rounded-compact border border-line bg-soft px-2 py-1.5">
      <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
        {slide.chorusRefId ? 'Chorus' : `Slide ${index + 1}`}
      </span>
      <p className="truncate text-sm font-semibold text-ink">{previewText}</p>
    </div>
  )
}

function parseFormDeck(form: DeckBuilderFormState): {
  draft: DeckSetDraft | null
  error: string | null
  warnings: readonly DeckParseWarning[]
} {
  if (!form.rawText.trim()) {
    return {
      draft: null,
      error: null,
      warnings: [],
    }
  }

  try {
    const result = parseDeckSetDraft(form.rawText, {
      id: form.id,
    })
    const title = form.title.trim() || result.draft.title
    const tags = form.tagText.trim()
      ? createDeckTagsFromInput(form.tagText)
      : result.draft.tags
    const draft: DeckSetDraft = {
      ...result.draft,
      title,
      kind: form.kindTouched ? form.kind : result.draft.kind,
      language:
        form.language.trim() === 'auto'
          ? result.draft.language
          : form.language.trim().toLowerCase(),
      transliterationLanguage:
        form.transliterationLanguage.trim().toLowerCase() ||
        result.draft.transliterationLanguage,
      translationLanguage:
        form.translationLanguage.trim().toLowerCase() || result.draft.translationLanguage,
      preferredOutputLook: form.preferredOutputLook,
      themeId: form.themeId,
      tags,
    }

    validateDeckSetDraft(draft)

    return {
      draft,
      error: null,
      warnings: result.warnings,
    }
  } catch (error) {
    return {
      draft: null,
      error: error instanceof Error ? error.message : 'Could not parse this set.',
      warnings: [],
    }
  }
}

function createDraftId(): string {
  return `deck:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 8)}`
}
