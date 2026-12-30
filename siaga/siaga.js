/* ID NAVY — siaga/siaga.js
   (1) Satu tempat bernama MENU untuk semua submenu, di ponsel dan PC.
   (2) Panel Siaga: RJP & AED dengan pemandu waktu, FFA, LSA, keamanan kapal, GMDSS & ORU, dan COLREG dengan animasi.
   (3) Perintah suara dan ketikan untuk membukanya.
   Otak AI, pengenal ucapan, dan mesin suara tidak diubah. Bila folder ini tidak termuat, aplikasi memakai menu lama. Cara memasang ulang: BACA.txt */
(function (NK) {
'use strict';
if (!NK.siaga || !NK.widgets || !NK.ui || !document.currentScript) return;
const S = NK.siaga, P = S.P, W = NK.widgets, h = (...a) => NK.ui.h(...a), $ = (q, r) => (r || document).querySelector(q);
const ID = () => { const c = NK.i18n && NK.i18n.current ? NK.i18n.current() : 'id'; return c === 'id' || c === 'ms'; };
const T = k => (NK.i18n ? NK.i18n.t(k) : k), jeda = ms => new Promise(r => setTimeout(r, ms));
const ucap = t => { try { const x = NK.i18n && NK.i18n.terjemah ? NK.i18n.terjemah(t) : { s: t }; NK.app && NK.app.speak && NK.app.speak(x.s, x.l); } catch (_) {} };
const tenang = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const warna = n => getComputedStyle(document.body).getPropertyValue(n).trim() || '#4dd6ff';
const btn = (t, fn, c) => h('button', { type: 'button', class: 'sg-b' + (c ? ' ' + c : ''), text: t, on: { click: fn } });
const htm = (tag, cls, s) => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = s; return e; };        // s selalu teks tetap dari folder ini, bukan masukan pengguna
if (NK.i18n && NK.i18n.DICT) for (const [l, t] of [['id', 'MENU'], ['ms', 'MENU'], ['en', 'MENU'], ['fr', 'MENU'], ['de', 'MENÜ'], ['es', 'MENÚ']]) if (NK.i18n.DICT[l]) NK.i18n.DICT[l].qMenu = t;

/* =============== ikon =============== */
const IK = {
  jantung: 'M12 20s-7.500-4.700-7.500-10A4.300 4.300 0 0 1 12 7.300 4.300 4.300 0 0 1 19.500 10c0 5.300-7.500 10-7.500 10zM7 12h2.500l1.500-2.500 2 4.500 1.300-2H17', api: 'M12 3c1 3.500 5.500 5.500 5.500 10.500a5.500 5.500 0 0 1-11 0c0-2 1-3.500 2-4.500.3 1.500 1 2.300 1.800 2.500C10 9 10.500 5.500 12 3z', lifebuoy: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM6 6l3.500 3.500M18 6l-3.500 3.500M6 18l3.500-3.500M18 18l-3.500-3.500',
  perisai: 'M12 3l7.500 3v5.500c0 4.500-3.200 7.800-7.500 9.500-4.300-1.700-7.500-5-7.500-9.500V6zM9 12l2.200 2.200L15.500 10', radio: 'M12 13v8M9 21h6M8.500 14.500a5 5 0 1 1 7 0M5.700 17a8.900 8.900 0 1 1 12.600 0M12 11.500v.01', bintang: 'M4 17l4.500-8.500 6 3.500L20 5M8.500 8.500L7 4M4 17l5.500 3 5-8', bendera: 'M5 21V4M5 4.500h13l-3 4 3 4H5', kapal: 'M3.500 14h17l-2.500 5.500H6zM7 14V9.500h9V14M11.500 9.500V5M11.500 5h3', kompas: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM15.500 8.500l-2 5-5 2 2-5z',
  peta: 'M9 5L3.500 7v12.500L9 17.500l6 2 5.500-2V5L15 7zM9 5v12.500M15 7v12.500', target: 'M12 4.500a7.500 7.500 0 1 0 0 15 7.500 7.500 0 0 0 0-15zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM12 2v4M12 18v4M2 12h4M18 12h4', jam: 'M12 6.500a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 10v3.500l2.500 1.500M5 4.500L2.500 7M19 4.500L21.500 7', dokumen: 'M6 3.500h8l4 4v13H6zM14 3.500v4h4M9 12h6M9 15.500h6', media: 'M4 6h16v12H4zM10.500 9.500v5l4-2.500z', kamera: 'M4 8h4l1.500-2.500h5L16 8h4v11H4zM12 10.500a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  pindai: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M7 12h10', nada: 'M9 18V5.500l10-2V16M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM19 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z', senter: 'M8 3.500h8v4l-2 3v10h-4v-10l-2-3zM8 7.500h8M12 13v2', jarak: 'M3 16.500L16.500 3 21 7.500 7.500 21zM7 12.500l2 2M10 9.500l2 2M13 6.500l2 2', bulan: 'M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z', remote: 'M8 3h8v18H8zM12 7v.01M10.500 11h3M10.500 14h3M10.500 17h3', chip: 'M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4', gembok: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3M12 14.500v2', info: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM12 11v5M12 8v.01', kisi: 'M4.500 4.500h6v6h-6zM13.500 4.500h6v6h-6zM4.500 13.500h6v6h-6zM13.500 13.500h6v6h-6z', mundur: 'M14.500 5.500L8 12l6.500 6.500'
};
const ikon = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'sg-ik'); p.setAttribute('d', IK[n]); s.append(p); return s; };

/* =============== gaya =============== */
const CSS = `
html body #app #homeQuick .hq-btn:not([data-k=qMenu]){display:none!important}
html body #app #homeQuick{justify-content:center!important;overflow:visible!important}
html body #app #homeQuick .hq-btn[data-k=qMenu]{display:inline-flex!important;align-items:center;justify-content:center;gap:10px;order:0;min-width:min(260px,72vw);min-height:48px;padding:0 26px;font-size:17px;font-weight:600;letter-spacing:.06em}
.sg-ik{width:22px;height:22px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
#homeQuick .hq-btn[data-k=qMenu] .sg-ik{color:var(--a1)}
.sg{font-size:15px;line-height:1.5;color:var(--text)}.sg button,.sg-p button{font:inherit;color:inherit;cursor:pointer}
.sg-cari{width:100%;min-height:44px;padding:0 14px;border:1px solid var(--line2);border-radius:4px;background:var(--surface2);color:var(--text);font:inherit;font-size:16px;margin:2px 0 4px}.sg-cari::placeholder{color:var(--faint)}
.sg-g{margin:14px 0 7px;font-size:14px;font-weight:600;color:var(--muted)}
.sg-kisi{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:8px}
.sg-u{display:flex;align-items:center;gap:10px;min-height:54px;padding:8px 12px;text-align:left;border:1px solid var(--line);border-radius:4px;background:color-mix(in srgb,var(--a1) 7%,transparent);line-height:1.25}.sg-u:hover,.sg-u:focus-visible{border-color:var(--a1);background:color-mix(in srgb,var(--a1) 16%,transparent)}.sg-u .sg-ik{color:var(--a1)}
.sg-u.utama{grid-column:1/-1;min-height:62px;font-size:17px;font-weight:600;border-color:var(--danger);background:color-mix(in srgb,var(--danger) 16%,transparent)}.sg-u.utama .sg-ik{color:var(--danger);width:28px;height:28px}
.sg-hasil .sg-u{width:100%;margin:6px 0}.sg-hasil small{display:block;color:var(--muted);font-size:13px}
.sg-b{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 15px;border:1px solid var(--line2);border-radius:4px;background:color-mix(in srgb,var(--a1) 8%,transparent);text-decoration:none;color:var(--text);line-height:1.2}.sg-b:hover{border-color:var(--a1)}.sg-b.pri{border-color:var(--a1);background:color-mix(in srgb,var(--a1) 24%,transparent);font-weight:600}.sg-b.bhy{border-color:var(--danger);background:color-mix(in srgb,var(--danger) 26%,transparent);font-weight:600}.sg-b[aria-pressed=true]{border-color:var(--a1);background:color-mix(in srgb,var(--a1) 28%,transparent);font-weight:600}
.sg-br{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.sg-br>.lebar{flex:1 1 100%}
.sg-mulai{width:100%;min-height:60px;font-size:19px}
.sg-seg{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:6px;margin:2px 0 8px}
.sg details.sg-s{border-top:1px solid var(--line)}.sg details.sg-s:last-of-type{border-bottom:1px solid var(--line)}
.sg-s>summary{display:flex;align-items:center;gap:10px;min-height:50px;padding:6px 4px;cursor:pointer;font-weight:600;font-size:16px;list-style:none}.sg-s>summary::-webkit-details-marker{display:none}.sg-s>summary::after{content:"";margin-left:auto;flex:none;width:9px;height:9px;border-right:2px solid var(--a1);border-bottom:2px solid var(--a1);transform:rotate(45deg) translate(-2px,-2px);transition:transform .2s}.sg-s[open]>summary{color:var(--a3)}.sg-s[open]>summary::after{transform:rotate(225deg) translate(-3px,-3px)}
.sg-i{padding:0 4px 16px}.sg-i p{margin:9px 0;color:var(--text)}
.sg ol.sg-n{counter-reset:n;list-style:none;margin:8px 0;padding:0}.sg-n>li{counter-increment:n;position:relative;padding:7px 0 7px 42px;min-height:42px}.sg-n>li::before{content:counter(n);position:absolute;left:0;top:7px;width:29px;height:29px;display:grid;place-items:center;border:1.5px solid var(--a1);border-radius:50%;color:var(--a1);font-weight:600;font-size:15px}.sg-n b{display:block;font-weight:600;font-size:16px;line-height:1.35;padding-top:3px}.sg-n span{display:block;color:var(--muted);line-height:1.45}
.sg ul.sg-l{margin:8px 0;padding-left:20px}.sg-l li{margin:5px 0}
.sg-tb{overflow-x:auto;margin:10px 0;-webkit-overflow-scrolling:touch}.sg-tb table{width:100%;border-collapse:collapse;font-size:14.5px;line-height:1.38}.sg-tb th{text-align:left;font-weight:600;color:var(--muted);padding:6px 9px 6px 0;border-bottom:1px solid var(--line2);vertical-align:bottom}.sg-tb td{padding:7px 9px 7px 0;border-bottom:1px solid var(--line);vertical-align:top}.sg-tb td:first-child{font-weight:600}.sg-tb th:last-child,.sg-tb td:last-child{padding-right:0}
.sg-ing{margin:11px 0;padding:10px 13px;background:color-mix(in srgb,var(--a1) 13%,transparent);border-radius:4px;font-weight:600}.sg-ing small{display:block;font-weight:400;color:var(--muted);font-size:13px}
.sg-was{margin:11px 0;padding:10px 13px;border:1px solid var(--warn,#ffc457);border-radius:4px;background:color-mix(in srgb,var(--warn,#ffc457) 11%,transparent)}
.sg-kaki{margin-top:16px;color:var(--muted);font-size:13.5px}.sg-kaki a{color:var(--a3)}.sg-kaki li{margin:4px 0;overflow-wrap:anywhere}.sg-kaki summary{cursor:pointer;min-height:36px;display:flex;align-items:center}
.sg-ktu{min-height:210px;display:flex;flex-direction:column;justify-content:center;gap:14px;text-align:center;padding:22px 16px;border:1px solid var(--line2);border-radius:4px;background:var(--surface2);margin:10px 0}.sg-ktu q{quotes:none;font-size:20px;line-height:1.35;font-weight:600}.sg-ktu output{font-size:19px;line-height:1.4;color:var(--a3)}
.sg-cv{display:block;width:min(100%,calc(44dvh*100/64));margin:0 auto;aspect-ratio:100/64;border-radius:4px;border:1px solid var(--line2);background:#04202e}.sg-kt{min-height:3em;margin:8px 0;font-weight:600}
.sg-pil{width:100%;min-height:46px;padding:0 12px;border:1px solid var(--line2);border-radius:4px;background:var(--sheet);color:var(--text);font:inherit;font-size:16px}
.sg-lp{display:grid;grid-template-columns:320fr 92fr;gap:8px;margin:8px auto;max-width:max(300px,68dvh)}.sg-lp svg{display:block;width:100%;height:auto;border-radius:4px;border:1px solid var(--line)}
.sg-bn{display:grid;grid-template-columns:1fr auto auto;align-items:center;gap:10px;width:100%;min-height:50px;padding:7px 4px;text-align:left;border:0;border-bottom:1px solid var(--line);background:none;line-height:1.3}.sg-bn:hover{background:color-mix(in srgb,var(--a1) 10%,transparent)}.sg-bn i{display:flex;gap:4px;align-items:center}.sg-bn i s{display:block;height:9px;width:9px;border-radius:5px;background:var(--muted)}.sg-bn i s.p{width:30px}.sg-bn i s.g{width:30px;height:13px;border-radius:2px;background:none;border:1.5px solid var(--muted)}.sg-bn i s.on{background:var(--a1);border-color:var(--a1)}.sg-bn em{font-style:normal;color:var(--a1);font-size:14px;min-width:44px;text-align:right}
.sg-f{display:grid;grid-template-columns:1fr 1fr;gap:8px 10px;margin:8px 0}.sg-f label{font-size:14px;color:var(--muted)}.sg-f .l{grid-column:1/-1}.sg-f input,.sg-f select{display:block;width:100%;min-height:44px;margin-top:3px;padding:0 11px;border:1px solid var(--line2);border-radius:4px;background:var(--sheet);color:var(--text);font:inherit;font-size:16px}
.sg-ps{padding:13px 14px;border:1px solid var(--line2);border-radius:4px;background:var(--surface2);font-size:17px;line-height:1.55;white-space:pre-line}.sg-ps b{color:var(--a1)}
.sg-kait{display:flex;flex-wrap:wrap;gap:8px;margin:2px 0 10px}.sg-kait .sg-b{min-height:40px;font-size:14.5px}
.wd-h .sg-kbl{margin-left:auto;min-height:36px;padding:0 12px 0 7px;gap:3px;font-size:14px;letter-spacing:.03em;text-transform:none;font-family:var(--font,inherit)}.sg-kbl .sg-ik{width:18px;height:18px}.wd-h .sg-kbl{white-space:nowrap;flex:none}
.sg-torso{display:block;width:min(100%,270px);margin:10px auto}
body[data-dock=menu] #dock,body[data-dock^=sg-] #dock{max-height:none}
@media(max-width:979px){html body[data-view=home][data-dock=menu] .orbbox,html body[data-view=home][data-dock^=sg-] .orbbox{height:clamp(84px,14dvh,130px)!important}html body[data-dock=menu] .tele,html body[data-dock^=sg-] .tele{display:none!important}}
/* pemandu RJP: layar penuh */
.sg-p{position:fixed;inset:0;z-index:900;display:flex;flex-direction:column;gap:10px;padding:calc(env(safe-area-inset-top) + 10px) 16px calc(env(safe-area-inset-bottom) + 12px);background:#0a0305;color:#fff;overflow-y:auto;font-size:16px;line-height:1.4;--line2:rgba(255,255,255,.36);--a1:#ff6b7d;--text:#fff;--muted:#e3c4ca}
.sg-p header{display:flex;align-items:center;gap:12px}.sg-p header b{font-size:18px}.sg-p header time{margin-left:auto;font-size:18px;font-variant-numeric:tabular-nums}
.sg-p .bul{position:relative;flex:1 1 250px;min-height:230px;display:grid;place-items:center;text-align:center}.sg-p .bul svg{position:absolute;inset:0;margin:auto;height:100%;max-width:100%;aspect-ratio:1}.sg-p .jrk{fill:color-mix(in srgb,#ff3b52 30%,#0a0305);transform-origin:100px 100px}.sg-p.napas .jrk{fill:#0d4d69}.sg-p .lng{fill:none;stroke:rgba(255,255,255,.17);stroke-width:7}.sg-p .maju{fill:none;stroke:#fff;stroke-width:7;stroke-linecap:round;transform:rotate(-90deg);transform-origin:100px 100px}
.sg-p .teks{position:relative;display:grid;gap:2px;justify-items:center}.sg-p .teks strong{font-size:clamp(84px,17vh,150px);line-height:.95;font-weight:700;font-variant-numeric:tabular-nums}.sg-p .teks span{font-size:clamp(24px,4vh,34px);font-weight:700}.sg-p .teks small{font-size:17px;color:var(--muted)}
.sg-p .per{text-align:center;font-size:19px;font-weight:600;min-height:2.8em;display:grid;place-items:center}
.sg-p .sg-br{margin:0}.sg-p .sg-br>*{flex:1 1 30%}.sg-p .sg-b{min-height:54px;font-size:17px;background:rgba(255,255,255,.09)}.sg-p .sg-b.pri{background:#c81e37;border-color:#ff6b7d}.sg-p .sg-b.aed{background:#0b6b3f;border-color:#3ee6a0}
.sg-p .atur{display:grid;gap:12px;margin:auto 0;width:100%;max-width:560px;align-self:center}.sg-p .atur h3{margin:0 0 -4px;font-size:16px;font-weight:600;color:var(--muted)}.sg-p .cat{max-width:560px;width:100%;align-self:center}.sg-p .cat li{margin:5px 0}
.sg-p .kotak{border:1px solid #3ee6a0;border-radius:4px;padding:12px 14px;background:#052b1c;font-size:18px}.sg-p .kotak ol{margin:4px 0;padding-left:24px}.sg-p .kotak li{margin:4px 0}
@media(min-width:900px){.sg-p{padding-left:max(16px,calc(50vw - 460px));padding-right:max(16px,calc(50vw - 460px))}}
@media(orientation:landscape) and (max-height:520px){.sg-p .bul{min-height:150px}.sg-p .teks strong{font-size:64px}.sg-p .teks span{font-size:20px}}
@media(min-width:980px){.sg-cv{width:min(100%,calc(35dvh*100/64))}.sg-kisi{grid-template-columns:repeat(auto-fill,minmax(184px,1fr))}}
@media(max-width:360px){.sg-kisi{grid-template-columns:1fr 1fr}.sg-u{padding:8px;gap:7px}}
@media(prefers-reduced-motion:reduce){.sg-s>summary::after{transition:none}}`;
document.head.append(h('style', { id: 'siaga-gaya', text: CSS }));

/* =============== MENU =============== */
const buka = (k, d) => () => W.show(k, d || {}), kirim = q => () => { W.hide('user'); NK.app && NK.app.submit && NK.app.submit(q); };
/* unsur ke-7 ("anjungan"): berada di dalam panel lain, jadi tidak tampil di kisi MENU tetapi tetap ditemukan lewat kolom cari */
const GRUP = [
  ['Darurat dan keselamatan', 'Emergency and safety', [['jantung', 'RJP dan AED', 'CPR and AED', buka('sg-rjp'), 'utama'], ['api', 'Pemadam kebakaran (FFA)', 'Fire-fighting (FFA)', buka('sg-ffa')], ['lifebuoy', 'Alat keselamatan (LSA)', 'Life-saving (LSA)', buka('sg-lsa')]]],
  ['Navigasi', 'Navigation', [['kapal', 'COLREG', 'COLREG', buka('sg-colreg')], ['kompas', '#qAnjungan', '', buka('anjungan')], ['target', 'Papan Olah Gerak (POG)', 'Maneuvering board', () => NK.pog.tampil(), '', () => !!NK.pog, 'anjungan'], ['bintang', 'Rasi Bintang', 'Constellations', () => NK.langit.tampil(), '', () => !!NK.langit, 'anjungan'], ['jarak', 'LiDAR dan sensor', 'LiDAR and sensors', buka('lidar'), '', null, 'anjungan'], ['peta', '#qMap', '', buka('navigasi')]]],
  ['Komunikasi dan keamanan kapal', 'Communications and ship security', [['radio', 'GMDSS dan ORU', 'GMDSS and GOC', buka('sg-gmdss')], ['perisai', 'Keamanan kapal: SSO, SDSD, SAT', 'Ship security: SSO, SDSD, SAT', buka('sg-isps')], ['bendera', 'Isyarat, kapal, dan pangkat', 'Signals, ships and ranks', buka('navyref')], ['target', '#qTaktis', '', buka('taktis')]]],
  ['Kerja harian', 'Daily work', [['jam', '#qAgenda', '', buka('agenda')], ['dokumen', '#qDoc', '', buka('dokumen')], ['media', '#qMedia', '', buka('media')], ['kamera', 'Kamera dan ukur', 'Camera and measure', buka('kamera-pro')], ['pindai', 'Pindai dan kenali', 'Scan and identify', buka('pindai')], ['nada', 'Kenali lagu', 'Identify a song', buka('lagu')]]],
  ['Alat perangkat', 'Device tools', [['target', 'Mode Pilot (tanpa sentuh)', 'Pilot mode (touch-free)', () => { W.hide('user'); NK.modePilot.nyala({ ketuk: true }); }, '', () => !!NK.modePilot], ['senter', '#qFlash', '', buka('senter')], ['bulan', 'Mode malam', 'Night mode', buka('infrared')], ['remote', 'Remote laptop', 'Laptop remote', buka('remote')], ['chip', 'Perangkat saya', 'My device', buka('perangkat')], ['dokumen', 'Papan Tulis', 'Whiteboard', buka('papan')], ['gembok', '#qSec', '', buka('keamanan')], ['info', 'Pembaruan', 'Updates', buka('pembaruan'), '', () => !!NK.kabar], ['info', '#qAbout', '', buka('penjelasan')]]]
];
if (NK.i18n && NK.i18n.on) NK.i18n.on(() => { const b = document.querySelector('.sg-kbl'); if (b) b.lastChild.nodeValue = T('qMenu'); });
const nama = (a, b) => a[0] === '#' ? T(a.slice(1)) : ID() ? a : b;
const ubin = ([ic, a, b, fn, c]) => { const e = h('button', { type: 'button', class: 'sg-u' + (c ? ' ' + c : ''), on: { click: () => { try { fn(); } catch (_) {} } } }, h('span', { text: nama(a, b) })); e.prepend(ikon(ic)); return e; };
function menu() {
  const f = h('div', { class: 'sg' }), isi = h('div'), hasil = h('div', { class: 'sg-hasil', 'aria-live': 'polite' });
  const cari = h('input', { type: 'search', class: 'sg-cari', placeholder: ID() ? 'Cari: APAR, SART, aturan 15' : 'Search', 'aria-label': ID() ? 'Cari di menu' : 'Search the menu', autocomplete: 'off', on: { input: () => {
    const q = rapi(cari.value); isi.hidden = !!q; hasil.replaceChildren(); if (!q) return;
    const kata = q.split(' '), ada = s => kata.every(w => s.includes(w));
    for (const g of GRUP) for (const u of g[2]) if ((!u[5] || u[5]()) && ada(rapi(nama(u[1], u[2])))) hasil.append(ubin(u));
    const t = []; for (const p in P) for (const s of P[p].sek) { const j = rapi(s.j), k = s.k.join(' ') + (ID() || !NK.i18n.terjemah ? '' : ' ' + rapi(NK.i18n.terjemah(s.j).s)); const n = j.startsWith(q) || s.k.includes(q) ? 3 : ada(j) ? 2 : ada(j + ' ' + k) ? 1 : 0; if (n) t.push([n, p, s]); }
    t.sort((a, b) => b[0] - a[0]).slice(0, 12).forEach(([, p, s]) => hasil.append(h('button', { type: 'button', class: 'sg-u', on: { click: buka('sg-' + p, { view: s.id }) } }, h('span', null, s.j, h('small', { text: P[p].judul })))));
    if (!hasil.firstChild) hasil.append(h('p', { text: ID() ? 'Tidak ada yang cocok. Coba kata lain, atau tanyakan langsung.' : 'No match.' }));
  } } });
  for (const [a, b, u] of GRUP) isi.append(h('h3', { class: 'sg-g', text: ID() ? a : b }), h('div', { class: 'sg-kisi' }, u.filter(q => !q[6] && (!q[5] || q[5]())).map(ubin)));
  f.append(cari, hasil, isi); return f;
}
W.register('menu', menu, 'MENU', { sticky: true });                                       // didaftarkan sebelum kerangka aplikasi membuat menu lamanya, sehingga yang ini yang dipakai

/* =============== blok isi =============== */
const X = {};                                                                            // bagian interaktif, diisi di bawah
function blok(b, ctl) {
  const [t, a, ...r] = b;
  if (t === 'p') return htm('p', '', a);
  if (t === 'n') return h('ol', { class: 'sg-n' }, a.map(([x, y]) => h('li', null, h('b', { text: x }), y ? h('span', { text: y }) : null)));
  if (t === 'l') return h('ul', { class: 'sg-l' }, a.map(x => h('li', { text: x })));
  if (t === 't') return h('div', { class: 'sg-tb' }, h('table', null, h('thead', null, h('tr', null, a.map(x => h('th', { scope: 'col', text: x })))), h('tbody', null, r[0].map(q => h('tr', null, q.map(x => h('td', { text: x })))))));
  if (t === 'i') return h('div', { class: 'sg-ing' }, h('small', { text: 'Ingat' }), a);
  if (t === 'w') return h('div', { class: 'sg-was', text: a });
  if (t === 'x') { const [n, p] = a.split(':'); return X[n] ? X[n](p, ctl) : null; }
  return null;
}
function panel(p) {
  return (d, ctl) => {
    const D = P[p], f = h('div', { class: 'sg' }), isi = h('div'), bersih = []; let mode = 'baca';
    const lepas = () => { while (bersih.length) { try { bersih.pop()(); } catch (_) {} } }; ctl.destroy = lepas; const c2 = { saat: fn => bersih.push(fn) };
    const seg = h('div', { class: 'sg-seg' }), tab = (id, t) => h('button', { type: 'button', class: 'sg-b', 'aria-pressed': String(mode === id), text: t, on: { click: () => { mode = id; gambar(); } } });
    function gambar(view) {
      lepas(); seg.replaceChildren(tab('baca', 'Materi'), tab('kartu', 'Kartu ingat')); isi.replaceChildren();
      if (mode === 'kartu') { isi.append(kartu(D.kartu)); return; }
      if (p === 'rjp') isi.append(h('div', { class: 'sg-br' }, btn('Mulai pemandu RJP', () => pandu(), 'bhy lebar sg-mulai'), telp('119', 'Ambulans 119'), telp('112', 'Darurat 112'), telp('115', 'Basarnas 115')));
      const semua = D.sek.map(s => {
        const e = h('details', { class: 'sg-s', 'data-s': s.id }, h('summary', { text: s.j })); let sudah = false; const milik = [];
        const tutup = () => { while (milik.length) { try { milik.pop()(); } catch (_) {} } }; bersih.push(tutup);
        e.addEventListener('toggle', () => {
          if (!e.open) { tutup(); if (sudah) { e.lastChild.remove(); sudah = false; } return; }
          if (sudah) return; sudah = true; semua.forEach(o => { if (o !== e) o.open = false; });
          const ct = { saat: fn => milik.push(fn) }, k = h('div', { class: 'sg-i' }); for (const b of s.b) { const x = blok(b, ct); if (x) k.append(x); }
          k.append(h('div', { class: 'sg-br' }, btn('Bacakan', () => ucap(lisan(s))))); e.append(k);
          setTimeout(() => { const g = e.closest('.wd-body'); if (g) g.scrollTo({ top: Math.max(0, e.offsetTop - g.offsetTop - 4), behavior: tenang() ? 'auto' : 'smooth' }); }, 60);
        });
        return e;
      });
      isi.append(...semua, h('details', { class: 'sg-kaki' }, h('summary', { text: 'Sumber, dicocokkan ' + S.dicek }), h('ul', null, D.sumber.map(([t, u]) => h('li', null, h('a', { href: u, target: '_blank', rel: 'noopener noreferrer', text: t })))), D.catatan ? h('p', { text: D.catatan }) : null),
        h('p', { class: 'sg-kaki', text: p === 'rjp' ? 'Alat bantu ingat, bukan pengganti pelatihan RJP dan tenaga medis.' : 'Alat bantu belajar. Aturan resmi, prosedur kapal, dan petunjuk pabrik tetap yang utama.' }));
      const awal = view && semua.find(e => e.dataset.s === view); if (awal) awal.open = true;
    }
    gambar(d && d.view); f.append(seg, isi); return f;
  };
}
const lisan = s => (s.no ? s.j.replace(':', ',') + '. ' : '') + s.u;
const telp = (n, t) => h('a', { class: 'sg-b', style: 'flex:1 1 28%', href: 'tel:' + n, text: t });
for (const p in P) W.register('sg-' + p, panel(p), P[p].judul, { sticky: true });

/* =============== kartu ingat =============== */
function kartu(asal) {
  let sisa = asal.slice().sort(() => Math.random() - .5), tahu = 0, tampak = false; const f = h('div');
  const g = () => {
    if (!sisa.length) { f.replaceChildren(h('div', { class: 'sg-ktu' }, h('q', { text: 'Semua ' + asal.length + ' kartu sudah diingat.' })), h('div', { class: 'sg-br' }, btn('Ulangi dari awal', () => { sisa = asal.slice().sort(() => Math.random() - .5); tahu = 0; tampak = false; g(); }, 'pri lebar'))); return; }
    const [q, a] = sisa[0];
    f.replaceChildren(h('p', { class: 'sg-kaki', style: 'margin:4px 0', text: tahu + ' dari ' + asal.length + ' diingat' }), h('div', { class: 'sg-ktu', 'aria-live': 'polite' }, h('q', { text: q }), tampak ? h('output', { text: a }) : null),
      h('div', { class: 'sg-br' }, tampak ? [btn('Belum ingat', () => { sisa.push(sisa.shift()); tampak = false; g(); }), btn('Sudah ingat', () => { sisa.shift(); tahu++; tampak = false; g(); }, 'pri')] : btn('Lihat jawaban', () => { tampak = true; g(); }, 'pri lebar')));
  }; g(); return f;
}

/* =============== bunyi =============== */
const ac = () => { const A = NK.audio; if (!A) return null; const s = navigator.audioSession && navigator.audioSession.type; A.unlock(); if (s === 'play-and-record') A.session(s); return A.ctx(); };     // mikrofon yang sedang terbuka tidak diputus
function tik(c, t, f, v, d, out) { const o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .02); }
function suling(c, t, d, out) { const g = c.createGain(), l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 720; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.42, t + .07); g.gain.setValueAtTime(.42, t + d - .1); g.gain.exponentialRampToValueAtTime(.0001, t + d); for (const f of [156, 157.4, 233]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const q = c.createGain(); q.gain.value = f > 200 ? .35 : .6; o.connect(q); q.connect(l); o.start(t); o.stop(t + d + .02); } l.connect(g); g.connect(out); }
function pukul(c, t, dasar, lama, out) { for (const [m, v] of [[1, .4], [2.76, .2], [5.4, .09]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = dasar * m; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + lama / m); o.connect(g); g.connect(out); o.start(t); o.stop(t + lama); } }
X.bunyi = (_, ctl) => {
  const f = h('div'); let jalan = null; const henti = () => { if (!jalan) return; const j = jalan; jalan = null; clearTimeout(j.t); j.tt.forEach(clearTimeout); try { j.g.disconnect(); } catch (_) {} j.b.querySelectorAll('s').forEach(s => s.classList.remove('on')); j.b.querySelector('em').textContent = 'Putar'; }; ctl.saat(henti);
  const main = (b, pola) => {
    const sama = jalan && jalan.b === b; henti(); if (sama) return; const c = ac(); if (!c) return; const g = c.createGain(); g.connect(c.destination); let t = .12; const tt = [], s = [...b.querySelectorAll('s')];
    [...pola].forEach((x, i) => { const d = { '.': 1, '-': 5, b: 5, g: 5, t: .45 }[x], t0 = c.currentTime + t; if (x === '.' || x === '-') suling(c, t0, d, g); else if (x === 'b') for (let k = 0; k < 20; k++) pukul(c, t0 + k * .25, 1180, .7, g); else if (x === 'g') for (let k = 0; k < 12; k++) pukul(c, t0 + k * .42, 165, 1.6, g); else pukul(c, t0, 1180, .9, g); tt.push(setTimeout(() => s.forEach((e, k) => e.classList.toggle('on', k === i)), t * 1000)); t += d + (x === 't' ? .35 : x === '.' ? .8 : 1.2); });
    b.querySelector('em').textContent = 'Henti'; jalan = { b, g, tt, t: setTimeout(henti, t * 1000) };
  };
  for (const [j, a] of S.bunyi) f.append(h('h3', { class: 'sg-g', text: j }), ...a.map(([n, p]) => { const b = h('button', { type: 'button', class: 'sg-bn', 'aria-label': 'Putar: ' + n }, h('span', { text: n }), h('i', null, [...p].map(x => h('s', { class: x === '-' ? 'p' : x === 'b' || x === 'g' ? 'g' : '' }))), h('em', { text: 'Putar' })); b.addEventListener('click', () => main(b, p)); return b; }));
  return f;
};

/* =============== animasi COLREG =============== */
const jpt = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
const AD = {
  hadap: { j: 'Berhadapan', a: t => [50 + 9 * jpt(.15, .45, t) - 9 * jpt(.68, .95, t), 61 - 57 * t], b: t => [50 - 9 * jpt(.15, .45, t) + 9 * jpt(.68, .95, t), 4 + 57 * t], s: [[0, 'Aturan 14. Berhadapan atau hampir berhadapan.'], [.14, 'Keduanya ke kanan, masing-masing satu tiup pendek.'], [.46, 'Berpapasan lambung kiri dengan lambung kiri.']] },
  potong: { j: 'Memotong, saya menghindar', a: t => [50 + 21 * jpt(.12, .5, t) - 21 * jpt(.68, 1, t), 61 - 56 * t], b: t => [97 - 94 * t, 26], s: [[0, 'Aturan 15. Kapal lain ada di lambung kanan saya.'], [.12, 'Saya menghindar ke kanan, satu tiup pendek.'], [.5, 'Lewat di belakang kapal lain, bukan di depannya.']] },
  tahan: { j: 'Memotong, saya bertahan', a: t => [50, 61 - 56 * t], b: t => [3 + 94 * t, 24 + 24 * jpt(.1, .42, t) - 24 * jpt(.62, .95, t)], s: [[0, 'Aturan 17. Kapal lain ada di lambung kiri saya.'], [.12, 'Saya mempertahankan haluan dan kecepatan. Kapal lain ke kanan.'], [.5, 'Kapal lain lewat di belakang saya. Bila ia tidak menghindar, bunyikan 5 tiup pendek.']] },
  susul: { j: 'Menyusul', a: t => [50 + 12 * jpt(.08, .34, t) - 12 * jpt(.72, .97, t), 62 - 59 * t], b: t => [50, 43 - 21 * t], sek: 1, s: [[0, 'Aturan 13. Saya datang dari dalam busur lampu buritannya.'], [.1, 'Saya yang menyusul, jadi saya yang menghindar.'], [.7, 'Kembali ke haluan setelah benar-benar lewat dan bebas.']] },
  kabut: { j: 'Jarak pandang terbatas', a: t => [46 + 13 * jpt(.2, .55, t), 61 - 50 * t], b: t => [54 - 13 * jpt(.2, .55, t), 8 + 50 * t], kab: 1, s: [[0, 'Aturan 19. Kecepatan aman, mesin siap, satu panjang tiap 2 menit.'], [.18, 'Terdeteksi radar di depan. Jangan ke kiri.'], [.45, 'Bila isyarat kabut terdengar di depan, turunkan ke kecepatan minimal.']] },
  tss: { j: 'Bagan pemisah', a: t => [69, 62 - 58 * t], b: t => [31, 2 + 58 * t], c: t => [3 + 94 * t, 41], tss: 1, s: [[0, 'Aturan 10. Ikuti jalur sesuai arahnya.'], [.3, 'Yang memotong memakai haluan setegak lurus mungkin.'], [.66, 'Jauhi zona pemisah di tengah.']] }
};
X.adegan = (tetap, ctl) => {
  let k = tetap || 'hadap', t = 0, jalan = !tenang(), raf = 0, lalu = 0, gbr = 0, tampak = true; if (!jalan) t = .5;
  const f = h('div'), cv = h('canvas', { class: 'sg-cv', role: 'img' }), kt = h('p', { class: 'sg-kt', 'aria-live': 'off' }), pil = h('div', { class: 'sg-br' }), mp = btn('', () => { jalan = !jalan; lbl(); if (jalan) putar(); });
  const lbl = () => { mp.textContent = jalan ? 'Jeda' : 'Putar'; }, x = cv.getContext('2d');
  const kapalku = (p, q, w, n, r) => {                                                        // p posisi, q posisi sesaat kemudian, w warna, n nama
    const a = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2, u = r; x.save(); x.translate(p[0] * u, p[1] * u); x.rotate(a); x.scale(u, u);
    x.beginPath(); x.moveTo(0, -5.200); x.quadraticCurveTo(2.200, -2.500, 1.900, 1); x.lineTo(1.700, 4.200); x.lineTo(-1.700, 4.200); x.lineTo(-1.900, 1); x.quadraticCurveTo(-2.200, -2.500, 0, -5.200); x.fillStyle = w; x.fill(); x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(-1, .4, 2, 2.200);
    for (const [cx, w2] of [[-2.100, '#ff4d5e'], [2.100, '#35e28a']]) { x.beginPath(); x.arc(cx, -.9, 1, 0, 7); x.fillStyle = w2; x.fill(); } x.beginPath(); x.arc(0, 4.500, .8, 0, 7); x.fillStyle = '#fff'; x.fill(); x.restore();
    const kiri = p[0] > 76, datar = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]) * 1.500; x.fillStyle = '#fff'; x.font = '600 ' + Math.max(12, 3.600 * u) + 'px ' + (getComputedStyle(cv).fontFamily || 'sans-serif'); x.textBaseline = 'middle'; if (datar) { const l = x.measureText(n).width / 2 / u; x.textAlign = 'center'; x.fillText(n, Math.min(98.500 - l, Math.max(1.500 + l, p[0])) * u, (p[1] - 6) * u); } else { x.textAlign = kiri ? 'right' : 'left'; x.fillText(n, (p[0] + (kiri ? -5.500 : 5.500)) * u, Math.min(61, Math.max(3.500, p[1])) * u); }
  };
  const jejak = (g, w, u) => { x.beginPath(); for (let i = 0; i <= 40; i++) { const p = g(t * i / 40); x[i ? 'lineTo' : 'moveTo'](p[0] * u, p[1] * u); } x.setLineDash([1.300 * u, 1.300 * u]); x.strokeStyle = w; x.globalAlpha = .65; x.lineWidth = Math.max(1, .5 * u); x.stroke(); x.setLineDash([]); x.globalAlpha = 1; };
  function gambar() {
    const w = cv.clientWidth; if (!w) return; const d = Math.min(2, devicePixelRatio || 1), A = AD[k]; if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(w * .64 * d); } const u = w / 100; x.setTransform(d, 0, 0, d, 0, 0);
    x.fillStyle = A.kab ? '#39505b' : '#04202e'; x.fillRect(0, 0, w, w * .64); x.strokeStyle = 'rgba(160,220,240,.13)'; x.lineWidth = 1; for (let i = 0; i < 9; i++) { x.beginPath(); for (let j = 0; j <= 25; j++) x[j ? 'lineTo' : 'moveTo'](j * 4 * u, (5 + i * 7 + Math.sin(j * .9 + i * 2 + t * 5) * .6) * u); x.stroke(); }
    if (A.tss) { x.fillStyle = 'rgba(214,92,214,.42)'; x.fillRect(47 * u, 0, 6 * u, w); x.strokeStyle = 'rgba(214,92,214,.75)'; x.setLineDash([2 * u, 1.500 * u]); for (const q of [12, 88]) { x.beginPath(); x.moveTo(q * u, 0); x.lineTo(q * u, w); x.stroke(); } x.setLineDash([]); x.fillStyle = 'rgba(214,92,214,.8)'; for (const [q, y, s] of [[20, 14, 1], [80, 50, -1]]) { x.beginPath(); x.moveTo(q * u, (y + 5 * s) * u); x.lineTo((q - 2.500) * u, (y - s) * u); x.lineTo((q + 2.500) * u, (y - s) * u); x.fill(); } }
    const tr = document.documentElement.dataset.theme === 'light', c1 = tr ? '#4dd6ff' : warna('--a1'), c2 = tr ? '#ffb34d' : warna('--a2'), dt = .004, m = Math.min(t, 1 - dt), a = A.a(m), b = A.b(m);
    if (A.sek) { x.beginPath(); x.moveTo(b[0] * u, (b[1] + 4) * u); x.arc(b[0] * u, (b[1] + 4) * u, 27 * u, Math.PI / 2 - 1.178, Math.PI / 2 + 1.178); x.closePath(); x.fillStyle = 'rgba(255,255,255,.12)'; x.fill(); x.fillStyle = 'rgba(255,255,255,.8)'; x.font = Math.max(11, 3 * u) + 'px sans-serif'; x.textAlign = 'right'; x.fillText('135°', (b[0] - 11) * u, (b[1] + 13) * u); }
    if (A.kab) { x.beginPath(); x.arc(a[0] * u, a[1] * u, 30 * u, 0, 7); x.strokeStyle = 'rgba(255,255,255,.35)'; x.setLineDash([u, 2 * u]); x.stroke(); x.setLineDash([]); }
    jejak(A.a, c1, u); jejak(A.b, c2, u); if (A.c) { jejak(A.c, '#fff', u); kapalku(A.c(m), A.c(m + dt), '#dfe9ee', 'Memotong', u); } kapalku(b, A.b(m + dt), c2, A.tss ? '' : 'Kapal lain', u); kapalku(a, A.a(m + dt), c1, 'Saya', u);
    if (A.kab) { x.fillStyle = 'rgba(205,220,226,.34)'; x.fillRect(0, 0, w, w * .64); }
    const s = [...A.s].reverse().find(s => t >= s[0])[1]; if (kt.textContent !== s) kt.textContent = s;
  }
  function putar() { cancelAnimationFrame(raf); lalu = 0; const lp = n => { if (!jalan || !cv.isConnected || !tampak) return; raf = requestAnimationFrame(lp); if (n - gbr < 31) return; gbr = n; if (lalu) t += Math.min(80, n - lalu) / 9500; lalu = n; if (t > 1.120) t = 0; gambar1(); }; raf = requestAnimationFrame(lp); }
  const gambar1 = () => { const s = t; t = Math.min(1, t); gambar(); t = s; };
  const isiPil = () => { cv.setAttribute('aria-label', 'Animasi ' + AD[k].j + '. ' + AD[k].s.map(s => s[1]).join(' ')); if (!tetap) pil.replaceChildren(...Object.keys(AD).map(i => h('button', { type: 'button', class: 'sg-b', 'aria-pressed': String(i === k), text: AD[i].j, on: { click: () => { k = i; t = jalan ? 0 : .5; isiPil(); gambar1(); } } }))); };
  const io = new IntersectionObserver(e => { const v = e[e.length - 1].isIntersecting; if (v === tampak && raf) return; tampak = v; if (v && jalan) putar(); }), ro = new ResizeObserver(gambar1); io.observe(cv); ro.observe(cv); ctl.saat(() => { jalan = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); });
  isiPil(); lbl(); f.append(cv, kt, ...(tetap ? [] : [pil]), h('div', { class: 'sg-br', style: 'margin-top:0' }, mp)); setTimeout(() => { gambar1(); if (jalan) putar(); }, 40); return f;
};

/* =============== lampu dan sosok benda =============== */
const LW = { R: '#ff4155', G: '#2fe08a', W: '#fffbe8', Y: '#ffc52e' };
function gbrLampu(v, arah) {
  const L = [], put = (x, y, w) => L.push([x, y, w]), sisi = arah === 'kanan' || arah === 'kiri', dpn = arah === 'depan', blk = arah === 'belakang', ks = arah === 'kiri', X0 = x => ks ? 320 - x : x;    // sisi kanan digambar dengan haluan ke kanan, sisi kiri dicerminkan
  if (v.m && !blk) { if (v.m === 3) for (const y of [42, 55, 68]) put(sisi ? X0(208) : 160, y, 'W'); else { put(sisi ? X0(208) : 160, v.m === 2 ? 62 : 58, 'W'); if (v.m === 2) put(sisi ? X0(112) : 160, 38, 'W'); } }
  if (v.s) { if (dpn) { put(136, 118, 'G'); put(184, 118, 'R'); } else if (sisi) put(X0(196), 118, ks ? 'R' : 'G'); }
  if (blk) { if (v.b) put(160, 118, 'W'); if (v.k) put(160, 104, 'Y'); }
  if (v.j) { put(sisi ? X0(226) : 160, sisi ? 62 : 46, 'W'); put(sisi ? X0(84) : 160, sisi ? 96 : 104, 'W'); }
  if (v.a === 'g') { put(sisi ? X0(208) : 160, 48, 'G'); if (sisi) { put(X0(205), 68, 'G'); put(X0(211), 68, 'G'); } else { put(134, 68, 'G'); put(186, 68, 'G'); } if (v.m && !blk) L[0][1] = sisi ? 84 : 84; }
  else if (v.a) [...v.a].forEach((w, i) => put(sisi ? X0(160) : 160, (sisi || blk ? 54 : v.j ? 62 : 76) + i * 13, w));
  const badan = sisi ? `<path transform="${ks ? 'translate(320 0) scale(-1 1)' : ''}" d="M62 122h196l-16 22H70zM84 122v-18h66v18M112 104V36M208 122V44" />` : '<path d="M130 116h60l-8 28h-44zM146 116V98h28v18M160 98V32"/>';
  return `<svg viewBox="0 0 320 160" role="img" aria-label="Lampu ${v.n}, dilihat dari ${arah}"><rect width="320" height="160" fill="#03080d"/><path d="M0 144h320v16H0z" fill="#071c28"/><g fill="none" stroke="#3d5a69" stroke-width="1.600" stroke-linejoin="round">${badan}</g>` + L.map(([x, y, w]) => `<circle cx="${x}" cy="${y}" r="11" fill="${LW[w]}" opacity=".25"/><circle cx="${x}" cy="${y}" r="5" fill="${LW[w]}"/>`).join('') + '</svg>';
}
function gbrBenda(q) {
  const B = { o: y => `<circle cx="46" cy="${y}" r="11"/>`, d: y => `<path d="M46 ${y - 14}l10 14-10 14-10-14z"/>`, c: y => `<path d="M37 ${y - 15}h18v30H37z"/>`, v: y => `<path d="M34 ${y - 10}h24l-12 22z"/>`, x: y => `<path d="M34 ${y - 22}h24L46 ${y}l12 22H34l12-22z"/>` };
  const g = !q ? '' : q === 'segitiga' ? B.o(48) + `<circle cx="24" cy="86" r="11"/><circle cx="68" cy="86" r="11"/>` : [...q].map((x, i) => B[x](q.length === 1 ? 74 : 40 + i * 32)).join('');
  return `<svg viewBox="0 0 92 160" role="img" aria-label="Sosok benda siang hari"><rect width="92" height="160" fill="#a9cbd8"/><path d="M0 144h92v16H0z" fill="#5c8a9c"/><path d="M46 14v126" stroke="#4e6a76" stroke-width="2"/><g fill="#0b0f12">${g}</g></svg>`;
}
X.lampu = () => {
  let i = 0, a = 'depan'; const f = h('div'), g = h('div', { class: 'sg-lp' }), k = h('p'), seg = h('div', { class: 'sg-seg' });
  const pil = h('select', { class: 'sg-pil', 'aria-label': 'Jenis kapal', on: { change: () => { i = +pil.value; gb(); } } }, S.kapal.map((v, n) => h('option', { value: String(n), text: v.n + ' (Aturan ' + v.atr + ')' })));
  const gb = () => { const v = S.kapal[i]; g.innerHTML = gbrLampu(v, a) + gbrBenda(v.h); k.textContent = v.ket; seg.replaceChildren(...['depan', 'kanan', 'kiri', 'belakang'].map(n => h('button', { type: 'button', class: 'sg-b', style: 'padding:0 4px', 'aria-pressed': String(n === a), text: n[0].toUpperCase() + n.slice(1), on: { click: () => { a = n; gb(); } } }))); };
  gb(); f.append(pil, h('p', { style: 'margin:10px 0 4px;color:var(--muted)', text: 'Dilihat dari sisi:' }), seg, g, k); return f;
};

/* =============== letak pad AED =============== */
X.pad = () => htm('div', '', `<svg class="sg-torso" viewBox="0 0 240 200" role="img" aria-label="Pad AED: satu di kanan atas dada korban di bawah tulang selangka, satu di kiri di sisi dada bawah ketiak"><g fill="none" stroke="var(--muted)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="120" cy="24" r="17"/><path d="M110 40v9c-6 6-42 6-54 14-8 6-12 60-13 84M130 40v9c6 6 42 6 54 14 8 6 12 60 13 84M68 92c2 40 0 66 3 100M172 92c-2 40 0 66-3 100"/><path d="M118 58c-14-3-30-2-42 4M122 58c14-3 30-2 42 4" opacity=".7"/></g><g stroke="#fff" stroke-width="1.500" fill="#c81e37"><rect x="76" y="68" width="34" height="42" rx="6"/><rect x="147" y="106" width="34" height="46" rx="6" transform="rotate(-10 164 129)"/></g><path d="M111 88c22 8 26 28 37 36" fill="none" stroke="#ffd34d" stroke-width="2.500" stroke-dasharray="5 5"/><g fill="var(--text)" font-size="12.500"><text x="4" y="86">Kanan</text><text x="4" y="101">korban</text><text x="202" y="128">Kiri</text><text x="202" y="143">korban</text></g></svg>`);
X.pandu = () => null;                                                                  // tombolnya sudah di atas panel

/* =============== penyusun pesan radio =============== */
const BHY = [['FIRE ON BOARD', 'Kebakaran'], ['FLOODING', 'Kebocoran'], ['SINKING', 'Tenggelam'], ['COLLISION', 'Tubrukan'], ['AGROUND', 'Kandas'], ['MAN OVERBOARD', 'Orang jatuh ke laut'], ['LISTING, IN DANGER OF CAPSIZING', 'Miring, terancam terbalik'], ['DISABLED AND ADRIFT', 'Mati mesin dan hanyut'], ['UNDER PIRATE ATTACK', 'Diserang perompak'], ['ABANDONING SHIP', 'Meninggalkan kapal'], ['MEDICAL EMERGENCY', 'Darurat medis']];
const BTN = [['IMMEDIATE ASSISTANCE', 'Bantuan segera'], ['FIRE-FIGHTING ASSISTANCE', 'Bantuan pemadaman'], ['PUMPS', 'Pompa'], ['TUG ASSISTANCE', 'Kapal tunda'], ['MEDICAL ASSISTANCE', 'Bantuan medis'], ['HELICOPTER EVACUATION', 'Evakuasi helikopter']];
const drj = (v, p, n, l) => { const a = Math.abs(v), d = Math.floor(a + 1e-9), m = (a - d) * 60; return String(d).padStart(l, '0') + '° ' + m.toFixed(1).padStart(4, '0') + "' " + (v < 0 ? n : p); };
X.pesan = () => {
  const simpan = () => { try { return JSON.parse(NK.kv.get('idnavy.siaga.kapal') || '{}'); } catch (_) { return {}; } }, D = Object.assign({ jenis: 'MAYDAY', nama: '', cs: '', mmsi: '', pos: '', bhy: BHY[0][0], btn: BTN[0][0], org: '' }, simpan()), hsl = h('div', { class: 'sg-ps' }), st = h('p', { class: 'sg-kaki', style: 'margin:4px 0' });
  const isian = (k, l, o) => { const e = h('input', Object.assign({ value: D[k], autocomplete: 'off', on: { input: () => { D[k] = e.value; tl(); } } }, o)); return [h('label', { class: o && o.lb ? 'l' : '' }, l, e), e]; };
  const pilih = (k, l, a) => { const e = h('select', { on: { change: () => { D[k] = e.value; tl(); } } }, a.map(([v, t]) => h('option', { value: v, text: t }))); e.value = D[k]; return h('label', { class: 'l' }, l, e); };
  const besar = s => String(s).toUpperCase().replace(/\s+/g, ' ').trim(), kos = t => '[' + t + ']';
  let baca = '';
  const tl = () => {
    const n = besar(D.nama) || kos('NAMA KAPAL'), c = besar(D.cs) || kos('CALL SIGN'), m = D.mmsi.replace(/\D/g, '') || kos('MMSI'), J = D.jenis, p = besar(D.pos) || kos('POSISI');
    const br = [J + ', ' + J + ', ' + J + '.', ...(J === 'MAYDAY' ? [] : ['ALL STATIONS, ALL STATIONS, ALL STATIONS.']), 'THIS IS ' + [n, n, n].join(', ') + '.', 'CALL SIGN ' + c + ', MMSI ' + m + '.', ...(J === 'MAYDAY' ? ['MAYDAY ' + n + ', MMSI ' + m + '.'] : []), 'MY POSITION IS ' + p + '.', D.bhy + '.', 'I REQUIRE ' + D.btn + '.', (D.org.replace(/\D/g, '') || kos('JUMLAH')) + ' PERSONS ON BOARD.', 'OVER.'];
    baca = br.join('\n'); hsl.textContent = baca; try { NK.kv.set('idnavy.siaga.kapal', JSON.stringify({ nama: D.nama, cs: D.cs, mmsi: D.mmsi, org: D.org })); } catch (_) {}
  };
  const [lp, ep] = isian('pos', 'Posisi', { lb: 1, placeholder: "05° 27.0' S 105° 16.2' E" });
  const gps = async () => { st.textContent = 'Membaca GPS…'; try { const p = await NK.device.locate(); D.pos = ep.value = drj(p.lat, 'N', 'S', 2) + ' ' + drj(p.lon, 'E', 'W', 3); st.textContent = p.cached ? 'Memakai posisi terakhir yang tersimpan. Cocokkan dengan GPS kapal.' : 'Posisi terisi. Cocokkan dengan GPS kapal.'; tl(); } catch (e) { st.textContent = (e && e.message) || 'Posisi belum terbaca. Isi manual dari GPS kapal.'; } };
  const f = h('div', null, h('div', { class: 'sg-was', text: 'Latihan dan teks baca. ID NAVY tidak memancarkan radio. Bacakan sendiri lewat radio kapal, dan hanya dalam keadaan sebenarnya.' }),
    h('div', { class: 'sg-f' }, pilih('jenis', 'Jenis panggilan', [['MAYDAY', 'MAYDAY (bahaya)'], ['PAN-PAN', 'PAN-PAN (mendesak)']]), isian('nama', 'Nama kapal', { lb: 1 })[0], isian('cs', 'Call sign')[0], isian('mmsi', 'MMSI', { inputmode: 'numeric' })[0], lp, pilih('bhy', 'Keadaan', BHY), pilih('btn', 'Bantuan yang diminta', BTN), isian('org', 'Jumlah orang di kapal', { lb: 1, inputmode: 'numeric' })[0]),
    h('div', { class: 'sg-br' }, btn('Isi posisi dari GPS', gps), btn('Salin teks', async () => { try { await navigator.clipboard.writeText(baca); st.textContent = 'Teks tersalin.'; } catch (_) { st.textContent = 'Tidak bisa menyalin di sini. Tekan lama teksnya untuk menyalin.'; } })), st, hsl);
  tl(); return f;
};

/* =============== pemandu RJP: irama, hitungan, siklus 2 menit, AED =============== */
let PD = null;
const KRB = { dewasa: ['Dewasa', '5 sampai 6 cm'], anak: ['Anak', 'sekitar 5 cm, sepertiga dada'], bayi: ['Bayi', 'sekitar 4 cm, sepertiga dada'] };
function pandu(o) {
  if (PD) return PD; o = o || {};
  const F = h('div', { class: 'sg-p', tabindex: '-1', style: 'outline:0', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Pemandu RJP' }), Q = { krb: 'dewasa', cara: '30', bpm: 110, suara: true, jalan: false, fase: 'atur', n: 0, siklus: 1, awal: 0, mulaiFase: 0, dua: 0, kejut: 0, cat: [] };
  const jam = h('time', { text: '00:00' }), badan = h('div', { style: 'display:contents' }), judul = h('b', { text: 'Pemandu RJP' }), duaKali = (b, tanya, fn) => { if (b.dataset.y) { fn(); return; } const a = b.textContent; b.dataset.y = '1'; b.textContent = tanya; setTimeout(() => { delete b.dataset.y; b.textContent = a; }, 3500); }, tutupB = h('button', { type: 'button', class: 'sg-b', style: 'min-height:44px;flex:none', text: 'Tutup', on: { click: () => { if (Q.jalan) duaKali(tutupB, 'Yakin tutup?', akhir); else akhir(); } } });      // sentuhan tak sengaja tidak menghentikan panduan
  let c = null, out = null, itv = 0, raf = 0, kunci = null, jd = 0, U = {};
  const now = () => performance.now(), ms = () => 60000 / Q.bpm, target = () => Q.cara === 'terus' ? Infinity : +Q.cara, NPS = 5000, DPN = 3000;
  const wkt = v => { v = Math.max(0, Math.floor(v / 1000)); return String(Math.floor(v / 60)).padStart(2, '0') + ':' + String(v % 60).padStart(2, '0'); };
  const catat = t => Q.cat.push([new Date(), t]), bilang = t => { if (Q.suara) ucap(t); };
  const layar = async () => { try { kunci = await navigator.wakeLock.request('screen'); } catch (_) {} };
  const lihat = () => { if (document.visibilityState === 'visible' && Q.jalan) { layar(); if (c && c.state !== 'running') c.resume().catch(() => {}); } };
  const akhir = () => { senyap(); clearInterval(itv); cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', lihat); removeEventListener('keydown', kbd, true); try { kunci && kunci.release(); } catch (_) {} F.remove(); PD = null; };
  const kbd = e => { if (e.key === 'Escape') { e.stopPropagation(); tutupB.click(); } };
  const seg = (k, a, ubah) => h('div', { class: 'sg-seg', style: 'margin:0' }, a.map(([v, t]) => h('button', { type: 'button', class: 'sg-b', style: 'padding:0 6px', 'aria-pressed': String(Q[k] === v), text: t, on: { click: () => { Q[k] = v; if (ubah) ubah(); atur(); } } })));
  function atur() {
    Q.fase = 'atur'; F.className = 'sg-p'; const an = Q.krb !== 'dewasa'; if (!an && Q.cara === '15') Q.cara = '30';
    badan.replaceChildren(h('div', { class: 'atur' },
      h('div', { style: 'font-size:20px;line-height:1.35;font-weight:600', text: 'Tidak sadar dan tidak bernapas normal? Panggil bantuan, minta AED, lalu mulai.' }),
      h('button', { type: 'button', class: 'sg-b pri', style: 'min-height:74px;font-size:23px', text: 'MULAI RJP', on: { click: mulai } }),
      h('div', { class: 'sg-br' }, telp('119', 'Ambulans 119'), telp('112', 'Darurat 112')),
      h('h3', { text: 'Korban' }), seg('krb', Object.keys(KRB).map(k => [k, KRB[k][0]]), () => { if (Q.krb === 'dewasa' && Q.cara === '15') Q.cara = '30'; }),
      h('h3', { text: 'Cara' }), seg('cara', [['30', '30 : 2'], ...(an ? [['15', '15 : 2 (2 penolong)']] : []), ['terus', 'Tekan saja']]),
      h('h3', { text: 'Kecepatan per menit' }), seg('bpm', [[100, '100'], [110, '110'], [120, '120']])));
  }
  function kerangka() {
    const g = htm('div', 'bul', '<svg viewBox="0 0 200 200" aria-hidden="true"><circle class="jrk" cx="100" cy="100" r="78"/><circle class="lng" cx="100" cy="100" r="92"/><circle class="maju" cx="100" cy="100" r="92" stroke-dasharray="578" stroke-dashoffset="578"/></svg><div class="teks"><span></span><strong></strong><small></small></div>');
    U = { jrk: $('.jrk', g), maju: $('.maju', g), kata: $('.teks span', g), ang: $('.teks strong', g), kcl: $('.teks small', g), per: h('div', { class: 'per', 'aria-live': 'polite' }), ktk: h('div'), tb: h('div', { class: 'sg-br' }) };
    badan.replaceChildren(g, U.per, U.ktk, U.tb); tombol();
  }
  function tombol() {
    const a = Q.aed, B = (t, fn, k) => h('button', { type: 'button', class: 'sg-b' + (k ? ' ' + k : ''), text: t, on: { click: fn } });
    U.ktk.replaceChildren(...(a === 1 ? [h('div', { class: 'kotak' }, h('b', { text: 'AED tiba. Tekanan dada tetap jalan.' }), h('ol', null, ['Nyalakan AED.', 'Buka dan keringkan dada.', 'Tempel pad: kanan atas, dan kiri samping bawah.'].map(t => h('li', { text: t }))))] : a === 2 ? [h('div', { class: 'kotak' }, h('b', { text: 'AED menganalisis. Semua orang menjauh.' }), h('div', { text: 'Bila diminta, tekan tombol kejut pada AED.' }))] : []));
    U.tb.replaceChildren(...(a === 1 ? [B('AED menganalisis', analisis, 'aed'), B('Tutup AED', () => { Q.aed = 0; tombol(); })] : a === 2 ? [B('Sudah dikejut, lanjut RJP', () => lanjut(true), 'aed'), B('Tidak disarankan, lanjut RJP', () => lanjut(false), 'aed')] : [B('AED tiba', () => { Q.aed = 1; catat('AED tiba'); tombol(); }, 'aed'), B(Q.suara ? 'Suara: hidup' : 'Suara: mati', () => { Q.suara = !Q.suara; if (out) out.gain.value = Q.suara ? 1 : 0; tombol(); }), B('Selesai', e => duaKali(e.currentTarget, 'Yakin selesai?', selesai))]));
  }
  function mulai() {
    c = ac(); Q.jalan = true; Q.awal = now(); Q.siklus = 1; Q.aed = 0; Q.gt = 0; Q.cat = []; catat('RJP dimulai (' + KRB[Q.krb][0].toLowerCase() + ', ' + (Q.cara === 'terus' ? 'tekan saja' : Q.cara + ' : 2') + ')'); layar(); kerangka(); fase('tekan', true); clearInterval(itv); itv = setInterval(denyut, 25); cancelAnimationFrame(raf); raf = requestAnimationFrame(lukis); document.addEventListener('visibilitychange', lihat);
  }
  function fase(f, baru) { senyap(); Q.fase = f; Q.mulaiFase = now(); jd = 0; F.className = 'sg-p ' + f; Q.sdh = {}; if (baru) { Q.dua = now(); Q.putar = 0; } if (f === 'napas') Q.putar++; if (f === 'tekan') denyut(); }
  const senyap = () => { if (out) { try { out.disconnect(); } catch (_) {} out = null; } }, atas = () => Q.cara === '15' ? 10 : 5;      // 5 kali 30:2 atau 10 kali 15:2, sekitar 2 menit
  function putaran() { Q.siklus++; catat('Putaran ' + Q.siklus + ' dimulai'); }
  function denyut() {                                                                    // ketukan disiapkan 3 detik lebih awal di jam audio, jadi iramanya tetap rata dan tidak ada yang hilang walau layar sibuk
    const t = now(), l = t - Q.mulaiFase;
    if (Q.fase === 'tekan') {
      const m = ms(), N = target(); if (c && c.state === 'running' && !out) { out = c.createGain(); out.gain.value = Q.suara ? 1 : 0; out.connect(c.destination); }
      while (Q.mulaiFase + jd * m < t + DPN && jd < N) { const k = Q.mulaiFase + jd * m - t; if (out && k > -60) { const ak = N !== Infinity && jd >= N - 3; tik(c, c.currentTime + Math.max(0, k) / 1000, ak ? 1320 : jd % 10 === 0 ? 1050 : 820, .5, ak ? .09 : .055, out); } jd++; }
      const nk = Math.floor(l / m); if (nk !== Q.sdh.k) { Q.sdh.k = nk; if (Q.suara && navigator.vibrate) try { navigator.vibrate(28); } catch (_) {} }
      if (N !== Infinity) { if (l > (N - 3) * m && !Q.sdh.n) { Q.sdh.n = 1; bilang(Q.putar === atas() - 1 ? 'Dua napas, lalu ganti penekan' : 'Dua napas'); } if (l >= N * m) fase('napas'); }
      else { if (t - Q.dua > 110000 && !Q.sdh.g) { Q.sdh.g = 1; bilang('Bersiap ganti penekan'); } if (t - Q.dua >= 120000) { Q.dua = t; Q.sdh.g = 0; Q.gt = t; putaran(); bilang('Ganti penekan sekarang'); } }        // tekan saja: irama tidak berhenti saat berganti
    } else if (Q.fase === 'napas' && l >= NPS) { if (Q.putar >= atas()) { putaran(); Q.gt = t; fase('tekan', true); } else fase('tekan'); }
  }
  function lukis() {
    raf = requestAnimationFrame(lukis); if (!Q.jalan || !U.ang) return; const t = now(), l = t - Q.mulaiFase, tl = (e, s) => { if (e.textContent !== s) e.textContent = s; };
    tl(jam, wkt(t - Q.awal)); let r = 78, m = Math.min(1, (t - Q.dua) / 120000), ket = '';
    if (Q.fase === 'tekan') { const p = l / ms(), q = p % 1; r = 78 - 15 * Math.exp(-q * 5) * (q < .06 ? q / .06 : 1); tl(U.kata, 'TEKAN'); tl(U.ang, String(Q.cara === 'terus' ? Math.floor(p) + 1 : Math.min(+Q.cara, Math.floor(p) + 1))); tl(U.kcl, KRB[Q.krb][1]); ket = Q.gt && t - Q.gt < 7000 ? 'Ganti penekan bila ada teman. Jangan berhenti menekan.' : l < 6000 && Q.siklus === 1 && Q.putar === 0 ? 'Tengah dada, lengan lurus, lepas penuh.' : Q.cara === 'terus' ? 'Ganti penekan dalam ' + wkt(120000 - (t - Q.dua)) : 'Putaran ' + Q.siklus + ', siklus ' + (Q.putar + 1) + ' dari ' + atas(); if (Q.cara !== 'terus') m = (Q.putar + Math.min(1, p / +Q.cara)) / atas(); }
    else if (Q.fase === 'napas') { const d = l / 1000, a = d < 2.300 ? 1 : 2, i = a === 1 ? d - .5 : d - 2.600; r = 62 + 26 * Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, i / 1.700)))); tl(U.kata, 'NAPAS'); tl(U.ang, String(a)); tl(U.kcl, '1 detik, dada naik'); ket = Q.putar >= atas() ? 'Tengadahkan kepala, angkat dagu. Bersiap ganti penekan.' : 'Tengadahkan kepala, angkat dagu.'; m = Q.putar / atas(); }
    else if (Q.fase === 'aed') { tl(U.kata, 'JANGAN SENTUH'); tl(U.ang, String(Math.floor(l / 1000))); tl(U.kcl, 'detik jeda'); ket = l > 15000 ? 'Jeda sudah lama. Ikuti AED, lalu segera lanjutkan.' : 'AED sedang menganalisis.'; m = 0; }
    U.jrk.setAttribute('r', r.toFixed(1)); U.maju.setAttribute('stroke-dashoffset', (578 * (1 - m)).toFixed(0)); tl(U.per, ket);
  }
  function analisis() { Q.aed = 2; catat('AED menganalisis'); fase('aed'); bilang('Jangan sentuh korban'); tombol(); }
  function lanjut(k) { if (k) { Q.kejut++; catat('Kejut ke-' + Q.kejut + ' diberikan'); } else catat('Kejut tidak disarankan'); Q.aed = 0; Q.siklus++; Q.gt = 0; fase('tekan', true); bilang('Lanjutkan tekan dada'); tombol(); }
  function selesai() {
    Q.jalan = false; senyap(); clearInterval(itv); cancelAnimationFrame(raf); catat('RJP dihentikan'); F.className = 'sg-p'; try { kunci && kunci.release(); } catch (_) {}
    const j = d => [d.getHours(), d.getMinutes(), d.getSeconds()].map(v => String(v).padStart(2, '0')).join(':'), teks = 'Catatan RJP ' + new Date().toLocaleDateString('id-ID') + '\nLama: ' + jam.textContent + '\nKejut AED: ' + Q.kejut + '\n' + Q.cat.map(([d, t]) => j(d) + '  ' + t).join('\n'), st = h('p', { text: '' });
    badan.replaceChildren(h('div', { class: 'cat' }, h('h3', { style: 'margin:8px 0;font-size:22px', text: 'Catatan untuk petugas medis' }), h('p', { text: 'Lama ' + jam.textContent + '. Kejut AED: ' + Q.kejut + '.' }), h('ul', { class: 'sg-l' }, Q.cat.map(([d, t]) => h('li', { text: j(d) + '  ' + t }))), h('p', { text: 'Bila korban bernapas normal, miringkan, awasi napasnya, dan biarkan pad AED tetap menempel.' }),
      h('div', { class: 'sg-br' }, btn('Salin catatan', async () => { try { await navigator.clipboard.writeText(teks); st.textContent = 'Catatan tersalin.'; } catch (_) { st.textContent = 'Tidak bisa menyalin di sini.'; } }), btn('Mulai lagi', () => { Q.kejut = 0; jam.textContent = '00:00'; atur(); }), btn('Kembali ke materi', akhir, 'pri')), st));
  }
  F.append(h('header', null, judul, jam, tutupB), badan); document.body.append(F); addEventListener('keydown', kbd, true); atur(); try { F.focus({ preventScroll: true }); } catch (_) {} if (o.auto) mulai();
  return (PD = { tutup: akhir, mulai, q: Q });
}

/* =============== perintah suara dan ketikan =============== */
const rapi = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/\b[a-z](?: [a-z]\b){2,}/g, m => m.replace(/ /g, '')).replace(/\b(?:kolreg|kol reg|col reg|colrek|kolrek|koreg)\b/g, 'colreg').replace(/\be r j e pe\b|\berjepe\b/g, 'rjp').replace(/\bsipiar\b/g, 'cpr').replace(/\bco 2\b/g, 'co2').replace(/\bge em de es es\b/g, 'gmdss').replace(/\bbernafas\b/g, 'bernapas').replace(/\bnafas\b/g, 'napas');
const KATA = new Map(); for (const p in P) for (const s of P[p].sek) for (const k of s.k) KATA.set(rapi(k), [p, s]);
const AWAL = /^(?:(?:tolong|coba|bantu|bisa|mohon|buka|bukakan|tampilkan|perlihatkan|lihat|jelaskan|terangkan|ajari|ajarkan|saya|aku|kami|apa|apakah|itu|yang dimaksud|dimaksud|bagaimana|gimana|cara|caranya|langkah|panduan|pedoman|prosedur|materi|pengetahuan|informasi|info|tentang|mengenai|soal|fungsi|kegunaan|guna|penggunaan|memakai|pakai|menggunakan|gunakan|mengoperasikan|isi|berapa|tabel|daftar|belajar|menu|panel|arti|maksud|pengertian|definisi|ukuran|spesifikasi|dari|sebutkan|macam|untuk|animasi|dengan|menolong|beri tahu|kasih tahu|dan|serta|waktu) )+/;
const AKHIR = /(?: (?:itu|ini|apa|saja|ya|dong|tolong|dulu|sekarang|dengan benar|yang benar|yang baik|di kapal|kapal|dalam colreg|menurut colreg|menurut solas|solas|imo|saya|kami|artinya|gimana|bagaimana|caranya|berapa|adalah))+$/;
function cocok(s) {
  s = rapi(s); if (!s || s.length > 90) return null; const n = s.split(' ').length;
  if (/^(?:buka |tampilkan |lihat |perlihatkan |kembali ke )?(?:semua )?(?:menu|menu utama|semua menu|semua fitur|daftar fitur)$/.test(s)) return { menu: 1 };
  if (n <= 9 && (/^(?:mulai|mulailah|pandu|bantu|bimbing|jalankan|nyalakan|hitung|hitungkan|panduan|pemandu|buka pemandu|metronom|irama)(?: saya| aku| kami| irama| hitungan| waktu| lakukan| melakukan| pemandu)* (?:rjp|cpr|pijat jantung|kompresi dada|resusitasi)(?: sekarang| dewasa| dan aed)?$/.test(s) || /\bhenti jantung\b/.test(s) || /\b(?:tidak|tak|nggak|ngga|gak|ga|enggak|berhenti|bukan) (?:ber)?napas\b/.test(s) || /\b(?:tidak|tak|nggak|ngga|gak|ga|enggak) ada (?:napas|nadi|denyut)\b/.test(s))) return { pandu: 1 };
  if (n <= 7 && /\b(?:orang|korban|teman|bapak|ibu|awak|anggota|prajurit|abk|anak)\b.*\b(?:pingsan|tidak sadar|gak sadar|nggak sadar|tak sadar)\b/.test(s)) return { sadar: 1 };
  const coba = [s, s.replace(AKHIR, ''), s.replace(AWAL, ''), s.replace(AWAL, '').replace(AKHIR, '')]; for (const q of coba) { let k = KATA.get(q); if (k && q === 'apar' && /\b(?:cara|pakai|memakai|menggunakan|gunakan|penggunaan|langkah)\b/.test(s)) k = KATA.get('pass'); if (k) return { p: k[0], s: k[1] }; }
  const m = /^(?:kartu ingat|kuis|latihan soal|tes hafalan|hafalan) (.+)$/.exec(s); if (m) { const k = KATA.get(m[1]); if (k) return { p: k[0], s: null }; }
  return null;
}
const AJ = NK.anjungan;                                                               // menumpang jalur perintah Navigasi Anjungan: dicocokkan di perangkat, tanpa menyentuh otak AI
if (AJ && AJ.match && AJ.act) {
  const m0 = AJ.match, a0 = AJ.act;
  AJ.match = s => { const m = m0(s); if (m) return m; const k = cocok(s); return k ? { type: 'anjungan', siaga: k } : null; };
  AJ.act = async m => {
    const k = m.siaga; if (!k) return a0(m); const tag = 'Siaga';
    if (k.menu) { W.show('menu', {}); return { shown: 'MENU dibuka.', spoken: 'Menu saya buka.', tag }; }
    if (k.pandu) { W.show('sg-rjp', { view: 'dewasa' }); pandu(); return { shown: 'Pemandu RJP dibuka. Panggil bantuan (119 atau 112), minta AED, lalu ketuk MULAI RJP. Tekan tengah dada 5 sampai 6 cm, 100 sampai 120 kali per menit.', spoken: 'Panggil bantuan dan minta AED. Ketuk mulai, lalu tekan tengah dada dengan keras dan cepat.', tag }; }
    if (k.sadar) { W.show('sg-rjp', { view: 'miring' }); return { shown: 'Periksa napasnya paling lama 10 detik. Tidak bernapas normal: mulai RJP dan panggil bantuan. Bernapas normal: miringkan dan awasi.', spoken: 'Periksa napasnya paling lama sepuluh detik. Bila tidak bernapas normal, mulai RJP dan panggil bantuan. Bila bernapas normal, miringkan dan awasi napasnya.', tag }; }
    W.show('sg-' + k.p, k.s ? { view: k.s.id } : {}); return k.s ? { shown: k.s.j + '. ' + k.s.u, spoken: lisan(k.s), tag } : { shown: P[k.p].judul + ' dibuka.', spoken: P[k.p].judul + ' saya buka.', tag };
  };
}

/* =============== tombol kembali ke MENU, dan tautan terkait di panel lama =============== */
const KAIT = { anjungan: [['COLREG', 'sg-colreg']], navyref: [['GMDSS dan ORU', 'sg-gmdss'], ['Kebakaran (FFA)', 'sg-ffa'], ['Alat keselamatan (LSA)', 'sg-lsa'], ['RJP dan AED', 'sg-rjp']], taktis: [['COLREG', 'sg-colreg'], ['Keamanan kapal', 'sg-isps']] };
function pasangDok() {
  const d = document.getElementById('dock'), q = $('#homeQuick .hq-btn[data-k=qMenu]'); if (!d || !q) return false;
  const beri = () => { if (!q.querySelector('svg')) q.prepend(ikon('kisi')); }; beri(); new MutationObserver(beri).observe(q, { childList: true });
  const isi = () => {
    const k = d.dataset.kind, hd = $('.wd-h', d), bd = $('.wd-body', d); if (d.hidden || !hd || !bd) return;
    if (k !== 'menu' && !$('.sg-kbl', hd)) { const b = h('button', { type: 'button', class: 'sg-b sg-kbl', text: T('qMenu'), 'aria-label': 'Kembali ke MENU', on: { click: () => W.show('menu', {}) } }); b.prepend(ikon('mundur')); hd.insertBefore(b, hd.lastElementChild); }
    if (KAIT[k] && !$('.sg-kait', bd)) bd.prepend(h('div', { class: 'sg-kait' }, KAIT[k].map(([t, v]) => btn(t, buka(v)))));
  };
  new MutationObserver(isi).observe(d, { attributes: true, attributeFilter: ['data-kind', 'hidden'], childList: true }); return true;
}
(async () => { for (let i = 0; i < 200 && !pasangDok(); i++) await jeda(100); })();
Object.assign(S, { cocok, pandu, get aktif() { return !!PD; } });
})(globalThis.NK = globalThis.NK || {});
