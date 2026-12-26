// Proving which Steam account somebody has. It happens on Steam's own page in the person's browser, so no Steam password ever comes
// near this app. Used to link Steam to a Gaming Center account, and to get back in after a lost password.
const { shell } = require('electron');
const http = require('http');
const crypto = require('crypto');
const { ADDRESS, request } = require('./online');

const hash = s => crypto.createHash('sha256').update(s).digest('hex');
const DONE = ok =>
  `<!doctype html><html lang="en"><meta charset="utf-8"><title>Gaming Center</title><style>body{background:#0a0e16;color:#eef2f9;font:16px/1.5 system-ui,sans-serif;display:grid;place-content:center;min-height:90vh;margin:0;text-align:center}p{color:#a3afc3}</style><h1>${ok ? 'Steam confirmed it’s you' : 'That didn’t work'}</h1><p>${ok ? 'You can close this tab and go back to Gaming Center.' : 'Close this tab and try again from Gaming Center.'}</p></html>`;

let now = null; // the attempt that is waiting for the browser
function stop(why) {
  const a = now;
  if (!a) return;
  now = null;
  clearTimeout(a.timer);
  setTimeout(() => {
    a.server.close();
    a.server.closeAllConnections();
  }, 500);
  if (why) a.bad(new Error(why));
}
// Opens Steam's page and waits. Gives { id, key }, where the key also works for visiting friends.
async function start() {
  stop('Canceled.');
  const proof = crypto.randomBytes(32).toString('hex'),
    state = crypto.randomBytes(24).toString('hex');
  let ok, bad;
  const answer = new Promise((a, b) => {
    ok = a;
    bad = b;
  });
  answer.catch(() => {});
  // A tiny page on this PC, only while signing in, that receives the one-time code from the browser.
  const server = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://127.0.0.1');
    const code = u.searchParams.get('code') || '';
    const good =
      now === mine &&
      !mine.used &&
      q.method === 'GET' &&
      u.pathname === '/done' &&
      u.searchParams.get('state') === state &&
      /^[0-9a-f]{64}$/.test(code);
    r.writeHead(good ? 200 : 404, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', connection: 'close' });
    if (!good) return r.end(DONE(false));
    mine.used = true;
    request('POST', '/token', { code, proof })
      .then(x => x.json())
      .then(
        x => {
          r.end(DONE(true));
          if (now === mine) stop();
          ok(x);
        },
        e => {
          r.end(DONE(false));
          if (now === mine) stop();
          bad(e);
        },
      );
    return undefined;
  });
  await new Promise((a, b) => server.once('error', b).listen(0, '127.0.0.1', a));
  const mine = {
    server,
    bad,
    used: false,
    timer: setTimeout(() => now === mine && stop('That took too long. Try again when you’re ready.'), 300000),
  };
  now = mine;
  await shell.openExternal(`${ADDRESS}/login?port=${server.address().port}&state=${state}&want=${hash(proof)}`);
  return answer;
}

module.exports = { start, cancel: () => stop('Canceled.') };
