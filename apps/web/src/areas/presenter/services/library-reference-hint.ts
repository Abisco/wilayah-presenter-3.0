import { parseQuranVerseSearchTerm } from './phase-one-content'

/** Whether the box holds a verse reference such as 2:255, which only the Quran tab answers. */
export function looksLikeQuranReference(term: string): boolean {
  return parseQuranVerseSearchTerm(term.trim()) !== null
}
