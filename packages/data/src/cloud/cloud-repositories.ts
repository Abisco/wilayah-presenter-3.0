import type { ContentKind, OutputLookKind } from '@wilayah/domain'
import type { CorpusContentItem } from '@wilayah/domain'

import type {
  CorpusSearchQuery,
  CorpusSearchResult,
  CorpusSourceSummary,
} from '../corpus'
import type { CorpusSyncStatus } from '../corpus/corpus-manifest'
export { corpusSyncStatuses as cloudRecordSyncStatuses } from '../corpus/corpus-manifest'
export type { CorpusSyncStatus as CloudRecordSyncStatus } from '../corpus/corpus-manifest'

export interface CloudRecordSyncMetadata {
  status: CorpusSyncStatus
  syncedAt?: string
  errorMessage?: string
}

export interface CloudAuthUser {
  id: string
  email?: string
}

export interface CloudAuthSession {
  user: CloudAuthUser
  accessToken: string
  expiresAt?: number
}

export interface MagicLinkSignInInput {
  email: string
  redirectTo?: string
}

export interface CloudAuthSubscription {
  unsubscribe(): void
}

export interface CloudAuthRepository {
  getSession(): Promise<CloudAuthSession | null>
  sendMagicLink(input: MagicLinkSignInInput): Promise<void>
  signOut(): Promise<void>
  onSessionChange(
    listener: (session: CloudAuthSession | null) => void,
  ): CloudAuthSubscription
}

export interface UserOwnedCloudRecord {
  id: string
  userId: string
  createdAt: string
  updatedAt: string
}

export type CloudAnnouncementKind = Extract<
  ContentKind,
  'announcement' | 'custom_text' | 'lecture_note'
>

export type CloudAnnouncementContentMode = 'static_text' | 'manual_timer'

export interface CloudAnnouncementManualTimerDraft {
  label: string
  durationSeconds: number
  supportingText: string
}

export interface CloudAnnouncementRecord extends UserOwnedCloudRecord {
  kind: CloudAnnouncementKind
  contentMode: CloudAnnouncementContentMode
  title: string
  primaryText: string
  primaryLanguage: string
  translationText: string
  translationLanguage: string
  transliterationText: string
  transliterationLanguage: string
  preferredOutputLook: OutputLookKind
  timer?: CloudAnnouncementManualTimerDraft
}

export type CloudRecitationKind = Extract<
  ContentKind,
  'noha' | 'matam' | 'marshiya' | 'qasida'
>

export interface CloudRecitationSetRecord extends UserOwnedCloudRecord {
  kind: CloudRecitationKind
  title: string
  rawText: string
  parsedDeckJson: unknown
  language: string
  transliterationLanguage: string
  translationLanguage: string
  preferredOutputLook: OutputLookKind
  themeId: string
  tags: readonly string[]
}

export const cloudPlaylistTargetKinds = [
  'corpus_item',
  'saved_announcement',
  'saved_recitation_slide',
] as const

export type CloudPlaylistTargetKind = (typeof cloudPlaylistTargetKinds)[number]

export interface CloudPlaylistEntryTarget {
  kind: CloudPlaylistTargetKind
  contentId: string
  contentKind: ContentKind
}

export interface CloudPlaylistEntryRecord {
  id: string
  position: number
  title: string
  target: CloudPlaylistEntryTarget
  outputLookOverride?: OutputLookKind
}

export interface CloudPlaylistRecord extends UserOwnedCloudRecord {
  title: string
  entries: readonly CloudPlaylistEntryRecord[]
}

export interface CloudDisplayTemplatePreferenceRecord extends UserOwnedCloudRecord {
  contentKind: ContentKind
  templateFamilyId: string
  templateVariantId?: string
  corpusWorkId?: string
}

export interface UserOwnedCloudRepository<TRecord extends UserOwnedCloudRecord> {
  list(userId: string): Promise<readonly TRecord[]>
  save(record: TRecord): Promise<TRecord>
  remove(input: { id: string; userId: string }): Promise<void>
}

export interface CloudCorpusRepository {
  getContentItem(id: string): Promise<CorpusContentItem | null>
  search(query: CorpusSearchQuery): Promise<readonly CorpusSearchResult[]>
  listSources(): Promise<readonly CorpusSourceSummary[]>
}
