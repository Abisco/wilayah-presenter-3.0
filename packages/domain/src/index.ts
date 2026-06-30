import type { CorpusLineSemanticMethod, CorpusLineSemanticRole } from './corpus'
import type { PresentationTextDocument } from './presentation-text'

export const contentKinds = [
  'quran_verse',
  'hadith',
  'dua',
  'ziyarat',
  'marshiya',
  'noha',
  'matam',
  'qasida',
  'announcement',
  'custom_text',
  'lecture_note',
  'saved_deck',
] as const

export type ContentKind = (typeof contentKinds)[number]

export const sourceKinds = [
  'quran',
  'thaqalayn',
  'duas_org',
  'curated_shia_library',
  'community',
  'workspace_library',
  'personal_library',
  'manual',
] as const

export type SourceKind = (typeof sourceKinds)[number]

export const outputLookKinds = [
  'full',
  'presenter-left',
  'lower-third',
  'lower-third-left',
  'transparent-key',
  'alert-banner',
] as const

export type OutputLookKind = (typeof outputLookKinds)[number]

export const textFitModes = ['fixed', 'bounded-autofit', 'target-region-autofit'] as const

export type TextFitMode = (typeof textFitModes)[number]

export type TextDirection = 'ltr' | 'rtl' | 'auto'

export type SegmentRole =
  | 'primary'
  | 'translation'
  | 'transliteration'
  | 'instruction'
  | 'metadata'
  | 'chorus'
  | 'response'

export type ModerationState =
  | 'draft'
  | 'private'
  | 'review_pending'
  | 'approved_public'
  | 'rejected'
  | 'archived'

export type AccessTier = 'guest-local' | 'individual' | 'approved-workspace'

export type PlatformRole = 'platform_super_admin'

export type WorkspaceRole = 'workspace_admin' | 'workspace_editor' | 'workspace_viewer'

export type PersonalRole = 'personal_owner'

export type UserGrant =
  | {
      scope: 'platform'
      role: PlatformRole
    }
  | {
      scope: 'workspace'
      workspaceId: string
      role: WorkspaceRole
    }
  | {
      scope: 'personal'
      userId: string
      role: PersonalRole
    }

export interface TextStyle {
  backgroundColor?: string
  color?: string
  emphasis?: 'normal' | 'strong' | 'soft'
  highlighted?: boolean
}

export interface TextSegment {
  id: string
  role: SegmentRole
  text: string
  language: string
  direction: TextDirection
  semanticRole?: CorpusLineSemanticRole
  semanticConfidence?: number
  semanticMethod?: CorpusLineSemanticMethod
  style?: TextStyle
  presentationText?: PresentationTextDocument
}

export interface SourceCitation {
  sourceKind: SourceKind
  label: string
  referenceLabel?: string
  workLabel?: string
  workSecondaryLabel?: string
  sourceDetailLabel?: string
  url?: string
  license?: string
  translator?: string
  sourceId?: string
}

export interface ContentSequencePointer {
  id: string
  sortKey: string
}

export interface ContentTag {
  id: string
  label: string
  category: 'person' | 'event' | 'emotion' | 'occasion' | 'language' | 'ritual' | 'topic'
}

export interface ManualCountdownTimerSpec {
  type: 'manual_countdown'
  label: string
  durationSeconds: number
  language: string
  direction: TextDirection
  supportingText?: string
  style?: TextStyle
}

export interface ActiveManualCountdownTimer extends ManualCountdownTimerSpec {
  startedAt: string
  endsAt: string
}

export type AnnouncementTimer = ManualCountdownTimerSpec | ActiveManualCountdownTimer

export interface ContentItem {
  id: string
  kind: ContentKind
  title: string
  segments: readonly TextSegment[]
  source: SourceCitation
  tags: readonly ContentTag[]
  moderationState: ModerationState
  createdAt: string
  updatedAt: string
  announcementTimer?: AnnouncementTimer
  sequence?: ContentSequencePointer
}

export interface PlaylistEntry {
  id: string
  contentId: string
  contentKind: ContentKind
  title: string
  outputLookOverride?: OutputLookKind
  note?: string
}

export interface Playlist {
  id: string
  title: string
  entries: readonly PlaylistEntry[]
  owner:
    | { type: 'guest-local' }
    | { type: 'personal'; userId: string }
    | { type: 'workspace'; workspaceId: string }
  createdAt: string
  updatedAt: string
}

export interface OutputLook {
  kind: OutputLookKind
  textFitMode: TextFitMode
  safeArea: 'standard' | 'broadcast'
  allowTransparentBackground: boolean
}

export type RenderBlock =
  | {
      type: 'arabicLine'
      id: string
      text: string
      language: string
      direction: 'rtl'
      referenceMarker?: string
      style?: TextStyle
      presentationText?: PresentationTextDocument
    }
  | {
      type: 'primaryLine'
      id: string
      text: string
      language: string
      direction: TextDirection
      style?: TextStyle
      presentationText?: PresentationTextDocument
    }
  | {
      type: 'translationLine'
      id: string
      text: string
      language: string
      direction: TextDirection
      referenceLabel?: string
      style?: TextStyle
      presentationText?: PresentationTextDocument
    }
  | {
      type: 'transliterationLine'
      id: string
      text: string
      language: string
      direction: TextDirection
      style?: TextStyle
      presentationText?: PresentationTextDocument
    }
  | {
      type: 'instruction'
      id: string
      text: string
      language: string
      direction: TextDirection
      style?: TextStyle
      presentationText?: PresentationTextDocument
    }
  | {
      type: 'chorusLine'
      id: string
      text: string
      language: string
      direction: TextDirection
      style?: TextStyle
      presentationText?: PresentationTextDocument
    }
  | {
      type: 'announcementText'
      id: string
      text: string
      language: string
      direction: TextDirection
      style?: TextStyle
      presentationText?: PresentationTextDocument
    }
  | {
      type: 'countdownTimer'
      id: string
      label: string
      durationSeconds: number
      startedAt: string
      endsAt: string
      language: string
      direction: TextDirection
      supportingText?: string
      style?: TextStyle
    }
  | {
      type: 'metadata'
      id: string
      text: string
      language: string
      direction: TextDirection
      style?: TextStyle
      presentationText?: PresentationTextDocument
    }
  | {
      type: 'sourceCitation'
      id: string
      label: string
    }
  | {
      type: 'workIdentity'
      id: string
      primaryLabel: string
      secondaryLabel?: string
      sourceDetailLabel?: string
    }

export const shiaSourcePolicy = {
  school: 'Ithna Ashari',
  importRule:
    'Imported religious material must be compatible with Shia Ithna Ashari usage and cite a source before it becomes public.',
  aiRule:
    'AI may draft or assist, but generated religious text must remain reviewable and cannot publish or go live without a human operator.',
} as const

export function getDefaultDirection(language: string): TextDirection {
  const normalized = language.toLowerCase()

  if (normalized === 'ar' || normalized === 'fa' || normalized === 'ur') {
    return 'rtl'
  }

  return 'ltr'
}

export function createTextSegment(input: {
  id: string
  role: SegmentRole
  text: string
  language: string
  style?: TextStyle
  presentationText?: PresentationTextDocument
}): TextSegment {
  return {
    id: input.id,
    role: input.role,
    text: input.text,
    language: input.language,
    direction: getDefaultDirection(input.language),
    ...(input.style ? { style: input.style } : {}),
    ...(input.presentationText ? { presentationText: input.presentationText } : {}),
  }
}

export function createManualCountdownTimerSpec(input: {
  label: string
  durationSeconds: number
  language?: string
  style?: TextStyle
  supportingText?: string
}): ManualCountdownTimerSpec {
  const language = input.language ?? 'en'

  return {
    type: 'manual_countdown',
    label: input.label,
    durationSeconds: input.durationSeconds,
    language,
    direction: getDefaultDirection(language),
    ...(input.supportingText ? { supportingText: input.supportingText } : {}),
    ...(input.style ? { style: input.style } : {}),
  }
}

export function activateManualCountdownTimer(
  timer: ManualCountdownTimerSpec,
  input: { endsAt: string; startedAt: string },
): ActiveManualCountdownTimer {
  return {
    ...timer,
    startedAt: input.startedAt,
    endsAt: input.endsAt,
  }
}

export function isActiveManualCountdownTimer(
  timer: AnnouncementTimer | undefined,
): timer is ActiveManualCountdownTimer {
  return Boolean(timer && 'startedAt' in timer && 'endsAt' in timer)
}

export function isReligiousContent(kind: ContentKind): boolean {
  return !['announcement', 'custom_text', 'lecture_note'].includes(kind)
}

export function hasPlatformSuperAdminGrant(grants: readonly UserGrant[]): boolean {
  return grants.some((grant) => grant.scope === 'platform')
}

export function hasWorkspaceEditorGrant(
  grants: readonly UserGrant[],
  workspaceId: string,
): boolean {
  return grants.some(
    (grant) =>
      grant.scope === 'workspace' &&
      grant.workspaceId === workspaceId &&
      (grant.role === 'workspace_admin' || grant.role === 'workspace_editor'),
  )
}

export * from './audit-events'
export * from './content-intake'
export * from './corpus'
export * from './follow-rooms'
export * from './presentation-text'
export * from './programs'
export * from './presentation-template-presets'
export * from './presentation-templates'
export * from './workspaces'
