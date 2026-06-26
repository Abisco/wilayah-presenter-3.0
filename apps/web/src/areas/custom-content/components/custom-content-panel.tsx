import { useState } from 'react'
import type { ReactNode } from 'react'

import type { ContentItem, OutputLookKind } from '@wilayah/domain'
import { Button } from '@wilayah/ui/components'
import {
  Bell,
  ChevronDown,
  Check,
  FileText,
  MessageSquareText,
  NotebookText,
  Plus,
  RotateCcw,
  Save,
  Timer,
  Trash2,
} from 'lucide-react'

import {
  CustomContentTemplateValidationError,
  CustomContentValidationError,
  cloneCustomContentTemplateInput,
} from '../services'
import {
  getCloudSyncStatusClassName,
  getCloudSyncStatusLabel,
} from '../../../lib/cloud-sync-status'
import type {
  CustomContentDraft,
  CustomContentDraftFieldErrors,
  CustomContentDraftInput,
  CustomContentKind,
  CustomContentLibrarySaveOptions,
  CustomContentManualTimerDraft,
  CustomContentTemplate,
  CustomContentTemplateInput,
  CustomContentTemplateSaveOptions,
} from '../services'

export interface CustomContentPanelProps {
  canSaveContent?: boolean
  createTemporaryContent: (input: CustomContentDraftInput) => ContentItem
  onAddToPlaylist: (item: ContentItem, preferredOutputLook: OutputLookKind) => void
  onDeleteSavedContent?: (id: string) => Promise<void> | void
  onDeleteTemplate?: (id: string) => void
  onPresentNow: (item: ContentItem, preferredOutputLook: OutputLookKind) => void
  onSave: (
    input: CustomContentDraftInput,
    options?: CustomContentLibrarySaveOptions,
  ) => ContentItem | Promise<ContentItem>
  onSaveTemplate?: (
    input: CustomContentTemplateInput,
    options?: CustomContentTemplateSaveOptions,
  ) => CustomContentTemplate
  saveContentUnavailableMessage?: string
  savedContent?: readonly CustomContentDraft[]
  templates?: readonly CustomContentTemplate[]
}

type SubmitAction = 'present' | 'add'
type StatusMessage = { tone: 'info' | 'error'; text: string }
type TimerDurationPart = 'hours' | 'minutes'

interface TimerDurationParts {
  hours: number
  minutes: number
}

const initialInput: CustomContentDraftInput = {
  kind: 'announcement',
  title: '',
  primaryText: '',
  primaryLanguage: 'en',
  translationText: '',
  translationLanguage: 'en',
  transliterationText: '',
  transliterationLanguage: 'en',
  preferredOutputLook: 'alert-banner',
}
const emptyManualTimerDraft: CustomContentManualTimerDraft = {
  label: '',
  durationSeconds: 0,
  supportingText: '',
}

export function CustomContentPanel({
  canSaveContent = true,
  createTemporaryContent,
  onAddToPlaylist,
  onDeleteSavedContent,
  onDeleteTemplate,
  onPresentNow,
  onSave,
  onSaveTemplate,
  saveContentUnavailableMessage = 'Sign in to save announcements across devices.',
  savedContent = [],
  templates = [],
}: CustomContentPanelProps) {
  const [input, setInput] = useState<CustomContentDraftInput>(initialInput)
  const [loadedSavedContent, setLoadedSavedContent] = useState<CustomContentDraft | null>(
    null,
  )
  const [loadedTemplate, setLoadedTemplate] = useState<CustomContentTemplate | null>(null)
  const [fieldErrors, setFieldErrors] = useState<CustomContentDraftFieldErrors>({})
  const [statusMessage, setStatusMessage] = useState<StatusMessage | null>(null)
  const isTimerMode = input.kind === 'announcement' && input.mode === 'manual_timer'
  const timerDraft = input.timer ?? emptyManualTimerDraft
  const timerDurationParts = getTimerDurationParts(timerDraft.durationSeconds)

  function handleKindChange(kind: CustomContentKind): void {
    setLoadedSavedContent(null)
    setLoadedTemplate(null)
    setInput((value) => ({
      ...value,
      kind,
      mode: kind === 'announcement' ? (value.mode ?? 'static_text') : 'static_text',
      preferredOutputLook:
        kind === 'announcement' ? 'alert-banner' : value.preferredOutputLook,
    }))
  }

  function handleAnnouncementModeChange(mode: 'static_text' | 'manual_timer'): void {
    setLoadedSavedContent(null)
    setLoadedTemplate(null)
    setInput((value) => ({
      ...value,
      kind: 'announcement',
      mode,
      ...(mode === 'manual_timer'
        ? {
            primaryText: '',
            translationText: '',
            transliterationText: '',
          }
        : {}),
      preferredOutputLook: 'alert-banner',
      ...(mode === 'manual_timer' && !value.timer
        ? { timer: emptyManualTimerDraft }
        : {}),
    }))
  }

  function updateTimerDraft(update: Partial<CustomContentManualTimerDraft>): void {
    setInput((value) => ({
      ...value,
      kind: 'announcement',
      mode: 'manual_timer',
      timer: {
        ...(value.timer ?? emptyManualTimerDraft),
        ...update,
      },
    }))
  }

  function updateTimerDuration(part: TimerDurationPart, rawValue: string): void {
    const parsedValue = Number.parseInt(rawValue, 10)
    const maxValue = part === 'hours' ? 12 : 59
    const nextValue = Number.isFinite(parsedValue)
      ? Math.min(Math.max(parsedValue, 0), maxValue)
      : 0

    setInput((value) => {
      const currentParts = getTimerDurationParts(value.timer?.durationSeconds ?? 0)
      const nextParts = {
        ...currentParts,
        [part]: nextValue,
      }

      return {
        ...value,
        kind: 'announcement',
        mode: 'manual_timer',
        timer: {
          ...(value.timer ?? emptyManualTimerDraft),
          durationSeconds: getTimerDurationSeconds(nextParts),
        },
      }
    })
  }

  function applyTemplate(template: CustomContentTemplate): void {
    setInput(cloneCustomContentTemplateInput(template.input))
    setLoadedSavedContent(null)
    setLoadedTemplate(template)
    setFieldErrors({})
    setStatusMessage(null)
  }

  function applySavedContent(draft: CustomContentDraft): void {
    setInput({
      kind: draft.kind,
      mode: draft.mode,
      title: draft.title,
      primaryText: draft.primaryText,
      primaryLanguage: draft.primaryLanguage,
      translationText: draft.translationText,
      translationLanguage: draft.translationLanguage,
      transliterationText: draft.transliterationText,
      transliterationLanguage: draft.transliterationLanguage,
      preferredOutputLook: draft.preferredOutputLook,
      ...(draft.timer ? { timer: { ...draft.timer } } : {}),
    })
    setLoadedSavedContent(draft)
    setLoadedTemplate(null)
    setFieldErrors({})
    setStatusMessage(null)
  }

  function saveTemplate(mode: 'new' | 'update'): void {
    if (!onSaveTemplate) {
      return
    }

    setFieldErrors({})
    setStatusMessage(null)

    try {
      const shouldUpdate = mode === 'update' && loadedTemplate && !loadedTemplate.builtIn
      const template = onSaveTemplate(
        {
          title: input.title || input.timer?.label || input.primaryText.slice(0, 48),
          input,
        },
        shouldUpdate ? { id: loadedTemplate.id } : undefined,
      )

      setLoadedTemplate(template)
      setStatusMessage({
        tone: 'info',
        text: shouldUpdate
          ? `${template.title} updated.`
          : `${template.title} saved as a new quick start.`,
      })
    } catch (error) {
      if (error instanceof CustomContentValidationError) {
        setFieldErrors(error.fieldErrors)
        setStatusMessage({ tone: 'error', text: 'Check the highlighted fields.' })
        return
      }

      if (error instanceof CustomContentTemplateValidationError) {
        setStatusMessage({ tone: 'error', text: error.message })
        return
      }

      setStatusMessage({ tone: 'error', text: 'Could not save this template.' })
    }
  }

  function deleteLoadedTemplate(): void {
    if (!loadedTemplate || loadedTemplate.builtIn || !onDeleteTemplate) {
      return
    }

    const deletedTitle = loadedTemplate.title

    onDeleteTemplate(loadedTemplate.id)
    setLoadedTemplate(null)
    setStatusMessage({
      tone: 'info',
      text: `${deletedTitle} deleted. The draft is still open.`,
    })
  }

  function clearDraft(): void {
    setInput(initialInput)
    setLoadedSavedContent(null)
    setLoadedTemplate(null)
    setFieldErrors({})
    setStatusMessage(null)
  }

  async function saveAsNewContent(): Promise<void> {
    setFieldErrors({})
    setStatusMessage(null)

    if (!canSaveContent) {
      setStatusMessage({
        tone: 'error',
        text: saveContentUnavailableMessage,
      })
      return
    }

    try {
      const item = await onSave(input)

      setLoadedSavedContent(null)
      setStatusMessage({
        tone: 'info',
        text: `${item.title} saved as a new item.`,
      })
    } catch (error) {
      if (error instanceof CustomContentValidationError) {
        setFieldErrors(error.fieldErrors)
        setStatusMessage({ tone: 'error', text: 'Check the highlighted fields.' })
        return
      }

      setStatusMessage({ tone: 'error', text: 'Could not save this item.' })
    }
  }

  async function deleteLoadedSavedContent(): Promise<void> {
    if (!loadedSavedContent || !onDeleteSavedContent) {
      return
    }

    const deletedTitle = loadedSavedContent.title

    try {
      await onDeleteSavedContent(loadedSavedContent.id)
      setLoadedSavedContent(null)
      setStatusMessage({
        tone: 'info',
        text: `${deletedTitle} deleted. The draft is still open.`,
      })
    } catch {
      setStatusMessage({
        tone: 'error',
        text: 'Could not delete this saved item.',
      })
    }
  }

  async function handleAction(action: SubmitAction): Promise<void> {
    setFieldErrors({})
    setStatusMessage(null)

    try {
      const item = canSaveContent
        ? await onSave(
            input,
            loadedSavedContent ? { id: loadedSavedContent.id } : undefined,
          )
        : createTemporaryContent(input)

      if (action === 'present') {
        onPresentNow(item, input.preferredOutputLook)
      } else {
        onAddToPlaylist(item, input.preferredOutputLook)
      }

      setStatusMessage({
        tone: 'info',
        text: getActionStatusMessage({
          action,
          canSaveContent,
          loadedSavedContent: Boolean(loadedSavedContent),
          saveContentUnavailableMessage,
        }),
      })
    } catch (error) {
      if (error instanceof CustomContentValidationError) {
        setFieldErrors(error.fieldErrors)
        setStatusMessage({ tone: 'error', text: 'Check the highlighted fields.' })
        return
      }

      setStatusMessage({
        tone: 'error',
        text: canSaveContent
          ? 'Could not save this item. Presenting is unaffected.'
          : 'Could not prepare this item. Check the text fields.',
      })
    }
  }

  return (
    <form
      className="grid gap-2.5"
      onSubmit={(event) => {
        event.preventDefault()
        void handleAction('present')
      }}
    >
      {templates.length > 0 ? (
        <section
          className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2"
          aria-label="Announcement templates"
        >
          <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
            Quick starts
          </h3>
          <div className="flex gap-1 overflow-x-auto pb-1">
            {templates.map((template) => {
              const selected = loadedTemplate?.id === template.id

              return (
                <button
                  aria-pressed={selected}
                  className={[
                    'inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron',
                    selected
                      ? 'border-ink bg-ink text-surface'
                      : 'border-line bg-soft text-ink hover:border-saffron hover:bg-saffron/10',
                  ].join(' ')}
                  key={template.id}
                  onClick={() => applyTemplate(template)}
                  title={
                    template.builtIn
                      ? `${template.title} is built in. Load it, edit the draft, then save as new.`
                      : `${template.title} is saved locally. Load it to update or save as new.`
                  }
                  type="button"
                >
                  {selected ? <Check aria-hidden="true" size={12} /> : null}
                  <span>{template.title}</span>
                  <span
                    className={[
                      'rounded-full px-1.5 py-0.5 text-[9px] uppercase tracking-[0.08em]',
                      selected
                        ? 'bg-surface/15 text-surface/75'
                        : 'bg-surface text-muted',
                    ].join(' ')}
                  >
                    {template.builtIn ? 'Built-in' : 'Saved'}
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      ) : null}

      {savedContent.length > 0 ? (
        <details className="group rounded-panel border border-line bg-surface p-2">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-xs font-bold uppercase tracking-[0.12em] text-muted">
            Saved items ({savedContent.length})
            <ChevronDown
              aria-hidden="true"
              className="size-4 text-muted transition-transform group-open:rotate-180"
            />
          </summary>
          <div className="mt-2 max-h-28 overflow-y-auto pr-1">
            <div className="flex flex-wrap gap-1 pb-1">
              {savedContent.map((draft) => {
                const selected = loadedSavedContent?.id === draft.id

                return (
                  <button
                    aria-pressed={selected}
                    className={[
                      'inline-flex max-w-56 cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron',
                      selected
                        ? 'border-ink bg-ink text-surface'
                        : 'border-line bg-soft text-ink hover:border-saffron hover:bg-saffron/10',
                    ].join(' ')}
                    key={draft.id}
                    onClick={() => applySavedContent(draft)}
                    title={`Load ${draft.title}`}
                    type="button"
                  >
                    {selected ? <Check aria-hidden="true" size={12} /> : null}
                    <span className="truncate">{draft.title}</span>
                    <span
                      className={[
                        'rounded-full px-1.5 py-0.5 text-[9px] uppercase tracking-[0.08em]',
                        selected
                          ? 'bg-surface/15 text-surface/75'
                          : 'bg-surface text-muted',
                      ].join(' ')}
                    >
                      {getCustomContentKindLabel(draft.kind)}
                    </span>
                    {draft.sync ? (
                      <span
                        className={[
                          'rounded-full px-1.5 py-0.5 text-[9px] uppercase tracking-[0.08em]',
                          selected
                            ? 'bg-surface/15 text-surface/75'
                            : getCloudSyncStatusClassName(draft.sync.status),
                        ].join(' ')}
                      >
                        {getCloudSyncStatusLabel(draft.sync.status)}
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>
          </div>
        </details>
      ) : null}

      <div
        aria-label="Content type"
        className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2"
      >
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Type</p>
        <div
          aria-label="Content type"
          className="grid grid-cols-3 gap-1 rounded-compact border border-line bg-soft p-0.5"
          role="group"
        >
          <KindButton
            active={input.kind === 'announcement'}
            icon={<Bell aria-hidden="true" size={14} />}
            label="Alert"
            onClick={() => handleKindChange('announcement')}
          />
          <KindButton
            active={input.kind === 'custom_text'}
            icon={<FileText aria-hidden="true" size={14} />}
            label="Text"
            onClick={() => handleKindChange('custom_text')}
          />
          <KindButton
            active={input.kind === 'lecture_note'}
            icon={<NotebookText aria-hidden="true" size={14} />}
            label="Note"
            onClick={() => handleKindChange('lecture_note')}
          />
        </div>
      </div>

      {input.kind === 'announcement' ? (
        <div
          aria-label="Announcement mode"
          className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2"
        >
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Mode</p>
          <div
            aria-label="Announcement mode"
            className="grid grid-cols-2 gap-1 rounded-compact border border-line bg-soft p-0.5"
            role="group"
          >
            <KindButton
              active={!isTimerMode}
              icon={<MessageSquareText aria-hidden="true" size={14} />}
              label="Text"
              onClick={() => handleAnnouncementModeChange('static_text')}
            />
            <KindButton
              active={isTimerMode}
              icon={<Timer aria-hidden="true" size={14} />}
              label="Timer"
              onClick={() => handleAnnouncementModeChange('manual_timer')}
            />
          </div>
        </div>
      ) : null}

      <label
        className="grid grid-cols-[56px_minmax(0,1fr)] items-center gap-2"
        title="Used as the saved template name."
      >
        <span className="text-sm font-semibold text-ink">Title</span>
        <input
          className="h-9 rounded-compact border border-line bg-surface px-3 text-base text-ink placeholder:text-muted/70 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
          onChange={(event) =>
            setInput((value) => ({ ...value, title: event.target.value }))
          }
          placeholder="Parking notice"
          value={input.title}
        />
        {fieldErrors.title ? (
          <span className="col-start-2 text-sm font-semibold text-red">
            {fieldErrors.title}
          </span>
        ) : null}
      </label>

      <div className="grid gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            className="text-sm font-semibold text-ink"
            htmlFor={
              isTimerMode ? 'custom-content-timer-label' : 'custom-content-primary-text'
            }
          >
            {isTimerMode ? 'Timer' : 'Text'}
          </label>
          <div className="flex flex-wrap justify-end gap-1.5">
            <Button onClick={clearDraft} size="sm" title="Clear draft" type="button">
              <RotateCcw aria-hidden="true" size={15} />
              Clear
            </Button>
            <Button onClick={() => void handleAction('add')} size="sm" type="button">
              <Plus aria-hidden="true" size={17} />
              Add to playlist
            </Button>
            <Button intent="success" size="sm" type="submit">
              <MessageSquareText aria-hidden="true" size={17} />
              Present
            </Button>
          </div>
        </div>
        {isTimerMode ? (
          <div className="grid gap-2">
            <label className="grid gap-1.5">
              <span className="text-sm font-semibold text-ink">Label</span>
              <input
                id="custom-content-timer-label"
                className="h-11 rounded-compact border border-line bg-surface px-3 text-base text-ink placeholder:text-muted/70 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
                onChange={(event) => updateTimerDraft({ label: event.target.value })}
                placeholder="Maghrib in:"
                value={timerDraft.label}
              />
              {fieldErrors.timerLabel ? (
                <span className="text-sm font-semibold text-red">
                  {fieldErrors.timerLabel}
                </span>
              ) : null}
            </label>
            <div
              aria-label="Timer duration"
              className="grid grid-cols-2 gap-2"
              role="group"
            >
              <TimerDurationInput
                ariaLabel="Timer hours"
                label="H"
                onChange={(value) => updateTimerDuration('hours', value)}
                value={timerDurationParts.hours}
              />
              <TimerDurationInput
                ariaLabel="Timer minutes"
                label="Min"
                onChange={(value) => updateTimerDuration('minutes', value)}
                value={timerDurationParts.minutes}
              />
            </div>
            {fieldErrors.timerDurationSeconds ? (
              <span className="text-sm font-semibold text-red">
                {fieldErrors.timerDurationSeconds}
              </span>
            ) : null}
            <label className="grid gap-1.5">
              <span className="text-sm font-semibold text-ink">Supporting text</span>
              <textarea
                className="min-h-12 resize-y rounded-compact border border-line bg-surface px-3 py-2 text-base text-ink placeholder:text-muted/70 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
                onChange={(event) =>
                  updateTimerDraft({ supportingText: event.target.value })
                }
                placeholder="Please prepare for salah."
                value={timerDraft.supportingText}
              />
              {fieldErrors.timerSupportingText ? (
                <span className="text-sm font-semibold text-red">
                  {fieldErrors.timerSupportingText}
                </span>
              ) : null}
            </label>
          </div>
        ) : (
          <>
            <textarea
              id="custom-content-primary-text"
              className="min-h-12 resize-y rounded-compact border border-line bg-surface px-3 py-2 text-base text-ink placeholder:text-muted/70 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
              onChange={(event) =>
                setInput((value) => ({
                  ...value,
                  primaryText: event.target.value,
                }))
              }
              placeholder="Mercedes CWWX 995 towing now"
              value={input.primaryText}
            />
            {fieldErrors.primaryText ? (
              <span className="text-sm font-semibold text-red">
                {fieldErrors.primaryText}
              </span>
            ) : null}
          </>
        )}
        {onSaveTemplate ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-compact border border-line bg-soft px-2 py-1.5">
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-ink">
                {loadedTemplate
                  ? `Quick start: ${loadedTemplate.title}`
                  : 'Save this draft as a quick start'}
              </p>
              <p className="text-[11px] font-semibold text-muted">
                {loadedTemplate?.builtIn
                  ? 'Built-in and locked. Save a copy to customize.'
                  : loadedTemplate
                    ? 'Saved locally. You can update or delete it.'
                    : 'Reusable announcements stay on this device for now.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              {loadedTemplate && !loadedTemplate.builtIn ? (
                <Button
                  onClick={() => saveTemplate('update')}
                  size="sm"
                  title="Update this saved quick start"
                  type="button"
                >
                  <Save aria-hidden="true" size={15} />
                  Update
                </Button>
              ) : null}
              <Button
                intent="quiet"
                onClick={() => saveTemplate('new')}
                size="sm"
                title={
                  loadedTemplate?.builtIn
                    ? 'Built-in quick starts cannot be edited directly. This saves your own copy.'
                    : 'Save this as a new quick start.'
                }
                type="button"
              >
                <Save aria-hidden="true" size={15} />
                {loadedTemplate ? 'Save copy' : 'Save'}
              </Button>
              {loadedTemplate && !loadedTemplate.builtIn && onDeleteTemplate ? (
                <Button
                  aria-label={`Delete ${loadedTemplate.title}`}
                  intent="quiet"
                  onClick={deleteLoadedTemplate}
                  size="icon"
                  title={`Delete ${loadedTemplate.title}`}
                  type="button"
                >
                  <Trash2 aria-hidden="true" size={15} />
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
        {loadedSavedContent ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-compact border border-line bg-soft px-2 py-1.5">
            <p className="min-w-0 truncate text-xs font-bold text-ink">
              Editing saved item: {loadedSavedContent.title}
            </p>
            <div className="flex flex-wrap justify-end gap-1.5">
              <Button onClick={() => void saveAsNewContent()} size="sm" type="button">
                <Save aria-hidden="true" size={15} />
                Save copy
              </Button>
              {onDeleteSavedContent ? (
                <Button
                  aria-label={`Delete ${loadedSavedContent.title}`}
                  intent="quiet"
                  onClick={() => void deleteLoadedSavedContent()}
                  size="icon"
                  title={`Delete ${loadedSavedContent.title}`}
                  type="button"
                >
                  <Trash2 aria-hidden="true" size={15} />
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
        {!canSaveContent ? (
          <p className="rounded-compact border border-line bg-soft px-2 py-1.5 text-xs font-semibold text-muted">
            {saveContentUnavailableMessage}
          </p>
        ) : null}
      </div>

      {statusMessage ? (
        <p
          className={[
            'rounded-compact border p-3 text-sm font-semibold',
            statusMessage.tone === 'error'
              ? 'border-red/30 bg-red/10 text-red'
              : 'border-blue/30 bg-blue/10 text-ink',
          ].join(' ')}
        >
          {statusMessage.text}
        </p>
      ) : null}

      <details className="group rounded-panel border border-line bg-surface p-2.5">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold text-ink">
          More options
          <ChevronDown
            aria-hidden="true"
            className="size-4 text-muted transition-transform group-open:rotate-180"
          />
        </summary>
        <div className="mt-3 grid gap-3">
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr]">
            <label className="grid gap-2">
              <span className="text-sm font-semibold text-ink">Language</span>
              <input
                className="h-11 rounded-compact border border-line bg-surface px-3 text-base text-ink focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
                onChange={(event) =>
                  setInput((value) => ({
                    ...value,
                    primaryLanguage: event.target.value,
                  }))
                }
                value={input.primaryLanguage}
              />
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-semibold text-ink">Layout</span>
              <select
                className="h-11 cursor-pointer rounded-compact border border-line bg-surface px-3 text-base font-semibold text-ink focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
                onChange={(event) =>
                  setInput((value) => ({
                    ...value,
                    preferredOutputLook: event.target.value as OutputLookKind,
                  }))
                }
                value={input.preferredOutputLook}
              >
                <option value="alert-banner">Alert banner</option>
                <option value="lower-third">Lower third</option>
                <option value="lower-third-left">Lower left</option>
                <option value="full">Full slide</option>
              </select>
            </label>
          </div>
        </div>
      </details>
    </form>
  )
}

function TimerDurationInput({
  ariaLabel,
  label,
  onChange,
  value,
}: {
  ariaLabel: string
  label: string
  onChange: (value: string) => void
  value: number
}) {
  return (
    <label className="grid min-w-0 gap-1.5">
      <span className="text-xs font-bold uppercase tracking-[0.1em] text-muted">
        {label}
      </span>
      <input
        aria-label={ariaLabel}
        className="h-11 min-w-0 rounded-compact border border-line bg-surface px-2 text-center text-base font-bold tabular-nums text-ink placeholder:text-muted/70 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
        inputMode="numeric"
        min={0}
        onChange={(event) => onChange(event.target.value)}
        type="number"
        value={value}
      />
    </label>
  )
}

function KindButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean
  icon: ReactNode
  label: string
  onClick: () => void
}) {
  return (
    <button
      aria-pressed={active}
      className={[
        'flex h-6 cursor-pointer items-center justify-center gap-1 rounded-compact border px-1.5 text-[11px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron',
        active
          ? 'border-ink bg-ink text-surface'
          : 'border-transparent text-muted hover:bg-surface hover:text-ink',
      ].join(' ')}
      onClick={onClick}
      type="button"
    >
      {icon}
      {label}
    </button>
  )
}

function getTimerDurationParts(durationSeconds: number): TimerDurationParts {
  const normalizedSeconds =
    Number.isFinite(durationSeconds) && durationSeconds > 0
      ? Math.floor(durationSeconds)
      : 0
  const normalizedMinutes = Math.ceil(normalizedSeconds / 60)

  return {
    hours: Math.floor(normalizedMinutes / 60),
    minutes: normalizedMinutes % 60,
  }
}

function getTimerDurationSeconds(parts: TimerDurationParts): number {
  return parts.hours * 3600 + parts.minutes * 60
}

function getActionStatusMessage(input: {
  action: SubmitAction
  canSaveContent: boolean
  loadedSavedContent: boolean
  saveContentUnavailableMessage: string
}): string {
  if (!input.canSaveContent) {
    return input.action === 'present'
      ? `Presented without saving. ${input.saveContentUnavailableMessage}`
      : `Added without saving. ${input.saveContentUnavailableMessage}`
  }

  if (input.action === 'present') {
    return input.loadedSavedContent ? 'Updated and presented.' : 'Saved and presented.'
  }

  return input.loadedSavedContent
    ? 'Updated and added to playlist.'
    : 'Saved and added to playlist.'
}

function getCustomContentKindLabel(kind: CustomContentKind): string {
  if (kind === 'announcement') {
    return 'Alert'
  }

  if (kind === 'lecture_note') {
    return 'Note'
  }

  return 'Text'
}
