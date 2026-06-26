import { useEffect, useMemo, useState } from 'react'

import {
  createEmptyBackgroundAssetIntakeFormState,
  isBackgroundAssetIntakeFormReady,
  type BackgroundAssetIntakeFormState,
} from '../services/background-asset-intake'
import { BackgroundImageEditor } from './background-image-editor'

interface BackgroundImageEditorSmokeState {
  form: BackgroundAssetIntakeFormState
  isReadyToSave: boolean
  statusText: string
}

declare global {
  interface Window {
    __backgroundImageEditorSmokeState?: BackgroundImageEditorSmokeState
  }
}

export function BackgroundImageEditorSmokePage() {
  const [form, setForm] = useState<BackgroundAssetIntakeFormState>(() => ({
    ...createEmptyBackgroundAssetIntakeFormState(),
    license: 'Internal smoke fixture',
    sourceLabel: 'Browser smoke fixture',
    storage: 'admin-upload',
    title: 'Browser smoke background',
  }))
  const isReadyToSave = isBackgroundAssetIntakeFormReady(form)
  const smokeState = useMemo<BackgroundImageEditorSmokeState>(
    () => ({
      form,
      isReadyToSave,
      statusText: form.processedUploadStatus,
    }),
    [form, isReadyToSave],
  )

  useEffect(() => {
    window.__backgroundImageEditorSmokeState = smokeState
  }, [smokeState])

  return (
    <main className="min-h-screen bg-surface p-4 text-ink">
      <div className="mx-auto grid max-w-6xl gap-4">
        <section className="grid gap-2">
          <h1 className="text-xl font-bold">Background image editor smoke</h1>
          <p className="text-sm font-semibold text-muted">
            Dev-only browser harness for processed background upload checks.
          </p>
        </section>

        <BackgroundImageEditor form={form} onFormChange={setForm} />

        <section className="grid gap-2 rounded-compact border border-line bg-soft p-3">
          <h2 className="text-sm font-bold">Smoke state</h2>
          <dl className="grid gap-1 text-sm font-semibold text-muted sm:grid-cols-3">
            <div>
              <dt className="text-xs uppercase">Upload</dt>
              <dd data-testid="background-image-smoke-upload-status">
                {form.processedUploadStatus}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase">Variants</dt>
              <dd data-testid="background-image-smoke-variant-count">
                {form.processedUploadVariants.length}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase">Ready</dt>
              <dd data-testid="background-image-smoke-ready">
                {isReadyToSave ? 'yes' : 'no'}
              </dd>
            </div>
          </dl>
          <pre
            className="max-h-56 overflow-auto rounded-[6px] bg-ink p-3 text-xs text-surface"
            data-testid="background-image-smoke-state"
          >
            {JSON.stringify(smokeState, null, 2)}
          </pre>
        </section>
      </div>
    </main>
  )
}
