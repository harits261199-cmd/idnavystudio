/* ID NAVY — pog/papan.js: Papan Olah Gerak (POG) di Navigasi Anjungan.
   Otomatis: angka diketik, diucapkan, diketuk di papan, atau diambil dari GPS dan alat kapal; papan menggambar jawabannya.
   Manual: menggambar sendiri dengan pena, mistar, mistar sejajar, jangka, dan divider, lalu dicocokkan dengan hitungan. Kertasnya seperti papan olah gerak cetak:
   dua tampilan, Papan (lingkarannya saja) dan Lembar (dengan skala 2:1 sampai 5:1, tabel TIME BRG RNG, dan tiga skala logaritma), bisa diperbesar.
   Semuanya di perangkat ini, tanpa AI dan tanpa internet. Tampilan di dalam shadow root, memakai warna tema ID NAVY. */
(function (NK) {
'use strict';
const H = NK.pogHitung, B = NK.pogBahasa, KUNCI = 'idnavy.pog', LEMBAR = 'idnavy.pog.lembar', NM = 2000;   // yard per mil laut, kebiasaan papan olah gerak
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const kv = () => NK.kv || { get() {}, set() {} }, bulat = (x, n) => String(+x.toFixed(n));

/* ===== isian ===== */
const CONTOH = { oc: '020', os: '14', tb: '065', tr: '8', tc: '295', ts: '12', cl: '1', jp: '0900', wr: '330', wk: '22', tw: '120', tv: '12', fa: '340', fv: '20', mx: '16', gc: '090', gs: '12', pb: '180', pr: '4', nb: '270', nr: '2', ms: '18', br: false, sk: '20', obs: [['0900', '065', '8'], ['0906', '066', '6.2'], ['0912', '067', '4.5']], tj: '6', tm: '18', tk: '20', bt: '12', bw: '' };
const ARAH = 'oc tb tc wr tw fa gc pb nb'.split(' '), JARAK = 'tr cl pr nr tj'.split(' ');
const MODE = {
  cpa: { g: [['kita', { oc: 'halu', os: 'kec' }], ['sasaran', { tb: 'bar', tr: 'jrk', tc: 'halu', ts: 'kec' }], ['batas', { cl: 'aman', bt: 'btcpa', jp: 'jam' }]], w: ['oc', 'os', 'tb', 'tr', 'tc', 'ts'], t: ['tb', 'tr'] },
  egs: { g: [['kita', { oc: 'halu', os: 'kec' }], ['obs', null]], w: ['oc', 'os'] },
  angin: { g: [['kita', { oc: 'halu', os: 'kec' }], ['arel', { wr: 'hrel', wk: 'kec' }], ['batas', { bw: 'bangin' }]], w: ['oc', 'os', 'wr', 'wk'], i: 'arel' },
  terbang: { g: [['angin', { tw: 'dari', tv: 'kec' }], ['amau', { fa: 'hrel', fv: 'kec' }], ['kita', { mx: 'maks' }], ['batas', { bw: 'bangin' }]], w: ['tw', 'tv', 'fa', 'fv'], i: 'amau' },
  stasiun: { g: [['pemandu', { gc: 'halu', gs: 'kec' }], ['kini', { pb: 'bar', pr: 'jrk' }], ['baru', { nb: 'bar', nr: 'jrk' }], ['kita', { ms: 'perintah', jp: 'jam' }]], w: ['gc', 'gs', 'pb', 'pr', 'nb', 'nr', 'ms'], t: ['nb', 'nr'] },
  intercept: { g: [['sasaran', { tb: 'bar', tr: 'jrk', tc: 'halu', ts: 'kec' }], ['kita', { sk: 'kec', jp: 'jam' }]], w: ['tb', 'tr', 'tc', 'ts', 'sk'], t: ['tb', 'tr'] },
  lewat: { g: [['kita', { oc: 'halu', os: 'kec' }], ['sasaran', { tb: 'bar', tr: 'jrk', tc: 'halu', ts: 'kec' }], ['batas', { cl: 'aman', mx: 'maks', jp: 'jam' }]], w: ['oc', 'os', 'tb', 'tr', 'tc', 'ts', 'cl'], t: ['tb', 'tr'] }
};
const NAMA = {}; Object.values(MODE).forEach(m => m.g.forEach(([g, f]) => f && Object.entries(f).forEach(([k, l]) => { NAMA[k] = NAMA[k] || [g, l]; })));
const salinan = o => JSON.parse(JSON.stringify(o));
const angka = s => { s = String(s == null ? '' : s).trim().replace(',', '.'); return s === '' || !isFinite(s) || +s < 0 ? NaN : +s; };
const jamMenit = s => { const m = /^\s*(\d{1,2})[:.]?(\d{2})\s*$/.exec(s == null ? '' : s); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : NaN; };
const d3 = a => String(Math.round(H.norm(a)) % 360).padStart(3, '0'), d31 = x => (Math.round(H.norm(x) * 10) % 3600 / 10).toFixed(1).padStart(5, '0').replace(/\.0$/, '');
const pukul = (m0, jam) => { if (isNaN(m0)) return ''; const m = ((Math.round(m0 + jam * 60) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + String(m % 60).padStart(2, '0'); };

const TINGKAT = [.1, .2, .5, 1, 2, 3, 4, 5, 10, 20, 30, 50, 100], TINGKATY = [100, 200, 300, 400, 500, 1000, 2000, 3000, 4000, 5000, 10000, 20000, 50000].map(y => y / NM), TINGKATK = [.5, 1, 2, 3, 4, 5, 10, 20, 50];
const pas = (L, m) => L.find(x => x * 10 >= m * .999) || L[L.length - 1];
const LAMBUNG = 'M0-6C2.4-3 2.4 1 1.9 5L-1.9 5C-2.4 1-2.4-3 0-6Z';
const TITIK = ['', 'R', 'M', 'E', 'R1', 'MX', 'CPA'];   // nama titik pada plot radar; kosong = M1, M2, … menurut urutan
const ALAT = ['pena', 'hapusan', 'mistar', 'sejajar', 'segitiga', 'jangka', 'divider', 'titikA', 'tangan'];
/* skala cetak pada Lembar, dalam satuan papan. Tegak: [kali, x, jarak garis kecil, arah angka]. Mendatar: waktu di y 113, jarak di y 127,5, kecepatan di y 142;
   modulus skala jarak setengahnya dan letaknya tepat di tengah, jadi garis lurus lewat dua nilai menunjuk nilai ketiga: jarak = kecepatan × waktu / 60 */
const TEGAK = [[2, -118, .2, -1], [3, -107, .5, -1], [4, 107, .5, 1], [5, 118, .5, 1]], LA = -46.5, LM = 71, L60 = Math.log10(60), YS = { t: 113, d: 127.5, s: 142 }, BATAS = { t: [.1, 200], d: [.0125, 100], s: [1, 60] };
const keX = (k, v) => k === 'd' ? LA + LM / 2 * (Math.log10(v) + L60) : LA + LM * Math.log10(v), dariX = (k, x) => k === 'd' ? 10 ** ((x - LA) / LM * 2 - L60) : 10 ** ((x - LA) / LM);
const KOTAK_LEMBAR = [-130, -117, 260, 266];
const IKON = { pena: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', hapusan: 'M8 20h12M4.500 15L13 6l6 5.500-7 8H8zM9 10.500l6 5.500', mistar: 'M3 17L17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2', sejajar: 'M3 7h14l4-3M3 20h14l4-3M8 7l-3 13M15 7l-3 13', segitiga: 'M2.5 6h19L12 20zM8.5 9.5a4 4 0 0 0 7 0', jangka: 'M12 2v3M12 5L6 21M12 5l5 13M17 18l1 3M8 16c3 2 6 2 8.500-.5', divider: 'M12 2v3M12 5L7 21M12 5l5 16M9.500 13h5', titikA: 'M12 4v16M4 12h16M12 9a3 3 0 1 0 .01 0', tangan: 'M12 3v18M3 12h18M9.500 5.500L12 3l2.500 2.500M9.500 18.500L12 21l2.500-2.500M5.500 9.500L3 12l2.500 2.500M18.500 9.500L21 12l-2.500 2.500' };
const TINTA = [['#e6f6ff', '#0c1f2e'], ['#ff6b7d', '#c0243d'], ['#ffc457', '#8f5e00'], ['#3ee6a0', '#0b7a52']];   // [tema gelap, tema terang dan gambar yang disimpan]

const CSS = `
:host{display:block;container-type:inline-size;color:var(--text);--ink:var(--text);--mut:var(--muted);--grid:var(--a1);--gar:var(--line2);--isi:var(--surface2);--kita:var(--ok);--sas:var(--danger);--angka:color-mix(in srgb,var(--text) 72%,var(--a1));font-size:16px;line-height:1.45}
:host(.besar){position:fixed;inset:0;z-index:880;background:var(--sheet);overflow:auto;overscroll-behavior:contain;padding:calc(env(safe-area-inset-top) + 8px) calc(env(safe-area-inset-right) + 10px) calc(env(safe-area-inset-bottom) + 8px) calc(env(safe-area-inset-left) + 10px)}
*{box-sizing:border-box;min-width:0;-webkit-tap-highlight-color:transparent}[hidden]{display:none!important}
h2,p,ol,ul,fieldset{margin:0;padding:0;border:0}h2,legend{font-size:17px;font-weight:600;line-height:1.3;padding:0}
button,input,select{font:inherit;color:inherit}button{cursor:pointer;touch-action:manipulation}button,select{min-height:44px}
:focus-visible{outline:2px solid var(--a1);outline-offset:2px}
.akar{font-variant-numeric:tabular-nums}
.deret{display:flex;flex-wrap:wrap;gap:6px}
.b{background:color-mix(in srgb,var(--surface) 70%,transparent);border:1px solid var(--line2);border-radius:4px;padding:5px 12px;font-size:15px;line-height:1.25;text-align:center}
.b[aria-pressed=true]{background:color-mix(in srgb,var(--a1) 24%,var(--sheet));border-color:var(--a1);font-weight:600}.b:disabled{opacity:.42;cursor:default}
#cara{margin:10px 0 12px;display:grid;grid-template-columns:1fr 1fr;max-width:420px}#cara .b{border-radius:0}#cara .b:first-child{border-start-start-radius:4px;border-end-start-radius:4px}#cara .b:last-child{border-start-end-radius:4px;border-end-end-radius:4px;border-inline-start:0}
.meja{display:grid;gap:16px 24px}
#alatan{display:grid;gap:8px;margin-bottom:8px}#alat{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
#alat .b{display:grid;justify-items:center;gap:1px;padding:5px 2px;font-size:13px;line-height:1.15;min-height:54px;align-content:center;overflow-wrap:anywhere}#alat svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round}
.wn{width:44px;padding:0;display:grid;place-items:center}.wn i{width:22px;height:22px;border-radius:50%;background:var(--c);box-shadow:0 0 0 1.5px var(--mut)}
#gaya,#lihat{display:contents}.pas{width:44px;padding:0;display:grid;place-items:center;font-size:20px}.pas svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.zum{display:flex;align-items:center}.zum output{min-width:50px;text-align:center;font-size:15px}
.bingkai{position:relative;width:100%;aspect-ratio:var(--asp,1);margin-inline:auto}.bingkai.kertas{--sheet:#fff;--ink:#0c1f2e;--mut:#4b6472;--grid:#2c3a43;--angka:#2c3a43;--kita:#0b7a52;--sas:#c0243d;--a1:#0a6f93;--a2:#8f5e00;background:#fff}#papan,#tinta,#bantu{position:absolute;inset:0;width:100%;height:100%;display:block;direction:ltr}#bantu{pointer-events:none}
#tinta{touch-action:none;cursor:crosshair}
.akar text{font-family:inherit;paint-order:stroke;stroke:var(--sheet);stroke-linejoin:round}
#papan.siap{cursor:crosshair;outline:2px dashed var(--sas);outline-offset:-2px}
.baca{min-height:48px;padding:6px 0;overflow:hidden;font-size:16px;font-weight:600}.baca small{display:block;font-weight:400;font-size:14px;color:var(--mut);line-height:1.35}
.rapat{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;justify-content:space-between}
.kecil{font-size:14px;color:var(--mut);line-height:1.4}
.kunci{list-style:none;display:grid;gap:2px;margin-top:6px}.kunci li{display:flex;gap:9px;align-items:center;font-size:15px}.kunci i{flex:none;width:30px;border-top:3px solid}.kunci b{font-weight:600;flex:none;direction:ltr}
.k{color:var(--kita)}.s{color:var(--sas)}.r{color:var(--ink)}.kunci i.r{border-top-style:dashed}
#cara-sk{margin-top:8px;font-size:15px}#cara-sk summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:600}#cara-sk summary::before{content:'';width:8px;height:8px;border-inline-end:2px solid var(--a1);border-block-end:2px solid var(--a1);transform:rotate(45deg);margin-inline:4px 12px}#cara-sk[open] summary::before{transform:rotate(225deg)}#cara-sk ol{padding-inline-start:24px;display:grid;gap:6px;line-height:1.45}
#waktu{display:block;margin-top:8px}#geser-o{width:100%;height:36px;accent-color:var(--a1);margin:0}
.hasil{border:1px solid var(--a1);background:color-mix(in srgb,var(--a1) 13%,var(--sheet));padding:12px 14px;border-radius:4px}
.angka{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;align-items:end}.angka b{display:block;font-size:clamp(26px,8cqi,40px);font-weight:700;line-height:1.08}.angka span{display:block;font-size:14px;line-height:1.25;color:var(--mut)}
.hasil ul{list-style:none;margin-top:8px;display:grid;gap:2px;font-size:15px}.hasil ul:empty,#awas:empty,#opsi:empty,#banding:empty{display:none}
#awas{margin:0 0 12px}/* bilah kecil yang ikut turun saat kotak peringatannya sudah tergulir ke atas */
#awas-k{position:sticky;top:58px;height:0;z-index:4}#awas-k button{display:block;width:100%;min-height:44px;padding:8px 14px;border:2px solid var(--aw);border-inline-start-width:8px;border-radius:4px;background:color-mix(in srgb,var(--aw) 30%,var(--sheet));color:var(--ink);font-size:15px;font-weight:600;text-align:start;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;--aw:var(--warn)}#awas-k.lv2 button{--aw:var(--sas)}#awas-k b{margin-inline-end:10px}.akar.besar #awas-k{display:none}
.aw{--aw:var(--gar);display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 12px;align-items:start;border:1px solid var(--aw);border-inline-start-width:6px;background:color-mix(in srgb,var(--aw) 16%,var(--sheet));padding:10px 14px;border-radius:4px;font-size:16px;line-height:1.4}.aw.lv1{--aw:var(--warn)}.aw.lv2{--aw:var(--sas);border-width:2px;border-inline-start-width:8px;background:color-mix(in srgb,var(--aw) 24%,var(--sheet))}
.aw>svg{width:30px;height:30px;fill:none;stroke:var(--aw);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}.aw b{display:block;font-size:19px;line-height:1.25;color:color-mix(in srgb,var(--aw) 70%,var(--ink))}.aw p{font-weight:600}.aw p+p{margin-top:3px}.aw .aksi{grid-column:1/-1;margin-top:4px}.aw.lv0{display:block}.aw.lv2 svg{animation:kedip 1s steps(1) infinite}@keyframes kedip{50%{opacity:.25}}
#banding{list-style:none;display:grid;gap:4px;margin-top:8px;padding:8px 14px;border:1px solid var(--line2);border-radius:4px;font-size:15px}
#opsi{display:grid;gap:6px;margin-top:12px}#opsi .b{text-align:start;padding:7px 12px}#opsi .b b{display:block;font-weight:600}#opsi .b span{display:block;font-size:14px;color:var(--mut);font-weight:400}
form{display:grid;gap:16px;margin-top:16px}
.kotak{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 10px;margin-top:6px;align-items:end}.kotak label>span,.amat label>span{display:block;font-size:14px;line-height:1.3;color:var(--mut);margin-bottom:3px}
.isi{display:flex;align-items:center;border:1px solid var(--line2);border-radius:4px;background:var(--sheet);font-style:normal}.isi:focus-within{outline:2px solid var(--a1)}
.isi input{width:100%;height:44px;border:0;background:none;padding:0;padding-inline-start:11px;font-size:19px;font-weight:600;outline:0}.isi em{font-style:normal;padding-inline:4px 9px;color:var(--mut);font-size:14px;flex:none}
.kotak select{width:100%;height:46px;border:1px solid var(--line2);border-radius:4px;background:var(--sheet);padding:0 8px;font-size:16px}
#satuan-o{border:1px solid var(--line2);border-radius:4px;background:var(--sheet);padding:0 8px}
.amat{display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) 40px;gap:7px;margin-top:6px;align-items:end}.amat .isi input{padding-inline-start:8px;font-size:17px}.amat .isi em{padding-inline:2px 5px}.amat .b{height:46px;padding:0;font-size:21px}
.centang{display:flex;gap:10px;align-items:center;min-height:44px;margin-top:4px;font-size:15px}.centang input{width:22px;height:22px;accent-color:var(--a1);flex:none}
.aksi{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.bawah{display:grid;gap:22px 28px;margin-top:22px;padding-top:16px;border-top:1px solid var(--line)}
#langkah{margin-top:6px;padding-inline-start:24px;display:grid;gap:6px;font-size:15px}#langkah li::marker{font-weight:600;color:var(--a1)}
#tsd-h{font-size:26px;font-weight:700;line-height:1.2;margin-top:10px}#catatan{margin-top:18px;max-width:75ch}
@container (min-width:640px){#alat{grid-template-columns:repeat(9,minmax(0,1fr))}.meja{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr)}.bawah{grid-template-columns:minmax(0,1.3fr) minmax(0,1fr)}}
/* layar penuh untuk menggambar: alat di kiri, papan sebesar mungkin */
.akar.besar #mode,.akar.besar #cara,.akar.besar form,.akar.besar #opsi,.akar.besar #sampel,.akar.besar #aksi,.akar.besar .bawah,.akar.besar #catatan,.akar.besar #waktu,.akar.besar #satuan-o,.akar.besar #taruh{display:none}
.akar.besar .meja{display:grid;grid-template-columns:minmax(0,1fr);gap:8px 14px;align-items:start}.akar.besar .kiri,.akar.besar .kanan{display:contents}.akar.besar #alatan{margin:0}.akar.besar .bingkai{width:min(100%,calc((100dvh - 250px)*var(--asp,1)));min-width:240px}
@media (min-aspect-ratio:1/1){.akar.besar .meja{grid-template-columns:minmax(210px,290px) minmax(0,1fr);grid-template-rows:repeat(8,auto) 1fr}.akar.besar .meja>section>*{grid-column:1}.akar.besar #alat{grid-template-columns:repeat(3,minmax(0,1fr))}.akar.besar .meja>section>.bingkai{grid-column:2;grid-row:1/10;width:min(100%,calc((100dvh - 20px)*var(--asp,1)));position:sticky;top:0}}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}`;
const HTML = `<div class="akar notranslate"><div class="deret" id="mode" role="group"></div><div id="cara" role="group"></div><div id="awas" role="alert"></div><div id="awas-k" hidden><button type="button" data-a="keawas"></button></div>
<div class="meja"><section class="kiri"><div id="alatan" hidden><div id="alat" role="toolbar"></div><div class="deret"><div id="gaya"></div><div id="lihat"></div></div></div>
<div class="bacaan" id="bacaan" hidden><p class="baca" id="baca" role="status"></p><div class="deret" id="atur"></div></div>
<div class="bingkai"><svg id="papan" role="img"></svg><canvas id="tinta" hidden></canvas><svg id="bantu" hidden aria-hidden="true"></svg></div>
<div class="kaki"><div class="rapat"><p class="kecil" id="skala"></p><select id="satuan-o"><option value="nm">NM</option><option value="yd">yard</option></select></div><div class="kotak" id="skala-f" hidden></div><details id="cara-sk" hidden><summary></summary><ol></ol></details><ul class="kunci" id="kunci"></ul>
<label id="waktu"><span id="saat"></span><input id="geser-o" type="range" min="0" max="1" step="0.005"></label><div class="aksi" id="aksi-p"></div></div></section>
<section class="kanan"><div id="cocok-w" hidden></div><div class="hasil" aria-live="polite"><div class="angka" id="angka"></div><ul id="info"></ul></div><ul id="banding"></ul><div id="opsi"></div>
<form id="form" autocomplete="off"></form><p class="kecil" id="sampel" style="margin-top:8px"></p><div class="aksi" id="aksi"></div></section></div>
<div class="bawah"><section id="langkah-w"><h2 id="langkah-h"></h2><ol id="langkah"></ol><div class="aksi"><button type="button" class="b" id="bacakan"></button></div></section><section id="tsd-w"><h2 id="tsd-j"></h2><div class="kotak" id="tsd"></div><p id="tsd-h"></p></section></div>
<p class="kecil" id="catatan"></p></div>`;

function mount(host, o) {
  o = o || {};
  const root = host.shadowRoot || host.attachShadow({ mode: 'open' }), $ = i => root.getElementById(i); root.innerHTML = '<style>' + CSS + '</style>' + HTML;
  for (const e of ['keydown', 'keyup', 'keypress']) host.addEventListener(e, x => { if (!(x.key === 'Escape' && !S.layar)) x.stopPropagation(); });   // Spasi di kolom isian jangan memicu mikrofon
  const awal = () => ({ v: 1, mode: 'cpa', u: 'nm', p: {}, sl: 0, cari: 'tk', contoh: true, cr: 'o', alat: 'pena', w: 0, tb2: false, mg: true, ph: true, md: '', mk: '', cocok: false, lb: '', kt: false, sg: false, pj: false, bs: false, nt: '', bis: false, gps: false, ...salinan(CONTOH) });
  let S = awal(), HIS = [], akhir = '', siap = false, HASIL = null, GB = null, T = B.id, F1, F2, TD = ': ', TT = '. ', mati = false;
  try { const s = JSON.parse(kv().get(KUNCI) || 'null'); if (s && s.v === 1 && MODE[s.mode] && Array.isArray(s.obs)) S = { ...awal(), ...s, p: s.p || {}, layar: false }; } catch (_) {}
  if (o.mode && MODE[o.mode]) S.mode = o.mode; if (o.cara) S.cr = o.cara === 'manual' ? 'm' : 'o'; if (o.lembar) S.lb = 'l';
  const nil = k => JARAK.includes(k) && S.u === 'yd' ? angka(S[k]) / NM : angka(S[k]), jarakObs = s => S.u === 'yd' ? angka(s) / NM : angka(s);
  const bhs = () => { const c = NK.i18n && NK.i18n.current ? NK.i18n.current() : 'id'; return B[c] ? c : 'id'; };

  /* ===== tulisan ===== */
  const t = (k, x) => T[k].replace(/\{(\w+)\}/g, (_, y) => T._rtl ? '\u2068' + x[y] + '\u2069' : x[y]);
  const f1 = x => F1.format(Math.abs(x) < .05 ? 0 : x), jr = nm => S.u === 'yd' ? F2.format(Math.round(nm * NM / 10) * 10) + ' yd' : (nm < 10 ? F2 : F1).format(nm) + ' NM', jr2 = nm => jr(nm).split(/ (?=\S+$)/);
  const mnt = j => { const m = j * 60; return m < 100 ? F1.format(m) : F1.format(Math.round(m)); }, kn = s => f1(s) + ' ' + T.knot, hk = (c, s) => d3(c) + '°, ' + kn(s);
  const besarT = (n, jam, m0) => [n, mnt(jam), T.menit + (isNaN(m0) ? '' : ', ' + pukul(m0, jam))], besarJ = (n, nm, x) => { const [a, b] = jr2(nm); return [n, a, b + (x ? ', ' + x : '')]; };
  function bahasa() { const c = bhs(); T = B[c]; F1 = new Intl.NumberFormat(T._l, { maximumFractionDigits: 1 }); F2 = new Intl.NumberFormat(T._l, { maximumFractionDigits: 2 }); TD = { ja: '：', zh: '：', fr: ' : ' }[c] || ': '; TT = { ja: '。', zh: '。' }[c] || '. '; host.lang = c; root.querySelector('.akar').dir = T._rtl ? 'rtl' : 'ltr'; }

  /* ===== tujuh hitungan ===== */
  const pilihan = n => Math.min(S.p[S.mode] || 0, n - 1);
  const HIT = {
    cpa() {
      const O = H.vek(nil('oc'), nil('os')), G = H.vek(nil('tc'), nil('ts')), P = H.vek(nil('tb'), nil('tr')), W = H.kurang(G, O), c = H.cpa(P, W), m0 = jamMenit(S.jp), cl = nil('cl'), R = nil('tr');
      const q = { kunci: [['e–r', 'k', 'kita', O], ['e–m', 's', 'sasaran', G], ['r–m', 'r', 'rel', W]], v: { r: O, m: G }, rel: ['r', 'm'], tj: [['s', 'M1', P, nil('tc')]], hk: nil('oc') };
      const st = [t('s_taruh', { m: 'M1', b: d3(nil('tb')), r: jr(R), o: 'R' }), t('s_vek', { v: 'e–r', c: d3(nil('oc')), s: f1(nil('os')) }), t('s_vek', { v: 'e–m', c: d3(nil('tc')), s: f1(nil('ts')) })];
      if (c.tetap) return { ...q, big: [besarJ(T.jrk, R), [T.bar, d3(nil('tb')), '°']], info: [], awas: T.w_tetap, st };
      const s = H.pjg(W), lewat = c.t <= 0, kecil = c.jarak < .02;
      st.push(t('s_rel', { v: 'r–m', c: d3(H.arah(W)), s: f1(s) }), t('s_geser', { v: 'r–m', m: 'M1' }), t('s_cpa', { o: 'R', b: kecil ? '---' : d3(c.bar), r: jr(c.jarak) }));
      if (!lewat) st.push(t('s_waktu', { r: jr(H.pjg(H.kurang(c.C, P))), s: f1(s), t: mnt(c.t) }));
      return { ...q, lintas: { P, W, T: lewat ? 1 : c.t * 1.7, k: 's', halu: nil('tc') }, titik: [['CPA', c.C]], tegak: c.C, big: lewat ? [besarJ(T.jrk, R), [T.bar, d3(nil('tb')), '°'], [T.rel, d3(H.arah(W)) + '°', kn(s)]] : [besarJ('CPA', c.jarak), besarT('TCPA', c.t, m0), [T.bar, kecil ? '---' : d3(c.bar), '°']],
        info: [T.rel + TD + hk(H.arah(W), s)].concat(lewat || kecil ? [] : [T.pos_s + TD + T[H.sisiLewat(P, W, nil('oc'))]]), ring: cl > 0 ? cl : 0,
        awas: lewat ? T.w_lewat : c.jarak < cl ? [t('w_dekat', { x: jr(cl) }), c.jarak < R * .05 ? T.w_tubruk : ''].join(' ').trim() : '', st };
    },
    egs() {
      let geserHari = 0, lalu = -1; const obs = [];
      for (const [j, b, r] of S.obs) { const m = jamMenit(j), bb = angka(b), rr = jarakObs(r); if (isNaN(m) || isNaN(bb) || isNaN(rr)) continue; if (bb > 360) return { err: T.e_arah }; if (m < lalu) geserHari += 1440; lalu = m; obs.push({ t: (m + geserHari) / 60, P: H.vek(bb, rr), b: bb, r: rr, m }); }
      const O = H.vek(nil('oc'), nil('os')), g = obs.length > 1 ? H.gerakSasaran(obs, O) : null; if (!g) return { err: T.e_obs, hk: nil('oc'), tj: obs.map((x, i) => ['s', 'M' + (i + 1), x.P, null]) };
      const n = obs.length, a = obs[0], z = obs[n - 1], dt = z.t - a.t, s = H.pjg(g.W), c = H.cpa(g.P, g.W), nama = 'M' + n, L = H.pjg(H.kurang(g.P, g.P0)), ada = !c.tetap && c.t > 0;
      return { sasaran: { tb: H.arah(g.P), tr: H.pjg(g.P), tc: g.halu, ts: g.kec, jp: pukul(z.m, 0) }, kunci: [['e–r', 'k', 'kita', O], ['r–m', 'r', 'rel', g.W], ['e–m', 's', 'sasaran', g.T]], v: { r: O, m: g.T }, rel: ['r', 'm'], hk: nil('oc'), tj: obs.map((x, i) => ['s', 'M' + (i + 1), x.P, i === n - 1 ? g.halu : null]),
        lintas: { P: g.P0, W: g.W, T: dt + (ada ? c.t * 1.6 : dt), k: 's', halu: g.halu }, titik: ada ? [['CPA', c.C]] : [], tegak: ada ? c.C : null,
        big: [[T.halu, d3(g.halu), '°'], [T.kec, f1(g.kec), T.knot], ada ? besarJ('CPA', c.jarak, pukul(z.m, c.t)) : besarJ(T.jrk, H.pjg(g.P))], info: [T.rel + TD + hk(H.arah(g.W), s)].concat(ada ? ['TCPA' + TD + mnt(c.t) + ' ' + T.menit] : []),
        awas: [n > 2 && g.selisih > Math.max(.1, L * .06) ? t('w_beda', { x: jr(g.selisih) }) : '', !ada && !c.tetap ? T.w_lewat : ''].join(' ').trim(),
        st: [...obs.map((x, i) => t('s_taruh', { m: 'M' + (i + 1), b: d3(x.b), r: jr(x.r), o: 'R' })), t('s_hub', { a: 'M1', b: nama, c: d3(H.arah(g.W)) }), t('s_kecr', { r: jr(L), t: mnt(dt), s: f1(s) }), t('s_vek', { v: 'e–r', c: d3(nil('oc')), s: f1(nil('os')) }), t('s_dari', { a: 'r', c: d3(H.arah(g.W)), s: f1(s), b: 'm' }), t('s_baca', { v: 'e–m', c: d3(g.halu), s: f1(g.kec) })] };
    },
    angin() {
      const w = H.anginBenar(nil('oc'), nil('os'), nil('wr'), nil('wk')), ke = H.arah(w.W), kA = H.arah(w.A);
      return { angin: { tw: w.dari, tv: w.kec }, kunci: [['e–r', 'k', 'kita', w.O], ['r–w', 'r', 'arel', w.A], ['e–w', 's', 'angin', w.W]], v: { r: w.O, w: w.W }, rel: ['r', 'w'], hk: nil('oc'),
        big: [[T.dari, w.kec < .05 ? '---' : d3(w.dari), '°'], [T.kec, f1(w.kec), T.knot], ['Beaufort', H.beaufort(w.kec), '']], info: [], awas: '',
        st: [t('s_vek', { v: 'e–r', c: d3(nil('oc')), s: f1(nil('os')) }), t('s_dari', { a: 'r', c: d3(kA), s: f1(nil('wk')), b: 'w' }), t('s_angin', { v: 'e–w', c: d3(ke), d: d3(w.dari), s: f1(w.kec) })] };
    },
    terbang() {
      const L = H.flying(nil('tw'), nil('tv'), nil('fa'), nil('fv')), W = H.vek(nil('tw') + 180, nil('tv')), mx = nil('mx');
      if (!L.length) return { err: t('e_angin', { s: f1(nil('tv')) }), kunci: [['e–w', 's', 'angin', W]], v: { w: W } };
      const i = pilihan(L.length), x = L[i], A = H.kurang(W, x.V), r = 'e–r';
      return { hk: x.halu, kunci: [['e–w', 's', 'angin', W], ['r–w', 'r', 'arel', A], [r, 'k', 'kita', x.V]], v: { w: W, r: x.V }, rel: ['r', 'w'], big: [[T.halu, d3(x.halu), '°'], [T.kec, f1(x.kec), T.knot], [T.arel, d3(nil('fa')) + '°', kn(nil('fv'))]], info: [], awas: x.kec > mx ? T.w_maks : '',
        opsi: L.map(y => [T.halu + ' ' + d3(y.halu) + '°', kn(y.kec) + (y.kec > mx ? TT + T.w_maks : '')]), i,
        st: [t('s_vek', { v: 'e–w', c: d3(H.arah(W)), s: f1(nil('tv')) }), t('s_dari', { a: 'w', c: d3(H.arah(A) + 180), s: f1(nil('fv')), b: 'r' }), t('s_baca', { v: r, c: d3(x.halu), s: f1(x.kec) })] };
    },
    stasiun() {
      const tb = S.br ? nil('gc') : 0, G = H.vek(nil('gc'), nil('gs')), P1 = H.vek(nil('pb') + tb, nil('pr')), P2 = H.vek(nil('nb') + tb, nil('nr')), Z = nil('ms'), K = H.stasiun(G, P1, P2, Z), m0 = jamMenit(S.jp);
      const dasar = { kunci: [['e–r', 's', 'pemandu', G]], v: { r: G }, hk: nil('gc'), pusat: 's', tj: [['k', 'M1', P1, null], ['k', 'M2', P2, null]] };
      if (K.diam) return { ...dasar, err: T.e_diam }; if (!K.sol.length) return { ...dasar, err: t('e_kec', { s: f1(Z), x: f1(K.min) }) };
      const i = pilihan(K.sol.length), x = K.sol[i], W = H.kurang(x.v, G), c = H.arah(W);
      return { ...dasar, kunci: [...dasar.kunci, ['r–m', 'r', 'rel', W], ['e–m', 'k', 'kita', x.v]], v: { r: G, m: x.v }, rel: ['r', 'm'], lingkar: Z, tj: [['k', 'M1', P1, x.halu], ['k', 'M2', P2, null]], lintas: { P: P1, W, T: x.t, k: 'k', halu: x.halu, stop: 1 },
        big: [[T.halu, d3(x.halu), '°'], besarT(T.lama, x.t, m0), [T.kec, f1(Z), T.knot]], dekat: K.dekat, dekat0: Math.min(H.pjg(P1), H.pjg(P2)), info: [T.rel + TD + d3(c) + '°, ' + jr(K.L) + ', ' + kn(x.k), T.dekatp + TD + jr(K.dekat)], awas: '',
        opsi: K.sol.length > 1 ? K.sol.map(y => [T.halu + ' ' + d3(y.halu) + '°', T.lama + ' ' + mnt(y.t) + ' ' + T.menit]) : null, i,
        st: [t('s_taruh', { m: 'M1', b: d3(H.arah(P1)), r: jr(H.pjg(P1)), o: 'R' }), t('s_taruh', { m: 'M2', b: d3(H.arah(P2)), r: jr(H.pjg(P2)), o: 'R' }), t('s_hub', { a: 'M1', b: 'M2', c: d3(c) }), t('s_vek', { v: 'e–r', c: d3(nil('gc')), s: f1(nil('gs')) }), t('s_lingk', { s: f1(Z) }), t('s_potong', { a: 'r', c: d3(c), b: 'm' }), t('s_baca', { v: 'e–m', c: d3(x.halu), s: f1(Z) }), t('s_waktu', { r: jr(K.L), s: f1(x.k), t: mnt(x.t) })] };
    },
    intercept() {
      const P = H.vek(nil('tb'), nil('tr')), G = H.vek(nil('tc'), nil('ts')), Z = nil('sk'), m0 = jamMenit(S.jp), dasar = { kunci: [['e–m', 's', 'sasaran', G]], v: { m: G }, tj: [['s', 'M1', P, nil('tc')]] };
      if (nil('tr') < 1e-6) return { ...dasar, err: t('isi', { x: T.sasaran + ' – ' + T.jrk }) };
      const I = H.intercept(P, G, Z); if (!I.sol.length) return { ...dasar, err: t('e_kec', { s: f1(Z), x: f1(I.min) }) };
      const i = pilihan(I.sol.length), x = I.sol[i], W = H.kurang(G, x.v);
      return { ...dasar, hk: x.halu, kunci: [['e–m', 's', 'sasaran', G], ['r–m', 'r', 'rel', W], ['e–r', 'k', 'kita', x.v]], v: { m: G, r: x.v }, rel: ['r', 'm'], lingkar: Z, lintas: { P, W, T: x.t, k: 's', halu: nil('tc'), stop: 1 },
        big: [[T.halu, d3(x.halu), '°'], besarT(T.waktu, x.t, m0), (() => { const [a, b] = jr2(H.pjg(x.titik)); return [T.titik, d3(H.arah(x.titik)) + '°', a + ' ' + b]; })()], info: [T.rel + TD + hk(H.arah(W), x.k)], awas: '',
        opsi: I.sol.length > 1 ? I.sol.map(y => [T.halu + ' ' + d3(y.halu) + '°', mnt(y.t) + ' ' + T.menit]) : null, i,
        st: [t('s_taruh', { m: 'M1', b: d3(nil('tb')), r: jr(nil('tr')), o: 'R' }), t('s_hub', { a: 'M1', b: 'R', c: d3(H.arah(W)) }), t('s_vek', { v: 'e–m', c: d3(nil('tc')), s: f1(nil('ts')) }), t('s_lingk', { s: f1(Z) }), t('s_potong', { a: 'm', c: d3(nil('tb')), b: 'r' }), t('s_baca', { v: 'e–r', c: d3(x.halu), s: f1(Z) }), t('s_waktu', { r: jr(nil('tr')), s: f1(x.k), t: mnt(x.t) })] };
    },
    lewat() {
      const P = H.vek(nil('tb'), nil('tr')), G = H.vek(nil('tc'), nil('ts')), D = nil('cl'), mx = nil('mx'), m0 = jamMenit(S.jp), O = H.vek(nil('oc'), nil('os'));
      const dasar = { kunci: [['e–m', 's', 'sasaran', G]], v: { m: G }, tj: [['s', 'M1', P, nil('tc')]], ring: D, hk: nil('oc') };
      const L = H.lewatAman(P, G, nil('oc'), nil('os'), D); if (!L) return { ...dasar, err: T.e_dalam }; if (!L.sol.length) return { ...dasar, err: T.e_tak };
      const i = pilihan(L.sol.length), x = L.sol[i], W = H.kurang(G, x.V), u = H.arah(W), bk = y => y.jenis === 'kec' ? T.ubah : Math.abs(y.belok) < .5 ? T.lurus : t(y.belok > 0 ? 'bkanan' : 'bkiri', { n: Math.round(Math.abs(y.belok)) });
      const posK = y => y.sisi ? T.pos_k + TD + T[y.sisi] : '', kini = !L.kini.tetap && L.kini.t > 0 ? L.kini.jarak : null;
      return { ...dasar, hk: x.halu, kunci: [['e–m', 's', 'sasaran', G], ['r–m', 'r', 'rel', W], ['e–r', 'k', 'kita', x.V]], v: { m: G, r: x.V }, rel: ['r', 'm'], lingkar: x.jenis === 'halu' ? nil('os') : 0, lintas: { P, W, T: x.c.t * 1.7, k: 's', halu: nil('tc') }, lama: H.kurang(G, O), titik: [['CPA', x.c.C]], tegak: x.c.C,
        big: [[T.halu, d3(x.halu), '°'], [T.kec, f1(x.kec), T.knot], besarT('TCPA', x.c.t, m0)], info: [bk(x), posK(x), T.p2tl].filter(Boolean), baik: kini === null || kini >= D ? (kini === null ? T.w_lewat : t('w_sudah', { x: jr(kini) })) : '', awas: x.kec > mx + .05 ? T.w_maks : '',
        opsi: L.sol.map(y => [T.halu + ' ' + d3(y.halu) + '°, ' + kn(y.kec), [bk(y), posK(y)].filter(Boolean).map(z => z + TT).join('') + (y.kec > mx + .05 ? T.w_maks : '')]), i,
        st: [t('s_taruh', { m: 'M1', b: d3(nil('tb')), r: jr(nil('tr')), o: 'R' }), t('s_lingr', { r: jr(D), o: 'R' }), t('s_singgung', { m: 'M1', c: d3(u) }), t('s_vek', { v: 'e–m', c: d3(nil('tc')), s: f1(nil('ts')) }), ...(x.jenis === 'halu' ? [t('s_lingk', { s: f1(nil('os')) }), t('s_potong', { a: 'm', c: d3(u + 180), b: 'r' })] : [t('s_potongh', { a: 'm', c: d3(u + 180), h: d3(x.halu), b: 'r' })]), t('s_baca', { v: 'e–r', c: d3(x.halu), s: f1(x.kec) })] };
    }
  };
  const lbl = k => { for (const [g, f] of MODE[S.mode].g) if (f && f[k]) return [g, f[k]]; return NAMA[k]; };
  function hitung() {
    const m = MODE[S.mode], kosong = m.w.filter(k => isNaN(nil(k))); if (kosong.length) return { err: t('isi', { x: kosong.map(k => T[lbl(k)[0]] + ' – ' + T[lbl(k)[1]]).join(', ') }) };
    if (m.w.some(k => ARAH.includes(k) && nil(k) > 360)) return { err: T.e_arah }; return HIT[S.mode]();
  }

  /* ===== papan ===== */
  let KISI = null; const badan = () => S.layar ? null : host.closest('.wd-body');   // di dalam panel, papan tidak lebih tinggi dari panelnya
  function kisi() {
    const man = S.cr === 'm', lb = man && LB(), bk = $('papan').parentNode; root.querySelector('.akar').style.setProperty('--asp', lb ? (KOTAK_LEMBAR[2] / KOTAK_LEMBAR[3]).toFixed(4) : '1'); bk.classList.toggle('kertas', man && S.kt); const bd = badan(); bk.style.maxWidth = bd ? Math.max(280, bd.clientHeight - 72) * (lb ? KOTAK_LEMBAR[2] / KOTAK_LEMBAR[3] : 1) + 'px' : '';
    const lebar = $('papan').clientWidth || 360, kunci = lebar + (man ? 'm' : 'o') + (lb ? 'l' : 'p'); if (KISI && KISI.kunci === kunci) return KISI; if (man) return KISI = { kunci, ...cetak(lebar, lb) };
    const U = 100 / (1 - 52 / lebar), px = 2 * U / lebar, fs = 13 * px, n = x => x.toFixed(2), w = x => n(x * px); let q = '', tk = '', jari = '';
    for (let a = 0; a < 360; a++) { const s = Math.sin(a * Math.PI / 180), c = -Math.cos(a * Math.PI / 180), r = a % 10 ? a % 5 ? 98.2 : 97 : 95.5; tk += `M${n(100 * s)} ${n(100 * c)}L${n(r * s)} ${n(r * c)}`; if (a % 10 === 0) jari += `M${n(10 * s)} ${n(10 * c)}L${n(95 * s)} ${n(95 * c)}`; }
    q += `<g fill="none" stroke="var(--grid)"><circle r="100" stroke-width="${w(1.6)}"/><circle r="10" stroke-width="${w(1)}"/><path d="${tk}" stroke-width="${w(.8)}"/><path d="${jari}" stroke-width="${w(1.5)}" stroke-dasharray="0 5" stroke-linecap="round" opacity=".8"/><path d="M0-95V-10M0 95V10M-95 0H-10M95 0H10" stroke-width="${w(.7)}" opacity=".6"/>`;
    for (let r = 20; r < 100; r += 10) q += `<circle r="${r}" stroke-width="${w(.7)}" opacity=".42"/>`;
    q += `</g><g fill="var(--grid)" font-size="${n(fs)}" text-anchor="middle" stroke-width="0">`;
    for (let a = 0; a < 360; a += 10) { const R = 100 + fs * .95; q += `<text x="${n(R * Math.sin(a * Math.PI / 180))}" y="${n(-R * Math.cos(a * Math.PI / 180) + fs * .35)}">${String(a).padStart(3, '0')}</text>`; }
    for (const r of [2, 4, 6, 8]) q += `<text x="${n(fs * .5)}" y="${n(-r * 10 + fs * .35)}" stroke-width="${w(4)}">${r}</text>`;
    return KISI = { kunci, lebar, BX: [-U, -U, 2 * U, 2 * U], px, n, w, dasar: q + '</g>' };
  }
  /* kertas untuk mengerjakan sendiri, menurut papan olah gerak cetak: angka baringan di luar, baringan balik di dalam, lingkaran dan jari-jari bertitik */
  function cetak(lebar, lb) {
    const U = 100 / (1 - 52 / lebar), BX = lb ? KOTAK_LEMBAR : [-U, -U, 2 * U, 2 * U], pl = BX[2] / lebar, px = lb ? Math.min(pl, .42) : pl, n = x => x.toFixed(2), w = x => n(x * px), jepit = (a, x, b) => Math.max(a, Math.min(b, x));
    const f = lb ? jepit(3.7, 11 * pl, 4.5) : 13 * px, fd = lb ? f * .74 : 9.5 * px, fr = lb ? f * .8 : 11 * px, titik = w(1.35); let q = '', tk = '', td = '', jari = '';
    const tx = (x, y, s, u, ex = '') => `<text x="${n(x)}" y="${n(y)}" font-size="${n(u)}" ${ex}>${s}</text>`, putar = (a, r, s, u, ex) => { const b = a > 90 && a < 270; return `<text transform="rotate(${b ? a + 180 : a}) translate(0 ${n(b ? r + u * .36 : -r + u * .36)})" font-size="${n(u)}" ${ex || ''}>${s}</text>`; };
    for (let a = 0; a < 360; a++) { const s = Math.sin(a * Math.PI / 180), c = -Math.cos(a * Math.PI / 180), r = a % 10 ? a % 5 ? 98.2 : 97 : 95.6; tk += `M${n(100 * s)} ${n(100 * c)}L${n(r * s)} ${n(r * c)}`; if (a % 5 === 0) td += `M${n(10 * s)} ${n(10 * c)}L${n((a % 10 ? 8.9 : 8) * s)} ${n((a % 10 ? 8.9 : 8) * c)}`; if (a % 10 === 0) jari += `M${n(10 * s)} ${n(10 * c)}L${n((lb ? 142 : 95) * s)} ${n((lb ? 142 : 95) * c)}`; }
    q += lb ? `<clipPath id="bingkaiK"><path d="M-100-100H100V100H-100Z"/></clipPath><g clip-path="url(#bingkaiK)">` : '<g>'; q += `<g fill="none" stroke="var(--grid)" stroke-width="${titik}" stroke-linecap="round" stroke-dasharray="0 2"><path d="${jari}" opacity=".85"/>`; for (let r = 20; r <= (lb ? 130 : 90); r += 10) if (r !== 100) q += `<circle r="${r}" opacity=".85"/>`; q += '</g></g>';
    if (lb) {                                                                              // tabel TIME, BRG, RNG di keempat sudut: 18 x 37 satuan, kepala dan sepuluh baris
      q += `<path d="M-100-100H100V100H-100Z" fill="none" stroke="var(--grid)" stroke-width="${w(1.2)}"/>`;
      for (const [x, y] of [[-100, -100], [82, -100], [-100, 63], [82, 63]]) { let g = `M${x} ${y}h18v37h-18zM${x + 6} ${y}v37M${x + 12} ${y}v37`; for (let i = 0; i < 10; i++) g += `M${x} ${n(y + 4 + i * 3.3)}h18`; q += `<path d="${g}" fill="var(--sheet)" stroke="var(--grid)" stroke-width="${w(.9)}"/>` + `<g fill="var(--grid)" stroke-width="0" text-anchor="middle">` + ['TIME', 'BRG', 'RNG'].map((s, i) => tx(x + 3 + i * 6, y + 2.9, s, 2.2, 'font-weight="600"')).join('') + '</g>'; }
    }
    q += `<g fill="none" stroke="var(--grid)"><circle r="100" stroke-width="${w(1.8)}"/><circle r="10" stroke-width="${w(1.2)}" fill="var(--sheet)"/><path d="${tk}" stroke-width="${w(.8)}"/><path d="${td}M-1.5 0H1.5M0-1.5V1.5" stroke-width="${w(.8)}"/></g><g fill="var(--angka)" text-anchor="middle" stroke-width="0">`;
    for (let a = 0; a < 360; a += 10) q += putar(a, 100 + f * .72, a, f, `font-weight="600" stroke-width="${w(3)}"`) + putar(a, 95 - fd * .62, (a + 180) % 360, fd, `stroke-width="${w(3)}"`);
    for (let r = 2; r < (lb ? 10 : 9); r++) for (const [x, y] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) q += tx(x * (r > 8 ? 88.8 : r * 10), y * (r > 8 ? 88.8 : r * 10) + fr * .36, r, fr, `stroke-width="${w(4)}"`);
    q += '</g>'; if (lb) q += skalaCetak(n, w, f, jepit(3, 10 * pl, 3.9), tx); return { lebar, BX, px, n, w, dasar: q };
  }
  function skalaCetak(n, w, f, fl, tx) {
    let g = '', q = `<g fill="var(--angka)" stroke-width="0">` + tx(0, -109.5, esc(T.judul.toLocaleUpperCase(T._l)), 5.6, 'text-anchor="middle" font-weight="700"');
    for (const [k, x, st, ar] of TEGAK) { const jk = ar < 0 ? 'end' : 'start', per = Math.round(k / st); for (let i = 0; i <= per * 20; i++) { const y = 100 - i * 10 / per; g += `M${x} ${n(y)}h${n(ar * (i % per ? i % per === per / 2 ? 1.7 : 1.1 : 2.4))}`; if (i % per === 0) q += tx(x + ar * 3.2, y + fl * .36, i / per * k, fl, `text-anchor="${jk}"`); } g += `M${x}-100V100`; q += tx(x + ar * 3.5, -104, k + ':1', fl, 'text-anchor="middle" font-weight="700"'); }
    const fN = new Intl.NumberFormat(T._l, { maximumSignificantDigits: 3 });
    /* satu skala logaritma: garis kecil, lalu angka yang tidak bertumpuk, yang penting lebih dulu */
    const log = (k, y, naik, kali, langkah) => {
      const [lo, hi] = BATAS[k].map(v => v * kali), ang = [], ambil = []; for (let d = Math.floor(Math.log10(lo) + 1e-9); 10 ** d <= hi * 1.0001; d++) { let m = 1; while (m < 9.99) { const v = m * 10 ** d; if (v >= lo * .9999 && v <= hi * 1.0001) { const x = keX(k, v / kali), b = Math.abs(m - Math.round(m)) < .01; g += `M${n(x)} ${y}v${n((naik ? -1 : 1) * (m < 1.01 ? 3 : b ? 2.2 : 1.2))}`; if (b || Math.abs(m - 1.5) < .01 || Math.abs(m - 2.5) < .01) ang.push([v, x, m < 1.01 ? 0 : Math.abs(m - 2) < .01 || Math.abs(m - 5) < .01 ? 1 : Math.abs(m - 3) < .01 ? 2 : b ? 3 : 4]); } const l = m < 1.999 ? langkah[0] : m < 4.999 ? langkah[1] : langkah[2]; m = +(m + l).toFixed(3); } }
      const uj = [hi, lo]; for (const a of ang) if (uj.some(v => Math.abs(a[0] / v - 1) < .001)) a[2] = 0; if (k === 't') for (const a of ang) if (Math.abs(a[0] - 60) < .01) a[2] = 0; if (!ang.some(a => Math.abs(a[0] / hi - 1) < .001)) ang.push([hi, keX(k, hi / kali), 0]);
      for (const [v, x] of ang.sort((a, b) => a[2] - b[2])) { const s = fN.format(v), l = s.length * fl * .3 + fl * .22; if (ambil.some(([c, m]) => Math.abs(c - x) < l + m)) continue; ambil.push([x, l]); q += tx(x, naik ? y - 3.6 : y + 3 + fl * .8, s, fl, 'text-anchor="middle"' + (k === 't' && v === 60 ? ' font-weight="700"' : '')); }
      g += `M${n(keX(k, lo / kali))} ${y}H${n(keX(k, hi / kali))}`;
    }, H1 = [.1, .2, .5], H2 = [.5, .5, 1]; log('t', YS.t, true, 1, H1); log('d', YS.d, true, NM, H2); log('d', YS.d, false, 1, H2); log('s', YS.s, true, 1, H1);
    const fk = Math.min(fl, 3.4); q += tx(117, YS.t + 4.4, esc(T.waktu + ' (' + T.menit + ')'), fk, 'text-anchor="end"') + tx(92, YS.d - 1.8, esc(T.jrk + ' (yd)'), fk) + tx(92, YS.d + 4, esc(T.jrk + ' (NM)'), fk) + tx(84, YS.s + .4, esc(T.kec + ' (' + T.knot + ')'), fk);
    return q + `</g><path d="${g}" fill="none" stroke="var(--grid)" stroke-width="${w(.9)}"/>`;
  }
  /* Lembar dipilih sendiri di layar penuh yang lapang; di panel dan di HP, Papan yang tampil lebih dulu */
  const LB = () => S.lb ? S.lb === 'l' : !!S.layar && Math.min(innerWidth, innerHeight) >= 560;
  /* ===== memperbesar dan menggeser ===== */
  let ZM = { k: 1, x: 0, y: 0 };
  function pandang() {
    const B0 = KISI.BX, k = S.cr === 'm' ? ZM.k : 1, w1 = B0[2] / k, h1 = B0[3] / k; if (S.cr === 'm') { ZM.x = Math.max(B0[0], Math.min(B0[0] + B0[2] - w1, ZM.x)); ZM.y = Math.max(B0[1], Math.min(B0[1] + B0[3] - h1, ZM.y)); }
    GB.v = k === 1 ? B0 : [ZM.x, ZM.y, w1, h1]; GB.px = GB.v[2] / KISI.lebar; const s = GB.v.map(x => x.toFixed(3)).join(' '); $('papan').setAttribute('viewBox', s); $('bantu').setAttribute('viewBox', s); const o1 = $('zum'); if (o1) o1.textContent = Math.round(k * 100) + '%';
  }
  function zum(k, p) { const v = GB.v, k1 = Math.max(1, Math.min(8, k)), fx = (p[0] - v[0]) / v[2], fy = (p[1] - v[1]) / v[3]; ZM = { k: k1, x: p[0] - fx * KISI.BX[2] / k1, y: p[1] - fy * KISI.BX[3] / k1 }; pandang(); nanti(); }
  function skala(g) {
    const jauh = [...(g.tj || []).map(x => H.pjg(x[2])), g.ring || 0, ...(g.titik || []).map(x => H.pjg(x[1]))], laju = [...Object.values(g.v || {}).map(H.pjg), g.lingkar || 0], Y = S.u === 'yd' ? TINGKATY : TINGKAT;
    let ds = pas(Y, Math.max(...jauh, 0) || 1), vs = pas(TINGKATK, Math.max(...laju, 0) || 10); if (S.cr === 'm') { if (+S.md) ds = +S.md; if (+S.mk) vs = +S.mk; } return { ds, vs };
  }
  function gambar() {
    const el = $('papan'), { px, n, w, dasar } = kisi(), man = S.cr === 'm', g = man && !S.cocok ? {} : HASIL || {}, { ds, vs } = skala(HASIL || {}), D = 10 / ds, K = 10 / vs, lintas = g.lintas;
    const kx = (p, k) => [p[0] * k, -p[1] * k], ruas = [], lab = []; let q = dasar + `<clipPath id="bundar"><circle r="100"/></clipPath><g clip-path="url(#bundar)" fill="none" stroke-linecap="round" ${man ? 'opacity=".62"' : ''}>`;
    const garis = (a, b, k, tebal, ex = '') => { ruas.push([a, b]); q += `<path d="M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}" stroke="var(--${k})" stroke-width="${w(tebal)}" ${ex}/>`; };
    const panah = (a, b, k, tebal, ex) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) return; garis(a, b, k, tebal, ex); const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, s = 9 * px, z = 3.6 * px; q += `<path d="M${n(b[0])} ${n(b[1])}L${n(b[0] - ux * s - uy * z)} ${n(b[1] - uy * s + ux * z)}L${n(b[0] - ux * s + uy * z)} ${n(b[1] - uy * s - ux * z)}Z" fill="var(--${k})"/>`; };
    if (g.ring) q += `<circle r="${n(g.ring * D)}" stroke="var(--sas)" stroke-width="${w(1.6)}" fill="var(--sas)" fill-opacity=".09"/>`;
    if (g.lingkar) q += `<circle r="${n(g.lingkar * K)}" stroke="var(--kita)" stroke-width="${w(1.4)}" stroke-dasharray="${w(7)} ${w(5)}"/>`;
    if (g.lama && lintas) garis(kx(lintas.P, D), kx(H.tambah(lintas.P, H.kali(g.lama, 300 / D / (H.pjg(g.lama) || 1))), D), 'mut', 1.2, `stroke-dasharray="${w(2)} ${w(5)}"`);
    if (lintas) { const a = kx(lintas.P, D), b = kx(H.tambah(lintas.P, H.kali(lintas.W, lintas.T)), D); const kl = WASLV === 2 && S.cr === 'o' ? 'sas' : 'ink'; lintas.stop ? panah(a, b, kl, kl === 'ink' ? 1.8 : 2.6) : garis(a, b, kl, kl === 'ink' ? 1.8 : 2.6); const j = lintas.T * 10; if (j < 40) for (let i = 1; i <= j; i++) { const p = kx(H.tambah(lintas.P, H.kali(lintas.W, i / 10)), D); q += `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${w(2.4)}" fill="var(--ink)"/>`; } }
    if (g.tegak) garis([0, 0], kx(g.tegak, D), 'sas', 1.6);
    const WR = Object.fromEntries((g.kunci || []).filter(([v]) => v[0] === 'e').map(([v, k]) => [v.slice(-1), k])), wr = { k: 'kita', s: 'sas', r: 'ink' };
    for (const [h, v] of Object.entries(g.v || {})) { const p = kx(v, K); panah([0, 0], p, wr[WR[h]] || 'kita', 3); lab.push([h, p, wr[WR[h]] || 'kita', 15]); }
    if (g.rel) panah(kx(g.v[g.rel[0]], K), kx(g.v[g.rel[1]], K), 'ink', 2.2, `stroke-dasharray="${w(6)} ${w(5)}"`);
    q += '</g>'; const kapal = (p, halu, k, sk = 1) => `<g transform="translate(${n(p[0])} ${n(p[1])}) rotate(${n(halu || 0)}) scale(${n(sk * px * 1.7)})"><path d="${LAMBUNG}" fill="var(--${k})" stroke="var(--sheet)" stroke-width=".7"/></g>`;
    if (g.hk !== undefined && !isNaN(g.hk)) q += kapal([0, 0], g.hk, g.pusat === 's' ? 'sas' : 'kita');
    if (!man || S.cocok) lab.push([S.mode === 'angin' || S.mode === 'terbang' ? 'e' : 'e, R', [0, 0], 'ink', 13]);
    for (const [k, nm, P, halu] of g.tj || []) { const p = kx(P, D); q += halu === null && S.mode !== 'cpa' ? `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${w(4.5)}" fill="var(--sheet)" stroke="var(--${wr[k]})" stroke-width="${w(2.2)}"/>` : kapal(p, halu, wr[k]); lab.push([nm, p, wr[k], 15]); }
    for (const [nm, P] of g.titik || []) { const p = kx(P, D); q += `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${w(4)}" fill="var(--sas)"/>`; lab.push([nm, p, 'sas', 15]); }
    q += tulis(lab.reverse(), ruas) + '<g id="gerak"></g>'; el.innerHTML = q;
    GB = { D, K, ds, vs, pb: px, px, v: null, kapal, wr }; pandang(); const tiup = !man && (S.mode === 'angin' || S.mode === 'terbang'); $('skala').textContent = t(tiup ? 'skalak' : 'skala', { a: jr(ds), b: f1(vs) }); $('satuan-o').hidden = tiup; jalan(); if (man) { tinta(); bantu(); }
  }
  /* huruf ditaruh di sisi yang paling lega */
  function tulis(lab, ruas) {
    const { px, n, w } = KISI, kotak = [], hits = (b, p) => p[0] > b[0] && p[0] < b[2] && p[1] > b[1] && p[1] < b[3]; let q = '';
    for (const [s, p, k, z] of lab) {
      const f = z * px, W2 = s.length * f * .3, H2 = f * .42; let pil = null, nilai = 1e9;
      for (const j of [1.05, 1.6]) for (let a = 0; a < 16; a++) {
        const c = [p[0] + Math.sin(a * Math.PI / 8) * (W2 + f * .72 * j), p[1] - Math.cos(a * Math.PI / 8) * (H2 + f * .72 * j)], b = [c[0] - W2 - px, c[1] - H2 - px, c[0] + W2 + px, c[1] + H2 + px]; let x = (j - 1) * 2 + (Math.hypot(c[0], c[1]) > 92 ? 30 : 0);
        for (const y of kotak) if (b[0] < y[2] && b[2] > y[0] && b[1] < y[3] && b[3] > y[1]) x += 60;
        for (const [u, v] of ruas) for (let i = 0; i <= 40; i++) if (hits(b, [u[0] + (v[0] - u[0]) * i / 40, u[1] + (v[1] - u[1]) * i / 40])) x += 6;
        for (const l of lab) if (l[1] !== p && hits([b[0] - 3 * px, b[1] - 3 * px, b[2] + 3 * px, b[3] + 3 * px], l[1])) x += 25;
        if (x < nilai) { nilai = x; pil = [c, b]; }
      }
      kotak.push(pil[1]); q += `<text x="${n(pil[0][0])}" y="${n(pil[0][1] + f * .35)}" font-size="${n(f)}" font-weight="600" text-anchor="middle" fill="var(--${k})" stroke-width="${w(4)}">${esc(s)}</text>`;
    }
    return q;
  }
  function jalan() {
    const L = HASIL && !HASIL.err && (S.cr === 'o') && HASIL.lintas; $('waktu').hidden = !L; if (!L || !GB) return;
    const j = L.T * S.sl, P = H.tambah(L.P, H.kali(L.W, j)); $('geser-o').value = S.sl; $('saat').textContent = t('geser', { n: mnt(j), b: d3(H.arah(P)), r: jr(H.pjg(P)) });
    const e = $('gerak'); if (e) e.innerHTML = S.sl > 0 && H.pjg(P) * GB.D < 100 ? `<circle cx="${P[0] * GB.D}" cy="${-P[1] * GB.D}" r="${13 * GB.px}" fill="var(--sheet)" fill-opacity=".75" stroke="var(--${GB.wr[L.k]})" stroke-width="${1.5 * GB.px}"/>` + GB.kapal([P[0] * GB.D, -P[1] * GB.D], L.halu, GB.wr[L.k]) : '';
  }

  /* ===== lembar gambar tangan =====
     Semua benda memakai satuan papan (jari-jari papan = 100, y ke bawah), jadi tetap tepat di layar mana pun.
     p: goresan [x, y, tekanan, …]; g: garis a ke b, n = berujung panah; l: lingkaran; t: titik bernama */
  let L = { o: [] }, URUNG = [], ULANG = [], G = null, HV = null, ACU = null, JB = 0, DV = { a: [0, 0], b: [0, -30], k: false, n: 1, pakai: false }, SG = { p: [0, 0], a: 90 }, ptr = null, penaAt = 0, simpanT = 0, raf = 0;
  try { const s = JSON.parse(kv().get(LEMBAR) || 'null'); if (s && Array.isArray(s.o)) { L = { o: s.o }; if (s.jb) JB = s.jb; if (s.dv && Array.isArray(s.dv.a)) DV = { ...DV, ...s.dv }; if (s.sg && Array.isArray(s.sg.p)) SG = s.sg; } } catch (_) {}
  const simpanLembar = () => { clearTimeout(simpanT); simpanT = setTimeout(simpanKini, 350); }, simpanKini = () => { clearTimeout(simpanT); simpanT = 0; let s = JSON.stringify({ o: L.o, jb: JB, dv: DV, sg: SG }); while (s.length > 700000 && L.o.length > 1) { L.o = L.o.slice(1); s = JSON.stringify({ o: L.o, jb: JB, dv: DV, sg: SG }); } kv().set(LEMBAR, s); };
  const ubah = baru => { URUNG.push(L.o); if (URUNG.length > 100) URUNG.shift(); ULANG = []; L.o = baru; simpanLembar(); tinta(); gayaTombol(); banding(); };
  const jrk = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), brg = (a, b) => H.norm(Math.atan2(b[0] - a[0], a[1] - b[1]) * 180 / Math.PI), r2 = p => [+p[0].toFixed(2), +p[1].toFixed(2)];
  const keRuas = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, s = q ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / q)) : 0; return jrk(p, [a[0] + s * dx, a[1] + s * dy]); };
  /* busur: u = arah tengahnya, 30 derajat ke tiap sisi; tanpa u = lingkaran penuh */
  const dalamBusur = (x, p) => x.u === undefined || Math.abs((brg(x.c, p) - x.u + 540) % 360 - 180) <= 30.5;
  const keBenda = (x, p) => { if (x.k === 'g') return keRuas(p, x.a, x.b); if (x.k === 'l') return dalamBusur(x, p) ? Math.abs(jrk(p, x.c) - x.r) : 1e3; if (x.k === 't') return Math.max(0, jrk(p, x.p) - 2); let m = 1e9; if (x.p.length === 3) return jrk(p, x.p); for (let i = 3; i < x.p.length; i += 3) m = Math.min(m, keRuas(p, [x.p[i - 3], x.p[i - 2]], [x.p[i], x.p[i + 1]])); return m; };
  const terang = () => S.cr === 'm' && S.kt || document.documentElement.dataset.theme === 'light';
  function lukis(x, b, f, putih) {                                                         // x: kanvas dengan satuan papan; f: satuan per piksel
    const w = (TINTA[b.w] || TINTA[0])[putih || terang() ? 1 : 0], tb = (b.t ? 2.1 : 1); x.strokeStyle = x.fillStyle = w; x.lineCap = x.lineJoin = 'round'; x.setLineDash([]);
    if (b.k === 'p') { const p = b.p, lw = q => Math.max(.7, .8 + 3.4 * q) * tb * f; if (p.length === 3) { x.beginPath(); x.arc(p[0], p[1], lw(p[2]) / 2, 0, 7); x.fill(); return; } for (let i = 3; i < p.length; i += 3) { x.beginPath(); x.lineWidth = lw((p[i + 2] + p[i - 1]) / 2); x.moveTo(p[i - 3], p[i - 2]); x.lineTo(p[i], p[i + 1]); x.stroke(); } return; }
    x.lineWidth = 1.8 * tb * f;
    if (b.k === 'l') { x.beginPath(); if (b.u === undefined) x.arc(b.c[0], b.c[1], b.r, 0, 7); else x.arc(b.c[0], b.c[1], b.r, (b.u - 120) * Math.PI / 180, (b.u - 60) * Math.PI / 180); x.stroke(); x.beginPath(); x.arc(b.c[0], b.c[1], 1.6 * f, 0, 7); x.fill(); }
    if (b.k === 'g') { x.beginPath(); x.moveTo(b.a[0], b.a[1]); x.lineTo(b.b[0], b.b[1]); x.stroke(); const l = jrk(b.a, b.b); if (b.n && l > 2) { const ux = (b.b[0] - b.a[0]) / l, uy = (b.b[1] - b.a[1]) / l, s = (9 + 3 * tb) * f, z = (3.4 + tb) * f; x.beginPath(); x.moveTo(b.b[0], b.b[1]); x.lineTo(b.b[0] - ux * s - uy * z, b.b[1] - uy * s + ux * z); x.lineTo(b.b[0] - ux * s + uy * z, b.b[1] - uy * s - ux * z); x.fill(); } }
    if (b.k === 't') { const s = 5 * f; x.beginPath(); x.moveTo(b.p[0] - s, b.p[1]); x.lineTo(b.p[0] + s, b.p[1]); x.moveTo(b.p[0], b.p[1] - s); x.lineTo(b.p[0], b.p[1] + s); x.stroke(); x.font = '600 ' + 14 * f + 'px system-ui,sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText(b.s, b.p[0] + 7 * f, b.p[1] - 8 * f); }
  }
  function tinta() {
    const c = $('tinta'); if (c.hidden || !GB) return; const lb = c.clientWidth, r = Math.min(2.5, window.devicePixelRatio || 1), z = Math.round(lb * r), zt = Math.round(c.clientHeight * r), v = GB.v; if (!lb) return; if (c.width !== z) c.width = z; if (c.height !== zt) c.height = zt;
    const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, z, zt); const s = z / v[2]; x.setTransform(s, 0, 0, s, -v[0] * s, -v[1] * s); for (const b of L.o) if (!(G && G.hapus && G.hapus.has(b))) lukis(x, b, GB.pb); if (G && G.benda) lukis(x, G.benda, GB.pb);
  }
  const nanti = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (mati) return; tinta(); bantu(); }); };

  /* titik temu: pusat, titik bernama, ujung garis, pusat lingkaran, perpotongan, lalu simpul kisi */
  function simpul() {
    const P = [[0, 0]], g = L.o.filter(b => b.k === 'g').slice(-24), l = L.o.filter(b => b.k === 'l').slice(-12); for (const b of L.o) { if (b.k === 't') P.push(b.p); if (b.k === 'g') P.push(b.a, b.b); if (b.k === 'l') P.push(b.c); }
    if (S.cocok && HASIL) { for (const v of Object.values(HASIL.v || {})) P.push([v[0] * GB.K, -v[1] * GB.K]); for (const q of HASIL.tj || []) P.push([q[2][0] * GB.D, -q[2][1] * GB.D]); }
    for (let i = 0; i < g.length; i++) { const a = g[i].a, u = [g[i].b[0] - a[0], g[i].b[1] - a[1]];
      for (let j = i + 1; j < g.length; j++) { const c = g[j].a, v = [g[j].b[0] - c[0], g[j].b[1] - c[1]], d = u[0] * v[1] - u[1] * v[0]; if (Math.abs(d) < 1e-6) continue; const s = ((c[0] - a[0]) * v[1] - (c[1] - a[1]) * v[0]) / d, q = ((c[0] - a[0]) * u[1] - (c[1] - a[1]) * u[0]) / d; if (s >= -.01 && s <= 1.01 && q >= -.01 && q <= 1.01) P.push([a[0] + s * u[0], a[1] + s * u[1]]); }
      for (const o1 of l) { const f = [a[0] - o1.c[0], a[1] - o1.c[1]], A = u[0] ** 2 + u[1] ** 2, Bq = 2 * (f[0] * u[0] + f[1] * u[1]), C = f[0] ** 2 + f[1] ** 2 - o1.r ** 2, d = Bq * Bq - 4 * A * C; if (A < 1e-9 || d < 0) continue; for (const e of [1, -1]) { const s = (-Bq + e * Math.sqrt(d)) / 2 / A, q = [a[0] + s * u[0], a[1] + s * u[1]]; if (s >= -.01 && s <= 1.01 && dalamBusur(o1, q)) P.push(q); } } }
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const A = l[i], C = l[j], d = jrk(A.c, C.c); if (d < 1e-6 || d > A.r + C.r || d < Math.abs(A.r - C.r)) continue; const m = (A.r ** 2 - C.r ** 2 + d * d) / 2 / d, h = Math.sqrt(Math.max(0, A.r ** 2 - m * m)), u = [(C.c[0] - A.c[0]) / d, (C.c[1] - A.c[1]) / d]; for (const e of [1, -1]) { const q = [A.c[0] + u[0] * m - e * u[1] * h, A.c[1] + u[1] * m + e * u[0] * h]; if (dalamBusur(A, q) && dalamBusur(C, q)) P.push(q); } }
    return P;
  }
  function lengket(p, P) {
    if (!S.mg) return { p }; const jauh = (penaAt && Date.now() - penaAt < 4000 ? 9 : 13) * GB.px; let m = jauh, k = null; for (const q of P) { const d = jrk(p, q); if (d < m) { m = d; k = q; } } if (k) return { p: k.slice(), kena: 1 }; const sk = keSkala(p, Math.min(4, jauh)); if (sk) return { p: sk, kena: 1 };
    const R = jrk(p, [0, 0]), r = Math.round(R / 10) * 10, a = Math.round(brg([0, 0], p) / 10) * 10 * Math.PI / 180, q = [r * Math.sin(a), -r * Math.cos(a)]; return r && r <= 100 && jrk(p, q) < Math.min(1.5, jauh * .5) ? { p: q, kena: 1 } : { p };
  }
  /* dari titik a: kaki tegak lurus ke tiap garis (mencari CPA) dan titik singgung ke tiap lingkaran (CPA baru) */
  function tegakSinggung(a) {
    const P = []; for (const b of L.o.slice(-40)) {
      if (b.k === 'g') { const u = [b.b[0] - b.a[0], b.b[1] - b.a[1]], q = u[0] ** 2 + u[1] ** 2; if (q < 1) continue; const s = ((a[0] - b.a[0]) * u[0] + (a[1] - b.a[1]) * u[1]) / q, f = [b.a[0] + s * u[0], b.a[1] + s * u[1]]; if (s > -.01 && s < 1.01 && jrk(a, f) > 1) P.push(f); }
      if (b.k === 'l') { const d = jrk(a, b.c); if (d < b.r + .5) continue; const m = b.r * b.r / d, h = b.r * Math.sqrt(1 - (b.r / d) ** 2), u = [(a[0] - b.c[0]) / d, (a[1] - b.c[1]) / d]; for (const e of [1, -1]) { const q = [b.c[0] + u[0] * m - e * u[1] * h, b.c[1] + u[1] * m + e * u[0] * h]; if (dalamBusur(b, q)) P.push(q); } }
    } return P;
  }
  /* titik bernama: baringannya derajat penuh, jaraknya kelipatan seperdua puluh lingkaran */
  function posisi(p, P) { const z = lengket(p, P); if (z.kena || !S.mg || diSkala(p)) return z; const b = Math.round(brg([0, 0], p)) * Math.PI / 180, l = Math.round(jrk([0, 0], p) * 2) / 2; return l > 100 ? z : { p: [l * Math.sin(b), -l * Math.cos(b)] }; }
  /* ujung garis: bila tidak menempel ke titik, arahnya dibulatkan ke derajat penuh dan panjangnya ke sepersepuluh lingkaran */
  function ujung(a, p, P) { const z = lengket(p, P); if (z.kena || !S.mg || diSkala(a)) return z; const b = Math.round(brg(a, p)) * Math.PI / 180, l = Math.round(jrk(a, p)); return { p: [a[0] + l * Math.sin(b), a[1] - l * Math.cos(b)] }; }
  /* titik yang terletak di salah satu skala cetak: { n, v } untuk skala tegak, { k, v } untuk skala logaritma */
  function diSkala(p, j = .35) {
    if (S.cr !== 'm' || !LB()) return null; for (const [n, x, st] of TEGAK) if (Math.abs(p[0] - x) <= j && Math.abs(p[1]) <= 100 + j) return { n, x, st, v: Math.max(0, Math.min(20 * n, (100 - p[1]) / 10 * n)) };
    for (const k in YS) if (Math.abs(p[1] - YS[k]) <= j) { const v = dariX(k, p[0]), [lo, hi] = BATAS[k]; if (v >= lo * .97 && v <= hi * 1.03) return { k, v: Math.max(lo, Math.min(hi, v)) }; } return null;
  }
  /* menempel ke garis skala, dan ke garis kecilnya bila cukup dekat */
  function keSkala(p, j) {
    const s = diSkala(p, j); if (!s) return null; const f = j * .6; if (s.n) { const y = 100 - Math.round(s.v / s.st) * s.st / s.n * 10; return [s.x, Math.abs(y - p[1]) < f ? y : 100 - s.v / s.n * 10]; }
    const d = 10 ** Math.floor(Math.log10(s.v) + 1e-9), m = s.v / d, l = m < 2 ? .1 : m < 5 ? .2 : .5, v = Math.min(BATAS[s.k][1], Math.max(BATAS[s.k][0], Math.round(m / l) * l * d)), x = keX(s.k, v); return [Math.abs(x - p[0]) < f ? x : keX(s.k, s.v), YS[s.k]];
  }
  const n3 = v => new Intl.NumberFormat(T._l, { maximumSignificantDigits: 3 }).format(v), SATS = { t: v => n3(v), d: v => n3(v) + ' NM', s: v => n3(v) + ' ' + T.knot };
  /* bacaan skala: satu titik, dua kaki divider, atau garis mistar yang memotong dua dari tiga skala logaritma */
  function bacaSkala(a, b) {
    const p = diSkala(a), q = b && diSkala(b); if (!p || b && !q) return ''; if (!b) return p.n ? t('b_skl', { n: p.n, x: f1(p.v) }) : t('b_log', { x: SATS[p.k](p.v) });
    if (p.n) return p.n === q.n ? t('b_skl', { n: p.n, x: f1(Math.abs(p.v - q.v)) }) : ''; if (q.n) return ''; if (p.k === q.k) return t('b_log', { x: SATS[p.k](p.v) + ' – ' + SATS[p.k](q.v) });
    const v = { [p.k]: p.v, [q.k]: q.v }; if (!v.t) v.t = 60 * v.d / v.s; if (!v.d) v.d = v.s * v.t / 60; if (!v.s) v.s = 60 * v.d / v.t; return T.waktu + ' ' + n3(v.t) + ' ' + T.menit + ', ' + T.jrk + ' ' + SATS.d(v.d) + ', ' + T.kec + ' ' + SATS.s(v.s);
  }
  const tali = (p, b) => { const u = [Math.sin(b * Math.PI / 180), -Math.cos(b * Math.PI / 180)], q = p[0] * u[0] + p[1] * u[1], d = q * q - (p[0] ** 2 + p[1] ** 2 - 1e4); if (d <= 0) return null; const s = Math.sqrt(d); return [[p[0] + (-q - s) * u[0], p[1] + (-q - s) * u[1]], [p[0] + (-q + s) * u[0], p[1] + (-q + s) * u[1]]]; };
  const NILAI = l => ({ r: jr(l / GB.D), s: f1(l / GB.K) });
  const engsel = (a, b) => { const l = jrk(a, b), h = Math.sqrt(Math.max(22 ** 2, 58 ** 2 - l * l / 4)), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let u = l > .01 ? [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] : [0, -1]; if (u[1] > 0) u = [-u[0], -u[1]]; return [m[0] + u[0] * h, m[1] + u[1] * h]; };

  function pos(e) { const b = $('papan').getBoundingClientRect(), v = GB.v; return [v[0] + (e.clientX - b.left) / b.width * v[2], v[1] + (e.clientY - b.top) / b.height * v[3]]; }
  const tekan = e => +(e.pointerType === 'pen' ? Math.max(.05, e.pressure || .3) : .4).toFixed(2);
  /* tinggi baris bacaan tidak menyusut selama alatnya sama, dan terkunci selama menggambar, supaya papan tidak bergeser di bawah pena */
  let bacaT = 0, bacaAlat = ''; const kunciBaca = v => { $('baca').style.height = v ? $('baca').offsetHeight + 'px' : ''; };
  const baca = (s, k) => { const e = $('baca'), kini = S.alat + S.mode + e.clientWidth; if (bacaAlat !== kini) { bacaAlat = kini; bacaT = 0; } if (!G) bacaT = Math.max(bacaT, bacaT ? e.offsetHeight : 0); e.innerHTML = esc(s) + (k ? '<small>' + esc(k) + '</small>' : ''); if (!G) { e.style.minHeight = ''; bacaT = Math.max(bacaT, e.offsetHeight); e.style.minHeight = bacaT + 'px'; } };
  const petunjuk = () => S.alat === 'segitiga' ? sgBaca() : baca(S.alat === 'divider' ? bacaSkala(DV.a, DV.b) || t('b_buka', { ...NILAI(jrk(DV.a, DV.b)), b: d3(brg(DV.a, DV.b)) }) + (DV.n > 1 ? TT + t('b_lkh', { n: DV.n, ...NILAI(jrk(DV.a, DV.b) * DV.n) }) : '') : T[S.alat], T['p_' + S.alat]);
  /* dua jari: memperbesar dan menggeser. Jari pertama yang telanjur menggores dibatalkan */
  const JR = new Map(); let JP = null;
  function lepasG() { if (G && G.sg) SG = G.sg; if (G && G.alat === 'divider' && G.dv) { DV.a = G.dv.a; DV.b = G.dv.b; } G = null; ptr = null; kunciBaca(false); }
  function duaJari(e) {
    if (e.type === 'pointerdown') { JR.set(e.pointerId, e); if (JR.size === 2 && !(G && G.pena) && Date.now() - penaAt > 700) { lepasG(); const [a, b] = [...JR.values()], m = { clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 }; JP = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, k: ZM.k, w: pos(m) }; nanti(); } if (JP) { e.preventDefault(); try { $('tinta').setPointerCapture(e.pointerId); } catch (_) {} } return !!JP; }
    if (!JR.has(e.pointerId)) return !!JP; if (e.type === 'pointermove') { JR.set(e.pointerId, e); if (JP && !JP.habis && JR.size === 2) { const [a, b] = [...JR.values()], r = $('papan').getBoundingClientRect(), k = Math.max(1, Math.min(8, JP.k * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / JP.d)), mx = ((a.clientX + b.clientX) / 2 - r.left) / r.width, my = ((a.clientY + b.clientY) / 2 - r.top) / r.height; ZM = { k, x: JP.w[0] - mx * KISI.BX[2] / k, y: JP.w[1] - my * KISI.BX[3] / k }; pandang(); nanti(); } return !!JP; }
    JR.delete(e.pointerId); const ya = !!JP; if (JP) { JP.habis = true; if (!JR.size) JP = null; } return ya;
  }
  function roda(e) { if (S.cr !== 'm' || !GB) return; if (e.ctrlKey || e.metaKey) { e.preventDefault(); zum(ZM.k * Math.exp(-e.deltaY / 220), pos(e)); } else if (ZM.k > 1) { e.preventDefault(); ZM.x += e.deltaX * GB.px; ZM.y += e.deltaY * GB.px; pandang(); nanti(); } }
  function mulai(e) {
    if (e.pointerType === 'touch' && duaJari(e)) return; const pn = e.pointerType === 'pen'; if (pn) { penaAt = Date.now(); if (!kv().get('idnavy.pena')) kv().set('idnavy.pena', '1'); if (ptr !== null && G && !G.pena) lepasG(); } else if (e.pointerType === 'touch' && (Date.now() - penaAt < 3000 || ptr !== null)) return;   // pena sedang dipakai: telapak tangan diabaikan
    if (ptr !== null || (!pn && e.button > 2)) return; e.preventDefault(); try { $('tinta').setPointerCapture(e.pointerId); } catch (_) {} ptr = e.pointerId; HV = null; kunciBaca(true);
    const p = pos(e), hp = S.alat === 'hapusan' || pn && !!(e.buttons & 34) || e.pointerType === 'mouse' && e.button === 2, P = simpul(), dasar = { w: S.w, t: S.tb2 ? 1 : 0 }; G = { alat: hp ? 'hapusan' : S.alat, a0: p, p, pena: pn, P, e0: [e.clientX, e.clientY] };
    if (G.alat === 'tangan') { G.v0 = GB.v.slice(); return; }
    if (G.alat === 'segitiga') { const s = sgSisi(), l = sgLokal(p), f = 28 * px0(), uj = [1, -1].find(k => jrk(p, sgTitik(k * (s - 6 * px0()), 0)) < f); G.sg = { p: SG.p.slice(), a: SG.a }; G.pg = uj ? 'putar' : l[1] > -f * .6 && l[1] < s && Math.abs(l[0]) + Math.max(0, l[1]) < s + f * .4 ? 'geser' : ''; G.uj = uj; return; }
    if (G.alat === 'pena' && S.sg) { const l = sgLokal(p); if (Math.abs(l[1]) < 14 * px0() && Math.abs(l[0]) <= sgSisi() + 4) { G.alat = 'tepi'; G.t0 = l[0]; } }
    if (G.alat === 'pena') G.benda = { k: 'p', ...dasar, p: [...r2(p), tekan(e)] };
    else if (G.alat === 'hapusan') { G.hapus = new Set(); usap(p); }
    else if (G.alat === 'mistar') { G.a = r2(lengket(p, P).p); G.P = P.concat(S.mg ? tegakSinggung(G.a) : []); }
    else if (G.alat === 'jangka') { G.a = r2(lengket(p, P).p); }
    else if (G.alat === 'titikA') { G.a = r2(posisi(p, P).p); }
    else if (G.alat === 'sejajar') { const dekat = L.o.filter(b => b.k === 'g').map(b => [keRuas(p, b.a, b.b), b]).sort((x, y) => x[0] - y[0])[0]; if (dekat && dekat[0] < 18 * GB.px) { ACU = dekat[1]; G.baru = true; } if (!ACU || !L.o.includes(ACU)) { ACU = null; G = null; ptr = null; kunciBaca(false); baca(T.sejajar, T.p_garis); return; } }
    else if (G.alat === 'divider') { const f = 24 * GB.px, h = engsel(DV.a, DV.b), da = jrk(p, DV.a), db = jrk(p, DV.b), dh = jrk(p, h); G.pg = !DV.pakai && !DV.k ? 'ukur' : dh < f && dh < Math.min(da, db) ? 'h' : Math.min(da, db) < f ? (da < db ? 'a' : 'b') : DV.k ? 'taruh' : 'ukur'; G.dv = { a: DV.a, b: DV.b }; DV.pakai = true; if (G.pg === 'ukur') { DV.a = r2(lengket(p, P).p); DV.b = DV.a.slice(); DV.n = 1; } }
    gerak(e, true);
  }
  /* segitiga busur derajat: sisi panjangnya searah SG.a, titik tengahnya di SG.p, puncaknya di sebelah kanan arah itu */
  const px0 = () => GB.px, sgSisi = () => Math.min(76, .4 * Math.min(GB.v[2], GB.v[3])), sgU = () => { const r = SG.a * Math.PI / 180; return [Math.sin(r), -Math.cos(r)]; };
  const sgLokal = p => { const u = sgU(), d = [p[0] - SG.p[0], p[1] - SG.p[1]]; return [d[0] * u[0] + d[1] * u[1], -d[0] * u[1] + d[1] * u[0]]; }, sgTitik = (x, y) => { const u = sgU(); return [SG.p[0] + u[0] * x - u[1] * y, SG.p[1] + u[1] * x + u[0] * y]; };
  const sgBaca = () => baca(d3(SG.a) + '° / ' + d3(SG.a + 180) + '°', T.p_segitiga);
  function sgGerak(p) {
    if (G.pg === 'putar') { let a = brg(SG.p, p) + (G.uj < 0 ? 180 : 0); if (S.mg) { let m = 2.5, k = null; for (const b of L.o) if (b.k === 'g') { const d = (brg(b.a, b.b) - a + 720) % 180, e = d > 90 ? d - 180 : d; if (Math.abs(e) < m) { m = Math.abs(e); k = a + e; } } a = k === null ? Math.round(a) : k; } SG.a = +H.norm(a).toFixed(3); }
    else if (G.pg === 'geser') { SG.p = r2([G.sg.p[0] + p[0] - G.a0[0], G.sg.p[1] + p[1] - G.a0[1]]); G.kena = 0; if (S.mg) { const s = sgSisi(); let m = 10 * px0(), k = null; for (const q of G.P) { const l = sgLokal(q); if (Math.abs(l[0]) <= s && Math.abs(l[1]) < m) { m = Math.abs(l[1]); k = [q, l[1]]; } } if (k) { const u = sgU(); SG.p = r2([SG.p[0] - u[1] * k[1], SG.p[1] + u[0] * k[1]]); G.kena = 1; G.b = k[0]; } } }
    sgBaca();
  }
  function usap(p) { const f = (G.pena ? 7 : 11) * GB.px; for (const b of L.o) if (!G.hapus.has(b) && keBenda(b, p) < f) G.hapus.add(b); }
  function gerak(e, awal1) {
    if (!awal1 && e.pointerType === 'touch' && duaJari(e)) return; if (e.pointerType === 'pen') penaAt = Date.now(); if (!G) { if ((e.pointerType === 'mouse' || e.pointerType === 'pen') && ptr === null && S.alat !== 'pena' && S.alat !== 'hapusan' && S.alat !== 'tangan' && S.alat !== 'segitiga') { const z = lengket(pos(e), simpul()); HV = z; if (S.alat !== 'divider') baca(bacaSkala(z.p) || t('b_arah', { b: d3(brg([0, 0], z.p)), ...NILAI(jrk([0, 0], z.p)) }), T['p_' + S.alat]); nanti(); } return; } if (e.pointerId !== ptr) return;
    const p = pos(e); G.p = p; if (!awal1 && Math.hypot(e.clientX - G.e0[0], e.clientY - G.e0[1]) > 6) G.geser = true;
    if (G.alat === 'tangan') { if (ZM.k > 1) { ZM.x = G.v0[0] - (e.clientX - G.e0[0]) * GB.px; ZM.y = G.v0[1] - (e.clientY - G.e0[1]) * GB.px; pandang(); nanti(); } return; }
    if (G.alat === 'segitiga') { if (G.geser) sgGerak(p); nanti(); return; }
    if (G.alat === 'tepi') { const s = sgSisi() + 4, x = Math.max(-s, Math.min(s, sgLokal(p)[0])); G.benda = G.geser ? { k: 'g', w: S.w, t: S.tb2 ? 1 : 0, a: r2(sgTitik(G.t0, 0)), b: r2(sgTitik(x, 0)), n: 0 } : null; if (G.benda) baca(t('b_arah', { b: d3(brg(G.benda.a, G.benda.b)), ...NILAI(jrk(G.benda.a, G.benda.b)) })); nanti(); return; }
    if (G.alat === 'pena') { const a = !awal1 && e.getCoalescedEvents ? e.getCoalescedEvents() : [], q = G.benda.p; if (!awal1) for (const x of a.length ? a : [e]) { const z = pos(x), n = q.length; if (jrk(z, [q[n - 3], q[n - 2]]) > .25) q.push(...r2(z), tekan(x)); } }
    else if (G.alat === 'hapusan') usap(p);
    else if (G.alat === 'mistar') { const z = ujung(G.a, p, G.P); G.b = r2(z.p); G.kena = z.kena; G.benda = G.geser ? { k: 'g', w: S.w, t: S.tb2 ? 1 : 0, a: G.a, b: G.b, n: S.ph ? 1 : 0 } : null; if (G.benda && S.pj && jrk(G.a, G.b) > 1) { const c = tali(G.a, brg(G.a, G.b)); if (c) { G.benda.a = r2(c[0]); G.benda.b = r2(c[1]); G.benda.n = 0; } } baca(G.geser && bacaSkala(G.a, G.b) || t('b_arah', { b: d3(brg(G.a, G.b)), ...NILAI(jrk(G.a, G.b)) })); }
    else if (G.alat === 'jangka') { const z = lengket(p, G.P); G.b = z.p; G.kena = z.kena; const r = G.geser ? (z.kena || !S.mg ? jrk(G.a, z.p) : Math.round(jrk(G.a, p))) : JB; G.r = r; G.benda = r > .5 ? { k: 'l', w: S.w, t: S.tb2 ? 1 : 0, c: G.a, r: +r.toFixed(2), ...(S.bs && G.geser ? { u: +brg(G.a, G.kena ? z.p : p).toFixed(1) } : {}) } : null; baca(t('b_ling', NILAI(r))); }
    else if (G.alat === 'titikA') { G.a = r2(posisi(p, G.P).p); let n = 1; while (L.o.some(b => b.k === 't' && b.s === 'M' + n)) n++; const nm = S.nt || 'M' + n; G.benda = { k: 't', w: S.w, t: 0, p: G.a, s: nm }; baca(t('b_titik', { x: nm, b: d3(brg([0, 0], G.a)), r: NILAI(jrk([0, 0], G.a)).r })); }
    else if (G.alat === 'sejajar') { if (G.baru && !G.geser) { G.benda = null; } else { const z = lengket(p, G.P.filter(q => jrk(q, ACU.a) > .1 && jrk(q, ACU.b) > .1)), c = tali(z.p, brg(ACU.a, ACU.b)); G.q = z.p; G.kena = z.kena; G.benda = c ? { k: 'g', w: S.w, t: 0, a: r2(c[0]), b: r2(c[1]), n: 0 } : null; } baca(t('b_arah', { b: d3(brg(ACU.a, ACU.b)), ...NILAI(jrk(ACU.a, ACU.b)) }), T.p_sejajar); }
    else if (G.alat === 'divider') {
      const d = [p[0] - G.a0[0], p[1] - G.a0[1]], pindah = (x, v) => [x[0] + v[0], x[1] + v[1]];
      if (G.pg === 'h') { DV.a = r2(pindah(G.dv.a, d)); DV.b = r2(pindah(G.dv.b, d)); }
      else if (G.pg === 'taruh') { const z = lengket(p, G.P).p, v = [z[0] - G.dv.a[0], z[1] - G.dv.a[1]]; DV.a = r2(z); DV.b = r2(pindah(G.dv.b, v)); }
      else { const kaki = G.pg === 'a' ? 'a' : 'b', lain = kaki === 'a' ? 'b' : 'a', z = lengket(p, G.P); if (DV.k) { const l = jrk(G.dv.a, G.dv.b), c = DV[lain], q = jrk(c, z.p) || 1; DV[kaki] = r2([c[0] + (z.p[0] - c[0]) * l / q, c[1] + (z.p[1] - c[1]) * l / q]); } else { DV[kaki] = r2(z.p); DV.n = 1; } }
      petunjuk();
    }
    nanti();
  }
  function lepas(e) {
    if (e.pointerType === 'touch' && duaJari(e)) return; if (e.pointerId !== ptr) return; ptr = null; const g = G; G = null; kunciBaca(false); if (!g) return;
    if (g.alat === 'tangan') { if (!g.geser) zum(ZM.k > 1 ? 1 : 2.5, g.a0); }
    else if (g.alat === 'segitiga') simpanLembar();
    else if (g.alat === 'pena') ubah([...L.o, g.benda]);
    else if (g.alat === 'hapusan') { if (g.hapus.size) { if (ACU && g.hapus.has(ACU)) ACU = null; ubah(L.o.filter(b => !g.hapus.has(b))); } }
    else if (g.alat === 'divider') simpanLembar();
    else if (g.benda) { if (g.alat === 'jangka') JB = g.benda.r; ubah([...L.o, g.benda]); if (g.alat === 'mistar' && NK.log) L.akhir = g.benda; }
    nanti();
  }
  function batal(e) { if (e.pointerType === 'touch') duaJari(e); if (e.pointerId !== ptr) return; lepasG(); nanti(); }

  /* gambar alatnya sendiri di atas papan: mistar, jangka, divider */
  function bantu() {
    const e = $('bantu'); if (S.cr !== 'm' || !GB) return; const px = GB.px, n = x => x.toFixed(2), w = x => n(x * px); let q = '';
    const jln = (a, b, k, tb, ex = '') => `<path d="M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}" stroke="${k}" stroke-width="${w(tb)}" stroke-linecap="round" fill="none" ${ex}/>`, bulatan = (p, r, f, s) => `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${w(r)}" fill="${f}" stroke="${s}" stroke-width="${w(1.6)}"/>`;
    const label = (p, s) => { const v = GB.v, x = Math.max(v[0] + 60 * px, Math.min(v[0] + v[2] - 60 * px, p[0])), y = p[1] - 34 * px < v[1] + 12 * px ? p[1] + 42 * px : p[1] - 34 * px; return `<text x="${n(x)}" y="${n(y)}" font-size="${w(15)}" font-weight="700" text-anchor="middle" fill="var(--ink)" stroke-width="${w(5)}">${esc(s)}</text>`; };
    const kaki = (a, b, pensil) => { const h = engsel(a, b), baja = 'color-mix(in srgb,var(--ink) 72%,var(--sheet))'; return jln(h, a, 'var(--sheet)', 9) + jln(h, b, 'var(--sheet)', 9) + jln(h, a, baja, 5) + jln(h, b, baja, 5) + jln(a, [a[0] + (h[0] - a[0]) * .16, a[1] + (h[1] - a[1]) * .16], 'var(--ink)', 2) + jln(b, [b[0] + (h[0] - b[0]) * .16, b[1] + (h[1] - b[1]) * .16], pensil ? 'var(--a2)' : 'var(--ink)', pensil ? 5 : 2) + bulatan(h, 9, 'var(--sheet)', 'var(--a1)') + bulatan(h, 3, 'var(--a1)', 'none') + bulatan(a, 3, 'var(--ink)', 'none') + bulatan(b, 3, pensil ? 'var(--a2)' : 'var(--ink)', 'none'); };
    if (S.alat === 'mistar' && G && G.benda) {
      const l = jrk(G.a, G.b), u = [(G.b[0] - G.a[0]) / (l || 1), (G.b[1] - G.a[1]) / (l || 1)], v = [-u[1], u[0]], a = [G.a[0] - u[0] * 10, G.a[1] - u[1] * 10], z = l + 22, tb = 26 * px, k = (s, j) => [a[0] + u[0] * s + v[0] * j, a[1] + u[1] * s + v[1] * j], c = [k(0, 1.5 * px), k(z, 1.5 * px), k(z, tb), k(0, tb)]; let g = ''; for (let s = 0; s <= l + 6; s += 2) { const p = k(10 + s, 1.5 * px), r = k(10 + s, (s % 10 ? 6 : 12) * px); g += `M${n(p[0])} ${n(p[1])}L${n(r[0])} ${n(r[1])}`; }
      q += `<path d="M${c.map(p => n(p[0]) + ' ' + n(p[1])).join('L')}Z" fill="var(--a1)" fill-opacity=".16" stroke="var(--a1)" stroke-width="${w(1)}"/><path d="${g}" stroke="var(--a1)" stroke-width="${w(1)}"/>` + label(G.p, diSkala(G.b) ? diSkala(G.b).n ? f1(diSkala(G.b).v) : SATS[diSkala(G.b).k](diSkala(G.b).v) : d3(brg(G.a, G.b)) + '°  ' + f1(l / GB.K) + ' ' + T.knot);
    }
    if (S.sg && (S.alat === 'segitiga' || S.alat === 'pena')) {
      const h = sgSisi(), rb = h * .6, f = 10.5 * px, tb = 'color-mix(in srgb,var(--ink) 85%,var(--a1))', lg = rb * Math.PI / 18 / px < 17 ? 30 : 10; let g = '', a5 = '', tx = '';
      for (let s = -Math.floor(h / 2) * 2; s <= h; s += 2) { const x = Math.abs(s) % 10 ? .9 : 2.2; g += `M${n(s)} 0V${n(x)}`; if (s && Math.abs(s) % 20 === 0 && Math.abs(s) < h - 8) tx += `<text x="${n(s)}" y="${n(2.6 + f * .75)}" font-size="${n(f)}" text-anchor="middle">${Math.abs(s) / 10}</text>`; }
      for (let q1 = 0; q1 <= 180; q1 += 5) { const r = q1 * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), k = q1 % 10 ? .97 : .94; a5 += `M${n(rb * c)} ${n(rb * s)}L${n(rb * k * c)} ${n(rb * k * s)}`; if (q1 % lg === 0 && q1 > 0 && q1 < 180) tx += `<text transform="rotate(${q1 - 90}) translate(0 ${n(rb + f * 1.0)})" font-size="${n(f)}" text-anchor="middle">${180 - q1}</text><text transform="rotate(${q1 - 90}) translate(0 ${n(rb * .94 - f * .95)})" font-size="${n(f)}" text-anchor="middle" opacity=".8">${360 - q1}</text>`; }
      q += `<g transform="translate(${n(SG.p[0])} ${n(SG.p[1])}) rotate(${n(SG.a - 90)})" ${S.alat === 'pena' ? 'opacity=".6"' : ''}><path d="M${n(-h)} 0H${n(h)}L0 ${n(h)}Z" fill="color-mix(in srgb,var(--a1) 14%,var(--sheet))" fill-opacity="${S.alat === 'pena' ? .5 : .78}" stroke="${tb}" stroke-width="${w(1.6)}" stroke-linejoin="round"/><path d="${g}${a5}M${n(rb)} 0A${n(rb)} ${n(rb)} 0 0 1 ${n(-rb)} 0M0 0V${n(h * .18)}" fill="none" stroke="${tb}" stroke-width="${w(1)}"/><g fill="${tb}" stroke-width="0">${tx}</g></g>`;
      if (S.alat === 'segitiga') { const m = SG.a > 180 || SG.a === 0 ? -1 : 1; q += `<path d="M${n(SG.p[0])} ${n(SG.p[1])}V${n(SG.p[1] + m * rb)}" stroke="var(--sas)" stroke-width="${w(1.6)}" stroke-dasharray="${w(5)} ${w(4)}"/>`; for (const k of [1, -1]) q += bulatan(sgTitik(k * (h - 6 * px), 0), 10, 'var(--sheet)', 'var(--a1)'); q += label(sgTitik(0, -8 * px), d3(SG.a) + '° / ' + d3(SG.a + 180) + '°'); }
    }
    if (S.alat === 'sejajar' && ACU && L.o.includes(ACU)) { q += jln(ACU.a, ACU.b, 'var(--a1)', 7, 'opacity=".45"'); if (G && G.benda) { const r = [(ACU.a[0] + ACU.b[0]) / 2, (ACU.a[1] + ACU.b[1]) / 2]; q += jln(r, G.q, 'var(--a1)', 1.2, `stroke-dasharray="${w(4)} ${w(4)}"`) + label(G.p, d3(brg(ACU.a, ACU.b)) + '°'); } }
    if (S.alat === 'jangka' && G && G.a) { const b = G.geser ? (G.kena ? G.b : [G.a[0] + (G.p[0] - G.a[0]) * G.r / (jrk(G.a, G.p) || 1), G.a[1] + (G.p[1] - G.a[1]) * G.r / (jrk(G.a, G.p) || 1)]) : [G.a[0] + G.r, G.a[1]]; q += kaki(G.a, b, true) + label(b, f1(G.r / GB.K) + ' ' + T.knot + ', ' + jr(G.r / GB.D)); }
    if (S.alat === 'divider') { q += kaki(DV.a, DV.b, false); if (DV.n > 1) { const u = [DV.b[0] - DV.a[0], DV.b[1] - DV.a[1]]; for (let i = 1; i < DV.n; i++) q += bulatan([DV.a[0] - u[0] * i, DV.a[1] - u[1] * i], 2.5, 'var(--a1)', 'none'); } }
    const m = G ? (G.kena ? G.b || G.q || G.a : null) : HV && HV.kena ? HV.p : null; if (m) q += `<circle cx="${n(m[0])}" cy="${n(m[1])}" r="${w(8)}" fill="none" stroke="var(--a1)" stroke-width="${w(2)}"/>`;
    e.innerHTML = q;
  }
  /* garis Bapak dibandingkan dengan jawaban: garis yang kedua ujungnya paling dekat dengan e–r, e–m, r–m, dan seterusnya */
  function banding() {
    const w = $('banding'); if (S.cr !== 'm' || !S.cocok || !HASIL || HASIL.err || !GB) { w.innerHTML = ''; return; }
    const V = HASIL.v || {}, g = L.o.filter(b => b.k === 'g'), out = []; for (const [nm, , , v] of HASIL.kunci || []) {
      const a = nm[0] === 'e' ? [0, 0] : V[nm[0]] ? [V[nm[0]][0] * GB.K, -V[nm[0]][1] * GB.K] : null, z = V[nm.slice(-1)]; if (!a || !z) continue; const b = [z[0] * GB.K, -z[1] * GB.K]; let m = 16, k = null;
      for (const x of g) for (const [p, r] of [[x.a, x.b], [x.b, x.a]]) { const d = Math.max(jrk(p, a), jrk(r, b)); if (d < m) { m = d; k = [p, r]; } } if (k) out.push(t('bd', { v: nm, a: hk(brg(k[0], k[1]), jrk(k[0], k[1]) / GB.K), b: hk(H.arah(v), H.pjg(v)) })); }
    w.innerHTML = (out.length ? out : [T.bd_tak]).map(x => `<li>${esc(x)}</li>`).join('');
  }

  /* gambar yang disimpan: kertas putih, kisi, jawaban bila sedang dicocokkan, lalu goresan tangan */
  async function unduh() {
    const B0 = KISI.BX, Z = LB() ? 2400 : 1600, ZT = Math.round(Z * B0[3] / B0[2]), el = $('papan').cloneNode(true), WR = { grid: '#2c3a43', angka: '#2c3a43', ink: '#0c1f2e', mut: '#4b6472', kita: '#0b7a52', sas: '#c0243d', sheet: '#ffffff', a1: '#0a6f93' }; el.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); el.setAttribute('width', Z); el.setAttribute('height', ZT); el.setAttribute('viewBox', B0.join(' ')); el.removeAttribute('class');
    const xml = new XMLSerializer().serializeToString(el).replace(/var\(--(\w+)\)/g, (_, k) => WR[k] || '#0c1f2e').replace(/<text /g, '<text font-family="system-ui,Arial,sans-serif" stroke="#fff" paint-order="stroke" '), im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml); await im.decode();
    const c = document.createElement('canvas'); c.width = Z; c.height = ZT + 90; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, Z, ZT + 90); x.drawImage(im, 0, 0, Z, ZT); const s = Z / B0[2]; x.setTransform(s, 0, 0, s, -B0[0] * s, -B0[1] * s); for (const b of L.o) lukis(x, b, GB.pb, true); x.setTransform(1, 0, 0, 1, 0, 0);
    x.fillStyle = '#0c1f2e'; x.font = '600 30px system-ui,Arial,sans-serif'; x.textAlign = T._rtl ? 'right' : 'left'; x.fillText(T.judul + ' – ' + T[S.mode] + '. ' + $('skala').textContent, T._rtl ? Z - 40 : 40, ZT + 50);
    const b = await new Promise(r => c.toBlob(r, 'image/png')), z = new Date(), nm = 'papan-olah-gerak-' + new Date(z - z.getTimezoneOffset() * 6e4).toISOString().slice(0, 16).replace(/[T:]/g, '-') + '.png', a = document.createElement('a'); if (!b) return null; a.href = URL.createObjectURL(b); a.download = nm; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); baca(t('disimpan', { x: nm })); return b;
  }

  /* ===== pengisian otomatis dari GPS dan alat kapal ===== */
  let FIX = null, henti = null, tolak = false; const KOSONG = { angin: null, ttm: new Map() }, A = () => NK.pogAlat || KOSONG, segar = (x, ms) => x && Date.now() - x.at < ms ? x : null;
  const fix = () => { const k = segar(NK.posisiNav, 15000); return k && k.kapal ? { ...k, src: 'gk' } : segar(FIX, 30000) || (k ? { ...k, src: 'gp' } : null); };
  function gpsNyala() { if (henti || !S.gps || !NK.device || !NK.device.watchLocation) return; tolak = false; henti = NK.device.watchLocation(p => { FIX = { sog: p.speed == null ? null : p.speed * 1.943844, cog: p.heading, at: Date.now(), src: 'gp' }; }, e => { tolak = !!(e && e.code === 'not_granted'); alirkan(); }); }
  const gpsMati = () => { HIDUP = {}; if (henti) { try { henti(); } catch (_) {} henti = null; } FIX = null; };
  function alirkan() {
    if (mati || !S.gps) return; const m = MODE[S.mode], ada = k => m.g.some(([, f]) => f && k in f), tl = $('gps-t'); let ubahan = false, s = ''; const isi = (k, v) => { const e = $('f-' + k); if (S[k] === v || (e && root.activeElement === e)) return; S[k] = v; if (e) e.value = v; ubahan = true; };
    if (ada('oc')) { const x = fix(); if (!x) s = tolak ? T.g_tolak : T.g_tunggu; else { if (x.sog != null) HIDUP[x.src] = { at: x.at }; if (x.sog != null) isi('os', bulat(x.sog, 1)); if (x.cog != null && (x.sog == null || x.sog >= .5)) isi('oc', d31(x.cog)); s = x.sog == null || x.cog == null && x.sog < .5 || x.sog < .5 ? T.g_pelan : t('g_dari', { x: T[x.src] }); } }
    if (ada('wr')) { const w = segar(A().angin, 15000); if (w) { isi('wr', d31(w.a)); isi('wk', bulat(w.kn, 1)); s += (s ? ' ' : '') + T.g_aw; } }
    if (ada('tb') && S.arpa) { const x = segar(A().ttm.get(S.arpa), 30000); if (x) { HIDUP.arpa = { at: x.at }; isi('tb', d31(x.bar)); isi('tr', S.u === 'yd' ? bulat(x.nm * NM, 0) : bulat(x.nm, 2)); if (x.cog != null) isi('tc', d31(x.cog)); if (x.sog != null) isi('ts', bulat(x.sog, 1)); } }
    if (tl && tl.textContent !== s) tl.textContent = s; if (ubahan) { S.contoh = false; perbarui(); catat(false); } else tampilAwas(HASIL, false); arpaTombol(); ulangBunyi();
  }
  function arpaTombol() { const w = $('arpa'); if (!w) return; const L1 = [...A().ttm.values()].filter(x => segar(x, 60000)), k = L1.map(x => x.no + ':' + d3(x.bar) + ':' + x.nm.toFixed(1)).join() + S.arpa; if (w.dataset.k === k) return; w.dataset.k = k; w.innerHTML = !L1.length ? '' : `<p class="kecil" style="margin:6px 0 4px">${esc(T.arpa)}</p><div class="deret">${L1.map(x => `<button type="button" class="b" data-arpa="${x.no}" aria-pressed="${S.arpa === x.no}">${esc(x.no + ' ' + (x.nama || ''))} ${d3(x.bar)}°, ${esc(jr(x.nm))}</button>`).join('')}</div>`; }
  const detak = setInterval(alirkan, 1000);

  /* ===== peringatan =====
     lv 2 = BAHAYA, lv 1 = WASPADA, lv 0 = keterangan. k = kunci kejadiannya, supaya bunyi hanya saat keadaannya baru muncul atau naik tingkat.
     Tubrukan: CPA di bawah jarak aman dan sasaran masih mendekat; merah bila TCPA sudah di bawah batas TCPA. Angin: Beaufort 6 waspada, 8 bahaya, atau batas yang diisi sendiri */
  let BH = { L: [], S: [], m: new Map(), baru: true, t: 0, akhir: 0, paham: '', html: '' }, HIDUP = {}, WASLV = 0;
  const batasT = () => angka(S.bt) > 0 ? angka(S.bt) : 12, aman = () => nil('cl') > 0 ? nil('cl') : 1;
  function tubruk(P, W, cl) { const c = H.cpa(P, W), R = H.pjg(P); if (c.tetap || c.t <= 0 || c.jarak >= cl) return null; const m = c.t * 60; return { lv: R <= cl || m <= batasT() ? 2 : 1, m, d: c.jarak, R, t: R <= cl ? t('w_dalam', { r: jr(R), x: jr(cl) }) : t('w_cpa', { r: jr(c.jarak), t: mnt(c.t), x: jr(cl) }) + (c.jarak < R * .05 ? ' ' + T.w_tubruk : '') }; }
  function cariBahaya(h) {
    const A1 = [], tb1 = (lv, k, s) => A1.push({ lv, k, t: s }), O = H.vek(nil('oc'), nil('os')), ada = !isNaN(nil('oc')) && !isNaN(nil('os')); if (S.cr !== 'o') return h && !h.err && h.awas ? [{ lv: 0, k: 'awas', t: h.awas }] : [];
    if (h && !h.err) {
      let x = null; if (S.mode === 'cpa') x = tubruk(H.vek(nil('tb'), nil('tr')), H.kurang(H.vek(nil('tc'), nil('ts')), O), aman()); if (S.mode === 'egs' && h.sasaran) x = tubruk(H.vek(h.sasaran.tb, h.sasaran.tr), H.kurang(H.vek(h.sasaran.tc, h.sasaran.ts), O), aman()); if (x) tb1(x.lv, 'tubruk', x.t);
      if (S.mode === 'lewat') { const y = tubruk(H.vek(nil('tb'), nil('tr')), H.kurang(H.vek(nil('tc'), nil('ts')), O), aman()); if (y) tb1(y.lv, 'tubruk', T.w_tanpa + TD + y.t); }
      if (S.mode === 'intercept' && h.lintas) { const m = h.lintas.T * 60; tb1(m <= batasT() ? 2 : 1, 'temu', t('w_temu', { t: mnt(h.lintas.T) })); }
      if (S.mode === 'stasiun' && h.dekat !== undefined && h.dekat < .25 && h.dekat < h.dekat0 * .9) tb1(h.dekat < .1 ? 2 : 1, 'pandu', t('w_pandu', { r: jr(h.dekat) }));
      if (S.mode === 'angin' || S.mode === 'terbang') {
        const v = S.mode === 'angin' ? h.angin.tv : nil('tv'), rl = S.mode === 'angin' ? nil('wk') : nil('fv'), b = H.beaufort(v), br = H.beaufort(rl), bw = angka(S.bw); if (b >= 6) tb1(b >= 8 ? 2 : 1, 'angin', t(b >= 8 ? 'w_badai' : 'w_angin', { s: f1(v), b }));
        if (bw > 0 && rl > bw) tb1(2, 'batas', t('w_batas', { s: f1(rl), x: f1(bw) })); else if (br >= 6 && br > b) tb1(br >= 8 ? 2 : 1, 'arel', t('w_arel', { s: f1(rl) }));
      }
      if (h.awas && !(x && S.mode === 'cpa')) tb1(S.mode === 'cpa' || h.awas === T.w_lewat ? 0 : 1, 'awas', h.awas);
    }
    /* data langsung: semua sasaran ARPA dipantau, dan data yang berhenti diberitahukan */
    if (S.gps) {
      const kini = Date.now(); if (ada) { const Q = []; for (const x of A().ttm.values()) { if (!segar(x, 30000) || x.cog == null || x.sog == null || x.no === S.arpa && S.mode === 'cpa') continue; const y = tubruk(H.vek(x.bar, x.nm), H.kurang(H.vek(x.cog, x.sog), O), aman()); if (y) Q.push([y, x]); } Q.sort((a, b) => b[0].lv - a[0].lv || a[0].m - b[0].m).slice(0, 3).forEach(([y, x]) => tb1(y.lv, 'arpa' + x.no, t('w_arpa', { x: (x.no + ' ' + (x.nama || '')).trim(), r: jr(y.d), t: mnt(y.m / 60) }))); }
      for (const [k, x] of Object.entries(HIDUP)) { const n = Math.round((kini - x.at) / 1000); if (n > (k === 'gp' ? 60 : 30)) tb1(1, 'henti' + k, t('w_henti', { x: k === 'arpa' ? 'ARPA' : T[k], n: Math.floor(n / 10) * 10 })); }
    }
    return A1.sort((a, b) => b.lv - a.lv);
  }
  const SEGI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3L22 20.5H2zM12 9.5v5M12 17.6v.1"/></svg>';
  function tampilAwas(h, buta) {
    const L1 = buta ? [] : cariBahaya(h), lv = L1.length ? L1[0].lv : 0, kini = Date.now(), W1 = L1.filter(x => x.lv); BH.L = W1; const B1 = BH.S = S.contoh ? W1.filter(x => /^(?:arpa|henti)/.test(x.k)) : W1; WASLV = lv;   // B1: yang boleh berbunyi; angka contoh tidak
    const kunci = W1.map(x => x.k + x.lv).join();
    const q = !L1.length ? '' : `<div class="aw lv${lv}">${lv ? SEGI : ''}<div>${lv ? `<b>${esc(lv === 2 ? T.bahaya : T.waspada)}</b>` : ''}${L1.map(x => `<p>${esc(x.t)}</p>`).join('')}</div>${lv ? `<div class="aksi">${lv === 2 && S.gps && BH.paham !== kunci ? tb('paham', esc(T.mengerti)) : ''}${tb('bunyi', esc(T.bunyi), `aria-pressed="${!S.bis}"`)}</div>` : ''}</div>`;
    if (BH.html !== q) { BH.html = q; $('awas').innerHTML = q; const b = $('awas-k'); b.className = 'lv' + lv; b.firstChild.innerHTML = lv ? `<b>${esc(lv === 2 ? T.bahaya : T.waspada)}</b>${esc(L1[0].t)}` : ''; bilahAwas(); }
    for (const [k, v] of BH.m) { const x = B1.find(y => y.k === k); if (x) v.at = kini; else if (kini - v.at > 15000 || !S.gps) BH.m.delete(k); }
    if (BH.baru) { BH.baru = false; if (!S.gps) for (const x of B1) BH.m.set(x.k, { lv: x.lv, at: kini }); }                 // isian lama yang terbuka lagi tampil tanpa bunyi
    clearTimeout(BH.t); BH.t = 0; if (mati || !B1.some(x => x.lv > (BH.m.has(x.k) ? BH.m.get(x.k).lv : 0))) return; BH.t = setTimeout(kabari, S.gps ? 400 : 1300);
  }
  const gulir = host.closest('.wd-body'); function bilahAwas() { const e = $('awas-k'), a = $('awas').getBoundingClientRect(), b = gulir && gulir.getBoundingClientRect(); e.hidden = !b || !BH.L.length || S.cr !== 'o' || S.layar || a.bottom > b.top + 84 && a.top < b.bottom - 24; }
  if (gulir) on(gulir, 'scroll', bilahAwas, { passive: true });
  /* bunyi dan suara: menunggu ketikan selesai, sekali untuk tiap keadaan baru */
  function kabari() { BH.t = 0; if (mati) return; const baru = BH.S.filter(x => x.lv > (BH.m.has(x.k) ? BH.m.get(x.k).lv : 0)); if (!baru.length) return; for (const x of baru) BH.m.set(x.k, { lv: x.lv, at: Date.now() }); BH.paham = ''; BH.akhir = Date.now(); if (!S.bis && o.onbahaya) o.onbahaya({ lv: baru[0].lv, teks: baru.map(x => x.t), judul: baru[0].lv === 2 ? T.bahaya : T.waspada }, bhs()); }
  /* BAHAYA dari data langsung berbunyi lagi tiap 20 detik sampai ditekan Mengerti atau keadaannya aman */
  function ulangBunyi() { if (S.bis || !S.gps || !BH.S.length || BH.S[0].lv !== 2 || BH.paham || Date.now() - BH.akhir < 20000) return; BH.akhir = Date.now(); if (o.onbahaya) o.onbahaya({ lv: 2, teks: [], judul: T.bahaya }, bhs()); }

  /* ===== layar ===== */
  function perbarui() {
    let h; try { h = hitung(); } catch (e) { h = { err: String(e.message || e) }; } HASIL = h; const man = S.cr === 'm', buta = man && !S.cocok;
    $('angka').innerHTML = (h.err ? [] : h.big).map(([a, b, c]) => `<div><span>${esc(a)}</span><b>${esc(b)}${c === '°' ? c : ''}</b><span>${esc(c === '°' ? '' : c) || '&nbsp;'}</span></div>`).join('');
    $('info').innerHTML = (h.err ? [h.err] : [h.baik, ...h.info]).filter(Boolean).map(x => `<li>${esc(x)}</li>`).join(''); tampilAwas(h, buta); $('angka').parentNode.hidden = buta;
    $('opsi').innerHTML = !h.err && !buta && h.opsi && h.opsi.length > 1 ? `<h2>${esc(T.pilih)}</h2>` + h.opsi.map(([a, b], i) => `<button type="button" class="b" data-i="${i}" aria-pressed="${i === h.i}"><b>${esc(a)}</b><span>${esc(b)}</span></button>`).join('') : '';
    $('kunci').innerHTML = (buta ? [] : h.kunci || []).map(([v, k, l, V]) => `<li class="${k}"><i class="${k}"></i><b>${v}</b><span>${esc(l === 'arel' || l === 'angin' ? T[l] + TD + T.dari + ' ' + hk(H.arah(V) + 180, H.pjg(V)) : T[l] + ' ' + hk(H.arah(V), H.pjg(V)))}</span></li>`).join('');
    $('langkah').innerHTML = (h.err ? [] : h.st).map(x => `<li>${esc(x)}</li>`).join(''); $('langkah-w').hidden = !!h.err || buta; $('sampel').textContent = S.contoh ? T.sampel : '';
    const pk = h.err ? '' : h.sasaran ? 'pakai' : h.angin ? 'pakaiw' : '', a = $('aksi'); a.querySelector('[data-a=undo]').disabled = !HIS.length; a.querySelector('[data-a=salin]').disabled = !!h.err || buta; const p = a.querySelector('[data-a=pakai]'); p.hidden = !pk || buta; if (pk) p.textContent = T[pk];
    const th = $('taruh'); if (th) { th.hidden = man || !MODE[S.mode].t; th.textContent = siap ? T.ketuk : S.mode === 'stasiun' ? T.taruhs : T.taruh; } $('papan').classList.toggle('siap', siap && !man); gambar(); banding(); tsd();
  }
  const SAT = k => ARAH.includes(k) ? '°' : JARAK.includes(k) ? (S.u === 'yd' ? 'yd' : 'NM') : k === 'jp' ? '' : k === 'tm' || k === 'bt' ? T.menit : T.knot;
  const kolom = (id, k, nama, v) => `<label><span>${esc(nama)}</span><i class="isi"><input id="${id}" data-k="${k}" autocomplete="off" inputmode="${k === 'jp' || k === 'jo' || ARAH.includes(k) ? 'numeric' : 'decimal'}" dir="ltr" value="${esc(v == null ? '' : v)}"><em>${esc(k === 'jo' ? '' : SAT(k))}</em></i></label>`;
  function formulir() {
    const m = MODE[S.mode]; let q = '';
    for (const [g, f] of m.g) {
      q += `<fieldset><legend>${esc(T[g])}</legend>`; if (f) q += `<div class="kotak">${Object.entries(f).map(([k, l]) => kolom('f-' + k, k, T[l], S[k])).join('')}</div>`;
      else q += S.obs.map((r, i) => `<div class="amat">${kolom(`o-${i}-0`, 'jo', T.jam, r[0])}${kolom(`o-${i}-1`, 'tb', T.bar, r[1])}${kolom(`o-${i}-2`, 'tr', T.jrk, r[2])}<button type="button" class="b" data-hapus="${i}" aria-label="${esc(T.hapus)}" ${S.obs.length < 3 ? 'disabled style="visibility:hidden"' : ''}>×</button></div>`).join('') + `<div class="aksi"><button type="button" class="b" data-a="tambah">${esc(T.tambah)}</button></div>`;
      if (m.i === g) q += `<p class="kecil" style="margin-top:6px">${esc(T.i_hrel)}</p>`;
      if (S.mode === 'stasiun' && g === 'baru') q += `<label class="centang"><input type="checkbox" id="f-br" ${S.br ? 'checked' : ''}><span>${esc(T.brel)}</span></label>`;
      if (f && f.oc) q += `<label class="centang"><input type="checkbox" id="f-gps" ${S.gps ? 'checked' : ''}><span>${esc(S.mode === 'angin' ? T.g_angin : T.gps)}</span></label><p class="kecil" id="gps-t" role="status"></p>` + (S.gps && 'serial' in navigator ? `<p class="kecil" style="margin-top:4px">${esc(T.g_sambung)}</p>` : '');
      if (g === 'sasaran') q += '<div id="arpa"></div>'; if (!f || f.jp) q += `<p class="kecil" style="margin-top:6px">${esc(T.i_jam)}</p>`; q += '</fieldset>';
    }
    $('form').innerHTML = q;
  }
  function tsdKolom() { const N = { tj: 'jrk', tm: 'waktu', tk: 'kec' }; $('tsd').innerHTML = `<label><span>${esc(T.cari)}</span><select id="f-cari">${Object.entries(N).map(([k, l]) => `<option value="${k}" ${S.cari === k ? 'selected' : ''}>${esc(T[l])}</option>`).join('')}</select></label>` + Object.entries(N).filter(([k]) => k !== S.cari).map(([k, l]) => kolom('f-' + k, k, T[l], S[k])).join(''); }
  function tsd() { const j = nil('tj'), m = nil('tm'), k = nil('tk'); let h = ''; if (S.cari === 'tj' && m >= 0 && k >= 0) h = jr(k * m / 60); if (S.cari === 'tm' && j >= 0 && k > 0) h = mnt(j / k) + ' ' + T.menit; if (S.cari === 'tk' && j >= 0 && m > 0) h = kn(j / m * 60); $('tsd-h').textContent = h; }
  const ikn = (a, nama, d, mati1) => `<button type="button" class="b pas" data-a="${a}" aria-label="${esc(nama)}" title="${esc(nama)}" ${mati1 ? 'disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></button>`;
  function lihatTombol() { const l = LB(); $('lihat').innerHTML = `<button type="button" class="b" data-lb="p" aria-pressed="${!l}">${esc(T.v_papan)}</button><button type="button" class="b" data-lb="l" aria-pressed="${l}">${esc(T.v_lembar)}</button>` + `<span class="zum">${ikn('zk', T.zk, 'M5 12h14')}<output id="zum">${Math.round(ZM.k * 100)}%</output>${ikn('zb', T.zb, 'M5 12h14M12 5v14')}</span>` + tb('kertas', esc(T.kertas), `aria-pressed="${!!S.kt}"`); const c = $('cara-sk'); c.hidden = !l; c.firstChild.textContent = T.sk_cara; c.lastChild.innerHTML = ['sk_1', 'sk_2', 'sk_3'].map(k => `<li>${esc(T[k])}</li>`).join(''); }
  const tb = (a, isi, ex = '') => `<button type="button" class="b" data-a="${a}" ${ex}>${isi}</button>`;
  function gayaTombol() {
    if (S.cr !== 'm') return; const c = TINTA.map((w, i) => `<button type="button" class="b wn" data-w="${i}" aria-label="${esc(T.warna)} ${i + 1}" aria-pressed="${S.w === i}" style="--c:${w[terang() ? 1 : 0]}"><i></i></button>`).join('');
    $('gaya').innerHTML = c + ikn('urung', T.undo, 'M8 5L3.5 9.5 8 14M4 9.5h9.5a6 6 0 0 1 0 12H9', !URUNG.length) + ikn('ulangi', T.ulangi, 'M16 5l4.5 4.5L16 14M20 9.5h-9.5a6 6 0 0 0 0 12H15', !ULANG.length) + ikn('bersih', T.bersih, 'M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5', !L.o.length) + tb('tebal', esc(T.tebal), `aria-pressed="${!!S.tb2}"`) + tb('magnet', esc(T.magnet), `aria-pressed="${!!S.mg}"`) + (S.alat === 'mistar' ? tb('panah', esc(T.panah), `aria-pressed="${!!S.ph}"`) + tb('penuh', esc(T.penuh), `aria-pressed="${!!S.pj}"`) : '') + (S.alat === 'jangka' ? tb('busur', esc(T.busur), `aria-pressed="${!!S.bs}"`) : '')  + tb('besar', esc(S.layar ? T.kecil : T.besar));
    $('alat').innerHTML = ALAT.map(k => `<button type="button" class="b" data-alat="${k}" aria-pressed="${S.alat === k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IKON[k]}"/></svg>${esc(T[k])}</button>`).join('');
    $('atur').innerHTML = S.alat === 'divider' ? tb('kunciB', esc(T.kunciB), `aria-pressed="${!!DV.k}"`) + tb('langkahkan', esc(T.langkahkan)) + tb('kejangka', esc(T.kejangka)) : S.alat === 'segitiga' ? tb('tarik', esc(T.tarik)) + tb('penuh', esc(T.penuh), `aria-pressed="${!!S.pj}"`) + tb('angkat', esc(T.angkat)) : S.alat === 'titikA' ? TITIK.map(k => `<button type="button" class="b" data-nt="${k}" aria-pressed="${S.nt === k}">${k || 'M1, M2…'}</button>`).join('') : '';
  }
  function semua() {
    bahasa(); const man = S.cr === 'm'; $('papan').setAttribute('aria-label', T.judul); $('satuan-o').setAttribute('aria-label', T.satuan); $('satuan-o').value = S.u; $('cara').setAttribute('aria-label', T.cara); $('alat').setAttribute('aria-label', T.alat); $('tinta').setAttribute('aria-label', T.judul + ', ' + T.manual);
    $('mode').innerHTML = Object.keys(MODE).map(k => `<button type="button" class="b" data-m="${k}" aria-pressed="${k === S.mode}">${esc(T[k])}</button>`).join(''); $('cara').innerHTML = [['o', 'otomatis'], ['m', 'manual']].map(([k, l]) => `<button type="button" class="b" data-c="${k}" aria-pressed="${S.cr === k}">${esc(T[l])}</button>`).join('');
    for (const [i, k] of [['langkah-h', 'langkah'], ['tsd-j', 'tsd'], ['catatan', 'catatan'], ['bacakan', 'bacakan']]) $(i).textContent = T[k];
    $('aksi').innerHTML = tb('pakai', '') + tb('salin', esc(T.salin)) + tb('undo', esc(T.undo)) + tb('contoh', esc(T.contoh)) + tb('kosong', esc(T.kosong)); $('aksi-p').innerHTML = `<button type="button" class="b" id="taruh"></button>` + (man ? tb('simpan', esc(T.simpan)) : '');
    for (const i of ['alatan', 'bacaan', 'tinta', 'bantu', 'cocok-w', 'skala-f']) $(i).toggleAttribute('hidden', !man);   // lewat atribut, sebab elemen SVG tidak mengenal .hidden
    $('cocok-w').innerHTML = tb('cocok', esc(T.cocok), `aria-pressed="${!!S.cocok}" style="width:100%;margin-bottom:10px"`);
    $('skala-f').innerHTML = man ? [['md', 'sk_j', (S.u === 'yd' ? TINGKATY : TINGKAT).map(x => [String(x), jr(x)])], ['mk', 'sk_k', TINGKATK.map(x => [String(x), kn(x)])]].map(([k, l, I]) => `<label><span>${esc(T[l])}</span><select id="f-${k}"><option value="">${esc(T.ikut)}</option>${I.map(([v, z]) => `<option value="${v}" ${S[k] === v ? 'selected' : ''}>${esc(z)}</option>`).join('')}</select></label>`).join('') : '';
    const tw = $('tsd-w'); if (S.layar) root.querySelector('.kiri').append(tw); else root.querySelector('.bawah').append(tw);
    root.querySelector('.akar').classList.toggle('besar', !!S.layar); host.classList.toggle('besar', !!S.layar); KISI = null; if (man) lihatTombol(); else $('cara-sk').hidden = true; gayaTombol(); formulir(); tsdKolom(); perbarui(); if (man) petunjuk(); if (S.gps) { gpsNyala(); alirkan(); }
  }
  /* urungkan untuk isian, dan simpanan untuk kunjungan berikutnya */
  const isiS = () => { const { mode, sl, p, cr, alat, w, tb2, mg, ph, md, mk, cocok, gps, arpa, layar, lb, kt, sg, pj, bs, nt, bis, ...x } = S; return JSON.stringify(x); };
  function catat(his = true) { const k = isiS(); if (his && akhir && k !== akhir) { HIS.push(akhir); if (HIS.length > 60) HIS.shift(); } akhir = k; kv().set(KUNCI, JSON.stringify({ ...S, layar: false })); const e = root.querySelector('#aksi [data-a=undo]'); if (e) e.disabled = !HIS.length; }
  let rumah = null;
  function layar(v) { if (!!S.layar === !!v) return; S.layar = !!v; if (v) { rumah = document.createComment('pog'); host.replaceWith(rumah); document.body.append(host); } else if (rumah) { rumah.replaceWith(host); rumah = null; } semua(); }

  on(root, 'input', e => {
    const i = e.target, id = i.id; if (id === 'geser-o') { S.sl = +i.value; return jalan(); } if (id === 'f-gps') return;
    if (id.startsWith('o-')) { const [, a, b] = id.split('-'); S.obs[a][b] = i.value; } else if (id === 'f-br') S.br = i.checked; else if (id.startsWith('f-') && i.dataset.k) { S[i.dataset.k] = i.value; if (S.gps && /^(?:oc|os|wr|wk)$/.test(i.dataset.k)) { S.gps = false; gpsMati(); $('f-gps').checked = false; $('gps-t').textContent = ''; } if (/^t[brcs]$/.test(i.dataset.k)) S.arpa = ''; } else return;
    S.contoh = false; perbarui();
  });
  on(root, 'change', e => {
    const i = e.target; if (i.id === 'f-gps') { S.gps = i.checked; if (!S.gps) gpsMati(); semua(); $('f-gps').focus(); return catat(false); }
    if (i.id === 'f-md' || i.id === 'f-mk') { S[i.id.slice(2)] = i.value; perbarui(); petunjuk(); return catat(false); }
    if (i.id === 'f-cari') { S.cari = i.value; tsdKolom(); tsd(); return catat(false); }
    if (i.id === 'satuan-o') { const ke = i.value, f = ke === 'yd' ? NM : 1 / NM, u = s => isNaN(angka(s)) ? s : bulat(angka(s) * f, ke === 'yd' ? 0 : 3); if (ke !== S.u) { JARAK.forEach(k => { S[k] = u(S[k]); }); S.obs.forEach(r => { r[2] = u(r[2]); }); S.u = ke; S.md = ''; } semua(); return catat(); }
    catat();
  });
  on($('form'), 'submit', e => e.preventDefault());
  on(root, 'click', e => {
    const b = e.target.closest && e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.m) { S.mode = d.m; S.sl = 0; siap = false; semua(); root.querySelector(`[data-m="${d.m}"]`).focus(); catat(false); if (o.onmode) o.onmode(S.mode); return; }
    if (d.c) { S.cr = d.c; siap = false; semua(); root.querySelector(`[data-c="${d.c}"]`).focus(); catat(false); if (o.onmode) o.onmode(S.cr === 'm' ? 'manual' : S.mode); return; }
    if (d.alat) { S.alat = d.alat; HV = null; if (d.alat === 'segitiga' && !S.sg) { S.sg = true; const v = GB.v, s = sgLokal([0, 0]); if (ZM.k > 1 || Math.hypot(...s) > 120) SG = { p: r2([v[0] + v[2] / 2, v[1] + v[3] / 2]), a: SG.a }; } if (d.alat !== 'sejajar') ACU = null; gayaTombol(); petunjuk(); bantu(); root.querySelector(`[data-alat="${d.alat}"]`).focus(); return catat(false); }
    if (d.nt !== undefined) { S.nt = d.nt; gayaTombol(); return catat(false); }
    if (d.lb) { S.lb = d.lb; ZM = { k: 1, x: 0, y: 0 }; ACU = null; KISI = null; lihatTombol(); gambar(); petunjuk(); root.querySelector(`[data-lb="${d.lb}"]`).focus(); return catat(false); }
    if (d.w) { S.w = +d.w; if (S.alat === 'hapusan' || S.alat === 'divider' || S.alat === 'tangan' || S.alat === 'segitiga') S.alat = 'pena'; gayaTombol(); petunjuk(); bantu(); return catat(false); }
    if (d.i) { S.p[S.mode] = +d.i; S.sl = 0; perbarui(); const x = root.querySelector(`[data-i="${d.i}"]`); if (x) x.focus(); return catat(false); }
    if (d.arpa) { delete HIDUP.arpa; S.arpa = d.arpa; S.gps = true; semua(); return catat(); }
    if (d.hapus) { S.obs.splice(+d.hapus, 1); S.contoh = false; semua(); return catat(); }
    if (b.id === 'taruh') { siap = !siap; return perbarui(); }
    if (b.id === 'bacakan') { if (o.onbaca) o.onbaca([...$('langkah').children].map(x => x.textContent), bhs()); return; }
    switch (d.a) {
      case 'keawas': { const b = host.closest('.wd-body'), a = $('awas').getBoundingClientRect(); if (b) b.scrollTop += a.top - b.getBoundingClientRect().top - 64; else $('awas').scrollIntoView(); return; }
      case 'paham': BH.paham = BH.L.map(x => x.k + x.lv).join(); tampilAwas(HASIL, false); return;
      case 'bunyi': S.bis = !S.bis; tampilAwas(HASIL, false); return catat(false);
      case 'tambah': S.obs.push(['', '', '']); semua(); $(`o-${S.obs.length - 1}-0`).focus(); return catat();
      case 'contoh': Object.assign(S, salinan(CONTOH), { u: 'nm', contoh: true, p: {}, sl: 0, gps: false, arpa: '' }); gpsMati(); semua(); return catat();
      case 'kosong': for (const [, f] of MODE[S.mode].g) if (f) Object.keys(f).forEach(k => { S[k] = ''; }); else S.obs = [['', '', ''], ['', '', '']]; S.contoh = false; S.sl = 0; S.gps = false; S.arpa = ''; gpsMati(); semua(); return catat();
      case 'undo': if (HIS.length) { akhir = HIS.pop(); Object.assign(S, JSON.parse(akhir)); semua(); catat(false); } return;
      case 'pakai': { const x = HASIL.sasaran || HASIL.angin; for (const k in x) S[k] = k === 'jp' ? x[k] : ARAH.includes(k) ? d3(x[k]) : JARAK.includes(k) && S.u === 'yd' ? bulat(x[k] * NM, 0) : bulat(x[k], JARAK.includes(k) ? 2 : 1); S.mode = HASIL.sasaran ? 'cpa' : 'terbang'; S.sl = 0; S.contoh = false; semua(); $('mode').scrollIntoView({ block: 'nearest' }); return catat(); }
      case 'salin': { const x = ringkas(); (NK.ui && NK.ui.copy ? NK.ui.copy(x) : navigator.clipboard.writeText(x)).then(() => { b.textContent = T.tersalin; setTimeout(() => { b.textContent = T.salin; }, 1600); }, () => {}); return; }
      case 'cocok': S.cocok = !S.cocok; b.setAttribute('aria-pressed', S.cocok); perbarui(); return catat(false);
      case 'zb': case 'zk': { const v = GB.v; zum(ZM.k * (d.a === 'zb' ? 1.5 : 1 / 1.5), [v[0] + v[2] / 2, v[1] + v[3] / 2]); return; }
      case 'kertas': S.kt = !S.kt; KISI = null; lihatTombol(); gayaTombol(); gambar(); return catat(false);
      case 'tebal': S.tb2 = !S.tb2; gayaTombol(); return catat(false);
      case 'magnet': S.mg = !S.mg; gayaTombol(); return catat(false);
      case 'penuh': S.pj = !S.pj; gayaTombol(); return catat(false);
      case 'busur': S.bs = !S.bs; gayaTombol(); return catat(false);
      case 'tarik': { const h = sgSisi(), c = S.pj && tali(SG.p, SG.a); ubah([...L.o, { k: 'g', w: S.w, t: S.tb2 ? 1 : 0, a: r2(c ? c[0] : sgTitik(-h, 0)), b: r2(c ? c[1] : sgTitik(h, 0)), n: 0 }]); return; }
      case 'angkat': S.sg = false; S.alat = 'pena'; gayaTombol(); petunjuk(); bantu(); return catat(false);
      case 'panah': S.ph = !S.ph; gayaTombol(); return catat(false);
      case 'urung': if (URUNG.length) { ULANG.push(L.o); L.o = URUNG.pop(); simpanLembar(); nanti(); gayaTombol(); banding(); } return;
      case 'ulangi': if (ULANG.length) { URUNG.push(L.o); L.o = ULANG.pop(); simpanLembar(); nanti(); gayaTombol(); banding(); } return;
      case 'bersih': ubah([]); ACU = null; petunjuk(); nanti(); return;
      case 'besar': ZM = { k: 1, x: 0, y: 0 }; layar(!S.layar); return;
      case 'simpan': unduh().catch(() => {}); return;
      case 'kunciB': DV.k = !DV.k; simpanLembar(); gayaTombol(); return;
      case 'langkahkan': { const u = [DV.b[0] - DV.a[0], DV.b[1] - DV.a[1]]; DV.a = DV.b; DV.b = r2([DV.b[0] + u[0], DV.b[1] + u[1]]); DV.n++; simpanLembar(); petunjuk(); bantu(); return; }
      case 'kejangka': JB = jrk(DV.a, DV.b); S.alat = 'jangka'; simpanLembar(); gayaTombol(); baca(t('b_ling', NILAI(JB)), T.p_jangka); bantu(); return catat(false);
    }
  });
  on($('papan'), 'click', e => {
    if (!siap || !GB || S.cr === 'm') return; const q = pos(e), x = q[0], y = -q[1], l = Math.min(100, Math.hypot(x, y)), nm = l / GB.D, [kb, kr] = MODE[S.mode].t; if (nm <= 0) return;
    S[kb] = d3(H.arah([x, y]) - (S.mode === 'stasiun' && S.br ? nil('gc') || 0 : 0)); S[kr] = S.u === 'yd' ? bulat(Math.round(nm * NM / 50) * 50, 0) : bulat(nm, nm < 5 ? 2 : 1); S.contoh = false; S.arpa = ''; siap = false; S.sl = 0; formulir(); perbarui(); catat();
  });
  /* pena menyentuh papan di cara Otomatis: langsung pindah ke Manual dan mulai menulis */
  on($('papan'), 'pointerdown', e => { if (e.pointerType !== 'pen' || siap || S.cr === 'm') return; e.preventDefault(); S.cr = 'm'; S.alat = 'pena'; S.cocok = true; semua(); catat(false); mulai(e); });
  const cv = $('tinta'); on(cv, 'pointerdown', mulai); on(cv, 'pointermove', gerak); on(cv, 'pointerup', lepas); on(cv, 'wheel', roda, { passive: false }); on(cv, 'pointercancel', batal); on(cv, 'pointerleave', () => { if (HV) { HV = null; nanti(); } }); on(cv, 'contextmenu', e => e.preventDefault());
  on(window, 'keydown', e => { if (S.layar && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); layar(false); } }, true);
  function on(el, k, f, c) { el.addEventListener(k, f, c); (on.l = on.l || []).push(() => el.removeEventListener(k, f, c)); }
  let lebarLalu = ''; const ro = new ResizeObserver(() => { const l = $('papan').clientWidth, bd = badan(), k = l + '.' + (bd ? bd.clientHeight : 0); if (l && k !== lebarLalu) { lebarLalu = k; KISI = null; if (HASIL) gambar(); } }); ro.observe($('papan')); if (badan()) ro.observe(badan());
  const mo = new MutationObserver(() => { KISI = null; gayaTombol(); gambar(); }); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  /* ringkasan satu paragraf untuk disalin dan dibacakan */
  function ringkas(lisan) { const h = HASIL; if (!h || h.err) return h ? h.err : ''; const s = lisan ? [T[S.mode] + '.', ...h.big.map(([a, c, z]) => a + ' ' + c + (z === '°' ? '°' : z ? ' ' + String(z).replace(/, (\d{4})$/, '') : '') + '.'), ...(h.opsi && h.opsi.length > 1 ? [h.opsi[h.i][1]] : []), ...(S.cr === 'o' && BH.L.length ? [BH.L[0].lv === 2 ? T.bahaya + '.' : T.waspada + '.', ...BH.L.map(x => x.t)] : [h.awas])] : [T.judul + ' – ' + T[S.mode], ...h.big.map(([a, c, z]) => a + TD + c + (z === '°' ? '' : ' ') + z), ...h.info, ...(S.cr === 'o' && BH.L.length ? [(BH.L[0].lv === 2 ? T.bahaya : T.waspada) + TD + BH.L.map(x => x.t).join(' ')] : [h.awas])]; return s.filter(Boolean).join(lisan ? ' ' : '\n'); }
  function isi(x) { let n = 0; if (x.mode && MODE[x.mode]) { S.mode = x.mode; S.sl = 0; } if (x.cara) S.cr = x.cara === 'manual' ? 'm' : 'o'; if (x.lembar) S.lb = 'l'; for (const k in x.nilai || {}) if (k in CONTOH) { S[k] = JARAK.includes(k) && S.u === 'yd' ? bulat(angka(x.nilai[k]) * NM, 0) : x.nilai[k]; n++; if (/^(?:oc|os|wr|wk)$/.test(k)) { S.gps = false; gpsMati(); } if (/^t[brcs]$/.test(k)) S.arpa = ''; } if (n) S.contoh = false; siap = false; semua(); catat(!!n); return n; }
  semua(); catat(false);
  const app = {
    isi, ringkas, layar, bahasa: () => { if (!mati) semua(); }, get mode() { return S.mode; }, get cara() { return S.cr === 'm' ? 'manual' : 'otomatis'; }, get hasil() { return HASIL; }, get bahaya() { return BH.L; }, get contoh() { return S.contoh; }, get sibuk() { return !!G || S.cr === 'm' || !S.contoh; }, langkah: () => HASIL && !HASIL.err ? HASIL.st : [], bhs,
    _: { get S() { return S; }, get L() { return L; }, get DV() { return DV; }, get GB() { return GB; }, get JB() { return JB; }, get SG() { return SG; }, sgTitik, sgSisi, get ZM() { return ZM; }, ke: p => { const b = $('papan').getBoundingClientRect(), v = GB.v; return [b.left + (p[0] - v[0]) / v[2] * b.width, b.top + (p[1] - v[1]) / v[3] * b.height]; }, keX, alirkan, unduh, simpanKini },
    lepas() { if (mati) return; if (S.layar) { S.layar = false; host.classList.remove('besar'); if (rumah) { rumah.replaceWith(host); rumah = null; } } mati = true; clearInterval(detak); clearTimeout(BH.t); gpsMati(); if (simpanT) simpanKini(); ro.disconnect(); mo.disconnect(); (on.l || []).forEach(f => f()); if (raf) cancelAnimationFrame(raf); host.remove(); }
  };
  return app;
}
NK.pogPapan = { mount, MODE: Object.keys(MODE) };
})(globalThis.NK = globalThis.NK || {});
