import Fuse from 'fuse.js'
import { FlowItem, SearchResult } from '@shared/types'
import { useSettings } from '@renderer/store/settings-store'

const FUSE_KEYS = [
  { name: 'name', weight: 0.55 },
  { name: 'aliases', weight: 0.25 },
  { name: 'keywords', weight: 0.15 },
  { name: 'description', weight: 0.1 },
  { name: 'target', weight: 0.1 },
  { name: 'type', weight: 0.05 },
]

let index: { items: FlowItem[], fuzzy: boolean, fuse: Fuse<FlowItem> } | undefined

export function searchItems(items: FlowItem[], query: string): SearchResult[] {
  const searchText = query.trim()
  if (!searchText) {
    return items.map((item) => ({ ...item }))
  }

  const settings = useSettings.getState()
  if (!index || index.items !== items || index.fuzzy !== settings.fuzzySearch) {
    index = {
      items,
      fuzzy: settings.fuzzySearch,
      fuse: new Fuse(items, {
        keys: FUSE_KEYS,
        threshold: settings.fuzzySearch ? 0.35 : 0.12,
        includeScore: true,
        ignoreLocation: true,
      }),
    }
  }

  const options = settings.maxResults > 0 ? { limit: settings.maxResults } : undefined
  return index.fuse.search(searchText, options).map((result) => ({
    ...result.item,
    score: result.score ?? 1,
  }))
}

export function formatTypeLabel(type: FlowItem['type']): string {
  const labels: Record<FlowItem['type'], string> = {
    application: 'Application',
    website: 'Website',
    file: 'File',
    folder: 'Folder',
    command: 'Command',
    action: 'Action',
  }
  return labels[type] || type
}
