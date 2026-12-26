// Visiting other people. Sends this person's shared profile (see card.js for exactly what is in it) to the online service in
// server/worker.js, and gets other people's. It uses the Steam account that is linked to the Gaming Center account. Turning sharing
// off deletes the online copy.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { ADDRESS, LOCAL, request, lock, unlock } = require('./online');

const SETTLE = LOCAL ? 1500 : 20000; // wait for a quiet moment before sending changes
const GAP = LOCAL ? 11000 : 30000;
const DAY = 86400000;

let hooks = null,
  file = null,
  kept = {}, // per Steam account: { key, sent, at, gone }
  now = { state: 'wait', error: '' },
  timer = null,
  running = null,
  again = false;

const hash = s => crypto.createHash('sha256').update(s).digest('hex');
const mine = () => kept[hooks.account()] || null;
function store() {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file + '.tmp', JSON.stringify(kept));
  fs.renameSync(file + '.tmp', file);
}
const keys = new Map(); // for this run only, for PCs where Windows can't lock it
const key = () => keys.get(hooks.account()) || unlock(mine()?.key);

// A new key when there is none, for instance on another PC of the same person.
async function needKey() {
  const id = hooks.account(),
    had = key();
  if (had) return had;
  const k = id && (await hooks.key(id));
  if (!k) throw new Error('Link your Steam account first.');
  keep(id, k);
  return k;
}
function keep(id, k) {
  keys.set(id, k);
  kept[id] = { ...kept[id], key: lock(k) };
  store();
}
// soft: a refusal doesn't throw the key away. A service that doesn't know a newer request yet answers it the same way as a wrong key.
async function call(method, where, body, soft = false) {
  const auth = await needKey();
  try {
    return await (await request(method, where, body, auth)).json();
  } catch (e) {
    if (e.status === 401 && !soft) {
      const m = mine();
      keys.delete(hooks.account());
      if (m) {
        delete m.key;
        store();
      }
      touch();
    }
    throw e;
  }
}

function set(state, error = '') {
  if (state === now.state && error === now.error) return;
  now = { state, error };
  hooks.changed(current());
}
// off (not set up in this copy), none (the linked Steam account isn't the one on this PC), on, paused (sharing turned off), error
const current = () => ({ ...now, state: !ADDRESS ? 'off' : now.state, at: mine()?.at || 0 });

// Brings the online copy in line with what should be shared. Safe to call as often as needed.
let due = Infinity;
function touch(ms = SETTLE) {
  if (!ADDRESS || !hooks || Date.now() + ms >= due) return;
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
      if (e.status === 401) return;
      // Another PC of the same person sent something a moment ago.
      if (e.status === 429) return touch(15000);
      set('error', e.message);
      touch(120000);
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
  await needKey();
  const m = kept[id];
  if (!hooks.sharing()) {
    // Also when this PC never sent one, because another PC may have.
    if (!m.gone) {
      await call('DELETE', '/me');
      kept[id] = { key: kept[id].key, gone: true };
      store();
    }
    return set('paused');
  }
  const card = hooks.card();
  if (!card) return undefined;
  const h = hash(JSON.stringify(card));
  if (h === m.sent && Date.now() - m.at < DAY) return set('on');
  if (m.at && Date.now() - m.at < GAP) return touch(GAP - (Date.now() - m.at));
  delete m.gone;
  store();
  await call('PUT', '/me', card);
  if (hooks.account() !== id) return touch();
  Object.assign(m, { sent: h, at: Date.now() });
  store();
  return set('on');
}

// ---- other people ----
const steamId = v => {
  if (!/^7656119\d{10}$/.test(v || '')) throw new Error('That person could not be found.');
  return v;
};
async function visit(id) {
  try {
    return await call('GET', '/u/' + steamId(id));
  } catch (e) {
    if (e.status === 404) return null;
    throw e;
  }
}
async function here(ids) {
  if (!ADDRESS || !hooks.account()) return {};
  const l = (Array.isArray(ids) ? ids : []).filter(x => /^7656119\d{10}$/.test(x)).slice(0, 2000);
  if (!l.length) return {};
  const r = await call('POST', '/here', { ids: l });
  return Object.fromEntries((r.people || []).filter(p => l.includes(p.id)).map(p => [p.id, { level: +p.level || 0, at: +p.at || 0 }]));
}

// The key from linking Steam works here too.
function useKey(id, k) {
  keep(id, k);
  touch(100);
}
// Somebody signed out: the next person must not use their key.
function drop() {
  keys.clear();
  for (const m of Object.values(kept)) delete m.key;
  store();
  set('none');
}

// hooks: account() the Steam ID in use, or null when it isn't the linked one, key(id) a new key, sharing() whether it is on, card() what to share, changed(state)
function start(f, h) {
  file = f;
  hooks = h;
  try {
    kept = JSON.parse(fs.readFileSync(f, 'utf8')) || {};
  } catch {
    kept = {};
  }
  if (!ADDRESS) return;
  touch(LOCAL ? 200 : 6000);
  setInterval(() => touch(0), 300000);
}

// For phone.js, which keeps its own copy on the same service with the same key.
const asMe = (method, where, body, soft) => call(method, where, body, soft);

module.exports = { start, touch, current, visit, here, useKey, drop, asMe };
