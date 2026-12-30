/* ID NAVY — pog/hitung.js: hitungan papan olah gerak. Murni angka, tanpa tampilan.
   Arah: derajat benar 0-360 searah jarum jam. Jarak: mil laut. Kecepatan: knot. Waktu: jam.
   Vektor: [timur, utara]. Semua kapal dianggap tetap halu dan kecepatannya. */
(function (g) {
'use strict';
const RAD = Math.PI / 180;
const norm = d => ((d % 360) + 360) % 360;
const vek = (arah, r) => [r * Math.sin(arah * RAD), r * Math.cos(arah * RAD)];
const tambah = (a, b) => [a[0] + b[0], a[1] + b[1]];
const kurang = (a, b) => [a[0] - b[0], a[1] - b[1]];
const kali = (a, k) => [a[0] * k, a[1] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const silang = (a, b) => a[0] * b[1] - a[1] * b[0];
const pjg = a => Math.hypot(a[0], a[1]);
const arah = a => norm(Math.atan2(a[0], a[1]) / RAD);
const belok = (dari, ke) => { const d = norm(ke - dari); return d > 180 ? d - 360 : d; };   // + kanan, - kiri

/* Akar kuadrat a k^2 + b k + c = 0, nyata saja, dari besar ke kecil */
function akar(a, b, c) {
  if (Math.abs(a) < 1e-12) return Math.abs(b) < 1e-12 ? [] : [-c / b];
  let D = b * b - 4 * a * c; if (D < 0 && D > -1e-9) D = 0; if (D < 0) return [];
  const s = Math.sqrt(D), h = [(-b + s) / (2 * a), (-b - s) / (2 * a)].sort((x, y) => y - x);
  return h[0] - h[1] < 1e-9 ? [h[0]] : h;
}

/* Kapal berkecepatan S yang harus bergerak relatif searah u terhadap acuan ber-vektor ref: v = ref + k u, |v| = S, k > 0 */
function kejar(ref, u, S) {
  return akar(1, 2 * dot(ref, u), dot(ref, ref) - S * S).filter(k => k > 1e-6).map(k => ({ k, v: tambah(ref, kali(u, k)) }));
}
/* Kecepatan terkecil agar kejar() punya jawaban */
function minimum(ref, u) { const p = dot(ref, u); return p >= 0 ? pjg(ref) : Math.sqrt(Math.max(0, dot(ref, ref) - p * p)); }

/* P = posisi sasaran dari kita, W = gerak relatif sasaran */
function cpa(P, W) {
  const w2 = dot(W, W);
  if (w2 < 1e-6) return { tetap: true, t: 0, C: P, jarak: pjg(P), bar: arah(P) };
  const t = -dot(P, W) / w2, C = tambah(P, kali(W, t));
  return { tetap: false, t, C, jarak: pjg(C), bar: arah(C) };
}

/* Sisi yang dilewati: titik P bergerak W terhadap kapal yang berhalu h. Memotong garis halunya di depan atau di belakang,
   atau lewat sejajar di lambung bila perpotongannya jauh sesudah CPA. */
function sisiLewat(P, W, h) {
  const d = vek(h, 1), k = vek(h + 90, 1), c = cpa(P, W), y = dot(P, k), w = dot(W, k), t = Math.abs(w) < 1e-9 ? -1 : -y / w;
  if (t > 0 && t < Math.max(c.t, 0) * 2.5) return dot(tambah(P, kali(W, t)), d) >= 0 ? 'haluan' : 'buritan';
  return dot(c.C, k) >= 0 ? 'kanan' : 'kiri';
}

/* Angin: a = arah datang angin relatif dari haluan (searah jarum jam) */
function anginBenar(oc, os, a, kec) {
  const O = vek(oc, os), A = vek(oc + a + 180, kec), W = tambah(O, A);
  return { O, A, W, dari: arah(kali(W, -1)), kec: pjg(W) };
}
/* Halu dan kecepatan kapal agar angin relatif datang dari a derajat haluan sebesar fv knot */
function flying(tw, tv, a, fv) {
  const s = fv * Math.sin(a * RAD), c = fv * Math.cos(a * RAD), D = tv * tv - s * s;
  if (D < 0) return [];
  const r = Math.sqrt(D), W = vek(tw + 180, tv);
  return [c - r, c + r].filter((S, i, z) => S >= -1e-9 && (i === 0 || Math.abs(S - z[0]) > 1e-9)).map(S => {
    S = Math.max(0, S);
    const halu = tv < 1e-9 ? 0 : norm(arah(W) - arah([-s, S - c]));
    return { halu, kec: S, V: vek(halu, S), W };
  });
}

/* Halu dan kecepatan sasaran dari pengamatan [{t, P}] (kuadrat terkecil), O = vektor kapal kita */
function gerakSasaran(obs, O) {
  const n = obs.length, tm = obs.reduce((s, o) => s + o.t, 0) / n, Pm = kali(obs.reduce((s, o) => tambah(s, o.P), [0, 0]), 1 / n);
  const q = obs.reduce((s, o) => s + (o.t - tm) ** 2, 0);
  if (n < 2 || q < 1e-10) return null;
  const W = kali(obs.reduce((s, o) => tambah(s, kali(kurang(o.P, Pm), o.t - tm)), [0, 0]), 1 / q);
  const di = t => tambah(Pm, kali(W, t - tm));
  const T = tambah(O, W), t1 = obs[n - 1].t;
  return { W, T, halu: arah(T), kec: pjg(T), P0: di(obs[0].t), P: di(t1), t1, selisih: Math.max(...obs.map(o => pjg(kurang(o.P, di(o.t))))) };
}

/* Pindah dari P1 ke P2 (keduanya dari pemandu) dengan kecepatan S */
function stasiun(G, P1, P2, S) {
  const d = kurang(P2, P1), L = pjg(d);
  if (L < 1e-6) return { diam: true, sol: [] };
  const u = kali(d, 1 / L), f = Math.max(0, Math.min(1, -dot(P1, u) / L)), dekat = pjg(tambah(P1, kali(d, f)));
  return { L, u, dekat, min: minimum(G, u), sol: kejar(G, u, S).map(x => ({ ...x, halu: arah(x.v), t: L / x.k })) };
}
/* Menuju sasaran sampai bertemu */
function intercept(P, T, S) {
  const L = pjg(P), u = kali(P, 1 / L);
  return { L, u, min: minimum(T, u), sol: kejar(T, u, S).map(x => ({ ...x, halu: arah(x.v), t: L / x.k, titik: kali(x.v, L / x.k) })) };
}

/* Manuver sekarang supaya CPA tepat D: ganti halu (kecepatan tetap), atau ganti kecepatan (halu tetap) */
function lewatAman(P, T, oc, os, D) {
  const R = pjg(P); if (R <= D) return null;
  const O = vek(oc, os), hasil = [], sudut = Math.asin(D / R) / RAD, balik = arah(kali(P, -1));
  const isi = (jenis, V) => {
    const c = cpa(P, kurang(T, V)); if (c.tetap || c.t <= 1e-6 || Math.abs(c.jarak - D) > 1e-4) return;
    const x = { jenis, V, halu: jenis === 'kec' ? norm(oc) : arah(V), kec: pjg(V), c, u: arah(kurang(T, V)) }; x.belok = belok(oc, x.halu); x.sisi = pjg(T) < .01 ? '' : sisiLewat(kali(P, -1), kurang(V, T), arah(T));
    if (!hasil.some(y => pjg(kurang(y.V, V)) < 1e-3)) hasil.push(x);
  };
  for (const s of [1, -1]) { const u = vek(balik + s * sudut, 1); kejar(T, kali(u, -1), os).forEach(x => isi('halu', x.v)); }
  const h = vek(oc, 1), A = silang(P, T), B = silang(P, h), D2 = D * D;
  akar(B * B - D2, -2 * A * B + 2 * D2 * dot(T, h), A * A - D2 * dot(T, T)).filter(s => s >= 0).forEach(s => isi('kec', kali(h, s)));
  // lewat buritan dan belok kanan didahulukan
  hasil.sort((a, b) => (a.sisi === 'haluan') - (b.sisi === 'haluan') || (a.jenis === 'kec') - (b.jenis === 'kec') || (a.belok < -.5) - (b.belok < -.5) || Math.abs(a.belok) - Math.abs(b.belok) || Math.abs(a.kec - os) - Math.abs(b.kec - os));
  return { kini: cpa(P, kurang(T, O)), sol: hasil };
}

/* Beaufort dari knot */
const beaufort = k => [1, 4, 7, 11, 17, 22, 28, 34, 41, 48, 56, 64].filter(b => k >= b).length;

(g.NK = g.NK || {}).pogHitung = { norm, vek, tambah, kurang, kali, dot, pjg, arah, belok, cpa, anginBenar, flying, gerakSasaran, stasiun, intercept, lewatAman, sisiLewat, beaufort };
})(typeof window === 'undefined' ? globalThis : window);
