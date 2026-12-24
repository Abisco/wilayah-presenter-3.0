import type { ModelD } from './model'

export function refOf(model: ModelD, at: ModelD['live']): string {
  if (!at) return 'Nothing'

  const sequence = model.lookup(at.sequenceId)
  const label = sequence.slides[at.index]?.label
  const name =
    sequence.group === 'hadith' ? 'Al-Kafi' : sequence.title.replace(/^\d+\. /, '')

  return `${name} · ${label}`
}
