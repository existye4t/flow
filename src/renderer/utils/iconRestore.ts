import type { FlowItem, IconSource } from '@shared/types'
import { MONO_VERSION } from './monochrome'

export function isCurrentMonoCachedIcon(
  icon: IconSource | undefined,
  monoVersion: number = MONO_VERSION
): icon is Extract<IconSource, { type: 'cached' }> {
  return Boolean(
    icon &&
      icon.type === 'cached' &&
      icon.mono === true &&
      (icon.monoV ?? 1) >= monoVersion
  )
}

/**
 * Restore cached icon URLs onto loaded items for instant initial paint while:
 * - never overwriting user-selected manual icons (`iconManual: true`)
 * - preserving already-current monochrome cached icons (including `monoV`)
 *   so startup does not strip `monoV` and force full re-extraction.
 */
export function restoreCachedIcons(
  items: FlowItem[],
  iconCache?: Record<string, string>,
  monoVersion: number = MONO_VERSION
): FlowItem[] {
  return items.map((item) => {
    if (item.iconManual) return item
    if (isCurrentMonoCachedIcon(item.icon, monoVersion)) return item
    const cachedUrl = iconCache?.[item.id]
    if (!cachedUrl) return item
    return {
      ...item,
      icon: { type: 'cached', dataUrl: cachedUrl, mono: true },
    }
  })
}

/**
 * Merge asynchronously resolved icons into the latest store items while
 * respecting any item currently marked `iconManual: true`.
 */
export function mergeResolvedIcons(
  currentItems: FlowItem[],
  resolved: ReadonlyArray<{ id: string; icon: IconSource | undefined }>
): FlowItem[] {
  const iconById = new Map(resolved.map((entry) => [entry.id, entry.icon]))
  return currentItems.map((item) => {
    if (item.iconManual) return item
    const icon = iconById.get(item.id)
    if (!icon) return item
    if (item.icon === icon) return item
    return { ...item, icon }
  })
}
