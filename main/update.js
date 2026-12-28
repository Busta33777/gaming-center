// Updates. The app asks for a small signed note about the newest version, downloads it when the person says so, checks it,
// then the new copy replaces the old one and opens. Only files signed with the creator's key are ever accepted.
// There are two kinds of copies: the installed app, which its installer replaces, and the single file that needs no installing.
const { app } = require('electron');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const pkg = require('../package.json');

const FILE = 'Gaming-Center.exe',
  SETUP = 'Gaming-Center-Setup.exe',
  MAX = 400e6;
const REPO = /^[\w.-]+\/[\w.-]+$/.test(pkg.updates?.repo || '') ? pkg.updates.repo : null;
// Only a server on this same PC can stand in for GitHub, for testing. Its files still need the right signature.
const LOCAL = /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.GC_UPDATE_URL || '') ? process.env.GC_UPDATE_URL : null;
const noteUrl = LOCAL ? `${LOCAL}/latest.json` : REPO && `https://github.com/${REPO}/releases/latest/download/latest.json`;
const fileUrl = (v, f) => (LOCAL ? `${LOCAL}/v${v}/${f}` : `https://github.com/${REPO}/releases/download/v${v}/${f}`);
const portable = process.env.PORTABLE_EXECUTABLE_FILE || null,
  installed = app.isPackaged && !portable && fs.existsSync(path.join(path.dirname(process.execPath), `Uninstall ${app.getName()}.exe`));
const wait = ms => new Promise(r => setTimeout(r, ms));

const nums = v => (/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(v || '') ? v.split('.').map(Number) : null);
function newer(a, b) {
  const x = nums(a),
    y = nums(b);
  if (!x || !y) return false;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}
const signedPart = n => Buffer.from(JSON.stringify(['gaming-center-update', n.version, n.sha256, n.size, n.notes]));
// The installer has its own signature, because older versions only know the first one.
const setupPart = n => Buffer.from(JSON.stringify(['gaming-center-setup', n.version, n.setup.sha256, n.setup.size]));
function readNote(text, key = pkg.updates?.key) {
  let n;
  try {
    n = JSON.parse(text);
  } catch {
    return null;
  }
  if (
    !n ||
    !nums(n.version) ||
    !/^[0-9a-f]{64}$/.test(n.sha256 || '') ||
    !Number.isInteger(n.size) ||
    n.size < 1e6 ||
    n.size > MAX ||
    typeof n.notes !== 'string' ||
    n.notes.length > 2000 ||
    typeof n.sig !== 'string'
  )
    return null;
  const good = (part, sig) => {
    try {
      return crypto.verify(null, part(), { key: Buffer.from(key, 'base64'), format: 'der', type: 'spki' }, Buffer.from(sig, 'base64'));
    } catch {
      return false;
    }
  };
  if (!good(() => signedPart(n), n.sig)) return null;
  const u = n.setup;
  if (
    !u ||
    !/^[0-9a-f]{64}$/.test(u.sha256 || '') ||
    !Number.isInteger(u.size) ||
    u.size < 1e6 ||
    u.size > MAX ||
    typeof u.sig !== 'string' ||
    !good(() => setupPart(n), u.sig)
  )
    delete n.setup;
  return n;
}

let state = { state: noteUrl ? 'idle' : 'off' },
  note = null, // a newer version
  newest = null, // the newest one, which may be this one
  tell = () => {},
  busy = false;
const set = s => {
  state = s;
  tell(state);
  return state;
};
async function check() {
  if (!noteUrl || busy) return state;
  busy = true;
  try {
    const r = await fetch(noteUrl, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
    if (r.status === 404) return set({ state: 'latest' });
    if (!r.ok) throw new Error('status ' + r.status);
    const n = readNote((await r.text()).slice(0, 10000));
    if (!n) throw new Error('not signed');
    newest = n;
    if (!newer(n.version, app.getVersion())) return set({ state: 'latest' });
    note = n;
    return set({ state: 'ready', version: n.version, notes: n.notes });
  } catch {
    return note ? state : set({ state: 'failed', error: 'Could not check for updates. Try again later.' });
  } finally {
    busy = false;
  }
}
// Downloads one of the two files and only keeps it if it is exactly the signed one.
async function fetchFile(n, { name, sha256, size }, file, back) {
  const dir = path.dirname(file),
    part = path.join(dir, 'download.part');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  set({ state: 'downloading', version: n.version, pct: 0 });
  const hash = crypto.createHash('sha256');
  let got = 0,
    pct = 0;
  const out = fs.openSync(part, 'w');
  try {
    const stop = new AbortController();
    let idle;
    const alive = () => {
      clearTimeout(idle);
      idle = setTimeout(() => stop.abort(), 45000);
    };
    alive();
    try {
      const r = await fetch(fileUrl(n.version, name), { signal: stop.signal });
      if (!r.ok) throw new Error('status ' + r.status);
      for await (const b of r.body) {
        alive();
        got += b.length;
        if (got > size) throw new Error('too big');
        hash.update(b);
        fs.writeSync(out, b);
        const p = Math.floor((got / size) * 100);
        if (p !== pct) set({ state: 'downloading', version: n.version, pct: (pct = p) });
      }
    } finally {
      clearTimeout(idle);
    }
  } catch {
    return back('The download didn’t finish. Check your internet and try again.');
  } finally {
    fs.closeSync(out);
  }
  if (got !== size || hash.digest('hex') !== sha256) {
    fs.rmSync(dir, { recursive: true, force: true });
    return back('The download didn’t match the real file, so it was thrown away. Try again later.');
  }
  fs.renameSync(part, file);
  return file;
}
// A copy started from here must not think it is this one.
function clear() {
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (/^PORTABLE_EXECUTABLE/i.test(k)) delete env[k];
  return env;
}
const updateDir = () => path.join(app.getPath('userData'), 'update');

// The installer runs once this copy has closed and saved everything. It replaces the installed app and opens it.
async function runSetup(n, quit, args, back) {
  const file = await fetchFile(n, { name: SETUP, ...n.setup }, path.join(updateDir(), 'Gaming Center Setup.exe'), back);
  set({ state: 'restarting', version: n.version });
  app.once('quit', () => {
    const go = (f, a) => {
      const c = spawn(f, a, { detached: true, stdio: 'ignore', env: clear() });
      c.on('error', () => {});
      c.unref();
      return c.pid;
    };
    if (!go(file, args)) go(portable || process.execPath, ['--update-failed']);
  });
  quit();
  return state;
}
// Puts the app on this PC like any other program: in the Start menu, on the desktop and in Windows' list of apps.
async function moveIn(quit) {
  if (!portable) throw new Error('Gaming Center is already installed.');
  if (busy) return state;
  if (!newest) await check();
  if (busy) return state;
  const n = newest,
    was = state;
  if (!n?.setup || newer(app.getVersion(), n.version))
    throw new Error('The installer couldn’t be reached. Check your internet and try again.');
  busy = true;
  try {
    return await runSetup(
      n,
      () => {
        // The installed app puts this file in the Recycle Bin, because it isn't needed any more.
        fs.writeFileSync(movedFile(), JSON.stringify({ file: portable }));
        quit();
      },
      [],
      error => {
        set(was);
        throw new Error(error);
      },
    );
  } finally {
    busy = false;
  }
}
const movedFile = () => path.join(app.getPath('userData'), 'moved.json');
// The installed app's first start after that. Returns whether it just moved in.
function movedIn(trash) {
  if (!installed) return false;
  let f;
  try {
    f = JSON.parse(fs.readFileSync(movedFile(), 'utf8')).file;
    fs.rmSync(movedFile(), { force: true });
  } catch {
    return false;
  }
  const inside = String(f)
    .toLowerCase()
    .startsWith(path.dirname(process.execPath).toLowerCase() + path.sep);
  if (typeof f === 'string' && path.isAbsolute(f) && /\.exe$/i.test(f) && !inside)
    (async () => {
      // It may still be closing.
      for (let i = 0; i < 20 && fs.existsSync(f); i++) {
        await wait(1500);
        await trash(f).catch(() => {});
      }
    })();
  return true;
}

async function install(quit) {
  if (busy || !note) return state;
  const n = note;
  const back = error => {
    set({ state: 'ready', version: n.version, notes: n.notes });
    throw new Error(error);
  };
  if (installed) {
    if (!n.setup) throw new Error('This update has no installer. Try again later.');
    busy = true;
    try {
      return await runSetup(n, quit, ['--updated'], back);
    } finally {
      busy = false;
    }
  }
  const target = portable;
  if (!target) throw new Error('This copy can’t update itself.');
  busy = true;
  try {
    try {
      const t = target + '.check';
      fs.writeFileSync(t, '');
      fs.unlinkSync(t);
    } catch {
      return back('Gaming Center can’t replace itself in this folder. Move it to your desktop and try again.');
    }
    const file = await fetchFile(n, { name: FILE, sha256: n.sha256, size: n.size }, path.join(updateDir(), 'Gaming Center.exe'), back);
    set({ state: 'restarting', version: n.version });
    await new Promise((ok, no) => {
      const c = spawn(file, ['--gc-replace=' + target], { detached: true, stdio: 'ignore', env: clear() });
      c.once('spawn', () => {
        c.unref();
        ok();
      });
      c.once('error', no);
    }).catch(() => back('Windows did not let the update start. Try again.'));
    quit();
    return state;
  } finally {
    busy = false;
  }
}
// ---- the new copy's first job: take the old copy's place ----
const arg = process.argv.find(a => a.startsWith('--gc-replace='));
const swapTarget = arg ? arg.slice(13) : null;
async function swap() {
  const self = process.env.PORTABLE_EXECUTABLE_FILE,
    t = path.normalize(swapTarget);
  let done = false;
  if (
    !self ||
    !path.isAbsolute(t) ||
    !/\.exe$/i.test(t) ||
    path.basename(path.dirname(self)) !== 'update' ||
    !fs.existsSync(t) ||
    t.toLowerCase() === self.toLowerCase()
  )
    return app.exit(1);
  const tmp = t + '.new';
  try {
    fs.copyFileSync(self, tmp);
    for (let i = 0; i < 120 && !done; i++) {
      try {
        fs.renameSync(tmp, t);
        done = true;
      } catch {
        await wait(500);
      }
    }
  } catch {
    /* the old copy stays as it was */
  }
  if (!done)
    try {
      fs.rmSync(tmp, { force: true });
    } catch {
      /* nothing to tidy */
    }
  const c = spawn(t, [done ? '--updated' : '--update-failed'], { detached: true, stdio: 'ignore', env: clear() });
  c.once('error', () => app.exit(1));
  c.once('spawn', () => {
    c.unref();
    app.exit(0);
  });
}

function start(fn) {
  tell = fn;
  const dir = path.join(app.getPath('userData'), 'update');
  setTimeout(async () => {
    for (let i = 0; i < 6 && !busy && fs.existsSync(dir); i++) {
      try {
        fs.rmSync(dir, { recursive: true, force: true });
      } catch {
        await wait(5000);
      }
    }
  }, 15000);
  if (noteUrl) {
    setTimeout(check, 4000);
    setInterval(() => {
      if (state.state !== 'downloading' && state.state !== 'restarting') check();
    }, 4 * 3600e3);
  }
}
const outcome = process.argv.includes('--updated') ? 'updated' : process.argv.includes('--update-failed') ? 'failed' : null;
module.exports = {
  start,
  check,
  install,
  moveIn,
  movedIn,
  clear,
  swap,
  swapTarget,
  outcome,
  installed,
  portable: !!portable,
  current: () => state,
  readNote,
  signedPart,
  setupPart,
  newer,
};
