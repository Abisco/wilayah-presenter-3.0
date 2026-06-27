import { useEffect, useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'

import type {
  CloudBackgroundAssetRecord,
  CloudBackgroundAssetRuleRecord,
  CloudContentImportPackageRecord,
  CloudWorkspaceAccessRequest,
} from '@wilayah/data/browser'
import type { AuditEvent, OutputLookKind, PublicContentImportKind } from '@wilayah/domain'
import {
  contentKinds,
  outputLookKinds,
  publicContentImportKinds,
  sourceKinds,
} from '@wilayah/domain'
import { Button, Panel } from '@wilayah/ui/components'
import { cn } from '@wilayah/ui/lib/cn'
import {
  CheckCircle2,
  Database,
  Image,
  ListChecks,
  PackageSearch,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Upload,
  XCircle,
} from 'lucide-react'

import { getBrowserStorage } from '../../../lib/browser-storage'
import {
  createBrowserAnalytics,
  trackBackgroundAssetReviewed,
  trackBackgroundAssetSubmitted,
  trackWorkspaceRequestReviewed,
} from '../../analytics'
import { useCloudAuth } from '../../auth'
import { readLocalFeedbackReports } from '../../feedback'
import type { FeedbackReport } from '../../feedback'
import { createBrowserCloudWorkspaceRepositories } from '../../workspaces'
import {
  createBrowserAdminFeedbackRepository,
  createBrowserBackgroundAssetRepository,
  createBrowserBackgroundAssetUploadRepository,
  createBrowserContentIntakeRepository,
  createWorkspaceRequestReviewFormState,
  getWorkspaceRequestReviewSubmissionMessage,
  isWorkspaceRequestApprovalFormReady,
  type AdminFeedbackReport,
  createBrowserMaintainerCorpusRepository,
  type MaintainerCorpusItemPreview,
  type MaintainerCorpusOverview,
  type MaintainerCorpusSearchInput,
  type WorkspaceRequestReviewDecision,
  type WorkspaceRequestReviewFormState,
  type WorkspaceRequestReviewSubmissionState,
} from '../services'
import {
  backgroundAssetIntakeOutputLookOptions,
  backgroundAssetIntakeOverlayOptions,
  backgroundAssetIntakeStorageOptions,
  createBackgroundAssetIntakeAuditEvent,
  createBackgroundAssetReviewAuditEvent,
  createBackgroundAssetRecordFromIntakeForm,
  createEmptyBackgroundAssetIntakeFormState,
  createReviewedBackgroundAssetRecord,
  type BackgroundAssetReviewDecision,
  type BackgroundAssetIntakeFormState,
  isBackgroundAssetIntakeFormReady,
  isPersistableBackgroundAssetSrc,
} from '../services/background-asset-intake'
import {
  applyBackgroundAssetRuleSuggestion,
  backgroundAssetRuleTargetTypeOptions,
  createBackgroundAssetRuleAuditEvent,
  createBackgroundAssetRuleRecordFromForm,
  createEmptyBackgroundAssetRuleFormState,
  filterApprovedBackgroundAssetsForRuleSearch,
  formatBackgroundAssetRuleTarget,
  getBackgroundAssetRuleSuggestionsForAsset,
  isBackgroundAssetRuleFormReady,
  type BackgroundAssetRuleFormState,
  type BackgroundAssetRuleSuggestion,
  type BackgroundAssetRuleTargetType,
} from '../services/background-asset-rules'
import type { BackgroundAssetUploadRepository } from '../services/background-asset-upload-repository'
import { BackgroundImageEditor } from './background-image-editor'

export interface MaintainerConsoleFilters {
  moderationState: string
  sourceKind: string
  term: string
  workKind: string
}

export type MaintainerConsoleState =
  | {
      status: 'loading'
      message: string
    }
  | {
      status: 'ready'
      items: readonly MaintainerCorpusItemPreview[]
      overview: MaintainerCorpusOverview
    }
  | {
      status: 'error'
      messages: readonly string[]
    }

export type MaintainerAdminState =
  | {
      status: 'signed-out'
    }
  | {
      status: 'loading'
      message: string
    }
  | {
      status: 'denied'
      message: string
    }
  | {
      status: 'ready'
      auditEvents: readonly AuditEvent[]
      backendFeedbackReports: readonly AdminFeedbackReport[]
      workspaceRequests: readonly CloudWorkspaceAccessRequest[]
    }
  | {
      status: 'error'
      messages: readonly string[]
    }

export type BackgroundAssetConsoleState =
  | {
      status: 'loading'
      message: string
    }
  | {
      status: 'ready'
      assets: readonly CloudBackgroundAssetRecord[]
      rules: readonly CloudBackgroundAssetRuleRecord[]
    }
  | {
      status: 'error'
      messages: readonly string[]
    }

export type BackgroundAssetSubmissionState =
  | {
      status: 'idle'
    }
  | {
      status: 'submitting'
      message: string
    }
  | {
      status: 'success'
      message: string
    }
  | {
      status: 'error'
      message: string
    }

export type BackgroundAssetReviewSubmissionState =
  | {
      status: 'idle'
    }
  | {
      status: 'submitting'
      assetId: string
      message: string
    }
  | {
      status: 'success'
      assetId: string
      message: string
    }
  | {
      status: 'error'
      assetId?: string
      message: string
    }

export type BackgroundAssetRuleSubmissionState =
  | {
      status: 'idle'
    }
  | {
      status: 'submitting'
      message: string
    }
  | {
      status: 'success'
      message: string
    }
  | {
      status: 'error'
      message: string
    }

export type MaintainerConsoleTabId =
  | 'corpus'
  | 'platform'
  | 'intake'
  | 'backgrounds'
  | 'feedback'

interface ContentIntakePolicyMetadata {
  reviewableKinds: readonly PublicContentImportKind[]
  requiredMetadata: readonly string[]
}

export type ContentIntakeConsoleState =
  | (ContentIntakePolicyMetadata & {
      status: 'loading'
      message: string
    })
  | (ContentIntakePolicyMetadata & {
      status: 'ready'
      packages: readonly CloudContentImportPackageRecord[]
    })
  | (ContentIntakePolicyMetadata & {
      status: 'error'
      messages: readonly string[]
    })

export interface MaintainerConsoleViewProps {
  adminState: MaintainerAdminState
  backgroundAssetForm: BackgroundAssetIntakeFormState
  backgroundAssetRuleForm: BackgroundAssetRuleFormState
  backgroundAssetRuleSubmissionState: BackgroundAssetRuleSubmissionState
  backgroundAssetReviewNotes: Readonly<Record<string, string>>
  backgroundAssetReviewSubmissionState: BackgroundAssetReviewSubmissionState
  backgroundAssetSubmissionState: BackgroundAssetSubmissionState
  backgroundAssetState: BackgroundAssetConsoleState
  backgroundAssetUploadRepository?: BackgroundAssetUploadRepository | undefined
  contentIntakeState: ContentIntakeConsoleState
  filters: MaintainerConsoleFilters
  localFeedbackReports: readonly FeedbackReport[]
  onBackgroundAssetFormChange: (form: BackgroundAssetIntakeFormState) => void
  onBackgroundAssetRuleFormChange: (form: BackgroundAssetRuleFormState) => void
  onBackgroundAssetRuleSubmit: (event: FormEvent<HTMLFormElement>) => void
  onBackgroundAssetReview: (
    asset: CloudBackgroundAssetRecord,
    decision: BackgroundAssetReviewDecision,
  ) => void
  onBackgroundAssetReviewNoteChange: (assetId: string, note: string) => void
  onBackgroundAssetSubmit: (event: FormEvent<HTMLFormElement>) => void
  onFiltersChange: (filters: MaintainerConsoleFilters) => void
  onRefresh: () => void
  onSubmit: () => void
  onWorkspaceRequestApprove: (request: CloudWorkspaceAccessRequest) => void
  onWorkspaceRequestReject: (request: CloudWorkspaceAccessRequest) => void
  onWorkspaceRequestReviewFormChange: (
    requestId: string,
    form: WorkspaceRequestReviewFormState,
  ) => void
  state: MaintainerConsoleState
  initialTab?: MaintainerConsoleTabId
  workspaceRequestReviewForms: Readonly<Record<string, WorkspaceRequestReviewFormState>>
  workspaceRequestReviewSubmissionState: WorkspaceRequestReviewSubmissionState
}

const initialFilters: MaintainerConsoleFilters = {
  moderationState: 'approved_public',
  sourceKind: 'all',
  term: '',
  workKind: 'all',
}

const contentIntakeMetadata: ContentIntakePolicyMetadata = {
  reviewableKinds: publicContentImportKinds,
  requiredMetadata: [
    'source label',
    'source URL, source ID, or provenance note',
    'language codes',
    'translator when applicable',
    'review status',
    'target moderation state',
  ],
}

export function MaintainerConsolePage() {
  const auth = useCloudAuth()
  const analytics = useMemo(() => createBrowserAnalytics(), [])
  const corpusSetup = useMemo(
    () => createBrowserMaintainerCorpusRepository(import.meta.env),
    [],
  )
  const feedbackSetup = useMemo(
    () => createBrowserAdminFeedbackRepository(import.meta.env),
    [],
  )
  const workspaceSetup = useMemo(
    () => createBrowserCloudWorkspaceRepositories(import.meta.env),
    [],
  )
  const backgroundAssetSetup = useMemo(
    () => createBrowserBackgroundAssetRepository(import.meta.env),
    [],
  )
  const contentIntakeSetup = useMemo(
    () => createBrowserContentIntakeRepository(import.meta.env),
    [],
  )
  const backgroundAssetUploadRepository = useMemo(
    () =>
      auth.state.status === 'signed-in'
        ? createBrowserBackgroundAssetUploadRepository({
            accessToken: auth.state.session.accessToken,
          })
        : undefined,
    [auth.state],
  )
  const storage = useMemo(() => getBrowserStorage(), [])
  const [filters, setFilters] = useState<MaintainerConsoleFilters>(initialFilters)
  const [state, setState] = useState<MaintainerConsoleState>({
    status: 'loading',
    message: 'Checking platform admin access...',
  })
  const [adminState, setAdminState] = useState<MaintainerAdminState>({
    status: 'loading',
    message: 'Checking platform admin access...',
  })
  const [backgroundAssetState, setBackgroundAssetState] =
    useState<BackgroundAssetConsoleState>({
      status: 'loading',
      message: 'Checking platform admin access...',
    })
  const [contentIntakeState, setContentIntakeState] = useState<ContentIntakeConsoleState>(
    {
      ...contentIntakeMetadata,
      status: 'loading',
      message: 'Checking platform admin access...',
    },
  )
  const [backgroundAssetForm, setBackgroundAssetForm] =
    useState<BackgroundAssetIntakeFormState>(() =>
      createEmptyBackgroundAssetIntakeFormState(),
    )
  const [backgroundAssetRuleForm, setBackgroundAssetRuleForm] =
    useState<BackgroundAssetRuleFormState>(() =>
      createEmptyBackgroundAssetRuleFormState(),
    )
  const [backgroundAssetSubmissionState, setBackgroundAssetSubmissionState] =
    useState<BackgroundAssetSubmissionState>({
      status: 'idle',
    })
  const [backgroundAssetRuleSubmissionState, setBackgroundAssetRuleSubmissionState] =
    useState<BackgroundAssetRuleSubmissionState>({
      status: 'idle',
    })
  const [backgroundAssetReviewNotes, setBackgroundAssetReviewNotes] = useState<
    Record<string, string>
  >({})
  const [backgroundAssetReviewSubmissionState, setBackgroundAssetReviewSubmissionState] =
    useState<BackgroundAssetReviewSubmissionState>({
      status: 'idle',
    })
  const [workspaceRequestReviewForms, setWorkspaceRequestReviewForms] = useState<
    Record<string, WorkspaceRequestReviewFormState>
  >({})
  const [
    workspaceRequestReviewSubmissionState,
    setWorkspaceRequestReviewSubmissionState,
  ] = useState<WorkspaceRequestReviewSubmissionState>({
    status: 'idle',
  })
  const localFeedbackReports = useMemo(
    () => (storage ? readLocalFeedbackReports(storage) : []),
    [storage],
  )
  const renderedAdminState = getRenderedAdminState({
    adminState,
    authState: auth.state,
    setupErrors: [
      ...(corpusSetup.ok ? [] : corpusSetup.errors),
      ...(feedbackSetup.ok ? [] : feedbackSetup.errors),
      ...(workspaceSetup.ok ? [] : workspaceSetup.errors),
    ],
  })

  useEffect(() => {
    if (auth.state.status === 'signed-in') {
      void loadConsole()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.state.status])

  async function loadConsole(nextFilters = filters): Promise<void> {
    if (auth.state.status !== 'signed-in') {
      return
    }

    if (!corpusSetup.ok || !feedbackSetup.ok || !workspaceSetup.ok) {
      const messages = [
        ...(corpusSetup.ok ? [] : corpusSetup.errors),
        ...(feedbackSetup.ok ? [] : feedbackSetup.errors),
        ...(workspaceSetup.ok ? [] : workspaceSetup.errors),
      ]

      setState({
        status: 'error',
        messages,
      })
      setAdminState({
        status: 'error',
        messages,
      })
      setBackgroundAssetState({
        status: 'error',
        messages,
      })
      setContentIntakeState({
        ...contentIntakeMetadata,
        status: 'error',
        messages,
      })
      return
    }

    setState({
      status: 'loading',
      message: 'Loading platform console...',
    })
    setAdminState({
      status: 'loading',
      message: 'Loading platform console...',
    })
    setBackgroundAssetState({
      status: 'loading',
      message: 'Loading background assets...',
    })
    setContentIntakeState({
      ...contentIntakeMetadata,
      status: 'loading',
      message: 'Loading import packages...',
    })

    try {
      const access = await workspaceSetup.workspaceRepository.getAccessSnapshot(
        auth.state.session.user.id,
      )

      if (!access.platformAdmin) {
        setAdminState({
          status: 'denied',
          message: 'This account does not have a platform admin grant.',
        })
        setState({
          status: 'error',
          messages: ['Platform admin access is required.'],
        })
        setBackgroundAssetState({
          status: 'error',
          messages: ['Platform admin access is required.'],
        })
        setContentIntakeState({
          ...contentIntakeMetadata,
          status: 'error',
          messages: ['Platform admin access is required.'],
        })
        return
      }

      const [overview, items, workspaceRequests, backendFeedbackReports, auditEvents] =
        await Promise.all([
          corpusSetup.repository.getOverview(),
          corpusSetup.repository.search(filtersToSearchInput(nextFilters)),
          workspaceSetup.workspaceRepository.listWorkspaceAccessRequests({
            status: 'all',
            limit: 25,
          }),
          feedbackSetup.repository.listReports({ status: 'all', limit: 25 }),
          workspaceSetup.auditEventRepository.listEvents({ limit: 25 }),
        ])

      setState({
        status: 'ready',
        overview,
        items,
      })
      setAdminState({
        status: 'ready',
        auditEvents,
        backendFeedbackReports,
        workspaceRequests,
      })

      await Promise.all([loadBackgroundAssetState(), loadContentIntakeState()])
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to load maintainer diagnostics.'

      setState({
        status: 'error',
        messages: [message],
      })
      setAdminState({
        status: 'error',
        messages: [message],
      })
      setBackgroundAssetState({
        status: 'error',
        messages: [message],
      })
      setContentIntakeState({
        ...contentIntakeMetadata,
        status: 'error',
        messages: [message],
      })
    }
  }

  async function loadBackgroundAssetState(): Promise<void> {
    if (!backgroundAssetSetup.ok) {
      setBackgroundAssetState({
        status: 'error',
        messages: backgroundAssetSetup.errors,
      })
      return
    }

    try {
      const [assets, rules] = await Promise.all([
        backgroundAssetSetup.repository.listAssets({
          moderationState: 'all',
          limit: 25,
        }),
        backgroundAssetSetup.repository.listRules({
          limit: 25,
        }),
      ])

      setBackgroundAssetState({
        status: 'ready',
        assets,
        rules,
      })
    } catch (error) {
      setBackgroundAssetState({
        status: 'error',
        messages: [
          error instanceof Error ? error.message : 'Unable to load background assets.',
        ],
      })
    }
  }

  async function loadContentIntakeState(): Promise<void> {
    if (!contentIntakeSetup.ok) {
      setContentIntakeState({
        ...contentIntakeMetadata,
        status: 'error',
        messages: contentIntakeSetup.errors,
      })
      return
    }

    try {
      const packages = await contentIntakeSetup.repository.listPackages({
        reviewStatus: 'all',
        limit: 25,
      })

      setContentIntakeState({
        ...contentIntakeMetadata,
        status: 'ready',
        packages,
      })
    } catch (error) {
      setContentIntakeState({
        ...contentIntakeMetadata,
        status: 'error',
        messages: [
          error instanceof Error ? error.message : 'Unable to load import packages.',
        ],
      })
    }
  }

  async function handleBackgroundAssetSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault()

    if (auth.state.status !== 'signed-in') {
      setBackgroundAssetSubmissionState({
        status: 'error',
        message: 'Sign in before saving background asset metadata.',
      })
      return
    }

    if (!backgroundAssetSetup.ok || !workspaceSetup.ok) {
      setBackgroundAssetSubmissionState({
        status: 'error',
        message: 'Background asset storage is unavailable.',
      })
      return
    }

    if (!isBackgroundAssetIntakeFormReady(backgroundAssetForm)) {
      setBackgroundAssetSubmissionState({
        status: 'error',
        message: getBackgroundAssetIntakeReadinessMessage(backgroundAssetForm),
      })
      return
    }

    setBackgroundAssetSubmissionState({
      status: 'submitting',
      message: 'Saving background asset metadata...',
    })

    try {
      const nowIso = new Date().toISOString()
      const asset = await backgroundAssetSetup.repository.saveAsset(
        createBackgroundAssetRecordFromIntakeForm({
          actorUserId: auth.state.session.user.id,
          form: backgroundAssetForm,
          nowIso,
        }),
      )

      await workspaceSetup.auditEventRepository.recordEvent(
        createBackgroundAssetIntakeAuditEvent({
          actorUserId: auth.state.session.user.id,
          asset,
          nowIso: new Date().toISOString(),
          reason: backgroundAssetForm.reviewNote,
        }),
      )

      setBackgroundAssetForm(createEmptyBackgroundAssetIntakeFormState())
      setBackgroundAssetSubmissionState({
        status: 'success',
        message: 'Background asset metadata saved for review.',
      })
      void trackBackgroundAssetSubmitted(analytics, {
        outputLookCount: asset.allowedOutputLooks?.length ?? 0,
        status: asset.moderationState ?? 'unknown',
        storage: asset.storage,
      })
      await loadConsole(filters)
    } catch (error) {
      setBackgroundAssetSubmissionState({
        status: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to save background asset metadata.',
      })
    }
  }

  async function handleBackgroundAssetRuleSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault()

    if (auth.state.status !== 'signed-in') {
      setBackgroundAssetRuleSubmissionState({
        status: 'error',
        message: 'Sign in before saving background recommendation rules.',
      })
      return
    }

    if (!backgroundAssetSetup.ok || !workspaceSetup.ok) {
      setBackgroundAssetRuleSubmissionState({
        status: 'error',
        message: 'Background recommendation storage is unavailable.',
      })
      return
    }

    if (!isBackgroundAssetRuleFormReady(backgroundAssetRuleForm)) {
      setBackgroundAssetRuleSubmissionState({
        status: 'error',
        message: 'Choose an asset, target, and numeric priority before saving.',
      })
      return
    }

    const selectedAsset =
      backgroundAssetState.status === 'ready'
        ? backgroundAssetState.assets.find(
            (asset) => asset.id === backgroundAssetRuleForm.assetId,
          )
        : null

    if (selectedAsset?.moderationState !== 'approved_public') {
      setBackgroundAssetRuleSubmissionState({
        status: 'error',
        message: 'Recommendation rules can only target approved background assets.',
      })
      return
    }

    setBackgroundAssetRuleSubmissionState({
      status: 'submitting',
      message: 'Saving background recommendation rule...',
    })

    try {
      const rule = await backgroundAssetSetup.repository.saveRule(
        createBackgroundAssetRuleRecordFromForm({
          existingRules:
            backgroundAssetState.status === 'ready' ? backgroundAssetState.rules : [],
          form: backgroundAssetRuleForm,
          nowIso: new Date().toISOString(),
        }),
      )

      await workspaceSetup.auditEventRepository.recordEvent(
        createBackgroundAssetRuleAuditEvent({
          actorUserId: auth.state.session.user.id,
          assetTitle: selectedAsset.title,
          nowIso: new Date().toISOString(),
          reason: backgroundAssetRuleForm.reason,
          rule,
        }),
      )

      setBackgroundAssetRuleForm(createEmptyBackgroundAssetRuleFormState())
      setBackgroundAssetRuleSubmissionState({
        status: 'success',
        message: 'Background recommendation rule saved.',
      })
      await loadConsole(filters)
    } catch (error) {
      setBackgroundAssetRuleSubmissionState({
        status: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to save background recommendation rule.',
      })
    }
  }

  async function handleBackgroundAssetReview(
    asset: CloudBackgroundAssetRecord,
    decision: BackgroundAssetReviewDecision,
  ): Promise<void> {
    if (auth.state.status !== 'signed-in') {
      setBackgroundAssetReviewSubmissionState({
        status: 'error',
        assetId: asset.id,
        message: 'Sign in before reviewing background asset metadata.',
      })
      return
    }

    if (!backgroundAssetSetup.ok || !workspaceSetup.ok) {
      setBackgroundAssetReviewSubmissionState({
        status: 'error',
        assetId: asset.id,
        message: 'Background asset review storage is unavailable.',
      })
      return
    }

    const reviewNote = backgroundAssetReviewNotes[asset.id] ?? ''

    setBackgroundAssetReviewSubmissionState({
      status: 'submitting',
      assetId: asset.id,
      message: 'Saving background asset review...',
    })

    let savedAsset: CloudBackgroundAssetRecord | undefined

    try {
      const nowIso = new Date().toISOString()
      const reviewedAsset = createReviewedBackgroundAssetRecord({
        actorUserId: auth.state.session.user.id,
        asset,
        decision,
        nowIso,
        reviewNote,
      })
      savedAsset = await backgroundAssetSetup.repository.saveAsset(reviewedAsset)

      await workspaceSetup.auditEventRepository.recordEvent(
        createBackgroundAssetReviewAuditEvent({
          actorUserId: auth.state.session.user.id,
          before: asset,
          after: savedAsset,
          nowIso: new Date().toISOString(),
        }),
      )

      setBackgroundAssetReviewNotes((current) => {
        const next = { ...current }
        delete next[asset.id]
        return next
      })
      setBackgroundAssetReviewSubmissionState({
        status: 'success',
        assetId: asset.id,
        message: getBackgroundAssetReviewSuccessMessage(decision),
      })
      void trackBackgroundAssetReviewed(analytics, {
        decision,
        status: savedAsset.moderationState ?? 'unknown',
      })
      await loadConsole(filters)
    } catch (error) {
      if (savedAsset) {
        await backgroundAssetSetup.repository.saveAsset(asset).catch(() => undefined)
      }

      setBackgroundAssetReviewSubmissionState({
        status: 'error',
        assetId: asset.id,
        message:
          error instanceof Error
            ? error.message
            : 'Unable to review background asset metadata.',
      })
    }
  }

  async function handleWorkspaceRequestReview(
    request: CloudWorkspaceAccessRequest,
    decision: WorkspaceRequestReviewDecision,
  ): Promise<void> {
    if (auth.state.status !== 'signed-in') {
      setWorkspaceRequestReviewSubmissionState({
        status: 'error',
        decision,
        requestId: request.id,
        message: 'Sign in before reviewing workspace requests.',
      })
      return
    }

    if (!workspaceSetup.ok) {
      setWorkspaceRequestReviewSubmissionState({
        status: 'error',
        decision,
        requestId: request.id,
        message: 'Workspace request storage is unavailable.',
      })
      return
    }

    if (request.status !== 'new') {
      setWorkspaceRequestReviewSubmissionState({
        status: 'error',
        decision,
        requestId: request.id,
        message: 'This workspace request has already been reviewed.',
      })
      return
    }

    const form =
      workspaceRequestReviewForms[request.id] ??
      createWorkspaceRequestReviewFormState(request)

    if (decision === 'approve' && !isWorkspaceRequestApprovalFormReady(form)) {
      setWorkspaceRequestReviewSubmissionState({
        status: 'error',
        decision,
        requestId: request.id,
        message: 'Use a lowercase workspace slug such as downtown-center.',
      })
      return
    }

    setWorkspaceRequestReviewSubmissionState({
      status: 'submitting',
      decision,
      requestId: request.id,
      message:
        decision === 'approve'
          ? 'Approving workspace request...'
          : 'Rejecting workspace request...',
    })

    try {
      if (decision === 'approve') {
        await workspaceSetup.workspaceRepository.approveWorkspaceAccessRequest({
          id: request.id,
          locationLabel: form.locationLabel.trim(),
          reviewNote: form.reviewNote.trim(),
          workspaceSlug: form.workspaceSlug.trim(),
        })
      } else {
        await workspaceSetup.workspaceRepository.rejectWorkspaceAccessRequest({
          id: request.id,
          reviewNote: form.reviewNote.trim(),
        })
      }

      setWorkspaceRequestReviewForms((current) => {
        const next = { ...current }
        delete next[request.id]
        return next
      })
      setWorkspaceRequestReviewSubmissionState({
        status: 'success',
        decision,
        requestId: request.id,
        message:
          decision === 'approve'
            ? 'Workspace request approved.'
            : 'Workspace request rejected.',
      })
      void trackWorkspaceRequestReviewed(analytics, {
        decision,
        status: decision === 'approve' ? 'approved' : 'rejected',
      })
      await loadConsole(filters)
    } catch (error) {
      setWorkspaceRequestReviewSubmissionState({
        status: 'error',
        decision,
        requestId: request.id,
        message:
          error instanceof Error ? error.message : 'Unable to review workspace request.',
      })
    }
  }

  return (
    <MaintainerConsoleView
      adminState={renderedAdminState}
      backgroundAssetForm={backgroundAssetForm}
      backgroundAssetRuleForm={backgroundAssetRuleForm}
      backgroundAssetRuleSubmissionState={backgroundAssetRuleSubmissionState}
      backgroundAssetReviewNotes={backgroundAssetReviewNotes}
      backgroundAssetReviewSubmissionState={backgroundAssetReviewSubmissionState}
      backgroundAssetSubmissionState={backgroundAssetSubmissionState}
      backgroundAssetState={backgroundAssetState}
      backgroundAssetUploadRepository={backgroundAssetUploadRepository}
      contentIntakeState={contentIntakeState}
      filters={filters}
      localFeedbackReports={localFeedbackReports}
      onBackgroundAssetFormChange={setBackgroundAssetForm}
      onBackgroundAssetRuleFormChange={setBackgroundAssetRuleForm}
      onBackgroundAssetRuleSubmit={(event) => {
        void handleBackgroundAssetRuleSubmit(event)
      }}
      onBackgroundAssetReview={(asset, decision) => {
        void handleBackgroundAssetReview(asset, decision)
      }}
      onBackgroundAssetReviewNoteChange={(assetId, note) => {
        setBackgroundAssetReviewNotes((current) => ({ ...current, [assetId]: note }))
      }}
      onBackgroundAssetSubmit={(event) => {
        void handleBackgroundAssetSubmit(event)
      }}
      onFiltersChange={setFilters}
      onRefresh={() => {
        void loadConsole()
      }}
      onSubmit={() => {
        void loadConsole(filters)
      }}
      onWorkspaceRequestApprove={(request) => {
        void handleWorkspaceRequestReview(request, 'approve')
      }}
      onWorkspaceRequestReject={(request) => {
        void handleWorkspaceRequestReview(request, 'reject')
      }}
      onWorkspaceRequestReviewFormChange={(requestId, form) => {
        setWorkspaceRequestReviewForms((current) => ({
          ...current,
          [requestId]: form,
        }))
      }}
      state={state}
      workspaceRequestReviewForms={workspaceRequestReviewForms}
      workspaceRequestReviewSubmissionState={workspaceRequestReviewSubmissionState}
    />
  )
}

export function MaintainerConsoleView({
  adminState,
  backgroundAssetForm,
  backgroundAssetRuleForm,
  backgroundAssetRuleSubmissionState,
  backgroundAssetReviewNotes,
  backgroundAssetReviewSubmissionState,
  backgroundAssetSubmissionState,
  backgroundAssetState,
  backgroundAssetUploadRepository,
  contentIntakeState,
  filters,
  localFeedbackReports,
  onBackgroundAssetFormChange,
  onBackgroundAssetRuleFormChange,
  onBackgroundAssetRuleSubmit,
  onBackgroundAssetReview,
  onBackgroundAssetReviewNoteChange,
  onBackgroundAssetSubmit,
  onFiltersChange,
  onRefresh,
  onSubmit,
  onWorkspaceRequestApprove,
  onWorkspaceRequestReject,
  onWorkspaceRequestReviewFormChange,
  state,
  initialTab,
  workspaceRequestReviewForms,
  workspaceRequestReviewSubmissionState,
}: MaintainerConsoleViewProps) {
  const overview = state.status === 'ready' ? state.overview : null
  const [activeTab, setActiveTab] = useState<MaintainerConsoleTabId>(
    initialTab ?? 'corpus',
  )

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    onSubmit()
  }

  return (
    <main className="min-h-screen bg-soft px-4 py-5 text-ink sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-4">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
              Maintainer
            </p>
            <h1 className="text-2xl font-bold">Platform console</h1>
          </div>
          <Button onClick={onRefresh} size="sm" title="Reload maintainer data">
            <RefreshCw aria-hidden="true" size={16} />
            Refresh
          </Button>
        </header>

        <section className="grid gap-3 md:grid-cols-4">
          <MetricBlock label="Corpus rows" value={overview?.totalRows ?? '...'} />
          <MetricBlock
            label="Work types"
            value={overview?.workKindCounts.length ?? '...'}
          />
          <MetricBlock
            label="Source types"
            value={overview?.sourceKindCounts.length ?? '...'}
          />
          <MetricBlock
            label="Workspace requests"
            value={
              adminState.status === 'ready' ? adminState.workspaceRequests.length : '...'
            }
          />
        </section>

        {adminState.status === 'signed-out' ? (
          <Panel className="p-4">
            <h2 className="text-lg font-bold">Sign in required</h2>
            <p className="mt-2 text-sm text-muted">
              Use the account menu in the operator view to sign in first.
            </p>
            <a
              className="mt-4 inline-flex min-h-10 items-center rounded-compact border border-line bg-surface px-3 text-sm font-bold text-ink hover:border-ink"
              href="/"
            >
              Open operator sign-in
            </a>
          </Panel>
        ) : null}

        {adminState.status === 'denied' ? (
          <Panel className="border-red/30 bg-red/10 p-4 text-sm font-semibold text-red">
            {adminState.message}
          </Panel>
        ) : null}

        {adminState.status === 'error' ? (
          <Panel className="border-red/30 bg-red/10 p-4 text-red">
            <h2 className="font-bold">Could not load platform admin data</h2>
            <ul className="mt-2 list-disc pl-5 text-sm">
              {adminState.messages.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          </Panel>
        ) : null}

        {adminState.status === 'loading' ? (
          <Panel className="p-4 text-sm font-semibold text-muted">
            {adminState.message}
          </Panel>
        ) : null}

        {adminState.status === 'ready' ? (
          <>
            <MaintainerConsoleTabs
              activeTab={activeTab}
              adminState={adminState}
              backgroundAssetState={backgroundAssetState}
              contentIntakeState={contentIntakeState}
              localFeedbackReports={localFeedbackReports}
              onTabChange={setActiveTab}
              state={state}
            />

            {activeTab === 'corpus' ? (
              <CorpusTab
                filters={filters}
                onFiltersChange={onFiltersChange}
                onSubmit={handleSubmit}
                overview={overview}
                state={state}
              />
            ) : null}

            {activeTab === 'platform' ? (
              <PlatformAdminSections
                adminState={adminState}
                onWorkspaceRequestApprove={onWorkspaceRequestApprove}
                onWorkspaceRequestReject={onWorkspaceRequestReject}
                onWorkspaceRequestReviewFormChange={onWorkspaceRequestReviewFormChange}
                workspaceRequestReviewForms={workspaceRequestReviewForms}
                workspaceRequestReviewSubmissionState={
                  workspaceRequestReviewSubmissionState
                }
              />
            ) : null}

            {activeTab === 'intake' ? (
              <ContentIntakeSection contentIntakeState={contentIntakeState} />
            ) : null}

            {activeTab === 'backgrounds' ? (
              <BackgroundAssetSection
                backgroundAssetForm={backgroundAssetForm}
                backgroundAssetReviewNotes={backgroundAssetReviewNotes}
                backgroundAssetReviewSubmissionState={
                  backgroundAssetReviewSubmissionState
                }
                backgroundAssetRuleForm={backgroundAssetRuleForm}
                backgroundAssetRuleSubmissionState={backgroundAssetRuleSubmissionState}
                backgroundAssetSubmissionState={backgroundAssetSubmissionState}
                backgroundAssetState={backgroundAssetState}
                backgroundAssetUploadRepository={backgroundAssetUploadRepository}
                onBackgroundAssetFormChange={onBackgroundAssetFormChange}
                onBackgroundAssetRuleFormChange={onBackgroundAssetRuleFormChange}
                onBackgroundAssetRuleSubmit={onBackgroundAssetRuleSubmit}
                onBackgroundAssetReview={onBackgroundAssetReview}
                onBackgroundAssetReviewNoteChange={onBackgroundAssetReviewNoteChange}
                onBackgroundAssetSubmit={onBackgroundAssetSubmit}
              />
            ) : null}

            {activeTab === 'feedback' ? (
              <FeedbackSections
                backendFeedbackReports={adminState.backendFeedbackReports}
                localFeedbackReports={localFeedbackReports}
              />
            ) : null}
          </>
        ) : null}
      </div>
    </main>
  )
}

function MaintainerConsoleTabs({
  activeTab,
  adminState,
  backgroundAssetState,
  contentIntakeState,
  localFeedbackReports,
  onTabChange,
  state,
}: {
  activeTab: MaintainerConsoleTabId
  adminState: Extract<MaintainerAdminState, { status: 'ready' }>
  backgroundAssetState: BackgroundAssetConsoleState
  contentIntakeState: ContentIntakeConsoleState
  localFeedbackReports: readonly FeedbackReport[]
  onTabChange: (tabId: MaintainerConsoleTabId) => void
  state: MaintainerConsoleState
}) {
  const tabs: readonly {
    id: MaintainerConsoleTabId
    label: string
    count?: number | string
    description: string
  }[] = [
    {
      id: 'corpus',
      label: 'Corpus',
      count: state.status === 'ready' ? state.items.length : '...',
      description: 'Search public corpus rows and inspect source coverage.',
    },
    {
      id: 'platform',
      label: 'Platform',
      count: adminState.workspaceRequests.length + adminState.auditEvents.length,
      description: 'Review workspace requests and recent admin audit events.',
    },
    {
      id: 'intake',
      label: 'Content Intake',
      count:
        contentIntakeState.status === 'ready'
          ? contentIntakeState.packages.length
          : '...',
      description: 'Preview content packages before they become publishable corpus rows.',
    },
    {
      id: 'backgrounds',
      label: 'Backgrounds',
      count:
        backgroundAssetState.status === 'ready'
          ? backgroundAssetState.assets.length
          : '...',
      description: 'Review background assets and map approved assets to content.',
    },
    {
      id: 'feedback',
      label: 'Feedback',
      count: adminState.backendFeedbackReports.length + localFeedbackReports.length,
      description: 'Inspect cloud feedback and browser-local fallback reports.',
    },
  ]

  return (
    <Panel className="p-2">
      <div
        aria-label="Maintainer console sections"
        className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
        role="tablist"
      >
        {tabs.map((tab) => (
          <button
            aria-controls={`maintainer-console-${tab.id}-panel`}
            aria-label={`${tab.label}: ${tab.description}`}
            aria-selected={activeTab === tab.id}
            className={[
              'flex min-h-11 items-center justify-center gap-2 rounded-compact border px-3 py-2 text-sm font-bold transition-colors sm:justify-start',
              activeTab === tab.id
                ? 'border-ink bg-ink text-surface'
                : 'border-transparent bg-surface text-muted hover:border-line hover:text-ink',
            ].join(' ')}
            id={`maintainer-console-${tab.id}-tab`}
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            role="tab"
            title={tab.description}
            type="button"
          >
            <span>{tab.label}</span>
            {tab.count !== undefined ? (
              <span
                className={[
                  'rounded-full px-2 py-0.5 text-xs',
                  activeTab === tab.id
                    ? 'bg-surface/20 text-surface'
                    : 'bg-soft text-muted',
                ].join(' ')}
              >
                {tab.count}
              </span>
            ) : null}
          </button>
        ))}
      </div>
    </Panel>
  )
}

function SectionHeader({
  description,
  icon,
  title,
}: {
  description: string
  icon?: ReactNode
  title: string
}) {
  return (
    <div>
      <div className="flex items-center gap-2">
        {icon}
        <h2 className="text-lg font-bold">{title}</h2>
      </div>
      <p className="mt-1 max-w-3xl text-sm text-muted">{description}</p>
    </div>
  )
}

function CorpusTab({
  filters,
  onFiltersChange,
  onSubmit,
  overview,
  state,
}: {
  filters: MaintainerConsoleFilters
  onFiltersChange: (filters: MaintainerConsoleFilters) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  overview: MaintainerCorpusOverview | null
  state: MaintainerConsoleState
}) {
  return (
    <section
      aria-labelledby="maintainer-console-corpus-tab"
      className="grid gap-4"
      id="maintainer-console-corpus-panel"
      role="tabpanel"
    >
      <Panel className="p-4">
        <SectionHeader
          description="Find public corpus rows by title, reference, source, or preview text. Payload details stay collapsed until you need to inspect them."
          title="Corpus search"
        />
        <form
          className="mt-4 grid gap-3 lg:grid-cols-[1fr_180px_180px_180px_auto]"
          onSubmit={onSubmit}
        >
          <label className="grid gap-2">
            <span className="text-sm font-semibold">Search</span>
            <input
              className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
              onChange={(event) =>
                onFiltersChange({ ...filters, term: event.target.value })
              }
              placeholder="Title, reference, source, or text"
              value={filters.term}
            />
          </label>
          <FilterSelect
            label="Work"
            onChange={(workKind) => onFiltersChange({ ...filters, workKind })}
            options={overview?.workKindCounts.map((count) => count.id) ?? []}
            value={filters.workKind}
          />
          <FilterSelect
            label="Source"
            onChange={(sourceKind) => onFiltersChange({ ...filters, sourceKind })}
            options={overview?.sourceKindCounts.map((count) => count.id) ?? []}
            value={filters.sourceKind}
          />
          <FilterSelect
            label="State"
            onChange={(moderationState) =>
              onFiltersChange({ ...filters, moderationState })
            }
            options={
              overview?.moderationStateCounts.map((count) => count.id) ?? [
                'approved_public',
              ]
            }
            value={filters.moderationState}
          />
          <div className="flex items-end">
            <Button intent="primary" type="submit">
              <Search aria-hidden="true" size={16} />
              Search
            </Button>
          </div>
        </form>
      </Panel>

      {state.status === 'error' ? (
        <Panel className="border-red/30 bg-red/10 p-4 text-red">
          <h2 className="font-bold">Could not load maintainer data</h2>
          <ul className="mt-2 list-disc pl-5 text-sm">
            {state.messages.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </Panel>
      ) : null}

      {state.status === 'loading' ? (
        <Panel className="p-4 text-sm font-semibold text-muted">{state.message}</Panel>
      ) : null}

      {state.status === 'ready' ? <CorpusResultsTable items={state.items} /> : null}
    </section>
  )
}

function ContentIntakeSection({
  contentIntakeState,
}: {
  contentIntakeState: ContentIntakeConsoleState
}) {
  return (
    <Panel
      aria-labelledby="maintainer-console-intake-tab"
      id="maintainer-console-intake-panel"
      role="tabpanel"
      className="p-4"
    >
      <SectionHeader
        description="Preview beta import packages, validation state, and required metadata before publishing actions are wired in."
        icon={<PackageSearch aria-hidden="true" size={17} />}
        title="Content intake"
      />
      <ContentIntakePreview state={contentIntakeState} />
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
            Reviewable kinds
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {contentIntakeState.reviewableKinds.map((kind) => (
              <span
                className="rounded-compact border border-line bg-surface px-2 py-1 text-xs font-semibold"
                key={kind}
              >
                {formatMaintainerOptionLabel(kind)}
              </span>
            ))}
          </div>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
            Required metadata
          </p>
          <ul className="mt-2 grid gap-1 text-sm text-muted">
            {contentIntakeState.requiredMetadata.map((item) => (
              <li key={item}>{formatMaintainerOptionLabel(item)}</li>
            ))}
          </ul>
        </div>
      </div>
    </Panel>
  )
}

function BackgroundAssetSection({
  backgroundAssetForm,
  backgroundAssetRuleForm,
  backgroundAssetRuleSubmissionState,
  backgroundAssetReviewNotes,
  backgroundAssetReviewSubmissionState,
  backgroundAssetSubmissionState,
  backgroundAssetState,
  backgroundAssetUploadRepository,
  onBackgroundAssetFormChange,
  onBackgroundAssetRuleFormChange,
  onBackgroundAssetRuleSubmit,
  onBackgroundAssetReview,
  onBackgroundAssetReviewNoteChange,
  onBackgroundAssetSubmit,
}: {
  backgroundAssetForm: BackgroundAssetIntakeFormState
  backgroundAssetRuleForm: BackgroundAssetRuleFormState
  backgroundAssetRuleSubmissionState: BackgroundAssetRuleSubmissionState
  backgroundAssetReviewNotes: Readonly<Record<string, string>>
  backgroundAssetReviewSubmissionState: BackgroundAssetReviewSubmissionState
  backgroundAssetSubmissionState: BackgroundAssetSubmissionState
  backgroundAssetState: BackgroundAssetConsoleState
  backgroundAssetUploadRepository?: BackgroundAssetUploadRepository | undefined
  onBackgroundAssetFormChange: (form: BackgroundAssetIntakeFormState) => void
  onBackgroundAssetRuleFormChange: (form: BackgroundAssetRuleFormState) => void
  onBackgroundAssetRuleSubmit: (event: FormEvent<HTMLFormElement>) => void
  onBackgroundAssetReview: (
    asset: CloudBackgroundAssetRecord,
    decision: BackgroundAssetReviewDecision,
  ) => void
  onBackgroundAssetReviewNoteChange: (assetId: string, note: string) => void
  onBackgroundAssetSubmit: (event: FormEvent<HTMLFormElement>) => void
}) {
  return (
    <Panel
      aria-labelledby="maintainer-console-backgrounds-tab"
      id="maintainer-console-backgrounds-panel"
      role="tabpanel"
      className="p-4"
    >
      <SectionHeader
        description="Review pending artwork first. Recommendation and intake forms are secondary setup tasks, so they stay collapsed until needed."
        icon={<Image aria-hidden="true" size={17} />}
        title="Background assets"
      />
      <BackgroundAssetPreview
        onReview={onBackgroundAssetReview}
        onReviewNoteChange={onBackgroundAssetReviewNoteChange}
        reviewNotes={backgroundAssetReviewNotes}
        reviewSubmissionState={backgroundAssetReviewSubmissionState}
        state={backgroundAssetState}
      />
      <BackgroundAssetRuleForm
        assets={
          backgroundAssetState.status === 'ready' ? backgroundAssetState.assets : []
        }
        form={backgroundAssetRuleForm}
        onChange={onBackgroundAssetRuleFormChange}
        onSubmit={onBackgroundAssetRuleSubmit}
        submissionState={backgroundAssetRuleSubmissionState}
      />
      <BackgroundAssetIntakeForm
        form={backgroundAssetForm}
        onChange={onBackgroundAssetFormChange}
        onSubmit={onBackgroundAssetSubmit}
        submissionState={backgroundAssetSubmissionState}
        uploadRepository={backgroundAssetUploadRepository}
      />
    </Panel>
  )
}

function FeedbackSections({
  backendFeedbackReports,
  localFeedbackReports,
}: {
  backendFeedbackReports: readonly AdminFeedbackReport[]
  localFeedbackReports: readonly FeedbackReport[]
}) {
  return (
    <section
      aria-labelledby="maintainer-console-feedback-tab"
      className="grid gap-4 lg:grid-cols-2"
      id="maintainer-console-feedback-panel"
      role="tabpanel"
    >
      <Panel className="p-4">
        <SectionHeader
          description="Synced reports stored in the cloud feedback table."
          title="Backend feedback"
        />
        <div className="mt-3 grid gap-2">
          {backendFeedbackReports.length > 0 ? (
            backendFeedbackReports.map((report) => (
              <article
                className="rounded-compact border border-line bg-surface p-3 text-sm"
                key={report.id}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold">
                    {formatMaintainerOptionLabel(report.kind)}
                  </h3>
                  <span className="text-xs font-semibold text-muted">
                    {formatMaintainerOptionLabel(report.status)}
                  </span>
                </div>
                <p className="mt-2">{report.message}</p>
                {report.contact ? (
                  <p className="mt-2 text-xs font-semibold text-muted">
                    {report.contact}
                  </p>
                ) : null}
              </article>
            ))
          ) : (
            <p className="text-sm text-muted">No backend feedback reports.</p>
          )}
        </div>
      </Panel>

      <Panel className="p-4">
        <SectionHeader
          description="Browser-local reports that were kept when cloud submission was unavailable."
          icon={<Database aria-hidden="true" size={17} />}
          title="Local fallback feedback"
        />
        {localFeedbackReports.length > 0 ? (
          <div className="mt-3 grid gap-2">
            {localFeedbackReports.slice(0, 5).map((report) => (
              <article
                className="rounded-compact border border-line bg-surface p-3"
                key={report.id}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold">
                    {formatMaintainerOptionLabel(report.kind)}
                  </h3>
                  <span className="text-xs font-semibold text-muted">
                    {report.createdAtIso}
                  </span>
                </div>
                <p className="mt-2 text-sm">{report.message}</p>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted">No local fallback reports.</p>
        )}
      </Panel>
    </section>
  )
}

function ContentIntakePreview({ state }: { state: ContentIntakeConsoleState }) {
  if (state.status === 'loading') {
    return <p className="mt-3 text-sm font-semibold text-muted">{state.message}</p>
  }

  if (state.status === 'error') {
    return (
      <div className="mt-3 rounded-compact border border-red/30 bg-red/10 p-3 text-sm text-red">
        <p className="font-bold">Could not load import packages</p>
        <ul className="mt-2 list-disc pl-5">
          {state.messages.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      </div>
    )
  }

  if (state.packages.length === 0) {
    return <p className="mt-3 text-sm text-muted">No import packages yet.</p>
  }

  return (
    <div className="mt-3 grid gap-2">
      <div className="flex flex-wrap gap-2 text-xs font-semibold text-muted">
        {summarizeContentImportPackageStates(state.packages).map((item) => (
          <span
            className="rounded-compact border border-line bg-surface px-2 py-1"
            key={item}
          >
            {item}
          </span>
        ))}
      </div>
      {state.packages.slice(0, 5).map((item) => (
        <article
          className="rounded-compact border border-line bg-surface p-3"
          key={item.id}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold">{item.title}</h3>
            <span className="text-xs font-semibold text-muted">
              {formatMaintainerOptionLabel(item.reviewStatus)}
            </span>
          </div>
          <p className="mt-1 text-xs font-semibold text-muted">
            {item.sourceName} ({formatMaintainerOptionLabel(item.sourceKind)})
          </p>
          <div className="mt-2 flex flex-wrap gap-1">
            {item.contentKinds.map((kind) => (
              <span className="rounded-compact bg-soft px-2 py-1 text-xs" key={kind}>
                {formatMaintainerOptionLabel(kind)}
              </span>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">
            {item.itemCount} items - {item.validationIssueCount} validation issues -{' '}
            {item.publishableItemCount} publishable
          </p>
        </article>
      ))}
    </div>
  )
}

function BackgroundAssetPreview({
  onReview,
  onReviewNoteChange,
  reviewNotes,
  reviewSubmissionState,
  state,
}: {
  onReview: (
    asset: CloudBackgroundAssetRecord,
    decision: BackgroundAssetReviewDecision,
  ) => void
  onReviewNoteChange: (assetId: string, note: string) => void
  reviewNotes: Readonly<Record<string, string>>
  reviewSubmissionState: BackgroundAssetReviewSubmissionState
  state: BackgroundAssetConsoleState
}) {
  if (state.status === 'loading') {
    return <p className="mt-3 text-sm font-semibold text-muted">{state.message}</p>
  }

  if (state.status === 'error') {
    return (
      <div className="mt-3 rounded-compact border border-red/30 bg-red/10 p-3 text-sm text-red">
        <p className="font-bold">Could not load background assets</p>
        <ul className="mt-2 list-disc pl-5">
          {state.messages.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      </div>
    )
  }

  if (state.assets.length === 0) {
    return <p className="mt-3 text-sm text-muted">No background assets yet.</p>
  }

  return (
    <div className="mt-3 grid gap-2">
      <div className="flex flex-wrap gap-2 text-xs font-semibold text-muted">
        {summarizeBackgroundAssetStates(state.assets).map((item) => (
          <span
            className="rounded-compact border border-line bg-surface px-2 py-1"
            key={item}
          >
            {item}
          </span>
        ))}
      </div>
      {state.assets.slice(0, 5).map((asset) => (
        <article
          className="rounded-compact border border-line bg-surface p-3"
          key={asset.id}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold">{asset.title}</h3>
            <span className="text-xs font-semibold text-muted">
              {formatMaintainerOptionLabel(asset.moderationState ?? 'review_pending')}
            </span>
          </div>
          <p className="mt-1 text-xs font-semibold text-muted">
            {formatMaintainerOptionLabel(asset.storage)}
          </p>
          <div className="mt-2 flex flex-wrap gap-1">
            {asset.tags.slice(0, 4).map((tag) => (
              <span className="rounded-compact bg-soft px-2 py-1 text-xs" key={tag.id}>
                {tag.label}
              </span>
            ))}
          </div>
          {asset.allowedOutputLooks?.length ? (
            <p className="mt-2 text-xs text-muted">
              Looks:{' '}
              {asset.allowedOutputLooks.map(formatMaintainerOptionLabel).join(', ')}
            </p>
          ) : null}
          {asset.moderationState === 'review_pending' ? (
            <BackgroundAssetReviewControls
              asset={asset}
              note={reviewNotes[asset.id] ?? ''}
              onNoteChange={onReviewNoteChange}
              onReview={onReview}
              submissionState={reviewSubmissionState}
            />
          ) : null}
        </article>
      ))}
      <BackgroundAssetRecommendationRulesPreview
        assets={state.assets}
        rules={state.rules}
      />
      {reviewSubmissionState.status === 'success' ||
      reviewSubmissionState.status === 'error' ? (
        <p
          className={[
            'rounded-compact border p-3 text-sm font-semibold',
            reviewSubmissionState.status === 'success'
              ? 'border-green/30 bg-green/10 text-green'
              : 'border-red/30 bg-red/10 text-red',
          ].join(' ')}
        >
          {reviewSubmissionState.message}
        </p>
      ) : null}
    </div>
  )
}

function BackgroundAssetRecommendationRulesPreview({
  assets,
  rules,
}: {
  assets: readonly CloudBackgroundAssetRecord[]
  rules: readonly CloudBackgroundAssetRuleRecord[]
}) {
  const assetTitleById = new Map(assets.map((asset) => [asset.id, asset.title]))

  return (
    <div className="mt-2 grid gap-2 border-t border-line pt-3">
      <div className="flex items-center gap-2">
        <ListChecks aria-hidden="true" size={16} />
        <h3 className="text-sm font-bold">Recommendation rules</h3>
      </div>
      <p className="text-sm text-muted">
        Rules decide which approved background is suggested for a content context. Higher
        priority wins when more than one rule matches.
      </p>
      {rules.length > 0 ? (
        <div className="grid gap-2">
          {rules.slice(0, 5).map((rule) => (
            <article
              className="rounded-compact border border-line bg-soft p-3 text-sm"
              key={rule.id}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-bold">
                  {assetTitleById.get(rule.assetId) ?? rule.assetId}
                </h4>
                <span className="text-xs font-semibold text-muted">
                  Priority {rule.priority ?? 0}
                </span>
              </div>
              <p className="mt-1 text-xs font-semibold text-muted">
                {formatBackgroundAssetRuleTarget(rule.target)}
              </p>
            </article>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted">No recommendation rules yet.</p>
      )}
    </div>
  )
}

function BackgroundAssetReviewControls({
  asset,
  note,
  onNoteChange,
  onReview,
  submissionState,
}: {
  asset: CloudBackgroundAssetRecord
  note: string
  onNoteChange: (assetId: string, note: string) => void
  onReview: (
    asset: CloudBackgroundAssetRecord,
    decision: BackgroundAssetReviewDecision,
  ) => void
  submissionState: BackgroundAssetReviewSubmissionState
}) {
  const isSubmitting =
    submissionState.status === 'submitting' && submissionState.assetId === asset.id
  const errorMessage =
    submissionState.status === 'error' && submissionState.assetId === asset.id
      ? submissionState.message
      : ''
  const canReview = Boolean(note.trim()) && !isSubmitting

  return (
    <div className="mt-3 grid gap-2 border-t border-line pt-3">
      <label className="grid gap-1.5">
        <span className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
          Review note
        </span>
        <textarea
          className="min-h-20 rounded-compact border border-line bg-surface px-3 py-2 text-sm"
          onChange={(event) => onNoteChange(asset.id, event.target.value)}
          placeholder="Why this asset should be approved or rejected."
          title="Required before approving or rejecting this asset."
          value={note}
        />
      </label>
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          disabled={!canReview}
          onClick={() => onReview(asset, 'rejected')}
          size="sm"
          title="Reject this pending background asset."
        >
          Reject
        </Button>
        <Button
          disabled={!canReview}
          intent="primary"
          onClick={() => onReview(asset, 'approved_public')}
          size="sm"
          title="Approve this pending background asset for recommendation rules."
        >
          {isSubmitting ? 'Saving' : 'Approve'}
        </Button>
      </div>
      {errorMessage ? (
        <p className="rounded-compact border border-red/30 bg-red/10 p-2 text-xs font-semibold text-red">
          {errorMessage}
        </p>
      ) : null}
    </div>
  )
}

function getBackgroundAssetReviewSuccessMessage(
  decision: BackgroundAssetReviewDecision,
): string {
  return decision === 'approved_public'
    ? 'Background asset approved.'
    : 'Background asset rejected.'
}

function getBackgroundAssetIntakeReadinessMessage(
  form: BackgroundAssetIntakeFormState,
): string {
  if (form.src.trim() && !isPersistableBackgroundAssetSrc(form.src)) {
    return 'Use a hosted or same-origin asset URL, not a browser data or object URL.'
  }

  if (form.storage === 'admin-upload' && form.processedUploadStatus !== 'uploaded') {
    return 'Processed admin uploads need the R2 upload endpoint before saving metadata.'
  }

  return 'Title, image URL, source label, license, and one output look are required.'
}

const backgroundAssetRenderingPresetOptions = [
  {
    description: 'Dark overlay for full-screen presentation.',
    id: 'full-screen-safe',
    label: 'Full screen safe',
    patch: {
      allowedOutputLooks: ['full'],
      minContrastRatio: '4.5',
      recommendedOverlay: 'dark',
      recommendedOverlayOpacity: '0.45',
    },
  },
  {
    description: 'Stronger panel treatment for full and lower-third output.',
    id: 'lower-third-safe',
    label: 'Lower-third safe',
    patch: {
      allowedOutputLooks: ['full', 'lower-third'],
      minContrastRatio: '4.5',
      recommendedOverlay: 'solid-panel',
      recommendedOverlayOpacity: '0.62',
    },
  },
  {
    description: 'Light treatment for alerts and simple notices.',
    id: 'light-announcement',
    label: 'Light announcement',
    patch: {
      allowedOutputLooks: ['full'],
      minContrastRatio: '4.5',
      recommendedOverlay: 'light',
      recommendedOverlayOpacity: '0.3',
    },
  },
] as const satisfies readonly {
  description: string
  id: string
  label: string
  patch: Pick<
    BackgroundAssetIntakeFormState,
    | 'allowedOutputLooks'
    | 'minContrastRatio'
    | 'recommendedOverlay'
    | 'recommendedOverlayOpacity'
  >
}[]

function BackgroundAssetIntakeForm({
  form,
  onChange,
  onSubmit,
  submissionState,
  uploadRepository,
}: {
  form: BackgroundAssetIntakeFormState
  onChange: (form: BackgroundAssetIntakeFormState) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  submissionState: BackgroundAssetSubmissionState
  uploadRepository?: BackgroundAssetUploadRepository | undefined
}) {
  const canSubmit =
    isBackgroundAssetIntakeFormReady(form) && submissionState.status !== 'submitting'
  const hasExportOnlyVariants = form.processedUploadStatus === 'export_only'

  return (
    <details className="mt-4 border-t border-line pt-4">
      <summary
        className="cursor-pointer rounded-compact px-1 py-2 text-sm font-bold marker:text-muted hover:bg-soft"
        title="Open the metadata form for a new hosted background image."
      >
        Add asset metadata
        <span className="ml-2 font-normal text-muted">
          Stage a hosted image for review.
        </span>
      </summary>

      <form className="mt-3 grid gap-3" onSubmit={onSubmit}>
        <BackgroundImageEditor
          form={form}
          onFormChange={onChange}
          uploadRepository={uploadRepository}
        />

        {hasExportOnlyVariants ? (
          <p className="rounded-compact border border-saffron/40 bg-saffron/10 p-3 text-sm font-semibold text-muted">
            Processed variants are prepared locally. Save is disabled until the R2 upload
            endpoint reports a persisted asset.
          </p>
        ) : null}

        <div className="grid gap-3 rounded-compact border border-line bg-soft p-3">
          <div className="grid gap-3 md:grid-cols-2">
            <label className="grid gap-1.5">
              <span className="text-sm font-semibold">Title</span>
              <input
                className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                onChange={(event) => onChange({ ...form, title: event.target.value })}
                placeholder="Ashura dome"
                title="A short name admins can recognize in the review queue."
                value={form.title}
              />
            </label>
            <label className="grid gap-1.5">
              <span className="text-sm font-semibold">Image URL</span>
              <input
                className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                onChange={(event) =>
                  onChange({
                    ...form,
                    processedUploadStatus: 'none',
                    processedUploadVariants: [],
                    src: event.target.value,
                  })
                }
                placeholder="https://..."
                title="Public image URL to preview and store as background metadata."
                type="url"
                value={form.src}
              />
            </label>
          </div>
          <label className="grid gap-1.5">
            <span className="text-sm font-semibold">Search tags</span>
            <input
              className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
              onChange={(event) => onChange({ ...form, tags: event.target.value })}
              placeholder="ashura, karbala"
              title="Comma-separated labels for search and recommendation matching."
              value={form.tags}
            />
          </label>
        </div>

        <div className="grid gap-3 rounded-compact border border-line bg-surface p-3">
          <div className="grid gap-3 md:grid-cols-2">
            <label className="grid gap-1.5">
              <span className="text-sm font-semibold">Source label</span>
              <input
                className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                onChange={(event) =>
                  onChange({ ...form, sourceLabel: event.target.value })
                }
                placeholder="Local photographer"
                title="Who or what supplied this image."
                value={form.sourceLabel}
              />
            </label>
            <label className="grid gap-1.5">
              <span className="text-sm font-semibold">License</span>
              <input
                className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                onChange={(event) => onChange({ ...form, license: event.target.value })}
                placeholder="Used with permission"
                title="The license or permission basis for this image."
                value={form.license}
              />
            </label>
          </div>

          <details className="rounded-compact border border-line bg-soft p-3">
            <summary className="cursor-pointer text-sm font-bold marker:text-muted">
              Optional source details
            </summary>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <label className="grid gap-1.5">
                <span className="text-sm font-semibold">Source URL</span>
                <input
                  className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                  onChange={(event) =>
                    onChange({ ...form, sourceUrl: event.target.value })
                  }
                  placeholder="https://..."
                  title="Optional URL for provenance or license review."
                  type="url"
                  value={form.sourceUrl}
                />
              </label>
              <label className="grid gap-1.5">
                <span className="text-sm font-semibold">Credit</span>
                <input
                  className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                  onChange={(event) => onChange({ ...form, credit: event.target.value })}
                  placeholder="Photo by..."
                  title="Optional public credit text."
                  value={form.credit}
                />
              </label>
            </div>
          </details>
        </div>

        <div className="grid gap-2 rounded-compact border border-line bg-soft p-3">
          <div className="flex items-center gap-2">
            <Sparkles aria-hidden="true" size={16} />
            <h4 className="text-sm font-bold">Rendering defaults</h4>
          </div>
          <div className="grid gap-2 md:grid-cols-3">
            {backgroundAssetRenderingPresetOptions.map((preset) => (
              <button
                className={cn(
                  'grid min-h-20 gap-1 rounded-compact border bg-surface p-3 text-left text-sm transition hover:border-saffron/60 hover:bg-saffron/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-saffron',
                  backgroundAssetRenderingPresetMatchesForm(form, preset.patch)
                    ? 'border-saffron bg-saffron/10'
                    : 'border-line',
                )}
                key={preset.id}
                onClick={() => onChange({ ...form, ...preset.patch })}
                type="button"
              >
                <span className="font-bold">{preset.label}</span>
                <span className="text-xs text-muted">{preset.description}</span>
              </button>
            ))}
          </div>

          <details className="rounded-compact border border-line bg-surface p-3">
            <summary className="cursor-pointer text-sm font-bold marker:text-muted">
              <span className="inline-flex items-center gap-2">
                <SlidersHorizontal aria-hidden="true" size={16} />
                Advanced rendering settings
              </span>
            </summary>
            <div className="mt-3 grid gap-3">
              <div className="grid gap-3 md:grid-cols-2">
                <FilterSelect
                  label="Storage"
                  onChange={(storage) =>
                    onChange({
                      ...form,
                      storage: storage as BackgroundAssetIntakeFormState['storage'],
                      ...(storage === form.storage
                        ? {}
                        : {
                            processedUploadStatus: 'none',
                            processedUploadVariants: [],
                          }),
                    })
                  }
                  options={backgroundAssetIntakeStorageOptions}
                  value={form.storage}
                />
                <FilterSelect
                  label="Overlay"
                  onChange={(recommendedOverlay) =>
                    onChange({
                      ...form,
                      recommendedOverlay:
                        recommendedOverlay as BackgroundAssetIntakeFormState['recommendedOverlay'],
                    })
                  }
                  options={backgroundAssetIntakeOverlayOptions}
                  value={form.recommendedOverlay}
                />
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <label className="grid gap-1.5">
                  <span className="text-sm font-semibold">Minimum contrast</span>
                  <input
                    className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                    inputMode="decimal"
                    onChange={(event) =>
                      onChange({ ...form, minContrastRatio: event.target.value })
                    }
                    placeholder="4.5"
                    title="Minimum text contrast ratio expected over this background."
                    value={form.minContrastRatio}
                  />
                </label>
                <label className="grid gap-1.5">
                  <span className="text-sm font-semibold">Overlay opacity</span>
                  <input
                    className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                    inputMode="decimal"
                    onChange={(event) =>
                      onChange({
                        ...form,
                        recommendedOverlayOpacity: event.target.value,
                      })
                    }
                    placeholder="0.45"
                    title="Suggested overlay opacity from 0 to 1."
                    value={form.recommendedOverlayOpacity}
                  />
                </label>
              </div>

              <fieldset className="grid gap-2">
                <legend className="text-sm font-semibold">Allowed looks</legend>
                <div className="flex flex-wrap gap-3">
                  {backgroundAssetIntakeOutputLookOptions.map((look) => (
                    <label
                      className="flex items-center gap-2 text-sm font-semibold text-muted"
                      key={look}
                    >
                      <input
                        checked={form.allowedOutputLooks.includes(look)}
                        className="size-4 accent-saffron"
                        onChange={() =>
                          onChange({
                            ...form,
                            allowedOutputLooks: toggleBackgroundAssetOutputLook(
                              form.allowedOutputLooks,
                              look,
                            ),
                          })
                        }
                        type="checkbox"
                      />
                      {formatMaintainerOptionLabel(look)}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          </details>
        </div>

        <label className="grid gap-1.5">
          <span className="text-sm font-semibold">Review note</span>
          <textarea
            className="min-h-24 rounded-compact border border-line bg-surface px-3 py-2 text-base"
            onChange={(event) => onChange({ ...form, reviewNote: event.target.value })}
            placeholder="Why this asset is safe to review or approve."
            title="Internal note carried into the audit event."
            value={form.reviewNote}
          />
        </label>

        {submissionState.status !== 'idle' ? (
          <p
            className={[
              'rounded-compact border p-3 text-sm font-semibold',
              submissionState.status === 'success'
                ? 'border-green/30 bg-green/10 text-green'
                : submissionState.status === 'error'
                  ? 'border-red/30 bg-red/10 text-red'
                  : 'border-line bg-soft text-muted',
            ].join(' ')}
          >
            {submissionState.message}
          </p>
        ) : null}

        <div className="flex justify-end">
          <Button disabled={!canSubmit} intent="primary" type="submit">
            <Upload aria-hidden="true" size={16} />
            {submissionState.status === 'submitting' ? 'Saving' : 'Save for review'}
          </Button>
        </div>
      </form>
    </details>
  )
}

function backgroundAssetRenderingPresetMatchesForm(
  form: BackgroundAssetIntakeFormState,
  patch: Pick<
    BackgroundAssetIntakeFormState,
    | 'allowedOutputLooks'
    | 'minContrastRatio'
    | 'recommendedOverlay'
    | 'recommendedOverlayOpacity'
  >,
): boolean {
  return (
    form.minContrastRatio === patch.minContrastRatio &&
    form.recommendedOverlay === patch.recommendedOverlay &&
    form.recommendedOverlayOpacity === patch.recommendedOverlayOpacity &&
    form.allowedOutputLooks.length === patch.allowedOutputLooks.length &&
    patch.allowedOutputLooks.every((look) => form.allowedOutputLooks.includes(look))
  )
}

function BackgroundAssetRuleForm({
  assets,
  form,
  onChange,
  onSubmit,
  submissionState,
}: {
  assets: readonly CloudBackgroundAssetRecord[]
  form: BackgroundAssetRuleFormState
  onChange: (form: BackgroundAssetRuleFormState) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  submissionState: BackgroundAssetRuleSubmissionState
}) {
  const [assetSearchTerm, setAssetSearchTerm] = useState('')
  const approvedAssets = useMemo(
    () => filterApprovedBackgroundAssetsForRuleSearch({ assets, term: '' }),
    [assets],
  )
  const searchedAssets = useMemo(
    () =>
      filterApprovedBackgroundAssetsForRuleSearch({
        assets,
        term: assetSearchTerm,
      }),
    [assets, assetSearchTerm],
  )
  const selectedAsset =
    approvedAssets.find((asset) => asset.id === form.assetId) ?? null
  const assetOptions =
    selectedAsset && !searchedAssets.some((asset) => asset.id === selectedAsset.id)
      ? [selectedAsset, ...searchedAssets]
      : searchedAssets
  const suggestions = getBackgroundAssetRuleSuggestionsForAsset(selectedAsset)
  const selectedSuggestion = suggestions.find((suggestion) =>
    backgroundAssetRuleSuggestionMatchesForm(suggestion, form),
  )
  const targetValueOptions = getBackgroundAssetRuleTargetValueOptions(form.targetType)
  const needsTargetValue = form.targetType !== 'global'
  const canSubmit =
    approvedAssets.length > 0 &&
    isBackgroundAssetRuleFormReady(form) &&
    submissionState.status !== 'submitting'

  function handleAssetChange(assetId: string): void {
    const nextAsset = approvedAssets.find((asset) => asset.id === assetId) ?? null
    const [defaultSuggestion] = getBackgroundAssetRuleSuggestionsForAsset(nextAsset)

    onChange(
      defaultSuggestion
        ? applyBackgroundAssetRuleSuggestion(
            {
              ...form,
              assetId,
            },
            defaultSuggestion,
          )
        : {
            ...form,
            assetId,
          },
    )
  }

  function handleSuggestionApply(suggestion: BackgroundAssetRuleSuggestion): void {
    onChange(applyBackgroundAssetRuleSuggestion(form, suggestion))
  }

  return (
    <details
      className="mt-4 border-t border-line pt-4"
      open={approvedAssets.length === 0}
    >
      <summary
        className="cursor-pointer rounded-compact px-1 py-2 text-sm font-bold marker:text-muted hover:bg-soft"
        title="Open the form for mapping an approved background to a content context."
      >
        <span className="inline-flex items-center gap-2">
          <ListChecks aria-hidden="true" size={16} />
          Add recommendation rule
        </span>
        <span className="ml-2 font-normal text-muted">
          Choose when an approved asset should be suggested.
        </span>
      </summary>

      <form className="mt-3 grid gap-3" onSubmit={onSubmit}>
        <div className="grid gap-3 rounded-compact border border-line bg-soft p-3">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(16rem,0.8fr)]">
            <label className="grid gap-1.5">
              <span className="text-sm font-semibold">Search approved assets</span>
              <span className="relative">
                <Search
                  aria-hidden="true"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                  size={16}
                />
                <input
                  className="h-11 w-full rounded-compact border border-line bg-surface px-3 pl-9 text-base"
                  onChange={(event) => setAssetSearchTerm(event.target.value)}
                  placeholder="ashura, quran, dome"
                  title="Filter approved backgrounds by title, source, or tag."
                  value={assetSearchTerm}
                />
              </span>
            </label>
            <FormSelect
              label="Approved asset"
              onChange={handleAssetChange}
              options={assetOptions.map((asset) => ({
                label: asset.title,
                value: asset.id,
              }))}
              placeholder={
                approvedAssets.length > 0
                  ? 'Choose approved asset'
                  : 'No approved assets yet'
              }
              value={form.assetId}
            />
          </div>

          <p className="text-xs font-semibold text-muted">
            {searchedAssets.length} of {approvedAssets.length} approved assets match.
          </p>

          {selectedAsset ? (
            <SelectedBackgroundAssetSummary asset={selectedAsset} />
          ) : (
            <p className="rounded-compact border border-line bg-surface p-3 text-sm text-muted">
              Choose an approved asset to see suggested recommendation rules.
            </p>
          )}
        </div>

        {selectedAsset ? (
          <div className="grid gap-2 rounded-compact border border-line bg-surface p-3">
            <div className="flex items-center gap-2">
              <Sparkles aria-hidden="true" size={16} />
              <h4 className="text-sm font-bold">Suggested mappings</h4>
            </div>
            <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
              {suggestions.map((suggestion) => (
                <button
                  className={cn(
                    'grid min-h-28 gap-1 rounded-compact border bg-soft p-3 text-left text-sm transition hover:border-saffron/60 hover:bg-saffron/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-saffron',
                    backgroundAssetRuleSuggestionMatchesForm(suggestion, form)
                      ? 'border-saffron bg-saffron/10'
                      : 'border-line',
                  )}
                  key={suggestion.id}
                  onClick={() => handleSuggestionApply(suggestion)}
                  type="button"
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="font-bold">{suggestion.label}</span>
                    <span className="rounded-compact border border-line bg-surface px-1.5 py-0.5 text-[0.68rem] font-bold uppercase tracking-[0.1em] text-muted">
                      {formatMaintainerOptionLabel(suggestion.confidence)}
                    </span>
                  </span>
                  <span className="text-xs font-semibold text-muted">
                    {formatMaintainerOptionLabel(suggestion.targetType)}
                  </span>
                  <span className="text-xs text-muted">{suggestion.description}</span>
                </button>
              ))}
            </div>
            {selectedSuggestion ? (
              <p className="rounded-compact border border-green/30 bg-green/10 p-2 text-xs font-semibold text-green">
                Current mapping: {selectedSuggestion.label} - priority{' '}
                {form.priority || '0'}
              </p>
            ) : null}
          </div>
        ) : null}

        <details className="rounded-compact border border-line bg-surface p-3">
          <summary className="cursor-pointer text-sm font-bold marker:text-muted">
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal aria-hidden="true" size={16} />
              Fine-tune manually
            </span>
          </summary>
          <div className="mt-3 grid gap-3">
            <div className="grid gap-3 md:grid-cols-2">
              <FormSelect
                label="Apply when"
                onChange={(targetType) =>
                  onChange({
                    ...form,
                    targetType: targetType as BackgroundAssetRuleTargetType,
                    targetValue: '',
                  })
                }
                options={backgroundAssetRuleTargetTypeOptions.map((targetType) => ({
                  label: formatMaintainerOptionLabel(targetType),
                  value: targetType,
                }))}
                placeholder="Choose rule scope"
                value={form.targetType}
              />
              <label className="grid gap-1.5">
                <span className="text-sm font-semibold">Priority</span>
                <input
                  className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                  inputMode="numeric"
                  onChange={(event) =>
                    onChange({ ...form, priority: event.target.value })
                  }
                  placeholder="10"
                  title="Higher priority wins when more than one rule matches."
                  value={form.priority}
                />
              </label>
            </div>

            {needsTargetValue && targetValueOptions ? (
              <FormSelect
                label="Matching value"
                onChange={(targetValue) => onChange({ ...form, targetValue })}
                options={targetValueOptions.map((targetValue) => ({
                  label: formatMaintainerOptionLabel(targetValue),
                  value: targetValue,
                }))}
                placeholder="Choose matching value"
                value={form.targetValue}
              />
            ) : needsTargetValue ? (
              <label className="grid gap-1.5">
                <span className="text-sm font-semibold">Matching value</span>
                <input
                  className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
                  onChange={(event) =>
                    onChange({ ...form, targetValue: event.target.value })
                  }
                  placeholder={
                    form.targetType === 'work'
                      ? 'ziyarat:ashura'
                      : 'template-tag:karbala-ashura'
                  }
                  title="Use the work ID or tag ID this rule should match."
                  value={form.targetValue}
                />
              </label>
            ) : null}
          </div>
        </details>

        <label className="grid gap-1.5">
          <span className="text-sm font-semibold">Admin note</span>
          <textarea
            className="min-h-20 rounded-compact border border-line bg-surface px-3 py-2 text-base"
            onChange={(event) => onChange({ ...form, reason: event.target.value })}
            placeholder="Why this background should be recommended here."
            title="Internal audit note for this rule change."
            value={form.reason}
          />
        </label>

        {submissionState.status !== 'idle' ? (
          <p
            className={[
              'rounded-compact border p-3 text-sm font-semibold',
              submissionState.status === 'success'
                ? 'border-green/30 bg-green/10 text-green'
                : submissionState.status === 'error'
                  ? 'border-red/30 bg-red/10 text-red'
                  : 'border-line bg-soft text-muted',
            ].join(' ')}
          >
            {submissionState.message}
          </p>
        ) : null}

        {approvedAssets.length === 0 ? (
          <p className="rounded-compact border border-line bg-soft p-3 text-sm text-muted">
            Approve an asset before saving recommendation rules.
          </p>
        ) : null}

        <div className="flex justify-end">
          <Button disabled={!canSubmit} intent="primary" type="submit">
            <ListChecks aria-hidden="true" size={16} />
            {submissionState.status === 'submitting'
              ? 'Saving'
              : 'Save recommendation rule'}
          </Button>
        </div>
      </form>
    </details>
  )
}

function SelectedBackgroundAssetSummary({
  asset,
}: {
  asset: CloudBackgroundAssetRecord
}) {
  return (
    <div className="grid gap-3 rounded-compact border border-line bg-surface p-3 md:grid-cols-[10rem_minmax(0,1fr)]">
      <div
        aria-label={`${asset.title} preview`}
        className="aspect-video rounded-compact border border-line bg-soft bg-cover bg-center"
        role="img"
        style={{ backgroundImage: `url(${JSON.stringify(asset.src)})` }}
      />
      <div className="min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold">{asset.title}</h4>
            <p className="mt-1 text-xs font-semibold text-muted">
              {asset.source.label}
            </p>
          </div>
          <span className="rounded-compact border border-line bg-soft px-2 py-1 text-xs font-semibold text-muted">
            {formatMaintainerOptionLabel(asset.recommendedOverlay)}
          </span>
        </div>
        {asset.tags.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1">
            {asset.tags.slice(0, 6).map((tag) => (
              <span
                className="rounded-compact bg-soft px-2 py-1 text-xs font-semibold"
                key={tag.id}
              >
                {tag.label}
              </span>
            ))}
          </div>
        ) : null}
        {asset.allowedOutputLooks?.length ? (
          <p className="mt-2 text-xs text-muted">
            Looks: {asset.allowedOutputLooks.map(formatMaintainerOptionLabel).join(', ')}
          </p>
        ) : null}
      </div>
    </div>
  )
}

function backgroundAssetRuleSuggestionMatchesForm(
  suggestion: BackgroundAssetRuleSuggestion,
  form: BackgroundAssetRuleFormState,
): boolean {
  return (
    suggestion.targetType === form.targetType &&
    suggestion.targetValue === form.targetValue
  )
}

function PlatformAdminSections({
  adminState,
  onWorkspaceRequestApprove,
  onWorkspaceRequestReject,
  onWorkspaceRequestReviewFormChange,
  workspaceRequestReviewForms,
  workspaceRequestReviewSubmissionState,
}: {
  adminState: Extract<MaintainerAdminState, { status: 'ready' }>
  onWorkspaceRequestApprove: (request: CloudWorkspaceAccessRequest) => void
  onWorkspaceRequestReject: (request: CloudWorkspaceAccessRequest) => void
  onWorkspaceRequestReviewFormChange: (
    requestId: string,
    form: WorkspaceRequestReviewFormState,
  ) => void
  workspaceRequestReviewForms: Readonly<Record<string, WorkspaceRequestReviewFormState>>
  workspaceRequestReviewSubmissionState: WorkspaceRequestReviewSubmissionState
}) {
  return (
    <section
      aria-labelledby="maintainer-console-platform-tab"
      className="grid gap-4 lg:grid-cols-2"
      id="maintainer-console-platform-panel"
      role="tabpanel"
    >
      <Panel className="p-4">
        <SectionHeader
          description="Requests from signed-in users who need a workspace created or approved."
          title="Workspace requests"
        />
        <div className="mt-3 grid gap-2">
          {adminState.workspaceRequests.length > 0 ? (
            adminState.workspaceRequests.map((request) => (
              <article
                className="rounded-compact border border-line bg-surface p-3 text-sm"
                key={request.id}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold">{request.requestedWorkspaceName}</h3>
                  <span className="text-xs font-semibold text-muted">
                    {formatMaintainerOptionLabel(request.status)}
                  </span>
                </div>
                {request.contact ? (
                  <p className="mt-1 text-xs font-semibold text-muted">
                    {request.contact}
                  </p>
                ) : null}
                {request.message ? <p className="mt-2">{request.message}</p> : null}
                {request.workspaceId ? (
                  <p className="mt-2 text-xs font-semibold text-muted">
                    Workspace: {request.workspaceId}
                  </p>
                ) : null}
                {request.reviewNote ? (
                  <p className="mt-2 rounded-compact border border-line bg-soft p-2 text-xs font-semibold text-muted">
                    Review note: {request.reviewNote}
                  </p>
                ) : null}
                {request.status === 'new' ? (
                  <WorkspaceRequestReviewControls
                    form={
                      workspaceRequestReviewForms[request.id] ??
                      createWorkspaceRequestReviewFormState(request)
                    }
                    message={getWorkspaceRequestReviewSubmissionMessage(
                      workspaceRequestReviewSubmissionState,
                      request.id,
                    )}
                    onApprove={() => onWorkspaceRequestApprove(request)}
                    onChange={(form) =>
                      onWorkspaceRequestReviewFormChange(request.id, form)
                    }
                    onReject={() => onWorkspaceRequestReject(request)}
                    request={request}
                    submissionState={workspaceRequestReviewSubmissionState}
                  />
                ) : null}
              </article>
            ))
          ) : (
            <p className="text-sm text-muted">No workspace requests.</p>
          )}
        </div>
      </Panel>

      <Panel className="p-4">
        <SectionHeader
          description="Recent platform-admin actions written through the audit boundary."
          title="Audit events"
        />
        <div className="mt-3 grid gap-2">
          {adminState.auditEvents.length > 0 ? (
            adminState.auditEvents.map((event) => (
              <article
                className="rounded-compact border border-line bg-surface p-3 text-sm"
                key={event.id}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold">{formatMaintainerOptionLabel(event.kind)}</h3>
                  <span className="text-xs font-semibold text-muted">
                    {formatMaintainerOptionLabel(event.target.type)}
                  </span>
                </div>
                <p className="mt-1 text-xs font-semibold text-muted">{event.target.id}</p>
                {event.reason ? <p className="mt-2">{event.reason}</p> : null}
              </article>
            ))
          ) : (
            <p className="text-sm text-muted">No audit events.</p>
          )}
        </div>
      </Panel>
    </section>
  )
}

function WorkspaceRequestReviewControls({
  form,
  message,
  onApprove,
  onChange,
  onReject,
  request,
  submissionState,
}: {
  form: WorkspaceRequestReviewFormState
  message: string | null
  onApprove: () => void
  onChange: (form: WorkspaceRequestReviewFormState) => void
  onReject: () => void
  request: CloudWorkspaceAccessRequest
  submissionState: WorkspaceRequestReviewSubmissionState
}) {
  const isSubmitting =
    submissionState.status === 'submitting' && submissionState.requestId === request.id
  const approveDisabled = isSubmitting || !isWorkspaceRequestApprovalFormReady(form)
  const rejectDisabled = isSubmitting

  return (
    <div className="mt-3 grid gap-3 rounded-compact border border-line bg-soft p-3">
      <p className="text-xs font-semibold text-muted">
        Approving creates the workspace and makes this requester the first workspace
        admin.
      </p>
      <label className="grid gap-1.5">
        <span className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
          Workspace slug
        </span>
        <input
          className="h-10 rounded-compact border border-line bg-surface px-3 text-sm font-semibold"
          onChange={(event) => onChange({ ...form, workspaceSlug: event.target.value })}
          value={form.workspaceSlug}
        />
      </label>
      <label className="grid gap-1.5">
        <span className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
          Location label
        </span>
        <input
          className="h-10 rounded-compact border border-line bg-surface px-3 text-sm font-semibold"
          onChange={(event) => onChange({ ...form, locationLabel: event.target.value })}
          placeholder="Optional"
          value={form.locationLabel}
        />
      </label>
      <label className="grid gap-1.5">
        <span className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
          Review note
        </span>
        <textarea
          className="min-h-20 rounded-compact border border-line bg-surface px-3 py-2 text-sm font-semibold"
          onChange={(event) => onChange({ ...form, reviewNote: event.target.value })}
          placeholder="Optional context for the audit log"
          value={form.reviewNote}
        />
      </label>
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          disabled={rejectDisabled}
          intent="secondary"
          onClick={onReject}
          size="sm"
          title="Reject this workspace request."
        >
          <XCircle aria-hidden="true" size={16} />
          Reject
        </Button>
        <Button
          disabled={approveDisabled}
          intent="primary"
          onClick={onApprove}
          size="sm"
          title="Approve and create this workspace."
        >
          <CheckCircle2 aria-hidden="true" size={16} />
          Approve request
        </Button>
      </div>
      {message ? (
        <p className="rounded-compact border border-line bg-surface p-2 text-xs font-semibold text-muted">
          {message}
        </p>
      ) : null}
    </div>
  )
}

function MetricBlock({ label, value }: { label: string; value: number | string }) {
  return (
    <Panel className="p-4">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </Panel>
  )
}

function FilterSelect({
  label,
  onChange,
  options,
  value,
}: {
  label: string
  onChange: (value: string) => void
  options: readonly string[]
  value: string
}) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-semibold">{label}</span>
      <select
        className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        <option value="all">All</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {formatMaintainerOptionLabel(option)}
          </option>
        ))}
      </select>
    </label>
  )
}

function FormSelect({
  label,
  onChange,
  options,
  placeholder,
  value,
}: {
  label: string
  onChange: (value: string) => void
  options: readonly { label: string; value: string }[]
  placeholder?: string
  value: string
}) {
  return (
    <label className="grid gap-1.5">
      <span className="text-sm font-semibold">{label}</span>
      <select
        className="h-11 rounded-compact border border-line bg-surface px-3 text-base"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

function getBackgroundAssetRuleTargetValueOptions(
  targetType: BackgroundAssetRuleTargetType,
): readonly string[] | null {
  switch (targetType) {
    case 'content_kind':
      return contentKinds
    case 'output_look':
      return outputLookKinds
    case 'source_kind':
      return sourceKinds
    case 'global':
    case 'tag':
    case 'work':
      return null
  }
}

function toggleBackgroundAssetOutputLook(
  current: readonly OutputLookKind[],
  look: OutputLookKind,
): readonly OutputLookKind[] {
  return current.includes(look)
    ? current.filter((item) => item !== look)
    : [...current, look]
}

function formatMaintainerOptionLabel(value: string): string {
  return value
    .split(/[-_]/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function CorpusResultsTable({
  items,
}: {
  items: readonly MaintainerCorpusItemPreview[]
}) {
  if (items.length === 0) {
    return (
      <Panel className="p-4">
        <p className="text-sm text-muted">No corpus rows matched.</p>
      </Panel>
    )
  }

  return (
    <Panel className="overflow-hidden">
      <div className="grid gap-3 p-3 md:hidden">
        {items.map((item) => (
          <article
            className="rounded-compact border border-line bg-surface p-3"
            key={item.id}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold">{item.workTitle}</h2>
                <p className="mt-1 text-xs text-muted">{item.id}</p>
              </div>
              <span className="rounded-compact border border-line px-2 py-1 text-xs font-semibold text-muted">
                {formatMaintainerOptionLabel(item.moderationState)}
              </span>
            </div>
            <dl className="mt-3 grid gap-2 text-sm">
              <div className="grid grid-cols-[92px_1fr] gap-2">
                <dt className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
                  Reference
                </dt>
                <dd>{item.referenceLabel}</dd>
              </div>
              <div className="grid grid-cols-[92px_1fr] gap-2">
                <dt className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
                  Kind
                </dt>
                <dd>{formatMaintainerOptionLabel(item.workKind)}</dd>
              </div>
              <div className="grid grid-cols-[92px_1fr] gap-2">
                <dt className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
                  Source
                </dt>
                <dd>{formatMaintainerOptionLabel(item.sourceKind)}</dd>
              </div>
            </dl>
            <p className="mt-3 text-sm">{item.textPreview}</p>
          </article>
        ))}
      </div>
      <div className="hidden overflow-x-auto md:block">
        <table className="min-w-full border-collapse text-left text-sm">
          <thead className="border-b border-line bg-surface">
            <tr>
              <TableHeader>Work</TableHeader>
              <TableHeader>Reference</TableHeader>
              <TableHeader>Kind</TableHeader>
              <TableHeader>Source</TableHeader>
              <TableHeader>State</TableHeader>
              <TableHeader>Preview</TableHeader>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr className="border-b border-line align-top" key={item.id}>
                <TableCell>
                  <p className="font-bold">{item.workTitle}</p>
                  <p className="mt-1 text-xs text-muted">{item.id}</p>
                </TableCell>
                <TableCell>{item.referenceLabel}</TableCell>
                <TableCell>{formatMaintainerOptionLabel(item.workKind)}</TableCell>
                <TableCell>{formatMaintainerOptionLabel(item.sourceKind)}</TableCell>
                <TableCell>{formatMaintainerOptionLabel(item.moderationState)}</TableCell>
                <TableCell>
                  <p className="max-w-xl text-sm">{item.textPreview}</p>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-xs font-bold uppercase tracking-[0.12em] text-muted">
                      Payload
                    </summary>
                    <pre className="mt-2 max-h-64 overflow-auto rounded-compact bg-ink p-3 text-xs text-surface">
                      {item.payloadPreview}
                    </pre>
                  </details>
                </TableCell>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}

function TableHeader({ children }: { children: ReactNode }) {
  return <th className="px-3 py-2 text-xs uppercase tracking-[0.12em]">{children}</th>
}

function TableCell({ children }: { children: ReactNode }) {
  return <td className="px-3 py-3">{children}</td>
}

function summarizeBackgroundAssetStates(
  assets: readonly CloudBackgroundAssetRecord[],
): readonly string[] {
  const counts = new Map<string, number>()

  for (const asset of assets) {
    const key = asset.moderationState ?? 'review_pending'
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  return [...counts.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([state, count]) => `${formatMaintainerOptionLabel(state)}: ${count}`)
}

function summarizeContentImportPackageStates(
  packages: readonly CloudContentImportPackageRecord[],
): readonly string[] {
  const counts = new Map<string, number>()

  for (const item of packages) {
    counts.set(item.reviewStatus, (counts.get(item.reviewStatus) ?? 0) + 1)
  }

  return [...counts.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([state, count]) => `${formatMaintainerOptionLabel(state)}: ${count}`)
}

function filtersToSearchInput(
  filters: MaintainerConsoleFilters,
): MaintainerCorpusSearchInput {
  type ModerationFilter = Exclude<
    MaintainerCorpusSearchInput['moderationState'],
    undefined
  >
  type SourceFilter = Exclude<MaintainerCorpusSearchInput['sourceKind'], undefined>
  type WorkFilter = Exclude<MaintainerCorpusSearchInput['workKind'], undefined>

  const input: MaintainerCorpusSearchInput = {
    limit: 50,
    term: filters.term,
  }

  if (filters.moderationState) {
    input.moderationState = filters.moderationState as ModerationFilter
  }

  if (filters.sourceKind) {
    input.sourceKind = filters.sourceKind as SourceFilter
  }

  if (filters.workKind) {
    input.workKind = filters.workKind as WorkFilter
  }

  return input
}

function getRenderedAdminState({
  adminState,
  authState,
  setupErrors,
}: {
  adminState: MaintainerAdminState
  authState: ReturnType<typeof useCloudAuth>['state']
  setupErrors: readonly string[]
}): MaintainerAdminState {
  if (authState.status === 'signed-in') {
    return setupErrors.length > 0
      ? { status: 'error', messages: setupErrors }
      : adminState
  }

  if (authState.status === 'signed-out') {
    return { status: 'signed-out' }
  }

  if (authState.status === 'unconfigured') {
    return { status: 'error', messages: authState.errors }
  }

  if (authState.status === 'error') {
    return { status: 'error', messages: [authState.message] }
  }

  return { status: 'loading', message: 'Checking platform admin access...' }
}
