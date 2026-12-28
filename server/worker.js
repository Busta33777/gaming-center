// The small online service behind Rovex accounts (account.js), "visit a friend" and the phone app. Here it keeps one shared
// profile per person and, only for people who connected a phone, one private copy of their library that nobody but their own phone
// can open. No visitor logs. admin.js is for the person who runs it. It runs on Cloudflare Workers with a D1 database (see schema.sql).
//
// Which Steam account somebody has comes from Steam's own sign-in page. After it, the browser is sent back to the Rovex that is running on
// that same PC, which swaps a one-time code for a key. Only a hash of each key is kept here.
import friends from '../main/friends.js';
import cards from '../main/card.js';
import { account, tidy, isBanned } from './account.js';
import { admin, problem } from './admin.js';
import { HEAD, json, no, size, sha, secret, body } from './common.js';

const STEAM = 'https://steamcommunity.com/openid/login';
const MAX_CARD = 49152;
const CODE_LIFE = 300000;
const KEYS_EACH = 8; // PCs per person
const KEEP = 180 * 86400000; // profiles nobody has updated for this long are deleted

const page = (title, text, status = 200) =>
  new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title><style>body{background:#070512;color:#e9f3ff;font:16px/1.5 system-ui,sans-serif;display:grid;place-content:center;min-height:90vh;margin:0;padding:20px;text-align:center}p{color:#a3afc3}</style><h1>${title}</h1><p>${text}</p></html>`,
    {
      status,
      headers: {
        ...HEAD,
        'content-type': 'text/html; charset=utf-8',
        'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'",
      },
    },
  );

// ---- signing in ----
const steamUrl = env => (/^http:\/\/127\.0\.0\.1:\d+\//.test(env.TEST_STEAM || '') ? env.TEST_STEAM : STEAM); // only this PC can stand in for Steam
function asked(q) {
  // The iPhone app has no port to come back to. Its own sign-in window gets the answer instead.
  const port = q.get('port') === 'app' ? 'app' : +q.get('port'),
    state = q.get('state') || '',
    want = q.get('want') || '';
  const known = port === 'app' || (Number.isInteger(port) && port > 1023 && port < 65536);
  return known && /^[0-9a-f]{32,64}$/.test(state) && /^[0-9a-f]{64}$/.test(want) ? { port, state, want } : null;
}
const backUrl = (origin, a) => `${origin}/back?port=${a.port}&state=${a.state}&want=${a.want}`;
function login(url, env) {
  const a = asked(url.searchParams);
  if (!a) return page('That link isn’t complete', 'Start again from Rovex.', 400);
  const to = new URL(steamUrl(env));
  for (const [k, v] of Object.entries({
    ns: 'http://specs.openid.net/auth/2.0',
    mode: 'checkid_setup',
    return_to: backUrl(url.origin, a),
    realm: url.origin,
    identity: 'http://specs.openid.net/auth/2.0/identifier_select',
    claimed_id: 'http://specs.openid.net/auth/2.0/identifier_select',
  }))
    to.searchParams.set('openid.' + k, v);
  return new Response(null, { status: 302, headers: { ...HEAD, location: to.href } });
}
// Checks everything Steam sent, then asks Steam itself whether it really sent it.
async function steamSays(url, env, a) {
  const q = url.searchParams,
    v = k => q.get('openid.' + k) || '';
  const id = /^https:\/\/steamcommunity\.com\/openid\/id\/(7656119\d{10})$/.exec(v('claimed_id'))?.[1];
  const signed = v('signed').split(',');
  if (
    !id ||
    v('mode') !== 'id_res' ||
    v('identity') !== v('claimed_id') ||
    v('op_endpoint') !== STEAM ||
    v('return_to') !== backUrl(url.origin, a) ||
    !['signed', 'op_endpoint', 'claimed_id', 'identity', 'return_to', 'response_nonce', 'assoc_handle'].every(k => signed.includes(k))
  )
    return null;
  const when = Date.parse(v('response_nonce').slice(0, 20));
  if (!(Math.abs(Date.now() - when) < CODE_LIFE)) return null;
  const body = new URLSearchParams();
  for (const [k, x] of q) if (k.startsWith('openid.')) body.set(k, x);
  body.set('openid.mode', 'check_authentication');
  const r = await fetch(steamUrl(env), { method: 'POST', body, redirect: 'manual' });
  if (!r.ok || !/^is_valid:true$/m.test(await r.text())) return null;
  // Each answer from Steam works once.
  const used = await env.DB.prepare('INSERT OR IGNORE INTO nonces (nonce, at) VALUES (?, ?)')
    .bind(await sha(v('response_nonce')), Date.now())
    .run();
  return used.meta.changes === 1 ? id : null;
}
async function back(url, env) {
  const a = asked(url.searchParams);
  if (!a) return page('That link isn’t complete', 'Start again from Rovex.', 400);
  const id = await steamSays(url, env, a);
  if (!id) return page('Steam didn’t confirm the sign-in', 'Nothing was changed. Go back to Rovex and try again.', 403);
  const code = secret();
  await env.DB.prepare('INSERT INTO codes (hash, id, want, at) VALUES (?, ?, ?, ?)')
    .bind(await sha(code), id, a.want, Date.now())
    .run();
  // Always back to this same PC or phone, so a sign-in link sent by somebody else can't hand them the key.
  const home = a.port === 'app' ? 'rovex://steam' : `http://127.0.0.1:${a.port}/done`;
  return new Response(null, { status: 302, headers: { ...HEAD, location: `${home}?code=${code}&state=${a.state}` } });
}
async function token(req, env) {
  const b = await body(req, 2000);
  if (!b || !/^[0-9a-f]{64}$/.test(b.code || '') || !/^[0-9a-f]{64}$/.test(b.proof || '')) return no(400, 'Bad request.');
  const row = await env.DB.prepare('DELETE FROM codes WHERE hash = ? RETURNING id, want, at')
    .bind(await sha(b.code))
    .first();
  if (!row || Date.now() - row.at > CODE_LIFE || row.want !== (await sha(b.proof))) return no(403, 'That sign-in has run out. Try again.');
  if (await isBanned(env, { steam: row.id })) return no(403, 'This account is banned from Rovex.');
  const key = secret(),
    now = Date.now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO keys (hash, id, at) VALUES (?, ?, ?)').bind(await sha(key), row.id, now),
    env.DB.prepare('INSERT INTO proofs (hash, steam, at) VALUES (?, ?, ?)').bind(await sha(key), row.id, now),
    env.DB.prepare('DELETE FROM keys WHERE id = ?1 AND hash NOT IN (SELECT hash FROM keys WHERE id = ?1 ORDER BY at DESC LIMIT ?2)').bind(
      row.id,
      KEYS_EACH,
    ),
  ]);
  return json({ id: row.id, key });
}
async function who(req, env) {
  const k = /^Bearer ([0-9a-f]{64})$/.exec(req.headers.get('authorization') || '')?.[1];
  return k
    ? (
        await env.DB.prepare('SELECT id FROM keys WHERE hash = ?')
          .bind(await sha(k))
          .first()
      )?.id || null
    : null;
}

// ---- profiles ----
async function put(req, env, me) {
  const b = await body(req, MAX_CARD);
  if (!b || b.v !== 1) return no(400, 'That profile couldn’t be read.');
  const level = Math.min(9999, Math.max(0, Math.floor(+b.level?.level) || 0)),
    now = Date.now();
  const r = await env.DB.prepare(
    'INSERT INTO people (id, level, card, at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (id) DO UPDATE SET level = ?2, card = ?3, at = ?4 WHERE people.at < ?4 - 10000',
  )
    .bind(me, level, JSON.stringify(b), now)
    .run();
  return r.meta.changes ? json({ at: now }) : no(429, 'Too soon. Try again in a moment.');
}
async function visit(env, id) {
  const r = await env.DB.prepare('SELECT card, at FROM people WHERE id = ?').bind(id).first();
  // Who made the app is known here, so a profile can't claim it for itself.
  return r
    ? json({ id, at: r.at, creator: !!env.CREATOR_ID && id === env.CREATOR_ID, card: JSON.parse(r.card) })
    : no(404, 'No profile here.');
}
async function here(req, env) {
  const b = await body(req, 60000);
  const ids = Array.isArray(b?.ids) ? b.ids.filter(x => /^7656119\d{10}$/.test(x)).slice(0, 2000) : null;
  if (!ids) return no(400, 'Bad request.');
  const r = await env.DB.prepare('SELECT id, level, at FROM people WHERE id IN (SELECT value FROM json_each(?))')
    .bind(JSON.stringify(ids))
    .all();
  return json({ people: r.results });
}

// ---- the phone app ----
// The PC asks for a short code, the phone sends it back once, and gets a key of its own in a cookie that scripts can't read. That
// key can look, and it can leave changes to its own person's profile here. Only their PC picks those up, checks and saves them.
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0, O, 1, I or L
const PAIR_LIFE = 600000;
const PHONES_EACH = 5;
const PARTS = { main: 1000000, ach: 1900000 };
const EDIT = 900000; // waiting profile changes, pictures included
const COOKIE = '__Host-gc';
const cookie = (v, age) => `${COOKIE}=${v}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Strict`;
const setKey = k => cookie(k, 400 * 86400);
function shortCode() {
  let s = '';
  while (s.length < 8) for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < 248 && s.length < 8) s += LETTERS[b % 31];
  return s;
}
const phonesOf = async (env, me) =>
  (await env.DB.prepare('SELECT at, used FROM phonekeys WHERE id = ? ORDER BY at').bind(me).all()).results;
async function newCode(env, me) {
  const code = shortCode(),
    until = Date.now() + PAIR_LIFE;
  await env.DB.batch([
    env.DB.prepare('DELETE FROM pairs WHERE id = ?').bind(me),
    env.DB.prepare('INSERT INTO pairs (hash, id, at) VALUES (?, ?, ?)').bind(await sha(code), me, Date.now()),
  ]);
  return json({ code, until });
}
async function putData(req, env, me, part) {
  const max = PARTS[part];
  if (!max) return no(400, 'Bad request.');
  if (+req.headers.get('content-length') > max) return no(413, 'That’s too big.');
  const b = await req.arrayBuffer(),
    head = new Uint8Array(b, 0, Math.min(2, b.byteLength));
  if (b.byteLength > max) return no(413, 'That’s too big.');
  if (head[0] !== 0x1f || head[1] !== 0x8b) return no(400, 'Bad request.');
  const phones = (await phonesOf(env, me)).length,
    pair = await env.DB.prepare('SELECT 1 FROM pairs WHERE id = ? AND at > ?')
      .bind(me, Date.now() - PAIR_LIFE)
      .first();
  // Without a phone to read it, nothing is kept.
  if (!phones && !pair) return json({ phones: 0, kept: false });
  await env.DB.prepare(
    'INSERT INTO phonedata (id, part, data, at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (id, part) DO UPDATE SET data = ?3, at = ?4',
  )
    .bind(me, part, b, Date.now())
    .run();
  return json({ phones, kept: true });
}
async function forget(env, me) {
  await env.DB.batch(['phonedata', 'phonekeys', 'pairs'].map(t => env.DB.prepare(`DELETE FROM ${t} WHERE id = ?`).bind(me)));
  return json({ gone: true });
}
async function pair(req, env) {
  const b = await body(req, 200),
    code = String(b?.code || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
  if (code.length !== 8) return no(400, 'That code should have 8 letters and numbers.');
  const key = secret(),
    mine = await sha(key),
    used = await sha(code),
    now = Date.now();
  // All at once: a code works a single time, and there is no moment where the person has neither a code nor a phone.
  const [made] = await env.DB.batch([
    env.DB.prepare('INSERT INTO phonekeys (hash, id, at, used) SELECT ?1, id, ?2, ?2 FROM pairs WHERE hash = ?3 AND at > ?4').bind(
      mine,
      now,
      used,
      now - PAIR_LIFE,
    ),
    env.DB.prepare('DELETE FROM pairs WHERE hash = ?').bind(used),
    env.DB.prepare(
      'DELETE FROM phonekeys WHERE id = (SELECT id FROM phonekeys WHERE hash = ?1) AND hash NOT IN (SELECT hash FROM phonekeys WHERE id = (SELECT id FROM phonekeys WHERE hash = ?1) ORDER BY at DESC LIMIT ?2)',
    ).bind(mine, PHONES_EACH),
  ]);
  if (!made.meta.changes) return no(403, 'That code didn’t work. Get a new one from Rovex on your PC.');
  const r = json({ ok: true });
  r.headers.append('set-cookie', setKey(key));
  return r;
}
async function getData(url, env, me) {
  const part = url.searchParams.get('part');
  if (!PARTS[part]) return no(400, 'Bad request.');
  const since = +url.searchParams.get('since') || 0;
  const r = await env.DB.prepare('SELECT at FROM phonedata WHERE id = ? AND part = ?').bind(me, part).first();
  if (!r) return no(404, 'Nothing has arrived from your PC yet.');
  if (r.at === since) return new Response(null, { status: 204, headers: HEAD });
  const d = await env.DB.prepare('SELECT data, at FROM phonedata WHERE id = ? AND part = ?').bind(me, part).first();
  return new Response(new Uint8Array(d.data), { headers: { ...HEAD, 'content-type': 'application/gzip', 'x-at': String(d.at) } });
}
// Changes wait here until the person's PC is on. New ones are added to those already waiting.
const plain = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
const waiting = (env, me) => env.DB.prepare("SELECT data, at FROM phonedata WHERE id = ? AND part = 'edit'").bind(me).first();
async function putEdit(req, env, me) {
  const b = await body(req, EDIT);
  if (!b) return no(413, 'That’s too big. Try a smaller picture.');
  for (let i = 0; i < 4; i++) {
    const old = await waiting(env, me),
      had = old ? JSON.parse(old.data) : {},
      photos = { ...plain(had.photos), ...plain(b.photos) },
      fields = { ...plain(had.fields), ...plain(b.fields) };
    // Picking a drawn one again takes back a picture that was still waiting.
    for (const k in photos) if (k in plain(b.fields) && !(k in plain(b.photos))) delete photos[k];
    const data = JSON.stringify({ fields, photos });
    if (size(data) > EDIT) return no(413, 'Too much is waiting for your PC. Open Rovex there, then try again.');
    const at = Math.max(Date.now(), (old?.at || 0) + 1);
    const r = await env.DB.prepare(
      "INSERT INTO phonedata (id, part, data, at) VALUES (?1, 'edit', ?2, ?3) ON CONFLICT (id, part) DO UPDATE SET data = ?2, at = ?3 WHERE phonedata.at = ?4",
    )
      .bind(me, data, at, old?.at || 0)
      .run();
    if (r.meta.changes) return json({ at });
  }
  return no(409, 'Try again in a moment.');
}
async function getEdit(env, me) {
  const r = await waiting(env, me);
  return json(r ? { ...JSON.parse(r.data), at: r.at } : { at: 0 });
}
async function dropEdit(env, me, at) {
  await env.DB.prepare("DELETE FROM phonedata WHERE id = ? AND part = 'edit' AND at = ?").bind(me, at).run();
  return json({ ok: true });
}
// Straight from the person's own public Steam page, so it works while their PC is off. Shared by their phones for a moment.
const lists = new Map();
async function steamNow(env, me) {
  const had = lists.get(me);
  if (had && Date.now() - had.at < 25000) return json(had);
  try {
    const [list, state] = await Promise.all([
      friends.steamFriends(me),
      friends.shownState(BigInt(me) - 76561197960265728n).catch(() => null),
    ]);
    const now = { at: Date.now(), me: state, list };
    if (lists.size > 200) lists.clear();
    lists.set(me, now);
    return json(now);
  } catch (e) {
    return no(502, e.message);
  }
}
async function visitClean(env, id) {
  const r = await env.DB.prepare('SELECT card, at FROM people WHERE id = ?').bind(id).first();
  if (!r) return no(404, 'No profile here.');
  const creator = !!env.CREATOR_ID && id === env.CREATOR_ID,
    c = cards.clean(JSON.parse(r.card), { creator, banned: cards.posing });
  return c ? json({ ...c, at: r.at }) : no(404, 'No profile here.');
}
async function phone(req, env, url, at) {
  // The cookie is only for the phone app's own pages.
  if (req.method !== 'GET' && !['same-origin', null].includes(req.headers.get('sec-fetch-site'))) return no(403, 'Not allowed.');
  if (at === 'POST /phone/pair') return pair(req, env);
  const k = new RegExp(`(?:^|; )${COOKIE}=([0-9a-f]{64})(?:;|$)`).exec(req.headers.get('cookie') || '')?.[1],
    hash = k && (await sha(k)),
    row = hash && (await env.DB.prepare('SELECT id, used FROM phonekeys WHERE hash = ?').bind(hash).first());
  if (!row) return no(401, 'This phone isn’t connected.');
  const answer = async () => {
    if (at === 'GET /phone/data') return getData(url, env, row.id);
    if (at === 'POST /phone/edit') return putEdit(req, env, row.id);
    if (at === 'GET /phone/edit') return json({ at: (await waiting(env, row.id))?.at || 0 });
    if (at === 'GET /phone/friends') return steamNow(env, row.id);
    if (at === 'POST /phone/here') return here(req, env);
    if (at === 'POST /phone/leave') {
      await env.DB.prepare('DELETE FROM phonekeys WHERE hash = ?').bind(hash).run();
      if (!(await phonesOf(env, row.id)).length) await forget(env, row.id);
      const r = json({ gone: true });
      r.headers.append('set-cookie', cookie('', 0));
      return r;
    }
    const id = /^GET \/phone\/u\/(7656119\d{10})$/.exec(at)?.[1];
    return id ? visitClean(env, id) : no(404, 'Not found.');
  };
  const r = await answer();
  if (Date.now() - row.used > 86400000 && at !== 'POST /phone/leave') {
    await env.DB.prepare('UPDATE phonekeys SET used = ? WHERE hash = ?').bind(Date.now(), hash).run();
    r.headers.append('set-cookie', setKey(k));
  }
  return r;
}

async function route(req, env) {
  const url = new URL(req.url),
    at = `${req.method} ${url.pathname}`;
  if (at === 'GET /')
    return page('Rovex', 'This is where Rovex keeps the profiles people share. The phone app is at /app/.');
  if (at === 'GET /login') return login(url, env);
  if (at === 'GET /back') return back(url, env);
  if (at === 'POST /token') return token(req, env);
  if (/^\/account(\/|$)/.test(url.pathname)) return account(req, env, url, at);
  if (url.pathname.startsWith('/admin/')) return admin(req, env, at);
  if (
    url.pathname.startsWith('/phone/') &&
    !['POST /phone/code', 'PUT /phone/data', 'GET /phone/edits', 'DELETE /phone/edits'].includes(at)
  )
    return phone(req, env, url, at);
  const me = await who(req, env);
  if (!me) return no(401, 'Sign in again.');
  if (at === 'GET /phone') return json({ phones: await phonesOf(env, me) });
  if (at === 'POST /phone/code') return newCode(env, me);
  if (at === 'PUT /phone/data') return putData(req, env, me, url.searchParams.get('part'));
  if (at === 'GET /phone/edits') return getEdit(env, me);
  if (at === 'DELETE /phone/edits') return dropEdit(env, me, +url.searchParams.get('at') || 0);
  if (at === 'DELETE /phone') return forget(env, me);
  if (at === 'PUT /me') return put(req, env, me);
  if (at === 'DELETE /me') {
    await env.DB.prepare('DELETE FROM people WHERE id = ?').bind(me).run();
    return json({ gone: true });
  }
  if (at === 'POST /here') return here(req, env);
  const id = /^GET \/u\/(7656119\d{10})$/.exec(at)?.[1];
  return id ? visit(env, id) : no(404, 'Not found.');
}

export default {
  async fetch(req, env) {
    try {
      return await route(req, env);
    } catch (e) {
      console.error(e.message);
      await problem(env, `${req.method} ${new URL(req.url).pathname}`, e);
      return no(500, 'Something went wrong.');
    }
  },
  // Once a day: old sign-in leftovers, and long unused profiles and accounts go.
  async scheduled(event, env) {
    const now = Date.now();
    const jobs = [
      env.DB.prepare('DELETE FROM codes WHERE at < ?').bind(now - CODE_LIFE),
      env.DB.prepare('DELETE FROM nonces WHERE at < ?').bind(now - 2 * CODE_LIFE),
      env.DB.prepare('DELETE FROM people WHERE at < ?').bind(now - KEEP),
      env.DB.prepare('DELETE FROM keys WHERE at < ? AND id NOT IN (SELECT id FROM people) AND id NOT IN (SELECT id FROM phonedata)').bind(
        now - KEEP,
      ),
      env.DB.prepare('DELETE FROM pairs WHERE at < ?').bind(now - PAIR_LIFE),
      env.DB.prepare('DELETE FROM phonekeys WHERE used < ?').bind(now - KEEP),
      env.DB.prepare(
        'DELETE FROM phonedata WHERE at < ? OR (id NOT IN (SELECT id FROM phonekeys) AND id NOT IN (SELECT id FROM pairs))',
      ).bind(now - KEEP),
      ...tidy(env, now),
      env.DB.prepare("INSERT OR REPLACE INTO facts (k, at) VALUES ('cleanup', ?)").bind(now),
    ];
    try {
      await env.DB.batch(jobs);
    } catch (e) {
      await problem(env, 'Daily cleanup', e);
      throw e;
    }
  },
};
