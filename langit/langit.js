/* ID NAVY — langit/langit.js : Rasi Bintang.
   Kamera menampilkan langit, kompas memberi arah utara di awal, giroskop mengikuti gerakan ponsel, GPS dan jam menentukan letak bintang.
   Bila kamera menangkap cukup banyak bintang, titik cahayanya dicocokkan dengan katalog dan arah kompas dikoreksi sendiri.
   Tidak ada foto yang diambil dan tidak ada gambar yang dikirim. Katalog bintang ada di data.js dan rinci.js; hitungan astronomi memakai nav/astronomy.js dan nav/magnet.js yang sudah ada.
   Otak AI, pengenal ucapan, dan mesin suara tidak diubah. Cara memasang ulang: BACA.txt */
(function (NK) {
'use strict';
if (!NK.widgets || !NK.ui || !document.currentScript) return;
const SRC = document.currentScript.src, BASE = SRC.replace(/[^/]*$/, ''), VER = (SRC.match(/\?v=\w+/) || [''])[0], W = NK.widgets, h = (...a) => NK.ui.h(...a);
const D2R = Math.PI / 180, R2D = 180 / Math.PI, { sin, cos, atan2, asin, acos, abs, max, min, round, hypot, exp, tan, floor } = Math;
const n360 = d => (d % 360 + 360) % 360, n180 = d => n360(d + 180) - 180, jepit = (v, a, b) => max(a, min(b, v)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], kv = NK.kv || { get() {}, set() {} };
const btn = (t, fn, c) => h('button', { type: 'button', class: 'sg-b' + (c ? ' ' + c : ''), text: t, on: { click: fn } }), koma = (v, n) => v.toFixed(n).replace('.', ',').replace('-', '−');
const ARAH = ['utara', 'timur laut', 'timur', 'tenggara', 'selatan', 'barat daya', 'barat', 'barat laut'], arah = a => ARAH[round(n360(a) / 45) % 8], BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const NAV = new Set('Acamar,Achernar,Acrux,Adhara,Aldebaran,Alioth,Alkaid,Alnair,Alnilam,Alphard,Alphecca,Alpheratz,Altair,Ankaa,Antares,Arcturus,Atria,Avior,Bellatrix,Betelgeuse,Canopus,Capella,Deneb,Denebola,Diphda,Dubhe,Elnath,Eltanin,Enif,Fomalhaut,Gacrux,Gienah,Hadar,Hamal,Kaus Australis,Kochab,Markab,Menkar,Menkent,Miaplacidus,Mirfak,Nunki,Peacock,Pollux,Procyon,Rasalhague,Regulus,Rigel,Rigil Kentaurus,Sabik,Schedar,Shaula,Sirius,Spica,Suhail,Vega,Zubenelgenubi,Polaris'.split(','));
const TATA = [['Moon', 'Bulan', '#fff3cf', -12], ['Venus', 'Venus', '#fff8e6', -4], ['Jupiter', 'Jupiter', '#ffe9c7', -2.500], ['Mars', 'Mars', '#ff9a70', 0], ['Saturn', 'Saturnus', '#f3dfa6', .5], ['Mercury', 'Merkurius', '#e6e0d8', 0], ['Sun', 'Matahari', '#ffd34d', -26]];
const KHUSUS = [
  ['Pleiades', 'Bintang Kartika (Pleiades)', 56.750, 24.120, 'Tau', 'Gugus bintang muda. Enam atau tujuh bintangnya terlihat tanpa alat.', 1], ['Hyades', 'Hyades', 66.750, 16, 'Tau', 'Gugus berbentuk huruf V di kepala Taurus. Aldebaran tampak di dalamnya, tetapi jaraknya lebih dekat.'],
  ['LMC', 'Awan Magellan Besar', 80.890, -69.760, 'Dor', 'Galaksi kecil pengiring Bima Sakti. Tampak seperti gumpalan awan tipis di langit selatan.', 1], ['SMC', 'Awan Magellan Kecil', 13.190, -72.830, 'Tuc', 'Galaksi kecil pengiring Bima Sakti, lebih redup daripada Awan Magellan Besar.', 1],
  ['M42', 'Nebula Orion', 83.822, -5.391, 'Ori', 'Awan gas tempat bintang baru lahir, di bawah sabuk Orion. Jelas dengan teropong.'], ['NGC3372', 'Nebula Carina', 161.286, -59.868, 'Car', 'Awan gas besar di Carina. Terlihat sebagai kabut terang dari tempat gelap.'],
  ['IC2602', 'Pleiades Selatan', 160.740, -64.400, 'Car', 'Gugus bintang terang di antara Crux dan Carina.'], ['NGC4755', 'Kotak Perhiasan', 193.404, -60.356, 'Cru', 'Gugus kecil di dekat Mimosa. Indah dengan teropong.'], ['Kantong', 'Kantong Arang', 192.500, -62.500, 'Cru', 'Awan debu gelap yang menutupi cahaya Bima Sakti di sebelah Crux.'],
  ['wCen', 'Omega Centauri', 201.691, -47.477, 'Cen', 'Gugus bola paling terang di langit. Tanpa alat tampak seperti bintang kabur.'], ['47Tuc', '47 Tucanae', 6.021, -72.081, 'Tuc', 'Gugus bola terang di sebelah Awan Magellan Kecil.'],
  ['M7', 'Gugus Ptolemeus (M7)', 268.463, -34.793, 'Sco', 'Gugus bintang di dekat sengat Scorpius. Terlihat tanpa alat.'], ['M6', 'Gugus Kupu-kupu (M6)', 265.086, -32.254, 'Sco', 'Gugus bintang di dekat sengat Scorpius.'], ['M8', 'Nebula Laguna (M8)', 270.921, -24.380, 'Sgr', 'Awan gas di atas cerat teko Sagittarius.'],
  ['Pusat', 'Arah pusat Bima Sakti', 266.417, -29.008, 'Sgr', 'Bagian Bima Sakti paling lebar dan paling terang.'], ['M44', 'Praesepe (M44)', 130.092, 19.672, 'Cnc', 'Gugus bintang di tengah Cancer.'], ['M31', 'Galaksi Andromeda', 10.685, 41.268, 'And', 'Galaksi besar terdekat, sekitar 2,5 juta tahun cahaya. Benda terjauh yang mudah terlihat tanpa alat.'], ['Ganda', 'Gugus Ganda Perseus', 34.770, 57.135, 'Per', 'Dua gugus bintang yang berdampingan.']];

/* =============== bahan =============== */
let siap = null, B = null;                                                             // B: bintang dan garis rasi sebagai vektor satuan J2000
const vek = (ra, de) => { const c = cos(de * D2R); return [c * cos(ra * D2R), c * sin(ra * D2R), sin(de * D2R)]; };
const skrip = (f, k) => new Promise((ok, no) => { if (NK[k]) return ok(); const s = document.createElement('script'); s.src = BASE + f + VER; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('Data bintang belum tersimpan di perangkat. Sambungkan internet sekali, lalu buka lagi.')); }; document.head.append(s); });
const ttk = (ra, de) => ({ v: vek(ra, de), e: [0, 0, 0] }), rantai = s => { const o = []; for (let i = 0; i < s.length; i += 2) o.push(ttk(s[i] / 100, s[i + 1] / 100)); return o; };
function muat() {
  return siap || (siap = Promise.all([NK.anjungan.load(), skrip('data.js', 'langitData'), skrip('rinci.js', 'langitRinci').catch(() => {})]).then(() => {
    const L = NK.langitData, K = NK.langitRinci || { f: [], m: [] }, n = L.s.length / 4, st = []; for (let i = 0; i < n; i++) st.push({ v: vek(L.s[i * 4] / 1000, L.s[i * 4 + 1] / 1000), m: L.s[i * 4 + 2] / 10, w: L.s[i * 4 + 3], e: [0, 0, 0] });
    const dah = new Set(); for (const [i, nm, by, c] of L.n) { const kembar = nm && dah.has(nm); if (nm) dah.add(nm); Object.assign(st[i], { n: kembar ? '' : nm, by, c, nav: !kembar && NAV.has(nm) }); }      // urut dari paling terang: nama yang sama hanya dipakai bintang pertamanya
    for (const [i, ly, sp, mg] of K.f) Object.assign(st[i], { ly, sp, mg });
    const th = (Date.now() - 946728e6) / 315576e5 / 1000 / 3600 * D2R; for (let i = 0; i < K.m.length; i += 3) { const v = st[K.m[i]].v, c = hypot(v[0], v[1]) || 1e-9, E = [-v[1] / c, v[0] / c, 0], N = [-v[2] * v[0] / c, -v[2] * v[1] / c, c]; for (let j = 0; j < 3; j++) v[j] += (K.m[i + 1] * E[j] + K.m[i + 2] * N[j]) * th; }      // gerak sendiri bintang sejak tahun 2000
    const rasi = {}; for (const id in L.r) rasi[id] = { id, n: L.r[id][0], a: L.r[id][1], t: L.r[id][2] || '', g: (L.g[id] || []).map(rantai), bs: (L.b[id] || []).map(rantai), p: ttk(L.p[id][0] / 100, L.p[id][1] / 100), ra: L.p[id][0] / 100, bt: st.filter(s => s.c === id && (s.n || s.by)).slice(0, 8)};
    const terangi = Object.values(rasi).filter(c => c.bt[0] && c.bt[0].m < 2.300); for (const id in rasi) rasi[id].dkt = terangi.filter(c => c.id !== id).map(c => [dot(c.p.v, rasi[id].p.v), c.id]).sort((a, b) => b[0] - a[0]).slice(0, 2).map(x => x[1]);
    const lk = (n, f) => Array.from({ length: n + 1 }, (_, i) => ({ v: f(i / n * 2 * Math.PI), e: [0, 0, 0] })), ku = vek(192.859, 27.128), g1 = vek(282.859, 0), g2 = [ku[1] * g1[2] - ku[2] * g1[1], ku[2] * g1[0] - ku[0] * g1[2], ku[0] * g1[1] - ku[1] * g1[0]], ep = 23.4393 * D2R;      // bidang Bima Sakti dan ekliptika
    B = { st, rasi, dso: KHUSUS.map(([id, nm, ra, de, c, ket, ut]) => ({ id, n: nm, c, ket, ut, v: vek(ra, de), e: [0, 0, 0] })), sakti: lk(90, a => g1.map((q, j) => q * cos(a) + g2[j] * sin(a))), eklip: lk(90, a => [cos(a), sin(a) * cos(ep), sin(a) * sin(ep)]), tata: [], M: null }; return B;
  }).catch(e => { siap = null; throw e; }));
}
/* posisi pengamat: yang diisi manual di Navigasi Anjungan, lalu GPS, lalu yang terakhir tersimpan, lalu Jakarta (dengan pemberitahuan) */
let POS = null, cariPos = null, akar = null;                                              // akar: isi panel Navigasi Anjungan yang sedang terbuka
const urai = t => { const m = /^\s*(\d{1,3})\D+(\d{1,2}(?:[.,]\d+)?)\D*([NSEWUTB])\s*$/i.exec(t || ''); return m ? (+m[1] + m[2].replace(',', '.') / 60) * (/[SWB]/i.test(m[3]) ? -1 : 1) : null; };
function manual() {
  let la, lo, gps = true; const q = i => akar && akar.host && akar.host.isConnected && akar.getElementById(i);
  if (q('lat')) { la = q('lat').value; lo = q('lon').value; gps = q('gpsL').checked && !/^Putuskan/.test((q('ser') || {}).textContent || ''); } else try { const v = JSON.parse(localStorage.getItem('navjungan1')).v; la = v.lat; lo = v.lon; gps = v.gpsL !== false; } catch (_) {}
  if (gps) return null; const lat = urai(la), lon = urai(lo); return lat == null || lon == null || abs(lat) > 90 || abs(lon) > 180 ? null : { lat, lon, t: Date.now(), manual: true };
}
async function posisi() {
  const mn = manual(); if (mn) { if (!POS || POS.lat !== mn.lat || POS.lon !== mn.lon) hAt = 0; return (POS = mn); } if (POS && POS.manual) POS = null;
  if (POS && !POS.kira && !POS.lama && Date.now() - POS.t < 3e5) return POS;
  let lama = null; try { const p = JSON.parse(kv.get('idnavy.langit.pos') || 'null'); if (p && isFinite(p.lat) && isFinite(p.lon)) lama = p; } catch (_) {}
  cariPos = cariPos || Promise.race([NK.device.locate(), new Promise((_, no) => setTimeout(() => no(new Error('GPS')), 25000))]).then(p => { if (!(POS && POS.manual)) { POS = { lat: p.lat, lon: p.lon, t: Date.now() }; hAt = 0; } try { kv.set('idnavy.langit.pos', JSON.stringify({ lat: p.lat, lon: p.lon, t: Date.now() })); } catch (_) {} return POS; }).finally(() => { cariPos = null; });
  const gps = cariPos.catch(() => null), hasil = await Promise.race([gps, new Promise(r => setTimeout(() => r('lambat'), lama || POS ? 1500 : 6000))]);          // GPS yang lambat tidak menahan layar: pakai posisi terakhir dulu, GPS menyusul sendiri
  if (hasil && hasil !== 'lambat') return hasil; if (POS && !POS.kira) return POS;
  return (POS = lama ? { lat: lama.lat, lon: lama.lon, t: Date.now(), lama: true } : { lat: -6.200, lon: 106.820, t: Date.now(), kira: true });
}
const ketPos = () => !POS ? '' : POS.kira ? 'Posisi belum terbaca, sementara dihitung untuk Jakarta.' : POS.manual ? 'Posisi memakai isian di “Posisi dan waktu”.' : POS.lama ? 'Memakai posisi terakhir yang tersimpan. GPS masih dicari.' : 'Posisi dari GPS.';
/* arah tiap benda langit di atas pengamat, sumbu timur-utara-atas */
let hAt = 0;
const bias = e => { const n = hypot(e[0], e[1], e[2]) || 1, z = e[2] / n; if (z < -.02) { e[0] /= n; e[1] /= n; e[2] = z; return; } const a = asin(min(1, z)), g = a * R2D, r = a + 1.020 / tan((g + 10.3 / (g + 5.11)) * D2R) / 60 * D2R, k = cos(r) / (hypot(e[0], e[1]) || 1e-9); e[0] *= k; e[1] *= k; e[2] = sin(r); };      // pembiasan udara: benda di dekat cakrawala tampak sekitar setengah derajat lebih tinggi
function hitung(ms) {
  if (!B || !POS || abs(ms - hAt) < 900) return; hAt = ms; const A = Astronomy, t = new Date(ms), ob = new A.Observer(POS.lat, POS.lon, 0), r = A.Rotation_EQJ_HOR(t, ob).rot, M = [[-r[0][1], -r[1][1], -r[2][1]], [r[0][0], r[1][0], r[2][0]], [r[0][2], r[1][2], r[2][2]]];      // baris: timur, utara, atas
  const bu = A.HelioState('Earth', t), ab = [bu.vx, bu.vy, bu.vz].map(v => v / 173.14463), ah = M.map(b => dot(b, ab)); B.M = M; B.ab = ab;                                        // aberasi: arah tampak bergeser karena Bumi bergerak
  const p = o => { const v = o.v; o.e[0] = dot(M[0], v) + ah[0]; o.e[1] = dot(M[1], v) + ah[1]; o.e[2] = dot(M[2], v) + ah[2]; bias(o.e); }, p0 = o => { const v = o.v; o.e[0] = dot(M[0], v); o.e[1] = dot(M[1], v); o.e[2] = dot(M[2], v); bias(o.e); };
  B.st.forEach(p); B.dso.forEach(p); B.sakti.forEach(p0); B.eklip.forEach(p0); for (const id in B.rasi) { const c = B.rasi[id]; p(c.p); for (const s of c.g) s.forEach(p); if (id === B.batas) for (const s of c.bs) s.forEach(p); }
  B.tata = TATA.map(([b, nm, w, m]) => { const q = A.Equator(b, t, ob, false, true), o = { b, n: nm, w, m, au: q.dist, v: vek(q.ra * 15, q.dec), e: [0, 0, 0] }; try { if (b !== 'Sun' && b !== 'Moon') o.m = A.Illumination(b, t).mag; if (b === 'Moon') { o.fase = A.Illumination(b, t).phase_fraction; o.umur = A.MoonPhase(t); } } catch (_) {} p0(o); return o; });
}
/* Data almanak saat ini: GHA, SHA, dan deklinasi tampak dari pusat Bumi, seperti pada Almanak Nautika */
function almanak(o) {
  const A = Astronomy, t = new Date(), mt = A.MakeTime(t), a = B.ab || [0, 0, 0], v = o.b ? A.GeoVector(o.b, t, true) : new A.Vector(o.v[0] + a[0], o.v[1] + a[1], o.v[2] + a[2], mt), q = A.RotateVector(A.Rotation_EQJ_EQD(t), v), ra = n360(atan2(q.y, q.x) * R2D), de = atan2(q.z, hypot(q.x, q.y)) * R2D, g = n360(A.SiderealTime(t) * 15 - ra);
  return { sha: n360(-ra), de, gha: g, lha: n360(g + POS.lon), t };
}
const mnt = v => { let m = round(abs(v) * 600); return floor(m / 600) + '°' + koma(m % 600 / 10, 1).padStart(4, '0') + '′'; }, dek = v => mnt(v) + (v < 0 ? ' S' : ' N');
const altaz = e => ({ alt: asin(jepit(e[2], -1, 1)) * R2D, az: n360(atan2(e[0], e[1]) * R2D) }), jam = d => String(d.getHours()).padStart(2, '0') + '.' + String(d.getMinutes()).padStart(2, '0');
/* terbit, tertinggi, terbenam berikutnya untuk bintang (rumus sudut jam); planet dan Bulan memakai pencari di pustaka astronomi */
function waktu(o) {
  const A = Astronomy, t = new Date(), ob = new A.Observer(POS.lat, POS.lon, 0);
  if (o.b) { const f = d => { const x = A.SearchRiseSet(o.b, ob, d, t, 2); return x ? x.date : null; }; return { r: f(1), s: f(-1), t: A.SearchHourAngle(o.b, ob, 0, t).time.date }; }
  const q = A.RotateVector(A.Rotation_EQJ_EQD(t), new A.Vector(o.v[0], o.v[1], o.v[2], A.MakeTime(t))), ra = atan2(q.y, q.x) * R2D, de = asin(q.z) * R2D, L = POS.lat * D2R, H = n360(A.SiderealTime(t) * 15 + POS.lon - ra), k = 864e5 / 360.98565, c = (sin(-.5667 * D2R) - sin(L) * sin(de * D2R)) / (cos(L) * cos(de * D2R)), T = new Date(t.getTime() + n360(-H) * k);
  if (c < -1) return { selalu: true, t: T }; if (c > 1) return { tidak: true, t: T }; const H0 = acos(c) * R2D; return { r: new Date(t.getTime() + n360(-H0 - H) * k), s: new Date(t.getTime() + n360(H0 - H) * k), t: T };
}
const bulanBaik = ra => BLN[new Date(2026, 2, 21 + n360(ra - 135) / 360 * 365.25).getMonth()];                  // bulan saat rasi berada paling tinggi sekitar pukul 21.00
const gelap = () => { const s = B.tata.find(x => x.b === 'Sun'); return !s || altaz(s.e).alt < -6; };
const letak = e => { const p = altaz(e); return p.alt < 0 ? 'di bawah cakrawala' : 'di ' + arah(p.az) + ', tinggi ' + round(p.alt) + '°'; };
const cahaya = m => 'magnitudo ' + koma(m, 1), jauh = s => !s.ly ? '' : (s.ly >= 1000 ? 'sekitar ' + (round(s.ly / 100) / 10).toFixed(1).replace('.', ',') + ' ribu' : String(s.ly).replace('.', ',')) + ' tahun cahaya';
const KELAS = { O: 'Biru, sangat panas', B: 'Putih kebiruan, sangat panas', A: 'Putih, panas', F: 'Putih kekuningan', G: 'Kuning, seperti Matahari', K: 'Jingga, lebih dingin daripada Matahari', M: 'Kemerahan, paling dingin' }, warna = s => KELAS[(/[OBAFGKM]/.exec(s.sp || '') || [''])[0]] || '';
const sebut = s => s.n || (s.by ? s.by + ' ' + ((B.rasi[s.c] || {}).n || '') : 'Bintang tanpa nama'), rasiDi = v => { try { return Astronomy.Constellation(n360(atan2(v[1], v[0]) * R2D) / 15, asin(jepit(v[2], -1, 1)) * R2D).symbol; } catch (_) { return ''; } };
const faseBulan = u => u < 6 || u > 354 ? 'Bulan baru' : u < 84 ? 'Sabit awal' : u < 96 ? 'Paruh awal' : u < 174 ? 'Cembung awal' : u < 186 ? 'Purnama' : u < 264 ? 'Cembung akhir' : u < 276 ? 'Paruh akhir' : 'Sabit akhir';

/* =============== gaya =============== */
document.head.append(h('style', { id: 'langit-gaya', text: `
.lg{position:fixed;inset:0;z-index:900;background:#01030a;color:#fff;overflow:hidden;font-size:16px;line-height:1.35;user-select:none;-webkit-user-select:none;touch-action:none;--line2:rgba(255,255,255,.4);--text:#fff;--muted:#c4d6e0;--line:rgba(255,255,255,.18);--surface2:rgba(8,20,32,.94);--sheet:#071420}
.lg video,.lg canvas{position:absolute;inset:0;width:100%;height:100%}.lg video{object-fit:cover}
.lg button{font:inherit;color:inherit;cursor:pointer}
.lg .mr{position:absolute;inset:0;background:#f00;mix-blend-mode:multiply;pointer-events:none;z-index:5;display:none}.lg.merah .mr{display:block}
.lg header{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top) + 10px) 14px 26px;background:linear-gradient(rgba(0,4,12,.82),transparent)}.lg header div{min-width:0}.lg header b{display:block;font-size:18px}.lg header small{display:block;font-size:14px;color:var(--muted)}
.lg .sg-b{min-height:46px;background:rgba(6,18,30,.72);padding:0 13px}.lg .sg-b.pri{background:color-mix(in srgb,var(--a1) 42%,#04101a);border-color:var(--a1)}.lg .sg-b[aria-pressed=true]{background:color-mix(in srgb,var(--a1) 40%,#04101a)}
.lg header .sg-b{margin-left:auto;flex:none}
.lg footer{position:absolute;left:0;right:0;bottom:0;padding:34px 14px calc(env(safe-area-inset-bottom) + 12px);background:linear-gradient(transparent,rgba(0,4,12,.88) 34%);display:grid;gap:10px;justify-items:center}.lg footer>*{width:100%;max-width:620px}
.lg .kt{min-height:4.100em;text-align:center;text-shadow:0 0 6px #000}.lg .kt b{display:block;font-size:21px;line-height:1.25}.lg .kt span{display:block}.lg .kt small{display:block;font-size:14.500px;color:var(--muted)}
.lg .tb{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:8px}.lg .tb .sg-b{padding:0 5px}
.lg .aj{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);width:min(88vw,430px);padding:20px 18px;text-align:center;background:rgba(3,12,22,.93);border:1px solid var(--line2);border-radius:4px;display:grid;gap:12px;touch-action:auto}.lg .aj b{font-size:20px;line-height:1.3}.lg .aj p{margin:0;color:var(--muted)}.lg .aj progress{width:100%;height:8px;accent-color:var(--a1)}
.lg .lb{position:absolute;inset:0;z-index:3;background:#01060e;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;padding:calc(env(safe-area-inset-top) + 12px) 16px calc(env(safe-area-inset-bottom) + 20px)}.lg .lb>div{max-width:620px;margin:0 auto}
.lg-pl{display:flex;align-items:center;gap:13px;min-height:58px;padding:7px 2px;border-bottom:1px solid var(--line);cursor:pointer}.lg-pl small{display:block;color:var(--muted);font-size:14px}
.lg-bt{grid-template-columns:1fr auto;color:inherit;font:inherit}.lg-bt small{display:block;color:var(--muted);font-size:14px}
.lg-j{margin:4px 0 2px;font-size:21px;font-weight:600;line-height:1.25}.lg-j small{display:block;font-size:15px;font-weight:400;color:var(--muted)}
.lg-hp{display:inline-block;width:52px;height:92px;margin:2px auto;border:2.500px solid var(--a1);border-radius:9px;animation:lgdatar 2.600s ease-in-out infinite}@keyframes lgdatar{0%,20%{transform:perspective(260px) rotateX(0)}55%,100%{transform:perspective(260px) rotateX(68deg)}}
@media(orientation:landscape) and (max-height:520px){.lg .kt{min-height:0}.lg footer{grid-template-columns:1fr auto;align-items:end;gap:14px;padding-top:20px}.lg footer>*{max-width:none}.lg .kt{text-align:left}}
@media(prefers-reduced-motion:reduce){.lg-hp{animation:none;transform:perspective(260px) rotateX(60deg)}}` }));

/* =============== rincian satu rasi =============== */
function rincian(id, tunjuk, keBenda) {
  const c = B.rasi[id], ut = c.bt[0], f = h('div', { class: 'sg' }), w = ut ? waktu(ut) : null, baris = []; keBenda = keBenda || (o => { const q = f.parentNode; if (q) { q.replaceChildren(h('div', { class: 'sg-br' }, btn('Kembali ke ' + c.n, () => q.replaceChildren(f))), rincianBenda(o, tunjuk && (() => tunjuk(o.n || id)))); } });
  if (c.jml == null) { c.jml = 0; for (const s of B.st) if (s.c === id || (!s.c && dot(s.v, c.p.v) > .55 && rasiDi(s.v) === id)) c.jml++; }
  baris.push(['Sekarang', letak(c.p.e)]);
  if (w) baris.push(['Terbit dan terbenam', w.selalu ? 'Tidak pernah terbenam di posisi ini' : w.tidak ? 'Tidak pernah terbit di posisi ini' : 'Terbit ' + jam(w.r) + ', terbenam ' + jam(w.s)], ...(w.tidak ? [] : [['Paling tinggi', jam(w.t)]]));
  baris.push(['Bulan terbaik', bulanBaik(c.ra) + ', sekitar pukul 21.00'], ['Letak', 'Dekat ' + c.dkt.map(i => B.rasi[i].n).join(' dan ')], ['Bintang', c.jml + ' yang bisa dilihat mata di tempat gelap']); const dl = B.dso.filter(o => o.c === id);
  f.append(h('p', { class: 'lg-j' }, c.n, h('small', { text: c.a })), ...(c.t ? [h('p', { text: c.t })] : []), h('div', { class: 'sg-tb' }, h('table', null, h('tbody', null, baris.map(r => h('tr', null, r.map(x => h('td', { text: x }))))))));
  if (c.bt.length) f.append(h('h3', { class: 'sg-g', text: 'Bintang utama' }), h('div', null, c.bt.map(s => { const p = altaz(s.e); return h('button', { type: 'button', class: 'sg-bn lg-bt', on: { click: () => keBenda(s) } }, h('span', null, sebut(s) + (s.nav ? ' ★' : ''), h('small', { text: [cahaya(s.m), jauh(s)].filter(Boolean).join(', ') })), h('span', { style: 'text-align:right' }, p.alt < 0 ? 'terbenam' : koma(p.az, 1) + '°', h('small', { text: p.alt < 0 ? '' : 'tinggi ' + koma(p.alt, 1) + '°' }))); })), h('p', { class: 'sg-kaki', style: 'margin:8px 0', text: '★ bintang navigasi. Ketuk bintang untuk jarak, warna, dan data almanaknya. Azimut terhadap utara sejati. Angka magnitudo yang lebih kecil berarti lebih terang.' }));
  if (dl.length) f.append(h('h3', { class: 'sg-g', text: 'Gugus, nebula, dan galaksi' }), ...dl.map(o => h('p', { style: 'margin:6px 0' }, h('b', { text: o.n + '. ' }), o.ket)));
  if (tunjuk) f.append(h('div', { class: 'sg-br' }, btn('Tunjukkan di langit', () => tunjuk(id), 'pri lebar'))); return f;
}
/* rincian satu bintang, planet, Bulan, atau gugus; dengan data almanak untuk perwira navigasi */
function rincianBenda(o, tunjuk) {
  const p = altaz(o.e), a = almanak(o), r = [], rs = B.rasi[o.c || rasiDi(o.v)] || { n: '' }, judul = o.b || o.ket ? o.n : sebut(o); let w = null; try { w = waktu(o); } catch (_) {}
  r.push(['Sekarang', p.alt < 0 ? 'di bawah cakrawala' : arah(p.az) + ', tinggi ' + koma(p.alt, 1) + '°, azimut ' + koma(p.az, 1) + '°'], ['Rasi', rs.n]); if (o.m != null && o.b !== 'Moon' && o.b !== 'Sun') r.push(['Terang', 'magnitudo ' + koma(o.mg != null ? o.mg : o.m, 2) + (o.m < 1 ? ', sangat terang' : o.m < 2.500 ? ', terang' : o.m < 4 ? ', sedang' : ', redup')]);
  if (o.ly) r.push(['Jarak', jauh(o)]); if (warna(o)) r.push(['Warna', warna(o) + (o.sp ? ' (kelas ' + o.sp.replace(/\.+$/, '') + ')' : '')]); if (o.b === 'Moon') r.push(['Fase', faseBulan(o.umur) + ', terlihat ' + round(o.fase * 100) + '%']); if (o.au) r.push(['Jarak', o.b === 'Moon' ? round(o.au * 149597.8707) + ' ribu km' : round(o.au * 149.5979) + ' juta km']);
  if (w) r.push(...(w.selalu ? [['Terbenam', 'tidak pernah di posisi ini']] : w.tidak ? [['Terbit', 'tidak pernah di posisi ini']] : [['Terbit', w.r ? jam(w.r) : '–'], ['Terbenam', w.s ? jam(w.s) : '–']]), ...(w.tidak || !w.t ? [] : [['Paling tinggi', jam(w.t)]]));
  const u = a.t.toISOString().slice(11, 19).replace(/:/g, '.'), tabel = b => h('div', { class: 'sg-tb' }, h('table', null, h('tbody', null, b.map(q => h('tr', null, q.map(x => h('td', { text: x })))))));
  return h('div', { class: 'sg' }, h('p', { class: 'lg-j' }, judul, h('small', { text: o.b === 'Moon' ? 'Satelit Bumi' : o.b === 'Sun' ? 'Bintang terdekat. Jangan menatapnya langsung.' : o.b ? 'Planet' : o.ket ? 'Di ' + rs.n : (o.nav ? 'Bintang navigasi di ' : 'Bintang di ') + rs.n })), ...(o.ket ? [h('p', { text: o.ket })] : []), tabel(r), h('h3', { class: 'sg-g', text: 'Data almanak, UT ' + u }), tabel([...(o.b ? [] : [['SHA', mnt(a.sha)]]), ['Deklinasi', dek(a.de)], ['GHA', mnt(a.gha)], ['LHA', mnt(a.lha)]]), h('p', { class: 'sg-kaki', style: 'margin:6px 0', text: 'Tinggi sudah termasuk pembiasan udara. Azimut terhadap utara sejati.' }), ...(tunjuk ? [h('div', { class: 'sg-br' }, btn('Tunjukkan di langit', () => tunjuk(o), 'pri lebar'))] : []));
}

/* =============== layar langit =============== */
let G = null;
/* matriks perangkat ke dunia menurut W3C (Z-X'-Y''): kolomnya sumbu x, y, z ponsel */
const matriks = (a, b, g) => { a *= D2R; b *= D2R; g *= D2R; const ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b), cg = cos(g), sg = sin(g); return [ca * cg - sa * sb * sg, -cb * sa, cg * sa * sb + ca * sg, cg * sa + ca * sb * sg, ca * cb, sa * sg - ca * cg * sb, -cb * sg, sb, cb * cg]; };
/* sumbu kamera (kanan, atas, depan) dalam sumbu timur-utara-atas. th: putaran layar, off: koreksi arah, del: koreksi tinggi */
function poros(R, th, off, del) {
  const ct = cos(th), s = sin(th), co = cos(off * D2R), so = sin(off * D2R), pt = v => [v[0] * co + v[1] * so, v[1] * co - v[0] * so, v[2]], kn = pt([R[0] * ct - R[1] * s, R[3] * ct - R[4] * s, R[6] * ct - R[7] * s]), at = pt([R[0] * s + R[1] * ct, R[3] * s + R[4] * ct, R[6] * s + R[7] * ct]), dp = pt([-R[2], -R[5], -R[8]]), cd = cos(del * D2R), sd = sin(del * D2R);
  return [kn, at.map((v, i) => v * cd - dp[i] * sd), dp.map((v, i) => v * cd + at[i] * sd)];
}
const kePx = (C, e, f) => { const z = dot(C[2], e); return z < .1 ? null : [f * dot(C[0], e) / z, -f * dot(C[1], e) / z]; }, keArah = (C, x, y, f) => { const n = hypot(x, y, f); return [0, 1, 2].map(i => (C[0][i] * x - C[1][i] * y + C[2][i] * f) / n); };

/* =============== kamera sebagai sensor ===============
   temukan(): titik cahaya di gambar kamera. cocokkan(): mencari koreksi arah (kiri-kanan, naik-turun, besar gambar) yang membuat bintang katalog jatuh tepat di titik-titik itu.
   Syaratnya ketat, sebab lampu kapal dan lampu pantai juga berupa titik: sedikitnya 4 benda harus cocok serentak, dengan selisih rata-rata di bawah seperempat derajat. */
function temukan(L, w, t) {
  const U = 32, nx = Math.ceil(w / U), ny = Math.ceil(t / U), rt = new Float32Array(nx * ny), sd = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let m = 0, q = 1e9; for (let k = 0; k < 3; k++) { let n = 0, a = 0, b = 0; const bt = m + 2.500 * q; for (let y = j * U; y < min(t, j * U + U); y += 2) for (let x = i * U; x < min(w, i * U + U); x += 2) { const v = L[y * w + x]; if (k && v > bt) continue; n++; a += v; b += v * v; } if (!n) break; m = a / n; q = Math.sqrt(max(.04, b / n - m * m)); } rt[j * nx + i] = m; sd[j * nx + i] = q; }
  const o = [], dl = (x, y) => { const k = floor(y / U) * nx + floor(x / U); return L[y * w + x] - rt[k]; }, sudah = new Uint8Array(w * t);
  for (let y = 5; y < t - 5; y++) for (let x = 5; x < w - 5; x++) {
    const i = y * w + x, k = floor(y / U) * nx + floor(x / U), v = L[i] - rt[k]; if (v < max(5, 5.500 * sd[k]) || sudah[i]) continue; const c = L[i];
    if (c < L[i - 1] || c < L[i + 1] || c < L[i - w] || c < L[i + w] || c < L[i - w - 1] || c < L[i - w + 1] || c < L[i + w - 1] || c < L[i + w + 1]) continue;
    if (dl(x - 1, y) + dl(x + 1, y) + dl(x, y - 1) + dl(x, y + 1) < .35 * v) continue;                                 // satu piksel panas, bukan bintang
    if (v > 25 && (dl(x - 4, y) > .5 * v || dl(x + 4, y) > .5 * v || dl(x, y - 4) > .5 * v || dl(x, y + 4) > .5 * v)) {      // besar: Bulan atau lampu dekat
      const tp = [i]; sudah[i] = 1; let a = 0, b = 0, n = 0, luber = false; while (tp.length) { const q = tp.pop(), qx = q % w, qy = floor(q / w); a += qx; b += qy; if (++n > 9000) { luber = true; break; } if (qx < 1 || qy < 1 || qx > w - 2 || qy > t - 2) { luber = true; continue; } for (const r of [q - 1, q + 1, q - w, q + w]) if (!sudah[r] && L[r] - rt[k] > .5 * v) { sudah[r] = 1; tp.push(r); } }
      if (!luber) o.push({ x: a / n, y: b / n, f: v * n, a: n }); continue;
    }
    let a = 0, b = 0, n = 0; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const q = max(0, dl(x + dx, y + dy) - sd[k]); a += q * dx; b += q * dy; n += q; } if (n > 0) o.push({ x: x + a / n, y: y + b / n, f: n, a: 1 });
    if (o.length > 900) return [];
  }
  o.sort((a, b) => b.f - a.f); const h2 = []; for (const q of o) if (!h2.some(r => hypot(r.x - q.x, r.y - q.y) < 9 + Math.sqrt(r.a))) h2.push(q); return h2.length > 160 ? [] : h2;      // terlalu banyak titik: ini pemandangan ramai, bukan langit
}
function cocokkan(D, K, langit, batas) {                                                // D: titik {x, y} dari tengah gambar; K: {R, th, off, del, f, w, t}; langit: [{e, m, n}]; batas: penyimpangan arah terbesar yang masuk akal
  const P = langit.filter(o => o.e[2] > .05).sort((a, b) => a.m - b.m), titik = D.slice(0, 14); if (titik.length < 4) return null; const C0 = poros(K.R, K.th, K.off, K.del), dekat = P.filter(o => dot(o.e, C0[2]) > cos((batas + 42) * D2R)).slice(0, 40);
  const nilai = (C, f, tol) => { const tl = f * tan(tol * D2R), ps = [], pakai = new Set(); let lihat = 0, hilang = 0; for (const o of dekat) { const p = kePx(C, o.e, f); if (!p || abs(p[0]) > K.w / 2 - 6 || abs(p[1]) > K.t / 2 - 6) continue; if (++lihat > 14) break; let bj = tl, bd = -1; for (let i = 0; i < titik.length; i++) { const d = hypot(titik[i].x - p[0], titik[i].y - p[1]); if (d < bj && !pakai.has(i)) { bj = d; bd = i; } } if (bd >= 0) { pakai.add(bd); ps.push({ o, d: titik[bd], j: bj }); } else if (o.m < 1.200) hilang++; } return { ps, hilang, lihat, s: ps.length - .6 * hilang - ps.reduce((a, q) => a + q.j, 0) / tl * .25 }; };
  let T = null; const calon = dekat.slice(0, 14);
  for (const sk of [1, .94, 1.060, .88, 1.120]) { const f = K.f * sk; for (const o of calon) { const ao = altaz(o.e); if (ao.alt > 82) continue; for (const d of titik) { let a = 0, b = 0, ok = true; for (let k = 0; k < 3; k++) { const q = altaz(keArah(poros(K.R, K.th, K.off + a, K.del + b), d.x, d.y, f)); a += n180(ao.az - q.az); b += ao.alt - q.alt; if (abs(a) > batas || abs(b) > 6) { ok = false; break; } } if (!ok) continue; const C = poros(K.R, K.th, K.off + a, K.del + b), n = nilai(C, f, .8); if (n.ps.length >= 4 && (!T || n.s > T.s)) T = { s: n.s, a, b, l: Math.log(sk) }; } } }
  if (!T) return null; let { a, b, l } = T, N = null;
  for (let it = 0; it < 7; it++) {                                                       // haluskan dengan kuadrat terkecil: arah, tinggi, besar gambar
    const F = (a, b, l) => [poros(K.R, K.th, K.off + a, K.del + b), K.f * exp(l)], [C, f] = F(a, b, l); N = nilai(C, f, it < 3 ? .8 : .4); if (N.ps.length < 4) return null; if (it === 6) break;
    const H = [[1e-6, 0, 0], [0, 1e-6, 0], [0, 0, 1e-6]], V = [0, 0, 0], Fa = F(a + .02, b, l), Fb = F(a, b + .02, l), Fl = F(a, b, l + .002);
    for (const q of N.ps) { const p = kePx(C, q.o.e, f), pa = kePx(Fa[0], q.o.e, Fa[1]), pb = kePx(Fb[0], q.o.e, Fb[1]), pl = kePx(Fl[0], q.o.e, Fl[1]); if (!pa || !pb || !pl) continue; for (let c = 0; c < 2; c++) { const J = [(pa[c] - p[c]) / .02, (pb[c] - p[c]) / .02, (pl[c] - p[c]) / .002], r = (c ? q.d.y : q.d.x) - p[c]; for (let i = 0; i < 3; i++) { V[i] += J[i] * r; for (let j = 0; j < 3; j++) H[i][j] += J[i] * J[j]; } } }
    H[2][2] += (K.f * .05) ** 2 * .02; const d3 = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]), D0 = d3(H); if (!(abs(D0) > 1e-9)) return null; const x3 = [0, 1, 2].map(k => d3(H.map((r, i) => r.map((v, j) => j === k ? V[i] : v))) / D0); a += x3[0]; b += x3[1]; l += x3[2];
  }
  const f = K.f * exp(l), rms = Math.sqrt(N.ps.reduce((s, q) => s + q.j * q.j, 0) / N.ps.length) / f * R2D, redup = max(...N.ps.map(q => q.o.m)); let ada = 0, C = poros(K.R, K.th, K.off + a, K.del + b); for (const o of dekat) { const p = kePx(C, o.e, f); if (p && o.m <= redup && abs(p[0]) < K.w / 2 - 6 && abs(p[1]) < K.t / 2 - 6) ada++; }
  if (abs(a) > batas || abs(b) > 6 || abs(l) > .22 || rms > .25 || N.hilang > 1 || N.ps.length < max(4, .55 * ada) || (abs(a) > 15 && N.ps.length < 5)) return null;
  return { off: n360(K.off + a), del: K.del + b, sk: exp(l), n: N.ps.length, rms, nama: N.ps.map(q => q.o) };
}
const azSumbu = (R, y) => y ? atan2(R[1], R[4]) * R2D : atan2(-R[2], -R[5]) * R2D, datarSumbu = (R, y) => y ? hypot(R[1], R[4]) : hypot(R[2], R[5]);      // y: sumbu atas ponsel; selain itu: arah kamera belakang
/* kamera laptop menghadap ke pemakainya, bukan ke langit: di laptop langit digambar tanpa kamera, mengikuti kompas dan giroskop laptop (atau digeser dengan jari/tetikus bila tidak ada) */
const LAPTOP = !/iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '') && !(navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent || ''));
function buka(o) {
  o = o || {}; if (G) { if (o.cari) G.cari(o.cari); return G; } if (NK.narasi && NK.narasi.henti) NK.narasi.henti();
  const F = h('div', { class: 'lg', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Rasi Bintang', tabindex: '-1', style: 'outline:0' }), vd = h('video', { muted: true, playsinline: true, autoplay: true }), cv = h('canvas'), x = cv.getContext('2d'), ket = h('div', { class: 'kt', 'aria-live': 'off' }), st = h('small', { text: 'Menyiapkan…' }), tb = h('div', { class: 'tb' });
  vd.muted = true; vd.setAttribute('playsinline', ''); vd.hidden = true;
  const S = { sensor: false, R: null, H: null, off: null, delta: 0, kunci: false, n: 0, tCal: 0, absR: null, tRel: 0, tAbs: 0, acc: null, dek: 0, az: 180, alt: 35, fov: +kv.get('idnavy.langit.fov') || 66, cari: null, merah: kv.get('idnavy.langit.merah') === '1', aliran: null, tutup: false, tengah: null, tahap: '', pilih: null, cocok: null, duga: null, buf: [], titik: null, lap: Object.assign({ batas: true, sakti: true, bantu: false, redup: true, kabur: true }, (() => { try { return JSON.parse(kv.get('idnavy.langit.lapis') || '{}'); } catch (_) { return {}; } })()) };
  let raf = 0, lalu = 0, aj = null, lb = null, tKet = 0, W0 = 0, H0 = 0, Fk = 500, C = null, wake = null;
  const app = document.getElementById('app');
  /* --- arah ponsel --- */
  const umpan = (off, cepat) => { if (S.kunci || !isFinite(off)) return; const t = performance.now();
    if (S.tahap === 'datar') { S.buf.push([t, off]); while (S.buf.length && t - S.buf[0][0] > 1700) S.buf.shift(); let a = 0, b = 0; for (const q of S.buf) { a += sin(q[1] * D2R); b += cos(q[1] * D2R); } const n = S.buf.length; S.off = n360(atan2(a, b) * R2D); S.sebar = Math.sqrt(max(0, -2 * Math.log(max(1e-9, hypot(a, b) / n)))) * R2D; S.n = n; S.tCal = S.tU = t; return; }      // rata-rata 1,7 detik, bukan satu bacaan
    if (S.off == null) { S.off = n360(off); S.tCal = t; S.n = 1; return; } const d = n180(off - S.off), dt = min(.2, (t - (S.tU || t)) / 1000); S.tU = t; S.n++; S.off = n360(S.off + d * (1 - exp(-dt / (t - S.tCal < 2500 ? .35 : cepat ? 3 : 6)))); };
  const evRel = e => {
    if (e.alpha == null && e.beta == null) return; const R = matriks(e.alpha || 0, e.beta || 0, e.gamma || 0), t = performance.now(), ios = e.webkitCompassHeading != null && isFinite(e.webkitCompassHeading);
    if (e.absolute && !ios) { evAbs(e); return; } S.H = R; S.tRel = t; S.sensor = true;
    if (ios) { const ac = e.webkitCompassAccuracy; S.acc = ac; if (ac >= 0 && abs(e.beta) < 50 && abs(e.gamma) < 40) { S.datar = t; S.tKom = t; umpan(e.webkitCompassHeading + S.dek - azSumbu(R, true)); } }      // haluan iPhone hanya dipakai saat ponsel mendatar; sesudah diangkat, giroskop yang melanjutkan
  };
  const evAbs = e => {
    if (e.alpha == null) return; const R = matriks(e.alpha, e.beta || 0, e.gamma || 0), t = performance.now(); S.tAbs = t; S.sensor = true;
    if (S.H && t - S.tRel < 400) { const y = datarSumbu(R, true) > datarSumbu(R, false); umpan(azSumbu(R, y) + S.dek - azSumbu(S.H, y), true); }
    else { S.H = R; if (!S.kunci) { S.off = S.dek; S.n = 99; } }
  };
  const abs2 = 'ondeviceorientationabsolute' in window;
  async function nyala(kam) {                                                              // dipanggil dari ketukan: iPhone hanya memberi izin gerak lewat ketukan
    ajak(null); st.textContent = 'Menyiapkan…'; const O = window.DeviceOrientationEvent; let sensor = true;
    if (O && typeof O.requestPermission === 'function') { try { sensor = (await O.requestPermission()) === 'granted'; } catch (_) { sensor = false; } if (!sensor) S.tolak = 'Izin gerak dan orientasi ditolak. Tutup lalu buka lagi aplikasinya, kemudian izinkan.'; }
    if (S.tutup) return; if (O) { addEventListener('deviceorientation', evRel); if (abs2) addEventListener('deviceorientationabsolute', evAbs); }      // yang menentukan adalah datanya datang atau tidak, bukan jawaban izinnya saja
    if (kam) { try { const a = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 }, resizeMode: { ideal: 'none' } }, audio: false }); if (S.tutup) { a.getTracks().forEach(t => t.stop()); return; } S.aliran = a; vd.srcObject = a; vd.hidden = false; const p = vd.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { S.kamTolak = e && e.name === 'NotAllowedError' ? 'Izin kamera ditolak, jadi langit digambar tanpa kamera.' : 'Kamera tidak bisa dibuka, jadi langit digambar tanpa kamera.'; NK.ui.toast && NK.ui.toast(S.kamTolak, { kind: 'warn' }); } }
    try { wake = await navigator.wakeLock.request('screen'); } catch (_) {}
    const t0 = performance.now(); while (O && !S.sensor && performance.now() - t0 < 1800 && !S.tutup) await new Promise(r => setTimeout(r, 60)); if (S.tutup) return;
    if (!S.sensor) { S.tahap = 'peta'; ajakPeta(); } else if (S.off == null || S.n < 10) datarkan(); else mulai(); tombol(); status();
  }
  const mulai = () => { S.tahap = 'jalan'; ajak(null); status(); if (o.cari) { cari(o.cari); o.cari = null; } };
  /* iPhone: haluan kompas hanya bisa dipercaya saat ponsel mendatar. Satu langkah singkat, lalu giroskop memegang arah itu. */
  function datarkan() {
    S.tahap = 'datar'; S.buf = []; const pr = h('progress', { max: '1', value: '0' }), p = h('p', { text: 'Jauhkan dari besi dan magnet bila bisa. Cukup 2 detik.' }); ajak([h('i', { class: 'lg-hp' }), h('b', { text: LAPTOP ? 'Tahan laptop diam sebentar' : 'Pegang ponsel mendatar' }), p, pr, btn('Lewati, saya paskan sendiri', () => { if (S.off == null) S.off = 0; S.kunci = true; mulai(); paskan(); })]);
    let mul = 0; const iv = setInterval(() => { if (S.tutup || S.tahap !== 'datar') { clearInterval(iv); return; } const t = performance.now(), ok = S.off != null && S.n > 5 && (S.datar ? t - S.datar < 300 : true) && !(S.sebar > 9); if (!ok) mul = 0; else if (!mul) mul = t; pr.value = mul ? min(1, (t - mul) / 1800) : 0; p.textContent = S.acc != null && (S.acc < 0 || S.acc > 25) ? 'Kompas belum stabil. Gerakkan ponsel membentuk angka 8, lalu pegang mendatar.' : 'Jauhkan dari besi dan magnet bila bisa. Cukup 2 detik.'; if (mul && t - mul >= 1800) { clearInterval(iv); try { navigator.vibrate && navigator.vibrate(60); } catch (_) {} ajak([h('b', { text: 'Sekarang angkat ke langit' }), h('p', { text: 'Bila letaknya belum pas, geser layar atau ketuk Paskan.' })]); S.tahap = 'jalan'; status(); setTimeout(() => { if (S.tahap === 'jalan') mulai(); }, 2300); } }, 60);
  }
  const ajakPeta = () => { ajak(null); if (S.tolak) NK.ui.toast && NK.ui.toast(S.tolak, { kind: 'warn' }); if (o.cari) { cari(o.cari); o.cari = null; } };
  function ajak(isi) { if (aj) { aj.remove(); aj = null; } if (isi) { aj = h('div', { class: 'aj' }, isi); F.append(aj); } }
  function status() {
    const k = POS && POS.kira ? 'Posisi belum terbaca, dihitung untuk Jakarta' : POS && POS.manual ? 'Posisi diisi manual' : POS && POS.lama ? 'Memakai posisi terakhir yang tersimpan' : '';
    st.textContent = [S.tahap === 'peta' ? 'Geser layar untuk melihat sekeliling' : S.cocok ? 'Dicocokkan dengan ' + S.cocok.n + ' bintang di kamera' : S.kunci ? 'Arah sudah dipaskan' : S.off != null ? 'Arah dari kompas' + (S.acc > 0 ? ' ±' + round(max(S.acc, S.sebar || 0)) + '°' : '') : 'Menunggu kompas', k].filter(Boolean).join('. ');
  }
  /* --- sumbu kamera: kanan, atas, depan, dalam sumbu timur-utara-atas --- */
  const putar = () => ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * D2R;
  function sumbu(dt) {
    if (S.tahap !== 'peta' && S.H && S.off != null) {
      if (!S.R) S.R = S.H.slice(); else { const k = 1 - exp(-dt / .045); let R = S.R.map((v, i) => v + (S.H[i] - v) * k), a = hypot(R[0], R[3], R[6]) || 1; const X = [R[0] / a, R[3] / a, R[6] / a], q = X[0] * R[1] + X[1] * R[4] + X[2] * R[7], Y = [R[1] - q * X[0], R[4] - q * X[1], R[7] - q * X[2]]; a = hypot(...Y) || 1; Y[0] /= a; Y[1] /= a; Y[2] /= a; const Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]]; S.R = a < .2 ? S.H.slice() : [X[0], Y[0], Z[0], X[1], Y[1], Z[1], X[2], Y[2], Z[2]]; }
      return poros(S.R, putar(), S.off, S.delta);
    }
    const a = S.az * D2R, b = S.alt * D2R; return [[cos(a), -sin(a), 0], [-sin(a) * sin(b), -cos(a) * sin(b), cos(b)], [sin(a) * cos(b), cos(a) * cos(b), sin(b)]];
  }
  function ukur() { const d = min(2, devicePixelRatio || 1), w = F.clientWidth, g = F.clientHeight; if (w !== W0 || g !== H0 || cv.width !== round(w * d)) { W0 = w; H0 = g; cv.width = round(w * d); cv.height = round(g * d); } x.setTransform(d, 0, 0, d, 0, 0); const vw = vd.videoWidth, vh = vd.videoHeight; Fk = (vw && !vd.hidden ? max(vw, vh) * max(w / vw, g / vh) : max(w, g)) / 2 / tan(S.fov * D2R / 2); }
  const pr = e => { const z = dot(C[2], e); return z < .12 ? null : [W0 / 2 + Fk * dot(C[0], e) / z, H0 / 2 - Fk * dot(C[1], e) / z]; }, dalam = (p, m) => p && p[0] > -m && p[0] < W0 + m && p[1] > -m && p[1] < H0 + m;
  /* --- kamera sebagai sensor: 5 gambar berurutan ditumpuk (digeser menurut giroskop) supaya bintang redup muncul di atas derau --- */
  const kc = h('canvas'), kx = kc.getContext('2d', { willReadFrequently: true }); let bu = null, tAm = 0, gagal = 0, tTouch = 0;
  function amati(n) {
    if (vd.hidden || !vd.videoWidth || S.tahap !== 'jalan' || !S.R || S.off == null || lb || jr.size) { bu = null; return; } if (!bu && (n < tAm || !(gelap() || S.paskan))) return;
    const vw = vd.videoWidth, vh = vd.videoHeight, q = min(1, 960 / max(vw, vh)), w = round(vw * q), t = round(vh * q), f = max(w, t) / 2 / tan(S.fov * D2R / 2);
    if (!bu) { if (kc.width !== w || kc.height !== t) { kc.width = w; kc.height = t; } bu = { n: 0, ct: -1, w, t, L: new Float32Array(w * t), K: { R: S.R.slice(), th: putar(), off: S.off, del: S.delta, f, w, t }, C: C.map(v => v.slice()) }; }
    if (bu.w !== w || bu.t !== t || dot(bu.C[2], C[2]) < cos(2.200 * D2R) || bu.K.off !== S.off && abs(n180(bu.K.off - S.off)) > .3) { bu = null; tAm = n + 250; return; }      // ponsel sedang digerakkan cepat
    if (vd.currentTime === bu.ct) return; bu.ct = vd.currentTime; let d; try { kx.drawImage(vd, 0, 0, w, t); d = kx.getImageData(0, 0, w, t).data; } catch (_) { bu = null; tAm = n + 5000; return; }
    const g0 = kePx(C, bu.C[2], f) || [0, 0], sx = round(g0[0]), sy = round(g0[1]), L = bu.L; for (let y = max(0, -sy), y1 = min(t, t - sy); y < y1; y++) { let i = y * w + max(0, -sx), j = ((y + sy) * w + max(0, sx)) * 4; const ak = y * w + min(w, w - sx); for (; i < ak; i++, j += 4) L[i] += (d[j] + 2 * d[j + 1] + d[j + 2]) * .25; }
    if (++bu.n < (S.paskan ? 3 : 5)) return; const k = 1 / bu.n; for (let i = 0; i < L.length; i++) L[i] *= k;
    const D = temukan(L, w, t).map(o => ({ x: o.x - w / 2, y: o.y - t / 2, f: o.f, a: o.a })), K = bu.K, C0 = bu.C; bu = null; S.titik = { t: n, d: D.slice(0, 30).map(o => ({ f: o.f, a: o.a, x: o.x, y: o.y, g: keArah(C0, o.x, o.y, f) })), K }; tAm = n + (S.paskan ? 200 : S.cocok ? 2600 : gagal > 25 ? 2500 : 700);
    if (S.paskan || n - tTouch < 3500) return; const hs = cocokkan(D, K, [...B.tata.filter(o => o.b !== 'Sun' && o.m < 2.500), ...B.st.slice(0, 130)], S.cocok ? 6 : S.kunci ? 12 : 35);
    if (!hs) { gagal++; S.duga = null; if (S.cocok && n - S.cocok.t > 9e4) { S.cocok = null; status(); } return; } gagal = 0; const u = S.duga; S.duga = { off: hs.off, del: hs.del, t: n };
    if (!(u && n - u.t < 6000 && abs(n180(u.off - hs.off)) < .7 && abs(u.del - hs.del) < .6)) { tAm = n + 250; return; }                       // baru dipakai setelah dua hasil berturut-turut sepakat
    const baru = !S.cocok; S.off = hs.off; S.delta = jepit(hs.del, -15, 15); if (hs.n >= 5) S.fov = jepit(2 * atan2(tan(S.fov * D2R / 2), hs.sk) * R2D, 45, 95); S.kunci = true; S.cocok = { n: hs.n, t: n, rms: hs.rms }; status(); if (baru) { kv.set('idnavy.langit.fov', S.fov.toFixed(1)); try { navigator.vibrate && navigator.vibrate(40); } catch (_) {} NK.ui.toast && NK.ui.toast('Garis rasi sudah dicocokkan dengan ' + hs.n + ' bintang yang tertangkap kamera.', { kind: 'ok', ms: 4500 }); }
  }
  const bidikan = () => { const t = S.titik; if (!t || performance.now() - t.t > 2500) return null; const f = C[2]; let b = null; for (const o of t.d) { const j = acos(jepit(dot(o.g, f), -1, 1)) * R2D; if (j < 2.800 && (!b || o.f / (1 + 2 * j * j) > b.f / (1 + 2 * b.j * b.j))) b = Object.assign({ j }, o); } return b; };      // titik cahaya yang sedang dibidik saat Paskan
  /* kamera Android yang mendukung: fokus jauh dan pencahayaan paling terang pada malam hari */
  const aturKamera = () => { try { const t = S.aliran && S.aliran.getVideoTracks()[0], k = t && t.getCapabilities ? t.getCapabilities() : null; if (!k || !gelap()) return; const a = {}; if (k.focusMode && k.focusMode.includes('manual') && k.focusDistance) { a.focusMode = 'manual'; a.focusDistance = k.focusDistance.max; } if (k.exposureCompensation) a.exposureCompensation = k.exposureCompensation.max; if (Object.keys(a).length) t.applyConstraints({ advanced: [a] }).catch(() => {}); } catch (_) {} };
  /* --- gambar --- */
  const WB = ['#b9d2ff', '#e8f0ff', '#fff6e8', '#ffdcae', '#ffb48a'];
  function gambar(n) {
    raf = requestAnimationFrame(gambar); const dt = min(.2, (n - (lalu || n)) / 1000); lalu = n; if (!B || !POS) return; hitung(Date.now()); C = sumbu(dt); ukur(); amati(n); x.clearRect(0, 0, W0, H0);
    const a1 = getComputedStyle(F).getPropertyValue('--a1').trim() || '#4dd6ff', kamera = !vd.hidden, huruf = getComputedStyle(F).fontFamily; if (!kamera) { x.fillStyle = '#020817'; x.fillRect(0, 0, W0, H0); }
    /* Bima Sakti, garis bantu, dan batas rasi */
    const lintas = (o, e0, tg) => { x.beginPath(); let q = null; for (const v of o) { const e = e0 ? e0(v) : v; const p = e[2] > -.12 && dot(C[2], e) > .25 ? pr(e) : null; if (p) { x[q ? 'lineTo' : 'moveTo'](p[0], p[1]); } q = p; } if (tg) x.closePath(); x.stroke(); }, el = o => o.e, tepi = (o, e0) => { let b = null, bj = 1e9; for (const v of o) { const e = e0 ? e0(v) : v, p = e[2] > .02 ? pr(e) : null; if (!dalam(p, -30)) continue; const j = abs(p[1] - H0 * .3); if (j < bj) { bj = j; b = p; } } return b; };
    if (S.lap.sakti) { x.lineJoin = 'round'; for (const lb of [27, 23, 19.500, 16, 13, 10, 7, 4]) { x.strokeStyle = 'rgba(176,200,255,.017)'; x.lineWidth = Fk * tan(lb * D2R); lintas(B.sakti, el); } }
    if (S.lap.bantu) { const L = POS.lat * D2R; x.lineWidth = 1.300; x.setLineDash([9, 7]); x.strokeStyle = 'rgba(255,211,77,.75)'; lintas(B.eklip, el); x.strokeStyle = 'rgba(255,107,125,.7)'; S.ekua = Array.from({ length: 73 }, (_, i) => { const a = i * 5 * D2R; return [cos(a), -sin(a) * sin(L), sin(a) * cos(L)]; }); lintas(S.ekua); x.setLineDash([]); }
    if (B.batas !== S.tengah && S.tengah) { B.batas = S.tengah; hAt = 0; hitung(Date.now()); }
    if (S.lap.batas && B.rasi[S.tengah] && B.batas === S.tengah) { x.setLineDash([2, 5]); x.lineWidth = 1.200; x.strokeStyle = 'rgba(255,255,255,.42)'; for (const r of B.rasi[S.tengah].bs) lintas(r, el); x.setLineDash([]); }
    /* cakrawala dan mata angin */
    x.lineWidth = 1.500; x.strokeStyle = 'rgba(255,255,255,.6)'; x.beginPath(); let l = null; for (let a = 0; a <= 360; a += 4) { const p = pr([sin(a * D2R), cos(a * D2R), 0]); if (p && abs(p[0] - W0 / 2) < 4 * W0) { x[l ? 'lineTo' : 'moveTo'](p[0], p[1]); l = p; } else l = null; } x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle'; const kd = NK.i18n && NK.i18n.current ? NK.i18n.current() : 'id'; (kd === 'id' || kd === 'ms' ? ['U', 'TL', 'T', 'TG', 'S', 'BD', 'B', 'BL'] : ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']).forEach((t, i) => { const p = pr([sin(i * 45 * D2R), cos(i * 45 * D2R), 0]); if (dalam(p, 20)) { x.font = (i % 2 ? '600 15px ' : '700 21px ') + huruf; x.fillStyle = i ? '#fff' : '#ff6b7d'; x.fillText(t, p[0], p[1] + 17); } });
    /* garis rasi */
    const ti = S.tengah, kotak = [], muatT = (cx, cy, w2, t2) => { for (const k of kotak) if (abs(k[0] - cx) < k[2] + w2 && abs(k[1] - cy) < k[3] + t2) return false; kotak.push([cx, cy, w2, t2]); return true; };
    for (const id in B.rasi) { const c = B.rasi[id], on = id === ti || id === S.cari; x.strokeStyle = a1; x.globalAlpha = on ? 1 : .5; x.lineWidth = on ? 2.600 : 1.300; for (const s of c.g) { x.beginPath(); let q = null, qe = null, ada = false; for (const o of s) { const p = o.e[2] > -.035 ? pr(o.e) : null; if (p && q && (dalam(p, 60) || dalam(q, 60))) { const jr = hypot(p[0] - q[0], p[1] - q[1]) || 1, k = min(.3, 6 / jr); x.moveTo(q[0] + (p[0] - q[0]) * k, q[1] + (p[1] - q[1]) * k); x.lineTo(p[0] - (p[0] - q[0]) * k, p[1] - (p[1] - q[1]) * k); ada = true; } q = p; qe = o; } if (ada) x.stroke(); } } x.globalAlpha = 1;
    /* bintang, dari yang redup */
    const bm = S.lap.redup ? (S.fov > 78 ? 5.200 : S.fov > 50 ? 5.600 : 6.100) : 4.200;
    for (let i = B.st.length - 1; i >= 0; i--) { const s = B.st[i]; if (s.m > bm || s.e[2] < -.02) continue; const p = pr(s.e); if (!dalam(p, 8)) continue; const r = max(.75, 4.600 - s.m * .85); if (s.m < 1.800) { x.globalAlpha = .22; x.fillStyle = WB[s.w]; x.beginPath(); x.arc(p[0], p[1], r * 2.500, 0, 7); x.fill(); } x.globalAlpha = s.m < 3.500 ? 1 : s.m < 5 ? .75 : .5; x.fillStyle = WB[s.w]; if (r < 1) x.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r); else { x.beginPath(); x.arc(p[0], p[1], r, 0, 7); x.fill(); } s.r = r; } x.globalAlpha = 1;
    const tulis = (t, px, py, f, w, kiri) => { x.font = f; const lb2 = x.measureText(t).width / 2; let cx = kiri ? px + lb2 : px; if (kiri && cx + lb2 > W0 - 4) cx = px - 2 * kiri - lb2; else if (!kiri) cx = jepit(cx, lb2 + 6, W0 - lb2 - 6); if (cx - lb2 < 0 || cx + lb2 > W0 || py < atasH || py > bawahH || !muatT(cx, py, lb2 + 4, 9)) return; x.lineWidth = 3.500; x.strokeStyle = 'rgba(0,4,12,.75)'; x.lineJoin = 'round'; x.strokeText(t, cx, py); x.fillStyle = w; x.fillText(t, cx, py); };
    const lbr = W0 > H0 && H0 < 521, atasH = lbr ? 50 : 74, bawahH = H0 - (lbr ? 74 : 168); kotak.push([W0 / 2, H0 / 2, 26, 26]);
    /* planet dan Bulan */
    for (const o of B.tata) { if (o.e[2] < -.01) continue; const p = pr(o.e); if (!dalam(p, 20)) continue; const r = o.b === 'Sun' || o.b === 'Moon' ? 12 : 6; x.globalAlpha = .25; x.fillStyle = o.w; x.beginPath(); x.arc(p[0], p[1], r * 2, 0, 7); x.fill(); x.globalAlpha = 1; x.beginPath(); x.arc(p[0], p[1], r, 0, 7); x.fill(); tulis(o.n, p[0] + r + 7, p[1], '600 15px ' + huruf, o.w, r + 7); }
    for (const id in B.rasi) { const c = B.rasi[id]; if (c.p.e[2] < .02) continue; const p = pr(c.p.e); if (dalam(p, 0)) { const on = id === ti || id === S.cari; tulis(c.n, p[0], p[1], (on ? '700 18px ' : '600 15px ') + huruf, on ? '#fff' : a1); } }
    for (const s of B.st) { if (s.m > 4.700) break; const dl = s.c === ti; if (s.m > (dl ? S.fov < 50 ? 4.700 : 3.600 : S.fov < 50 ? 3.400 : 2.700) || s.e[2] < 0 || s.r == null) continue; if (!s.n) { if (dl && s.by) { const p = pr(s.e); if (dalam(p, 0)) tulis(s.by, p[0] + s.r + 4, p[1], '12px ' + huruf, 'rgba(255,255,255,.7)', s.r + 4); } continue; } const p = pr(s.e); if (dalam(p, 0)) tulis(s.n + (s.nav ? ' ★' : ''), p[0] + s.r + 6, p[1], (s.m < 1.600 ? '600 14px ' : '13px ') + huruf, 'rgba(255,255,255,.92)', s.r + 6); }
    if (S.lap.kabur) for (const o of B.dso) { if (o.e[2] < 0 || !(o.ut || o.c === ti || S.fov < 45 || o === S.pilih || o.id === S.cari)) continue; const p = pr(o.e); if (dalam(p, 0)) { x.setLineDash([3, 3]); x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1.200; x.beginPath(); x.arc(p[0], p[1], 9, 0, 7); x.stroke(); x.setLineDash([]); tulis(o.n, p[0] + 14, p[1], '13px ' + huruf, 'rgba(255,255,255,.85)', 14); } }
    if (S.lap.bantu) { let p = tepi(B.eklip, el); if (p) tulis('Jalur Matahari dan planet', p[0], p[1], '13px ' + huruf, '#ffd34d'); p = tepi(S.ekua); if (p) tulis('Ekuator langit', p[0], p[1], '13px ' + huruf, '#ffb3bc'); }
    if (S.lap.sakti) { const p = tepi(B.sakti, el); if (p) tulis('Bima Sakti', p[0], p[1], 'italic 14px ' + huruf, 'rgba(200,216,255,.85)'); }
    /* kutub langit yang ada di atas cakrawala */
    { const L = abs(POS.lat) * D2R, u = POS.lat >= 0 ? 1 : -1, p = pr([0, u * cos(L), sin(L)]); if (dalam(p, 0)) { x.strokeStyle = '#ff6b7d'; x.lineWidth = 2; x.beginPath(); x.moveTo(p[0] - 8, p[1]); x.lineTo(p[0] + 8, p[1]); x.moveTo(p[0], p[1] - 8); x.lineTo(p[0], p[1] + 8); x.stroke(); tulis(u > 0 ? 'Kutub langit utara' : 'Kutub langit selatan', p[0] + 13, p[1], '13px ' + huruf, '#ffb3bc', 13); } }
    /* lingkaran tengah dan penunjuk pencarian */
    if (S.tahap === 'datar') return; if (S.paskan) { x.globalCompositeOperation = 'destination-in'; x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(0, 0, W0, H0); x.globalCompositeOperation = 'source-over'; }      /* gambar diredupkan supaya yang dibidik bintang aslinya */ x.strokeStyle = S.paskan ? '#ffd34d' : 'rgba(255,255,255,.8)'; x.lineWidth = S.paskan ? 3 : 1.600; x.beginPath(); x.arc(W0 / 2, H0 / 2, 22, 0, 7); x.stroke();
    if (S.pilih && !S.paskan && S.pilih.e[2] > -.03) { const p = pr(S.pilih.e); if (dalam(p, 30)) { x.strokeStyle = '#ffd34d'; x.lineWidth = 2; x.beginPath(); x.arc(p[0], p[1], 15, 0, 7); x.stroke(); } }
    if (S.paskan) { const b = bidikan(), p = b && pr(b.g); if (p) { x.strokeStyle = '#8dff9c'; x.lineWidth = 2.500; const r = 14; x.beginPath(); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { x.moveTo(p[0] + u * r, p[1] + v * r * .4); x.lineTo(p[0] + u * r, p[1] + v * r); x.lineTo(p[0] + u * r * .4, p[1] + v * r); } x.stroke(); } }
    const tj = S.paskan || (S.cari && benda(S.cari)); if (tj) { const p = pr(tj.e), dkt = p && hypot(p[0] - W0 / 2, p[1] - H0 / 2) < min(W0, H0) * .4; if (dkt) { if (!S.paskan) { x.strokeStyle = '#ffd34d'; x.lineWidth = 2.500; x.beginPath(); x.arc(p[0], p[1], 30, 0, 7); x.stroke(); } } else { const a = atan2(-dot(C[1], tj.e), dot(C[0], tj.e)), r = min(W0, H0) * .33, cx = W0 / 2 + cos(a) * r, cy = H0 / 2 + sin(a) * r; x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = '#ffd34d'; x.strokeStyle = 'rgba(0,4,12,.8)'; x.lineWidth = 3; x.beginPath(); x.moveTo(20, 0); x.lineTo(-12, -14); x.lineTo(-5, 0); x.lineTo(-12, 14); x.closePath(); x.stroke(); x.fill(); x.restore(); } }
    if (n - tKet > 240) { tKet = n; keterangan(); if (!S.kunci && S.tahap === 'jalan') status(); }
  }
  const benda = id => B.rasi[id] ? { n: B.rasi[id].n, e: B.rasi[id].p.e } : B.tata.find(o => o.b === id) || B.dso.find(o => o.id === id) || B.st.find(s => s.n === id);
  function keterangan() {
    const f = C[2], M = B.M; if (!M) return; if (S.tahap === 'datar' || !S.tahap) { ket.replaceChildren(); return; } const e = [0, 1, 2].map(i => M[0][i] * f[0] + M[1][i] * f[1] + M[2][i] * f[2]), p = altaz(f); let nama = null; try { const k = Astronomy.Constellation(n360(atan2(e[1], e[0]) * R2D) / 15, asin(jepit(e[2], -1, 1)) * R2D); nama = B.rasi[k.symbol] ? k.symbol : null; } catch (_) {}
    S.tengah = f[2] > -.03 ? nama : null; let bd = null, bj = .9985; for (const o of [...B.tata, ...B.st]) { if (!o.n || o.e[2] < 0) continue; const d = dot(o.e, f); if (d > bj) { bj = d; bd = o; } }
    const ps = S.paskan, cr = S.cari && benda(S.cari), isi = [];
    if (ps) isi.push(h('b', { text: 'Arahkan lingkaran ke ' + ps.n }), h('span', { text: bidikan() ? 'Cahayanya tertangkap kamera (kurung hijau). Ketuk Kunci.' : 'Lihat ' + ps.n + ' yang sebenarnya, tepatkan di tengah lingkaran, lalu ketuk Kunci.' }));
    else if (cr) { const q = altaz(cr.e), jr = acos(jepit(dot(cr.e, f), -1, 1)) * R2D; isi.push(h('b', { text: jr < 9 ? cr.n + ' ada di sini' : 'Mencari ' + cr.n }), h('span', { text: q.alt < 0 ? 'Masih di bawah cakrawala, arah ' + arah(q.az) + '.' : jr < 9 ? cap1(letak(cr.e)) + '.' : 'Ikuti panah: ' + letak(cr.e) + '.' })); }
    else if (S.pilih) { const o = S.pilih; bd = o; if (o.m == null && !o.b && !o.ket) bd = null; isi.push(h('b', { text: o.b || o.ket ? o.n : sebut(o) }), h('span', { text: o.b === 'Moon' ? faseBulan(o.umur) + ', terlihat ' + round(o.fase * 100) + '%' : o.b ? 'Planet' : o.ket ? 'Di ' + B.rasi[o.c].n + '. ' + o.ket : ['Bintang di ' + ((B.rasi[o.c || rasiDi(o.v)] || {}).n || ''), jauh(o)].filter(Boolean).join(', ') })); if (o.b === 'Sun') isi[1].textContent = 'Jangan menatap Matahari langsung.'; }
    else if (S.tengah) { const c = B.rasi[S.tengah]; isi.push(h('b', { text: c.n }), h('span', { text: c.a })); } else isi.push(h('b', { text: 'Di bawah cakrawala' }));
    if (bd) isi.push(h('small', { text: (S.pilih === bd ? (bd.m != null && bd.b !== 'Moon' && bd.b !== 'Sun' ? cap1(cahaya(bd.m)) + '. ' : '') : bd.n + ', ' + (bd.fase != null ? 'terlihat ' + round(bd.fase * 100) + '%' : cahaya(bd.m)) + '. ') + (altaz(bd.e).alt < 0 ? 'Di bawah cakrawala, tinggi ' : 'Tinggi ') + koma(altaz(bd.e).alt, 0) + '°, azimut ' + koma(altaz(bd.e).az, 0) + '°' })); else isi.push(h('small', { text: 'Tinggi ' + koma(p.alt, 0) + '°, azimut ' + koma(p.az, 0) + '°, ' + arah(p.az) }));
    ket.replaceChildren(...isi);
  }
  const cap1 = s => s[0].toUpperCase() + s.slice(1);
  /* --- tombol --- */
  function tombol() {
    if (S.paskan) { tb.replaceChildren(btn('Batal', () => { S.paskan = null; tombol(); }), btn('Ganti', paskan), btn('Kunci', kunciKan, 'pri')); return; }
    const sen = S.tahap !== 'peta' && S.sensor;
    tb.replaceChildren(...(S.cari ? [btn('Selesai cari', () => { S.cari = null; tombol(); }, 'pri')] : [btn('Cari', daftar)]), btn('Rincian', () => { const o = S.pilih; if (o && !S.cari) { lembar(rincianBenda(o)); return; } const c = S.cari, id = c && B.rasi[c] ? c : S.tengah; if (c && !B.rasi[c] && benda(c)) lembar(rincianBenda(benda(c))); else if (id) lembar(rincian(id, null, b => lembar(rincianBenda(b)))); }), ...(sen ? [btn('Paskan', paskan)] : []), btn('Tampilan', aturan));
  }
  /* pilihan tampilan */
  function aturan() {
    const f = h('div', { class: 'sg' }), sk = (t, k, nilai, ubah) => { const i = h('input', { type: 'checkbox', style: 'width:22px;height:22px;flex:none;accent-color:var(--a1)', on: { change: () => ubah(i.checked) } }); i.checked = nilai; return h('label', { class: 'lg-pl' }, i, h('span', null, t, h('small', { text: k }))); }, lp = (t, k, id) => sk(t, k, S.lap[id], v => { S.lap[id] = v; kv.set('idnavy.langit.lapis', JSON.stringify(S.lap)); });
    f.append(h('p', { class: 'lg-j', text: 'Tampilan' }), sk('Layar merah', 'Menjaga mata tetap terbiasa gelap di anjungan.', S.merah, v => { S.merah = v; kv.set('idnavy.langit.merah', v ? '1' : '0'); F.classList.toggle('merah', v); }), lp('Batas resmi rasi', 'Garis titik-titik di sekeliling rasi yang sedang diarahkan.', 'batas'), lp('Bima Sakti', 'Pita redup tempat Bima Sakti berada.', 'sakti'), lp('Garis bantu navigasi', 'Ekuator langit serta jalur Matahari dan planet.', 'bantu'), lp('Bintang redup', 'Sampai batas yang bisa dilihat mata.', 'redup'), lp('Gugus, nebula, dan galaksi', 'Yang terlihat mata atau teropong.', 'kabur'));
    if (S.tahap !== 'peta') { const n = h('output', { text: round(S.fov) + '°' }), i = h('input', { type: 'range', min: '48', max: '92', step: '.5', value: String(S.fov), 'aria-label': 'Sudut pandang kamera', style: 'width:100%;min-height:44px;accent-color:var(--a1)', on: { input: () => { S.fov = +i.value; n.textContent = round(S.fov) + '°'; kv.set('idnavy.langit.fov', S.fov.toFixed(1)); } } }); f.append(h('h3', { class: 'sg-g' }, 'Besar gambar, sudut pandang kamera ', n), i, h('p', { class: 'sg-kaki', style: 'margin:2px 0', text: 'Ubah bila jarak antarbintang di garis lebih lebar atau lebih sempit daripada yang terlihat. Bisa juga dengan mencubit layar.' })); }
    f.append(h('h3', { class: 'sg-g', text: 'Posisi' }), h('p', { style: 'margin:4px 0', text: mnt(POS.lat) + (POS.lat < 0 ? ' LS' : ' LU') + ', ' + mnt(POS.lon) + (POS.lon < 0 ? ' BB. ' : ' BT. ') + ketPos() }), h('p', { class: 'sg-kaki', style: 'margin:4px 0', text: 'Untuk mengisi posisi sendiri, buka “Posisi dan waktu” di Navigasi Anjungan, lepas centang “Ikuti posisi GPS”, lalu isi lintang dan bujur.' }));
    lembar(f);
  }
  const lembar = isi => { tutupLb(); lb = h('div', { class: 'lb' }, h('div', null, h('div', { class: 'sg-br', style: 'margin-top:0' }, btn('Kembali ke langit', tutupLb, 'pri')), isi)); F.append(lb); }, tutupLb = () => { if (lb) { lb.remove(); lb = null; } };
  function daftar() { const f = h('div', { class: 'sg' }); isiDaftar(f, id => { tutupLb(); cari(id); }); lembar(f); }
  function cari(id) { S.cari = id; S.pilih = null; if (S.tahap === 'peta') { const b = benda(id); if (b) { const p = altaz(b.e); S.az = p.az; S.alt = jepit(p.alt, -20, 88); } } tombol(); }
  /* Paskan: arah kompas dikoreksi memakai benda yang benar-benar terlihat */
  function paskan() {
    const a = [...B.tata.filter(o => o.b !== 'Sun' && o.m < 1.500), ...B.st.filter(s => s.n && s.m < 1.600)].filter(o => altaz(o.e).alt > 8).sort((p, q) => p.m - q.m); if (!gelap()) { const s = B.tata.find(o => o.b === 'Moon'); a.length = 0; if (s && altaz(s.e).alt > 5) a.push(s); }
    lembar(h('div', { class: 'sg' }, h('p', { class: 'lg-j' }, 'Paskan ke benda yang terlihat', h('small', { text: 'Pilih Bulan, planet, atau bintang terang yang Anda kenali di langit sekarang.' })), a.length ? h('div', { class: 'sg-kisi' }, a.slice(0, 16).map(o => h('button', { type: 'button', class: 'sg-u', on: { click: () => { tutupLb(); S.paskan = o; S.cari = null; tombol(); } } }, h('span', null, o.n, h('small', { style: 'display:block;color:var(--muted)', text: letak(o.e) }))))) : h('p', { text: 'Belum ada benda terang yang bisa dipakai sekarang. Coba lagi setelah gelap.' }), h('p', { class: 'sg-kaki', text: 'Bila kamera menangkap sedikitnya 4 bintang, ID NAVY mencocokkan arahnya sendiri tanpa langkah ini. Cara lain: geser layar sampai garisnya cocok dengan bintang.' }), ...(S.kunci ? [h('div', { class: 'sg-br' }, btn('Pakai kompas lagi', () => { tutupLb(); S.kunci = false; S.cocok = null; S.off = null; S.delta = 0; S.n = 0; datarkan(); }))] : [])));
  }
  function kunciKan() { const o = S.paskan; if (!o) return; const cy = bidikan(), a = altaz(o.e), p = altaz(cy ? cy.g : C[2]); S.off = n360(S.off + n180(a.az - p.az)); S.delta = jepit(S.delta + a.alt - p.alt, -15, 15); S.kunci = true; S.cocok = null; S.pilih = null; S.paskan = null; tTouch = performance.now() - 2000; try { navigator.vibrate && navigator.vibrate(60); } catch (_) {} status(); tombol(); }
  /* --- geser dan cubit --- */
  const jr = new Map(); let cb = 0, tk = null;
  cv.addEventListener('pointerdown', e => { jr.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch (_) {} cb = 0; tk = jr.size === 1 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; });
  cv.addEventListener('pointermove', e => {
    const q = jr.get(e.pointerId); if (!q || !C) return; if (tk) { if (hypot(e.clientX - tk.x, e.clientY - tk.y) < 10) return; tk = null; jr.set(e.pointerId, [e.clientX, e.clientY]); return; } tTouch = performance.now(); const dx = e.clientX - q[0], dy = e.clientY - q[1]; jr.set(e.pointerId, [e.clientX, e.clientY]);
    if (jr.size === 2) { const [a, b] = [...jr.values()], j = hypot(a[0] - b[0], a[1] - b[1]); if (cb) zum(cb / j); cb = j; return; }
    const da = dx / Fk * R2D / max(.25, cos(asin(jepit(C[2][2], -1, 1)))), dt = dy / Fk * R2D; if (S.tahap === 'peta') { S.az = n360(S.az - da); S.alt = jepit(S.alt + dt, -30, 89); } else if (S.off != null && S.tahap === 'jalan') { S.off = n360(S.off - da); S.delta = jepit(S.delta + dt, -15, 15); if (!S.kunci || S.cocok) { S.kunci = true; S.cocok = null; status(); } }
  });
  function pilihDi(px, py) {
    if (S.paskan || !B) return; let b = null, bj = 30; const uji = (o, bs) => { if (o.e[2] < -.01) return; const p = pr(o.e); if (!p) return; const j = hypot(p[0] - px, p[1] - py) + bs; if (j < bj) { bj = j; b = o; } };
    for (const o of B.tata) uji(o, -8); if (S.lap.kabur) for (const o of B.dso) uji(o, 6); for (const s of B.st) { if (s.m > (S.lap.redup ? 5.600 : 4.200)) break; uji(s, s.m * 2.200); } S.pilih = b === S.pilih ? null : b; if (S.pilih && S.cari) { S.cari = null; } tombol(); tKet = 0;
  }
  const lepas = e => { if (tk && e.type === 'pointerup' && performance.now() - tk.t < 600) { const r = cv.getBoundingClientRect(); pilihDi(tk.x - r.left, tk.y - r.top); } tk = null; jr.delete(e.pointerId); cb = 0; }, zum = k => { S.fov = jepit(S.fov * (S.tahap === 'peta' ? k : jepit(k, .97, 1.030)), S.tahap === 'peta' ? 20 : 50, S.tahap === 'peta' ? 100 : 90); if (S.tahap !== 'peta') kv.set('idnavy.langit.fov', S.fov.toFixed(1)); }; cv.addEventListener('pointerup', lepas); cv.addEventListener('pointercancel', lepas); cv.addEventListener('wheel', e => { e.preventDefault(); zum(exp(e.deltaY * .0012)); }, { passive: false });
  const kbd = e => { if (e.key === 'Escape') { e.stopPropagation(); if (lb) tutupLb(); else tutup(); } };
  let ivPos = 0;
  function tutup() { S.tutup = true; clearInterval(ivPos); cancelAnimationFrame(raf); removeEventListener('deviceorientation', evRel); removeEventListener('deviceorientationabsolute', evAbs); removeEventListener('keydown', kbd, true); try { S.aliran && S.aliran.getTracks().forEach(t => t.stop()); } catch (_) {} vd.srcObject = null; try { wake && wake.release(); } catch (_) {} if (app) app.style.visibility = ''; F.remove(); G = null; }
  F.classList.toggle('merah', S.merah); F.append(vd, cv, h('div', { class: 'mr' }), h('header', null, h('div', null, h('b', { text: 'Rasi Bintang' }), st), btn('Tutup', tutup)), h('footer', null, ket, tb)); document.body.append(F); addEventListener('keydown', kbd, true); if (app) app.style.visibility = 'hidden'; try { F.focus({ preventScroll: true }); } catch (_) {}
  G = { S, cari, tutup, pilihDi, bidikan, get C() { return C; }, get F() { return Fk; }, pr: e => pr(e), benda: id => benda(id), amatiLagi: () => { tAm = 0; }, kunciKan, paskanKe: id => { S.paskan = benda(id); tombol(); } };
  if (o.peta) S.tahap = 'peta'; const izin = o.peta ? Promise.resolve() : nyala(!LAPTOP);                      // izin gerak diminta langsung di dalam ketukan, sebelum menunggu apa pun
  (async () => { try { await muat(); await posisi(); if (S.tutup) return; try { S.dek = GeoMag(POS.lat, POS.lon, Date.now()) || 0; } catch (_) { S.dek = 0; } hitung(Date.now()); tombol(); if (o.peta) ajakPeta(); status(); raf = requestAnimationFrame(gambar); await izin; tombol(); status(); aturKamera(); if (gelap() && S.aliran) vd.style.filter = 'brightness(1.5)'; ivPos = setInterval(() => { posisi().then(() => { try { if (POS && !S.kunci) S.dek = GeoMag(POS.lat, POS.lon, Date.now()) || 0; } catch (_) {} if (!S.tutup) status(); }); }, 6e4); if (!gelap() && !o.peta && NK.ui.toast) NK.ui.toast('Langit masih terang, bintang belum terlihat. Letaknya tetap ditunjukkan.', { ms: 6000 }); } catch (e) { ajak([h('b', { text: 'Rasi Bintang belum bisa dibuka' }), h('p', { text: (e && e.message) || 'Data gagal dimuat.' })]); NK.log && NK.log('error', 'langit', e && e.message); } })();
  return G;
}

/* =============== daftar dan panel =============== */
function isiDaftar(f, pilih) {
  const hasil = h('div', { class: 'sg-kisi' }), ubin = (t, k, fn) => h('button', { type: 'button', class: 'sg-u', on: { click: fn } }, h('span', null, t, h('small', { style: 'display:block;color:var(--muted)', text: k }))), jd = h('h3', { class: 'sg-g' });
  const semua = [...B.tata.filter(o => o.b !== 'Sun').map(o => ({ t: o.n, k: o.n, id: o.b, e: o.e, m: o.m - 3 })), ...Object.values(B.rasi).map(c => ({ t: c.n, k: c.n + ' ' + c.a + ' ' + c.bt.map(s => s.n).join(' '), s: c.a, id: c.id, e: c.p.e, m: c.bt[0] ? c.bt[0].m : 9 })), ...B.dso.map(o => ({ t: o.n, k: o.n, id: o.id, e: o.e, m: 5 })), ...B.st.filter(s => s.n).map(s => ({ t: s.n, k: s.n, s: 'Bintang di ' + ((B.rasi[s.c] || {}).n || ''), id: s.n, e: s.e, m: s.m, b: 1 }))];
  const g = q => { q = rapi(q); const a = semua.filter(o => q ? rapi(o.k).includes(q) : !o.b && altaz(o.e).alt > 15 && o.m < 2.600).sort((a, b) => a.m - b.m).slice(0, q ? 24 : 30); jd.textContent = q ? 'Hasil' : 'Ada di atas Anda sekarang'; hasil.replaceChildren(...a.map(o => ubin(o.t, cap(letak(o.e)), () => pilih(o.id)))); if (!a.length) hasil.append(h('p', { text: 'Tidak ditemukan.' })); };
  const c = h('input', { type: 'search', class: 'sg-cari', placeholder: 'Cari: Orion, Crux, Sirius, Jupiter', 'aria-label': 'Cari rasi atau bintang', autocomplete: 'off', on: { input: () => g(c.value) } }); g(''); f.append(c, jd, hasil);
}
const cap = s => s[0].toUpperCase() + s.slice(1), rapi = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
/* apakah semua berkasnya sudah tersimpan di perangkat, supaya bisa dipakai di laut tanpa internet */
const berkas = () => [...['data.js', 'rinci.js', 'langit.js'].map(f => BASE + f + VER), ...['astronomy.js', 'magnet.js'].map(f => BASE.replace(/langit\/$/, 'nav/') + f + '?v=' + NK.anjungan.version)];
async function tersimpan() { if (!globalThis.caches) return null; try { for (const u of berkas()) if (!(await caches.match(u))) return false; return true; } catch (_) { return null; } }
function panel(d) {
  const f = h('div', { class: 'sg' }), n = h('p', { class: 'sg-kaki', style: 'margin:6px 0', text: 'Menyiapkan peta langit…' }), lr = h('p', { class: 'sg-kaki', style: 'margin:6px 0' }), isi = h('div'); let gone = false;
  const atas = () => { const g = isi.closest('.wd-body'); if (g) g.scrollTop = 0; };
  f.append(h('div', { class: 'sg-br', style: 'margin-top:2px' }, btn(LAPTOP ? 'Ikuti arah laptop' : 'Arahkan kamera ke langit', () => buka({ cari: d.cari || null }), 'pri lebar sg-mulai'), btn('Peta langit tanpa kamera', () => buka({ peta: true, cari: d.cari || null }), 'lebar')), n, lr, isi);
  const ket = () => { if (POS) n.textContent = ketPos() + (gelap() ? ' Langit sudah gelap.' : ' Langit masih terang, jadi bintang belum terlihat, tetapi letaknya sudah bisa ditunjukkan.'); };
  const benda1 = o => { isi.replaceChildren(h('div', { class: 'sg-br' }, btn('Kembali ke daftar', () => { d.cari = null; ulang(); })), rincianBenda(o, () => buka({ cari: o.b || o.id || o.n }))); }, rasi1 = id => { isi.replaceChildren(h('div', { class: 'sg-br' }, btn('Kembali ke daftar', () => { d.rasi = d.cari = null; ulang(); })), h('div', null, rincian(id, i => buka({ cari: i })))); };
  const ulang = () => { isi.replaceChildren(); isiDaftar(isi, id => { if (B.rasi[id]) rasi1(id); else benda1(B.tata.find(o => o.b === id) || B.dso.find(o => o.id === id) || B.st.find(s => s.n === id)); atas(); }); };
  (async () => { try { await muat(); await posisi(); if (gone) return; hAt = 0; hitung(Date.now()); ket(); if (cariPos) cariPos.then(() => { hAt = 0; hitung(Date.now()); ket(); }).catch(() => { if (POS && POS.lama) n.textContent = n.textContent.replace('GPS masih dicari.', 'GPS belum didapat.'); });
    const c = d.cari && (B.tata.find(o => o.b === d.cari) || B.dso.find(o => o.id === d.cari) || B.st.find(s => s.n === d.cari)); if (d.rasi && B.rasi[d.rasi]) rasi1(d.rasi); else if (c) benda1(c); else ulang(); } catch (e) { n.textContent = (e && e.message) || 'Peta langit gagal dimuat.'; } })();
  (async () => { for (let i = 0; i < 40 && !gone; i++) { const s = await tersimpan(); if (s === null) return; lr.textContent = s ? 'Tersimpan di perangkat. Bisa dipakai tanpa internet.' : navigator.onLine === false ? 'Belum tersimpan lengkap. Sambungkan internet sekali supaya bisa dipakai di laut.' : 'Sedang disimpan supaya bisa dipakai tanpa internet…'; if (s) return; if (i === 4) berkas().forEach(u => fetch(u).catch(() => {})); await new Promise(r => setTimeout(r, 2500)); if (!f.isConnected && i > 1) return; } })();
  f.habis = () => { gone = true; }; return f;
}

/* =============== bagian "Rasi bintang" di dalam panel Navigasi Anjungan ===============
   Panel itu dibuat nav/navigasi.js di dalam shadow DOM. Bagian ini menambah satu tombol di barisan bagiannya dan satu wadah; berkas nav/ sendiri tidak diubah. */
let mau = null;
function tampil(d) { mau = d || {}; W.show('anjungan', { view: 'rasi' }); }
function sisip(host) {
  const r = host.shadowRoot, brs = r && r.querySelector('nav .in'), main = r && r.querySelector('main'); if (!brs || !main || r.getElementById('s-rasi')) return; akar = r;
  const a = h('a', { href: '#rasi' }, 'Rasi bintang', h('b', { text: '88 rasi' })), sec = h('section', { id: 's-rasi', class: 'band' }, h('div', { class: 'in' }, h('slot', { name: 'rasi' }))), isi = h('div', { slot: 'rasi' }); sec.hidden = true;
  const kom = brs.querySelector('a[href="#kompas"]'); if (kom) kom.after(a); else brs.append(a); main.append(sec); host.append(isi); let p = null;
  const buka1 = d => { r.querySelectorAll('main > section').forEach(s => { s.hidden = s !== sec; }); brs.querySelectorAll('a').forEach(x => x === a ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')); if (p) p.habis(); isi.replaceChildren(p = panel(d || {})); brs.scrollLeft = a.offsetLeft - brs.offsetLeft - (brs.clientWidth - a.offsetWidth) / 2; };
  a.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); buka1(); });
  r.addEventListener('click', e => { const x = e.target.closest && e.target.closest('nav a'); if (x && x !== a) { sec.hidden = true; a.removeAttribute('aria-current'); if (p) { p.habis(); p = null; isi.replaceChildren(); } } });
  for (const id of ['lat', 'lon', 'gpsL', 'port']) { const e = r.getElementById(id); if (e) e.addEventListener('change', () => { if (!sec.hidden) buka1(); }); }                       // posisi diisi manual: hitung ulang
  if (mau) { const d = mau; mau = null; buka1(d); }
}
const kait = k => { if (!k || k.langit || !k.mount) return; const m0 = k.mount; k.langit = true; k.mount = (host, o) => { const app = m0(host, o); try { sisip(host); } catch (e) { NK.log && NK.log('error', 'langit', e && e.message); } return app; }; };
if (NK.navkalk) kait(NK.navkalk); else { let v; Object.defineProperty(NK, 'navkalk', { configurable: true, enumerable: true, get: () => v, set: x => { v = x; kait(x); } }); }

/* pemandu suara di MENU (98-narasi): penjelasan untuk bagian ini, dibacakan JARVIS atau FRIDAY saat tabnya diketuk */
if (NK.narasi && NK.narasi.TAB && NK.narasi.TAB.anjungan) NK.narasi.TAB.anjungan.rasi = ['Rasi bintang. Arahkan kamera ke langit, lalu garis dan nama rasinya muncul langsung di layar.',
  async () => { await muat(); await posisi(); hAt = 0; hitung(Date.now()); const a = Object.values(B.rasi).filter(c => c.bt[0] && c.bt[0].m < 1.700 && altaz(c.p.e).alt > 20).sort((x, y) => x.bt[0].m - y.bt[0].m).slice(0, 3).map(c => c.n); return (!a.length ? '' : (gelap() ? 'Sekarang di atas Anda ada ' : 'Langit masih terang. Di balik cahayanya ada ') + (a.length > 1 ? a.slice(0, -1).join(', ') + (a.length > 2 ? ', dan ' : ' dan ') : '') + a[a.length - 1] + '.'); },
  LAPTOP ? 'Di laptop, langit digambar mengikuti arah laptop, karena kameranya menghadap ke Anda.' : 'Mula-mula pegang ponsel mendatar selama dua detik, supaya arah kompasnya tenang. Setelah itu angkat ke langit.', 'Bila kamera menangkap sedikitnya empat bintang, arahnya saya cocokkan sendiri. Bila garisnya belum pas, ketuk Paskan, lalu bidik Bulan atau satu bintang terang. Ini sering perlu di kapal baja.', 'Semuanya bisa dipakai tanpa internet.'];
if (NK.narasi && NK.narasi.PANEL && Array.isArray(NK.narasi.PANEL.anjungan)) NK.narasi.PANEL.anjungan = NK.narasi.PANEL.anjungan.map(t => typeof t === 'string' ? t.replace('Ada kompas, gyro', 'Ada kompas, rasi bintang, gyro').replace('compass, gyro', 'compass, constellations, gyro') : t);

/* =============== perintah suara dan ketikan =============== */
const ALIAS = { 'salib selatan': 'Cru', 'layang layang': 'Cru', 'gubuk penceng': 'Cru', 'lintang gubuk penceng': 'Cru', crux: 'Cru', waluku: 'Ori', orion: 'Ori', biduk: 'UMa', 'bintang biduk': 'UMa', 'beruang besar': 'UMa', 'beruang kecil': 'UMi', scorpio: 'Sco', skorpio: 'Sco', skorpius: 'Sco', kalajengking: 'Sco', kartika: 'Pleiades', 'bintang kartika': 'Pleiades', pleiades: 'Pleiades', bulan: 'Moon', jupiter: 'Jupiter', yupiter: 'Jupiter', venus: 'Venus', 'bintang kejora': 'Venus', kejora: 'Venus', mars: 'Mars', saturnus: 'Saturn', merkurius: 'Mercury', 'bintang utara': 'Polaris', polaris: 'Polaris', sagitarius: 'Sgr', akuarius: 'Aqr', kapricornus: 'Cap', capricorn: 'Cap', taurus: 'Tau', 'awan magellan': 'LMC', 'awan magellan besar': 'LMC', 'awan magellan kecil': 'SMC' };
const LATIN = 'Andromeda Aquarius Aquila Aries Auriga Bootes Cancer Capricornus Carina Cassiopeia Centaurus Cetus Columba Corvus Cygnus Delphinus Draco Eridanus Gemini Grus Hercules Hydra Leo Lepus Libra Lupus Lyra Ophiuchus Pavo Pegasus Perseus Phoenix Pisces Puppis Sagittarius Scorpius Serpens Taurus Tucana Vela Virgo'.split(' '), KODE = 'And Aqr Aql Ari Aur Boo Cnc Cap Car Cas Cen Cet Col Crv Cyg Del Dra Eri Gem Gru Her Hya Leo Lep Lib Lup Lyr Oph Pav Peg Per Phe Psc Pup Sgr Sco Ser Tau Tuc Vel Vir'.split(' ');
LATIN.forEach((n, i) => { ALIAS[n.toLowerCase()] = KODE[i]; }); Object.assign(ALIAS, { 'canis major': 'CMa', 'canis minor': 'CMi', 'ursa major': 'UMa', 'ursa minor': 'UMi', 'corona australis': 'CrA', 'corona borealis': 'CrB', 'piscis austrinus': 'PsA', 'triangulum australe': 'TrA' }); for (const n of NAV) ALIAS[n.toLowerCase()] = n;
function cocok(s) {
  s = rapi(s); if (!s || s.length > 70) return null; let m;
  if (/^(?:(?:buka|tampilkan|lihat|baca|bacakan|kenali|nyalakan|mulai|kamera|fitur|panel) )*(?:rasi bintang|rasi|peta bintang|peta langit|bintang|konstelasi|langit malam|kamera langit|kamera bintang|star map)(?: (?:sekarang|malam ini|di langit|dengan kamera|pakai kamera|lewat kamera))*$/.test(s) && s !== 'rasi' && s !== 'bintang') return { buka: 1 };
  if (/^(?:rasi|bintang|rasi bintang) apa(?: saja)?(?: yang)?(?: (?:ini|itu|terlihat|kelihatan|sekarang|malam ini|di atas|di atas saya))*$/.test(s)) return { buka: 1 };
  if ((m = /^(?:(?:coba|tolong) )?(?:di mana|dimana|cari|carikan|tunjukkan|tunjukan|arah|arahkan ke|letak|posisi|lihat|rasi|rasi bintang)(?: (?:letak|posisi|arah|rasi|rasi bintang|bintang|planet|ke))* (.+?)(?: (?:sekarang|malam ini|di langit|saat ini|ada di mana|di mana))*$/.exec(s)) && ALIAS[m[1]] && !(ALIAS[m[1]] === 'Moon' && /^(?:cari|posisi|letak)$/.test(s))) return { id: ALIAS[m[1]] };
  if ((m = /^(?:jelaskan |terangkan |apa itu |tentang )?rasi(?: bintang)? (.+)$/.exec(s)) && ALIAS[m[1]]) return { id: ALIAS[m[1]] }; return null;
}
const AJ = NK.anjungan;
if (AJ && AJ.match && AJ.act) {
  const m0 = AJ.match, a0 = AJ.act; AJ.match = s => { const m = m0(s); if (m) return m; const k = cocok(s); return k ? { type: 'anjungan', langit: k } : null; };
  AJ.act = async m => {
    const k = m.langit, tag = 'Langit'; if (!k) return a0(m);
    if (k.buka) { tampil(); return { shown: 'Rasi Bintang dibuka. Ketuk “' + (LAPTOP ? 'Ikuti arah laptop' : 'Arahkan kamera ke langit') + '”.', spoken: 'Rasi bintang saya buka. Ketuk tombol ' + (LAPTOP ? 'ikuti arah laptop' : 'arahkan kamera ke langit') + '.', tag }; }
    let b; try { await muat(); await posisi(); hAt = 0; hitung(Date.now()); b = B.rasi[k.id] ? { n: B.rasi[k.id].n, e: B.rasi[k.id].p.e, o: B.rasi[k.id].bt[0], r: 1 } : (o => ({ n: o.n, e: o.e, o }))(B.tata.find(o => o.b === k.id) || B.dso.find(o => o.id === k.id) || B.st.find(s => s.n === k.id)); } catch (e) { const t = (e && e.message) || 'Peta langit gagal dimuat.'; return { shown: t, spoken: t, tag }; }
    tampil(b.r ? { rasi: k.id, cari: k.id } : { cari: k.id }); const p = altaz(b.e), ps = POS.kira ? ' Dihitung untuk Jakarta karena posisi belum terbaca.' : ''; let t;
    if (p.alt >= 0) t = b.n + ' sekarang di ' + arah(p.az) + ', azimut ' + round(p.az) + ' derajat, tinggi ' + round(p.alt) + ' derajat.' + (gelap() ? '' : ' Langit masih terang, jadi belum terlihat.');
    else { let w = null; try { w = b.o && waktu(b.o); } catch (_) {} t = b.n + ' sekarang di bawah cakrawala.' + (w && w.tidak ? ' Dari posisi ini tidak pernah terbit.' : w && w.r ? ' Terbit sekitar pukul ' + jam(w.r) + '.' : ''); }
    return { shown: (t + ps).replace(/ derajat/g, '°'), spoken: t + ps, tag };
  };
}
NK.langit = { buka, tampil, cocok, muat, posisi, almanak, temukan, cocokkan, poros, kePx, tersimpan, get B() { return B; }, get G() { return G; }, get pos() { return POS; }, set pos(p) { POS = p; hAt = 0; }, hitung, altaz, waktu };
})(globalThis.NK = globalThis.NK || {});
