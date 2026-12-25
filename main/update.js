// Updates. The app asks for a small signed note about the newest version, downloads it when the person says so, checks it,
// then the new copy replaces the old file and opens. Only files signed with the creator's key are ever accepted.
const { app } = require('electron');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const pkg = require('../package.json');

const FILE = 'Gaming-Center.exe',
  MAX = 400e6;
const REPO = /^[\w.-]+\/[\w.-]+$/.test(pkg.updates?.repo || '') ? pkg.updates.repo : null;
// Only a server on this same PC can stand in for GitHub, for testing. Its files still need the right signature.
const LOCAL = /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.GC_UPDATE_URL || '') ? process.env.GC_UPDATE_URL : null;
const noteUrl = LOCAL ? `${LOCAL}/latest.json` : REPO && `https://github.com/${REPO}/releases/latest/download/latest.json`;
const fileUrl = v => (LOCAL ? `${LOCAL}/v${v}/${FILE}` : `https://github.com/${REPO}/releases/download/v${v}/${FILE}`);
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
  try {
    return crypto.verify(
      null,
      signedPart(n),
      { key: Buffer.from(key, 'base64'), format: 'der', type: 'spki' },
      Buffer.from(n.sig, 'base64'),
    )
      ? n
      : null;
  } catch {
    return null;
  }
}

let state = { state: noteUrl ? 'idle' : 'off' },
  note = null,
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
    if (!newer(n.version, app.getVersion())) return set({ state: 'latest' });
    note = n;
    return set({ state: 'ready', version: n.version, notes: n.notes });
  } catch {
    return note ? state : set({ state: 'failed', error: 'Could not check for updates. Try again later.' });
  } finally {
    busy = false;
  }
}
async function install(quit) {
  if (busy || !note) return state;
  const target = process.env.PORTABLE_EXECUTABLE_FILE;
  if (!target) throw new Error('This copy can’t update itself.');
  const n = note,
    dir = path.join(app.getPath('userData'), 'update'),
    part = path.join(dir, 'download.part'),
    file = path.join(dir, 'Gaming Center.exe');
  busy = true;
  const back = error => {
    set({ state: 'ready', version: n.version, notes: n.notes });
    throw new Error(error);
  };
  try {
    try {
      const t = target + '.check';
      fs.writeFileSync(t, '');
      fs.unlinkSync(t);
    } catch {
      return back('Gaming Center can’t replace itself in this folder. Move it to your desktop and try again.');
    }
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
        const r = await fetch(fileUrl(n.version), { signal: stop.signal });
        if (!r.ok) throw new Error('status ' + r.status);
        for await (const b of r.body) {
          alive();
          got += b.length;
          if (got > n.size) throw new Error('too big');
          hash.update(b);
          fs.writeSync(out, b);
          const p = Math.floor((got / n.size) * 100);
          if (p !== pct) set({ state: 'downloading', version: n.version, pct: (pct = p) });
        }
      } finally {
        clearTimeout(idle);
      }
    } catch {
      return back('The update didn’t finish downloading. Check your internet and try again.');
    } finally {
      fs.closeSync(out);
    }
    if (got !== n.size || hash.digest('hex') !== n.sha256) {
      fs.rmSync(dir, { recursive: true, force: true });
      return back('The download didn’t match the real update, so it was thrown away. Try again later.');
    }
    fs.renameSync(part, file);
    set({ state: 'restarting', version: n.version });
    const env = { ...process.env };
    for (const k of Object.keys(env)) if (/^PORTABLE_EXECUTABLE/i.test(k)) delete env[k];
    await new Promise((ok, no) => {
      const c = spawn(file, ['--gc-replace=' + target], { detached: true, stdio: 'ignore', env });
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
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (/^PORTABLE_EXECUTABLE/i.test(k)) delete env[k];
  const c = spawn(t, [done ? '--updated' : '--update-failed'], { detached: true, stdio: 'ignore', env });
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
module.exports = { start, check, install, swap, swapTarget, outcome, current: () => state, readNote, signedPart, newer };
