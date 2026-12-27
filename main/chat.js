// Steam Chat inside Gaming Center, in the app's window or in the in-game overlay. Steam has no chat for other apps to use, so this
// shows Steam's own web chat in a panel. The player signs in on Steam's page, and nothing here reads the page, the messages or the password.
const { app, BrowserWindow, Menu, WebContentsView, session, shell } = require('electron');

// Only while working on the app: a pretend chat page to test with.
const HOME = (!app.isPackaged && process.env.GC_CHAT) || 'https://steamcommunity.com/chat/';
const ORIGIN = new URL(HOME).origin;
const SIGN_IN = 'https://login.steampowered.com';
// How long the panel stays ready after leaving the page. Then it closes, to give the memory back.
const KEEP = 10 * 60000;

// Where each window keeps space for the panel. The overlay goes first.
const at = { win: null, over: null };
let win = null,
  view = null,
  tell = () => {},
  watch = () => {},
  over = null, // the overlay's window, while it shows the chat
  holder = null, // the window the panel is in now
  want = null,
  ready = false,
  poll = null,
  closing = null,
  strays = 0,
  state = { state: 'off', host: '' };

const parse = u => {
  try {
    return new URL(u);
  } catch {
    return null;
  }
};
function set(name) {
  const host = parse(view?.webContents.getURL())?.host || '';
  if (state.state === name && state.host === host) return;
  state = { state: name, host };
  tell(state);
}
// What the panel itself may show: the chat and Steam's sign-in. Everything else opens in the normal browser.
const inside = u => {
  const x = parse(u);
  return !!x && (x.origin === SIGN_IN || (x.origin === ORIGIN && /^\/(chat|login)(\/|$)/.test(x.pathname)));
};
function outside(u) {
  const x = parse(u);
  if (x?.protocol === 'https:') shell.openExternal(x.href).catch(() => {});
}
function guard(c) {
  c.on('will-navigate', e => {
    // Steam may pass through its other pages while signing in. arrived() goes on to the chat from there.
    if (inside(e.url) || (state.state === 'signin' && parse(e.url)?.origin === ORIGIN)) return;
    e.preventDefault();
    outside(e.url);
  });
  // Steam's chat opens a few of its own small windows, such as its settings. Those start out blank.
  c.setWindowOpenHandler(({ url }) => {
    if (url === 'about:blank' || url === '')
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          parent: holder || win,
          autoHideMenuBar: true,
          backgroundColor: '#171d25',
          webPreferences: { sandbox: true },
        },
      };
    outside(url);
    return { action: 'deny' };
  });
  c.on('did-create-window', w => {
    w.setMenu(null);
    guard(w.webContents);
  });
  c.on('context-menu', (e, p) => {
    const words = p.misspelledWord ? p.dictionarySuggestions.slice(0, 4) : [];
    const items = [
      ...words.map(t => ({ label: t.replace(/&/g, '&&'), click: () => c.replaceMisspelling(t) })),
      ...(words.length ? [{ type: 'separator' }] : []),
      ...(p.isEditable ? [{ role: 'cut' }] : []),
      ...(p.isEditable || p.selectionText ? [{ role: 'copy' }] : []),
      ...(p.isEditable ? [{ role: 'paste' }] : []),
    ];
    if (items.length) Menu.buildFromTemplate(items).popup({ window: BrowserWindow.fromWebContents(c) || holder || win });
  });
}

function open() {
  const s = session.fromPartition('persist:steam');
  // Steam's page gets to write to the clipboard when Copy is pressed, and nothing else: no camera, microphone or location.
  const allowed = p => p === 'clipboard-sanitized-write';
  s.setPermissionRequestHandler((c, p, done) => done(allowed(p)));
  s.setPermissionCheckHandler((c, p) => allowed(p));
  view = new WebContentsView({
    webPreferences: { session: s, sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: true },
  });
  view.setBackgroundColor('#171d25');
  view.setBorderRadius(12);
  view.setVisible(false);
  const c = view.webContents;
  guard(c);
  watch(c);
  c.on('did-start-navigation', e => {
    if (e.isMainFrame && !e.isSameDocument) ready = false;
  });
  c.on('did-navigate', arrived);
  c.on('did-navigate-in-page', (e, u, main) => {
    if (main && !ready) arrived();
  });
  c.on('did-fail-load', (e, code, text, u, main) => {
    if (main && code !== -3) failed();
  });
  c.on('render-process-gone', failed);
  load();
}
function load() {
  ready = false;
  clearInterval(poll);
  set('loading');
  show();
  view.webContents.loadURL(HOME).catch(() => {});
}
function failed() {
  clearInterval(poll);
  ready = false;
  set('error');
  show();
}
function arrived() {
  const c = view?.webContents,
    u = parse(c?.getURL());
  if (!u || state.state === 'error') return;
  clearInterval(poll);
  if (u.origin === SIGN_IN || (u.origin === ORIGIN && u.pathname.startsWith('/login'))) set('signin');
  else if (u.origin !== ORIGIN || !u.pathname.startsWith('/chat')) {
    // Signed in, but Steam ended up on another page. If it keeps doing that, show that page.
    if (++strays < 3) return load();
    set('signin');
  } else {
    set('loading');
    // Steam's page says when it is ready to open a conversation.
    let n = 0;
    poll = setInterval(async () => {
      const ok = await c.executeJavaScript('!!window.g_FriendsUIApp?.ready_to_render').catch(() => false);
      if (view?.webContents !== c || ready || state.state !== 'loading' || (!ok && ++n < 90)) return;
      clearInterval(poll);
      ready = ok;
      strays = 0;
      set('on');
      show();
      talk();
    }, 400);
  }
  show();
}
// The same message Steam's own website sends its chat when Message is pressed on a profile.
function talk() {
  if (!ready || !want) return;
  const m = JSON.stringify({ command: 'ShowFriendChatDialog', steamid: want });
  want = null;
  view.webContents.executeJavaScript(`window.postMessage(${m}, location.origin)`).catch(() => {});
}
function show() {
  if (!view) return;
  const w = at.over && over ? over : win,
    box = w === win ? at.win : at.over;
  if (holder !== w) {
    if (holder && !holder.isDestroyed()) holder.contentView.removeChildView(view);
    w.contentView.addChildView(view);
    holder = w;
  }
  if (box) view.setBounds(box);
  view.setVisible(!!box && state.state !== 'error' && state.state !== 'off');
}
function close() {
  clearInterval(poll);
  clearTimeout(closing);
  const v = view;
  view = null;
  ready = false;
  if (v) {
    if (holder && !holder.isDestroyed()) holder.contentView.removeChildView(v);
    holder = null;
    v.webContents.close();
  }
  set('off');
}

module.exports = {
  start(w, changed) {
    win = w;
    tell = changed;
    win.on('closed', () => {
      win = view = holder = null;
      clearInterval(poll);
      clearTimeout(closing);
    });
  },
  current: () => state,
  // The overlay wants to know when Esc is pressed in here.
  keys(fn) {
    watch = fn;
  },
  // Puts the panel over the space the page keeps for it. id: whose conversation to open, if any.
  // w: the overlay's window, if the space is there.
  place(box, id, w) {
    clearTimeout(closing);
    if (id) want = id;
    const n = v => Math.max(0, Math.round(+v) || 0);
    if (w) over = w;
    at[w ? 'over' : 'win'] = { x: n(box?.x), y: n(box?.y), width: n(box?.width), height: n(box?.height) };
    if (!view) open();
    show();
    if (id) {
      talk();
      view.webContents.focus();
    }
    return state;
  },
  hide(leaving, inGame) {
    const had = at[inGame ? 'over' : 'win'];
    at[inGame ? 'over' : 'win'] = null;
    show();
    clearTimeout(closing);
    if (view && leaving && !at.win && !at.over) closing = setTimeout(close, KEEP);
    if (win && view && had && !inGame && win.isFocused()) win.webContents.focus();
    return true;
  },
  // The overlay's window is about to go.
  left() {
    at.over = null;
    show();
    over = null;
  },
  reload() {
    strays = 0;
    if (view) load();
    return true;
  },
  async signOut() {
    close();
    const s = session.fromPartition('persist:steam');
    await s.clearStorageData();
    await s.clearCache();
    return true;
  },
};
