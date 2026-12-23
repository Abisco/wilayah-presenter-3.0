export interface QueryTextPart {
  highlighted: boolean
  text: string
}

export function splitTextByQuery(text: string, query: string): QueryTextPart[] {
  const needle = query.trim().toLocaleLowerCase()

  if (!needle) {
    return [{ highlighted: false, text }]
  }

  const haystack = text.toLocaleLowerCase()
  const parts: QueryTextPart[] = []
  let cursor = 0
  let matchIndex = haystack.indexOf(needle)

  while (matchIndex !== -1) {
    if (matchIndex > cursor) {
      parts.push({ highlighted: false, text: text.slice(cursor, matchIndex) })
    }

    const endIndex = matchIndex + needle.length
    parts.push({ highlighted: true, text: text.slice(matchIndex, endIndex) })
    cursor = endIndex
    matchIndex = haystack.indexOf(needle, cursor)
  }

  if (cursor < text.length) {
    parts.push({ highlighted: false, text: text.slice(cursor) })
  }

  return parts.length ? parts : [{ highlighted: false, text }]
}
