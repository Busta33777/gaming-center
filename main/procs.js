// Finds and force-closes a game's processes. Only ever touches programs that run from that game's own install folder.
const fs = require('fs');
const path = require('path');
// Asks Windows itself, so no other program has to be started for this.
let win = null;
function api() {
  if (win) return win;
  const koffi = require('koffi'),
    k = koffi.load('kernel32.dll'),
    u = koffi.load('user32.dll');
  return (win = {
    snapshot: k.func('intptr_t __stdcall CreateToolhelp32Snapshot(uint32_t what, uint32_t pid)'),
    first: k.func('int __stdcall Process32FirstW(intptr_t snapshot, void *entry)'),
    next: k.func('int __stdcall Process32NextW(intptr_t snapshot, void *entry)'),
    open: k.func('intptr_t __stdcall OpenProcess(uint32_t access, int inherit, uint32_t pid)'),
    file: k.func('int __stdcall QueryFullProcessImageNameW(intptr_t process, uint32_t flags, void *name, void *size)'),
    close: k.func('int __stdcall CloseHandle(intptr_t handle)'),
    after: u.func('intptr_t __stdcall FindWindowExW(intptr_t parent, intptr_t after, void *type, void *title)'),
    visible: u.func('int __stdcall IsWindowVisible(intptr_t window)'),
    related: u.func('intptr_t __stdcall GetWindow(intptr_t window, uint32_t how)'),
    owner: u.func('uint32_t __stdcall GetWindowThreadProcessId(intptr_t window, void *pid)'),
  });
}
const ENTRY = 568, // the size of Windows' PROCESSENTRY32W, with the process id at 8 and the program's name at 44
  LONGEST = 32768;
// Helpers that say nothing about whether the game itself is running, or whose names many programs share.
const HELPER = /crash|report|unins|setup|install|redist|prereq|dxweb|dotnet|^(launcher|update|updater|helper|service|start)\.exe$/i;

const fileBuf = Buffer.alloc(LONGEST * 2),
  sizeBuf = Buffer.alloc(4);
// Null when Windows keeps it hidden, as it does for some protected games.
function fileOf(w, pid) {
  const p = w.open(0x1000, 0, pid); // may only ask for simple facts about the program
  if (!p) return null;
  try {
    sizeBuf.writeUInt32LE(LONGEST);
    return w.file(p, 0, fileBuf, sizeBuf) ? fileBuf.toString('utf16le', 0, sizeBuf.readUInt32LE() * 2) : null;
  } finally {
    w.close(p);
  }
}
async function list() {
  const out = [];
  try {
    const w = api(),
      e = Buffer.alloc(ENTRY),
      s = w.snapshot(2, 0);
    if (s === -1) throw new Error('no list');
    try {
      e.writeUInt32LE(ENTRY);
      for (let more = w.first(s, e); more; more = w.next(s, e)) {
        const pid = e.readUInt32LE(8);
        out.push({ pid, name: e.toString('utf16le', 44, 564).split('\0')[0], path: fileOf(w, pid) });
      }
    } finally {
      w.close(s);
    }
  } catch {
    /* reported below */
  }
  if (!out.length) throw new Error('Could not read the list of running programs.');
  return out;
}
// A folder specific enough to be one game: never a drive, a whole library or a Windows folder.
const SHARED =
  /^(common|steamapps|epic games|program files( \(x86\))?|programdata|users|windows|games?|gog games|riot games|ea games|origin games|xboxgames|ubisoft|ubisoft game launcher|rockstar games|amazon games|library|battle\.net)$/i;
function safeDir(dir) {
  if (!dir || !path.isAbsolute(dir)) return null;
  const d = path.resolve(dir);
  const parts = d.split(path.sep).filter(Boolean);
  if (parts.length < 2 || SHARED.test(parts.at(-1))) return null;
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

// A game is known by its folder (dir), by several (dirs), or by its one program (exe) when its folder also holds other things.
const places = g => [...new Set((g.dirs || [g.dir]).map(safeDir).filter(Boolean))];
async function find(all, g) {
  const out = new Map();
  if (g.exe) for (const p of all) if (p.path?.toLowerCase() === g.exe.toLowerCase()) out.set(p.pid, p);
  for (const d of places(g)) for (const p of await inside(all, d)) out.set(p.pid, p);
  return [...out.values()].filter(p => p.pid > 4 && p.pid !== process.pid && p.pid !== process.ppid);
}
async function inside(all, d) {
  const pre = d.toLowerCase() + path.sep;
  // Windows hides the path of protected games, so those are matched by the exact names of the programs in the folder.
  const hidden = all.some(p => !p.path) ? await exeNames(d) : new Set();
  return all.filter(p => (p.path ? p.path.toLowerCase().startsWith(pre) : hidden.has(p.name.toLowerCase())));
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
    const pids = (await find(all, g)).filter(p => g.exe || !HELPER.test(p.name)).map(p => p.pid);
    if (pids.length) out.push({ key: g.key, pids });
  }
  return out;
}

// Whether any of the game's programs has a window on screen yet.
async function hasWindow(g) {
  const pids = (await find(await list(), g)).map(p => p.pid);
  if (!pids.length) return null;
  try {
    const w = api(),
      pid = Buffer.alloc(4);
    let h = 0;
    for (let i = 0; i < 20000 && (h = w.after(0, h, null, null)); i++) {
      if (!w.visible(h) || w.related(h, 4)) continue; // 4: the window it belongs to, so small pop-ups don't count
      if (w.owner(h, pid) && pids.includes(pid.readUInt32LE())) return true;
    }
    return false;
  } catch {
    return null;
  }
}
async function stop(g) {
  if (!g.exe && !places(g).length) throw new Error('This game’s folder could not be found, so nothing was closed.');
  let closed = 0,
    left = [];
  for (let i = 0; i < 4; i++) {
    // again, in case a launcher starts the game back up
    left = await find(await list(), g);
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
  if (left.length) left = await find(await list(), g);
  if (left.length)
    throw new Error(
      'Windows wouldn’t let Gaming Center close this game, usually because it runs as administrator. Close it from Task Manager instead.',
    );
  return closed;
}

module.exports = { list, find, running, hasWindow, stop, alive, safeDir };
