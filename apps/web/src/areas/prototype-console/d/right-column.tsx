import { useEffect, useRef, useState } from 'react'

import { DisplayPanel, MoreOptionsPanel } from './display-panel'
import type { ModelD } from './model'
import { QueuePanel } from './queue-panel'

export function RightColumn({ model }: { model: ModelD }) {
  const [more, setMore] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  const returning = useRef(false)

  function back() {
    returning.current = true
    setMore(false)
  }

  useEffect(() => {
    if (!more && returning.current) {
      returning.current = false
      opener.current?.focus()
    }
  }, [more])

  useEffect(() => {
    if (!more) {
      return
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        back()
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [more])

  return more ? (
    <MoreOptionsPanel model={model} onBack={back} />
  ) : (
    <>
      <DisplayPanel model={model} onMore={() => setMore(true)} openerRef={opener} />
      <div className="flex min-h-48 flex-1 flex-col [&>section]:flex-1">
        <QueuePanel model={model} />
      </div>
    </>
  )
}
