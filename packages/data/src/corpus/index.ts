import { canAccessCorpusWork } from '@wilayah/domain'
import type { CorpusAccessContext, CorpusWork } from '@wilayah/domain'

export type {
  CorpusMatchedField,
  CorpusRepository,
  CorpusSearchQuery,
  CorpusSearchResult,
  CorpusSourceSummary,
} from './corpus-repository'
export {
  createQuranCorpusRepository,
  defaultQuranCorpusAccess,
  quranVerseToCorpusItem,
} from './quran-corpus-repository'
export {
  createCompositeCorpusRepository,
  createInMemoryCorpusRepository,
  defaultCorpusSearchRankingPolicy,
  normalizeCorpusSearchText,
  rankCorpusSearchResults,
} from './corpus-search'
export type { CorpusSearchRankingPolicy } from './corpus-search'
export {
  corpusDataOrigins,
  corpusManifestStatuses,
  corpusSyncStatuses,
  currentCorpusManifestSchemaVersion,
  evaluateCorpusManifest,
  parseCorpusManifest,
  readCorpusManifest,
} from './corpus-manifest'
export type {
  CorpusDataOrigin,
  CorpusManifest,
  CorpusManifestCoverageEntry,
  CorpusManifestEvaluation,
  CorpusManifestEvaluationOptions,
  CorpusManifestParseResult,
  CorpusManifestStatus,
  CorpusSyncStatus,
} from './corpus-manifest'
export {
  createBackendPreferredCorpusRepository,
  createCacheFirstCorpusRepository,
  createInMemoryCorpusCacheRepository,
} from './corpus-cache-repository'
export type {
  CorpusCacheRepository,
  CorpusCacheSnapshot,
  CreateBackendPreferredCorpusRepositoryInput,
  CreateCacheFirstCorpusRepositoryInput,
  CreateInMemoryCorpusCacheRepositoryInput,
} from './corpus-cache-repository'
export {
  createCorpusApiSearchResponse,
  createCorpusApiSourcesResponse,
  serializeCorpusContentItem,
  serializeCorpusPassage,
  serializeCorpusSearchResult,
  serializeCorpusWork,
} from './corpus-api-contract'
export type {
  CorpusApiContentItemResponse,
  CorpusApiHierarchyNodeResponse,
  CorpusApiLineResponse,
  CorpusApiPassageResponse,
  CorpusApiPresentationHintsResponse,
  CorpusApiSearchResponse,
  CorpusApiSearchResultResponse,
  CorpusApiSourceResponse,
  CorpusApiSourcesResponse,
  CorpusApiTagResponse,
  CorpusApiTranslationResponse,
  CorpusApiWorkResponse,
} from './corpus-api-contract'
export {
  createAlKafiHadithFixture,
  createAlKafiKnowledgeChapterFixtures,
  createDuaAhadFixtures,
  createDuaJawshanKabeerFixtures,
  createDuaKumaylFixtures,
  createDuaMujeerFixtures,
  createDuaNudbaFixtures,
  createDuaTawassulFixtures,
  createReviewedDuaZiyaratFixtures,
  createTwelfthImamDuaFixtures,
  createZiyaratAleYasinFixtures,
  createZiyaratAshuraFixture,
  createZiyaratAshuraFixtures,
  createZiyaratJamiahKabeeraFixtures,
  duasOrgKumaylSource,
  duasOrgLicenseNotice,
} from './fixtures'

export function filterVisibleCorpusWorks(
  works: readonly CorpusWork[],
  access: CorpusAccessContext,
): readonly CorpusWork[] {
  return works.filter((work) => canAccessCorpusWork(work, access))
}
