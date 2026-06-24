import { useMemo, useState } from 'react'

import type { ContentItem, OutputLookKind } from '@wilayah/domain'
import { Button } from '@wilayah/ui/components'
import {
  AlertCircle,
  ChevronDown,
  FileStack,
  ListPlus,
  Play,
  RotateCcw,
  Save,
} from 'lucide-react'

import {
  createDeckTagsFromInput,
  deckValidationSamples,
  parseDeckSetDraft,
  validateDeckSetDraft,
} from '../services'
import {
  getCloudSyncStatusClassName,
  getCloudSyncStatusLabel,
} from '../../../lib/cloud-sync-status'
import type {
  DeckChorusDraft,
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
  canSaveDeck?: boolean
  createTemporaryDeckResult: (draft: DeckSetDraft) => DeckBuilderSaveResult
  savedDecks: readonly DeckSetDraft[]
  onAddSetToPlaylist: (
    items: readonly ContentItem[],
    preferredOutputLook: OutputLookKind,
  ) => void
  onPresentSetNow: (item: ContentItem, preferredOutputLook: OutputLookKind) => void
  onSaveDeck: (
    draft: DeckSetDraft,
    options?: { rawText?: string },
  ) => DeckBuilderSaveResult | Promise<DeckBuilderSaveResult>
  saveDeckUnavailableMessage?: string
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
  canSaveDeck = true,
  createTemporaryDeckResult,
  onAddSetToPlaylist,
  onPresentSetNow,
  onSaveDeck,
  saveDeckUnavailableMessage = 'Sign in to save recitation sets across devices.',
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

  function applySavedDeck(draft: DeckSetDraft): void {
    setStatusMessage(null)
    setForm({
      id: draft.id,
      title: draft.title,
      kind: draft.kind,
      kindTouched: true,
      rawText: serializeDeckSetDraftForEditing(draft),
      tagText: draft.tags.map((tag) => tag.label).join(', '),
      language: draft.language,
      transliterationLanguage: draft.transliterationLanguage,
      translationLanguage: draft.translationLanguage,
      preferredOutputLook: draft.preferredOutputLook,
      themeId: draft.themeId,
    })
  }

  function clearDraft(): void {
    setForm({
      ...initialForm,
      id: createDraftId(),
    })
    setStatusMessage(null)
  }

  async function saveDeck(): Promise<DeckBuilderSaveResult | null> {
    if (!parsedDeck.draft) {
      setStatusMessage({
        tone: 'error',
        text: parsedDeck.error ?? 'Add deck text before saving.',
      })
      return null
    }

    if (!canSaveDeck) {
      setStatusMessage({
        tone: 'error',
        text: saveDeckUnavailableMessage,
      })
      return null
    }

    try {
      const result = await onSaveDeck(parsedDeck.draft, {
        rawText: form.rawText,
      })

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

  async function handlePresent(): Promise<void> {
    if (!parsedDeck.draft) {
      setStatusMessage({
        tone: 'error',
        text: parsedDeck.error ?? 'Add deck text before presenting.',
      })
      return
    }

    const result = canSaveDeck
      ? await saveDeck()
      : createTemporaryDeckResult(parsedDeck.draft)
    const firstItem = result?.items[0]

    if (!result || !firstItem) {
      return
    }

    onPresentSetNow(firstItem, result.draft.preferredOutputLook)
    setStatusMessage({
      tone: 'info',
      text: canSaveDeck
        ? `Presenting ${result.draft.title}.`
        : `Presenting without saving. ${saveDeckUnavailableMessage}`,
    })
  }

  async function handleAddAll(): Promise<void> {
    if (!parsedDeck.draft) {
      setStatusMessage({
        tone: 'error',
        text: parsedDeck.error ?? 'Add deck text before adding it.',
      })
      return
    }

    const result = canSaveDeck
      ? await saveDeck()
      : createTemporaryDeckResult(parsedDeck.draft)

    if (!result || result.items.length === 0) {
      return
    }

    onAddSetToPlaylist(result.items, result.draft.preferredOutputLook)
    setStatusMessage({
      tone: 'info',
      text: canSaveDeck
        ? `Added ${result.items.length} slides to playlist.`
        : `Added ${result.items.length} unsaved slides. ${saveDeckUnavailableMessage}`,
    })
  }

  return (
    <section className="grid gap-2.5" aria-label="Create noha or marshiya set">
      <label className="grid gap-1.5">
        <span className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
          Load sample
        </span>
        <select
          className="h-9 cursor-pointer rounded-compact border border-line bg-surface px-3 text-sm font-semibold text-ink focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
          onChange={(event) => {
            if (!event.target.value) {
              return
            }

            const sampleIndex = Number(event.target.value)
            if (Number.isInteger(sampleIndex)) {
              applySample(sampleIndex)
              event.target.value = ''
            }
          }}
          value=""
        >
          <option value="">Choose a sample...</option>
          {deckValidationSamples.map((sample, index) => (
            <option key={sample.id} value={index}>
              {sample.title.replace(' validation sample', '')}
            </option>
          ))}
        </select>
      </label>

      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_120px]">
        <label className="grid gap-1.5">
          <span className="text-sm font-semibold text-ink">Title</span>
          <input
            className="h-9 rounded-compact border border-line bg-surface px-3 text-sm text-ink placeholder:text-muted/70 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
            onChange={(event) => updateForm({ title: event.target.value })}
            placeholder="Fatimiyyah noha"
            value={form.title}
          />
        </label>
        <label className="grid gap-1.5">
          <span className="text-sm font-semibold text-ink">Type</span>
          <select
            className="h-9 cursor-pointer rounded-compact border border-line bg-surface px-3 text-sm font-semibold text-ink focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
            onChange={(event) =>
              updateForm({
                kind: event.target.value as DeckContentKind,
                kindTouched: true,
              })
            }
            value={activeKind}
          >
            {kindOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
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

      <details className="group rounded-panel border border-line bg-surface p-2">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-xs font-bold uppercase tracking-[0.12em] text-muted">
          Details
          <ChevronDown
            aria-hidden="true"
            className="size-4 text-muted transition-transform group-open:rotate-180"
          />
        </summary>
        <div className="mt-2 grid gap-2">
          <label className="grid gap-1.5">
            <span className="text-sm font-semibold text-ink">Tags</span>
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
        </div>
      </details>

      <div className="flex flex-wrap justify-end gap-1.5">
        <Button onClick={clearDraft} size="sm" title="Clear set draft" type="button">
          <RotateCcw aria-hidden="true" size={15} />
          Clear
        </Button>
        <Button onClick={() => void saveDeck()} size="sm" type="button">
          <Save aria-hidden="true" size={15} />
          Save set
        </Button>
        <Button onClick={() => void handleAddAll()} size="sm" type="button">
          <ListPlus aria-hidden="true" size={15} />
          Add all
        </Button>
        <Button
          intent="success"
          onClick={() => void handlePresent()}
          size="sm"
          type="button"
        >
          <Play aria-hidden="true" size={15} />
          Present
        </Button>
      </div>
      {!canSaveDeck ? (
        <p className="rounded-compact border border-line bg-soft px-2 py-1.5 text-xs font-semibold text-muted">
          {saveDeckUnavailableMessage}
        </p>
      ) : null}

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
        {canSaveDeck
          ? 'Saved sets sync to your personal cloud library.'
          : 'Temporary sets can be presented now. Sign in to save them.'}
      </p>

      {savedDecks.length > 0 ? (
        <details className="group rounded-panel border border-line bg-surface p-2">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-xs font-bold uppercase tracking-[0.12em] text-muted">
            Saved sets ({savedDecks.length})
            <ChevronDown
              aria-hidden="true"
              className="size-4 text-muted transition-transform group-open:rotate-180"
            />
          </summary>
          <div className="mt-2 max-h-40 overflow-y-auto pr-1">
            <div className="grid gap-1.5">
              {savedDecks.map((draft) => (
                <button
                  className="grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] gap-x-2 rounded-compact border border-line bg-soft px-2 py-1.5 text-left transition-colors hover:border-saffron hover:bg-saffron/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron"
                  key={draft.id}
                  onClick={() => applySavedDeck(draft)}
                  title={`Load ${draft.title}`}
                  type="button"
                >
                  <span className="truncate text-sm font-bold text-ink">
                    {draft.title}
                  </span>
                  <span className="rounded-full bg-surface px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] text-muted">
                    {draft.kind}
                  </span>
                  <span className="col-span-2 truncate text-xs font-semibold text-muted">
                    {getSavedDeckSummary(draft)}
                  </span>
                  {draft.sync ? (
                    <span
                      className={[
                        'col-span-2 w-fit rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em]',
                        getCloudSyncStatusClassName(draft.sync.status),
                      ].join(' ')}
                    >
                      {getCloudSyncStatusLabel(draft.sync.status)}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          </div>
        </details>
      ) : null}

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

function getSavedDeckSummary(draft: DeckSetDraft): string {
  const slideCount = draft.sections.reduce(
    (count, section) => count + section.slides.length,
    0,
  )
  const slideLabel = slideCount === 1 ? 'slide' : 'slides'

  return `${slideCount} ${slideLabel} - ${draft.updatedAt.slice(0, 10)}`
}

function serializeDeckSetDraftForEditing(draft: DeckSetDraft): string {
  const lines = [
    `Title: ${draft.title}`,
    `Type: ${draft.kind}`,
    `Language: ${draft.language}`,
    `Transliteration language: ${draft.transliterationLanguage}`,
    `Translation language: ${draft.translationLanguage}`,
    `Layout: ${draft.preferredOutputLook}`,
    `Theme: ${draft.themeId}`,
  ]

  if (draft.tags.length > 0) {
    lines.push(`Tags: ${draft.tags.map((tag) => tag.label).join(', ')}`)
  }

  if (draft.sourceNote) {
    lines.push(`Notes: ${draft.sourceNote}`)
  }

  lines.push('')

  const emittedChorusIds = new Set<string>()

  draft.sections.forEach((section) => {
    section.slides.forEach((slide, slideIndex) => {
      const chorus = slide.chorusRefId
        ? draft.choruses.find((candidate) => candidate.id === slide.chorusRefId)
        : null

      if (chorus) {
        lines.push(`[${chorus.label || 'Chorus'}]`)

        if (!emittedChorusIds.has(chorus.id)) {
          appendDeckBlockLines(lines, chorus)
          emittedChorusIds.add(chorus.id)
        }
      } else {
        lines.push(`[${slide.title || `Verse ${slideIndex + 1}`}]`)
        appendDeckBlockLines(lines, slide)
      }

      lines.push('---', '')
    })
  })

  return lines.join('\n').trim()
}

function appendDeckBlockLines(
  lines: string[],
  block: Pick<
    DeckSlideDraft | DeckChorusDraft,
    'sourceLines' | 'transliterationLines' | 'translationLines'
  > & { notes?: string },
): void {
  block.sourceLines.forEach((line) => lines.push(line.text))
  block.transliterationLines.forEach((line) =>
    lines.push(`Transliteration: ${line.text}`),
  )
  block.translationLines.forEach((line) => lines.push(`Translation: ${line.text}`))

  if (block.notes) {
    block.notes.split('\n').forEach((note) => lines.push(`Note: ${note}`))
  }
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
