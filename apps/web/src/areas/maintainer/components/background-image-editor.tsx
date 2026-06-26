import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, PointerEvent } from 'react'

import { Button } from '@wilayah/ui/components'
import { cn } from '@wilayah/ui/lib/cn'
import { Download, ImagePlus, Move, SlidersHorizontal } from 'lucide-react'

import type { BackgroundAssetIntakeFormState } from '../services/background-asset-intake'
import {
  backgroundImageEditVariants,
  createBackgroundImageDrawPlan,
  createDefaultBackgroundImageEditRecipe,
  moveBackgroundImageFocalPoint,
  type BackgroundImageEditRecipe,
  type BackgroundImageEditVariant,
  type BackgroundImageSourceSize,
} from '../services/background-image-editor'
import {
  createExportOnlyBackgroundAssetUploadRepository,
  type BackgroundAssetUploadRepository,
} from '../services/background-asset-upload-repository'

export interface BackgroundImageEditorProps {
  form: BackgroundAssetIntakeFormState
  onFormChange: (form: BackgroundAssetIntakeFormState) => void
  uploadRepository?: BackgroundAssetUploadRepository | undefined
}

interface SelectedBackgroundImage {
  fileName: string
  objectUrl: string
}

type RecipeByVariant = Record<BackgroundImageEditVariant, BackgroundImageEditRecipe>

const sampleArabicVerse = 'رَبَّنَا تَقَبَّلْ مِنَّا'
const sampleTranslation = 'Our Lord, accept this from us.'

export function BackgroundImageEditor({
  form,
  onFormChange,
  uploadRepository,
}: BackgroundImageEditorProps) {
  const repository = useMemo(
    () => uploadRepository ?? createExportOnlyBackgroundAssetUploadRepository(),
    [uploadRepository],
  )
  const [selectedImage, setSelectedImage] = useState<SelectedBackgroundImage | null>(null)
  const [imageElement, setImageElement] = useState<HTMLImageElement | null>(null)
  const [sourceSize, setSourceSize] = useState<BackgroundImageSourceSize | null>(null)
  const [activeVariant, setActiveVariant] =
    useState<BackgroundImageEditVariant>('desktop')
  const [showVerseOverlay, setShowVerseOverlay] = useState(true)
  const [recipes, setRecipes] = useState<RecipeByVariant>(() => ({
    desktop: createDefaultBackgroundImageEditRecipe('desktop'),
    mobile: createDefaultBackgroundImageEditRecipe('mobile'),
  }))
  const [statusMessage, setStatusMessage] = useState('')

  useEffect(
    () => () => {
      if (selectedImage) {
        URL.revokeObjectURL(selectedImage.objectUrl)
      }
    },
    [selectedImage],
  )

  function handleFileChange(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0]

    if (!file) {
      return
    }

    if (!file.type.startsWith('image/')) {
      setStatusMessage('Choose an image file.')
      return
    }

    const objectUrl = URL.createObjectURL(file)

    if (selectedImage) {
      URL.revokeObjectURL(selectedImage.objectUrl)
    }

    setSelectedImage({
      fileName: file.name,
      objectUrl,
    })
    setImageElement(null)
    setSourceSize(null)
    setStatusMessage('Loading image preview...')
    onFormChange({
      ...form,
      processedUploadStatus: 'none',
      processedUploadVariants: [],
      src: '',
      storage: 'admin-upload',
      title: form.title || stripFileExtension(file.name),
    })

    const image = new window.Image()
    image.onload = () => {
      setImageElement(image)
      setSourceSize({
        height: image.naturalHeight,
        width: image.naturalWidth,
      })
      setStatusMessage('Image ready for editing.')
    }
    image.onerror = () => {
      setStatusMessage('Unable to load that image.')
    }
    image.src = objectUrl
  }

  function updateRecipe(
    variant: BackgroundImageEditVariant,
    update: Partial<BackgroundImageEditRecipe>,
  ): void {
    setRecipes((current) => ({
      ...current,
      [variant]: {
        ...current[variant],
        ...update,
      },
    }))
  }

  function handlePreviewDrag(input: {
    deltaX: number
    deltaY: number
    previewHeight: number
    previewWidth: number
    variant: BackgroundImageEditVariant
  }): void {
    if (!sourceSize) {
      return
    }

    setRecipes((current) => ({
      ...current,
      [input.variant]: moveBackgroundImageFocalPoint({
        deltaX: input.deltaX,
        deltaY: input.deltaY,
        image: sourceSize,
        previewHeight: input.previewHeight,
        previewWidth: input.previewWidth,
        recipe: current[input.variant],
      }),
    }))
  }

  async function handlePrepareExport(): Promise<void> {
    if (!imageElement) {
      setStatusMessage('Choose an image before preparing variants.')
      return
    }

    setStatusMessage('Preparing processed variants...')

    try {
      const variants = await Promise.all(
        backgroundImageEditVariants.map(async (variant) => ({
          blob: await renderProcessedVariant({
            image: imageElement,
            recipe: recipes[variant],
          }),
          recipe: recipes[variant],
          variant,
        })),
      )
      const result = await repository.uploadProcessedAsset({
        assetId: createBackgroundUploadDraftId(
          form.title || selectedImage?.fileName || 'background',
        ),
        variants,
      })

      onFormChange({
        ...form,
        processedUploadStatus: result.persisted ? 'uploaded' : 'export_only',
        processedUploadVariants: result.variants,
        src: result.primaryVariant.publicUrl,
        storage: 'admin-upload',
      })
      setStatusMessage(
        result.persisted
          ? 'Processed variants uploaded.'
          : 'Processed variants exported. R2 persistence is pending.',
      )
    } catch (error) {
      setStatusMessage(
        error instanceof Error ? error.message : 'Unable to prepare variants.',
      )
    }
  }

  const activeRecipe = recipes[activeVariant]

  return (
    <div
      className="rounded-compact border border-line bg-soft p-3"
      data-testid="background-image-editor"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <ImagePlus aria-hidden="true" size={17} />
          <div className="min-w-0">
            <p className="text-sm font-bold">Image editor</p>
            <p className="truncate text-xs font-semibold text-muted">
              {selectedImage?.fileName ?? 'No image selected'}
            </p>
          </div>
        </div>
        <label className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-compact border border-line bg-surface px-3 text-sm font-bold text-ink transition-colors hover:border-ink">
          <ImagePlus aria-hidden="true" size={16} />
          Choose image
          <input
            accept="image/*"
            className="sr-only"
            data-testid="background-image-editor-file-input"
            onChange={handleFileChange}
            type="file"
          />
        </label>
      </div>

      {selectedImage ? (
        <div className="mt-3 grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              aria-label="Background variant"
              className="inline-flex rounded-compact border border-line bg-surface p-1"
              role="tablist"
            >
              {backgroundImageEditVariants.map((variant) => (
                <button
                  aria-selected={activeVariant === variant}
                  className={cn(
                    'min-h-9 rounded-[6px] px-3 text-sm font-bold transition-colors',
                    activeVariant === variant
                      ? 'bg-ink text-surface'
                      : 'text-muted hover:bg-soft hover:text-ink',
                  )}
                  key={variant}
                  onClick={() => setActiveVariant(variant)}
                  role="tab"
                  type="button"
                >
                  {formatVariantLabel(variant)}
                </button>
              ))}
            </div>
            <label className="inline-flex min-h-9 items-center gap-2 text-sm font-semibold text-muted">
              <input
                checked={showVerseOverlay}
                className="size-4 accent-saffron"
                data-testid="background-image-editor-verse-toggle"
                onChange={(event) => setShowVerseOverlay(event.target.checked)}
                type="checkbox"
              />
              Preview with verse
            </label>
          </div>

          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_260px]">
            <div className="grid items-start gap-3 md:grid-cols-2">
              {backgroundImageEditVariants.map((variant) => (
                <BackgroundImagePreviewCanvas
                  active={activeVariant === variant}
                  dataTestId={`background-image-preview-${variant}`}
                  image={imageElement}
                  key={variant}
                  onActivate={() => setActiveVariant(variant)}
                  onDrag={handlePreviewDrag}
                  recipe={recipes[variant]}
                  showVerseOverlay={showVerseOverlay}
                  sourceSize={sourceSize}
                  variant={variant}
                />
              ))}
            </div>

            <div className="grid content-start gap-3 rounded-compact border border-line bg-surface p-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal aria-hidden="true" size={16} />
                <h3 className="text-sm font-bold">{formatVariantLabel(activeVariant)}</h3>
              </div>
              <RangeControl
                label="Zoom"
                max={4}
                min={1}
                onChange={(zoom) => updateRecipe(activeVariant, { zoom })}
                step={0.01}
                testId="background-image-editor-zoom-input"
                value={activeRecipe.zoom}
              />
              <RangeControl
                label="Blur"
                max={24}
                min={0}
                onChange={(blurRadius) => updateRecipe(activeVariant, { blurRadius })}
                step={1}
                suffix="px"
                testId="background-image-editor-blur-input"
                value={activeRecipe.blurRadius}
              />
              <p className="text-xs font-semibold text-muted">
                <Move aria-hidden="true" className="mr-1 inline" size={13} />
                Drag a preview to reposition the crop.
              </p>
              <Button
                disabled={!imageElement}
                intent="primary"
                onClick={() => {
                  void handlePrepareExport()
                }}
                size="sm"
                data-testid="background-image-editor-prepare-button"
                title="Prepare processed background variants through the upload adapter."
              >
                <Download aria-hidden="true" size={16} />
                Prepare variants
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {statusMessage ? (
        <p
          className="mt-3 rounded-compact border border-line bg-surface p-2 text-xs font-semibold text-muted"
          data-testid="background-image-editor-status"
        >
          {statusMessage}
        </p>
      ) : null}
    </div>
  )
}

function BackgroundImagePreviewCanvas({
  active,
  dataTestId,
  image,
  onActivate,
  onDrag,
  recipe,
  showVerseOverlay,
  sourceSize,
  variant,
}: {
  active: boolean
  dataTestId: string
  image: HTMLImageElement | null
  onActivate: () => void
  onDrag: (input: {
    deltaX: number
    deltaY: number
    previewHeight: number
    previewWidth: number
    variant: BackgroundImageEditVariant
  }) => void
  recipe: BackgroundImageEditRecipe
  showVerseOverlay: boolean
  sourceSize: BackgroundImageSourceSize | null
  variant: BackgroundImageEditVariant
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const dragRef = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current

    if (!canvas || !image || !sourceSize) {
      return
    }

    drawImageRecipeToCanvas({
      canvas,
      image,
      recipe,
      sourceSize,
    })
  }, [image, recipe, sourceSize])

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>): void {
    onActivate()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      x: event.clientX,
      y: event.clientY,
    }
  }

  function handlePointerMove(event: PointerEvent<HTMLButtonElement>): void {
    if (!dragRef.current) {
      return
    }

    const rect = event.currentTarget.getBoundingClientRect()
    const deltaX = event.clientX - dragRef.current.x
    const deltaY = event.clientY - dragRef.current.y

    dragRef.current = {
      x: event.clientX,
      y: event.clientY,
    }
    onDrag({
      deltaX,
      deltaY,
      previewHeight: rect.height,
      previewWidth: rect.width,
      variant,
    })
  }

  function handlePointerEnd(): void {
    dragRef.current = null
  }

  return (
    <button
      aria-label={`${formatVariantLabel(variant)} background preview`}
      className={cn(
        'group grid gap-2 rounded-compact border bg-surface p-2 text-left transition-colors',
        active ? 'border-ink' : 'border-line hover:border-ink/50',
      )}
      data-blur-radius={recipe.blurRadius}
      data-focal-x={recipe.focalPoint.x.toFixed(4)}
      data-focal-y={recipe.focalPoint.y.toFixed(4)}
      data-testid={dataTestId}
      data-zoom={recipe.zoom}
      onPointerCancel={handlePointerEnd}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      type="button"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase text-muted">
          {formatVariantLabel(variant)}
        </span>
        <span className="text-xs font-semibold text-muted">
          {recipe.output.width} x {recipe.output.height}
        </span>
      </div>
      <div
        className="relative overflow-hidden rounded-[6px] bg-ink"
        style={{ aspectRatio: `${recipe.output.width} / ${recipe.output.height}` }}
      >
        <canvas
          className="h-full w-full"
          data-testid={`${dataTestId}-canvas`}
          height={recipe.output.height}
          ref={canvasRef}
          width={recipe.output.width}
        />
        {!image ? (
          <div className="absolute inset-0 grid place-items-center text-xs font-semibold text-surface/70">
            Waiting for image
          </div>
        ) : null}
        {showVerseOverlay ? <SampleVerseOverlay variant={variant} /> : null}
      </div>
    </button>
  )
}

function SampleVerseOverlay({ variant }: { variant: BackgroundImageEditVariant }) {
  return (
    <div
      className={cn(
        'absolute left-[8%] right-[8%] rounded-[6px] bg-ink/70 p-2 text-center text-surface shadow-sm',
        variant === 'mobile' ? 'bottom-[11%]' : 'bottom-[12%]',
      )}
      data-testid={`background-image-editor-verse-overlay-${variant}`}
    >
      <p className={cn('font-bold leading-tight', variant === 'mobile' && 'text-sm')}>
        {sampleArabicVerse}
      </p>
      <p className="mt-1 text-[11px] font-semibold leading-tight text-surface/80">
        {sampleTranslation}
      </p>
    </div>
  )
}

function RangeControl({
  label,
  max,
  min,
  onChange,
  step,
  suffix = '',
  testId,
  value,
}: {
  label: string
  max: number
  min: number
  onChange: (value: number) => void
  step: number
  suffix?: string
  testId?: string
  value: number
}) {
  return (
    <label className="grid gap-1.5">
      <span className="flex items-center justify-between gap-2 text-sm font-semibold">
        {label}
        <span className="text-xs text-muted">
          {value.toFixed(step < 1 ? 2 : 0)}
          {suffix}
        </span>
      </span>
      <input
        className="w-full accent-saffron"
        data-testid={testId}
        max={max}
        min={min}
        onChange={(event) => onChange(Number(event.target.value))}
        step={step}
        type="range"
        value={value}
      />
    </label>
  )
}

async function renderProcessedVariant(input: {
  image: HTMLImageElement
  recipe: BackgroundImageEditRecipe
}): Promise<Blob> {
  const canvas = document.createElement('canvas')

  drawImageRecipeToCanvas({
    canvas,
    image: input.image,
    recipe: input.recipe,
    sourceSize: {
      height: input.image.naturalHeight,
      width: input.image.naturalWidth,
    },
  })

  return canvasToBlob(canvas, input.recipe.output.mime, input.recipe.output.quality)
}

function drawImageRecipeToCanvas(input: {
  canvas: HTMLCanvasElement
  image: HTMLImageElement
  recipe: BackgroundImageEditRecipe
  sourceSize: BackgroundImageSourceSize
}): void {
  const plan = createBackgroundImageDrawPlan({
    image: input.sourceSize,
    recipe: input.recipe,
  })
  const context = input.canvas.getContext('2d')

  input.canvas.width = input.recipe.output.width
  input.canvas.height = input.recipe.output.height

  if (!context) {
    return
  }

  context.clearRect(0, 0, input.canvas.width, input.canvas.height)
  context.fillStyle = '#111111'
  context.fillRect(0, 0, input.canvas.width, input.canvas.height)
  context.filter =
    input.recipe.blurRadius > 0 ? `blur(${input.recipe.blurRadius}px)` : 'none'
  context.drawImage(
    input.image,
    plan.offsetX,
    plan.offsetY,
    plan.drawWidth,
    plan.drawHeight,
  )
  context.filter = 'none'
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob)
          return
        }

        reject(new Error('Unable to export processed background image.'))
      },
      mime,
      quality,
    )
  })
}

function createBackgroundUploadDraftId(title: string): string {
  const timestamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14)

  return `background:uploaded:${slugifyDraftId(title)}:${timestamp}`
}

function stripFileExtension(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, '')
}

function slugifyDraftId(value: string): string {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'background'
  )
}

function formatVariantLabel(variant: BackgroundImageEditVariant): string {
  return variant.charAt(0).toUpperCase() + variant.slice(1)
}
