// Shortcut syntax shared by the renderer and Electron main process.

const NAMED_KEYS: Record<string, string> = {
  space: 'Space',
  tab: 'Tab',
  escape: 'Escape',
  esc: 'Escape',
  enter: 'Enter',
  return: 'Return',
  backspace: 'Backspace',
  delete: 'Delete',
  up: 'Up',
  arrowup: 'Up',
  down: 'Down',
  arrowdown: 'Down',
  left: 'Left',
  arrowleft: 'Left',
  right: 'Right',
  arrowright: 'Right',
  home: 'Home',
  end: 'End',
  pageup: 'PageUp',
  pagedown: 'PageDown',
  insert: 'Insert',
  comma: ',',
  ',': ',',
  plus: 'Plus',
  printscreen: 'PrintScreen',
  prtscn: 'PrintScreen',
  prtsc: 'PrintScreen',
}

const FUNCTION_KEY = /^f(?:[1-9]|1\d|2[0-4])$/

export function splitShortcut(input: string): string[] {
  return String(input)
    .toLowerCase()
    .trim()
    .replace(/\bprint\s+screen\b/g, 'printscreen')
    .replace(/\bprt\s*sc(n)?\b/g, 'printscreen')
    .replace(/\+\s*\+$/, '+plus')
    .split('+')
    .map((part) => part.trim())
}

/**
 * Normalize a user-entered shortcut ("ctrl+space", "ctrl+shift+k", "Print Screen")
 * into an Electron accelerator ("Control+Space", "PrintScreen"). Returns null when
 * the input cannot be parsed.
 */
export function toAccelerator(input: string): string | null {
  const parts = splitShortcut(input)
  if (parts.some((part) => !part)) return null

  const mods = new Set<string>()
  let key = ''
  for (const part of parts) {
    switch (part) {
      case 'ctrl':
      case 'control':
        mods.add('Control')
        break
      case 'cmd':
      case 'command':
      case 'meta':
        mods.add('Command')
        break
      case 'cmdorctrl':
      case 'commandorcontrol':
        mods.add('CmdOrCtrl')
        break
      case 'alt':
      case 'option':
        mods.add('Alt')
        break
      case 'shift':
        mods.add('Shift')
        break
      case 'super':
      case 'win':
        mods.add('Super')
        break
      default:
        if (key) return null
        key = part
    }
  }
  if (!key) return null

  // Bare (modifier-less) shortcuts are only accepted for function keys and PrintScreen —
  // a bare letter or ordinary named key would swallow that input system-wide.
  const isBareAllowed =
    FUNCTION_KEY.test(key) || key === 'printscreen' || key === 'prtscn' || key === 'prtsc'
  if (mods.size === 0 && !isBareAllowed) return null

  if (Object.prototype.hasOwnProperty.call(NAMED_KEYS, key)) {
    key = NAMED_KEYS[key]
  } else if (key.length === 1) {
    key = key.toUpperCase()
  } else if (FUNCTION_KEY.test(key)) {
    key = key.toUpperCase()
  } else {
    return null
  }

  return [...mods, key].join('+')
}
