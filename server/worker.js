// The small online service behind "visit a friend". It keeps one profile per person and nothing else: no passwords, no email
// addresses and no visitor logs. It runs on Cloudflare Workers with a D1 database (see schema.sql).
//
// Who somebody is comes from Steam's own sign-in page. After it, the browser is sent back to the Gaming Center that is running on
// that same PC, which swaps a one-time code for a key. Only a hash of each key is kept here.
const STEAM = 'https://steamcommunity.com/openid/login';
const MAX_CARD = 49152;
const CODE_LIFE = 300000;
const KEYS_EACH = 8; // PCs per person
const KEEP = 180 * 86400000; // profiles nobody has updated for this long are deleted

const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const secret = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const HEAD = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...HEAD, 'content-type': 'application/json' } });
const no = (status, error) => json({ error }, status);
const page = (title, text, status = 200) =>
  new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title><style>body{background:#0a0e16;color:#eef2f9;font:16px/1.5 system-ui,sans-serif;display:grid;place-content:center;min-height:90vh;margin:0;padding:20px;text-align:center}p{color:#a3afc3}</style><h1>${title}</h1><p>${text}</p></html>`,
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
  const port = +q.get('port'),
    state = q.get('state') || '',
    want = q.get('want') || '';
  return Number.isInteger(port) && port > 1023 && port < 65536 && /^[0-9a-f]{32,64}$/.test(state) && /^[0-9a-f]{64}$/.test(want)
    ? { port, state, want }
    : null;
}
const backUrl = (origin, a) => `${origin}/back?port=${a.port}&state=${a.state}&want=${a.want}`;
function login(url, env) {
  const a = asked(url.searchParams);
  if (!a) return page('That link isn’t complete', 'Start again from Gaming Center.', 400);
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
  if (!a) return page('That link isn’t complete', 'Start again from Gaming Center.', 400);
  const id = await steamSays(url, env, a);
  if (!id) return page('Steam didn’t confirm the sign-in', 'Nothing was changed. Go back to Gaming Center and try again.', 403);
  const code = secret();
  await env.DB.prepare('INSERT INTO codes (hash, id, want, at) VALUES (?, ?, ?, ?)')
    .bind(await sha(code), id, a.want, Date.now())
    .run();
  // Always back to this same PC, so a sign-in link sent by somebody else can't hand them the key.
  return new Response(null, {
    status: 302,
    headers: { ...HEAD, location: `http://127.0.0.1:${a.port}/done?code=${code}&state=${a.state}` },
  });
}
async function token(req, env) {
  const b = await body(req, 2000);
  if (!b || !/^[0-9a-f]{64}$/.test(b.code || '') || !/^[0-9a-f]{64}$/.test(b.proof || '')) return no(400, 'Bad request.');
  const row = await env.DB.prepare('DELETE FROM codes WHERE hash = ? RETURNING id, want, at')
    .bind(await sha(b.code))
    .first();
  if (!row || Date.now() - row.at > CODE_LIFE || row.want !== (await sha(b.proof))) return no(403, 'That sign-in has run out. Try again.');
  const key = secret(),
    now = Date.now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO keys (hash, id, at) VALUES (?, ?, ?)').bind(await sha(key), row.id, now),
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
async function body(req, max) {
  if (+req.headers.get('content-length') > max) return null;
  const t = await req.text();
  if (enc.encode(t).length > max) return null;
  try {
    const o = JSON.parse(t);
    return o && typeof o === 'object' && !Array.isArray(o) ? o : null;
  } catch {
    return null;
  }
}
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

async function route(req, env) {
  const url = new URL(req.url),
    at = `${req.method} ${url.pathname}`;
  if (at === 'GET /')
    return page('Gaming Center', 'This is where Gaming Center keeps the profiles people share. There’s nothing to see here in a browser.');
  if (at === 'GET /login') return login(url, env);
  if (at === 'GET /back') return back(url, env);
  if (at === 'POST /token') return token(req, env);
  const me = await who(req, env);
  if (!me) return no(401, 'Sign in again.');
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
      return no(500, 'Something went wrong.');
    }
  },
  // Once a day: old sign-in leftovers and long unused profiles go.
  async scheduled(event, env) {
    const now = Date.now();
    await env.DB.batch([
      env.DB.prepare('DELETE FROM codes WHERE at < ?').bind(now - CODE_LIFE),
      env.DB.prepare('DELETE FROM nonces WHERE at < ?').bind(now - 2 * CODE_LIFE),
      env.DB.prepare('DELETE FROM people WHERE at < ?').bind(now - KEEP),
      env.DB.prepare('DELETE FROM keys WHERE at < ? AND id NOT IN (SELECT id FROM people)').bind(now - KEEP),
    ]);
  },
};
