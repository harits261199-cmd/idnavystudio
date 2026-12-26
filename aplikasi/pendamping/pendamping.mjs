// Pendamping di dalam aplikasi ID NAVY untuk komputer.
// Dijalankan oleh aplikasinya sendiri dan bicara lewat pipa (satu baris JSON per pesan). Tidak membuka port, jadi tidak ada yang bisa menghubunginya dari luar.
// Semua aturan keamanan berkas dan Pilot tetap di lib/laptop.mjs dan lib/pilot.mjs; izinnya (LAPTOP_AGENT, LAPTOP_PILOT) ditetapkan aplikasi, bukan oleh pesan.
import readline from 'node:readline';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';

/* ---------- pembaruan ---------- */
export const SUMBER = 'https://github.com/harits261199-cmd/idnavystudio/releases/latest/download/versi.json';
export const RILIS = 'https://github.com/harits261199-cmd/idnavystudio/releases/download/';
const E = (code, message) => Object.assign(new Error(message), { code });
export const lebihBaru = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
/* hanya pemasang dari halaman rilis resmi, lengkap dengan sidik SHA-256 */
export function sah(d) {
  const w = d && d.windows; if (!w || !/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(w.versi || '') || !/^[0-9a-f]{64}$/.test(w.sha256 || '')) return null; const u = String(w.url || '');
  return u.startsWith(RILIS) && /^[A-Za-z0-9._/-]+\.exe$/.test(u.slice(RILIS.length)) && !u.includes('..') ? { versi: w.versi, sha256: w.sha256, url: u, ukuran: +w.ukuran || 0, catatan: String(w.catatan || '').slice(0, 300) } : null;
}
export async function cek(versi, f = fetch) {
  let r; try { r = await f(SUMBER + '?t=' + Date.now(), { cache: 'no-store', signal: AbortSignal.timeout(15000) }); } catch (_) { throw E('luring', 'Tidak bisa memeriksa pembaruan. Periksa internetnya.'); }
  if (r.status === 404) return { ada: false, versi }; if (!r.ok) throw E('luring', 'Alamat pembaruan menjawab dengan galat ' + r.status + '.');
  const w = sah(await r.json().catch(() => null)); return w && lebihBaru(w.versi, versi) ? Object.assign({ ada: true }, w) : { ada: false, versi };
}
export async function unduh(versi, f = fetch, tujuan) {
  const c = await cek(versi, f); if (!c.ada) throw E('gagal', 'Tidak ada pembaruan.');
  const r = await f(c.url, { signal: AbortSignal.timeout(14 * 60000) }); if (!r.ok) throw E('gagal', 'Unduhan pembaruan gagal (kode ' + r.status + ').');
  const dir = tujuan || fs.mkdtempSync(path.join(os.tmpdir(), 'idnavy-')), berkas = path.join(dir, 'ID-NAVY-' + c.versi + '.exe'), h = crypto.createHash('sha256'), w = fs.createWriteStream(berkas); let n = 0;
  for await (const b of r.body) { n += b.length; if (n > 400e6) { w.destroy(); throw E('gagal', 'Berkas pembaruan terlalu besar.'); } h.update(b); if (!w.write(b)) await new Promise(x => w.once('drain', x)); }
  await new Promise((a, b) => { w.end(a); w.on('error', b); });
  if (h.digest('hex') !== c.sha256) { fs.rmSync(berkas, { force: true }); throw E('gagal', 'Berkas pembaruan rusak di jalan, jadi tidak dipasang. Coba lagi.'); }
  return { berkas, versi: c.versi };
}

/* ---------- pesan ---------- */
export async function layani(q, laptop) {
  if (q.t === 'info') return laptop.info();
  if (q.t === 'rpc') return laptop.rpc(q.op, q.args);
  if (q.t === 'perbarui-cek') { const c = await cek(q.versi); delete c.url; delete c.sha256; return c; }
  if (q.t === 'perbarui-unduh') return unduh(q.versi);
  throw E('bad_request', 'Pesan tidak dikenal.');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { createLaptop } = await import('./lib/laptop.mjs'), laptop = createLaptop(process.env, { logFile: process.env.LAPTOP_LOG }), keluar = o => process.stdout.write(JSON.stringify(o) + '\n');
  process.on('uncaughtException', () => {}); process.on('unhandledRejection', () => {});
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on('line', async l => {
    let q; try { q = JSON.parse(l); } catch (_) { return; }
    try { const r = await layani(q, laptop); keluar({ id: q.id, ok: true, result: r === undefined ? null : r }); } catch (e) { keluar({ id: q.id, ok: false, code: String((e && e.code) || 'error'), message: String((e && e.message) || 'Gagal.').slice(0, 400) }); }
  });
  rl.on('close', () => { try { laptop.pilot.close(); } catch (_) {} process.exit(0); });
}
