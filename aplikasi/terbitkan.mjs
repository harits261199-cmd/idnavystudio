// Menerbitkan rilis dari mesin perakit GitHub: ID-NAVY-Setup.exe + sidiknya, lalu mencetak isi aplikasi/versi.json yang kemudian dipasang di cabang main.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { execFileSync } from 'node:child_process';
const D = import.meta.dirname, NS = path.join(D, 'src-tauri/target/release/bundle/nsis'), v = JSON.parse(fs.readFileSync(path.join(D, 'src-tauri/tauri.conf.json'), 'utf8')).version, tag = 'aplikasi-v' + v, repo = process.env.GITHUB_REPOSITORY;
if (process.env.GITHUB_REF_NAME !== tag) throw new Error('tanda ' + process.env.GITHUB_REF_NAME + ' tidak sama dengan versi ' + v);
const f = path.join(NS, 'ID-NAVY-Setup.exe'); fs.copyFileSync(path.join(NS, fs.readdirSync(NS).find(x => x.endsWith('-setup.exe'))), f); const b = fs.readFileSync(f), sha256 = crypto.createHash('sha256').update(b).digest('hex'), cat = fs.readFileSync(path.join(D, 'CATATAN-RILIS.md'), 'utf8');
fs.writeFileSync(path.join(NS, 'SHA256.txt'), sha256 + '  ID-NAVY-Setup.exe\n');
execFileSync('gh', ['release', 'create', tag, f, path.join(NS, 'SHA256.txt'), '--repo', repo, '--title', 'ID NAVY ' + v + ' untuk Windows', '--notes', cat + '\n\nSHA-256: `' + sha256 + '`', '--latest'], { stdio: 'inherit' });
console.log('VERSI ' + JSON.stringify({ windows: { versi: v, url: 'https://github.com/' + repo + '/releases/download/' + tag + '/ID-NAVY-Setup.exe', sha256, ukuran: b.length } }));
