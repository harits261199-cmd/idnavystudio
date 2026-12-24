// Agen laptop: primitif berkas/OS yang AMAN, dijalankan di komputer tempat server ini berjalan.
//
// Prinsip (sama dengan alat "perangkat" di aplikasi, dan kebijakan jalurnya memakai berkas yang SAMA: src/18-devpolicy.js):
//  • mati bila LAPTOP_AGENT kosong; "baca" = hanya membaca/membuka; "penuh" = boleh menulis/menyalin/memindah/membuang ke Tempat Sampah.
//  • hanya di dalam folder rumah pengguna; folder & berkas kredensial diblokir; berkas eksekusi tidak boleh dibuat/diubah;
//    tautan simbolik yang keluar dari rumah ditolak.
//  • TIDAK ada eksekusi perintah bebas. Aplikasi hanya dari daftar tetap (APPS); tautan hanya https.
//  • konfirmasi di layar untuk aksi yang mengubah data dilakukan aplikasi (di luar kendali model); server menegakkan mode & jalur.
//  • setiap aksi bermakna dicatat di laptop-audit.log (tanpa isi berkas).
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { spawn as nodeSpawn, exec as nodeExec } from 'node:child_process';

const here = import.meta.dirname;
const polSrc = [path.join(here, 'devpolicy-nk.js'), path.join(here, '../../src/18-devpolicy.js')].find(p => fs.existsSync(p));
if (!polSrc) throw new Error('18-devpolicy.js tidak ditemukan');
const pctx = { console }; pctx.globalThis = pctx; vm.createContext(pctx); vm.runInContext(fs.readFileSync(polSrc, 'utf8'), pctx, { filename: '18-devpolicy.js' });
const { checkPath, EXEC_EXT, SEARCH_SKIP } = pctx.NK.devpolicy; const { APPS, appNames } = pctx.NK.devapps;

export const parseMode = v => { v = String(v || '').trim().toLowerCase(); return ['baca', 'read', 'readonly', 'ro'].includes(v) ? 'baca' : ['penuh', 'full', '1', 'true', 'ya', 'on'].includes(v) ? 'penuh' : 'mati'; };

import { createPilot, sysStatus, fetchICS } from './pilot.mjs';
const PS_TRASH = "Add-Type -AssemblyName Microsoft.VisualBasic; $p=$env:IDNAVY_P; if (Test-Path -LiteralPath $p -PathType Container) { [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteDirectory($p,'OnlyErrorDialogs','SendToRecycleBin') } else { [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile($p,'OnlyErrorDialogs','SendToRecycleBin') }";

/* Pembentuk perintah (murni, diuji). kind: file | dir | url | reveal */
export function openCmd(platform, kind, target) {
  if (platform === 'win32') {
    if (kind === 'dir') return { file: 'explorer.exe', args: [target], ignoreExit: true };
    if (kind === 'reveal') return { file: 'explorer.exe', args: ['/select,"' + target + '"'], verbatim: true, ignoreExit: true };
    return { file: 'rundll32', args: ['url.dll,FileProtocolHandler', target] };
  }
  if (platform === 'darwin') return kind === 'reveal' ? { file: 'open', args: ['-R', target] } : { file: 'open', args: [target] };
  return { file: 'xdg-open', args: [kind === 'reveal' ? path.posix.dirname(target) : target] };
}
export function trashCmd(platform, target) {
  if (platform === 'win32') return { file: 'powershell.exe', args: ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', PS_TRASH], env: { IDNAVY_P: target } };
  if (platform === 'darwin') return { file: 'osascript', args: ['-e', 'on run argv', '-e', 'tell application "Finder" to delete (POSIX file (item 1 of argv))', '-e', 'end run', target] };
  return { file: 'gio', args: ['trash', '--', target] };
}

const E = (code, message) => { const e = new Error(message); e.code = code; return e; };
const flat = x => String(x).replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
const LOGGED = new Set(['fs.readFile', 'fs.writeFile', 'fs.appendFile', 'fs.mkdir', 'fs.copyFile', 'fs.rename', 'fs.search', 'shell.trashItem', 'shell.openPath', 'shell.showItemInFolder', 'app.open', 'link.open', 'remote.media']);
export function mediaCmd(platform, action) {
  const act = String(action || '').trim().toLowerCase();
  if (platform === 'win32') {
    const k = { vol_up: 175, vol_down: 174, mute: 173, play_pause: 179, next: 176, prev: 177 }[act];
    if (k) return { file: 'powershell.exe', args: ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', `(New-Object -ComObject WScript.Shell).SendKeys([char]${k})`] };
    if (/^bright_(?:up|down)$/.test(act)) return { file: 'powershell.exe', args: ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', `$b = (Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightness).CurrentBrightness; $n = [Math]::Max(10, [Math]::Min(100, $b ${act === 'bright_up' ? '+' : '-'} 15)); Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightnessMethods | Invoke-CimMethod -MethodName WmiSetBrightness -Arguments @{ Timeout = 1; Brightness = $n }`] };
    if (act === 'lock') return { file: 'rundll32.exe', args: ['user32.dll,LockWorkStation'] };
    return null;
  }
  if (platform === 'darwin') {
    const m = {
      vol_up: 'set volume output volume ((output volume of (get volume settings)) + 10)',
      vol_down: 'set volume output volume ((output volume of (get volume settings)) - 10)',
      mute: 'set volume output muted (not (output muted of (get volume settings)))'
    }[act];
    if (m) return { file: 'osascript', args: ['-e', m] };
    /* tombol media/kecerahan Mac adalah kejadian NX (bukan key code: kode 16/17/18 di System Events adalah huruf Y, T, dan angka 1) */
    const nx = { play_pause: 16, next: 17, prev: 18, bright_up: 2, bright_down: 3 }[act];
    if (nx != null) return { file: 'osascript', args: ['-l', 'JavaScript', '-e', `ObjC.import('Cocoa'); [0xa00, 0xb00].forEach(function (f) { var e = $.NSEvent.otherEventWithTypeLocationModifierFlagsTimestampWindowNumberContextSubtypeData1Data2(14, { x: 0, y: 0 }, f, 0, 0, $(), 8, (${nx} << 16) | f, -1); $.CGEventPost(0, e.CGEvent); });`] };
    if (act === 'lock') return { file: 'pmset', args: ['displaysleepnow'] };
    return null;
  }
  const lx = { vol_up: ['pactl', ['set-sink-volume', '@DEFAULT_SINK@', '+10%']], vol_down: ['pactl', ['set-sink-volume', '@DEFAULT_SINK@', '-10%']], mute: ['pactl', ['set-sink-mute', '@DEFAULT_SINK@', 'toggle']], play_pause: ['playerctl', ['play-pause']], next: ['playerctl', ['next']], prev: ['playerctl', ['previous']], lock: ['loginctl', ['lock-session']] }[act];
  return lx ? { file: lx[0], args: lx[1] } : null;
}
const WRITE = new Set(['fs.writeFile', 'fs.appendFile', 'fs.mkdir', 'fs.copyFile', 'fs.rename', 'shell.trashItem']);
const MAX_READ = 2100000, MAX_WRITE = 400000;

export function createLaptop(env, opts) {
  env = env || {}; opts = opts || {};
  const mode = parseMode(env.LAPTOP_AGENT), platform = opts.platform || process.platform, home = opts.home || os.homedir();
  const spawn = opts.spawn || nodeSpawn, exec = opts.exec || nodeExec;
  const logFile = opts.logFile || env.LAPTOP_LOG || path.join(here, '..', 'laptop-audit.log');
  const sep = platform === 'win32' ? '\\' : '/';
  let realHome = null;

  const audit = (rec) => {
    try {
      try { if (fs.statSync(logFile).size > 5e6) fs.renameSync(logFile, logFile + '.1'); } catch (_) {}
      fs.appendFileSync(logFile, JSON.stringify(Object.assign({ t: new Date().toISOString() }, rec)) + '\n', { mode: 0o600 });
    } catch (_) {}
  };
  const openUrl = u => run(openCmd(platform, 'url', u), { detach: true });
  const pilot = createPilot(env, Object.assign({ platform, allowed: mode === 'penuh', audit, openUrl, spawn: opts.pilotSpawn }, opts.pilot || {}));
  const exists = async p => { try { await fsp.lstat(p); return true; } catch (_) { return false; } };
  const parentOf = abs => abs.slice(0, Math.max(abs.lastIndexOf(sep), 0)) || sep;

  async function guard(p, write, c) {
    if (write && mode !== 'penuh') throw E('read_only', 'Akses laptop hanya-baca (LAPTOP_AGENT=baca). Ubah ke "penuh" di .env untuk mengizinkan perubahan.');
    const r = checkPath(p, { home, platform, write: !!write });
    if (c) c.show = r.show;
    if (!realHome) { try { realHome = await fsp.realpath(home); } catch (_) { realHome = home; } }
    const ex = await exists(r.abs); const probe = ex ? r.abs : parentOf(r.abs);
    let real = null; try { real = await fsp.realpath(probe); } catch (_) { real = null; }
    if (real && flat(real) !== flat(realHome)) {
      try { checkPath(real, { home: realHome, platform, write: ex && !!write }); } catch (_) { throw E('policy', 'Tautan simbolik mengarah ke lokasi yang dilindungi atau di luar folder pengguna.'); }
    }
    r.exists = ex; return r;
  }

  function run(cmd, o) {
    o = o || {};
    return new Promise((resolve, reject) => {
      let done = false; const end = f => { if (!done) { done = true; clearTimeout(tm); f(); } };
      let child; try { child = spawn(cmd.file, cmd.args, { stdio: 'ignore', windowsHide: true, windowsVerbatimArguments: !!cmd.verbatim, env: Object.assign({}, process.env, cmd.env || {}) }); } catch (e) { return reject(e); }
      const tm = setTimeout(() => end(() => { try { child.kill && child.kill(); } catch (_) {} resolve(true); }), o.timeout || 8000);
      child.on('error', e => end(() => reject(E('ENOSYS', cmd.file + ' tidak tersedia di komputer ini.'))));
      child.on('exit', code => end(() => (code === 0 || code == null || cmd.ignoreExit) ? resolve(true) : reject(E('EIO', 'kode keluar ' + code))));
      if (child.unref && o.detach) child.unref();
    });
  }

  async function search(rootAbs, q) {
    const hits = [], queue = [{ abs: rootAbs, d: 0 }]; let seen = 0; const t0 = Date.now();
    while (queue.length && hits.length < 40 && seen < 4000 && Date.now() - t0 < 7000) {
      const cur = queue.shift(); let ents; try { ents = await fsp.readdir(cur.abs, { withFileTypes: true }); } catch (_) { continue; }
      for (const e of ents) {
        seen++; const low = e.name.toLowerCase(); if (e.name.startsWith('.') || SEARCH_SKIP.has(low)) continue;
        const full = cur.abs + sep + e.name; try { checkPath(full, { home, platform }); } catch (_) { continue; }
        if (low.includes(q)) hits.push({ p: '~' + full.slice(home.length).replace(/\\/g, '/'), d: e.isDirectory() ? 1 : 0 });
        if (e.isDirectory() && !e.isSymbolicLink() && cur.d < 4) queue.push({ abs: full, d: cur.d + 1 });
      }
    }
    return { hits, complete: !queue.length && seen < 4000 };
  }

  const str = (v, n) => String(v == null ? '' : v).slice(0, n || 1000);

  async function dispatch(op, a, c) {
    switch (op) {
      case 'os.homedir': return home;
      case 'os.arch': return os.arch();
      case 'os.info': return { cpus: os.cpus().length, totalmem: os.totalmem(), uptime: Math.round(os.uptime()) };
      case 'fs.exists': { const r = await guard(a.p, false, c); return r.exists; }
      case 'fs.realpath': { const r = await guard(a.p, false, c); return r.exists ? await fsp.realpath(r.abs) : r.abs; }
      case 'fs.stat': { const r = await guard(a.p, false, c); const st = await fsp.stat(r.abs); return { isDirectory: st.isDirectory(), size: st.size, mtimeMs: st.mtimeMs }; }
      case 'fs.readdir': {
        const r = await guard(a.p, false, c); const ents = await fsp.readdir(r.abs, { withFileTypes: true }); const out = [];
        for (const e of ents) {
          try { checkPath(r.abs + sep + e.name, { home, platform }); } catch (_) { continue; }          // entri terlarang tidak pernah dikirim
          const o = { name: e.name, isDirectory: e.isDirectory(), isSymbolicLink: e.isSymbolicLink() };
          if (!o.isDirectory && out.length < 200) { try { const st = await fsp.stat(r.abs + sep + e.name); o.size = st.size; o.mtimeMs = st.mtimeMs; } catch (_) {} }
          out.push(o); if (out.length >= 2000) break;
        }
        return out;
      }
      case 'fs.readFile': {
        const r = await guard(a.p, false, c); const st = await fsp.stat(r.abs); if (st.isDirectory()) throw E('EISDIR', 'itu folder'); if (st.size > MAX_READ) throw E('EFBIG', 'berkas terlalu besar');
        return { b64: (await fsp.readFile(r.abs)).toString('base64') };
      }
      case 'fs.writeFile': case 'fs.appendFile': {
        const r = await guard(a.p, true, c); const text = String(a.text == null ? '' : a.text); if (!text.length || text.length > MAX_WRITE) throw E('EFBIG', 'isi kosong atau terlalu panjang');
        if (await exists(r.abs) && (await fsp.stat(r.abs)).isDirectory()) throw E('EISDIR', 'itu folder');
        if (op === 'fs.appendFile') await fsp.appendFile(r.abs, text, 'utf8'); else await fsp.writeFile(r.abs, text, 'utf8'); return true;
      }
      case 'fs.mkdir': { const r = await guard(a.p, true, c); await fsp.mkdir(r.abs, { recursive: true }); return true; }
      case 'fs.copyFile': { const s = await guard(a.p, false, c), d = await guard(a.to, true, c); if (mode !== 'penuh') throw E('read_only', 'Akses laptop hanya-baca.'); if (!s.exists) throw E('ENOENT', 'sumber tidak ada'); if (d.exists) throw E('EEXIST', 'tujuan sudah ada'); await fsp.copyFile(s.abs, d.abs, fs.constants.COPYFILE_EXCL); return true; }
      case 'fs.rename': { const s = await guard(a.p, true, c), d = await guard(a.to, true, c); if (!s.exists) throw E('ENOENT', 'sumber tidak ada'); if (d.exists) throw E('EEXIST', 'tujuan sudah ada'); await fsp.rename(s.abs, d.abs); return true; }
      case 'fs.search': { const r = await guard(a.p, false, c); const q = str(a.q, 80).toLowerCase().trim(); if (q.length < 2) throw E('policy', 'Kata pencarian minimal 2 huruf.'); return await search(r.abs, q); }
      case 'shell.trashItem': { const r = await guard(a.p, true, c); if (!r.exists) throw E('ENOENT', 'tidak ditemukan'); await run(trashCmd(platform, r.abs), { timeout: 20000 }); return true; }
      case 'shell.openPath': {
        const r = await guard(a.p, false, c); if (!r.exists) throw E('ENOENT', 'tidak ditemukan');
        const st = await fsp.stat(r.abs); if (!st.isDirectory() && EXEC_EXT.test(r.abs)) throw E('policy', 'Program atau skrip tidak dibuka oleh asisten.');
        await run(openCmd(platform, st.isDirectory() ? 'dir' : 'file', r.abs), { detach: true }); return true;
      }
      case 'shell.showItemInFolder': { const r = await guard(a.p, false, c); if (!r.exists) throw E('ENOENT', 'tidak ditemukan'); await run(openCmd(platform, 'reveal', r.abs), { detach: true }); return true; }
      case 'app.open': {
        const map = APPS[platform]; if (!map) throw E('ENOSYS', 'Membuka aplikasi belum didukung di sistem ini.');
        const hit = map[str(a.key, 40)]; c.show = str(a.key, 40); if (!hit) throw E('policy', 'Aplikasi tidak ada di daftar yang diizinkan.');
        return await new Promise(res => exec(hit[1], { timeout: 8000, windowsHide: true }, err => res(!err)));
      }
      case 'link.open': {
        const raw = str(a.url, 600); const BADCH = /[\u0000-\u0020"<>\\]/; let u; try { u = new URL(raw); } catch (_) { throw E('policy', 'Alamat tidak valid.'); }
        if (u.protocol !== 'https:' || !u.hostname || BADCH.test(raw) || BADCH.test(u.href)) throw E('policy', 'Hanya alamat https yang valid yang dibuka.');
        c.show = u.origin; await run(openCmd(platform, 'url', u.href), { detach: true }); return true;
      }
      case 'remote.media': {
        const act = str(a.action, 24).toLowerCase();
        const cmd = mediaCmd(platform, act);
        if (!cmd) throw E('policy', 'Aksi remote tidak dikenal.');
        c.show = act;
        await run(cmd, { timeout: 6000, ignoreExit: true });
        return { ok: true, action: act };
      }
      case 'pilot.screen': return pilot.screen();
      case 'pilot.act': return pilot.act({ cmd: str(a.cmd, 12), name: str(a.name, 300), n: +a.n || 0, how: str(a.how, 8), text: str(a.text, 500), keys: str(a.keys, 40), dir: str(a.dir, 6), ms: +a.ms || 0, screen: +a.screen || 0, ticket: str(a.ticket, 64) });
      case 'pilot.ocr': return pilot.ocr();
      case 'pilot.clip': return pilot.clip();
      case 'sys.status': return (opts.sysStatus || sysStatus)({ platform });
      case 'ics.fetch': return fetchICS(str(a.url, 600), opts.fetch);
      default: throw E('bad_request', 'Operasi tidak dikenal: ' + str(op, 40));
    }
  }

  return {
    mode, enabled: mode !== 'mati', platform, home, pilot,
    info() { return { enabled: mode !== 'mati', mode, platform, arch: os.arch(), home, host: os.hostname(), apps: appNames(platform), pilot: { on: pilot.enabled, supported: pilot.supported } }; },
    async rpc(op, args) {
      op = String(op || ''); args = args && typeof args === 'object' ? args : {};
      if (mode === 'mati') throw E('laptop_off', 'Akses laptop belum dinyalakan di server (isi LAPTOP_AGENT=baca atau penuh di .env).');
      const c = { show: null };
      try {
        if (WRITE.has(op) && mode !== 'penuh') throw E('read_only', 'Akses laptop hanya-baca (LAPTOP_AGENT=baca). Ubah ke "penuh" di .env untuk mengizinkan perubahan.');
        const result = await dispatch(op, args, c);
        if (LOGGED.has(op)) audit({ op, p: c.show, ok: true });
        return result;
      } catch (e) {
        if (LOGGED.has(op)) audit({ op, p: c.show, ok: false, err: String(e && e.code || '') + ' ' + String(e && e.message || '').slice(0, 120) });
        throw e;
      }
    }
  };
}
export const _test = { PS_TRASH };
