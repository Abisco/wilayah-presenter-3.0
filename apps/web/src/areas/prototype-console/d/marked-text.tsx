import { splitSegments, type Mark } from './marks'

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
          className={segment.selected ? 'rounded-sm bg-saffron/40 underline' : undefined}
          style={segment.color ? { color: segment.color } : undefined}
        >
          {text.slice(segment.start, segment.end)}
        </span>
      ))}
    </>
  )
}
