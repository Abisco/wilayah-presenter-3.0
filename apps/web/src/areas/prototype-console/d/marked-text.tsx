import type { CSSProperties } from 'react'

import { splitSegments, type Mark, type MarkStyle } from './marks'

function styleOf(style: MarkStyle): CSSProperties | undefined {
  return style.color || style.bold || style.underline || style.italic
    ? {
        color: style.color,
        fontWeight: style.bold ? 700 : undefined,
        fontStyle: style.italic ? 'italic' : undefined,
        textDecoration: style.underline ? 'underline' : undefined,
      }
    : undefined
}

// Renders library text with colour ranges over it. The text itself is never changed.
export function MarkedText({
  text,
  marks,
  selection,
}: {
  text: string
  marks: readonly Mark[]
  selection?: { start: number; end: number } | null
}) {
  if (marks.length === 0 && !selection) {
    return <span data-off={0}>{text}</span>
  }

  return (
    <>
      {splitSegments(text, marks, selection).map((segment) => (
        <span
          key={segment.start}
          data-off={segment.start}
          data-selected={segment.selected ? '' : undefined}
          className={segment.selected ? 'rounded-sm bg-saffron/40' : undefined}
          style={styleOf(segment)}
        >
          {text.slice(segment.start, segment.end)}
        </span>
      ))}
    </>
  )
}
