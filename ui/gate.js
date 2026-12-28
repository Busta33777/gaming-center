// The Rovex account: the page in front of the app until somebody is signed in, and the Account section in Settings.
import * as art from './art.js';
import { esc, n0, plural, ic } from './look.js';

const $ = (s, r = document) => r.querySelector(s);
const gc = window.gc;
let A = { state: 'wait', here: {} }, // what main/account.js says
  mode = '', // new, in, forgot or code. Empty: whatever fits this PC
  code = '', // a new recovery code, until the person says it is saved
  codeName = '',
  err = '',
  busy = false,
  was = '',
  hooks = {};

const PASS = 'minlength="8" maxlength="200" required';
const field = (id, label, extra = '', hint = '') =>
  `<label class="gf" for="${id}"><span>${label}</span><input id="${id}" name="${id}" spellcheck="false" autocapitalize="off" ${extra}>${hint ? `<small>${hint}</small>` : ''}</label>`;
const secret = (id, label, auto, extra = PASS, hint = '') =>
  `<label class="gf" for="${id}"><span>${label}</span><span class="gp"><input id="${id}" name="${id}" type="password" autocomplete="${auto}" ${extra}><button type="button" class="lnk" data-gate="show" data-for="${id}" aria-label="Show ${label.toLowerCase()}">Show</button></span>${hint ? `<small>${hint}</small>` : ''}</label>`;
const mail = (value = '') =>
  field('gmail', 'Email', `type="email" maxlength="254" autocomplete="email" required value="${esc(value)}"`, 'Only the person who runs Rovex can see it');
const news = on =>
  `<label class="gcheck"><input type="checkbox" id="gnews" ${on ? 'checked' : ''}><span>Email me monthly updates about Rovex</span></label>`;
const problem = () => {
  const e = err || A.error;
  return e ? `<p class="fr-note" role="alert">${esc(e)}</p>` : '';
};
const submit = t => `<button class="btn pri big" ${busy ? 'disabled' : ''}>${busy ? 'One moment' : t}</button>`;
const link = (act, t) => `<button type="button" class="lnk" data-gate="${act}">${t}</button>`;
const head = (t, d) => `<h1>${t}</h1><p class="mut">${d}</p>`;
const steps = n =>
  `<ol class="gsteps" aria-label="Step ${n} of 3">${['Account', 'Steam', 'Epic Games'].map((t, i) => `<li class="${i + 1 < n ? 'done' : i + 1 === n ? 'on' : ''}" ${i + 1 === n ? 'aria-current="step"' : ''}><i>${i + 1 < n ? '✓' : i + 1}</i>${t}</li>`).join('')}</ol>`;
const waiting = `<div class="gwait"><p><b>Finish in your browser.</b> Steam’s sign-in page is open there. This page changes by itself when you’re done.</p></div><div class="gacts"><button class="btn" data-gate="cancel">Cancel</button></div>`;

const views = {
  new: () => `${steps(1)}${head('Create your account', 'One account for all your PCs. Your level, cards, gems and profile come with it.')}
    ${A.loose ? `<p class="gkeep">${ic('cards')}<span>Your progress is still here: <b>level ${n0(A.here.level)}</b> and <b>${plural(A.here.cards, 'card')}</b>. It goes into your new account.</span></p>` : ''}
    ${problem()}<form data-form="new">${field('gname', 'Username', 'maxlength="20" autocomplete="username" required autofocus', '3 to 20 letters, numbers, dashes or underscores')}${mail()}${secret('gpass', 'Password', 'new-password', PASS, 'At least 8 characters')}${secret('gpass2', 'Password again', 'new-password')}${news(false)}${submit('Create account')}</form>
    <p class="gswap">Already made one on another PC? ${link('in', 'Sign in')}</p>`,
  in: () => `${steps(1)}${head('Sign in', 'Use your Rovex username and password.')}
    ${problem()}<form data-form="in">${field('gname', 'Username', 'maxlength="20" autocomplete="username" required autofocus')}${secret('gpass', 'Password', 'current-password', 'maxlength="200" required')}${submit('Sign in')}</form>
    <p class="gswap">${link('forgot', 'Forgot your password?')}</p><p class="gswap">New here? ${link('new', 'Create an account')}</p>`,
  mail: () =>
    `${head('Add your email', 'Every Rovex account needs an email address now. It’s still the same account, with your level, cards, gems and profile.')}${problem()}<form data-form="mail">${mail()}${news(false)}${submit('Continue')}</form>${other()}`,
  forgot: () =>
    A.wait
      ? head('Prove it’s you', 'Sign in on Steam’s own page with the Steam account you linked.') + waiting
      : A.proven
        ? `${head('Pick a new password', `Steam confirmed it’s you. Your username is <b>${esc(A.proven)}</b>.`)}${problem()}<form data-form="reset">${secret('gpass', 'New password', 'new-password', PASS + ' autofocus', 'At least 8 characters')}${secret('gpass2', 'New password again', 'new-password')}${submit('Save and sign in')}</form><p class="gswap">${link('back', 'Back')}</p>`
        : `${head('Get back in', 'Use the Steam account you linked, or the recovery code you saved.')}${problem()}<div class="gacts col"><button class="btn pri big" data-gate="prove">Use my Steam account</button><button class="btn big" data-gate="code">Use my recovery code</button></div><p class="gswap">${link('back', 'Back')}</p>`,
  code: () =>
    `${head('Use your recovery code', 'It has 20 letters and numbers. You got it when you made your account.')}${problem()}<form data-form="reset">${field('gname', 'Username', 'maxlength="20" autocomplete="username" required autofocus')}${field('gcode', 'Recovery code', 'maxlength="40" autocomplete="off" required placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"')}${secret('gpass', 'New password', 'new-password', PASS, 'At least 8 characters')}${secret('gpass2', 'New password again', 'new-password')}${submit('Save and sign in')}</form><p class="gswap">${link('forgot', 'Back')}</p>`,
  steam: () => {
    const h = A.here;
    if (A.wait) return steps(2) + head('Link your Steam account', '') + waiting;
    return `${steps(2)}${head('Link your Steam account', 'Steam’s own sign-in page opens in your browser. Rovex never sees your Steam password.')}${problem()}
      ${h.steam ? `<p class="gkeep">${ic('user')}<span>Steam on this PC is signed in${h.steamName ? ` as <b>${esc(h.steamName)}</b>` : ''}. Use that account.</span></p>` : '<p class="gkeep"><span>No Steam account was found on this PC. If you have one, install Steam and sign in first.</span></p>'}
      <div class="gacts col"><button class="btn pri big" data-gate="steam">Sign in through Steam</button>${h.steam ? '' : `<button class="btn" data-gate="nosteam">I don’t have Steam</button>`}</div>
      <p class="gsmall">Your profile can then be visited by anyone signed in to Rovex: your name, level, badges, best cards and showcases. You can turn that off in Settings.</p>${other()}`;
  },
  epic: () => {
    const h = A.here;
    return `${steps(3)}${head('Link your Epic Games account', 'This links the account that is signed in to the Epic Games Launcher on this PC. Rovex never asks for your Epic password.')}${problem()}
      ${h.epic ? `<p class="gkeep">${ic('lib')}<span>Found your Epic Games account, with <b>${plural(h.epicGames, 'game')}</b>.</span></p>` : '<p class="gkeep"><span>No Epic Games account was found on this PC. If you have one, open the Epic Games Launcher, sign in and look at your library once.</span></p>'}
      <div class="gacts col"><button class="btn pri big" data-gate="epic" ${busy ? 'disabled' : ''}>${h.epic ? 'Link this account' : 'Look again'}</button>${h.epic ? '' : `<button class="btn" data-gate="noepic">I don’t have Epic Games</button>`}</div>${other()}`;
  },
  sync: () =>
    A.busy || !A.error
      ? `${head('Getting your progress', 'Your level, cards, gems and profile are on their way.')}<div class="gspin" role="status" aria-label="Loading"></div>`
      : `${head('Almost there', 'Your progress couldn’t be loaded yet.')}${problem()}<div class="gacts"><button class="btn pri" data-gate="retry">Try again</button></div>${other()}`,
  saved: () =>
    `${head('Save your recovery code', 'If you ever forget your password, this code gets you back in. Nobody can look it up for you, so keep it somewhere safe.')}<p class="gcode sel-t" aria-label="Recovery code">${esc(code)}</p><div class="gacts"><button class="btn" data-gate="copy">Copy</button><button class="btn" data-gate="file">Save as a file</button></div><label class="gcheck"><input type="checkbox" id="gsaved"><span>I saved my recovery code</span></label><button class="btn pri big" data-gate="next" disabled>Continue</button>`,
};
const other = () => `<p class="gswap">Signed in as <b>${esc(A.name)}</b>. ${link('out', 'Use a different account')}</p>`;

function which() {
  if (code) return 'saved';
  if (A.state === 'mail') return 'mail';
  if (A.state === 'link') return !A.steam && !A.noSteam ? 'steam' : 'epic';
  if (A.state === 'sync') return 'sync';
  return mode || (A.loose ? 'new' : 'in');
}
const open = () => !!code || ['out', 'mail', 'link', 'sync'].includes(A.state);
// Keeps what is typed when the same page is drawn again.
function draw() {
  const g = $('#gate');
  if (!open()) {
    g.hidden = true;
    g.innerHTML = '';
    document.body.classList.remove('gated');
    was = '';
    return;
  }
  const v = which(),
    typed = v === was ? [...g.querySelectorAll('input')].map(i => [i.id, i.value, i.type, i.checked]) : [],
    at = v === was ? document.activeElement?.id : '';
  g.hidden = false;
  document.body.classList.add('gated');
  g.innerHTML = `<div class="gdrag"></div><section class="gbox" aria-live="polite"><div class="gbrand">${art.logo(58, 'gt')}${art.NAME}</div>${views[v]()}<div id="gupd">${hooks.update()}</div></section>`;
  for (const [id, value, type, checked] of typed) {
    const i = id && $('#' + id, g);
    if (!i) continue;
    i.value = value;
    if (i.type !== 'checkbox') i.type = type;
    i.checked = checked;
  }
  const n = $('[data-gate="next"]', g);
  if (n) n.disabled = !$('#gsaved', g).checked;
  if (v !== was) ($('[autofocus]', g) || $('.btn.pri', g))?.focus();
  else if (at) $('#' + at, g)?.focus();
  was = v;
}
async function run(f) {
  if (busy) return;
  busy = true;
  err = '';
  draw();
  try {
    await f();
  } catch (e) {
    err = e.message;
  }
  busy = false;
  draw();
}
const val = id => $('#' + id)?.value || '';
function twice() {
  if (val('gpass') !== val('gpass2')) throw new Error('The two passwords aren’t the same.');
  return val('gpass');
}
const forms = {
  new: () => {
    const [name, pass] = [val('gname').trim(), twice()];
    return gc.call('accountNew', name, pass, val('gmail'), $('#gnews').checked).then(c => {
      code = c;
      codeName = name;
    });
  },
  in: () => gc.call('accountIn', val('gname'), val('gpass')),
  mail: () => gc.call('accountEmail', val('gmail'), $('#gnews').checked),
  reset: () => {
    const [name, c, pass] = [A.proven || val('gname').trim(), val('gcode'), twice()];
    return gc.call('accountReset', name, c, pass).then(x => {
      code = x;
      codeName = name;
      mode = '';
    });
  },
};
const to = m => () => {
  mode = m;
  err = '';
  A.error = '';
  draw();
};
const acts = {
  new: to('new'),
  in: to('in'),
  forgot: to('forgot'),
  code: to('code'),
  back() {
    gc.call('accountCancel').catch(() => {});
    to('in')();
  },
  show(b) {
    const i = $('#' + b.dataset.for);
    i.type = i.type === 'password' ? 'text' : 'password';
    b.textContent = i.type === 'password' ? 'Show' : 'Hide';
    i.focus();
  },
  prove: () => run(() => gc.call('accountProve')),
  steam: () => run(() => gc.call('accountSteam')),
  nosteam: () => run(() => gc.call('accountNoSteam')),
  epic: () => run(() => gc.call('accountEpic')),
  noepic: () => run(() => gc.call('accountNoEpic')),
  cancel: () => run(() => gc.call('accountCancel')),
  retry: () => run(() => gc.call('accountRetry')),
  out: () =>
    run(async () => {
      await gc.call('accountOut');
      mode = 'in';
    }),
  async copy(b) {
    await navigator.clipboard.writeText(code);
    b.textContent = 'Copied';
  },
  async file(b) {
    if (await gc.call('accountFile', codeName || A.name, code)) b.textContent = 'Saved';
  },
  next() {
    code = '';
    draw();
    if (!open()) hooks.ready();
  },
};

// ---- the Account section in Settings ----
export function section() {
  if (A.state !== 'in') return '';
  const D = hooks.lib(),
    line = (s, t, linked, none, own) =>
      `<div class="lk"><span class="st ${s}">${t}</span><span class="gr">${linked ? (own ? 'Linked' : `Linked, but a different ${t === 'Epic' ? 'Epic Games' : t} account is on this PC. Its games don’t count here`) : none ? 'Not linked' : ''}</span>${linked && own ? '' : `<button class="lnk" data-act="ac${s}" ${A.wait && s === 'steam' ? 'disabled' : ''}>${linked ? 'Link that one instead' : 'Link'}</button>`}</div>`;
  const when = A.trouble
    ? `Not saved online yet. ${esc(A.trouble)}`
    : A.at
      ? `Saved online at ${new Date(A.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}.`
      : 'Checking.';
  return `<section class="panel" id="acsec"><div class="rh"><h2>Account</h2><button class="btn" data-act="acsync">${ic('refresh')}Sync now</button></div>
    <div class="lk"><span class="gr">Signed in as <b>${esc(A.name)}</b>${A.pcs > 1 ? ` on ${plural(A.pcs, 'PC')}` : ''}</span><button class="lnk" data-act="acout">Sign out</button></div>
    <div class="lk"><span class="gr">Email: <b class="sel-t">${esc(A.email)}</b>. Monthly updates are ${A.news ? 'on' : 'off'}</span><button class="lnk" data-act="acemail">Change</button></div>
    ${line('steam', 'Steam', A.steam, A.noSteam, D.steam.own || !A.here.steam)}${line('epic', 'Epic', A.epic, A.noEpic, D.epic.own || !A.here.epic)}
    ${A.wait ? '<p class="mut">Finish in your browser. <button class="lnk" data-act="accancel">Cancel</button></p>' : ''}${A.error ? `<p class="fr-note">${esc(A.error)}</p>` : ''}
    <p class="mut" role="status">${when} Sign in with the same username on another PC to get the same level, cards, gems and profile there.</p>
    <div class="acts"><button class="btn sm" data-act="acpass">Change password</button><button class="btn sm" data-act="accode">New recovery code</button><button class="btn sm" data-act="acdelete">Delete account</button></div></section>`;
}
// The dialogs for it. go() runs when the button is pressed, and what goes wrong in it is shown in the dialog.
function dialog(title, text, fields, button, go) {
  hooks.modal(
    `<form class="gdlg"><h2>${title}</h2><p class="mut">${text}</p><div data-err></div>${fields}<div class="acts mid"><button class="btn pri">${button}</button><button type="button" class="btn" data-act="close">Cancel</button></div></form>`,
  );
  const f = $('#overlay form'),
    b = $('.btn.pri', f);
  f.onsubmit = async e => {
    e.preventDefault();
    b.disabled = true;
    try {
      await go();
    } catch (x) {
      $('[data-err]', f).innerHTML = `<p class="fr-note" role="alert">${esc(x.message)}</p>`;
    }
    b.disabled = false;
  };
}
const show = c => {
  hooks.close();
  code = c;
  codeName = A.name;
  draw();
};
export const actions = {
  acsteam: () => gc.call('accountSteam'),
  acepic: () => gc.call('accountEpic'),
  accancel: () => gc.call('accountCancel'),
  async acsync() {
    const a = await gc.call('accountSync');
    hooks.toast(a.trouble ? esc(a.trouble) : 'Everything is saved online.', a.trouble ? 'bad' : 'good');
  },
  acpass() {
    dialog(
      'Change your password',
      'Your other PCs are signed out, and you get a new recovery code.',
      secret('dold', 'Current password', 'current-password', 'maxlength="200" required autofocus') +
        secret('gpass', 'New password', 'new-password', PASS, 'At least 8 characters') +
        secret('gpass2', 'New password again', 'new-password'),
      'Change password',
      async () => {
        const pass = twice();
        if (pass === val('dold')) throw new Error('That is already your password.');
        show(await gc.call('accountPass', val('dold'), pass));
      },
    );
  },
  acemail() {
    dialog(
      'Change your email',
      'Untick the box to stop the monthly updates.',
      mail(A.email) + news(A.news),
      'Save',
      async () => {
        await gc.call('accountEmail', val('gmail'), $('#gnews').checked);
        hooks.close();
      },
    );
  },
  accode() {
    dialog(
      'Get a new recovery code',
      'The old code stops working.',
      secret('dold', 'Your password', 'current-password', 'maxlength="200" required autofocus'),
      'Get a new code',
      async () => show(await gc.call('accountPass', val('dold'), val('dold'))),
    );
  },
  acout() {
    dialog(
      'Sign out of Rovex?',
      'Your progress is saved online first. You need to sign in again to use Rovex on this PC.',
      '',
      'Sign out',
      async () => {
        await gc.call('accountOut');
        hooks.close();
        mode = 'in';
        draw();
      },
    );
  },
  acdelete() {
    dialog(
      'Delete your account?',
      'This deletes your online progress, your shared profile and the copy for your phone, for all your PCs. It can’t be undone. What is on this PC stays here.',
      secret('dold', 'Your password', 'current-password', 'maxlength="200" required autofocus'),
      'Delete my account',
      async () => {
        await gc.call('accountDelete', val('dold'));
        hooks.close();
        mode = 'new';
        draw();
      },
    );
  },
};

export function got(a) {
  const before = A.state;
  A = a;
  if (a.state !== before) err = '';
  if (a.state !== 'out') mode = '';
  draw();
  if (a.state === 'in' && before !== 'in' && before !== 'wait' && !code) hooks.ready();
}
export const signedIn = () => ['in', 'off'].includes(A.state) && !code;
export const name = () => A.name || '';
export const redraw = draw;
export const kept = () => A.kept;

// hooks: ready() the app can be shown, update() the update button, lib() the libraries, modal(html), close(), toast(html, kind)
export function start(a, h) {
  hooks = h;
  got(a);
  const g = $('#gate');
  g.addEventListener('submit', e => {
    e.preventDefault();
    run(forms[e.target.dataset.form]);
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-gate]');
    if (b && !b.disabled)
      Promise.resolve(acts[b.dataset.gate](b)).catch(x => {
        err = x.message;
        draw();
      });
  });
  g.addEventListener('change', e => {
    if (e.target.id === 'gsaved') $('[data-gate="next"]', g).disabled = !e.target.checked;
  });
  // The app behind it can't be reached with the keyboard.
  document.addEventListener(
    'keydown',
    e => {
      if (g.hidden) return;
      if (e.key !== 'Tab') {
        if (e.ctrlKey && e.key.toLowerCase() === 'k') e.stopPropagation();
        if (e.key === 'F5' || (e.altKey && e.key === 'ArrowLeft')) {
          e.preventDefault();
          e.stopPropagation();
        }
        return;
      }
      const f = [...g.querySelectorAll('button:not([disabled]),input')],
        i = f.indexOf(document.activeElement);
      if (e.shiftKey ? i <= 0 : i === f.length - 1) {
        e.preventDefault();
        e.stopPropagation();
        f[e.shiftKey ? f.length - 1 : 0]?.focus();
      }
    },
    true,
  );
}
