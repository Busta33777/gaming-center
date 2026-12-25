// Visiting other people. Sends this person's shared profile (see card.js for exactly what is in it) to the online service in
// server/worker.js, and gets other people's. Signing in happens on Steam's own page in the person's browser, so no password ever
// comes near this app. Turning sharing off deletes the online copy.
const { shell, safeStorage } = require('electron');
const fs = require('fs');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const pkg = require('../package.json');

// Only a server on this same PC can stand in for the real one, for testing.
const LOCAL = /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.GC_SHARE_URL || '') ? process.env.GC_SHARE_URL : null;
const URL_ = LOCAL || (/^https:\/\/[\w.-]+$/.test(pkg.share?.server || '') ? pkg.share.server : null);
const SETTLE = LOCAL ? 1500 : 20000; // wait for a quiet moment before sending changes
const GAP = LOCAL ? 11000 : 30000;
const DAY = 86400000;

let hooks = null,
  file = null,
  kept = {}, // per Steam account: { key, sent, at, erase }
  now = { state: 'wait', error: '' },
  timer = null,
  running = null,
  again = false,
  signing = null;

const hash = s => crypto.createHash('sha256').update(s).digest('hex');
const mine = () => kept[hooks.account()] || null;
function store() {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file + '.tmp', JSON.stringify(kept));
  fs.renameSync(file + '.tmp', file);
}
// The key is locked to this Windows account, so the file is useless to anybody else.
const lock = k => (safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(k).toString('base64') : null);
function unlock(m) {
  try {
    return m?.key ? safeStorage.decryptString(Buffer.from(m.key, 'base64')) : null;
  } catch {
    return null;
  }
}
const keys = new Map(); // for this run only, for PCs where Windows can't lock it
const key = () => keys.get(hooks.account()) || unlock(mine());

async function call(method, where, body, auth = key()) {
  let r;
  try {
    r = await fetch(URL_ + where, {
      method,
      redirect: 'error',
      headers: {
        ...(auth ? { authorization: 'Bearer ' + auth } : {}),
        ...(body ? { 'content-type': Buffer.isBuffer(body) ? 'application/gzip' : 'application/json' } : {}),
      },
      body: Buffer.isBuffer(body) ? body : body && JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error('The profile service couldn’t be reached. Check your internet and try again.');
  }
  const o = await r.json().catch(() => ({}));
  if (r.ok) return o;
  if (r.status === 401 && auth) {
    const m = mine();
    keys.delete(hooks.account());
    if (m) {
      delete m.key;
      store();
    }
    set('signin');
  }
  throw Object.assign(
    new Error(r.status === 429 ? 'That was a bit too fast. Try again in a moment.' : o.error || 'Something went wrong.'),
    {
      status: r.status,
    },
  );
}

function set(state, error = '') {
  if (state === now.state && error === now.error) return;
  now = { state, error };
  hooks.changed(current());
}
// off (not set up in this copy), none (no Steam account), signin, waiting (in the browser), on, paused (sharing turned off), error
const current = () => ({ ...now, state: !URL_ ? 'off' : now.state, at: mine()?.at || 0 });

// Brings the online copy in line with what should be shared. Safe to call as often as needed.
let due = Infinity;
function touch(ms = SETTLE) {
  if (!URL_ || !hooks || Date.now() + ms >= due) return;
  due = Date.now() + ms;
  clearTimeout(timer);
  timer = setTimeout(() => {
    due = Infinity;
    sync();
  }, ms);
}
function sync() {
  if (running) {
    again = true;
    return running;
  }
  running = work()
    .catch(e => {
      if (e.status !== 401) set('error', e.message);
      if (e.status !== 401) touch(120000);
    })
    .finally(() => {
      running = null;
      if (again) {
        again = false;
        touch();
      }
    });
  return running;
}
async function work() {
  const id = hooks.account();
  if (!id) return set('none');
  const m = (kept[id] = kept[id] || {});
  if (!key()) {
    const left = !hooks.sharing() && (m.at || m.erase);
    return set(
      signing ? 'waiting' : 'signin',
      left && !signing ? 'Your online copy is still there. Sign in once more and it will be deleted.' : '',
    );
  }
  if (!hooks.sharing()) {
    if (m.at || m.erase) {
      m.erase = true;
      store();
      await call('DELETE', '/me');
      kept[id] = { key: m.key };
      store();
    }
    return set('paused');
  }
  const card = hooks.card();
  if (!card) return undefined;
  const h = hash(JSON.stringify(card));
  if (h === m.sent && Date.now() - m.at < DAY) return set('on');
  if (m.at && Date.now() - m.at < GAP) return touch(GAP - (Date.now() - m.at));
  // Marked first, so that a copy that did get through is still deleted if sharing is turned off before the answer arrives.
  m.erase = true;
  store();
  await call('PUT', '/me', card);
  if (hooks.account() !== id) return touch();
  Object.assign(m, { sent: h, at: Date.now() });
  delete m.erase;
  store();
  return set('on');
}

// ---- signing in with Steam ----
const DONE = ok =>
  `<!doctype html><html lang="en"><meta charset="utf-8"><title>Gaming Center</title><style>body{background:#0a0e16;color:#eef2f9;font:16px/1.5 system-ui,sans-serif;display:grid;place-content:center;min-height:90vh;margin:0;text-align:center}p{color:#a3afc3}</style><h1>${ok ? 'You’re signed in' : 'That didn’t work'}</h1><p>${ok ? 'You can close this tab and go back to Gaming Center.' : 'Close this tab and try again from Gaming Center.'}</p></html>`;
function stopSigning(s = signing) {
  if (!s) return;
  clearTimeout(s.timer);
  s.server.close();
  s.server.closeAllConnections();
  if (signing === s) signing = null;
}
async function signIn() {
  if (!URL_) throw new Error('Visiting isn’t set up in this copy.');
  const id = hooks.account();
  if (!id) throw new Error('Sign in to Steam on this PC first.');
  stopSigning();
  const proof = crypto.randomBytes(32).toString('hex'),
    state = crypto.randomBytes(24).toString('hex');
  // A tiny page on this PC, only while signing in, that receives the one-time code from the browser.
  const server = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://127.0.0.1');
    const code = u.searchParams.get('code') || '';
    const good = q.method === 'GET' && u.pathname === '/done' && u.searchParams.get('state') === state && /^[0-9a-f]{64}$/.test(code);
    r.writeHead(good ? 200 : 404, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', connection: 'close' });
    if (!good) return r.end(DONE(false));
    finish(id, code, proof).then(
      () => r.end(DONE(true)),
      e => {
        r.end(DONE(false));
        set('signin', e.message);
      },
    );
    return undefined;
  });
  await new Promise((ok, bad) => server.once('error', bad).listen(0, '127.0.0.1', ok));
  signing = {
    server,
    timer: setTimeout(() => {
      stopSigning();
      set('signin', 'The sign-in took too long. Try again when you’re ready.');
    }, 300000),
  };
  set('waiting');
  await shell.openExternal(`${URL_}/login?port=${server.address().port}&state=${state}&want=${hash(proof)}`);
  return current();
}
async function finish(id, code, proof) {
  const s = signing; // only this attempt: a second one may already be waiting
  try {
    const r = await call('POST', '/token', { code, proof }, null);
    if (r.id !== id || hooks.account() !== id)
      throw new Error('That was a different Steam account. Sign in with the one that’s open in Steam on this PC.');
    keys.set(id, r.key);
    kept[id] = { ...kept[id], key: lock(r.key) };
    store();
  } finally {
    setTimeout(() => stopSigning(s), 500);
    if (signing === s) signing = null;
  }
  hooks.focus();
  now = { state: 'on', error: '' };
  hooks.changed(current());
  touch(100);
}
function cancel() {
  stopSigning();
  touch(0);
}

// ---- other people ----
const steamId = v => {
  if (!/^7656119\d{10}$/.test(v || '')) throw new Error('That person could not be found.');
  return v;
};
const needKey = () => {
  if (!URL_ || !key()) throw Object.assign(new Error('Sign in through Steam first.'), { status: 401 });
};
async function visit(id) {
  needKey();
  try {
    return await call('GET', '/u/' + steamId(id));
  } catch (e) {
    if (e.status === 404) return null;
    throw e;
  }
}
async function here(ids) {
  if (!URL_ || !key()) return {};
  const l = (Array.isArray(ids) ? ids : []).filter(x => /^7656119\d{10}$/.test(x)).slice(0, 2000);
  if (!l.length) return {};
  const r = await call('POST', '/here', { ids: l });
  return Object.fromEntries((r.people || []).filter(p => l.includes(p.id)).map(p => [p.id, { level: +p.level || 0, at: +p.at || 0 }]));
}

// hooks: account() the Steam ID in use, sharing() whether it is on, card() what to share, changed(state), focus()
function start(f, h) {
  file = f;
  hooks = h;
  try {
    kept = JSON.parse(fs.readFileSync(f, 'utf8')) || {};
  } catch {
    kept = {};
  }
  if (!URL_) return;
  touch(LOCAL ? 200 : 6000);
  setInterval(() => touch(0), 300000);
}

// For phone.js, which keeps its own copy on the same service with the same key.
async function asMe(method, where, body) {
  needKey();
  return call(method, where, body);
}

module.exports = { start, touch, current, signIn, cancel, visit, here, asMe, address: URL_, local: !!LOCAL };
