// Games from every other service: EA app, Battle.net, Minecraft, Xbox, Ubisoft Connect, GOG, Rockstar, Riot, Amazon Games, Roblox,
// and games people add themselves.
//
// It only reads what the launchers and Windows note down about installed games. It never opens a launcher's sign-in files. These
// services don't share playtime with other apps, so Gaming Center counts it itself while a game runs. For Minecraft Java it also
// reads the time played that the game keeps in each world.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFile, spawn } = require('child_process');
const { image, str } = require('./card');
const covers = require('./covers');

// get: where to get the launcher. shop: where its games are.
const SERVICES = {
  ea: { name: 'the EA app', get: 'https://www.ea.com/ea-app', shop: 'https://www.ea.com/games' },
  bnet: { name: 'Battle.net', get: 'https://download.battle.net/', shop: 'https://shop.battle.net/' },
  mc: { name: 'the Minecraft Launcher', get: 'https://www.minecraft.net/download', shop: 'https://www.minecraft.net/' },
  xbox: { name: 'the Xbox app', get: 'https://www.xbox.com/apps/xbox-app-for-pc', shop: 'https://www.xbox.com/games/all-games/pc' },
  ubi: { name: 'Ubisoft Connect', get: 'https://www.ubisoft.com/ubisoft-connect', shop: 'https://store.ubisoft.com/' },
  gog: { name: 'GOG Galaxy', get: 'https://www.gog.com/galaxy', shop: 'https://www.gog.com/games' },
  rgl: {
    name: 'the Rockstar Games Launcher',
    get: 'https://socialclub.rockstargames.com/rockstar-games-launcher',
    shop: 'https://store.rockstargames.com/',
  },
  riot: { name: 'the Riot Client', get: 'https://www.riotgames.com/', shop: 'https://www.riotgames.com/' },
  amazon: { name: 'Amazon Games', get: 'https://gaming.amazon.com/', shop: 'https://gaming.amazon.com/' },
  roblox: { name: 'Roblox', get: 'https://www.roblox.com/download', shop: 'https://www.roblox.com/charts' },
  own: { name: 'Windows' },
};
const KEY = new RegExp(`^(?:${Object.keys(SERVICES).join('|')}):[\\w\\-:.]{1,60}$`);
const isOther = k => KEY.test(k || '');

// What Battle.net calls its games when it starts them. Anything newer than this list opens Battle.net instead.
const BNET = {
  wow: 'WoW',
  diablo3: 'D3',
  s2: 'S2',
  s1: 'S1',
  hs_beta: 'WTCG',
  heroes: 'Hero',
  prometheus: 'Pro',
  viper: 'VIPR',
  odin: 'ODIN',
  w3: 'W3',
  lazarus: 'LAZR',
  zeus: 'ZEUS',
  wlby: 'WLBY',
  osi: 'OSI',
  rtro: 'RTRO',
  fore: 'FORE',
  anbs: 'ANBS',
  auks: 'AUKS',
  fen: 'Fen',
  d1: 'D1',
  w1: 'W1',
  w2: 'W2',
  w1r: 'W1R',
  w2r: 'W2R',
  gryphon: 'GRY',
  aris: 'ARIS',
  scorpio: 'SCOR',
  arkansas: 'ARK',
  libra: 'LBRA',
  pinta: 'PNTA',
  aqua: 'AQUA',
};
const RIOT = { valorant: 'VALORANT', league_of_legends: 'League of Legends', bacon: 'Legends of Runeterra', lion: '2XKO' };

// ---- reading ----
const UNINSTALL = 'Microsoft\\Windows\\CurrentVersion\\Uninstall';
const KEYS = [
  `HKLM\\SOFTWARE\\${UNINSTALL}`,
  `HKLM\\SOFTWARE\\WOW6432Node\\${UNINSTALL}`,
  `HKCU\\SOFTWARE\\${UNINSTALL}`,
  'HKLM\\SOFTWARE\\WOW6432Node\\EA Games',
  'HKLM\\SOFTWARE\\EA Games',
  'HKLM\\SOFTWARE\\WOW6432Node\\Ubisoft\\Launcher',
  'HKLM\\SOFTWARE\\WOW6432Node\\GOG.com',
];
const PACKAGES = 'HKCU\\Software\\Classes\\Local Settings\\Software\\Microsoft\\Windows\\CurrentVersion\\AppModel\\Repository\\Packages';
// Every key here is fixed text from this file. chcp makes Windows answer in UTF-8, so names like Pokémon stay readable.
const query = (keys, deep) =>
  new Promise(res =>
    execFile(
      path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'cmd.exe'),
      ['/d', '/s', '/c', `"chcp 65001>nul & ${keys.map(k => `reg query "${k}"${deep ? ' /s' : ''} 2>nul`).join(' & ')}"`],
      { windowsHide: true, windowsVerbatimArguments: true, timeout: 15000, maxBuffer: 32e6, encoding: 'utf8' },
      (e, out) => res(out || ''),
    ),
  );
function parse(text) {
  const out = [];
  let now = null;
  for (const l of text.split(/\r?\n/)) {
    if (/^HKEY_/.test(l)) out.push((now = { key: l.trim(), id: l.trim().split('\\').pop() }));
    else {
      const m = /^ {4}(.+?) {4}REG_\w+ {4}(.*)$/.exec(l);
      if (m && now) now[m[1]] = m[2];
    }
  }
  return out;
}
const isDir = d => {
  try {
    return fs.statSync(d).isDirectory();
  } catch {
    return false;
  }
};
const text = f => {
  try {
    const b = fs.readFileSync(f);
    return b[0] === 0xff && b[1] === 0xfe ? b.toString('utf16le', 2) : b.toString('utf8').replace(/^\ufeff/, '');
  } catch {
    return '';
  }
};
const json = f => {
  try {
    return JSON.parse(text(f));
  } catch {
    return null;
  }
};
const folders = d => {
  try {
    return fs
      .readdirSync(d, { withFileTypes: true })
      .filter(e => e.isDirectory())
      .map(e => path.join(d, e.name));
  } catch {
    return [];
  }
};
const first = l => l.find(f => f && fs.existsSync(f)) || null;
const plain = n =>
  String(n || '')
    .replace(/&amp;/g, '&')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/[™®©]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
const clean = d => (d ? path.resolve(d.replace(/^"|"$/g, '').replace(/\//g, '\\')) : '');
const exeOf = s => /"?([a-z]:\\[^"]+?\.exe)/i.exec(s || '')?.[1] || null;
const scramble = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);

// One list per service: { client: the launcher's program, games: [{ id, name, dir, size, run }] }. run says how to start a game:
// { url }, { exe, args } or { app } for apps from the Microsoft Store.
function find({ entries, packages, env, drives }) {
  const [PF, PF86, DATA, LOCAL, ROAM, HOME] = [
    env.ProgramFiles || 'C:\\Program Files',
    env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)',
    env.ProgramData || 'C:\\ProgramData',
    env.LOCALAPPDATA || '',
    env.APPDATA || '',
    env.USERPROFILE || '',
  ];
  const programs = entries.filter(e => e.key.includes('\\Uninstall\\'));
  const program = n => programs.find(e => e.DisplayName === n);
  const size = e => (parseInt(e?.EstimatedSize, 16) || 0) * 1024;
  const pkg = n => {
    const full = packages.find(p => p.startsWith(n + '_'));
    return full && { family: `${n}_${full.split('_').pop()}`, dir: path.join(PF, 'WindowsApps', full) };
  };
  const out = {};

  // EA: every game brings a small file that names it.
  const ea = new Map();
  for (const e of entries) {
    const dir = clean(e.InstallLocation || (e.key.includes('\\EA Games\\') && e['Install Dir']));
    const x = dir && !ea.has(dir.toLowerCase()) && text(path.join(dir, '__Installer', 'installerdata.xml'));
    if (!x) continue;
    const ids = [...x.matchAll(/<contentID>\s*([\w.:-]+)\s*<\/contentID>/gi)].map(m => m[1]);
    const name = /<gameTitle locale="en_US">([^<]+)</i.exec(x)?.[1] || e.DisplayName || path.basename(dir);
    if (ids.length)
      ea.set(dir.toLowerCase(), { id: ids[0], name, dir, size: size(e), run: { url: `origin2://game/launch?offerIds=${ids.join(',')}` } });
  }
  out.ea = {
    client: first([
      exeOf(program('EA app')?.DisplayIcon),
      path.join(PF, 'Electronic Arts', 'EA Desktop', 'EA Desktop', 'EALauncher.exe'),
      path.join(PF, 'Electronic Arts', 'EA Desktop', 'EA Desktop', 'EADesktop.exe'),
    ]),
    games: [...ea.values()],
  };

  const blizzard = program('Battle.net');
  const bnet = first([
    blizzard?.InstallLocation && path.join(clean(blizzard.InstallLocation), 'Battle.net.exe'),
    path.join(PF86, 'Battle.net', 'Battle.net.exe'),
  ]);
  out.bnet = {
    client: bnet,
    games: programs.flatMap(e => {
      const uid = /Battle\.net.*--uid=([\w.-]+)/i.exec(e.UninstallString || '')?.[1];
      if (!uid || uid === 'battle.net' || /(Test|Beta)$/.test(e.DisplayName || '')) return [];
      const code = BNET[uid.toLowerCase()];
      return [
        {
          id: uid.toLowerCase(),
          name: e.DisplayName,
          dir: clean(e.InstallLocation),
          size: size(e),
          run: bnet && { exe: bnet, args: code ? [`--exec=launch ${code}`] : [] },
        },
      ];
    }),
  };

  const ubi = entries.find(e => /\\Ubisoft\\Launcher$/i.test(e.key));
  out.ubi = {
    client: first([ubi?.InstallDir && path.join(clean(ubi.InstallDir), 'UbisoftConnect.exe')]),
    games: entries
      .filter(e => /\\Ubisoft\\Launcher\\Installs\\\d+$/i.test(e.key) && e.InstallDir)
      .map(e => {
        const p = programs.find(x => x.id === `Uplay Install ${e.id}`),
          dir = clean(e.InstallDir);
        return { id: e.id, name: p?.DisplayName || path.basename(dir), dir, size: size(p), run: { url: `uplay://launch/${e.id}/0` } };
      }),
  };

  // GOG: the game's own file says which program starts it, so it works without Galaxy too.
  const galaxy = entries.find(e => /\\GOG\.com\\GalaxyClient\\paths$/i.test(e.key));
  const gogClient = first([
    galaxy?.client && path.join(clean(galaxy.client), 'GalaxyClient.exe'),
    path.join(PF86, 'GOG Galaxy', 'GalaxyClient.exe'),
  ]);
  out.gog = {
    client: gogClient,
    games: entries
      .filter(e => /\\GOG\.com\\Games\\\d+$/i.test(e.key) && e.path && !e.dependsOn)
      .map(e => {
        const dir = clean(e.path),
          task = json(path.join(dir, `goggame-${e.id}.info`))?.playTasks?.find(t => t.isPrimary && t.path),
          exe = task ? path.join(dir, task.path) : e.exe && clean(e.exe);
        const run = gogClient
          ? { exe: gogClient, args: ['/command=runGame', `/gameId=${e.id}`, `/path=${dir}`] }
          : exe && exe.toLowerCase().startsWith(dir.toLowerCase() + '\\') && { exe, args: [] };
        return { id: e.id, name: e.gameName, dir, size: 0, run };
      }),
  };

  const rgl = first([exeOf(program('Rockstar Games Launcher')?.DisplayIcon), path.join(PF, 'Rockstar Games', 'Launcher', 'Launcher.exe')]);
  out.rgl = {
    client: rgl,
    games: programs.flatMap(e => {
      const id = /Rockstar Games.*-uninstall=(\w+)/i.exec(e.UninstallString || '')?.[1];
      if (!id || /^(launcher|sdk|socialclub)$/i.test(id) || !e.InstallLocation) return [];
      const dir = clean(e.InstallLocation);
      return [{ id, name: e.DisplayName, dir, size: size(e), run: rgl && { exe: rgl, args: ['-launchTitleInFolder', dir] } }];
    }),
  };

  const installs = json(path.join(DATA, 'Riot Games', 'RiotClientInstalls.json')) || {};
  const riot = first([installs.rc_default, installs.rc_live].map(clean));
  out.riot = {
    client: riot,
    games: folders(path.join(DATA, 'Riot Games', 'Metadata')).flatMap(f => {
      const [id, line] = path.basename(f).split('.');
      const dir = /product_install_full_path:\s*"?([^"\r\n]+)/.exec(text(path.join(f, `${id}.${line}.product_settings.yaml`)))?.[1];
      if (line !== 'live' || !RIOT[id] || !dir) return [];
      return [
        {
          id,
          name: RIOT[id],
          dir: clean(dir),
          size: 0,
          run: riot && { exe: riot, args: [`--launch-product=${id}`, '--launch-patchline=live'] },
        },
      ];
    }),
  };

  out.amazon = {
    client: first([path.join(LOCAL, 'Amazon Games', 'App', 'Amazon Games.exe')]),
    games: programs.flatMap(e => {
      const id = /Amazon Game Remover\.exe"?\s+-m\s+Game\s+-p\s+([\w.-]+)/i.exec(e.UninstallString || '')?.[1];
      return id
        ? [{ id, name: e.DisplayName, dir: clean(e.InstallLocation), size: size(e), run: { url: `amazon-games://play/${id}` } }]
        : [];
    }),
  };

  const versions = path.join(LOCAL, 'Roblox', 'Versions'),
    player = folders(versions)
      .map(d => path.join(d, 'RobloxPlayerBeta.exe'))
      .filter(f => fs.existsSync(f))
      .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0],
    rbx = pkg('ROBLOXCORPORATION.ROBLOX');
  out.roblox = {
    client: player || null,
    app: !player && rbx ? rbx.family + '!App' : null,
    games: player
      ? [{ id: 'player', name: 'Roblox', dir: path.dirname(player), dirs: [versions], size: 0, run: { exe: player, args: ['--app'] } }]
      : rbx
        ? [{ id: 'player', name: 'Roblox', dir: null, dirs: [rbx.dir], size: 0, run: { app: rbx.family + '!App' } }]
        : [],
  };

  // Xbox: a small file on each drive says where its games are, and each game brings one that names it.
  const xbox = pkg('Microsoft.GamingApp');
  out.xbox = { client: null, app: xbox ? xbox.family + '!Microsoft.Xbox.App' : null, games: [] };
  let bedrock = null;
  for (const d of drives) {
    let b;
    try {
      b = fs.readFileSync(path.join(d, '.GamingRoot'));
    } catch {
      continue;
    }
    if (b.toString('latin1', 0, 4) !== 'RGBX') continue;
    for (const f of folders(path.join(d, b.toString('utf16le', 8).split('\0')[0]))) {
      const x = text(path.join(f, 'Content', 'MicrosoftGame.Config'));
      const id = /<Identity[^>]*\sName="([\w.-]+)"/.exec(x)?.[1],
        p = id && pkg(id);
      if (!p || id === 'Microsoft.4297127D64EC6') continue;
      const shown = plain(/DefaultDisplayName="([^"]+)"/.exec(x)?.[1]),
        exe = /<Executable\s[^>]*\bId="([\w.]+)"/.exec(x)?.[1] || 'Game';
      const g = {
        id,
        name: shown && !shown.startsWith('ms-resource') ? shown : path.basename(f),
        dir: f,
        dirs: [f, p.dir],
        size: 0,
        run: { app: `${p.family}!${exe}` },
      };
      if (id === 'Microsoft.MinecraftUWP') bedrock = g;
      else out.xbox.games.push(g);
    }
  }

  // Minecraft: Java and Bedrock are two games, as Mojang keeps them.
  const dot = path.join(ROAM, '.minecraft'),
    curse = path.join(HOME, 'curseforge', 'minecraft'),
    prism = path.join(ROAM, 'PrismLauncher'),
    modrinth = path.join(ROAM, 'ModrinthApp');
  const store = pkg('Microsoft.4297127D64EC6'),
    legacy = first([
      path.join(PF86, 'Minecraft Launcher', 'MinecraftLauncher.exe'),
      path.join(PF, 'Minecraft Launcher', 'MinecraftLauncher.exe'),
    ]);
  const mods = [
    [isDir(path.join(curse, 'Instances')), 'CurseForge', path.join(LOCAL, 'Programs', 'CurseForge Windows', 'CurseForge.exe')],
    [isDir(prism), 'Prism Launcher', path.join(LOCAL, 'Programs', 'PrismLauncher', 'prismlauncher.exe')],
    [isDir(modrinth), 'the Modrinth App', path.join(LOCAL, 'Modrinth App', 'Modrinth App.exe')],
  ].find(([here, , exe]) => here && fs.existsSync(exe));
  const java = store
    ? { run: { app: store.family + '!Minecraft' } }
    : legacy
      ? { run: { exe: legacy, args: [] } }
      : mods && { run: { exe: mods[2], args: [] }, via: mods[1] };
  const old = pkg('Microsoft.MinecraftUWP');
  if (!bedrock && old) bedrock = { id: 'bedrock', name: '', dir: null, dirs: [old.dir], size: 0, run: { app: old.family + '!App' } };
  out.mc = {
    client: legacy,
    app: store ? store.family + '!Minecraft' : null,
    games: [
      ...(java && (isDir(dot) || isDir(curse))
        ? [
            {
              id: 'java',
              name: 'Minecraft: Java Edition',
              dir: isDir(dot) ? dot : curse,
              // Only the copy of Java that comes with Minecraft, never another program's.
              dirs: [
                path.join(dot, 'runtime'),
                path.join(curse, 'Install', 'runtime'),
                path.join(LOCAL, 'Packages', 'Microsoft.4297127D64EC6_8wekyb3d8bbwe', 'LocalCache', 'Local', 'runtime'),
                path.join(prism, 'java'),
                path.join(modrinth, 'meta', 'java_versions'),
              ],
              size: 0,
              ...java,
            },
          ]
        : []),
      ...(bedrock ? [{ ...bedrock, id: 'bedrock', name: 'Minecraft: Bedrock Edition' }] : []),
    ],
  };
  out.worlds = out.mc.games.some(g => g.id === 'java') ? worlds({ dot, curse, prism, modrinth }) : {};
  return out;
}

// Minutes played per Minecraft world. A world is known by a scrambled version of its name, so only a number ever leaves the PC.
function worlds({ dot, curse, prism, modrinth }) {
  const out = {};
  const count = (saves, where) => {
    const each = {};
    for (const w of folders(saves))
      for (const s of [path.join(w, 'stats'), path.join(w, 'players', 'stats')]) {
        let l = [];
        try {
          l = fs.readdirSync(s).filter(f => f.endsWith('.json'));
        } catch {
          continue;
        }
        for (const f of l) {
          const d = json(path.join(s, f)),
            c = d?.stats?.['minecraft:custom'] || {};
          const t = c['minecraft:play_time'] || c['minecraft:play_one_minute'] || d?.['stat.playOneMinute'] || 0;
          if (t >= 1200 && t < 6.3e9) each[scramble([where, path.basename(w), f].join('|'))] = Math.floor(t / 1200);
        }
      }
    return each;
  };
  Object.assign(out, count(path.join(dot, 'saves'), 'mc'));
  for (const f of folders(path.join(curse, 'Instances'))) {
    const each = count(path.join(f, 'saves'), 'cf' + path.basename(f));
    // CurseForge keeps its own total for each modpack, servers included.
    const all = Math.floor((json(path.join(f, 'minecraftinstance.json'))?.timePlayed || 0) / 60000),
      sum = Object.values(each).reduce((a, b) => a + b, 0);
    if (all > 0 || sum) out[scramble('cf|' + path.basename(f))] = Math.min(6e6, Math.max(all, sum));
  }
  for (const f of folders(path.join(prism, 'instances')))
    for (const m of ['minecraft', '.minecraft']) Object.assign(out, count(path.join(f, m, 'saves'), 'pr' + path.basename(f)));
  for (const f of folders(path.join(modrinth, 'profiles'))) Object.assign(out, count(path.join(f, 'saves'), 'mo' + path.basename(f)));
  return out;
}

// ---- the state of this PC ----
let FILE = null,
  local = { paths: {}, java: 0 }, // where hand-added games are on this PC, and Minecraft minutes counted since its files last grew
  now = { games: [], services: [], worlds: {} },
  runs = new Map();
function start(file) {
  FILE = file;
  const d = json(file) || {};
  local = { paths: d.paths && typeof d.paths === 'object' ? d.paths : {}, java: +d.java || 0 };
}
const keep = () => {
  if (!FILE) return;
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE + '.tmp', JSON.stringify(local));
  fs.renameSync(FILE + '.tmp', FILE);
};

const letters = () => {
  const l = [];
  for (let c = 67; c <= 90; c++) if (fs.existsSync(String.fromCharCode(c) + ':\\')) l.push(String.fromCharCode(c) + ':\\');
  return l;
};
// taken: folders that already belong to a Steam or Epic game (or a promise for them), so a game never shows up twice.
async function scan({ taken = [], env = process.env, reg = process.env.GC_REG, drives } = {}) {
  let [a, b] = ['', ''];
  if (reg) [a, b] = text(reg).split('=====');
  else [a, b] = await Promise.all([query(KEYS, true), query([PACKAGES])]);
  const has = new Set((await taken).filter(Boolean).map(d => clean(d).toLowerCase()));
  let f;
  try {
    f = find({ entries: parse(a), packages: parse(b || '').map(p => p.id), env, drives: drives || letters() });
  } catch (e) {
    console.error('other services', e.message); // Steam and Epic must still work
    return now;
  }
  runs = new Map();
  now = { games: [], services: [], worlds: f.worlds };
  for (const s of Object.keys(SERVICES)) {
    if (s === 'own') continue;
    const seen = new Set();
    for (const g of f[s].games) {
      const key = `${s}:${String(g.id)
          .replace(/[^\w\-.:]/g, '_')
          .slice(0, 60)}`,
        name = str(plain(g.name), 80);
      const d = g.dir && clean(g.dir).toLowerCase();
      if (!name || seen.has(key) || (g.dir && (!isDir(g.dir) || has.has(d) || d.includes('\\steamapps\\')))) continue;
      seen.add(key);
      runs.set(key, { ...g.run, via: g.via });
      now.games.push({ key, name, dir: g.dir, dirs: g.dirs || [g.dir], size: g.size || 0 });
    }
    now.services.push({ id: s, found: !!(f[s].client || f[s].app || seen.size), client: f[s].client, app: f[s].app });
  }
  return now;
}

// ---- what is kept with the person's progress ----
// known: every game seen so far, so it stays in the library on PCs where it isn't installed. played: minutes counted. worlds: what
// Minecraft's own files said last time.
function tidy(s) {
  const o = (v, f) =>
    Object.fromEntries(
      Object.entries(v && typeof v === 'object' ? v : {})
        .slice(0, 5000)
        .map(([k, x]) => [k, f(x, k)])
        .filter(([, x]) => x !== undefined),
    );
  const whole = x => (Number.isFinite(x) && x > 0 ? Math.min(6e6, Math.floor(x)) : undefined);
  s.known = o(s.known, (x, k) => {
    const n = isOther(k) && str(x?.n, 80);
    if (!n) return undefined;
    const a = x.a && Object.fromEntries(['cap', 'hero', 'logo', 'head', 'icon'].filter(p => image(x.a[p])).map(p => [p, x.a[p]]));
    return { n, ...(x.t > 0 ? { t: Math.floor(x.t) } : {}), ...(a ? { a } : {}) };
  });
  s.played = o(s.played, (x, k) => (isOther(k) ? whole(x) : undefined));
  s.worlds = o(s.worlds, (x, k) => (/^[0-9a-f]{16}$/.test(k) ? whole(x) : undefined));
  return s;
}
const offList = s => new Set(String(s.settings.noServices || '').split(','));

// Adds what this PC found to the person's progress. Says whether anything changed.
// titles: names that games found on this PC have in the library because they came from Xbox first, see aliases() in consoles.js.
let titles = new Map();
const alias = m => void (titles = m);
const as = k => titles.get(k) || k;
const raw = k => [...titles].find(([, v]) => v === k)?.[0] || k;
function mark(s) {
  const off = offList(s);
  let changed = false;
  for (const g of now.games) {
    const k = as(g.key);
    if (off.has(k.split(':')[0]) || s.known[k]?.n === g.name) continue;
    s.known[k] = { ...s.known[k], n: g.name };
    changed = true;
  }
  if (off.has('mc')) return changed;
  let grown = 0;
  for (const [w, m] of Object.entries(now.worlds)) {
    if (m <= (s.worlds[w] || 0)) continue;
    grown += m - (s.worlds[w] || 0);
    s.worlds[w] = m;
  }
  if (!grown) return changed;
  // The minutes Gaming Center counted itself are the same ones, so only the rest is added.
  const more = grown - local.java;
  local.java = Math.max(0, -more);
  keep();
  if (more > 0) s.played['mc:java'] = (s.played['mc:java'] || 0) + more;
  return true;
}
const DRAWN = { 'mc:java': 'mc-java', 'mc:bedrock': 'mc-bedrock', 'roblox:player': 'blocks' };
function pictures(k, a = {}) {
  const d = DRAWN[k],
    l = p => (a[p] ? [a[p]] : []);
  if (d) return { cap: [`gc://app/img/${d}.svg`], hero: [`gc://app/img/${d}.svg`], logo: [], head: [`gc://app/img/${d}.svg`], icon: [] };
  return { cap: l('cap'), hero: l('hero'), logo: l('logo'), head: l('head'), icon: l('icon') };
}
// The library's games from these services, installed here or not.
function games(s) {
  const off = offList(s),
    here = new Map(now.games.map(g => [as(g.key), g]));
  const list = new Map(Object.entries(s.known).map(([k, x]) => [k, x.n]));
  for (const g of now.games) list.set(as(g.key), g.name);
  return [...list]
    .filter(([k]) => isOther(k) && !titles.has(k) && !off.has(k.split(':')[0]))
    .map(([key, name]) => {
      const store = key.split(':')[0],
        x = s.known[key] || {},
        p = store === 'own' ? local.paths[key] : null,
        g = here.get(key) || (p && fs.existsSync(p.exe) ? own(p) : null);
      return {
        key,
        store,
        id: key.slice(store.length + 1),
        name,
        via: nameOf(key),
        kind: 'game',
        minutes: (s.played[key] || 0) + (raw(key) === key ? 0 : s.played[raw(key)] || 0),
        recent: 0,
        last: x.t || 0,
        installed: !!g,
        size: g?.size || 0,
        dir: g?.dir || null,
        dirs: g?.dirs,
        exe: g?.exe,
        update: false,
        genres: [],
        release: 0,
        added: 0,
        review: 0,
        meta: 0,
        pad: null,
        dev: null,
        ach: null,
        art: pictures(key, x.a),
      };
    });
}

// ---- playtime ----
const secs = {};
let ticked = 0;
// Called every few seconds with the games that are running. Longer gaps mean the PC was asleep, so they don't count.
function tick(keys, at = Date.now()) {
  const d = at - ticked;
  ticked = at;
  if (d > 0 && d < 60000) for (const k of keys) secs[k] = (secs[k] || 0) + d / 1000;
  return Object.values(secs).some(v => v >= 600);
}
function settle(s, at = Date.now()) {
  let any = false;
  for (const [k, v] of Object.entries(secs)) {
    const m = Math.floor(v / 60);
    if (!m) continue;
    secs[k] = v - m * 60;
    s.played[k] = (s.played[k] || 0) + m;
    if (s.known[k]) s.known[k] = { ...s.known[k], t: Math.floor(at / 1000) };
    if (k === 'mc:java') local.java += m;
    any = true;
  }
  if (any) keep();
  return any;
}

// ---- pictures ----
const same = n =>
  plain(n)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]/g, '');
// Games that were looked up since the app started. One that is still without an icon is looked up again the next time it starts,
// because stores add games and pictures later.
const looked = new Set();
// get() gives the current progress, which may have been synced in the meantime. It looks for games from the other services and from
// consoles, see covers.js.
async function findPictures(get, ask = fetch) {
  let changed = false,
    again = false,
    down = 0;
  const want = ['titles', 'known', 'typed'].flatMap(from =>
    Object.entries(get()[from] || {})
      .filter(([k, x]) => !DRAWN[k] && !(from === 'known' && get().titles?.[k]?.a))
      .filter(([k, x]) => !x.a || (!looked.has(k + x.n) && !(from === 'titles' ? x.a.cap : x.a.icon)))
      .map(([k, x]) => [from, k, x]),
  );
  // The newest first, because somebody may just have added it.
  const now = want.reverse().slice(0, 25);
  for (const [from, k, x] of now) {
    const { art, sure, down: none } = await covers.look(x.n, ask),
      found = Object.keys(art).length > 0;
    // Not everybody answered, so this one is asked again later. If nobody did, there may be no internet.
    if (!found && !sure) {
      again = true;
      if (none && ++down > 1) break;
      continue;
    }
    looked.add(k + x.n);
    const s = get(),
      g = s[from]?.[k];
    // It may have been renamed or removed in the meantime.
    if (g && g.n === x.n && (!g.a || found)) {
      const a = { ...g.a, ...art };
      if (JSON.stringify(a) !== JSON.stringify(g.a)) {
        s[from][k] = { ...g, a };
        changed = true;
      }
    }
    await new Promise(r => setTimeout(r, 300));
  }
  return { changed, again, more: down < 2 && (changed || want.length > now.length) };
}

// ---- games people add themselves ----
// A folder that holds more than one game, such as Downloads, says nothing about which game is running. There, only the program counts.
const SHARED =
  /^(desktop|downloads|documents|onedrive|games?|my games|program files( \(x86\))?|windowsapps|appdata|local|roaming|temp|programs|bin|tools|apps)$/i;
function own({ exe }) {
  const dir = path.dirname(exe),
    parts = dir.split('\\').filter(Boolean),
    alone = parts.length > 2 && !SHARED.test(parts.at(-1)) && !/^[a-z]:\\users\\[^\\]+$/i.test(dir);
  return { dir, dirs: alone ? [dir] : [], exe, size: 0 };
}
function add(s, name, target) {
  const n = str(plain(name), 80);
  if (!n) throw new Error('Give the game a name.');
  const key = 'own:' + scramble(`${path.basename(target.exe).toLowerCase()}|${same(n)}`);
  local.paths[key] = target;
  keep();
  s.known[key] = { ...s.known[key], n };
  return key;
}
function locate(key, target) {
  local.paths[key] = target;
  keep();
}
function rename(s, key, name) {
  const n = str(plain(name), 80);
  if (!n || !s.known[key] || !key.startsWith('own:')) throw new Error('Give the game a name.');
  const { a, ...x } = s.known[key];
  s.known[key] = { ...x, n };
}
function remove(s, key) {
  if (!key.startsWith('own:')) throw new Error('Only games you added can be removed.');
  delete s.known[key];
  delete local.paths[key];
  keep();
}

// ---- starting things ----
const open = (exe, args) =>
  new Promise((res, rej) => {
    const p = spawn(exe, args, { cwd: path.dirname(exe), detached: true, stdio: 'ignore' });
    p.once('error', rej);
    p.once('spawn', () => {
      p.unref();
      res(true);
    });
  });
const openApp = app => open(path.join(process.env.SystemRoot || 'C:\\Windows', 'explorer.exe'), ['shell:AppsFolder\\' + app]);
// link opens a web address or launcher link, file opens a program the way Explorer does, which also asks for permission if it must.
async function play(key, { link, file }) {
  const p = local.paths[key],
    r = key.startsWith('own:') ? p && { exe: p.exe, args: [] } : runs.get(raw(key));
  if (!r || (r.exe && !fs.existsSync(r.exe))) throw new Error('This game isn’t on this PC any more. Press Rescan in Settings.');
  if (r.url) return link(r.url);
  if (r.app) return openApp(r.app);
  if (!r.exe) return service(key.split(':')[0], { link });
  try {
    return await open(r.exe, r.args);
  } catch (e) {
    if (e.code !== 'EACCES' || r.args.length) throw new Error('Windows couldn’t start this game.');
    return file(r.exe);
  }
}
// Opens a launcher, or the page to get it from.
function service(id, { link }) {
  const s = Object.hasOwn(SERVICES, id) && SERVICES[id],
    x = now.services.find(v => v.id === id);
  if (!s?.get) throw new Error('That service isn’t available.');
  if (x?.client) return open(x.client, []);
  if (x?.app) return openApp(x.app);
  return link(s.get);
}
const nameOf = key => runs.get(raw(key))?.via || SERVICES[key.split(':')[0]]?.name || 'its launcher';
const services = () => now.services.map(({ id, found }) => ({ id, found }));

module.exports = {
  SERVICES,
  isOther,
  parse,
  find,
  start,
  scan,
  tidy,
  alias,
  mark,
  games,
  tick,
  settle,
  findPictures,
  add,
  locate,
  rename,
  remove,
  play,
  service,
  nameOf,
  services,
};
