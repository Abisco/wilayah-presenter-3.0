import { corpusWorkKinds } from '@wilayah/domain'

import type { PresenterSearchProfile, PresenterSearchScope } from './presenter-search'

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
  /** What the tab's search looks at, so the search code needs no list of tabs. */
  search: PresenterSearchProfile
  searchLabel: string
  searchPlaceholder: string
}

interface LibraryTabDefinition {
  id: string
  label: string
  lookup: LibraryTabLookup
}

export interface LibraryTab extends LibraryTabDefinition {
  id: LibraryTabId
  /** Alt plus this digit. Only the first nine tabs get one. */
  shortcut: number | null
}

const moreWorkKinds = corpusWorkKinds.filter(
  (kind) => kind !== 'quran' && kind !== 'hadith',
)

const maxShortcutTabs = 9

// "more" keeps duas and ziyarat reachable until #233 gives them a tab; notices arrive there too.
const libraryTabDefinitions = [
  {
    id: 'quran',
    label: 'Quran',
    lookup: {
      browse: { kind: 'quran' },
      quranReferenceHint: false,
      scope: 'quran',
      search: {
        corpusWorkKinds: null,
        kinds: { only: ['quran_verse'] },
        searchLocal: false,
        searchQuran: true,
      },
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
        // No corpus listing API yet, so there is no collection or chapter picker: the list opens
        // at this local-corpus chapter until the operator picks a hadith. A picker would replace it.
        startContentId: 'hadith:thaqalayn:al-kafi:volume:1:book:2:chapter:1:hadith:1',
      },
      quranReferenceHint: true,
      scope: 'hadith',
      search: {
        corpusWorkKinds: ['hadith'],
        kinds: { only: ['hadith'] },
        searchLocal: false,
        searchQuran: false,
      },
      searchLabel: 'Search hadith',
      searchPlaceholder: 'Al-Kafi, knowledge or a phrase',
    },
  },
  {
    id: 'more',
    label: 'More',
    lookup: {
      browse: {
        hint: 'Search duas and ziyarat.',
        kind: 'search-only',
      },
      quranReferenceHint: true,
      scope: 'more',
      search: {
        corpusWorkKinds: moreWorkKinds,
        kinds: { except: ['quran_verse', 'hadith'] },
        searchLocal: true,
        searchQuran: false,
      },
      searchLabel: 'Search duas and ziyarat',
      searchPlaceholder: 'Kumayl, Ashura or a phrase',
    },
  },
] as const satisfies readonly LibraryTabDefinition[]

/** The ids come from the registry itself, so a tab is added in one place. */
export type LibraryTabId = (typeof libraryTabDefinitions)[number]['id']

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
