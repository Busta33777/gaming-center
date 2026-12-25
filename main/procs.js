// Finds and force-closes a game's processes. Only ever touches programs that run from that game's own install folder.
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

const PS = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
const SCRIPT =
  '[Console]::OutputEncoding=[Text.Encoding]::UTF8; Get-CimInstance Win32_Process -Property ProcessId,Name,ExecutablePath | ForEach-Object { "$($_.ProcessId)|$($_.Name)|$($_.ExecutablePath)" }';
// Helpers that say nothing about whether the game itself is running, or whose names many programs share.
const HELPER = /crash|report|unins|setup|install|redist|prereq|dxweb|dotnet|^(launcher|update|updater|helper|service|start)\.exe$/i;

function list() {
  return new Promise((res, rej) =>
    execFile(PS, ['-NoProfile', '-NonInteractive', '-Command', SCRIPT], { windowsHide: true, timeout: 15000, maxBuffer: 4e6 }, (e, out) => {
      if (e) return rej(new Error('Could not read the list of running programs.'));
      res(
        out
          .split(/\r?\n/)
          .map(l => /^(\d+)\|([^|]*)\|(.*)$/.exec(l))
          .filter(Boolean)
          .map(m => ({ pid: +m[1], name: m[2], path: m[3] || null })),
      );
    }),
  );
}

// A folder specific enough to be one game: never a drive, a whole library or a Windows folder.
function safeDir(dir) {
  if (!dir || !path.isAbsolute(dir)) return null;
  const d = path.resolve(dir);
  const parts = d.split(path.sep).filter(Boolean);
  if (parts.length < 3 || /^(common|steamapps|epic games|program files( \(x86\))?)$/i.test(parts.at(-1))) return null;
  if ((d + path.sep).toLowerCase().startsWith(path.resolve(process.env.SystemRoot || 'C:\\Windows').toLowerCase() + path.sep)) return null;
  return d;
}

const exeCache = new Map();
async function exeNames(dir) {
  if (exeCache.has(dir)) return exeCache.get(dir);
  const out = new Set(),
    queue = [[dir, 0]];
  let seen = 0;
  while (queue.length && seen < 60000) {
    const [d, depth] = queue.shift();
    let l;
    try {
      l = await fs.promises.readdir(d, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of l) {
      seen++;
      if (e.isDirectory()) {
        if (depth < 7) queue.push([path.join(d, e.name), depth + 1]);
      } else if (/\.exe$/i.test(e.name) && !HELPER.test(e.name)) out.add(e.name.toLowerCase());
    }
  }
  exeCache.set(dir, out);
  return out;
}

async function find(all, dir) {
  const d = safeDir(dir);
  if (!d) return [];
  const pre = d.toLowerCase() + path.sep;
  // Windows hides the path of protected games, so those are matched by the exact names of the programs in the folder.
  const hidden = all.some(p => !p.path) ? await exeNames(d) : new Set();
  return all.filter(
    p =>
      p.pid > 4 &&
      p.pid !== process.pid &&
      p.pid !== process.ppid &&
      (p.path ? p.path.toLowerCase().startsWith(pre) : hidden.has(p.name.toLowerCase())),
  );
}

const alive = pid => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
};
const wait = ms => new Promise(r => setTimeout(r, ms));

// Which of these games are running: [{ key, pids }]
async function running(games) {
  if (!games.length) return [];
  const all = await list();
  const out = [];
  for (const g of games) {
    const pids = (await find(all, g.dir)).filter(p => !HELPER.test(p.name)).map(p => p.pid);
    if (pids.length) out.push({ key: g.key, pids });
  }
  return out;
}

// Whether any of the game's programs has a window on screen yet.
async function hasWindow(dir) {
  const pids = (await find(await list(), dir)).map(p => p.pid);
  if (!pids.length) return null;
  return new Promise(res =>
    execFile(
      PS,
      [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        `@(Get-Process -Id ${pids.join(',')} -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 }).Count`,
      ],
      { windowsHide: true, timeout: 15000 },
      (e, o) => res(e ? null : +o.trim() > 0),
    ),
  );
}

async function stop(dir) {
  if (!safeDir(dir)) throw new Error('This game’s folder could not be found, so nothing was closed.');
  let closed = 0,
    left = [];
  for (let i = 0; i < 4; i++) {
    // again, in case a launcher starts the game back up
    left = await find(await list(), dir);
    if (!left.length) break;
    for (const p of left)
      try {
        process.kill(p.pid, 'SIGKILL');
        closed++;
      } catch {
        /* checked on the next pass */
      }
    await wait(500);
  }
  if (left.length) left = await find(await list(), dir);
  if (left.length)
    throw new Error(
      'Windows wouldn’t let Gaming Center close this game, usually because it runs as administrator. Close it from Task Manager instead.',
    );
  return closed;
}

module.exports = { list, find, running, hasWindow, stop, alive, safeDir };
