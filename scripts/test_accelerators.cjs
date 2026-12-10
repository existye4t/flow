const assert = require('node:assert/strict')
const { test } = require('node:test')
const { toAccelerator } = require('../dist-electron/src/shared/shortcuts.js')

test('normalizes keyboard recorder values to Electron accelerators', () => {
  assert.equal(toAccelerator('Ctrl + +'), 'Control+Plus')
  assert.equal(toAccelerator('Ctrl++'), 'Control+Plus')
  assert.equal(toAccelerator('Alt + ArrowLeft'), 'Alt+Left')
  assert.equal(toAccelerator('Ctrl+Control+ArrowUp'), 'Control+Up')
  assert.equal(toAccelerator('CommandOrControl+F24'), 'CmdOrCtrl+F24')
  assert.equal(toAccelerator('Print Screen'), 'PrintScreen')
})

test('rejects incomplete and unsupported accelerators', () => {
  for (const input of ['Ctrl+', 'Ctrl++A', 'F0', 'Ctrl+F25', 'Ctrl+constructor', 'ArrowDown', 'A']) {
    assert.equal(toAccelerator(input), null, input)
  }
})
