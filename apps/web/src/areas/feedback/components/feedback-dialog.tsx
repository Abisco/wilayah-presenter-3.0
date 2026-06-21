import { useId, useState } from 'react'
import type { FormEvent, MouseEvent } from 'react'

import { Button } from '@wilayah/ui/components'
import { Bug, Lightbulb, MessageSquareText, X } from 'lucide-react'

import { FeedbackValidationError } from '../services'
import type {
  FeedbackAppContext,
  FeedbackFieldErrors,
  FeedbackReportInput,
  FeedbackReportKind,
  FeedbackService,
} from '../services'

export interface FeedbackDialogProps {
  createContext: () => FeedbackAppContext
  feedbackService: FeedbackService
  onClose: () => void
  open: boolean
}

type SubmissionState =
  | { status: 'idle'; message: string }
  | { status: 'submitting'; message: string }
  | { status: 'success'; message: string }
  | { status: 'error'; message: string }

const initialInput: FeedbackReportInput = {
  kind: 'bug',
  message: '',
  contact: '',
  reproductionSteps: '',
}

export function FeedbackDialog({
  createContext,
  feedbackService,
  onClose,
  open,
}: FeedbackDialogProps) {
  const titleId = useId()
  const [input, setInput] = useState<FeedbackReportInput>(initialInput)
  const [fieldErrors, setFieldErrors] = useState<FeedbackFieldErrors>({})
  const [submissionState, setSubmissionState] = useState<SubmissionState>({
    status: 'idle',
    message: '',
  })

  if (!open) {
    return null
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setFieldErrors({})
    setSubmissionState({ status: 'submitting', message: 'Saving report...' })

    try {
      const result = await feedbackService.submit(input, createContext())

      setInput(initialInput)
      setSubmissionState({
        status: 'success',
        message: `${result.receipt.note} Report ${result.report.id} is ready for review.`,
      })
    } catch (error) {
      if (error instanceof FeedbackValidationError) {
        setFieldErrors(error.fieldErrors)
        setSubmissionState({
          status: 'error',
          message: 'Check the highlighted fields.',
        })
        return
      }

      setSubmissionState({
        status: 'error',
        message: 'Could not save the report. Presenting is unaffected.',
      })
    }
  }

  function handleOverlayMouseDown(event: MouseEvent<HTMLDivElement>): void {
    if (event.target === event.currentTarget) {
      onClose()
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-ink/45 p-4 backdrop-blur-[2px]"
      onMouseDown={handleOverlayMouseDown}
      role="presentation"
    >
      <section
        aria-labelledby={titleId}
        aria-modal="true"
        className="max-h-[min(720px,calc(100svh-32px))] w-full max-w-[620px] overflow-y-auto rounded-panel border border-line bg-surface p-4 text-ink shadow-2xl sm:p-5"
        role="dialog"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
              Beta feedback
            </p>
            <h2 className="mt-1 text-xl font-bold" id={titleId}>
              Report something
            </h2>
          </div>
          <Button aria-label="Close feedback" onClick={onClose} size="icon">
            <X aria-hidden="true" size={18} />
          </Button>
        </div>

        <form
          className="mt-5 grid gap-4"
          onSubmit={(event) => {
            void handleSubmit(event)
          }}
        >
          <fieldset className="grid gap-2">
            <legend className="text-sm font-semibold text-ink">Type</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              <FeedbackKindButton
                active={input.kind === 'bug'}
                icon={<Bug aria-hidden="true" size={17} />}
                label="Bug"
                onClick={() => setInput((value) => ({ ...value, kind: 'bug' }))}
              />
              <FeedbackKindButton
                active={input.kind === 'feedback'}
                icon={<Lightbulb aria-hidden="true" size={17} />}
                label="Feedback"
                onClick={() => setInput((value) => ({ ...value, kind: 'feedback' }))}
              />
            </div>
          </fieldset>

          <label className="grid gap-2">
            <span className="text-sm font-semibold text-ink">
              {input.kind === 'bug' ? 'What broke?' : 'What should improve?'}
            </span>
            <textarea
              className="min-h-28 resize-y rounded-compact border border-line bg-surface px-3 py-2 text-base text-ink placeholder:text-muted/70 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
              onChange={(event) =>
                setInput((value) => ({ ...value, message: event.target.value }))
              }
              placeholder={
                input.kind === 'bug'
                  ? 'Example: Lower third text clipped after switching layouts.'
                  : 'Example: It would help to pin common duas near search.'
              }
              value={input.message}
            />
            {fieldErrors.message ? (
              <span className="text-sm font-semibold text-red">
                {fieldErrors.message}
              </span>
            ) : null}
          </label>

          <label className="grid gap-2">
            <span className="text-sm font-semibold text-ink">
              Steps or context <span className="text-muted">(optional)</span>
            </span>
            <textarea
              className="min-h-20 resize-y rounded-compact border border-line bg-surface px-3 py-2 text-base text-ink placeholder:text-muted/70 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
              onChange={(event) =>
                setInput((value) => ({
                  ...value,
                  reproductionSteps: event.target.value,
                }))
              }
              placeholder="Search term, layout, browser, or what you clicked."
              value={input.reproductionSteps}
            />
            {fieldErrors.reproductionSteps ? (
              <span className="text-sm font-semibold text-red">
                {fieldErrors.reproductionSteps}
              </span>
            ) : null}
          </label>

          <label className="grid gap-2">
            <span className="text-sm font-semibold text-ink">
              Contact <span className="text-muted">(optional)</span>
            </span>
            <input
              className="h-11 rounded-compact border border-line bg-surface px-3 text-base text-ink placeholder:text-muted/70 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
              onChange={(event) =>
                setInput((value) => ({ ...value, contact: event.target.value }))
              }
              placeholder="Email, phone, or name"
              value={input.contact}
            />
            {fieldErrors.contact ? (
              <span className="text-sm font-semibold text-red">
                {fieldErrors.contact}
              </span>
            ) : null}
          </label>

          <div className="rounded-compact border border-line bg-soft p-3 text-sm text-muted">
            Saved reports include route, browser, viewport, mode, and output layout.
            Religious or presentation text is not attached automatically.
          </div>

          {submissionState.message ? (
            <p
              className={[
                'rounded-compact border p-3 text-sm font-semibold',
                submissionState.status === 'success'
                  ? 'border-green/30 bg-green/10 text-green'
                  : submissionState.status === 'error'
                    ? 'border-red/30 bg-red/10 text-red'
                    : 'border-line bg-soft text-muted',
              ].join(' ')}
            >
              {submissionState.message}
            </p>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2">
            <Button onClick={onClose}>Close</Button>
            <Button
              disabled={submissionState.status === 'submitting'}
              intent="primary"
              type="submit"
            >
              <MessageSquareText aria-hidden="true" size={17} />
              {submissionState.status === 'submitting' ? 'Saving' : 'Submit'}
            </Button>
          </div>
        </form>
      </section>
    </div>
  )
}

function FeedbackKindButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean
  icon: React.ReactNode
  label: FeedbackReportKind extends string ? string : never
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
