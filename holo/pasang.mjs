/* ID NAVY — memasang (atau memasang ulang) hologram ke index.html dan sw.js.
   Pakai:  node holo/pasang.mjs        dari akar repositori, sesudah index.html atau sw.js dibangun ulang.
   Aman diulang: yang sudah terpasang hanya diperbarui versinya. Tidak menyentuh kode AI.
   PENJAGA: berhenti bila index.html yang baru KEHILANGAN bagian yang ada di versi tayang (git HEAD). Panel Navigasi Anjungan pernah hilang 24 Des 2026 karena index.html ditimpa
   salinan yang belum memuatnya. Bila memang sengaja dihapus: node holo/pasang.mjs --izinkan-hilang */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const HOLO = dirname(fileURLToPath(import.meta.url)), ROOT = dirname(HOLO), sha = (...b) => { const h = createHash('sha256'); b.forEach(x => h.update(x)); return h.digest('hex').slice(0, 12); };
const berkas = ['emosi.js', 'tangan.js', 'hologram.js', 'tampilan.js', 'model.json', 'model.bin', 'emosi-wajah.json', 'emosi-wajah.bin', 'tangan.json', 'f5.woff2', 'f6.woff2', ...['jarvis', 'friday'].flatMap(p => ['a', 'm', '0', '1'].map(x => p + '_' + x + '.webp'))];
const ada = new Set(readdirSync(HOLO)); for (const f of berkas) if (!ada.has(f)) throw new Error('Berkas holo/' + f + ' tidak ada');
const V = sha(...berkas.map(f => readFileSync(join(HOLO, f))));
const ganti = (s, lama, baru, nama) => { if (s.split(lama).length !== 2) throw new Error('Titik sambung "' + nama + '" tidak ditemukan persis satu kali; pasang manual menurut holo/BACA.txt'); return s.replace(lama, () => baru); };

/* 0. penjaga: modul (NN-nama.js), kartu (register), dan jenis perintah di versi tayang harus tetap ada */
{
  let lama = ''; try { lama = execFileSync('git', ['show', 'HEAD:index.html'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64e6 }); } catch (_) {}
  const baru = readFileSync(join(ROOT, 'index.html'), 'utf8'), ambil = s => new Set([...[...s.matchAll(/^\/\* ===== (\d\d-[\w-]+\.js) =====/gm)].map(m => m[1]), ...[...s.matchAll(/\.register\('([\w-]+)'/g)].map(m => 'kartu ' + m[1]), ...[...s.matchAll(/return \{ type: '([\w-]+)'/g)].map(m => 'perintah ' + m[1])]);
  const b = ambil(baru), hilang = [...ambil(lama)].filter(x => !b.has(x)); if (existsSync(join(ROOT, 'nav', 'navigasi.js')) && !b.has('98-anjungan-ui.js')) hilang.push('98-anjungan-ui.js (folder nav/ ada, penghubungnya tidak)');
  if (hilang.length && !process.argv.includes('--izinkan-hilang')) { console.error('BERHENTI: index.html yang baru kehilangan ' + hilang.length + ' bagian dari versi tayang:\n  - ' + [...new Set(hilang)].join('\n  - ') + '\nGabungkan dulu bagian itu ke sumbernya. Tidak ada berkas yang diubah.'); process.exit(1); }
}

/* 1. index.html: dua skrip sebelum </body>, dan satu baris di Pengaturan > Umum > Tampilan */
let h = readFileSync(join(ROOT, 'index.html'), 'utf8');
const tag = ['emosi.js', 'tangan.js', 'hologram.js', 'tampilan.js'].map(f => `<script src="holo/${f}?v=${V}"></script>\n`).join('');
h = h.replace(/<script src="holo\/(?:emosi|tangan|hologram|tampilan)\.js[^>]*><\/script>\n/g, '');
{ const i = h.lastIndexOf('</body>'); if (i < 0) throw new Error('</body> tidak ada'); h = h.slice(0, i) + tag + h.slice(i); }
if (!h.includes('NK.holo.row(rerender)')) h = ganti(h, "a.applyTheme(); rerender(); }, 'theme')),\n", "a.applyTheme(); rerender(); }, 'theme')),\n    ...(NK.holo ? [NK.holo.row(rerender)] : []),\n", 'Pengaturan/Tampilan');
writeFileSync(join(ROOT, 'index.html'), h);

/* 2. sw.js: simpan folder holo/ untuk mode luring, dan naikkan versi aplikasi */
let s = readFileSync(join(ROOT, 'sw.js'), 'utf8');
{ const m = /const NAV_V = '([0-9a-f]{12})'/.exec(h); if (m) s = s.replace(/^const NAVV = '[0-9a-f]{12}'/m, () => "const NAVV = '" + m[1] + "'"); }      // versi berkas nav/ di sw.js mengikuti index.html
const konst = `const HOLOV = '${V}', HOLO = 'idnavy-holo-' + HOLOV, HOLOF = ${JSON.stringify(berkas).replace(/"/g, "'").replace(/,/g, ', ')}.map(f => 'holo/' + f + '?v=' + HOLOV);   // hologram: simpanan sendiri, diunduh ulang hanya bila isinya berubah\n`;
if (/^const HOLOV = .*\n/m.test(s)) s = s.replace(/^const HOLOV = .*\n/m, () => konst);
else {
  s = ganti(s, "const SHELL = [", konst + "const SHELL = [", 'sw konstanta');
  s = ganti(s, "  await self.skipWaiting();", "  { const n = await caches.open(HOLO); await Promise.all(HOLOF.map(async u => { try { if (!(await n.match(BASE + u))) await n.add(new Request(BASE + u, { cache: 'reload' })); } catch (_) {} })); }\n  await self.skipWaiting();", 'sw install');
  s = ganti(s, "(k.startsWith('idnavy-nav-') && k !== NAV)", "(k.startsWith('idnavy-nav-') && k !== NAV) || (k.startsWith('idnavy-holo-') && k !== HOLO)", 'sw activate');
  s = ganti(s, "  if (u.pathname.startsWith(BASE + 'nav/')) {", "  if (u.pathname.startsWith(BASE + 'holo/')) {                                                                        // hologram: cache-dulu, kunci memuat ?v=\n    e.respondWith((async () => {\n      const c = await caches.open(HOLO), hit = await c.match(r.url);\n      if (hit) return ISO(hit);\n      const res = await fetch(r);\n      if (res && res.ok && res.status === 200 && u.search === '?v=' + HOLOV) { try { await c.put(r.url, res.clone()); } catch (_) {} }\n      return ISO(res);\n    })());\n    return;\n  }\n  if (u.pathname.startsWith(BASE + 'nav/')) {", 'sw fetch');
}
const app = sha(readFileSync(join(ROOT, 'index.html')), readFileSync(join(ROOT, 'zxing_reader.wasm'))), lama = (s.match(/const V = 'idnavy-app-([0-9a-f]{12})'/) || [])[1]; if (!lama) throw new Error('Versi aplikasi di sw.js tidak ditemukan');
s = s.replace(/const V = 'idnavy-app-[0-9a-f]{12}'/, () => `const V = 'idnavy-app-${app}'`).replace(/^(\/\/ ID NAVY service worker · aplikasi )[0-9a-f]{12}/, (_, a) => a + app).replace(/^\/\/ CATATAN: hash aplikasi \([0-9a-f]{12}\)/m, () => `// CATATAN: hash aplikasi (${app})`);
writeFileSync(join(ROOT, 'sw.js'), s);
console.log('Hologram ' + V + ' terpasang. Aplikasi ' + lama + ' → ' + app);

/* 3. MENU, panel Siaga, Rasi Bintang, Papan Olah Gerak, kamus bahasa, dan pemberitahuan pembaruan ikut dipasang bila foldernya ada */
for (const f of ['siaga', 'langit', 'pog', 'bahasa', 'kabar']) if (existsSync(join(ROOT, f, 'pasang.mjs'))) console.log(execFileSync(process.execPath, [join(ROOT, f, 'pasang.mjs')], { encoding: 'utf8' }).trim());
