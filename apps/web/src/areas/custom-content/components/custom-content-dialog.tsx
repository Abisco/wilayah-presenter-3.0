import { useId, useState } from 'react'
import type { ReactNode } from 'react'

import type { ContentItem, OutputLookKind } from '@wilayah/domain'
import { Button } from '@wilayah/ui/components'
import {
  Bell,
  FileText,
  MessageSquareText,
  NotebookText,
  Plus,
  Save,
  X,
} from 'lucide-react'

import {
  CustomContentTemplateValidationError,
  CustomContentValidationError,
  cloneCustomContentTemplateInput,
} from '../services'
import type {
  CustomContentDraftFieldErrors,
  CustomContentDraftInput,
  CustomContentKind,
  CustomContentTemplate,
  CustomContentTemplateInput,
} from '../services'

export interface CustomContentDialogProps {
  onAddToPlaylist: (item: ContentItem, preferredOutputLook: OutputLookKind) => void
  onClose: () => void
  onPresentNow: (item: ContentItem, preferredOutputLook: OutputLookKind) => void
  onSave: (input: CustomContentDraftInput) => ContentItem
  onSaveTemplate?: (input: CustomContentTemplateInput) => CustomContentTemplate
  open: boolean
  templates?: readonly CustomContentTemplate[]
}

type SubmitAction = 'present' | 'add'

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

export function CustomContentDialog({
  onAddToPlaylist,
  onClose,
  onPresentNow,
  onSave,
  onSaveTemplate,
  open,
  templates = [],
}: CustomContentDialogProps) {
  const titleId = useId()
  const [input, setInput] = useState<CustomContentDraftInput>(initialInput)
  const [fieldErrors, setFieldErrors] = useState<CustomContentDraftFieldErrors>({})
  const [statusMessage, setStatusMessage] = useState('')

  if (!open) {
    return null
  }

  function handleKindChange(kind: CustomContentKind): void {
    setInput((value) => ({
      ...value,
      kind,
      preferredOutputLook:
        kind === 'announcement' ? 'alert-banner' : value.preferredOutputLook,
    }))
  }

  function applyTemplate(template: CustomContentTemplate): void {
    setInput(cloneCustomContentTemplateInput(template.input))
    setFieldErrors({})
    setStatusMessage(`${template.title} loaded. Edit before presenting.`)
  }

  function saveTemplate(): void {
    if (!onSaveTemplate) {
      return
    }

    setFieldErrors({})
    setStatusMessage('')

    try {
      const template = onSaveTemplate({
        title: input.title || input.primaryText.slice(0, 48),
        input,
      })

      setStatusMessage(`${template.title} saved as a local template.`)
    } catch (error) {
      if (error instanceof CustomContentValidationError) {
        setFieldErrors(error.fieldErrors)
        setStatusMessage('Check the highlighted fields.')
        return
      }

      if (error instanceof CustomContentTemplateValidationError) {
        setStatusMessage(error.message)
        return
      }

      setStatusMessage('Could not save this template.')
    }
  }

  function handleAction(action: SubmitAction): void {
    setFieldErrors({})
    setStatusMessage('')

    try {
      const item = onSave(input)

      if (action === 'present') {
        onPresentNow(item, input.preferredOutputLook)
      } else {
        onAddToPlaylist(item, input.preferredOutputLook)
      }

      setInput(initialInput)
      onClose()
    } catch (error) {
      if (error instanceof CustomContentValidationError) {
        setFieldErrors(error.fieldErrors)
        setStatusMessage('Check the highlighted fields.')
        return
      }

      setStatusMessage('Could not save this item. Presenting is unaffected.')
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-ink/45 p-4 backdrop-blur-[2px]"
      role="presentation"
    >
      <section
        aria-labelledby={titleId}
        aria-modal="true"
        className="flex max-h-[min(760px,calc(100svh-32px))] w-full max-w-[640px] flex-col overflow-hidden rounded-panel border border-line bg-surface p-4 text-ink shadow-2xl sm:p-5"
        role="dialog"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
              Create
            </p>
            <h2 className="mt-1 text-xl font-bold" id={titleId}>
              Custom text
            </h2>
          </div>
          <Button aria-label="Close custom text" onClick={onClose} size="icon">
            <X aria-hidden="true" size={18} />
          </Button>
        </div>

        <form
          className="mt-5 flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => {
            event.preventDefault()
            handleAction('present')
          }}
        >
          <div className="grid min-h-0 gap-4 overflow-y-auto pr-1">
            {templates.length > 0 ? (
              <section className="grid gap-2" aria-label="Announcement templates">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-ink">Templates</h3>
                  <span className="text-xs font-semibold text-muted">Editable</span>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {templates.map((template) => (
                    <button
                      className="shrink-0 cursor-pointer rounded-compact border border-line bg-soft px-3 py-2 text-sm font-semibold text-ink transition-colors hover:border-saffron hover:bg-saffron/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron"
                      key={template.id}
                      onClick={() => applyTemplate(template)}
                      title={`Use ${template.title} template`}
                      type="button"
                    >
                      {template.title}
                    </button>
                  ))}
                </div>
              </section>
            ) : null}

            <fieldset className="grid gap-2">
              <legend className="text-sm font-semibold text-ink">Type</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                <KindButton
                  active={input.kind === 'announcement'}
                  icon={<Bell aria-hidden="true" size={17} />}
                  label="Alert"
                  onClick={() => handleKindChange('announcement')}
                />
                <KindButton
                  active={input.kind === 'custom_text'}
                  icon={<FileText aria-hidden="true" size={17} />}
                  label="Text"
                  onClick={() => handleKindChange('custom_text')}
                />
                <KindButton
                  active={input.kind === 'lecture_note'}
                  icon={<NotebookText aria-hidden="true" size={17} />}
                  label="Note"
                  onClick={() => handleKindChange('lecture_note')}
                />
              </div>
            </fieldset>

            <label className="grid gap-2">
              <span className="text-sm font-semibold text-ink">
                Title <span className="text-muted">(optional)</span>
              </span>
              <input
                className="h-11 rounded-compact border border-line bg-surface px-3 text-base text-ink placeholder:text-muted/70 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
                onChange={(event) =>
                  setInput((value) => ({ ...value, title: event.target.value }))
                }
                placeholder="Parking notice"
                value={input.title}
              />
              {fieldErrors.title ? (
                <span className="text-sm font-semibold text-red">
                  {fieldErrors.title}
                </span>
              ) : null}
            </label>

            <label className="grid gap-2">
              <span className="text-sm font-semibold text-ink">Text</span>
              <textarea
                className="min-h-28 resize-y rounded-compact border border-line bg-surface px-3 py-2 text-base text-ink placeholder:text-muted/70 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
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
            </label>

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

            {statusMessage ? (
              <p className="rounded-compact border border-red/30 bg-red/10 p-3 text-sm font-semibold text-red">
                {statusMessage}
              </p>
            ) : null}
          </div>

          <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-line pt-3">
            <Button onClick={onClose}>Close</Button>
            <Button onClick={() => handleAction('add')} type="button">
              <Plus aria-hidden="true" size={17} />
              Add
            </Button>
            {onSaveTemplate ? (
              <Button onClick={saveTemplate} type="button">
                <Save aria-hidden="true" size={17} />
                Save template
              </Button>
            ) : null}
            <Button intent="success" type="submit">
              <MessageSquareText aria-hidden="true" size={17} />
              Present
            </Button>
          </div>
        </form>
      </section>
    </div>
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
        'flex h-11 cursor-pointer items-center justify-center gap-2 rounded-compact border px-3 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron',
        active
          ? 'border-ink bg-ink text-surface'
          : 'border-line bg-surface text-ink hover:border-saffron hover:bg-soft',
      ].join(' ')}
      onClick={onClick}
      type="button"
    >
      {icon}
      {label}
    </button>
  )
}
