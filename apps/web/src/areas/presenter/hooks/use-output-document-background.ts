import { useEffect } from 'react'

/** Paints the output document, restoring the operator page colours on unmount. */
export function useOutputDocumentBackground(color: string): void {
  useEffect(() => {
    const { documentElement, body } = document
    const previous = {
      html: documentElement.style.background,
      body: body.style.background,
    }

    documentElement.style.background = color
    body.style.background = color

    return () => {
      documentElement.style.background = previous.html
      body.style.background = previous.body
    }
  }, [color])
}
