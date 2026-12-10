import { create } from 'zustand'
import { AppSettings, DEFAULT_SETTINGS } from '@shared/types'

interface SettingsState extends AppSettings {
  isSettingsLoaded: boolean
  settingsSaveFailed: boolean
  load: () => Promise<void>
  set: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void
  reset: () => void
}

let saveGeneration = 0

async function persist(settings: AppSettings, report: (failed: boolean) => void) {
  if (!window.electron) return
  const generation = ++saveGeneration
  let failed = false
  try {
    await window.electron.store.set('settings', settings)
  } catch {
    failed = true
  }
  if (generation === saveGeneration) report(failed)
}

function pick(state: SettingsState): AppSettings {
  const { isSettingsLoaded: _loaded, settingsSaveFailed: _failed, load: _load, set: _set, reset: _reset, ...settings } = state
  void _loaded
  void _failed
  void _load
  void _set
  void _reset
  return settings as AppSettings
}

export const useSettings = create<SettingsState>((set, get) => ({
  ...DEFAULT_SETTINGS,
  isSettingsLoaded: false,
  settingsSaveFailed: false,

  load: async () => {
    if (!window.electron) {
      set({ isSettingsLoaded: true })
      return
    }
    try {
      const stored = (await window.electron.store.get('settings')) as Partial<AppSettings> | undefined
      if (stored) {
        set({ ...DEFAULT_SETTINGS, ...stored, isSettingsLoaded: true })
      } else {
        set({ isSettingsLoaded: true })
      }
    } catch {
      set({ isSettingsLoaded: true })
    }
  },

  set: (key, value) => {
    const patch = { [key]: value } as unknown as Partial<SettingsState>
    set(patch)
    void persist(pick(get()), settingsSaveFailed => set({ settingsSaveFailed }))
  },

  reset: () => {
    set({ ...DEFAULT_SETTINGS })
    void persist(pick(get()), settingsSaveFailed => set({ settingsSaveFailed }))
  },
}))
