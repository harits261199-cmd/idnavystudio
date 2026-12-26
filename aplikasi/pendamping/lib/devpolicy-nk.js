/* ID NAVY — 18-devpolicy: kebijakan jalur berkas + daftar aplikasi yang boleh dibuka di komputer pengguna.
   Murni (tanpa akses perangkat). Dipakai di peramban (alat "perangkat" 90-tools.js) DAN di server (server/lib/laptop.mjs) agar kedua sisi
   menerapkan aturan yang sama: hanya folder rumah, folder/berkas kredensial diblokir, berkas eksekusi tidak boleh dibuat/diubah. */
(function (NK) {
'use strict';

const perr = (msg, code) => { const e = new Error(msg); e.code = code || 'policy'; return e; };

/* =====================================================================
   Kebijakan jalur berkas (murni, bisa diuji tanpa perangkat)
   ===================================================================== */
const HOME_DENY = ['.ssh', '.gnupg', '.aws', '.azure', '.kube', '.docker', '.password-store', '.mozilla', '.thunderbird', '.claude', '.config', '.local', '.cache', '.var', '.npm', '.gradle', '.m2', 'appdata', 'application data', 'ntuser.dat'];
const SENSITIVE_NAME = /^(?:\.env(?:\..*)?|\.npmrc|\.netrc|\.pypirc|\.git-credentials|\.gitconfig|\.bash_history|\.zsh_history|\.python_history|\.psql_history|id_(?:rsa|dsa|ecdsa|ed25519)(?:\.pub)?|known_hosts|authorized_keys|wallet\.dat|logins\.json|key[34]\.db|login data(?: for account)?|cookies(?:-journal)?|web data|local state|secure preferences|ntuser\.dat.*)$/i;
const SENSITIVE_EXT = /\.(?:pem|key|p12|pfx|kdbx|keychain|keychain-db|keystore|jks|ovpn|asc|gpg|pgp|ppk|der|cer|crt)$/i;
const SENSITIVE_WORD = /(?:password|passwd|kata[ _-]?sandi|credential|secret|api[ _-]?key|private[ _-]?key|seed[ _-]?phrase|recovery[ _-]?(?:key|code)|\btoken\b|\.token$)/i;
const EXEC_EXT = /\.(?:exe|dll|sys|bat|cmd|ps1|psm1|vbs|vbe|wsf|wsh|hta|lnk|scr|msi|msp|com|cpl|reg|app|pkg|dmg|jar|scpt|command|url|appref-ms|desktop|sh|bash|zsh|workflow|action|inf|gadget|msc|pif|application)$/i;
const BINARY_EXT = /\.(?:png|jpe?g|gif|webp|bmp|ico|heic|tiff?|pdf|docx?|xlsx?|pptx?|odt|ods|odp|zip|rar|7z|gz|tar|bz2|xz|iso|mp3|wav|flac|m4a|aac|ogg|mp4|mkv|avi|mov|webm|exe|dll|bin|dat|db|sqlite|class|o|so|dylib|ttf|otf|woff2?|psd|ai|sketch|apk|ipa)$/i;
const SEARCH_SKIP = new Set(['node_modules', '$recycle.bin', 'system volume information', '.git', '__pycache__', '.venv', 'venv', '.gradle', '.idea']);

function splitPath(p, platform, home) {
  if (typeof p !== 'string') throw perr('Lokasi tidak valid.');
  let s = p.trim();
  if (!s) throw perr('Lokasi kosong.');
  if (s.length > 400 || /[\u0000-\u001f]/.test(s)) throw perr('Lokasi tidak valid.');
  const win = platform === 'win32';
  if (win) { s = s.replace(/\\/g, '/'); if (/^\/\/\?\/UNC\//i.test(s)) throw perr('Lokasi jaringan tidak diizinkan.'); if (s.startsWith('//?/')) s = s.slice(4); } else if (s.includes('\\')) throw perr('Lokasi tidak valid.');
  const h = String(home || '').replace(/\\/g, '/').replace(/\/+$/, '');
  if (!h) throw perr('Folder rumah belum diketahui.');
  if (s === '~') s = h; else if (s.startsWith('~/')) s = h + '/' + s.slice(2);
  else if (!(s.startsWith('/') || /^[A-Za-z]:\//.test(s))) s = h + '/' + s;
  if (win && s.startsWith('//')) throw perr('Lokasi jaringan tidak diizinkan.');
  const m = /^([A-Za-z]:)?(\/.*)$/.exec(s); if (!m) throw perr('Lokasi tidak valid.');
  const segs = [];
  for (const x of m[2].split('/')) {
    if (!x || x === '.') continue;
    if (x === '..') { segs.pop(); continue; }
    if (/[<>:"|?*]/.test(x)) throw perr('Lokasi mengandung karakter yang tidak diizinkan.');
    if (win && (/[. ]$/.test(x) || /~\d/.test(x))) throw perr('Lokasi tidak diizinkan (nama berakhiran titik/spasi atau nama pendek).');
    segs.push(x);
  }
  return { drive: (m[1] || '').toUpperCase(), segs };
}
const same = (a, b, ci) => ci ? a.toLowerCase() === b.toLowerCase() : a === b;

/* Memeriksa & menormalkan sebuah jalur. opts: {home, platform, write}. Mengembalikan {abs, rel, show}. */
function checkPath(p, opts) {
  const { home, platform } = opts; const ci = platform === 'win32' || platform === 'darwin';
  const t = splitPath(p, platform, home), h = splitPath(home, platform, home);
  if (t.drive !== h.drive) throw perr('Hanya folder pengguna (rumah) yang dapat diakses.');
  if (t.segs.length < h.segs.length || !h.segs.every((s, i) => same(s, t.segs[i], ci))) throw perr('Hanya folder pengguna (rumah) yang dapat diakses.');
  const rel = t.segs.slice(h.segs.length);
  const top = (rel[0] || '').toLowerCase();
  if (HOME_DENY.includes(top) || (platform === 'darwin' && top === 'library')) throw perr('Lokasi itu dilindungi (berisi data aplikasi atau kredensial).');
  for (const s of rel) if (s.toLowerCase() === '.git') throw perr('Folder .git dilindungi.');
  const base = rel[rel.length - 1] || '';
  if (base && (SENSITIVE_NAME.test(base) || SENSITIVE_EXT.test(base) || SENSITIVE_WORD.test(base))) throw perr('Berkas itu tampak berisi kredensial atau kunci rahasia, jadi dilindungi.');
  if (opts.write) {
    if (!rel.length) throw perr('Tidak boleh mengubah folder rumah itu sendiri.');
    for (const s of rel) if (s.startsWith('.')) throw perr('Berkas/folder tersembunyi (diawali titik) tidak boleh diubah.');
    if (EXEC_EXT.test(base)) throw perr('Berkas program/skrip eksekusi tidak boleh dibuat atau diubah oleh asisten.');
  }
  const sep = platform === 'win32' ? '\\' : '/';
  const abs = (platform === 'win32' ? t.drive + '\\' + t.segs.join('\\') : '/' + t.segs.join('/'));
  return { abs, rel, show: '~' + (rel.length ? '/' + rel.join('/') : ''), sep };
}
NK.devpolicy = { checkPath, HOME_DENY, EXEC_EXT, BINARY_EXT, SEARCH_SKIP };

/* aplikasi yang boleh dibuka (perintah tetap; tidak pernah menyisipkan teks dari model) */
const APPS = {
  win32: {
    kalkulator: ['Kalkulator', 'start "" calc'], calculator: ['Kalkulator', 'start "" calc'],
    notepad: ['Notepad', 'start "" notepad'], 'editor teks': ['Notepad', 'start "" notepad'],
    paint: ['Paint', 'start "" mspaint'],
    explorer: ['File Explorer', 'start "" explorer'], 'file explorer': ['File Explorer', 'start "" explorer'], 'penjelajah berkas': ['File Explorer', 'start "" explorer'],
    'task manager': ['Task Manager', 'start "" taskmgr'], 'pengelola tugas': ['Task Manager', 'start "" taskmgr'],
    pengaturan: ['Pengaturan', 'start "" ms-settings:'], settings: ['Pengaturan', 'start "" ms-settings:'],
    chrome: ['Chrome', 'start "" chrome'], 'google chrome': ['Chrome', 'start "" chrome'],
    edge: ['Edge', 'start "" msedge'], firefox: ['Firefox', 'start "" firefox'],
    word: ['Word', 'start "" winword'], excel: ['Excel', 'start "" excel'], powerpoint: ['PowerPoint', 'start "" powerpnt'], outlook: ['Outlook', 'start "" outlook'],
    'snipping tool': ['Snipping Tool', 'start "" snippingtool'], 'potong layar': ['Snipping Tool', 'start "" snippingtool'],
    kamera: ['Kamera', 'start "" microsoft.windows.camera:'], jam: ['Jam & Alarm', 'start "" ms-clock:'],
    spotify: ['Spotify', 'start "" spotify:'], whatsapp: ['WhatsApp', 'start "" whatsapp:'], teams: ['Teams', 'start "" msteams:']
  },
  darwin: {}
};
for (const [k, v] of Object.entries({ kalkulator: 'Calculator', calculator: 'Calculator', textedit: 'TextEdit', 'editor teks': 'TextEdit', safari: 'Safari', chrome: 'Google Chrome', 'google chrome': 'Google Chrome', firefox: 'Firefox', finder: 'Finder', catatan: 'Notes', notes: 'Notes', kalender: 'Calendar', calendar: 'Calendar', mail: 'Mail', pesan: 'Messages', messages: 'Messages', musik: 'Music', music: 'Music', pratinjau: 'Preview', preview: 'Preview', pengaturan: 'System Settings', settings: 'System Settings', word: 'Microsoft Word', excel: 'Microsoft Excel', powerpoint: 'Microsoft PowerPoint', vscode: 'Visual Studio Code', 'vs code': 'Visual Studio Code', spotify: 'Spotify', whatsapp: 'WhatsApp', pengingat: 'Reminders', reminders: 'Reminders', foto: 'Photos', photos: 'Photos', peta: 'Maps', maps: 'Maps' }))
  APPS.darwin[k] = [v, 'open -a "' + v + '"'];

function appNames(platform) { const m = APPS[platform] || {}; return [...new Set(Object.values(m).map(x => x[0]))]; }
NK.devapps = { APPS, appNames };

})(globalThis.NK = globalThis.NK || {});
