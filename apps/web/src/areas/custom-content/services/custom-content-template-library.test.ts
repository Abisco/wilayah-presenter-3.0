import { describe, expect, it } from 'vitest'

import { createMemoryStorage } from '../../../lib/browser-storage'
import {
  cloneCustomContentTemplateInput,
  createCustomContentTemplate,
  createLocalCustomContentTemplateLibrary,
  customContentTemplateStorageKey,
  readLocalCustomContentTemplates,
  starterCustomContentTemplates,
} from './custom-content-template-library'
import type { CustomContentDraftInput } from './custom-content-library'

const templateInput: CustomContentDraftInput = {
  kind: 'announcement',
  title: 'Parking notice',
  primaryText: 'Vehicle ABC 123 towing now.',
  primaryLanguage: 'en',
  translationText: '',
  translationLanguage: 'en',
  transliterationText: '',
  transliterationLanguage: 'en',
  preferredOutputLook: 'alert-banner',
}

describe('custom content template library', () => {
  it('ships starter announcement templates', () => {
    expect(starterCustomContentTemplates.map((template) => template.title)).toEqual([
      'Parking / towing',
      'Please move forward',
      'Maintain silence',
      'Program starting',
      'Ladies section',
    ])
    expect(starterCustomContentTemplates.every((template) => template.builtIn)).toBe(true)
  })

  it('clones template inputs so editing drafts does not mutate templates', () => {
    const clonedInput = cloneCustomContentTemplateInput(templateInput)

    clonedInput.primaryText = 'Changed'

    expect(templateInput.primaryText).toBe('Vehicle ABC 123 towing now.')
  })

  it('clones manual timer template inputs without sharing nested timer state', () => {
    const timerInput: CustomContentDraftInput = {
      ...templateInput,
      mode: 'manual_timer',
      title: 'Break timer',
      primaryText: '',
      timer: {
        label: 'Break ends in:',
        durationSeconds: 600,
        supportingText: 'Please return to the hall.',
      },
    }
    const clonedInput = cloneCustomContentTemplateInput(timerInput)

    clonedInput.timer!.label = 'Program resumes in:'

    expect(timerInput.timer?.label).toBe('Break ends in:')
  })

  it('saves local templates after built-in templates and restores them', () => {
    const storage = createMemoryStorage()
    const library = createLocalCustomContentTemplateLibrary(storage)
    const savedTemplate = library.save({
      title: 'My parking template',
      input: templateInput,
    })

    expect(library.list().at(0)?.builtIn).toBe(true)
    expect(library.list().map((template) => template.id)).toContain(savedTemplate.id)
    expect(readLocalCustomContentTemplates(storage)).toEqual([savedTemplate])
  })

  it('updates saved templates without mutating built-in starters', () => {
    const storage = createMemoryStorage()
    const library = createLocalCustomContentTemplateLibrary(storage)
    const savedTemplate = library.save({
      title: 'My parking template',
      input: templateInput,
    })

    const updatedTemplate = library.save(
      {
        title: 'Updated parking template',
        input: {
          ...templateInput,
          primaryText: 'Vehicle XYZ 789 towing now.',
        },
      },
      { id: savedTemplate.id },
    )
    const savedFromBuiltIn = library.save(
      {
        title: 'Custom move forward',
        input: templateInput,
      },
      { id: starterCustomContentTemplates[0]!.id },
    )

    expect(updatedTemplate.id).toBe(savedTemplate.id)
    expect(updatedTemplate.createdAt).toBe(savedTemplate.createdAt)
    expect(updatedTemplate.title).toBe('Updated parking template')
    expect(savedFromBuiltIn.id).not.toBe(starterCustomContentTemplates[0]!.id)
    expect(
      readLocalCustomContentTemplates(storage).map((template) => template.id),
    ).toEqual([savedFromBuiltIn.id, savedTemplate.id])
  })

  it('removes saved templates without removing built-in starters', () => {
    const storage = createMemoryStorage()
    const library = createLocalCustomContentTemplateLibrary(storage)
    const savedTemplate = library.save({
      title: 'My parking template',
      input: templateInput,
    })

    library.remove(starterCustomContentTemplates[0]!.id)
    library.remove(savedTemplate.id)

    expect(readLocalCustomContentTemplates(storage)).toEqual([])
    expect(library.list().map((template) => template.id)).toEqual(
      starterCustomContentTemplates.map((template) => template.id),
    )
  })

  it('ignores malformed stored templates', () => {
    const storage = createMemoryStorage({
      [customContentTemplateStorageKey]: JSON.stringify([
        { id: 'bad', schemaVersion: 1 },
        createCustomContentTemplate(
          {
            title: 'Good template',
            input: templateInput,
          },
          {
            id: 'template:good',
            now: new Date('2026-06-21T00:00:00.000Z'),
          },
        ),
      ]),
    })

    expect(
      readLocalCustomContentTemplates(storage).map((template) => template.id),
    ).toEqual(['template:good'])
  })

  it('restores legacy schema 1 templates as schema 2 static text', () => {
    const storage = createMemoryStorage({
      [customContentTemplateStorageKey]: JSON.stringify([
        {
          id: 'template:legacy',
          schemaVersion: 1,
          title: 'Legacy template',
          input: templateInput,
          createdAt: '2026-06-21T00:00:00.000Z',
          updatedAt: '2026-06-21T00:00:00.000Z',
        },
      ]),
    })

    expect(readLocalCustomContentTemplates(storage)).toMatchObject([
      {
        id: 'template:legacy',
        schemaVersion: 2,
        input: {
          mode: 'static_text',
          primaryText: 'Vehicle ABC 123 towing now.',
        },
      },
    ])
  })
})
