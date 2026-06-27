import { describe, expect, it } from 'vitest'

import { createMemoryStorage } from '../../../lib/browser-storage'
import { createAnalytics, createRecordingAnalyticsProvider } from '../../analytics'
import {
  collectFeedbackAppContext,
  createFallbackFeedbackProvider,
  createFeedbackReport,
  createFeedbackService,
  createLocalFeedbackProvider,
  createNotifyingFeedbackProvider,
  feedbackLocalStorageKey,
  readLocalFeedbackReports,
  validateFeedbackReportInput,
} from './feedback-service'
import type { FeedbackAppContext, FeedbackReportInput } from './feedback-service'

const validInput: FeedbackReportInput = {
  kind: 'bug',
  message: 'The next button did not advance Ziyarat Ashura.',
  contact: 'operator@example.com',
  reproductionSteps: 'Search Ashura, present line one, press Next.',
}

const context: FeedbackAppContext = {
  schemaVersion: 1,
  appVersion: '0.0.0-test',
  appSurface: 'operator',
  route: '/',
  path: '/',
  userAgent: 'vitest',
  language: 'en',
  viewport: {
    width: 1280,
    height: 720,
  },
  presentationMode: 'source-browse',
  outputLook: 'lower-third',
  createdAtIso: '2026-06-21T00:00:00.000Z',
}

describe('feedback service', () => {
  it('creates a readable bug report payload with safe app context', () => {
    const report = createFeedbackReport(validInput, context, {
      id: 'feedback:test',
      now: new Date('2026-06-21T01:00:00.000Z'),
    })

    expect(report).toEqual({
      schemaVersion: 1,
      id: 'feedback:test',
      kind: 'bug',
      message: 'The next button did not advance Ziyarat Ashura.',
      contact: 'operator@example.com',
      reproductionSteps: 'Search Ashura, present line one, press Next.',
      appContext: context,
      createdAtIso: '2026-06-21T01:00:00.000Z',
    })
    expect(JSON.stringify(report)).not.toContain('بسم')
    expect(JSON.stringify(report)).not.toContain('In the Name')
  })

  it('validates required message separately from optional contact and steps', () => {
    expect(
      validateFeedbackReportInput({
        kind: 'feedback',
        message: '  ',
        contact: '',
        reproductionSteps: '',
      }),
    ).toEqual({
      ok: false,
      fieldErrors: {
        message: 'Add a short note.',
      },
    })
  })

  it('stores reports through the local provider without network calls', async () => {
    const storage = createMemoryStorage()
    const service = createFeedbackService(createLocalFeedbackProvider(storage))

    const result = await service.submit(validInput, context)

    expect(result.receipt).toMatchObject({
      delivery: 'local',
      reportId: result.report.id,
    })
    expect(readLocalFeedbackReports(storage)).toEqual([result.report])
    expect(storage.getItem(feedbackLocalStorageKey)).toContain(
      'The next button did not advance Ziyarat Ashura.',
    )
  })

  it('falls back to local storage when cloud feedback delivery fails', async () => {
    const storage = createMemoryStorage()
    const service = createFeedbackService(
      createFallbackFeedbackProvider({
        fallback: createLocalFeedbackProvider(storage),
        primary: {
          submit() {
            return Promise.reject(new Error('Network unavailable.'))
          },
        },
      }),
    )

    const result = await service.submit(validInput, context)

    expect(result.receipt).toMatchObject({
      delivery: 'local',
      reportId: result.report.id,
      note: 'Saved locally because cloud feedback delivery is unavailable. Presenting is unaffected.',
    })
    expect(readLocalFeedbackReports(storage)).toEqual([result.report])
  })

  it('notifies after feedback is persisted', async () => {
    const storage = createMemoryStorage()
    const notifiedReports: string[] = []
    const service = createFeedbackService(
      createNotifyingFeedbackProvider({
        notifications: {
          notify(report, receipt) {
            notifiedReports.push(`${receipt.delivery}:${report.id}`)

            return Promise.resolve()
          },
        },
        provider: createLocalFeedbackProvider(storage),
      }),
    )

    const result = await service.submit(validInput, context)

    expect(readLocalFeedbackReports(storage)).toEqual([result.report])
    expect(notifiedReports).toEqual([`local:${result.report.id}`])
  })

  it('tracks safe feedback submission analytics after persistence', async () => {
    const storage = createMemoryStorage()
    const analyticsProvider = createRecordingAnalyticsProvider()
    const service = createFeedbackService(createLocalFeedbackProvider(storage), {
      analytics: createAnalytics(analyticsProvider),
    })

    await service.submit(validInput, context)
    await Promise.resolve()

    expect(analyticsProvider.events).toEqual([
      {
        name: 'feedback_submitted',
        properties: {
          delivery: 'local',
          kind: 'bug',
          outputLook: 'lower-third',
          presentationMode: 'source-browse',
          route: '/',
          surface: 'operator',
        },
      },
    ])
    expect(JSON.stringify(analyticsProvider.events)).not.toContain(validInput.message)
    expect(JSON.stringify(analyticsProvider.events)).not.toContain(validInput.contact)
  })

  it('keeps the feedback receipt when notification delivery fails', async () => {
    const storage = createMemoryStorage()
    const service = createFeedbackService(
      createNotifyingFeedbackProvider({
        notifications: {
          notify() {
            return Promise.reject(new Error('Email provider unavailable.'))
          },
        },
        provider: createLocalFeedbackProvider(storage),
      }),
    )

    const result = await service.submit(validInput, context)

    expect(result.receipt).toMatchObject({
      delivery: 'local',
      reportId: result.report.id,
    })
    expect(readLocalFeedbackReports(storage)).toEqual([result.report])
  })

  it('ignores malformed local feedback records', () => {
    const storage = createMemoryStorage({
      [feedbackLocalStorageKey]: JSON.stringify([
        createFeedbackReport(validInput, context, { id: 'feedback:valid' }),
        {
          id: 'feedback:bad',
          kind: 'bug',
        },
      ]),
    })

    expect(readLocalFeedbackReports(storage).map((report) => report.id)).toEqual([
      'feedback:valid',
    ])
  })

  it('throws field errors before calling the provider', async () => {
    const service = createFeedbackService({
      submit() {
        return Promise.reject(new Error('provider should not be called'))
      },
    })

    await expect(
      service.submit(
        {
          kind: 'bug',
          message: '',
          contact: '',
          reproductionSteps: '',
        },
        context,
      ),
    ).rejects.toMatchObject({
      name: 'FeedbackValidationError',
      fieldErrors: {
        message: 'Add a short note.',
      },
    })
  })

  it('collects browser-safe context without presentation text', () => {
    const collectedContext = collectFeedbackAppContext({
      now: new Date('2026-06-21T02:00:00.000Z'),
      outputLook: 'full',
      presentationMode: 'playlist',
    })

    expect(collectedContext).toMatchObject({
      schemaVersion: 1,
      appSurface: 'operator',
      outputLook: 'full',
      presentationMode: 'playlist',
      createdAtIso: '2026-06-21T02:00:00.000Z',
    })
    expect(JSON.stringify(collectedContext)).not.toContain('selectedContent')
  })
})
