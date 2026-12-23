export interface CustomContentStatusMessage {
  text: string
  tone: 'error' | 'info'
}

/** The answer to the last action, right under Present now so it is seen where the operator is looking. */
export function CustomContentStatus({
  message,
}: {
  message: CustomContentStatusMessage | null
}) {
  if (!message) {
    return null
  }

  return (
    <p
      aria-live={message.tone === 'error' ? 'assertive' : 'polite'}
      className={[
        'rounded-compact border p-2 text-sm font-semibold',
        message.tone === 'error'
          ? 'border-red/30 bg-red/10 text-red'
          : 'border-blue/30 bg-blue/10 text-ink',
      ].join(' ')}
      role={message.tone === 'error' ? 'alert' : 'status'}
    >
      {message.text}
    </p>
  )
}

export function CustomContentRestoredNote({ sent }: { sent: boolean }) {
  return (
    <p
      className="rounded-compact bg-saffron/10 px-2 py-1 text-xs font-semibold text-ink"
      data-custom-content-restored="true"
      role="status"
    >
      {sent
        ? 'Restored your last draft, which was already presented or queued. Nothing is on air until you press Present now.'
        : 'Restored your unsent draft. Nothing is on air until you press Present now.'}
    </p>
  )
}
