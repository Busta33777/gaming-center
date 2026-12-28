// The Rovex account: signing in, linking Steam and Epic, and keeping progress the same on each of the person's PCs. The other
// half is server/account.js, and how two PCs' progress is brought together is in merge.js.
//
// The password never leaves this PC. It is first turned into something else with scrypt, which is slow on purpose, and that is what
// the service gets to see.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { app } = require('electron');
const { ADDRESS, LOCAL, request, lock, unlock } = require('./online');
const { merge, join, portable, equal, further, DEVICE } = require('./merge');
const login = require('./steam-login');

const SETTLE = LOCAL ? 300 : 5000; // wait for a quiet moment before sending changes
const GAP = LOCAL ? 300 : 15000;
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0, O, 1, I or L

let hooks = null,
  dir = null,
  A = null, // who is signed in: { id, name, steam, epic, noSteam, noEpic, since, pcs, creator, key, pc }
  now = { wait: false, busy: false, error: '', at: 0, trouble: '' },
  proof = null; // { id, key, name } after Steam confirmed somebody who lost their password

// ---- files ----
const file = n => path.join(dir, n);
const read = f => {
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch {
    return null;
  }
};
function write(f, o) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f + '.tmp', JSON.stringify(o));
  fs.renameSync(f + '.tmp', f);
}
const remove = f => fs.rmSync(f, { force: true });
function remember() {
  if (!A) return remove(file('account.json'));
  const { key, creator, ...open } = A;
  return write(file('account.json'), { ...open, lock: lock(JSON.stringify({ key, creator })) });
}
function recall() {
  const o = read(file('account.json')),
    l = o && unlock(o.lock);
  if (!l) return null;
  const { lock: _, ...open } = o;
  return { ...open, ...JSON.parse(l) };
}

// ---- where things stand ----
// off (this copy has no online service), out, mail (no email address yet), link (Steam or Epic still to do), sync (getting progress for the first time), in
const attached = () => !!A && hooks.save().link?.acct === A.id;
function state() {
  if (!ADDRESS) return 'off';
  if (!A) return 'out';
  // Only once the service has said so, so nobody is stopped while they're offline.
  if (A.email === '') return 'mail';
  // A phone can't see which accounts there are, so it doesn't insist on linking them.
  if (!hooks.phone && ((!A.steam && !A.noSteam) || (!A.epic && !A.noEpic))) return 'link';
  return attached() ? 'in' : 'sync';
}
const ready = () => ['in', 'off'].includes(state());
function current() {
  const S = hooks.save();
  return {
    state: state(),
    ...now,
    ...(A ? { name: A.name, since: A.since, pcs: A.pcs, email: A.email || '', news: !!A.news, steam: A.steam, epic: !!A.epic, noSteam: A.noSteam, noEpic: A.noEpic } : {}),
    proven: proof ? proof.name : '',
    // Progress on this PC that isn't in any account yet.
    loose: !S.link && S.xp > 0,
    here: hooks.here(),
  };
}
function tell(o = {}) {
  Object.assign(now, o);
  hooks.changed(current());
}

// ---- talking to the service ----
async function ask(method, where, body) {
  const key = A?.key;
  if (!key) throw Object.assign(new Error('Sign in first.'), { status: 401 });
  try {
    return await request(method, where, body, key);
  } catch (e) {
    if (e.status === 401 && A?.key === key) forget(e.message);
    throw e;
  }
}
const answer = async (...a) => (await ask(...a)).json();
function forget(error = '') {
  login.cancel();
  A = null;
  proof = null;
  remember();
  hooks.out();
  tell({ wait: false, busy: false, error, trouble: '' });
}

// ---- passwords ----
const stretch = (name, pass) =>
  new Promise((ok, bad) =>
    crypto.scrypt(
      pass.normalize('NFKC'),
      'gaming-center|' + name.toLowerCase(),
      32,
      { N: 131072, r: 8, p: 1, maxmem: 256 * 1024 * 1024 },
      (e, k) => (e ? bad(e) : ok(k.toString('hex'))),
    ),
  );
const COMMON = /^(password|qwerty|letmein|iloveyou|welcome|gamingcenter|rovex|abc|12345|11111|00000)/i;
function goodName(v) {
  const n = String(v || '').trim();
  if (!/^[a-z0-9_-]{3,20}$/i.test(n)) throw new Error('Use 3 to 20 letters, numbers, dashes or underscores for the username.');
  return n;
}
function goodPass(name, v) {
  const p = String(v || '');
  if (p.length < 8) throw new Error('Use at least 8 characters for the password.');
  if (p.length > 200) throw new Error('That password is too long.');
  if (p.toLowerCase().includes(name.toLowerCase())) throw new Error('Don’t put your username in your password.');
  if (/^(.)\1+$/.test(p) || (COMMON.test(p) && p.length < 14)) throw new Error('That password is too easy to guess. Pick another one.');
  return p;
}
function newCode() {
  let s = '';
  while (s.length < 20) s += LETTERS[crypto.randomInt(LETTERS.length)];
  return s;
}
const plainCode = c =>
  String(c || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
const codeHash = c =>
  crypto
    .createHash('sha256')
    .update('gaming-center-recovery|' + plainCode(c))
    .digest('hex');
const shownCode = c => c.match(/.{4}/g).join('-');

// ---- signing in ----
const facts = r => ({
  id: r.id,
  name: r.name,
  steam: r.steam,
  epic: r.epic,
  noSteam: r.noSteam,
  noEpic: r.noEpic,
  since: r.since,
  pcs: r.pcs,
  email: r.email,
  news: r.news === true,
  // A pretend service can't hand out the Creator tag in the real app.
  creator: r.creator === true && !(LOCAL && app.isPackaged),
});
async function begin(r) {
  A = { ...facts(r), key: r.key, pc: crypto.randomBytes(6).toString('hex') };
  proof = null;
  remember();
  await hooks.who();
  tell({ error: '', wait: false });
  if (state() === 'sync') attach();
  else if (state() === 'in') touch(0);
}
// news: whether they ticked the box for monthly updates.
async function create(name, pass, email, news) {
  const n = goodName(name),
    p = goodPass(n, pass),
    mail = String(email || '').trim(),
    code = newCode();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) throw new Error('Type your email address.');
  const o = { name: n, pass: await stretch(n, p), recover: codeHash(code), email: mail, news: news === true };
  await begin(await (await request('POST', '/account/new', o)).json());
  return shownCode(code);
}
async function enter(name, pass) {
  const n = goodName(name);
  if (!pass) throw new Error('Type your password.');
  await begin(await (await request('POST', '/account/in', { name: n, pass: await stretch(n, String(pass)) })).json());
}
// With the recovery code, or without one after Steam confirmed who it is. Gives a new recovery code.
async function reset(name, code, pass) {
  const n = proof ? proof.name : goodName(name),
    p = goodPass(n, pass),
    fresh = newCode();
  if (!proof && plainCode(code).length !== 20) throw new Error('The recovery code has 20 letters and numbers.');
  const who = proof ? { steam: proof.key } : { code: codeHash(code) };
  await begin(
    await (await request('POST', '/account/reset', { name: n, pass: await stretch(n, p), recover: codeHash(fresh), ...who })).json(),
  );
  return shownCode(fresh);
}
async function prove() {
  tell({ wait: true, error: '' });
  try {
    const r = await login.start(),
      { name } = await (await request('POST', '/account/whose', { steam: r.key })).json();
    proof = { ...r, name };
    hooks.focus();
    tell({ wait: false });
  } catch (e) {
    tell({ wait: false, error: e.message === 'Canceled.' ? '' : e.message });
  }
}
function cancel() {
  login.cancel();
  proof = null;
  tell({ wait: false, error: '' });
}
// The same new password as the old one only gives a new recovery code.
async function password(old, pass) {
  const p = old === pass ? String(pass) : goodPass(A.name, pass),
    code = newCode();
  const [was, next] = [await stretch(A.name, String(old || '')), await stretch(A.name, p)];
  A = { ...A, ...facts(await answer('POST', '/account/pass', { old: was, pass: next, recover: codeHash(code) })) };
  remember();
  tell();
  return shownCode(code);
}
async function setEmail(email, news) {
  await took(await answer('POST', '/account/email', { email: String(email || '').trim(), news: news === true }));
}
async function out() {
  if (dirty()) await Promise.race([sync(), new Promise(r => setTimeout(r, 6000))]).catch(() => {});
  await ask('POST', '/account/out').catch(() => {});
  if (A) forget();
}
async function erase(pass) {
  const id = A.id;
  await answer('POST', '/account/delete', { pass: await stretch(A.name, String(pass || '')) });
  // Progress on this PC stays, and goes into the next account that is made here.
  const S = hooks.save();
  if (S.link?.acct === id) {
    const { link, ...rest } = S;
    hooks.use({ ...rest, sync: {} });
  }
  forget();
}

// ---- linking ----
const link = async o => took(await answer('POST', '/account/link', o));
async function took(r) {
  A = { ...A, ...facts(r) };
  remember();
  await hooks.who();
  tell({ error: '', wait: false });
  if (state() === 'sync') attach();
  else touch(0);
}
async function linkSteam() {
  const id = A?.id;
  tell({ wait: true, error: '' });
  try {
    const r = await login.start();
    if (A?.id !== id) return;
    const here = hooks.steam();
    if (here && r.id !== here)
      throw new Error(
        'That was a different Steam account. Use the one that’s signed in to Steam on this PC, or switch accounts in Steam first.',
      );
    hooks.steamKey(r.id, r.key);
    await link({ steam: r.key });
    hooks.focus();
  } catch (e) {
    if (A?.id === id) tell({ wait: false, error: e.message === 'Canceled.' ? '' : e.message });
  }
}
async function linkEpic() {
  const epic = hooks.epic();
  if (!epic) throw new Error('No Epic Games account was found on this PC. Open the Epic Games Launcher, sign in, then try again.');
  await link({ epic });
}

// ---- progress ----
// save.link says which account the progress on this PC belongs to and which online copy it was last brought in line with:
// { acct, rev, base, pending, pics }
const open = b => hooks.clean(JSON.parse(zlib.gunzipSync(b, { maxOutputLength: 40e6 }).toString('utf8')));
async function get(since) {
  let r;
  try {
    r = await ask('GET', '/account/save?since=' + since);
  } catch (e) {
    if (e.status === 404) return { rev: 0, data: null };
    throw e;
  }
  if (r.status === 204) return null;
  return { rev: +r.headers.get('x-rev'), data: open(Buffer.from(await r.arrayBuffer())) };
}
const onlyHere = s => Object.fromEntries(DEVICE.filter(k => s.settings?.[k] !== undefined).map(k => [k, s.settings[k]]));
const use = (s, link) => hooks.use({ ...s, settings: { ...s.settings, ...onlyHere(hooks.save()) }, link });
const backup = s =>
  write(file(path.join('backups', `before-sign-in-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`)), portable(s));

// The first time this account is used on this PC.
let attaching = null;
function attach() {
  attaching =
    attaching ||
    settle()
      .then(
        () => tell({ busy: false, error: '' }),
        e => tell({ busy: false, error: A ? e.message : now.error }),
      )
      .finally(() => {
        attaching = null;
        if (attached()) touch(0);
      });
  return attaching;
}
async function settle() {
  const id = A.id;
  tell({ busy: true, error: '' });
  const online = await get(0);
  if (A?.id !== id) return;
  const S = hooks.save(),
    LOOSE = file(path.join('saves', 'loose.json'));
  // Somebody else's progress stays on this PC for when they sign in again.
  if (S.link) write(file(path.join('saves', S.link.acct + '.json')), S);
  const was = read(file(path.join('saves', id + '.json')));
  if (was?.link?.acct === id) return use(was, was.link);
  // Progress from before accounts existed belongs to whoever uses this PC's Steam account.
  const kept = read(LOOSE);
  let mine = S.link ? kept?.data : S;
  const seat = S.link ? kept?.steam : hooks.steam();
  if (mine && A.steam && seat && seat !== A.steam) {
    if (!S.link) write(LOOSE, { steam: seat, data: S });
    mine = null;
  } else if (S.link && mine) remove(LOOSE);
  const { rev, data } = online;
  if (mine && (mine.xp > 0 || Object.keys(mine.profile || {}).length)) {
    if (data) backup(mine);
    use({ ...(data ? join(mine, data) : mine) }, { acct: id, rev, base: data });
    if (data && mine.xp > 0) now.kept = further(mine, data) > 0 ? 'here' : 'online';
  } else use(merge({}, {}, data || {}), { acct: id, rev, base: data });
  return undefined;
}

let timer = null,
  due = Infinity,
  last = 0,
  running = null;
function touch(ms = SETTLE) {
  if (!hooks || state() !== 'in' || Date.now() + ms >= due) return;
  due = Date.now() + ms;
  clearTimeout(timer);
  timer = setTimeout(() => {
    due = Infinity;
    const wait = GAP - (Date.now() - last);
    if (running || wait > 0) touch(Math.max(wait, 1000));
    else sync();
  }, ms);
}
const dirty = () => state() === 'in' && !(hooks.save().link.base && equal(portable(hooks.save()), hooks.save().link.base));
function sync() {
  if (state() !== 'in') return Promise.resolve();
  running =
    running ||
    work()
      .then(
        () => tell({ at: Date.now(), trouble: '' }),
        e => {
          if (!A) return;
          tell({ trouble: e.message });
          touch(60000);
        },
      )
      .finally(() => {
        running = null;
        last = Date.now();
      });
  return running;
}
async function work() {
  const id = A.id,
    same = () => A?.id === id && attached();
  for (let i = 0; i < 6; i++) {
    const got = await get(hooks.save().link.rev);
    if (!same()) return;
    if (got) absorb(got);
    const S = hooks.save(),
      L = S.link;
    if (!dirty()) break;
    // What is sent is written down first. If the answer gets lost on the way, the count in sync tells whether it arrived, so
    // nothing is added a second time.
    const n = (S.sync[A.pc] || 0) + 1;
    S.sync = { ...S.sync, [A.pc]: n };
    const data = portable(S);
    L.pending = { pc: A.pc, n, data };
    hooks.flush();
    let r;
    try {
      r = await answer('PUT', '/account/save?base=' + L.rev, zlib.gzipSync(JSON.stringify(data), { level: 9 }));
    } catch (e) {
      if (e.status === 409 && same()) continue;
      throw e;
    }
    if (!same()) return;
    const { pending, ...rest } = hooks.save().link;
    hooks.save().link = { ...rest, rev: r.rev, base: data };
    hooks.flush();
    if (dirty()) touch();
    break;
  }
  await pictures(same);
}
// Something newer is online: take it, with whatever changed here since the last time added to it.
function absorb({ rev, data }) {
  const S = hooks.save(),
    { pending, ...L } = S.link;
  if (!data) {
    hooks.use({ ...S, link: { ...L, rev: 0, base: null } });
    return;
  }
  const base = pending && (data.sync?.[pending.pc] || 0) >= pending.n ? pending.data : L.base;
  // Without a copy to compare with, both could hold the same cards, so they aren't added up.
  hooks.use({ ...S, ...(base ? merge(base, S, data) : join(S, data)), link: { ...L, rev, base: data } });
}

// ---- the person's own avatar and background pictures ----
const missed = new Map();
async function pictures(same) {
  for (const k of ['avatarFile', 'backgroundFile']) {
    const name = hooks.save().profile[k];
    if (!name) continue;
    const have = hooks.save().link.pics?.[k] === name;
    if (hooks.hasPicture(name)) {
      if (have) continue;
      const b = hooks.picture(name);
      if (b) await ask('PUT', '/account/pic?name=' + encodeURIComponent(name), b);
    } else {
      if (Date.now() - (missed.get(name) || 0) < (LOCAL ? 1000 : 60000)) continue;
      try {
        hooks.keepPicture(name, Buffer.from(await (await ask('GET', '/account/pic?name=' + encodeURIComponent(name))).arrayBuffer()));
      } catch (e) {
        if (e.status !== 404) throw e;
        missed.set(name, Date.now());
        continue;
      }
    }
    if (!same()) return;
    const L = hooks.save().link;
    hooks.save().link = { ...L, pics: { ...L.pics, [k]: name } };
    hooks.flush();
  }
}

// ---- for the other parts of the app ----
const steam = () => A?.steam || null;
const mine = (store, id) => {
  if (!ADDRESS || !A) return true;
  return store === 'steam' ? !!A.steam && id === A.steam : !!A.epic && (!id || id === A.epic);
};
// A key for share.js and phone.js on a PC where nobody went through Steam's page.
const keyFor = async id => {
  if (state() !== 'in' || !A.steam || A.steam !== id) return null;
  const r = await answer('POST', '/account/steamkey');
  return r.id === id ? r.key : null;
};

// Only the iPhone app asks for these: a key for the parts of the service that phones use, and the games of the linked Steam account.
const phoneKey = async () => (await answer('POST', '/account/phone')).key;
const games = () => answer('GET', '/account/steam');

// hooks: save() the save object, use(save) replaces it, flush() writes it now, clean(data) checks what came from online, steam() and
// epic() the accounts on this PC, who() after the person changed, here() what the sign-in page can say about this PC, out(),
// phone true in the iPhone app, steamKey(id, key), hasPicture(name), picture(name), keepPicture(name, data), changed(state), focus()
function start(folder, h) {
  dir = folder;
  hooks = h;
  if (!ADDRESS) return;
  A = recall();
}
// After the libraries have been read.
let going = false;
async function go() {
  if (going || !ADDRESS) return;
  going = true;
  setInterval(() => touch(0), LOCAL ? 3000 : 120000);
  if (!A) return;
  if (state() === 'sync') attach();
  touch(LOCAL ? 100 : 2000);
  try {
    const r = await answer('GET', '/account');
    if (A?.id !== r.id) return;
    A = { ...A, ...facts(r) };
    remember();
    await hooks.who();
    tell();
    if (state() === 'sync') attach();
  } catch {
    /* offline: everything works from the copy on this PC */
  }
}
const looked = () => {
  if (Date.now() - last > 15000) touch(0);
};

module.exports = {
  start,
  go,
  looked,
  touch,
  sync,
  dirty,
  state,
  ready,
  current,
  create,
  enter,
  reset,
  prove,
  cancel,
  password,
  setEmail,
  out,
  erase,
  linkSteam,
  linkEpic,
  noSteam: () => link({ noSteam: true }),
  noEpic: () => link({ noEpic: true }),
  retry: () => attach(),
  steam,
  mine,
  keyFor,
  phoneKey,
  games,
  name: () => A?.name || '',
  creator: () => A?.creator === true,
};
