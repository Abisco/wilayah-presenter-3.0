import type { ContentKind, OutputLookKind } from '@wilayah/domain'
import type { CorpusContentItem } from '@wilayah/domain'

import type {
  CorpusSearchQuery,
  CorpusSearchResult,
  CorpusSourceSummary,
} from '../corpus'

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

export interface CloudAnnouncementRecord extends UserOwnedCloudRecord {
  kind: CloudAnnouncementKind
  title: string
  primaryText: string
  primaryLanguage: string
  translationText: string
  translationLanguage: string
  transliterationText: string
  transliterationLanguage: string
  preferredOutputLook: OutputLookKind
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
