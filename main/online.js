// Talking to the online service in server/, for account.js and share.js.
const { safeStorage } = require('electron');
const pkg = require('../package.json');

// Only a server on this same PC can stand in for the real one, for testing.
const LOCAL = /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.GC_SHARE_URL || '') ? process.env.GC_SHARE_URL : null;
const ADDRESS = LOCAL || (/^https:\/\/[\w.-]+$/.test(pkg.share?.server || '') ? pkg.share.server : null);

// Gives the answer back as it came. Anything but a yes is an error with its number in .status, 0 when there was no answer.
async function request(method, where, body, key) {
  const raw = Buffer.isBuffer(body);
  let r;
  try {
    r = await fetch(ADDRESS + where, {
      method,
      redirect: 'error',
      headers: {
        'x-rovex': pkg.version,
        ...(key ? { authorization: 'Bearer ' + key } : {}),
        ...(body ? { 'content-type': raw ? 'application/gzip' : 'application/json' } : {}),
      },
      body: raw ? body : body && JSON.stringify(body),
      signal: AbortSignal.timeout(raw ? 60000 : 15000),
    });
  } catch {
    throw Object.assign(new Error('Rovex’s online service couldn’t be reached. Check your internet and try again.'), { status: 0 });
  }
  if (r.ok) return r;
  const o = await r.json().catch(() => ({}));
  throw Object.assign(new Error(o.error || 'Rovex’s online service is busy. Try again in a few minutes.'), { status: r.status });
}

// Locked to this Windows account, so the file it ends up in is useless to anybody else. null when Windows can't do that.
const lock = t => (safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(t).toString('base64') : null);
function unlock(t) {
  try {
    return t ? safeStorage.decryptString(Buffer.from(t, 'base64')) : null;
  } catch {
    return null;
  }
}

module.exports = { ADDRESS, LOCAL: !!LOCAL, request, lock, unlock };
