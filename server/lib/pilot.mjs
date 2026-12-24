// Pilot laptop: membaca nama tombol di jendela aktif, lalu membuka, mengeklik, mengetik, dan menekan tombol di komputer ini (Windows dan macOS).
//
// MATI bawaan. Menyala hanya bila LAPTOP_AGENT=penuh DAN LAPTOP_PILOT=ya di .env. Semua pengaman ditegakkan DI SINI, bukan oleh model atau halaman:
//  • aplikasi bank/pembayaran, pengelola sandi, terminal, dan pengaturan sistem/keamanan: tidak dibaca dan tidak disentuh;
//  • kolom kata sandi: tidak dibaca, tidak pernah diketik;
//  • tindakan berisiko (kirim, hapus, beli, pasang, setuju, dst.) ditahan sampai pengguna menekan Izinkan: tiket sekali pakai untuk tindakan yang persis sama, berlaku 60 detik;
//  • mouse digerakkan pengguna → berhenti; jendela berubah → klik dibatalkan; setiap tindakan dicatat (tanpa isi teks yang diketik).
// Pembantu per sistem: server/pilot/pilot-win.ps1 (UI Automation) dan server/pilot/pilot-mac.js (Accessibility lewat osascript). Tidak ada pustaka tambahan.
import { spawn as nodeSpawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const DIR = path.join(import.meta.dirname, '..', 'pilot');
const E = (code, message) => Object.assign(new Error(message), { code });
export const pilotOn = env => ['ya', '1', 'true', 'on', 'yes'].includes(String((env && env.LAPTOP_PILOT) || '').trim().toLowerCase());

/* ---------- aturan (murni, diuji) ---------- */
const B_MONEY = /\b(?:(?:[iem]-?|internet |mobile )?bank(?:ing|ku)?|(?:klik|my)?bca\w*|qlola|byond|bri(?:mo)?|bni|mandiri online|livin|danamon|cimb|paypal|gopay|shopeepay|linkaja|binance|indodax|tokocrypto|coinbase|metamask|crypto wallet|dompet digital|stockbit|metatrader\w*|tradingview|checkout|pembayaran|payment)\b/i;
const B_MONEY_APP = /^(?:permata\w*|jenius|jago|blu|stripe|wise|ovo|dana|pintu|ajaib|wallet|dompet|mt[45])$/i;                 // nama yang juga kata biasa (dana, pintu): hanya dicocokkan dengan nama aplikasinya, bukan judul jendela
const B_SECRET = /\b(?:1password|bitwarden|keepass\w*|lastpass|dashlane|nordpass|enpass|keychain(?: access)?|akses rantai kunci|passwords|kata sandi|credential manager|pengelola kredensial|credentialuibroker|authenticator|consent|securityagent)\b/i;
const B_TERM = /^(?:cmd|powershell(?:_ise)?|pwsh|windowsterminal|wt|conhost|openconsole|mintty|bash|wsl|terminal|iterm2?|warp|alacritty|kitty|hyper|ghostty|wezterm(?:-gui)?|script editor|editor skrip|automator|regedit|mmc|taskmgr|registry editor|command prompt|windows powershell)$/i;
const B_SYS = /^(?:systemsettings|system settings|system preferences|pengaturan sistem|preferensi sistem|settings|setelan|control|securityhealthhost|secpol|gpedit|activity monitor|disk utility|migration assistant)$/i;
const CHAT = /\b(?:whatsapp|telegram|signal|messages|pesan|messenger|discord|slack|teams|line|wechat|zoom|skype|outlook|mail|gmail|thunderbird|instagram|facebook|threads|twitter|linkedin|tiktok)\b|(?:^|[\s/|·-])x(?:$|\.com|[\s/|·-])/i;
export const RISK = /\b(?:kirim(?:kan)?|send|posting|post|publish|terbitkan|publikasikan|tayangkan|bagikan|share|tweet|reply|balas|hapus|delete|remove|erase|buang|discard|trash|kosongkan|empty|beli|buy|purchase|bayar|pay|order|pesan sekarang|langganan|subscribe|unsubscribe|pasang|install|uninstall|copot|update now|perbarui sekarang|setuju|agree|accept|terima|izinkan|allow|grant|authorize|sign ?out|log ?out|keluar|reset|format|restart|reboot|shut ?down|matikan|submit|konfirmasi|confirm|transfer|sign ?up|daftar|create account|buat akun|save changes|replace|timpa|overwrite|yes|ya|ok|oke)\b/i;
export function blocked(app, title) {
  const a = String(app || '').replace(/\.exe$/i, '').trim(), t = String(title || '');
  if (B_TERM.test(a)) return 'Pilot tidak dipakai di terminal atau alat sistem (' + a + ').';
  if (B_SYS.test(a) || /^(?:settings|setelan|pengaturan)$/i.test(t.trim())) return 'Pilot tidak dipakai di pengaturan sistem.';
  if (B_SECRET.test(a) || B_SECRET.test(t)) return 'Jendela ini berisi kata sandi atau kunci, jadi Pilot tidak membacanya.';
  if (B_MONEY.test(a) || B_MONEY_APP.test(a) || B_MONEY.test(t)) return 'Pilot tidak dipakai di aplikasi atau halaman bank dan pembayaran.';
  return '';
}
const SITE = /^(?:https?:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,24})(?:[/?#][^\s"<>\\]*)?$/i;
const NAMED = { youtube: 'https://www.youtube.com/', google: 'https://www.google.com/', gmail: 'https://mail.google.com/', whatsapp: '', 'whatsapp web': 'https://web.whatsapp.com/', wikipedia: 'https://id.wikipedia.org/', 'google maps': 'https://www.google.com/maps', 'google drive': 'https://drive.google.com/', bmkg: 'https://www.bmkg.go.id/' };
const ALIAS = { win32: { kalkulator: 'Calculator', catatan: 'Notepad', notepad: 'Notepad', 'editor teks': 'Notepad', kamera: 'Camera', foto: 'Photos', jam: 'Clock', kalender: 'Calendar', peramban: 'Microsoft Edge', 'penjelajah berkas': 'File Explorer', berkas: 'File Explorer', word: 'Word', excel: 'Excel', powerpoint: 'PowerPoint' },
  darwin: { kalkulator: 'Calculator', catatan: 'Notes', notepad: 'TextEdit', 'editor teks': 'TextEdit', foto: 'Photos', jam: 'Clock', kalender: 'Calendar', peramban: 'Safari', berkas: 'Finder', pesan: 'Messages', musik: 'Music', pengingat: 'Reminders', word: 'Microsoft Word', excel: 'Microsoft Excel', powerpoint: 'Microsoft PowerPoint', chrome: 'Google Chrome', peta: 'Maps' } };
export function openTarget(name, platform) {
  const n = String(name || '').trim().replace(/\s+/g, ' '), k = n.toLowerCase();
  if (NAMED[k]) return { url: NAMED[k] }; const m = SITE.exec(n);
  if (m) { if (/^http:\/\//i.test(n)) throw E('policy', 'Hanya situs https yang dibuka.'); const u = new URL(/^https:/i.test(n) ? n : 'https://' + n); if (blocked('', u.hostname.replace(/[.-]/g, ' '))) throw E('policy', blocked('', u.hostname.replace(/[.-]/g, ' '))); return { url: u.href }; }
  const app = (ALIAS[platform] || {})[k] || n; if (!/^[\p{L}\p{N}][\p{L}\p{N} .+&'()-]{0,59}$/u.test(app)) throw E('policy', 'Nama aplikasi tidak valid.');
  const b = blocked(app, app); if (b) throw E('policy', b); return { app };
}
export function pickItem(items, name) {
  const q = String(name || '').toLowerCase().replace(/["“”.…]/g, '').trim(); if (!q) return null; const act = i => (/^(?:button|link|menu|check|tab|combo|edit|list)$/.test(i.k) ? 0 : 5); let best = null, bs = 99;
  for (const i of items || []) { const n = String(i.name || '').toLowerCase().replace(/["“”.…&]/g, '').trim(); if (!n) continue; const s = (n === q ? 0 : n.startsWith(q) ? 1 : new RegExp('(?:^|\\W)' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?:$|\\W)').test(n) ? 2 : q.length > 3 && n.includes(q) ? 3 : 50) + act(i); if (s < bs) { bs = s; best = i; } }
  return bs < 40 ? best : null;
}
const anon = i => !String(i.name || '').trim() || /^(?:button|tombol|image|gambar|group|text|link|unlabeled|check ?box|pop up button|menu button)$/i.test(String(i.name).trim());
/* tempelkan tulisan hasil OCR ke tombol tanpa nama yang menaunginya; tulisan lain jadi butir teks yang bisa diklik */
export function fillNames(items, boxes) {
  const out = items.map(i => Object.assign({}, i)), inside = (b, i) => { const x = b.x + b.w / 2, y = b.y + b.h / 2; return x >= i.x && x <= i.x + i.w && y >= i.y && y <= i.y + i.h; };
  for (const b of boxes || []) { const t = String(b.t || '').trim(); if (!t) continue; const hit = out.filter(i => inside(b, i)).sort((p, q) => p.w * p.h - q.w * q.h)[0]; if (hit && hit.pw) continue; if (hit && anon(hit)) hit.name = t; else if (!hit || !String(hit.name || '').toLowerCase().includes(t.toLowerCase())) out.push({ k: 'text', name: t, x: b.x, y: b.y, w: b.w, h: b.h }); }
  return out;
}
const KEYSET = /^(?:(?:ctrl|shift|alt|cmd)\+){0,3}(?:enter|escape|tab|space|backspace|delete|up|down|left|right|pageup|pagedown|home|end|f(?:[1-9]|1[0-2])|[a-z0-9])$/;
const K_NO = /^(?:(?:ctrl|alt|cmd|shift)\+)*(?:ctrl\+alt\+delete|cmd\+ctrl\+q|alt\+ctrl\+t|ctrl\+alt\+t)$/, K_RISK = /^(?:alt\+f4|cmd\+q|cmd\+w|ctrl\+w|(?:cmd|ctrl)\+(?:enter|backspace)|(?:shift\+)?delete|shift\+cmd\+(?:backspace|q)|cmd\+shift\+(?:backspace|q))$/;
/* apakah tindakan ini perlu izin? → {what, why} | null */
export function needsYes(a, ctx) {
  const where = (ctx.app || '') + ' ' + (ctx.title || '');
  if (a.cmd === 'click' && RISK.test(a.name || '')) return { what: 'menekan “' + a.name + '”', why: 'Tombol ini bisa mengirim, menghapus, membeli, atau mengubah sesuatu.' };
  if (a.cmd === 'press' && K_RISK.test(a.keys)) return { what: 'menekan ' + a.keys, why: 'Kombinasi ini bisa menutup, menghapus, atau mengirim.' };
  if (a.cmd === 'press' && /(?:^|\+)enter$/.test(a.keys) && CHAT.test(where)) return { what: 'menekan Enter', why: 'Di aplikasi pesan, Enter biasanya langsung mengirim.' };
  return null;
}
/* buang nilai rahasia dari yang dibaca di layar: nomor kartu, kode sekali pakai, kunci */
export function scrub(s) { return String(s || '').replace(/\b(?:\d[ -]?){13,19}\b/g, '[nomor disamarkan]').replace(/\b(?:sk|pk|ghp|gho|xox[abp]|AKIA|AIza)[-_A-Za-z0-9]{12,}\b/g, '[kunci disamarkan]').replace(/((?:kode|code|otp|verifikasi|verification)\D{0,20})\d{4,8}\b/gi, '$1[kode disamarkan]'); }

/* ---------- pembantu sistem ---------- */
function makeHelper(platform, o) {
  const spawn = o.spawn || nodeSpawn;
  if (platform === 'darwin') return { call: (op, args, ms) => new Promise((res, rej) => {
    let out = '', err = '', c; try { c = spawn('osascript', ['-l', 'JavaScript', path.join(DIR, 'pilot-mac.js'), JSON.stringify(Object.assign({ op }, args))], { stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { return rej(E('ENOSYS', 'osascript tidak tersedia.')); }
    const tm = setTimeout(() => { try { c.kill(); } catch (_) {} rej(E('timeout', 'Mac tidak menjawab tepat waktu.')); }, ms || 20000);
    c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { err += d; }); c.on('error', () => { clearTimeout(tm); rej(E('ENOSYS', 'osascript tidak tersedia.')); });
    c.on('close', () => { clearTimeout(tm); try { res(JSON.parse(out.trim().split('\n').pop())); } catch (_) { rej(E(/-1743|-1719|-25211|not allowed|assistive/i.test(err) ? 'no_access' : 'EIO', /-1743|-1719|-25211|not allowed|assistive/i.test(err) ? MAC_PERM : 'Pembantu Mac gagal: ' + err.slice(0, 160))); } });
  }), close() {} };
  if (platform === 'win32') {
    let c = null, buf = '', seq = 0; const wait = new Map();
    const start = () => {
      c = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(DIR, 'pilot-win.ps1')], { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true }); buf = '';
      c.stdout.setEncoding('utf8'); c.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); let j; try { j = JSON.parse(l); } catch (_) { continue; } const w = wait.get(j.id); if (w) { wait.delete(j.id); clearTimeout(w.tm); w.res(j); } } });
      const gone = () => { c = null; for (const w of wait.values()) { clearTimeout(w.tm); w.rej(E('EIO', 'Pembantu Windows berhenti.')); } wait.clear(); }; c.on('exit', gone); c.on('error', gone); if (c.stdin && c.stdin.on) c.stdin.on('error', () => {}); if (c.unref) c.unref();
    };
    return { call: (op, args, ms) => new Promise((res, rej) => {
      if (!c) { try { start(); } catch (e) { return rej(E('ENOSYS', 'PowerShell tidak tersedia.')); } } const id = ++seq;
      const tm = setTimeout(() => { wait.delete(id); try { c && c.kill(); } catch (_) {} c = null; rej(E('timeout', 'Windows tidak menjawab tepat waktu.')); }, ms || 25000); wait.set(id, { res, rej, tm });
      c.stdin.write(JSON.stringify(Object.assign({ id, op }, args)).replace(/[\u007f-\uffff]/g, ch => '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0')) + '\n');
    }), close() { try { c && c.kill(); } catch (_) {} } };
  }
  return null;
}
export const MAC_PERM = 'Mac belum memberi izin. Buka Pengaturan Sistem › Privasi & Keamanan › Aksesibilitas, lalu nyalakan Terminal (atau aplikasi yang menjalankan ID NAVY). Untuk membaca isi layar, nyalakan juga di Perekaman Layar.';

/* ---------- Pilot ---------- */
export function createPilot(env, o) {
  o = o || {}; const platform = o.platform || process.platform, now = o.now || Date.now, enabled = !!(o.allowed && pilotOn(env)), supported = platform === 'win32' || platform === 'darwin';
  const helper = o.helper || (supported ? makeHelper(platform, o) : null), audit = o.audit || (() => {}), tickets = new Map(); let last = null, cur = null, curAt = 0, sid = 0, busy = Promise.resolve();
  const need = () => { if (!supported) throw E('ENOSYS', 'Pilot laptop hanya ada untuk Windows dan Mac.'); if (!enabled) throw E('pilot_off', 'Pilot laptop belum dinyalakan. Di laptop, jalankan "Nyalakan Pilot" dari folder ID NAVY.'); };
  const chk = r => { if (r && r.err) throw E(r.code === 'no_access' ? 'no_access' : 'EIO', r.code === 'no_access' ? MAC_PERM : String(r.err).slice(0, 200)); return r; };
  const lock = fn => { const p = busy.then(fn, fn); busy = p.catch(() => {}); return p; };
  const track = r => { if (r && r.cur) { cur = r.cur; curAt = now(); } };
  const sig = (a, app) => crypto.createHash('sha256').update(JSON.stringify([a.cmd, a.name || '', a.how || '', a.text || '', a.keys || '', app || ''])).digest('hex');

  async function screen() {
    need(); let r = chk(await helper.call('screen', { skip: 'ID NAVY' })), b = blocked(r.app, r.title);
    if (!b && (r.items || []).filter(i => i && !anon(i)).length < 6) { await new Promise(x => setTimeout(x, o.retryMs == null ? 900 : o.retryMs)); r = chk(await helper.call('screen', { skip: 'ID NAVY' })); b = blocked(r.app, r.title); }      // Chrome/Edge baru membuka daftar tombolnya sesudah pertanyaan pertama
    track(r);
    if (b) { last = { id: ++sid, app: r.app, title: '', items: [], blocked: b, at: now() }; return { id: sid, app: r.app, title: '', items: [], blocked: b }; }
    const raw = (r.items || []).filter(i => i && !i.pw), named = raw.filter(i => !anon(i)), nameless = raw.length - named.length;
    if (o.ocrFill !== false && (named.length < 6 || nameless > 4)) { try { const oc = await helper.call('ocr', { skip: 'ID NAVY' }, 30000); if (oc && oc.boxes) r.items = fillNames((r.items || []).filter(Boolean), oc.boxes); } catch (_) {} }          // tombol tanpa nama: pakai tulisan yang tampak di layar (perlu izin Perekaman Layar di Mac)
    const items = (r.items || []).filter(i => i && !i.pw && !(anon(i) && !i.value)).map((i, k) => ({ n: k + 1, k: i.k || 'other', name: scrub(i.name).slice(0, 120), value: i.value ? scrub(i.value).slice(0, 200) : '', x: +i.x, y: +i.y, w: +i.w, h: +i.h }));
    last = { id: ++sid, app: r.app, title: r.title, wid: r.wid, items, at: now() };
    return { id: sid, app: r.app, title: scrub(r.title).slice(0, 160), items: items.slice(0, 120).map(({ n, k, name, value }) => ({ n, k, name, value })), more: Math.max(0, items.length - 120) };
  }
  async function act(a) {
    need(); const c = String(a.cmd || ''), out = x => Object.assign({ ok: true }, x);
    if (c === 'wait') { await new Promise(r => setTimeout(r, Math.min(Math.max(+a.ms || 500, 0), 3000))); return out(); }
    const f = chk(await helper.call('front', { skip: 'ID NAVY' }));
    if (cur && f.cur && now() - curAt < 30000 && Math.hypot(f.cur.x - cur.x, f.cur.y - cur.y) > 40) { cur = null; audit({ op: 'pilot.stop', p: 'mouse digerakkan', ok: true }); return { ok: false, moved: true, why: 'mouse digerakkan pengguna' }; }
    if (c === 'open') {
      const t = openTarget(String(a.name || '').slice(0, 300), platform); const r = t.url ? (await o.openUrl(t.url), { ok: true }) : chk(await helper.call('open', { name: t.app }, 15000));
      audit({ op: 'pilot.open', p: t.url ? new URL(t.url).origin : t.app, ok: r.ok !== false }); if (r.ok === false) return { ok: false, why: 'aplikasi “' + t.app + '” tidak ditemukan' };
      await new Promise(r2 => setTimeout(r2, o.settleMs == null ? 1200 : o.settleMs)); cur = null; return out({ changed: true });
    }
    const b = blocked(f.app, f.title); if (b) return { ok: false, why: b };
    let act1 = null;
    if (c === 'click') {
      if (!last || (a.screen && a.screen !== last.id) || now() - last.at > 120000) return { ok: false, changed: true, why: 'layar sudah berubah' }; if (last.wid && f.wid && last.wid !== f.wid) return { ok: false, changed: true, why: 'jendela sudah berganti' };
      const it = a.n ? last.items.find(i => i.n === +a.n) : pickItem(last.items, a.name); if (!it) return { ok: false, why: 'tidak ada “' + String(a.name || '#' + a.n).slice(0, 60) + '” di layar' };
      act1 = { cmd: c, name: it.name, how: /^(?:double|right)$/.test(a.how) ? a.how : '', x: Math.round(it.x + it.w / 2), y: Math.round(it.y + it.h / 2) };
    } else if (c === 'type') { const t = String(a.text || '').replace(/[\r\n\t]+/g, ' ').slice(0, 500); if (!t) return { ok: false, why: 'tidak ada teks' }; if (f.pw) return { ok: false, why: 'Pilot tidak mengetik di kolom kata sandi' }; act1 = { cmd: c, text: t }; }
    else if (c === 'press') { const k = String(a.keys || '').toLowerCase(); if (!KEYSET.test(k) || K_NO.test(k)) return { ok: false, why: 'tombol itu tidak diizinkan' }; act1 = { cmd: c, keys: k }; }
    else if (c === 'scroll') act1 = { cmd: c, dir: a.dir === 'up' ? 'up' : 'down' };
    else throw E('bad_request', 'Perintah Pilot tidak dikenal.');
    const ask = needsYes(act1, f), h = sig(act1, f.app);
    if (ask) {
      const tk = a.ticket && tickets.get(a.ticket); if (a.ticket) tickets.delete(a.ticket);
      if (!tk || tk.h !== h || tk.exp < now()) { for (const [k, v] of tickets) if (v.exp < now()) tickets.delete(k); const ticket = crypto.randomBytes(16).toString('hex'); tickets.set(ticket, { h, exp: now() + 60000 }); return { ok: false, confirm: { ticket, what: ask.what, why: ask.why, app: f.app } }; }
    }
    const r = chk(await helper.call(c, act1)); track(r); audit({ op: 'pilot.' + c, p: (f.app || '') + ' · ' + (c === 'type' ? act1.text.length + ' huruf' : act1.name || act1.keys || act1.dir), ok: r.ok !== false, yes: ask ? true : undefined });
    return r.ok === false ? { ok: false, why: String(r.why || 'gagal').slice(0, 120) } : out();
  }
  async function ocr() { need(); const f = chk(await helper.call('front', { skip: 'ID NAVY' })), b = blocked(f.app, f.title); if (b) return { app: f.app, blocked: b, text: '' }; const r = chk(await helper.call('ocr', { skip: 'ID NAVY' }, 40000)); audit({ op: 'pilot.ocr', p: f.app, ok: true }); return { app: f.app, title: scrub(f.title).slice(0, 160), text: scrub(r.text).slice(0, 12000) }; }
  async function clip() { need(); const r = chk(await helper.call('clip', {})); audit({ op: 'pilot.clip', p: '', ok: true }); return { text: scrub(r.text).slice(0, 8000) }; }
  return { enabled, supported, platform, screen: () => lock(screen), act: a => lock(() => act(a || {})), ocr: () => lock(ocr), clip: () => lock(clip), close: () => helper && helper.close && helper.close() };
}

/* ---------- status komputer & kalender daring (tidak butuh Pilot) ---------- */
export async function sysStatus(o) {
  o = o || {}; const platform = o.platform || process.platform, run = o.run || ((f, a) => new Promise(r => { let s = ''; try { const c = nodeSpawn(f, a, { stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true }); const tm = setTimeout(() => { try { c.kill(); } catch (_) {} }, 6000); c.stdout.on('data', d => { s += d; }); c.on('error', () => { clearTimeout(tm); r(''); }); c.on('close', () => { clearTimeout(tm); r(s); }); } catch (_) { r(''); } }));
  const snap = () => os.cpus().reduce((a, c) => { for (const k in c.times) a.t += c.times[k]; a.i += c.times.idle; return a; }, { t: 0, i: 0 }), a = snap(); await new Promise(r => setTimeout(r, 400)); const b = snap();
  const out = { cpu: Math.max(0, Math.min(100, Math.round(100 * (1 - (b.i - a.i) / Math.max(b.t - a.t, 1))))), ramGB: +(os.totalmem() / 1073741824).toFixed(1), ramFreeGB: +(os.freemem() / 1073741824).toFixed(1), uptimeH: +(os.uptime() / 3600).toFixed(1), host: os.hostname() };
  try { const s = await fsp.statfs(platform === 'win32' ? 'C:\\' : '/'); out.diskGB = Math.round(s.blocks * s.bsize / 1e9); out.diskFreeGB = Math.round(s.bavail * s.bsize / 1e9); } catch (_) {}
  let bt = ''; if (platform === 'darwin') { bt = await run('pmset', ['-g', 'batt']); const m = /(\d+)%;\s*([\w ]+)/.exec(bt); if (m) { out.battery = +m[1]; out.charging = /^(?:charging|charged|finishing|AC)/i.test(m[2]); } const v = await run('vm_stat', []); const g = k => +((new RegExp(k + ':\\s+(\\d+)').exec(v) || [])[1] || 0), ps = +((/page size of (\d+)/.exec(v) || [])[1] || 0); if (ps) out.ramFreeGB = +(((g('Pages free') + g('Pages inactive') + g('Pages speculative')) * ps) / 1073741824).toFixed(1); }
  else if (platform === 'win32') { bt = await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', 'Get-CimInstance Win32_Battery | Select-Object EstimatedChargeRemaining,BatteryStatus | ConvertTo-Json -Compress']); try { const j = [].concat(JSON.parse(bt))[0]; out.battery = +j.EstimatedChargeRemaining; out.charging = [2, 6, 7, 8, 9].includes(+j.BatteryStatus); } catch (_) {} }
  return out;
}
const ICS_HOST = /^(?:calendar\.google\.com|outlook\.(?:live|office|office365)\.com|p\d+-caldav\.icloud\.com|calendar\.zoho\.com)$/i;
export async function fetchICS(url, f) {
  let u; try { u = new URL(String(url || '').trim().replace(/^webcal:/i, 'https:')); } catch (_) { throw E('policy', 'Alamat kalender tidak valid.'); }
  if (u.protocol !== 'https:' || !ICS_HOST.test(u.hostname) || u.port || u.username) throw E('policy', 'Hanya alamat kalender Google, Outlook, atau iCloud (https).');
  let r; try { r = await (f || fetch)(u.href, { redirect: 'error', signal: AbortSignal.timeout(15000) }); } catch (_) { throw E('EIO', 'Kalender tidak terjangkau.'); }
  if (!r.ok) throw E('EIO', 'Kalender menolak (kode ' + r.status + '). Periksa alamat rahasianya.'); const t = await r.text(); if (!/BEGIN:VCALENDAR/i.test(t)) throw E('EIO', 'Alamat itu bukan kalender .ics.'); return { text: t.slice(0, 3e6) };
}
export const _files = { win: path.join(DIR, 'pilot-win.ps1'), mac: path.join(DIR, 'pilot-mac.js'), exists: () => fs.existsSync(path.join(DIR, 'pilot-win.ps1')) };
