// The player's own status: online, away, in a game or offline. Steam's public pages never say "away", so that part comes from
// this PC: nobody has touched it for a while, it is locked, or Away was picked in Steam.
const fs = require('fs');
const path = require('path');

const AWAY_AFTER = 300; // seconds without mouse or keyboard

// net: internet is up. account: a Steam account exists on this PC. active: it is signed in right now.
// page: what Steam shows other people (online, in-game, offline, or null when unknown).
function decide({ net, account, active, page, game, idle, locked, picked }) {
  const is = (state, text, why) => ({ state, text, why });
  if (!net) return is('offline', 'Offline', 'This PC has no internet connection.');
  if (active && page === 'offline') return is('offline', 'Offline', 'You appear offline to your Steam friends.');
  if (game) return is('game', `Playing ${game}`, 'You have a game running.');
  if (account && !active) return is('offline', 'Offline', 'Steam is closed or signed out.');
  if (locked) return is('away', 'Away', 'This PC is locked.');
  if (idle >= AWAY_AFTER) return is('away', 'Away', 'You have been away from this PC for a few minutes.');
  if (picked === 'away') return is('away', 'Away', 'Your Steam status is set to Away.');
  return is('online', 'Online', account ? 'You are signed in to Steam.' : 'You are using Gaming Center.');
}

// The status picked in Steam's own friends window. Steam writes it to a file from time to time, so it can lag a little.
let seen = { f: '', at: 0, v: null };
function picked(steamPath, user) {
  if (!steamPath || !user) return null;
  const f = path.join(steamPath, 'userdata', String(user), 'config', 'localconfig.vdf');
  try {
    const at = fs.statSync(f).mtimeMs;
    if (seen.f === f && seen.at === at) return seen.v;
    const n = new RegExp(`"FriendStoreLocalPrefs_${user}"[^\\n]*?ePersonaState\\\\?":\\s*(\\d)`).exec(fs.readFileSync(f, 'utf8'))?.[1];
    seen = { f, at, v: n === '3' || n === '4' ? 'away' : null };
    return seen.v;
  } catch {
    return null;
  }
}

module.exports = { decide, picked, AWAY_AFTER };
