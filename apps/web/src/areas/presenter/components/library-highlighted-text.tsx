import { splitTextByQuery } from '../services'

export function LibraryHighlightedText({ query, text }: { query: string; text: string }) {
  return (
    <>
      {splitTextByQuery(text, query).map((part, index) =>
        part.highlighted ? (
          <mark
            className="rounded-[3px] bg-saffron/25 px-0.5 font-bold text-ink"
            key={`${part.text}:${index}`}
          >
            {part.text}
          </mark>
        ) : (
          <span key={`${part.text}:${index}`}>{part.text}</span>
        ),
      )}
    </>
  )
}
