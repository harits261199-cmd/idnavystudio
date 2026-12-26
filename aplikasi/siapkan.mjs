// Sebelum dirakit: menyalin Node (mesin pendamping) dan mengumpulkan lisensi komponen pihak ketiga ke dalam folder pendamping/.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const D = import.meta.dirname, P = path.join(D, 'pendamping'), win = process.platform === 'win32', nama = win ? 'node.exe' : 'node';
fs.copyFileSync(process.execPath, path.join(P, nama)); if (!win) fs.chmodSync(path.join(P, nama), 0o755);
const L = ['ID NAVY untuk komputer. Hak Cipta (c) 2026 HARTZ. Seluruh hak dilindungi.', 'Berkas ini memuat lisensi komponen pihak ketiga di dalam aplikasinya. Komponen halaman (model AI, suara, peta, huruf) ada di LISENSI-PIHAK-KETIGA.txt di alamat ID NAVY.', ''];
const lic = [path.join(path.dirname(process.execPath), 'LICENSE'), path.join(path.dirname(process.execPath), '..', 'LICENSE')].find(f => fs.existsSync(f)); if (!lic) throw new Error('LICENSE milik Node tidak ditemukan di samping ' + process.execPath);
L.push('='.repeat(78), 'Node.js ' + process.version, '='.repeat(78), fs.readFileSync(lic, 'utf8').trim(), '');
const m = JSON.parse(execFileSync('cargo', ['metadata', '--format-version', '1', '--locked', '--filter-platform', win ? 'x86_64-pc-windows-msvc' : 'x86_64-unknown-linux-gnu'], { cwd: path.join(D, 'src-tauri'), maxBuffer: 1 << 28 })), dilihat = new Map();
for (const p of m.packages.filter(p => p.name !== 'id-navy').sort((a, b) => a.name.localeCompare(b.name))) {
  const dir = path.dirname(p.manifest_path), fsn = fs.readdirSync(dir).filter(f => /^(?:licen[cs]e|copying|notice|copyright)/i.test(f) && fs.statSync(path.join(dir, f)).isFile()), judul = p.name + ' ' + p.version + ' — ' + (p.license || 'lihat berkas lisensinya') + (p.repository ? ' — ' + p.repository : '');
  const teks = fsn.map(f => fs.readFileSync(path.join(dir, f), 'utf8').trim()).join('\n\n') || 'Lisensi: ' + (p.license || '-') + (p.authors && p.authors.length ? '. Pembuat: ' + p.authors.join(', ') : ''); (dilihat.get(teks) || dilihat.set(teks, []).get(teks)).push(judul);
}
for (const [t, j] of dilihat) L.push('='.repeat(78), ...j, '='.repeat(78), t, '');
fs.writeFileSync(path.join(P, 'LISENSI-APLIKASI.txt'), L.join('\r\n')); console.log('pendamping/' + nama, (fs.statSync(path.join(P, nama)).size / 1e6).toFixed(0) + ' MB;', m.packages.length, 'komponen Rust,', (fs.statSync(path.join(P, 'LISENSI-APLIKASI.txt')).size / 1e3).toFixed(0) + ' KB lisensi');
