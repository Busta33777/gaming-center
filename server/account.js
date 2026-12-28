// Rovex accounts: a username and password, the Steam and Epic accounts linked to it, and one private copy of the person's
// progress, so it is the same on each of their PCs.
//
// The password itself never arrives here. The app turns it into something else first, in a way that is slow on purpose (scrypt, see
// main/account.js), and only a salted hash of that is kept. Session keys and recovery codes are kept as hashes too.
import { HEAD, json, no, sha, secret, body, packed } from './common.js';

const HEX = /^[0-9a-f]{64}$/;
const NAME = /^[a-z0-9_-]{3,20}$/i;
const RESERVED = /^(admin(istrator)?|creator|gaming[_-]?center|support|help|mod(erator)?|system|official|steam|valve|epic([_-]?games)?)$/i;
const PIC = /^[\w-]{1,60}\.(png|jpe?g|webp|gif)$/i;
const DAY = 86400000,
  QUARTER = 900000;
const PCS = 10; // signed-in PCs per account
const STEAM_KEYS = 8,
  PHONES = 5;
const MAX_SAVE = 1500000,
  MAX_PIC = 1900000,
  PICS = 4;
const WRONG = 'That username and password don’t match.',
  BUSY = 'Too many tries. Wait 15 minutes, then try again.';

// ---- slowing down guessing ----
// Counts tries per username and per internet address. The address is kept only as a hash, and for two days at most.
const from = async (req, env) => (await sha(`${env.PEPPER || ''}|${req.headers.get('cf-connecting-ip') || ''}`)).slice(0, 32);
async function count(env, k, life) {
  const r = await env.DB.prepare(
    'INSERT INTO tries (k, n, at) VALUES (?1, 1, ?2) ON CONFLICT (k) DO UPDATE SET n = CASE WHEN at < ?2 - ?3 THEN 1 ELSE n + 1 END, at = CASE WHEN at < ?2 - ?3 THEN ?2 ELSE at END RETURNING n',
  )
    .bind(k, Date.now(), life)
    .first();
  return r.n;
}
async function guessing(req, env, uname) {
  const ip = await from(req, env);
  const n = [await count(env, `${uname}|${ip}`, QUARTER), await count(env, `n|${uname}`, QUARTER), await count(env, `i|${ip}`, QUARTER)];
  return n[0] > 10 || n[1] > 60 || n[2] > 60;
}
const right = async (req, env, uname) =>
  env.DB.prepare('DELETE FROM tries WHERE k = ?')
    .bind(`${uname}|${await from(req, env)}`)
    .run();

// ---- bans ----
// By account, and by the Steam account and address that belonged to it, so a new account doesn't get around it that easily.
export const isBanned = (env, { id = '', steam = '', email = '' }) =>
  env.DB.prepare("SELECT reason FROM bans WHERE id = ?1 OR (?2 != '' AND steam = ?2) OR (?3 != '' AND email = ?3)")
    .bind(id, steam || '', email.toLowerCase())
    .first();
const banned = b => no(403, `This account is banned from Rovex.${b.reason ? ` Reason: ${b.reason}` : ''}`);

// ---- email ----
const EMAIL = /^[^\s@<>",;:()]{1,64}@[^\s@<>",;:()]+\.[^\s@<>",;:().]{2,}$/;
const address = v => (typeof v === 'string' && v.trim().length <= 254 && EMAIL.test(v.trim()) ? v.trim() : null);
const keepEmail = (env, id, email, news) =>
  env.DB.prepare('INSERT OR REPLACE INTO emails (id, email, news, at) VALUES (?, ?, ?, ?)').bind(id, email, news === true ? 1 : 0, Date.now());

// Rovex from 1.18.0 on says so with every request, and asks for a missing address itself. Older ones can't. Once the row "need-email"
// is in facts, they are signed out and told to update, unless the account already has an address.
const tooOld = async (req, env, id = '') => {
  if (req.headers.get('x-rovex')) return false;
  const r = await env.DB.prepare("SELECT (SELECT 1 FROM facts WHERE k = 'need-email') need, (SELECT 1 FROM emails WHERE id = ?) has").bind(id).first();
  return !!r.need && !r.has;
};
const UPDATE = 'Accounts need an email address now. Update Rovex to add yours. Your progress is safe.';

// ---- signing in ----
const hashed = (salt, v) => sha(`${salt}|${v}`);
async function session(env, id) {
  const key = secret(),
    now = Date.now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO sessions (hash, id, at, used) VALUES (?1, ?2, ?3, ?3)').bind(await sha(key), id, now),
    env.DB.prepare(
      'DELETE FROM sessions WHERE id = ?1 AND hash NOT IN (SELECT hash FROM sessions WHERE id = ?1 ORDER BY used DESC, at DESC LIMIT ?2)',
    ).bind(id, PCS),
    env.DB.prepare('UPDATE accounts SET used = ? WHERE id = ?').bind(now, id),
  ]);
  return json({ ...(await info(env, id)), key });
}
// What the person's own PCs are told.
async function info(env, id) {
  const a = await env.DB.prepare(
    'SELECT a.id, name, steam, epic, nosteam, noepic, a.at, (SELECT count(*) FROM sessions WHERE id = ?1) pcs, email, news FROM accounts a LEFT JOIN emails e ON e.id = a.id WHERE a.id = ?1',
  )
    .bind(id)
    .first();
  return {
    id: a.id,
    name: a.name,
    steam: a.steam,
    epic: a.epic,
    noSteam: !!a.nosteam,
    noEpic: !!a.noepic,
    since: a.at,
    pcs: a.pcs,
    email: a.email || '',
    news: !!a.news,
    creator: !!env.CREATOR_ID && a.steam === env.CREATOR_ID,
  };
}
async function create(req, env) {
  const b = await body(req, 2000);
  if (!b || !HEX.test(b.pass || '') || !HEX.test(b.recover || '')) return no(400, 'Bad request.');
  if (!NAME.test(b.name || '')) return no(400, 'Use 3 to 20 letters, numbers, dashes or underscores for the username.');
  if (RESERVED.test(b.name)) return no(409, 'That username isn’t available. Try another one.');
  if (await tooOld(req, env)) return no(403, UPDATE);
  const email = b.email ? address(b.email) : null;
  if (!email && (b.email || req.headers.get('x-rovex'))) return no(400, 'That email address doesn’t look right.');
  const uname = b.name.toLowerCase();
  if (await env.DB.prepare('SELECT 1 FROM accounts WHERE uname = ?').bind(uname).first())
    return no(409, 'That username is taken. Try another one.');
  if ((await count(env, `new|${await from(req, env)}`, DAY)) > 8)
    return no(429, 'Too many new accounts from here today. Try again tomorrow.');
  if (email && (await isBanned(env, { email }))) return no(403, 'That email address can’t be used.');
  const id = secret().slice(0, 32),
    salt = secret().slice(0, 32),
    now = Date.now();
  const r = await env.DB.prepare(
    'INSERT OR IGNORE INTO accounts (id, name, uname, salt, pass, recover, at, used) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?7)',
  )
    .bind(id, b.name, uname, salt, await hashed(salt, b.pass), await hashed(salt, b.recover), now)
    .run();
  if (!r.meta.changes) return no(409, 'That username is taken. Try another one.');
  if (email) await keepEmail(env, id, email, b.news).run();
  return session(env, id);
}
async function enter(req, env) {
  const b = await body(req, 2000);
  if (!b || typeof b.name !== 'string' || !HEX.test(b.pass || '')) return no(400, 'Bad request.');
  const uname = b.name.toLowerCase().slice(0, 40);
  if (await guessing(req, env, uname)) return no(429, BUSY);
  const a = await env.DB.prepare('SELECT id, salt, pass FROM accounts WHERE uname = ?').bind(uname).first();
  if ((await hashed(a?.salt || '', b.pass)) !== a?.pass) return no(403, WRONG);
  await right(req, env, uname);
  const b1 = await isBanned(env, a);
  if (b1) return banned(b1);
  if (await tooOld(req, env, a.id)) return no(403, UPDATE);
  return session(env, a.id);
}
// A key from Steam's own sign-in page counts as proof for a few minutes. Keys handed out in any other way never do.
const proven = async (env, key) =>
  HEX.test(key || '')
    ? (
        await env.DB.prepare('SELECT steam FROM proofs WHERE hash = ? AND at > ?')
          .bind(await sha(key), Date.now() - QUARTER)
          .first()
      )?.steam || null
    : null;
async function whose(req, env) {
  const steam = await proven(env, (await body(req, 2000))?.steam);
  if (!steam) return no(403, 'Sign in through Steam again.');
  const a = await env.DB.prepare('SELECT name FROM accounts WHERE steam = ?').bind(steam).first();
  return a ? json({ name: a.name }) : no(404, 'No Rovex account is linked to that Steam account.');
}
// A new password, with the recovery code or by signing in through the linked Steam account. Every PC is signed out.
async function reset(req, env) {
  const b = await body(req, 2000);
  if (!b || typeof b.name !== 'string' || !HEX.test(b.pass || '') || !HEX.test(b.recover || '')) return no(400, 'Bad request.');
  const uname = b.name.toLowerCase().slice(0, 40);
  if (await guessing(req, env, uname)) return no(429, BUSY);
  const a = await env.DB.prepare('SELECT id, salt, recover, steam FROM accounts WHERE uname = ?').bind(uname).first(),
    steam = b.steam ? await proven(env, b.steam) : null;
  const ok = a && (steam ? steam === a.steam : HEX.test(b.code || '') && (await hashed(a.salt, b.code)) === a.recover);
  if (!ok)
    return no(
      403,
      b.steam ? 'That Steam account isn’t linked to this Rovex account.' : 'That username and recovery code don’t match.',
    );
  const out = await isBanned(env, a);
  if (out) return banned(out);
  if (await tooOld(req, env, a.id)) return no(403, UPDATE);
  await change(env, a.id, b.pass, b.recover);
  await right(req, env, uname);
  return session(env, a.id);
}
// keep: a session that stays signed in, or true for all of them.
async function change(env, id, pass, recover, keep = '') {
  const salt = secret().slice(0, 32);
  await env.DB.batch([
    env.DB.prepare('UPDATE accounts SET salt = ?, pass = ?, recover = ? WHERE id = ?').bind(
      salt,
      await hashed(salt, pass),
      await hashed(salt, recover),
      id,
    ),
    ...(keep === true ? [] : [env.DB.prepare('DELETE FROM sessions WHERE id = ? AND hash != ?').bind(id, keep)]),
  ]);
}
const checked = async (req, env, me, pass) => {
  if (await guessing(req, env, me.uname)) return no(429, BUSY);
  if (!HEX.test(pass || '') || (await hashed(me.salt, pass)) !== me.pass) return no(403, 'That isn’t your current password.');
  await right(req, env, me.uname);
  return null;
};

// ---- linked accounts ----
async function link(req, env, me) {
  const b = await body(req, 2000);
  if (!b) return no(400, 'Bad request.');
  const set = (k, v, off) => env.DB.prepare(`UPDATE accounts SET ${k} = ?, no${k} = ? WHERE id = ?`).bind(v, off, me.id).run();
  if ('steam' in b) {
    const steam = await proven(env, b.steam);
    if (!steam) return no(403, 'Steam didn’t confirm that. Try again.');
    if (await isBanned(env, { steam })) return no(403, 'That Steam account is banned from Rovex.');
    const other = () => env.DB.prepare('SELECT name FROM accounts WHERE steam = ? AND id != ?').bind(steam, me.id).first();
    const taken = o =>
      no(409, `That Steam account is already linked to the Rovex account “${o.name}”. Sign in to that one instead.`);
    const had = await other();
    if (had) return taken(had);
    try {
      await set('steam', steam, 0);
    } catch (e) {
      const o = await other(); // linked somewhere else in this very moment
      if (o) return taken(o);
      throw e;
    }
  } else if (b.noSteam === true) {
    if (!me.steam) await set('steam', null, 1);
  } else if (/^[0-9a-f]{32}$/.test(b.epic || '')) await set('epic', b.epic, 0);
  else if (b.noEpic === true) await set('epic', null, 1);
  else return no(400, 'Bad request.');
  return json(await info(env, me.id));
}
// A key for visiting friends and the phone app on another of the person's PCs, without going through Steam's page again.
async function steamKey(env, me) {
  if (!me.steam) return no(404, 'No Steam account is linked.');
  const key = secret();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO keys (hash, id, at) VALUES (?, ?, ?)').bind(await sha(key), me.steam, Date.now()),
    env.DB.prepare('DELETE FROM keys WHERE id = ?1 AND hash NOT IN (SELECT hash FROM keys WHERE id = ?1 ORDER BY at DESC LIMIT ?2)').bind(
      me.steam,
      STEAM_KEYS,
    ),
  ]);
  return json({ id: me.steam, key });
}

// ---- the iPhone app ----
// A key like the one a phone gets with a code from the PC, for friends, profiles and the copy of the library the PC sends.
async function phoneKey(env, me) {
  if (!me.steam) return no(404, 'No Steam account is linked.');
  const key = secret(),
    now = Date.now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO phonekeys (hash, id, at, used) VALUES (?1, ?2, ?3, ?3)').bind(await sha(key), me.steam, now),
    env.DB.prepare(
      'DELETE FROM phonekeys WHERE id = ?1 AND hash NOT IN (SELECT hash FROM phonekeys WHERE id = ?1 ORDER BY used DESC, at DESC LIMIT ?2)',
    ).bind(me.steam, PHONES),
  ]);
  return json({ key });
}
// The games of the linked Steam account, for a phone without a PC. Steam only answers with a key of its own (the secret STEAM_KEY),
// which never leaves here, and nobody can ask about an account that isn't theirs.
const API = 'https://api.steampowered.com/';
const apiUrl = env => (/^http:\/\/127\.0\.0\.1:\d+\/$/.test(env.TEST_API || '') ? env.TEST_API : API); // only this PC can stand in for Steam
const shelves = new Map();
async function steamGames(env, me) {
  if (!me.steam) return no(404, 'No Steam account is linked.');
  if (!env.STEAM_KEY) return no(503, 'Getting games from Steam isn’t switched on yet.');
  const had = shelves.get(me.steam);
  if (had && Date.now() - had.at < 60000) return json(had);
  const get = async (what, q) => {
    const r = await fetch(`${apiUrl(env)}${what}?key=${env.STEAM_KEY}&${q}`, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(r.status === 429 ? 'Steam is asking for a short break. Try again in a few minutes.' : 'Steam could not be reached.');
    return (await r.json()).response || {};
  };
  let owned, who;
  try {
    [owned, who] = await Promise.all([
      get(
        'IPlayerService/GetOwnedGames/v1/',
        `steamid=${me.steam}&include_appinfo=true&include_played_free_games=true&skip_unvetted_apps=false`,
      ),
      get('ISteamUser/GetPlayerSummaries/v2/', 'steamids=' + me.steam).catch(() => ({})),
    ]);
  } catch (e) {
    // Never the address, because the key is in it.
    return no(502, /^Steam /.test(e.message) ? e.message : 'Steam could not be reached.');
  }
  const p = who.players?.[0] || {},
    now = {
      at: Date.now(),
      id: me.steam,
      name: String(p.personaname || '').slice(0, 64),
      hidden: !Array.isArray(owned.games), // Steam leaves the list out when Game details aren't public
      games: (owned.games || []).map(g => [g.appid, String(g.name || '').slice(0, 160), g.playtime_forever || 0, g.rtime_last_played || 0]),
    };
  if (shelves.size > 200) shelves.clear();
  shelves.set(me.steam, now);
  return json(now);
}

// ---- progress ----
// rev goes up by one with every change. A PC says which one it started from, so two PCs can't overwrite each other.
async function getSave(url, env, me) {
  const r = await env.DB.prepare('SELECT rev FROM saves WHERE id = ?').bind(me.id).first();
  if (!r) return no(404, 'Nothing is saved yet.');
  if (r.rev === +url.searchParams.get('since')) return new Response(null, { status: 204, headers: HEAD });
  const d = await env.DB.prepare('SELECT rev, data, at FROM saves WHERE id = ?').bind(me.id).first();
  return new Response(new Uint8Array(d.data), {
    headers: { ...HEAD, 'content-type': 'application/gzip', 'x-rev': String(d.rev), 'x-at': String(d.at) },
  });
}
async function putSave(req, url, env, me) {
  const b = await packed(req, MAX_SAVE),
    h = b && new Uint8Array(b, 0, Math.min(2, b.byteLength)),
    base = +url.searchParams.get('base') || 0,
    now = Date.now();
  if (!b) return no(413, 'That’s too big.');
  if (h[0] !== 0x1f || h[1] !== 0x8b) return no(400, 'Bad request.');
  const r = base
    ? await env.DB.prepare('UPDATE saves SET rev = rev + 1, data = ?, at = ? WHERE id = ? AND rev = ?').bind(b, now, me.id, base).run()
    : await env.DB.prepare('INSERT OR IGNORE INTO saves (id, rev, data, at) VALUES (?, 1, ?, ?)').bind(me.id, b, now).run();
  return r.meta.changes ? json({ rev: base + 1, at: now }) : no(409, 'Another PC saved something newer.');
}
// The person's own avatar and background pictures.
async function pic(req, url, env, me) {
  const name = url.searchParams.get('name') || '';
  if (!PIC.test(name)) return no(400, 'Bad request.');
  if (req.method === 'GET') {
    const r = await env.DB.prepare('SELECT data FROM pics WHERE id = ? AND name = ?').bind(me.id, name).first();
    return r
      ? new Response(new Uint8Array(r.data), { headers: { ...HEAD, 'content-type': 'application/octet-stream' } })
      : no(404, 'Not found.');
  }
  const b = await packed(req, MAX_PIC);
  if (!b) return no(413, 'That’s too big.');
  await env.DB.batch([
    env.DB.prepare('INSERT OR REPLACE INTO pics (id, name, data, at) VALUES (?, ?, ?, ?)').bind(me.id, name, b, Date.now()),
    env.DB.prepare('DELETE FROM pics WHERE id = ?1 AND name NOT IN (SELECT name FROM pics WHERE id = ?1 ORDER BY at DESC LIMIT ?2)').bind(
      me.id,
      PICS,
    ),
  ]);
  return json({ ok: true });
}

// Everything that belongs to the account, the shared profile and the phone copy included.
async function remove(env, me) {
  const mine = ['sessions', 'saves', 'pics', 'emails', 'accounts'].map(t => env.DB.prepare(`DELETE FROM ${t} WHERE id = ?`).bind(me.id));
  const theirs = me.steam
    ? ['people', 'keys', 'phonedata', 'phonekeys', 'pairs'].map(t => env.DB.prepare(`DELETE FROM ${t} WHERE id = ?`).bind(me.steam))
    : [];
  await env.DB.batch([...mine, ...theirs]);
  return json({ gone: true });
}

async function setEmail(req, env, me) {
  const b = await body(req, 2000);
  const email = address(b?.email);
  if (!email) return no(400, 'That email address doesn’t look right.');
  await keepEmail(env, me.id, email, b.news).run();
  return json(await info(env, me.id));
}

async function sessionOf(req, env) {
  const k = /^Bearer ([0-9a-f]{64})$/.exec(req.headers.get('authorization') || '')?.[1],
    hash = k && (await sha(k)),
    me =
      hash &&
      (await env.DB.prepare('SELECT a.*, s.used seen FROM sessions s JOIN accounts a ON a.id = s.id WHERE s.hash = ?').bind(hash).first());
  return { me, hash };
}
export const signedIn = async (req, env) => (await sessionOf(req, env)).me;

export async function account(req, env, url, at) {
  if (at === 'POST /account/new') return create(req, env);
  if (at === 'POST /account/in') return enter(req, env);
  if (at === 'POST /account/whose') return whose(req, env);
  if (at === 'POST /account/reset') return reset(req, env);
  const { me, hash } = await sessionOf(req, env);
  if (!me) return no(401, 'You were signed out. Sign in again.');
  if (at !== 'POST /account/out' && (await tooOld(req, env, me.id))) return no(401, UPDATE);
  if (Date.now() - me.seen > DAY)
    await env.DB.batch([
      env.DB.prepare('UPDATE sessions SET used = ? WHERE hash = ?').bind(Date.now(), hash),
      env.DB.prepare('UPDATE accounts SET used = ? WHERE id = ?').bind(Date.now(), me.id),
    ]);
  if (at === 'GET /account') return json(await info(env, me.id));
  if (at === 'POST /account/email') return setEmail(req, env, me);
  if (at === 'POST /account/link') return link(req, env, me);
  if (at === 'POST /account/steamkey') return steamKey(env, me);
  if (at === 'POST /account/phone') return phoneKey(env, me);
  if (at === 'GET /account/steam') return steamGames(env, me);
  if (at === 'GET /account/save') return getSave(url, env, me);
  if (at === 'PUT /account/save') return putSave(req, url, env, me);
  if (at === 'GET /account/pic' || at === 'PUT /account/pic') return pic(req, url, env, me);
  if (at === 'POST /account/pass') {
    const b = await body(req, 2000);
    if (!HEX.test(b?.pass || '') || !HEX.test(b?.recover || '')) return no(400, 'Bad request.');
    const bad = await checked(req, env, me, b.old);
    if (bad) return bad;
    // The same password again only gets a new recovery code, so the other PCs can stay signed in.
    await change(env, me.id, b.pass, b.recover, b.pass === b.old || hash);
    return json(await info(env, me.id));
  }
  if (at === 'POST /account/out') {
    await env.DB.prepare('DELETE FROM sessions WHERE hash = ?').bind(hash).run();
    return json({ out: true });
  }
  if (at === 'POST /account/delete') return (await checked(req, env, me, (await body(req, 2000))?.pass)) || remove(env, me);
  return no(404, 'Not found.');
}

// Once a day. Accounts nobody has used for two years are deleted.
export function tidy(env, now) {
  const old = now - 730 * DAY;
  return [
    env.DB.prepare('DELETE FROM proofs WHERE at < ?').bind(now - QUARTER),
    env.DB.prepare('DELETE FROM tries WHERE at < ?').bind(now - DAY),
    env.DB.prepare('DELETE FROM accounts WHERE used < ?').bind(old),
    ...['sessions', 'saves', 'pics', 'emails'].map(t => env.DB.prepare(`DELETE FROM ${t} WHERE id NOT IN (SELECT id FROM accounts)`)),
  ];
}
