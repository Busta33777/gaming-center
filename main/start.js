// First file to run. A freshly downloaded update only swaps itself into place here; otherwise the app opens as usual.
const { app } = require('electron');
const path = require('path'),
  os = require('os');
if (process.argv.some(a => a.startsWith('--gc-replace='))) {
  app.setPath('userData', path.join(os.tmpdir(), 'gaming-center-update'));
  require('./update').swap();
} else require('./main');
