// The in-game overlay: a see-through window of this app that opens above the game when its keys are pressed. It never touches the
// game: nothing is loaded into it and nothing is read from it. The keys only belong to Gaming Center while a game is running.
const { BrowserWindow, WebContentsView, globalShortcut, screen, session, shell } = require('electron');
const { execFile } = require('child_process');
const path = require('path');
const chat = require('./chat');
const keys = require('./keys');

const KEYS = ['Shift+Tab', 'Shift+F1', 'Shift+F2', 'Ctrl+Shift+G', 'Ctrl+Shift+Space'];
const PAGE = 'gc://app/ingame.html';
const LEVEL = 'screen-saver'; // above games that fill the screen
const HINT = { width: 380, height: 92, after: 6000, stays: 6500 };
// How long a web page stays ready after closing the overlay, unless it is playing something.
const KEEP = 10 * 60000;

let h = null,
  lay = null,
  hint = null,
  hintTimer = null,
  bound = '',
  busy = false,
  tab = 'friends', // what was open last
  note = null, // the last thing typed, in case the overlay closes before it is saved
  pressed = 0,
  letGo = true, // the keys were let go since the last time
  repeat = 650;
const since = new Map(); // running games, the last one started at the end

const on = () => h.settings().overlay !== false && h.ready();
const current = () => [...since.keys()].reverse().find(k => h.game(k)) || null;
// Steam's own overlay already uses Shift+Tab in Steam games.
const keysFor = k => {
  const s = h.settings();
  return k.startsWith('steam:') ? s.overlaySteam || 'Shift+F1' : s.overlayKeys || 'Shift+Tab';
};
const alive = w => !!w && !w.isDestroyed();
const isOpen = () => alive(lay) && lay.isVisible();
const send = (ch, d) => alive(lay) && lay.webContents.send(ch, d);

function take(keys, fn) {
  try {
    return globalShortcut.register(keys, fn);
  } catch {
    return false;
  }
}
// Windows sends the keys again and again while they are held down. Only the first one counts.
function press() {
  const now = Date.now(),
    held = !letGo || now - pressed < (keys.down(bound) ? 200 : repeat);
  pressed = now;
  letGo = !keys.down(bound);
  if (!held) isOpen() ? close() : open();
}
// Esc goes back to the game, also from the chat or a web page. It waits until the key is let go, so the game doesn't get it.
function escape(c) {
  let down = false;
  c.on('before-input-event', (e, i) => {
    if (i.type === 'keyUp') pressed = 0; // the keys were let go
    if (i.key !== 'Escape' || i.isComposing || !isOpen()) return;
    e.preventDefault();
    if (i.type === 'keyDown') down = true;
    else if (down) {
      down = false;
      setImmediate(close);
    }
  });
}
// Takes the keys while a game is running, and gives them back while the app's own window is used.
function bind() {
  if (!h) return;
  const k = on() && current(),
    want = k && (isOpen() || !h.focused()) ? keysFor(k) : '';
  if (want === bound) return;
  if (bound) globalShortcut.unregister(bound);
  bound = want && take(want, press) ? want : '';
  keys.watch(bound, press, () => (letGo = true));
}
// Whether these keys are free on this PC.
function free(keys) {
  if (!KEYS.includes(keys)) return false;
  if (keys === bound) return true;
  if (!take(keys, () => {})) return false;
  globalShortcut.unregister(keys);
  return true;
}

function state() {
  const k = current();
  return {
    open: isOpen(),
    tab,
    game: k && h.game(k),
    since: since.get(k) || 0,
    keys: k ? keysFor(k) : '',
    web: web.state(),
    chat: chat.current(),
    ...h.state(k),
  };
}

// The screen the game is on: the one with the mouse on it.
const display = () => screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
const look = (page, more) => ({
  show: false,
  frame: false,
  transparent: true,
  hasShadow: false,
  resizable: false,
  movable: false,
  maximizable: false,
  fullscreenable: false,
  skipTaskbar: true,
  title: 'Gaming Center overlay',
  webPreferences: {
    preload: path.join(__dirname, 'preload.js'),
    contextIsolation: true,
    sandbox: true,
    nodeIntegration: false,
    spellcheck: false,
  },
  ...more,
});
function lock(w) {
  w.setMenu(null);
  w.setAlwaysOnTop(true, LEVEL);
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  w.webContents.on('will-navigate', e => e.preventDefault());
}
// The window for the next time, ready but not shown.
function prepare() {
  const w = (lay = new BrowserWindow(look(PAGE, display().bounds)));
  lock(w);
  escape(w.webContents);
  // Going to another window, with Alt+Tab for example, closes it.
  w.on('blur', () =>
    setTimeout(() => {
      if (lay === w && isOpen() && !BrowserWindow.getFocusedWindow()) close();
    }, 250),
  );
  w.ready = w.loadURL(PAGE).then(
    () => true,
    () => false,
  );
  return w;
}
async function open() {
  if (busy || isOpen() || !current() || !on()) return;
  busy = true;
  try {
    dropHint();
    const w = alive(lay) ? lay : prepare();
    if (!(await w.ready) || lay !== w || !alive(w) || !current()) return;
    const { bounds } = display();
    w.setBounds(bounds);
    w.setAlwaysOnTop(true, LEVEL);
    w.show();
    w.setBounds(bounds);
    w.focus();
    w.webContents.focus();
    send('over', state());
    bind();
  } catch {
    shut();
  } finally {
    busy = false;
  }
}
// Hiding a window isn't enough: Windows would leave the keyboard with it. So it is taken away completely, and a new one is made ready.
function close() {
  if (!isOpen()) return;
  drop();
  bind();
  h.closed();
  setTimeout(() => {
    if (!alive(lay) && current() && on()) prepare();
  }, 600);
}
// Takes the window away. The chat and the web page are kept for the next time.
function drop() {
  const w = lay;
  lay = null;
  if (!alive(w)) return;
  chat.hide(true, true);
  chat.left();
  web.leave(w);
  w.destroy();
  if (note) h.note(...note);
  note = null;
}
// The game has ended, so the memory is given back.
function shut() {
  dropHint();
  const was = isOpen();
  drop();
  web.end();
  if (was) h.closed();
}

// The app's own window is gone, so nothing may stay behind.
function end() {
  dropHint();
  if (bound) globalShortcut.unregister(bound);
  bound = '';
  keys.watch('');
  since.clear();
  drop();
  web.end();
}

// ---- "press these keys", once per game ----
function dropHint() {
  clearTimeout(hintTimer);
  if (alive(hint)) hint.destroy();
  hint = null;
}
function plan() {
  clearTimeout(hintTimer);
  hintTimer = setTimeout(async () => {
    if (!bound || isOpen() || h.settings().overlayHint === false) return;
    const { workArea: a } = display(),
      at = { x: a.x + a.width - HINT.width - 16, y: a.y + a.height - HINT.height - 16, width: HINT.width, height: HINT.height };
    const w = (hint = new BrowserWindow(look(PAGE, { ...at, focusable: false })));
    lock(w);
    w.setIgnoreMouseEvents(true);
    await w.loadURL(PAGE + '?hint').catch(() => {});
    if (!alive(w) || hint !== w) return;
    w.showInactive();
    hintTimer = setTimeout(dropHint, HINT.stays);
  }, HINT.after);
}

// ---- the web page inside it ----
const web = (() => {
  let view = null,
    away = null,
    holder = null, // the window it is in
    box = null;
  const parse = u => {
    try {
      const x = new URL(u);
      return /^https?:$/.test(x.protocol) ? x : null;
    } catch {
      return null;
    }
  };
  const state = () => {
    const c = view?.webContents;
    return c && c.getURL()
      ? {
          url: c.getURL(),
          title: c.getTitle(),
          busy: c.isLoading(),
          back: c.navigationHistory.canGoBack(),
          fwd: c.navigationHistory.canGoForward(),
        }
      : { url: '' };
  };
  const tell = () => send('web', state());
  // An address, or words to search for.
  const address = t => {
    const s = String(t || '')
      .trim()
      .slice(0, 2000);
    if (!s) return null;
    if (/^https?:\/\//i.test(s)) return parse(s)?.href;
    if (/^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(s)) return parse('https://' + s)?.href;
    return 'https://www.google.com/search?q=' + encodeURIComponent(s);
  };
  let guarded = false;
  function make() {
    const s = session.fromPartition('persist:ingame-web');
    if (!guarded) {
      guarded = true;
      // Pages can't use the camera, microphone, location or anything else, and can't download files.
      const allowed = p => p === 'clipboard-sanitized-write';
      s.setPermissionRequestHandler((c, p, done) => done(allowed(p)));
      s.setPermissionCheckHandler((c, p) => allowed(p));
      s.on('will-download', e => e.preventDefault());
      // Sites see a normal browser, not which app this is.
      s.setUserAgent(
        `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome.split('.')[0]}.0.0.0 Safari/537.36`,
      );
    }
    view = new WebContentsView({ webPreferences: { session: s, sandbox: true, contextIsolation: true, nodeIntegration: false } });
    view.setBackgroundColor('#ffffff');
    view.setBorderRadius(12);
    const c = view.webContents;
    escape(c);
    const stay = e => {
      if (!parse(e.url)) e.preventDefault();
    };
    c.on('will-navigate', stay);
    c.on('will-redirect', stay);
    c.setWindowOpenHandler(({ url }) => {
      if (parse(url)) c.loadURL(url).catch(() => {});
      return { action: 'deny' };
    });
    for (const e of ['did-navigate', 'did-navigate-in-page', 'page-title-updated', 'did-start-loading', 'did-stop-loading']) c.on(e, tell);
  }
  function end() {
    clearTimeout(away);
    const v = view;
    view = null;
    box = null;
    if (!v) return;
    if (alive(holder)) holder.contentView.removeChildView(v);
    holder = null;
    v.webContents.close();
    tell();
  }
  return {
    state,
    end,
    // The window goes away, the page stays.
    leave(w) {
      this.hide();
      if (view && holder === w) w.contentView.removeChildView(view);
      holder = null;
    },
    go(what, text) {
      const c = view?.webContents;
      if (what === 'to') {
        const u = address(text);
        if (!u || !alive(lay)) return state();
        if (!view) make();
        if (box) this.place(box);
        view.webContents.loadURL(u).catch(() => {});
      } else if (what === 'home') end();
      else if (!c) return state();
      else if (what === 'back') c.navigationHistory.goBack();
      else if (what === 'fwd') c.navigationHistory.goForward();
      else if (what === 'reload') c.reload();
      else if (what === 'out' && parse(c.getURL())) shell.openExternal(c.getURL()).catch(() => {});
      return state();
    },
    place(b) {
      clearTimeout(away);
      box = b;
      if (!view || !alive(lay)) return;
      if (holder !== lay) {
        lay.contentView.addChildView(view);
        holder = lay;
      }
      const n = v => Math.max(0, Math.round(+v) || 0);
      view.setBounds({ x: n(b?.x), y: n(b?.y), width: n(b?.width), height: n(b?.height) });
      view.setVisible(true);
    },
    hide() {
      box = null;
      if (!view) return;
      view.setVisible(false);
      clearTimeout(away);
      const later = () => {
        if (view?.webContents.isCurrentlyAudible()) away = setTimeout(later, KEEP);
        else end();
      };
      away = setTimeout(later, KEEP);
    },
  };
})();

module.exports = {
  KEYS,
  start(hooks) {
    h = hooks;
    chat.keys(escape);
    // How long Windows waits before it repeats a held key: 0 to 3, each a quarter of a second more.
    execFile('reg.exe', ['query', 'HKCU\\Control Panel\\Keyboard', '/v', 'KeyboardDelay'], { windowsHide: true }, (e, t) => {
      const n = /REG_SZ\s+([0-3])/.exec(t || '');
      if (n) repeat = (+n[1] + 1) * 250 + 150;
    });
  },
  setTab(t) {
    if (['friends', 'chat', 'web'].includes(t)) tab = t;
  },
  setNote(k, t) {
    if (typeof t === 'string' && h.game(k)) note = [k, t];
  },
  bind,
  free,
  state,
  send,
  close,
  isOpen,
  end,
  web,
  window: () => lay,
  // Which games are running now.
  running(keys) {
    const had = current();
    for (const k of [...since.keys()]) if (!keys.includes(k)) since.delete(k);
    for (const k of keys) if (!since.has(k)) since.set(k, Date.now());
    const k = current();
    if (!k) shut();
    bind();
    if (k && k !== had) plan();
    if (k && isOpen()) send('over', state());
  },
};
