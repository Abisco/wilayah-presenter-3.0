import { useCallback, useEffect, useRef, useState } from 'react'

export type RightPanel = 'display' | 'more' | 'highlight'

// One panel is open in the right column at a time. Esc or Back returns to Display and gives focus back to the opener.
export function usePanel() {
  const [panel, setPanel] = useState<RightPanel>('display')
  const opener = useRef<HTMLElement | null>(null)

  const open = useCallback((next: RightPanel) => {
    opener.current = document.activeElement as HTMLElement | null
    setPanel(next)
  }, [])
  const back = useCallback(() => setPanel('display'), [])

  useEffect(() => {
    if (panel === 'display' && opener.current) {
      if (opener.current.isConnected) opener.current.focus()
      opener.current = null
    }
  }, [panel])

  useEffect(() => {
    if (panel === 'display') {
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
  }, [back, panel])

  return { panel, open, back }
}
