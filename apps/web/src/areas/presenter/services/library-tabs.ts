import type { PresenterSearchProfile, PresenterSearchScope } from './presenter-search'

/** How the tab lists content when nothing is typed. The panel picks its body from this alone. */
export type LibraryBrowse =
  | { kind: 'quran' }
  | {
      kind: 'sequence'
      /** Which work label heads the list: the chapter for hadith, the work and its subtitle for duas. */
      heading: 'subtitle' | 'work-and-subtitle'
      /** Where the list opens until the operator has picked something from the tab. */
      startContentId: string
      /** Names the rows in the paging and error text, so each tab speaks of its own content. */
      labels: {
        item: string
        items: string
        /** What an end of the list is the end of, such as "chapter". */
        whole: string
      }
    }
  | { kind: 'notices' }

export interface LibraryTabLookup {
  browse: LibraryBrowse
  /** Said under "No results" when the tab knows why a search may find less than the operator expects. */
  emptySearchHint?: string
  /** Selected ids that start with one of these belong to the tab, so a pick elsewhere leaves it alone. */
  idPrefixes: readonly string[]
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

const maxShortcutTabs = 9

const libraryTabDefinitions = [
  {
    id: 'quran',
    label: 'Quran',
    lookup: {
      browse: { kind: 'quran' },
      idPrefixes: ['quran:'],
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
        heading: 'subtitle',
        kind: 'sequence',
        labels: { item: 'hadith', items: 'hadith', whole: 'chapter' },
        // No corpus listing API yet, so there is no collection or chapter picker: the list opens
        // at this local-corpus chapter until the operator picks a hadith. A picker would replace it.
        startContentId: 'hadith:thaqalayn:al-kafi:volume:1:book:2:chapter:1:hadith:1',
      },
      idPrefixes: ['hadith:'],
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
    id: 'duas',
    label: 'Duas',
    lookup: {
      browse: {
        heading: 'work-and-subtitle',
        kind: 'sequence',
        labels: { item: 'line', items: 'lines', whole: 'dua or ziyarat' },
        // The console bundles only Ziyarat Ashura. Every other dua and ziyarat comes from the
        // cloud corpus, which has no listing call, so it is reached by search and the list then
        // follows the pick.
        startContentId: 'ziyarat:ashura:passage:001',
      },
      emptySearchHint:
        'The console holds Ziyarat Ashura. Other duas, such as Kumayl, come from the online library, which is not reachable now or does not have them.',
      idPrefixes: ['dua:', 'ziyarat:'],
      quranReferenceHint: true,
      scope: 'duas',
      search: {
        corpusWorkKinds: ['dua', 'ziyarat'],
        kinds: { only: ['dua', 'ziyarat'] },
        searchLocal: false,
        searchQuran: false,
      },
      searchLabel: 'Search duas and ziyarat',
      searchPlaceholder: 'Ashura or a phrase',
    },
  },
  {
    id: 'notices',
    label: 'Notices',
    lookup: {
      browse: { kind: 'notices' },
      idPrefixes: [
        'announcement:',
        'custom_text:',
        'lecture_note:',
        'temporary:announcement:',
        'temporary:custom_text:',
        'temporary:lecture_note:',
      ],
      quranReferenceHint: true,
      scope: 'notices',
      search: {
        corpusWorkKinds: null,
        kinds: { only: ['announcement', 'custom_text', 'lecture_note'] },
        searchLocal: true,
        searchQuran: false,
      },
      searchLabel: 'Search saved notices',
      searchPlaceholder: 'Parking, Maghrib or a phrase',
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
