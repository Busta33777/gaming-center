// What the person who runs Rovex can see and do. Only the account linked to the creator's own Steam account gets an answer here; to
// everybody else these pages don't exist. Password and recovery code hashes are never sent.
import { json, no, body } from './common.js';
import { signedIn } from './account.js';

const DAY = 86400000;

// ---- people ----
async function people(env) {
  const [n, l] = await env.DB.batch([
    env.DB.prepare('SELECT count(*) n FROM accounts'),
    env.DB.prepare(
      `SELECT a.id, a.name, a.at, a.used, a.steam, a.epic IS NOT NULL epic, e.email, e.news, p.level, v.at saved, b.at banned, b.reason,
        (SELECT count(*) FROM sessions s WHERE s.id = a.id) devices, (SELECT count(*) FROM phonekeys k WHERE k.id = a.steam) phones
      FROM accounts a LEFT JOIN emails e ON e.id = a.id LEFT JOIN people p ON p.id = a.steam LEFT JOIN saves v ON v.id = a.id
        LEFT JOIN bans b ON b.id = a.id
      ORDER BY a.at DESC LIMIT 5000`,
    ),
  ]);
  return json({ total: n.results[0].n, list: l.results.map(p => ({ ...p, epic: !!p.epic, news: !!p.news, you: p.steam === env.CREATOR_ID })) });
}
// Signs them out everywhere and takes their shared profile offline. Their progress stays, so a ban can be taken back.
async function ban(req, env) {
  const b = await body(req, 4000),
    a =
      b &&
      (await env.DB.prepare('SELECT a.id, a.name, a.steam, e.email FROM accounts a LEFT JOIN emails e ON e.id = a.id WHERE a.id = ?')
        .bind(String(b.id))
        .first());
  if (!a) return no(404, 'That account doesn’t exist any more.');
  if (a.steam === env.CREATOR_ID) return no(400, 'You can’t ban yourself.');
  const reason = String(b.reason || '')
    .trim()
    .slice(0, 300);
  await env.DB.batch([
    env.DB.prepare('INSERT OR REPLACE INTO bans (id, name, steam, email, reason, at) VALUES (?, ?, ?, ?, ?, ?)').bind(
      a.id,
      a.name,
      a.steam,
      a.email?.toLowerCase() || null,
      reason,
      Date.now(),
    ),
    env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(a.id),
    ...(a.steam ? ['keys', 'phonekeys', 'phonedata', 'pairs', 'people', 'codes'].map(t => env.DB.prepare(`DELETE FROM ${t} WHERE id = ?`).bind(a.steam)) : []),
  ]);
  return json({ ok: true });
}
async function unban(req, env) {
  const b = await body(req, 2000);
  const r = await env.DB.prepare('DELETE FROM bans WHERE id = ?')
    .bind(String(b?.id))
    .run();
  return r.meta.changes ? json({ ok: true }) : no(404, 'That account isn’t banned.');
}

// ---- how things are going ----
async function status(env) {
  const now = Date.now(),
    since = d => now - d * DAY,
    one = (q, ...v) => env.DB.prepare(q).bind(...v);
  const [n, days, bugs, clean] = await env.DB.batch([
    one(
      `SELECT count(*) accounts, sum(at > ?1) new1, sum(at > ?2) new7, sum(at > ?3) new30, sum(used > ?1) on1, sum(used > ?2) on7, sum(used > ?3) on30,
        sum(steam IS NOT NULL) steam, sum(epic IS NOT NULL) epic, (SELECT count(*) FROM sessions) devices, (SELECT count(*) FROM phonekeys) phones,
        (SELECT count(*) FROM people) profiles, (SELECT count(*) FROM bans) bans, (SELECT count(*) FROM emails) emails,
        (SELECT count(*) FROM emails WHERE news = 1) news FROM accounts`,
      since(1),
      since(7),
      since(30),
    ),
    one(`SELECT CAST(at / ${DAY} AS INTEGER) day, count(*) n FROM accounts WHERE at > ? GROUP BY 1`, since(30)),
    one('SELECT what, n, first, at FROM problems ORDER BY at DESC LIMIT 50'),
    one("SELECT at FROM facts WHERE k = 'cleanup'"),
  ]);
  const t = Date.now(),
    steam = await fetch('https://steamcommunity.com/openid/login', { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(8000) }).then(
      r => r.status < 500,
      () => false,
    );
  return json({
    at: now,
    counts: Object.fromEntries(Object.entries(n.results[0]).map(([k, v]) => [k, v || 0])),
    days: days.results,
    problems: bugs.results,
    cleanup: clean.results[0]?.at || 0,
    database: { ms: t - now, bytes: n.meta.size_after || 0 },
    steam,
    steamKey: !!env.STEAM_KEY, // whether it's there, never the key
  });
}
async function clear(env) {
  await env.DB.prepare('DELETE FROM problems').run();
  return json({ ok: true });
}

// Counts what went wrong, without anything about who it happened to.
export async function problem(env, where, e) {
  const what = `${where.replace(/\d{5,}|[0-9a-f]{16,}/g, '…')}: ${String(e?.message || e).replace(/\d{5,}|[0-9a-f]{16,}/g, '…')}`.slice(0, 300);
  await env.DB.prepare('INSERT INTO problems (what, n, first, at) VALUES (?1, 1, ?2, ?2) ON CONFLICT (what) DO UPDATE SET n = n + 1, at = ?2')
    .bind(what, Date.now())
    .run()
    .catch(() => {});
}

export async function admin(req, env, at) {
  const me = await signedIn(req, env);
  if (!me) return no(401, 'You were signed out. Sign in again.');
  if (!env.CREATOR_ID || me.steam !== env.CREATOR_ID) return no(404, 'Not found.');
  if (at === 'GET /admin/people') return people(env);
  if (at === 'GET /admin/status') return status(env);
  if (at === 'POST /admin/ban') return ban(req, env);
  if (at === 'POST /admin/unban') return unban(req, env);
  if (at === 'POST /admin/clear') return clear(env);
  return no(404, 'Not found.');
}
