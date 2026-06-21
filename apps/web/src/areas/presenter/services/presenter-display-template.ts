import { builtInDisplayTemplateCatalog, resolveDisplayTemplate } from '@wilayah/domain'
import type {
  ContentItem,
  OutputLookKind,
  ResolvedDisplayTemplate,
} from '@wilayah/domain'

export function resolvePresenterDisplayTemplate({
  content,
  outputLook,
  templateFamilyId,
}: {
  content: ContentItem
  outputLook: OutputLookKind
  templateFamilyId?: string | null
}): ResolvedDisplayTemplate {
  return resolveDisplayTemplate({
    catalog: builtInDisplayTemplateCatalog,
    context: {
      contentKind: content.kind,
      sourceKind: content.source.sourceKind,
      outputLook,
      ...(templateFamilyId ? { sessionOverride: { familyId: templateFamilyId } } : {}),
      ...createOptionalWorkContext(content),
    },
  })
}

export function getPresenterTemplateWorkId(content: ContentItem): string | undefined {
  if (content.source.sourceKind === 'quran') {
    return getQuranWorkId(content)
  }

  if (content.sequence?.id) {
    return content.sequence.id
  }

  const passagePrefixMatch =
    /^(dua|ziyarat|hadith|noha|matam|marshiya|qasida):([^:]+)/.exec(content.id)

  if (passagePrefixMatch) {
    return `${passagePrefixMatch[1]}:${passagePrefixMatch[2]}`
  }

  return undefined
}

function createOptionalWorkContext(
  content: ContentItem,
): { workId: string } | Record<string, never> {
  const workId = getPresenterTemplateWorkId(content)

  return workId ? { workId } : {}
}

function getQuranWorkId(content: ContentItem): string | undefined {
  const virtualBismillahSurah = /^quran:bismillah:(\d+)$/.exec(
    content.source.sourceId ?? content.id,
  )

  if (virtualBismillahSurah) {
    return `quran:${virtualBismillahSurah[1]}`
  }

  const referenceLabel = content.source.referenceLabel
  const referenceSurah = referenceLabel ? /^(\d+):\d+$/.exec(referenceLabel) : null

  if (referenceSurah) {
    return `quran:${referenceSurah[1]}`
  }

  const sourceIdSurah = content.source.sourceId
    ? /^quran:(\d+)(?::|$)/.exec(content.source.sourceId)
    : null

  if (sourceIdSurah) {
    return `quran:${sourceIdSurah[1]}`
  }

  const contentIdSurah = /^quran:(\d+)(?::|$)/.exec(content.id)

  return contentIdSurah ? `quran:${contentIdSurah[1]}` : undefined
}
