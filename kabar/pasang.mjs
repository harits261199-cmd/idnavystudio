/* ID NAVY — memasang (atau memasang ulang) folder kabar/ ke index.html dan sw.js.
   Pakai:  node kabar/pasang.mjs     dari akar repositori, sesudah index.html, sw.js, atau isi folder ini berubah.
   holo/pasang.mjs juga memanggil berkas ini, jadi satu perintah itu cukup. Aman diulang. Tidak menyentuh kode AI. */
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const DIR = dirname(fileURLToPath(import.meta.url)), ROOT = dirname(DIR), sha = (...b) => { const h = createHash('sha256'); b.forEach(x => h.update(x)); return h.digest('hex').slice(0, 12); };
const berkas = ['isi.json', 'kabar.js'], V = sha(...berkas.map(f => readFileSync(join(DIR, f))));
const ganti = (s, lama, baru, nama) => { if (s.split(lama).length !== 2) throw new Error('Titik sambung "' + nama + '" tidak ditemukan persis satu kali; pasang manual menurut kabar/BACA.txt'); return s.replace(lama, () => baru); };

/* 1. index.html: satu skrip sebelum </body> */
let h = readFileSync(join(ROOT, 'index.html'), 'utf8');
for (const x of ["NK.anjungan = { match, act", "register('menu'", "NK.widgets = {"]) if (!h.includes(x)) throw new Error('index.html tidak memuat "' + x + '", tempat folder kabar/ menumpang. Tidak ada berkas yang diubah.');
h = h.replace(/<script src="kabar\/[\w.]+[^>]*><\/script>\n/g, '');
{ const i = h.lastIndexOf('</body>'); if (i < 0) throw new Error('</body> tidak ada'); h = h.slice(0, i) + `<script src="kabar/kabar.js?v=${V}"></script>\n` + h.slice(i); }

/* 2. sw.js: simpan folder kabar/ untuk mode luring, dan naikkan versi aplikasi */
let s = readFileSync(join(ROOT, 'sw.js'), 'utf8');
const konst = `const KABARV = '${V}', KABAR = 'idnavy-kabar-' + KABARV, KABARF = ['isi.json', 'kabar.js'].map(f => 'kabar/' + f + '?v=' + KABARV);   // Pemberitahuan pembaruan: simpanan sendiri, diunduh ulang hanya bila isinya berubah\n`;
if (/^const KABARV = .*\n/m.test(s)) s = s.replace(/^const KABARV = .*\n/m, () => konst);
else {
  s = ganti(s, 'const SHELL = [', konst + 'const SHELL = [', 'sw konstanta');
  s = ganti(s, '  await self.skipWaiting();', "  { const n = await caches.open(KABAR); await Promise.all(KABARF.map(async u => { try { if (!(await n.match(BASE + u))) await n.add(new Request(BASE + u, { cache: 'reload' })); } catch (_) {} })); }\n  await self.skipWaiting();", 'sw install');
  s = ganti(s, "(k.startsWith('idnavy-nav-') && k !== NAV)", "(k.startsWith('idnavy-nav-') && k !== NAV) || (k.startsWith('idnavy-kabar-') && k !== KABAR)", 'sw activate');
  s = ganti(s, "  if (u.pathname.startsWith(BASE + 'nav/')) {", "  if (u.pathname.startsWith(BASE + 'kabar/')) {                                                                       // Pemberitahuan pembaruan: cache-dulu, kunci memuat ?v=\n    e.respondWith((async () => {\n      const c = await caches.open(KABAR), hit = await c.match(r.url);\n      if (hit) return ISO(hit);\n      const res = await fetch(r);\n      if (res && res.ok && res.status === 200 && u.search === '?v=' + KABARV) { try { await c.put(r.url, res.clone()); } catch (_) {} }\n      return ISO(res);\n    })());\n    return;\n  }\n  if (u.pathname.startsWith(BASE + 'nav/')) {", 'sw fetch');
}
const app = sha(Buffer.from(h, 'utf8'), readFileSync(join(ROOT, 'zxing_reader.wasm'))), lama = (s.match(/const V = 'idnavy-app-([0-9a-f]{12})'/) || [])[1]; if (!lama) throw new Error('Versi aplikasi di sw.js tidak ditemukan');
s = s.replace(/const V = 'idnavy-app-[0-9a-f]{12}'/, () => `const V = 'idnavy-app-${app}'`).replace(/^(\/\/ ID NAVY service worker · aplikasi )[0-9a-f]{12}/, (_, a) => a + app).replace(/^\/\/ CATATAN: hash aplikasi \([0-9a-f]{12}\)/m, () => `// CATATAN: hash aplikasi (${app})`);
writeFileSync(join(ROOT, 'index.html'), h); writeFileSync(join(ROOT, 'sw.js'), s);
console.log('Kabar ' + V + ' terpasang. Aplikasi ' + lama + ' → ' + app);
/* pengingat: tiap catatan versi di sw.js perlu butir di kabar/isi.json */
{ const L = [...s.matchAll(/^\/\/ (20\d\d-\d\d-\d\d(?: \(\d+\))?): /gm)], isi = JSON.parse(readFileSync(join(DIR, 'isi.json'), 'utf8')), a = L.length && L[L.length - 1][1]; if (a && isi[0].sw !== a) console.log('PERINGATAN: catatan sw.js terakhir "' + a + '" belum ada paling atas di kabar/isi.json (yang teratas "' + isi[0].sw + '"). Tambahkan apa yang berubah dan letaknya; lihat kabar/BACA.txt.'); }
