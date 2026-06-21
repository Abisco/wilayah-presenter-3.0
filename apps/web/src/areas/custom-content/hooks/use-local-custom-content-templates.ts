import { useMemo, useState } from 'react'

import { getBrowserStorage } from '../../../lib/browser-storage'
import {
  createLocalCustomContentTemplateLibrary,
  type CustomContentTemplate,
  type CustomContentTemplateInput,
} from '../services'

export interface UseLocalCustomContentTemplatesResult {
  templates: readonly CustomContentTemplate[]
  saveTemplate: (input: CustomContentTemplateInput) => CustomContentTemplate
}

export function useLocalCustomContentTemplates(): UseLocalCustomContentTemplatesResult {
  const storage = useMemo(() => getBrowserStorage(), [])
  const library = useMemo(
    () => (storage ? createLocalCustomContentTemplateLibrary(storage) : null),
    [storage],
  )
  const [templates, setTemplates] = useState<readonly CustomContentTemplate[]>(
    () => library?.list() ?? [],
  )

  function saveTemplate(input: CustomContentTemplateInput): CustomContentTemplate {
    if (!library) {
      throw new Error('Local custom template storage is unavailable.')
    }

    const template = library.save(input)

    setTemplates(library.list())

    return template
  }

  return {
    saveTemplate,
    templates,
  }
}
