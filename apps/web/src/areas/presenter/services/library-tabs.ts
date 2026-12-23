import type { PresenterSearchScope } from './presenter-search'

export type LibraryTabId = 'quran' | 'hadith' | 'more'

/** How the tab lists content when nothing is typed. The panel picks its body from this alone. */
export type LibraryBrowse =
  | { kind: 'quran' }
  | {
      kind: 'sequence'
      /** Selected ids that start with this belong to the tab, so a pick elsewhere leaves it alone. */
      idPrefix: string
      /** Where the list opens until the operator has picked something from the tab. */
      startContentId: string
      /** Names what the rows are, such as "hadith", in the paging and error text. */
      itemLabel: string
    }
  | { kind: 'search-only'; hint: string }

export interface LibraryTabLookup {
  browse: LibraryBrowse
  /** A reference such as 2:255 typed here points the operator to the Quran tab. */
  quranReferenceHint: boolean
  scope: PresenterSearchScope
  searchLabel: string
  searchPlaceholder: string
}

export interface LibraryTab {
  id: LibraryTabId
  label: string
  lookup: LibraryTabLookup
  /** Alt plus this digit. Only the first nine tabs get one. */
  shortcut: number | null
}

type LibraryTabDefinition = Omit<LibraryTab, 'shortcut'>

const maxShortcutTabs = 9

// "more" keeps duas, ziyarat, notices and created text reachable until #233 gives them tabs.
const libraryTabDefinitions: readonly LibraryTabDefinition[] = [
  {
    id: 'quran',
    label: 'Quran',
    lookup: {
      browse: { kind: 'quran' },
      quranReferenceHint: false,
      scope: 'quran',
      searchLabel: 'Search Quran',
      searchPlaceholder: '2:255, Baqarah or a phrase',
    },
  },
  {
    id: 'hadith',
    label: 'Hadith',
    lookup: {
      browse: {
        idPrefix: 'hadith:',
        itemLabel: 'hadith',
        kind: 'sequence',
        startContentId: 'hadith:thaqalayn:al-kafi:volume:1:book:2:chapter:1:hadith:1',
      },
      quranReferenceHint: true,
      scope: 'hadith',
      searchLabel: 'Search hadith',
      searchPlaceholder: 'Al-Kafi, knowledge or a phrase',
    },
  },
  {
    id: 'more',
    label: 'More',
    lookup: {
      browse: {
        hint: 'Search duas, ziyarat, notices and your own text.',
        kind: 'search-only',
      },
      quranReferenceHint: true,
      scope: 'more',
      searchLabel: 'Search duas, ziyarat and more',
      searchPlaceholder: 'Kumayl, Ashura or a phrase',
    },
  },
]

export const libraryTabs: readonly LibraryTab[] = libraryTabDefinitions.map(
  (tab, index) => ({
    ...tab,
    shortcut: index < maxShortcutTabs ? index + 1 : null,
  }),
)

export function getLibraryTab(id: LibraryTabId): LibraryTab {
  return libraryTabs.find((tab) => tab.id === id) ?? libraryTabs[0]!
}

/** The tab Alt plus this digit opens, if the registry has one. */
export function getLibraryTabForShortcut(
  digit: number,
  tabs: readonly LibraryTab[] = libraryTabs,
): LibraryTab | null {
  return tabs.find((tab) => tab.shortcut === digit) ?? null
}
