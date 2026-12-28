// Puts the phone app's files together in server/site, ready for the online service:  node tools/phone.js
// It uses the PC app's own artwork, styles and fonts, so both always look the same.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..'),
  SITE = path.join(ROOT, 'server', 'site'),
  APP = path.join(SITE, 'app');
fs.rmSync(SITE, { recursive: true, force: true });
fs.mkdirSync(APP, { recursive: true });
fs.cpSync(path.join(ROOT, 'phone'), APP, { recursive: true });
fs.renameSync(path.join(APP, '_headers'), path.join(SITE, '_headers'));
fs.cpSync(path.join(ROOT, 'ui', 'fonts'), path.join(APP, 'fonts'), { recursive: true });
for (const [from, to] of [
  ['ui/art.js', 'art.js'],
  ['ui/badge.js', 'badge.js'],
  ['ui/look.js', 'look.js'],
  ['ui/edit.js', 'edit.js'],
  ['ui/inspect.js', 'inspect.js'],
  ['ui/intros.js', 'intros.js'],
  ['ui/style.css', 'pc.css'],
])
  fs.copyFileSync(path.join(ROOT, from), path.join(APP, to));

// The saved copy on the phone is replaced whenever any file changes.
const files = fs.readdirSync(APP, { recursive: true, withFileTypes: true }).filter(f => f.isFile());
const list = files.map(f => path.relative(APP, path.join(f.parentPath, f.name)).replace(/\\/g, '/')).sort();
const h = crypto.createHash('sha256');
for (const f of list) h.update(f).update(fs.readFileSync(path.join(APP, f)));
const keep = list.filter(f => !/(^sw\.js|LICENSE\.txt)$/.test(f) && f !== 'index.html');
const sw = path.join(APP, 'sw.js');
fs.writeFileSync(
  sw,
  fs
    .readFileSync(sw, 'utf8')
    .replace("'VERSION'", `'${h.digest('hex').slice(0, 12)}'`)
    .replace('FILES', JSON.stringify(keep)),
);
console.log(`phone app ready, ${list.length} files`);
