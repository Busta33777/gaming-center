// Steam friends, read from the person's own public Steam profile. No sign-in and no password.
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', trade: '\u2122', reg: '\u00ae', copy: '\u00a9' };
const text = s =>
  String(s || '')
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => {
      if (e[0] !== '#') return ENT[e.toLowerCase()] ?? m;
      const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1);
      try {
        return String.fromCodePoint(n);
      } catch {
        return '';
      }
    })
    .replace(/\s+/g, ' ')
    .trim();

function parse(html) {
  const out = [];
  for (const b of html.split(/(?=<div[^>]*class="[^"]*\bfriend_block_v2\b)/).slice(1)) {
    const head = b.slice(0, b.indexOf('>'));
    const id = /data-steamid="(\d{17})"/.exec(head)?.[1];
    if (!id || out.some(f => f.id === id)) continue;
    const name = text(/class="friend_block_content">([\s\S]*?)<br/.exec(b)?.[1]).slice(0, 64);
    if (!name) continue;
    const cls = ' ' + (/class="([^"]*)"/.exec(head)?.[1] || '') + ' '; // the class only: a friend's name can contain these words too
    const state = cls.includes(' in-game ') ? 'game' : cls.includes(' online ') ? 'online' : 'offline';
    const img = /<img[^>]+src="(https:\/\/avatars\.[\w.-]*steamstatic\.com\/[\w./-]+\.jpg)"/.exec(b)?.[1] || null;
    out.push({
      id,
      name,
      state,
      game: state === 'game' ? text(/class="friend_game_link">([\s\S]*?)<\/span>/.exec(b)?.[1]).slice(0, 100) : '',
      img,
    });
  }
  return out;
}

async function steamFriends(steamId) {
  if (!/^\d{17}$/.test(steamId || '')) throw new Error('No Steam account was found on this PC.');
  let r;
  try {
    r = await fetch(`https://steamcommunity.com/profiles/${steamId}/friends?l=english`, { signal: AbortSignal.timeout(20000) });
  } catch (e) {
    throw Object.assign(new Error('Steam could not be reached.'), { detail: `${e.name} ${e.cause?.code || ''}`.trim() });
  }
  if (r.status === 429)
    throw Object.assign(new Error('Steam is asking for a short break. Try again in a few minutes.'), { detail: 'status 429' });
  if (!r.ok) throw Object.assign(new Error('Steam could not be reached.'), { detail: `status ${r.status}` });
  const html = await r.text();
  const list = parse(html);
  if (!list.length && !/id="search_results"/.test(html))
    throw new Error('Steam is not sharing this friends list. In Steam, set Friends List to Public under Edit Profile, Privacy Settings.');
  return list;
}

// What Steam shows other people about one account: online, in-game or offline. null when it can't be told.
async function shownState(user) {
  const r = await fetch(`https://steamcommunity.com/miniprofile/${Number(user)}/`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) return null;
  return /class="persona (online|in-game|offline)"/.exec(await r.text())?.[1] || null;
}

module.exports = { parse, steamFriends, shownState };
