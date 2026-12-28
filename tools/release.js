// Prepares an update for posting.  node tools/release.js <built exe> <built installer> <output folder>
// What's new comes from main/changes.json, so every version ends up in the app's change log.
// Writes Rovex-Setup.exe and Rovex.exe for people, the same two files under the app's first name (older versions look for those), and latest.json, signed with the private key kept in %USERPROFILE%\.gaming-center (never share or upload that key).
const fs = require('fs'),
  path = require('path'),
  crypto = require('crypto'),
  os = require('os');
const pkg = require('../package.json');
const [, , exe, setup, out] = process.argv;
const KEY = path.join(os.homedir(), '.gaming-center', 'update-key.pem');
if (exe === 'make-key') {
  if (fs.existsSync(KEY)) {
    console.log('A key already exists, so it was kept.');
  } else {
    const { privateKey } = crypto.generateKeyPairSync('ed25519');
    fs.mkdirSync(path.dirname(KEY), { recursive: true });
    fs.writeFileSync(KEY, privateKey.export({ type: 'pkcs8', format: 'pem' }), { flag: 'wx' });
  }
  const pub = crypto.createPublicKey(fs.readFileSync(KEY)).export({ type: 'spki', format: 'der' }).toString('base64');
  const f = path.join(__dirname, '..', 'package.json');
  pkg.updates = { ...pkg.updates, key: pub };
  fs.writeFileSync(f, JSON.stringify(pkg, null, 2) + '\n');
  console.log('public key saved in package.json');
  return;
}
if (exe === 'make-creator') {
  // Signs the Steam account that is signed in right now, so this PC shows the Creator tag.
  const steam = require('../main/steam'),
    creator = require('../main/creator');
  steam
    .activeUser()
    .then(a => {
      if (!a) throw new Error('Sign in to Steam first.');
      const id = String(BigInt(a) + 76561197960265728n);
      fs.writeFileSync(
        creator.file(),
        JSON.stringify({ sig: crypto.sign(null, creator.signedPart(id), fs.readFileSync(KEY)).toString('base64') }),
      );
      console.log('creator file saved, works: ' + creator.isCreator(id));
    })
    .catch(e => {
      console.error(e.message);
      process.exitCode = 1;
    });
  return;
}
const log = require('../main/changes.json')[0],
  now = new Date(),
  today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(x => String(x).padStart(2, '0')).join('-');
if (log.version !== pkg.version || log.date !== today || !log.changes.length) {
  console.error(`Add version ${pkg.version} with today's date (${today}) to the top of main/changes.json first, then build again.`);
  process.exit(1);
}
const b = fs.readFileSync(exe),
  i = fs.readFileSync(setup);
const sha = x => crypto.createHash('sha256').update(x).digest('hex');
const n = {
  version: pkg.version,
  sha256: sha(b),
  size: b.length,
  notes: log.changes.join('\n').slice(0, 2000),
};
n.sig = crypto
  .sign(null, Buffer.from(JSON.stringify(['gaming-center-update', n.version, n.sha256, n.size, n.notes])), fs.readFileSync(KEY))
  .toString('base64');
// Versions before 1.15.0 only know the part above.
n.setup = { sha256: sha(i), size: i.length };
n.setup.sig = crypto
  .sign(null, Buffer.from(JSON.stringify(['gaming-center-setup', n.version, n.setup.sha256, n.setup.size])), fs.readFileSync(KEY))
  .toString('base64');
fs.mkdirSync(out, { recursive: true });
for (const name of ['Rovex', 'Gaming-Center']) {
  fs.writeFileSync(path.join(out, name + '.exe'), b);
  fs.writeFileSync(path.join(out, name + '-Setup.exe'), i);
}
fs.writeFileSync(path.join(out, 'latest.json'), JSON.stringify(n, null, 2));
console.log(`version ${n.version} ready to post, ${(n.size / 1e6).toFixed(0)} MB`);
