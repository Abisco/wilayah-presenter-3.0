import { useMemo, useState } from 'react'

import { getBrowserStorage } from '../../../lib/browser-storage'
import {
  createLocalCustomContentTemplateLibrary,
  type CustomContentTemplate,
  type CustomContentTemplateInput,
  type CustomContentTemplateSaveOptions,
} from '../services'

export interface UseLocalCustomContentTemplatesResult {
  templates: readonly CustomContentTemplate[]
  saveTemplate: (
    input: CustomContentTemplateInput,
    options?: CustomContentTemplateSaveOptions,
  ) => CustomContentTemplate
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

  function saveTemplate(
    input: CustomContentTemplateInput,
    options?: CustomContentTemplateSaveOptions,
  ): CustomContentTemplate {
    if (!library) {
      throw new Error('Local custom template storage is unavailable.')
    }

    const template = library.save(input, options)

    setTemplates(library.list())

    return template
  }

  return {
    saveTemplate,
    templates,
  }
}
