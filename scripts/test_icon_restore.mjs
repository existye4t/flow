import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import test from 'node:test'
import assert from 'node:assert/strict'
import ts from 'typescript'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '..')

function loadTsModule(relPath) {
  const cache = new Map()
  function load(absPath) {
    if (cache.has(absPath)) return cache.get(absPath).exports
    const source = fs.readFileSync(absPath, 'utf8')
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
      },
      fileName: absPath,
    })
    const mod = { exports: {} }
    cache.set(absPath, mod)
    const dir = path.dirname(absPath)
    const localRequire = (spec) => {
      if (spec.startsWith('.')) {
        const base = path.resolve(dir, spec)
        const candidate = [base, `${base}.ts`, `${base}.tsx`].find(
          (p) => fs.existsSync(p) && fs.statSync(p).isFile()
        )
        if (candidate) return load(candidate)
      }
      return createRequire(absPath)(spec)
    }
    const fn = new Function('exports', 'require', 'module', '__filename', '__dirname', outputText)
    fn(mod.exports, localRequire, mod, absPath, dir)
    return mod.exports
  }
  return load(path.resolve(repoRoot, relPath))
}

const {
  isCurrentMonoCachedIcon,
  mergeResolvedIcons,
  restoreCachedIcons,
} = loadTsModule('src/renderer/utils/iconRestore.ts')
const { MONO_VERSION } = loadTsModule('src/renderer/utils/monochrome.ts')

function makeItem(overrides = {}) {
  return {
    id: 'item-1',
    name: 'Example App',
    type: 'application',
    target: 'C:\\Apps\\example.exe',
    favorite: false,
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  }
}

test('restoreCachedIcons preserves manual glyph icons even when iconCache has a stale entry', () => {
  const manualGlyph = { type: 'glyph', name: 'star' }
  const item = makeItem({
    id: 'manual-1',
    icon: manualGlyph,
    iconManual: true,
  })

  const [restored] = restoreCachedIcons([item], {
    'manual-1': 'data:image/png;base64,STALE_CACHED_ICON',
  })

  assert.equal(restored, item)
  assert.deepEqual(restored.icon, manualGlyph)
  assert.equal(restored.iconManual, true)
})

test('restoreCachedIcons preserves current-version monochrome cached icons including monoV', () => {
  const currentIcon = {
    type: 'cached',
    dataUrl: 'data:image/png;base64,CURRENT_MONO_V2',
    mono: true,
    monoV: MONO_VERSION,
  }
  const item = makeItem({
    id: 'current-1',
    icon: currentIcon,
    iconManual: false,
  })

  assert.equal(isCurrentMonoCachedIcon(currentIcon), true)

  const [restored] = restoreCachedIcons([item], {
    'current-1': 'data:image/png;base64,CACHE_WITHOUT_VERSION',
  })

  assert.equal(restored, item)
  assert.deepEqual(restored.icon, currentIcon)
  assert.equal(restored.icon.monoV, MONO_VERSION)
})

test('restoreCachedIcons restores cached URL for items missing or using legacy monochrome icons', () => {
  const noIconItem = makeItem({ id: 'missing-1', icon: undefined })
  const legacyIconItem = makeItem({
    id: 'legacy-1',
    icon: {
      type: 'cached',
      dataUrl: 'data:image/png;base64,OLD_V1',
      mono: true,
      monoV: MONO_VERSION - 1,
    },
  })

  const [restoredMissing, restoredLegacy] = restoreCachedIcons(
    [noIconItem, legacyIconItem],
    {
      'missing-1': 'data:image/png;base64,CACHED_MISSING',
      'legacy-1': 'data:image/png;base64,CACHED_LEGACY',
    }
  )

  assert.deepEqual(restoredMissing.icon, {
    type: 'cached',
    dataUrl: 'data:image/png;base64,CACHED_MISSING',
    mono: true,
  })
  assert.deepEqual(restoredLegacy.icon, {
    type: 'cached',
    dataUrl: 'data:image/png;base64,CACHED_LEGACY',
    mono: true,
  })
})

test('mergeResolvedIcons never overwrites an item with iconManual: true', () => {
  const manualGlyph = { type: 'glyph', name: 'bolt' }
  const manualItem = makeItem({
    id: 'manual-edit',
    icon: manualGlyph,
    iconManual: true,
  })
  const autoItem = makeItem({
    id: 'auto-1',
    icon: undefined,
    iconManual: false,
  })

  const resolvedIcon = {
    type: 'cached',
    dataUrl: 'data:image/png;base64,FRESH_MONO_V2',
    mono: true,
    monoV: MONO_VERSION,
  }

  const [mergedManual, mergedAuto] = mergeResolvedIcons(
    [manualItem, autoItem],
    [
      { id: 'manual-edit', icon: resolvedIcon },
      { id: 'auto-1', icon: resolvedIcon },
    ]
  )

  assert.equal(mergedManual, manualItem)
  assert.deepEqual(mergedManual.icon, manualGlyph)
  assert.deepEqual(mergedAuto.icon, resolvedIcon)
})

test('mergeResolvedIcons preserves item reference when resolved icon is unchanged or missing', () => {
  const existingIcon = {
    type: 'cached',
    dataUrl: 'data:image/png;base64,CURRENT_MONO_V2',
    mono: true,
    monoV: MONO_VERSION,
  }
  const itemA = makeItem({ id: 'a', icon: existingIcon })
  const itemB = makeItem({ id: 'b', icon: undefined })

  const [mergedA, mergedB] = mergeResolvedIcons(
    [itemA, itemB],
    [
      { id: 'a', icon: existingIcon },
      { id: 'b', icon: undefined },
    ]
  )

  assert.equal(mergedA, itemA)
  assert.equal(mergedB, itemB)
})
