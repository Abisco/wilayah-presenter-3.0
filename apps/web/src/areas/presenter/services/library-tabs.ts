import type { PresenterSearchScope } from './presenter-search'

export type LibraryTabId = 'quran' | 'other'

export interface LibraryTab {
  emptyHint: string
  id: LibraryTabId
  label: string
  searchLabel: string
  searchPlaceholder: string
  scope: PresenterSearchScope
}

// "other" keeps hadith, duas, ziyarat and created text reachable until they get tabs of their own.
export const libraryTabs: readonly LibraryTab[] = [
  {
    emptyHint: '',
    id: 'quran',
    label: 'Quran',
    scope: 'quran',
    searchLabel: 'Search Quran',
    searchPlaceholder: '2:255, Baqarah or a phrase',
  },
  {
    emptyHint: 'Search hadith, duas, ziyarat and your own text.',
    id: 'other',
    label: 'Hadith, duas & more',
    scope: 'other',
    searchLabel: 'Search hadith, duas and more',
    searchPlaceholder: 'Kumayl, Ashura, Al-Kafi or a phrase',
  },
]

export function getLibraryTab(id: LibraryTabId): LibraryTab {
  return libraryTabs.find((tab) => tab.id === id) ?? libraryTabs[0]!
}
