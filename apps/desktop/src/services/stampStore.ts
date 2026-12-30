import {
  addEventTemplate,
  parseTemplates,
  removeEventTemplate,
  serializeTemplates,
  type EventTemplate,
  type TemplateInput,
} from '@continuum/shared'

export const STAMPS_STORAGE = 'continuum.stamps.v1'

export function loadStamps(): EventTemplate[] {
  try {
    return parseTemplates(localStorage.getItem(STAMPS_STORAGE))
  } catch {
    return []
  }
}

function persist(list: EventTemplate[]): EventTemplate[] {
  try {
    localStorage.setItem(STAMPS_STORAGE, serializeTemplates(list))
  } catch {
    // Storage full or disabled: keep the in-memory list for this session.
  }
  return list
}

export function saveStamp(list: EventTemplate[], input: TemplateInput): EventTemplate[] {
  const id = `stamp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
  return persist(addEventTemplate(list, input, id))
}

export function deleteStamp(list: EventTemplate[], id: string): EventTemplate[] {
  return persist(removeEventTemplate(list, id))
}
