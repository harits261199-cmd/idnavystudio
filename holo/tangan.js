/* ID NAVY — tangan.js
   Lengan dan tangan hologram: rangka 16 tulang per tangan, lengan jaket, dan gerakan untuk tiap emosi.
   Hanya tampilan. Model tangan: WebXR Input Profiles generic-hand (c) 2019 Amazon, lisensi MIT (LISENSI-TANGAN.txt).
   Semua gerakan ditulis untuk tangan KANAN: x negatif = sisi badannya sendiri, y ke atas, z ke arah penonton (cm). Tangan kiri = cerminannya. */
(function (NK) {
'use strict';
var S = Math.sin, C = Math.cos, PI = Math.PI, clamp = function (x, a, b) { return x < a ? a : x > b ? b : x; }, mix = function (a, b, k) { return a + (b - a) * k; };
var add = function (a, b, k) { k = k == null ? 1 : k; return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }, dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; };
var cross = function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }, nrm = function (a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/* matriks 3x3 per kolom: [X, Y, Z] */
var mul = function (m, v) { return [m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2], m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2], m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2]]; };
var mm = function (a, b) { return [mul(a, b[0]), mul(a, b[1]), mul(a, b[2])]; };
function putar(ax, t) { var c = C(t), s = S(t), k = 1 - c, x = ax[0], y = ax[1], z = ax[2]; return [[c + x * x * k, y * x * k + z * s, z * x * k - y * s], [x * y * k - z * s, c + y * y * k, z * y * k + x * s], [x * z * k + y * s, y * z * k - x * s, c + z * z * k]]; }
function keQ(m) { var a = m[0][0], b = m[1][1], c = m[2][2], t = a + b + c, s, q; if (t > 0) { s = Math.sqrt(t + 1) * 2; q = [(m[1][2] - m[2][1]) / s, (m[2][0] - m[0][2]) / s, (m[0][1] - m[1][0]) / s, s / 4]; } else if (a > b && a > c) { s = Math.sqrt(1 + a - b - c) * 2; q = [s / 4, (m[1][0] + m[0][1]) / s, (m[2][0] + m[0][2]) / s, (m[1][2] - m[2][1]) / s]; } else if (b > c) { s = Math.sqrt(1 + b - a - c) * 2; q = [(m[1][0] + m[0][1]) / s, s / 4, (m[2][1] + m[1][2]) / s, (m[2][0] - m[0][2]) / s]; } else { s = Math.sqrt(1 + c - a - b) * 2; q = [(m[2][0] + m[0][2]) / s, (m[2][1] + m[1][2]) / s, s / 4, (m[0][1] - m[1][0]) / s]; } return q; }
function keM(q) { var x = q[0], y = q[1], z = q[2], w = q[3]; return [[1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)], [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]]; }
function campurQ(a, b, k) { var d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = d < 0 ? -1 : 1, q = [0, 0, 0, 0], l = 0, i; for (i = 0; i < 4; i++) { q[i] = a[i] + (b[i] * s - a[i]) * k; l += q[i] * q[i]; } l = Math.sqrt(l); for (i = 0; i < 4; i++) q[i] /= l; return q; }

/* jari: [jempol, telunjuk, tengah, manis, kelingking] 0 lurus … 1 mengepal; r = renggang; o = jempol menyeberang telapak */
var JARI = {
  santai: { j: [.18, .20, .27, .33, .38], r: .1, o: .15 }, buka: { j: [-.05, .02, .02, .03, .05], r: .55, o: .04 }, rata: { j: [.16, .04, .03, .04, .06], r: -1, o: .12 }, tegak: { j: [.1, .0, .0, .0, .02], r: -.55, o: 0 },
  kepal: { j: [.62, .97, 1, 1, .98], r: -.5, o: .95 }, tunjuk: { j: [.62, .0, .97, 1, 1], r: -.3, o: .95 }, jempol: { j: [-.28, .97, 1, 1, .98], r: -.5, o: -.35 }, dua: { j: [.7, .0, .0, 1, 1], r: 1.15, o: 1.05 },
  dagu: { j: [.05, .06, .62, .74, .80], r: 0, o: .1 }, usap: { j: [.30, .16, .55, .66, .72], r: 0, o: .3 }, genggam: { j: [.35, .52, .55, .57, .58], r: -.4, o: .55 }, cakar: { j: [.25, .36, .38, .40, .42], r: .5, o: .1 }, tudung: { j: [.22, .13, .15, .18, .22], r: .8, o: .1 }
};
var w = function (t, h, f) { return S(t * h * 2 * PI + (f || 0)); }, lunak = function (x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
/* p = pergelangan; atau u = titik sentuh (uj: 1 ujung telunjuk, 2 ujung jari tengah, 9 telapak). f = arah jari, n = arah telapak, s = arah siku dari pergelangan, k = 1 menempel pada kepala.
   g(t, o) = gerak: o.p geser, o.r putar di pergelangan [tekuk, pilin, ayun], o.j tekuk jari, o.k tampil 0..1 */
var DADA = { u: [3.2, -17.2, 13.2], uj: 9, f: [.90, .42, .06], n: [.10, .02, -1], j: 'rata', s: [-.62, -.70, -.16] };
var D = function (a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; };
var GERAK = {
  ramah: { R: { p: [-13.7, -13.3, 13], f: [-.05, 1, .08], n: [.12, 0, 1], j: 'buka', g: function (t, o) { var a = 1 - lunak((t - 3.2) / 1) * .75; o.r[2] = w(t, 1.55) * .28 * a; o.p[0] = w(t, 1.55, .5) * -1.2 * a; } } },
  senang: { K: { p: [-3.6, -21.5, 17], f: [.16, .95, .22], n: [1, -.12, .02], j: 'tegak', g: function (t, o) { var c = Math.pow(Math.abs(w(t, 1.15)), .7); o.p[0] = -5.2 * c; o.r[1] = -.18 * c; } } },
  gembira: { K: { p: [-16.4, -9, 13], f: [-.06, 1, .02], n: [.16, 0, 1], j: 'buka', g: function (t, o) { o.p[1] = Math.abs(w(t, 1.1)) * 3.2; o.r[2] = w(t, 2.2) * .13; } }, bahu: 1.2 },
  tertawa: { R: D(DADA, { g: function (t, o) { o.p[1] = Math.abs(w(t, 2.4)) * .7; o.p[2] = Math.abs(w(t, 2.4)) * .35; } }), L: { p: [-14.8, -15.5, 14], f: [-.06, 1, .10], n: [.22, .0, .98], j: 'buka', g: function (t, o) { o.p[1] = Math.abs(w(t, 2.4, .4)) * 2; o.r[0] = w(t, 2.4) * .16; } }, bahu: .8 },
  bangga: { R: { u: [4.6, -17, 13.6], uj: 8, f: [.90, .42, .10], n: [.06, .06, -1], j: 'kepal', s: [-.62, -.70, -.16], g: function (t, o) { var h = Math.exp(-Math.max(0, t - .5) * 7) * S(Math.max(0, t - .5) * 22); o.p[2] = Math.abs(h) * 2.6; } } },
  kagum: { K: { u: [-7.0, .9, 7.4], uj: 2, k: 1, f: [.10, .985, -.10], n: [.80, -.05, -.55], j: 'tudung', s: [-.40, -.88, .16], g: function (t, o) { o.p[0] = -.25 + w(t, .35) * .25; } } },
  terharu: { R: D(DADA, { u: [3.4, -16.6, 15.6], g: function (t, o) { o.p[2] = w(t, .32) * .35; } }), L: D(DADA, { u: [2.2, -18.4, 13.0], f: [.80, .59, .04], g: function (t, o) { o.p[2] = w(t, .32) * .3; } }) },
  syukur: { R: D(DADA, { g: function (t, o) { o.p[1] = w(t, .3) * .3; } }) },
  lega: { R: { u: [2.8, 7.9, 12.4], uj: 2, k: 1, f: [.93, .36, .10], n: [.10, -.02, -1], j: 'rata', s: [-.60, -.76, .10], g: function (t, o) { var a = lunak((t - .45) / 1.0), b = lunak((t - 1.45) / .5); o.p = [-6.6 * a - .5 * b, -1.0 * a - 9 * b, 1.2 * a + 2.2 * b]; o.r = [-.35 * b, .5 * b, -.5 * b]; o.j = .22 * b; o.k = 1 - lunak((t - 2.5) / .8); } }, bahu: -.6 },
  jenaka: { R: { p: [-15.5, -12.5, 12.5], f: [.16, 1, .04], n: [.18, 0, 1], j: 'dua', g: function (t, o) { o.r[2] = w(t, 1.2) * .16; o.p[1] = Math.abs(w(t, .6)) * .8; } } },
  yakin: { R: { p: [-12.6, -17.6, 17.5], f: [.62, .02, .78], n: [.78, .0, -.62], j: 'jempol', s: [-.42, -.72, -.55], g: function (t, o) { var h = lunak(t / .5) * Math.exp(-Math.max(0, t - .45) * 5); o.p[2] = h * 2.6; o.p[1] = h * 1.5 + w(t, .5) * .25; } } },
  fokus: { K: { u: [-.30, -7.0, 17.6], uj: 2, f: [.34, .93, .06], n: [.92, -.34, .04], j: 'tudung', s: [-.62, -.74, -.12], g: function (t, o) { o.j = Math.max(0, w(t, .55)) * .05; } } },
  berpikir: { R: { u: [-5.3, .2, 9.6], uj: 1, k: 1, f: [.10, .985, -.06], n: [.62, .02, -.78], j: 'dagu', s: [-.36, -.92, .12], g: function (t, o) { var d = Math.max(0, w(t, 1.1)); o.jt = -.13 * d * (w(t, .16) > -.2 ? 1 : 0); } } },
  penasaran: { R: { u: [-1.6, -7.4, 12.2], uj: 1, k: 1, f: [.30, .95, -.06], n: [.34, -.05, -.94], j: 'usap', s: [-.46, -.86, .10], g: function (t, o) { o.jt = -.12 * Math.max(0, w(t, .9)); } } },
  ide: { R: { p: [-15.5, -12.5, 13.5], f: [.05, 1, .06], n: [.35, -.02, .94], j: 'tunjuk', g: function (t, o) { var h = Math.exp(-Math.max(0, t - .35) * 4) * lunak(t / .35); o.p[1] = h * 4.2 + w(t, .6) * .3; } } },
  ragu: { R: { p: [-13.5, -14.5, 16.5], f: [.80, .10, .58], n: [.04, -.99, .10], j: 'tegak', s: [-.52, -.82, -.22], g: function (t, o) { o.r[1] = w(t, 1.15) * .52; o.p[1] = w(t, 2.3) * .3; } } },
  bingung: { R: { u: [-7.4, 9.2, 5.6], uj: 2, k: 1, f: [.52, .84, -.12], n: [.80, -.50, -.34], j: 'cakar', s: [-.40, -.86, .32], g: function (t, o) { var a = Math.max(0, w(t, .22, .9)) > .05 ? 1 : 0; o.j = w(t, 3.0) * .10 * a; o.p[1] = w(t, 3.0) * .5 * a; } } },
  curiga: { R: { p: [8.2, -18.2, 17.2], f: [.86, .06, -.50], n: [-.50, -.06, -.86], j: 'tudung', s: [-.985, -.16, -.05], g: function (t, o) { o.j = Math.max(0, w(t, .5)) * .10; } }, L: { p: [6.2, -20.8, 14.2], f: [.93, .06, -.36], n: [-.36, -.05, -.93], j: 'santai', s: [-.985, -.10, .10] } },
  siaga: { R: { p: [-12.5, -13.5, 19.5], f: [-.03, 1, -.04], n: [.10, .03, 1], j: 'tegak', s: [-.34, -.86, -.38], g: function (t, o) { var h = lunak(t / .3) * Math.exp(-Math.max(0, t - .3) * 5); o.p[2] = h * 4; o.p[0] = w(t, .4) * .2; } } },
  tegas: { R: { p: [-12.0, -17.0, 18.5], f: [.24, .68, .69], n: [.95, -.04, -.30], j: 'rata', s: [-.52, -.74, -.42], g: function (t, o) { var f = (t * 1.05) % 1, a = f < .18 ? -lunak(f / .18) : -1 + lunak((f - .18) / .6); o.p[1] = a * 4.2 + 1.5; o.r[0] = a * .24; } } },
  semangat: { K: { p: [-15.6, -12.5, 13], f: [.10, .98, -.02], n: [.70, .02, -.70], j: 'kepal', g: function (t, o) { var f = (t * 1.35) % 1, a = f < .45 ? lunak(f / .45) : 1 - lunak((f - .45) / .30); o.p[1] = a * 4.6 - 1.2; } }, bahu: .7 },
  hormat: { R: { u: [-6.7, 5.3, 9.6], uj: 2, k: 1, f: [.735, .675, .02], n: [.52, -.55, -.65], j: 'rata', s: [-.60, -.76, .24], g: function (t, o) { } } },
  terkejut: { K: { p: [-16.3, -12.5, 13.5], f: [-.04, .99, .06], n: [.20, .02, .98], j: 'buka', g: function (t, o) { var h = Math.exp(-t * 2.6); o.p[1] = h * 3.4; o.p[2] = -h * 1.5; o.r[2] = w(t, 5) * .02; } }, bahu: 1.4 },
  khawatir: { R: { p: [-7.6, -19.2, 17.2], f: [.80, .52, .24], n: [.42, -.26, -.87], j: 'genggam', s: [-.72, -.66, -.18], g: function (t, o) { o.r[1] = w(t, .75) * .10; o.p[0] = w(t, .75) * .35; } }, L: { p: [-7.0, -19.8, 15.2], f: [.84, .44, .32], n: [.36, -.02, -.93], j: 'kepal', s: [-.72, -.66, -.18], g: function (t, o) { o.r[1] = w(t, .75) * -.08; o.p[0] = w(t, .75) * .35; } }, bahu: .5 },
  takut: { K: { p: [-10.2, -17.5, 17], f: [.05, .99, .10], n: [.14, -.10, .98], j: 'cakar', g: function (t, o) { o.p = [w(t, 8.5) * .16, w(t, 7.3, 1) * .18, 0]; o.r[2] = w(t, 9.1) * .025; o.j = w(t, 6.7) * .03; } }, bahu: 2 },
  empati: { R: D(DADA, {}), L: { p: [-15.2, -18.0, 17.0], f: [.16, .44, .88], n: [.02, .89, -.45], j: 'santai', s: [-.42, -.72, -.55], g: function (t, o) { o.p[1] = w(t, .3) * .5; o.p[2] = lunak(t / 1.2) * 1.5; } } },
  sedih: { R: { u: [-3.3, .9, 10.6], uj: 1, k: 1, f: [.42, .905, -.04], n: [.42, -.24, -.87], j: 'usap', s: [-.50, -.84, .10], g: function (t, o) { var f = (t % 4.6) / 4.6, a = lunak((f - .16) / .30); o.p = [-3.0 * a, -1.6 * a, -.9 * a]; o.k = f > .78 ? 1 : 1; } }, bahu: -.8 },
  kecewa: { R: { u: [1.0, 7.4, 12.0], uj: 2, k: 1, f: [.50, .865, -.02], n: [.26, -.12, -.955], j: 'tudung', s: [-.50, -.84, .16], g: function (t, o) { o.r[2] = w(t, .4) * .03; } }, bahu: -.9 },
  menyesal: { K: { p: [-2.95, -21.5, 16.5], f: [.012, .985, .16], n: [1, -.012, 0], j: 'rata', s: [-.72, -.68, -.12], g: function (t, o) { o.p[1] = w(t, .28) * .3; } }, bahu: -.4 },
  malu: { R: { u: [4.4, -1.6, 11.8], uj: 2, k: 1, f: [.80, .60, -.02], n: [.16, -.18, -.97], j: 'tudung', s: [-.58, -.80, .10], g: function (t, o) { o.j = w(t, .6) * .03; } }, bahu: .9 },
  kesal: { R: { u: [-6.6, 4.6, 7.8], uj: 1, k: 1, f: [.42, .90, -.10], n: [.80, -.38, -.46], j: 'usap', s: [-.52, -.83, .18], g: function (t, o) { o.p = [w(t, .9) * .32, w(t, .9, 1.57) * .32, 0]; } } },
  marah: { K: { p: [-14.0, -15.5, 16.5], f: [.28, .95, .04], n: [.52, -.12, -.85], j: 'kepal', s: [-.46, -.82, -.34], g: function (t, o) { o.p = [w(t, 9.3) * .16, w(t, 8.1, 1) * .20 + Math.max(0, w(t, .5)) * 1.6, 0]; } }, bahu: 1.1 },
  jijik: { R: { p: [-13.4, -13, 18.5], f: [.04, 1, -.02], n: [-.10, .02, 1], j: 'tegak', s: [-.36, -.86, -.34], g: function (t, o) { o.r[2] = w(t, 1.25) * .30; o.p[0] = w(t, 1.25, .4) * -.9; } }, L: { p: [-12.5, -18.5, 16.5], f: [.16, .98, .02], n: [.06, -.02, 1], j: 'tegak' } },
  lelah: { R: { u: [1.6, 7.6, 12.2], uj: 2, k: 1, f: [.80, .58, .10], n: [.12, -.02, -.99], j: 'tudung', s: [-.56, -.80, .12], g: function (t, o) { var f = (t % 5.2) / 5.2, a = lunak((f - .14) / .36), b = lunak((f - .80) / .16); a *= 1 - b; o.p = [-7.4 * a, -.9 * a, -1.6 * a]; } }, bahu: -1.4 },
  ngantuk: { R: { u: [2.6, -3.0, 14.2], uj: 2, k: 1, f: [.70, .71, .02], n: [.16, -.10, -.98], j: 'tudung', s: [-.54, -.83, .06], g: function (t, o) { var f = t % 7.5, a = lunak((f - .35) / .6) * (1 - lunak((f - 3.5) / .7)); o.k = a; var d = f > 1.3 && f < 3.1 ? Math.max(0, w(f - 1.3, 1.7)) : 0; o.r[0] = -.22 * d; } }, bahu: -.5 }
};
var KET = {"tenang": "Turun, tidak tampil.", "ramah": "Melambai.", "senang": "Bertepuk tangan pelan.", "gembira": "Kedua tangan terangkat terbuka.", "tertawa": "Satu tangan di dada, satu lagi terangkat.", "bangga": "Kepalan menepuk dada.", "kagum": "Kedua telapak menempel di pipi.", "terharu": "Kedua tangan bertumpuk di dada.", "syukur": "Tangan kanan di dada sambil menunduk.", "lega": "Jari mengusap dahi, lalu turun.", "jenaka": "Dua jari membentuk huruf V.", "yakin": "Mengacungkan jempol.", "fokus": "Ujung jari kedua tangan bertemu di depan dada.", "berpikir": "Telunjuk mengetuk pipi.", "penasaran": "Telunjuk menyentuh dagu.", "ide": "Telunjuk terangkat.", "ragu": "Telapak bergoyang, tanda belum pasti.", "bingung": "Menggaruk kepala.", "curiga": "Bersedekap.", "siaga": "Telapak ke depan, tanda berhenti.", "tegas": "Telapak tegak menebas ke bawah.", "semangat": "Kedua kepalan dipompa.", "hormat": "Hormat militer dengan tangan kanan.", "terkejut": "Kedua telapak terangkat terbuka.", "khawatir": "Kedua tangan saling menggenggam.", "takut": "Kedua telapak menahan di depan badan, gemetar.", "empati": "Satu tangan di dada, satu lagi terulur.", "sedih": "Telunjuk menyeka air mata.", "kecewa": "Telapak menutup sebagian wajah.", "menyesal": "Telapak dikatupkan, memohon maaf.", "malu": "Telapak menutup mulut.", "kesal": "Telunjuk memijat pelipis.", "marah": "Kedua kepalan terangkat, bergetar.", "jijik": "Kedua telapak menolak.", "lelah": "Telapak mengusap dahi dan mata.", "ngantuk": "Telapak menutup mulut saat menguap."};
var TURUN = { p: [-16.8, -50, 8], f: [.06, -.55, .84], n: [.96, .05, 0], j: 'santai', s: [-.12, -.99, -.12] };

function Rangka(J) {
  function b(k, T) { var s = atob(J[k]), u = new Uint8Array(s.length); for (var i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); return new T(u.buffer); }
  var i, q = b('pos', Int16Array), n = b('nor', Int8Array); this.J = J; this.n = J.n; this.P = new Float32Array(q.length); this.N = new Float32Array(n.length); for (i = 0; i < q.length; i++) { this.P[i] = q[i] * J.q / 32767; this.N[i] = n[i] / 127; }
  this.bn = b('bn', Uint8Array); this.wt = b('wt', Uint8Array); this.ao = b('ao', Uint8Array); var I = b('idx', Uint16Array), W = b('wire', Uint16Array);
  // lengan jaket: selongsong 30 cincin x 28 titik mengikuti bahu → siku → pergelangan, ujungnya manset berlipat ke dalam
  this.ring = 34; this.seg = 28; this.ns = this.ring * (this.seg + 1); this.nv = this.n * 2 + this.ns * 2; this.V = new Float32Array(this.nv * 6); this.U = new Float32Array(this.nv * 4);
  var idx = [], wr = [], s, r, g, o, v; for (s = 0; s < 2; s++) { o = s * this.n; for (i = 0; i < I.length; i++) idx.push(I[i] + o); for (i = 0; i < W.length; i++) wr.push(W[i] + o); for (i = 0; i < this.n; i++) { v = (o + i) * 4; this.U[v] = 0; this.U[v + 1] = this.ao[i] / 255; this.U[v + 2] = this.P[i * 3 + 1]; } }
  for (s = 0; s < 2; s++) { o = this.n * 2 + s * this.ns; for (r = 0; r < this.ring - 1; r++) for (g = 0; g < this.seg; g++) { var a = o + r * (this.seg + 1) + g, c = a + this.seg + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); } }
  this.idx = new Uint16Array(idx); this.wire = new Uint16Array(wr);
  this.sisi = [0, 1].map(function () { return { p: TURUN.p.slice(), v: [0, 0, 0], q: keQ(basis(TURUN)), j: JARI.santai.j.slice(), r: .1, o: .15, s: nrm(TURUN.s), h: 0, a: 0, g: { p: [0, 0, 0], r: [0, 0, 0], j: 0, jt: 0 }, u: null, uj: 9 }; });
  this.bahu = [0, 0]; this.ba = new Float32Array(16); this.ada = false; this.id = null; this.sudut = [0, 0];
}
function basis(o) { var y = nrm(o.f), z = nrm(add(o.n, y, -dot(o.n, y))), x = cross(y, z); return [x, y, z]; }
/* tulang jari di ruang baku tangan → [m3, geser] per tulang */
Rangka.prototype.tulang = function (st, jt) {
  var J = this.J, B = [[[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [0, 0, 0]]], i, f, k, S_ = [1.48, 1.72, 1.12], sp = [0, -.15, -.02, .10, .22], rp = [0, .12, .035, -.205, -.345];
  function sambung(i, m) { var p = B[J.par[i]], a = J.at[i], R = mm(p[0], m); B[i] = [R, add(add(mul(p[0], a), p[1]), mul(R, a), -1)]; }
  sambung(1, mm(putar([0, 1, 0], -.95 * st.o), putar(J.ax[1], .30 * Math.max(0, st.j[0]) + .25 * Math.min(0, st.o)))); sambung(2, putar(J.ax[2], .75 * st.j[0])); sambung(3, putar(J.ax[3], 1.05 * st.j[0]));
  for (f = 1; f < 5; f++) for (k = 0; k < 3; k++) { i = 4 + (f - 1) * 3 + k; var c = st.j[f] + (f === 1 ? jt : 0) + st.g.j; var m = putar(J.ax[i], S_[k] * c); if (!k) m = mm(putar([0, 0, 1], (st.r > 0 ? sp[f] * st.r : rp[f] * -st.r) * (1 - clamp(c, 0, 1) * .6)), m); sambung(i, m); }
  return B;
};
/* satu langkah: id emosi, waktu sejak mulai, k kekuatan, kepala {a:[pitch,yaw,roll], s:[x,y,z]}, taraf suara, ukuran tubuh */
Rangka.prototype.langkah = function (dt, id, t, k, kpl, lv, wanita) {
  var G = k > .12 && GERAK[id] || null, uk = wanita ? .90 : 1, kq = 1 - Math.exp(-dt * 8.5), kj = 1 - Math.exp(-dt * 11), s, i, ada = false, bh = G && G.bahu || 0; this.id = id; this.uk = uk;
  for (s = 0; s < 2; s++) {
    var st = this.sisi[s], P = G ? (s ? G.L : G.R) || G.K : null, o = { p: [0, 0, 0], r: [0, 0, 0], j: 0, jt: 0, k: 1 }; if (P && P.g) P.g(t, o); if (P && o.k < .5) { P = null; }
    var T = P || TURUN, F = JARI[T.j], b = basis(T), q = keQ(b); st.q = campurQ(st.q, q, kq); for (i = 0; i < 5; i++) st.j[i] += (F.j[i] - st.j[i]) * kj; st.r += (F.r - st.r) * kj; st.o += (F.o - st.o) * kj;
    st.h += ((T.k || 0) - st.h) * kq; st.a += ((P ? 1 : 0) - st.a) * (1 - Math.exp(-dt * 6)); var ke = nrm(T.s || add([-.34, -.72, -.20], b[1], -.62)); for (i = 0; i < 3; i++) st.s[i] += (ke[i] - st.s[i]) * kq;
    // gerak berulang baru penuh sesudah tangan sampai; m = kekuatan
    var m = P ? clamp((st.a - .35) / .5, 0, 1) * Math.min(1, .35 + k * .65) : 0, kg = 1 - Math.exp(-dt * 26); for (i = 0; i < 3; i++) { st.g.p[i] += (o.p[i] * m - st.g.p[i]) * kg; st.g.r[i] += (o.r[i] * m - st.g.r[i]) * kg; } st.g.j += (o.j * m - st.g.j) * kg; st.g.jt += (o.jt * m - st.g.jt) * kg;
    var M = keM(st.q), B = this.tulang(st, 0), tp;
    if (T.u) { var uj = T.uj; tp = uj === 9 ? [0, 8.2, 1.7] : uj === 8 ? [0, 9.4, 3.6] : add(mul(B[uj * 3 + 3][0], this.J.tips[uj]), B[uj * 3 + 3][1]); tp = add(T.u, mul(M, [tp[0] * uk, tp[1] * uk, tp[2] * uk]), -1); } else tp = [T.p[0] * (wanita ? .93 : 1), T.p[1], T.p[2] * (wanita ? .95 : 1)];
    // pegas teredam kritis: cepat berangkat, lembut sampai
    var om = P ? 6.8 : 4.8; for (i = 0; i < 3; i++) { var a = om * om * (tp[i] - st.p[i]) - 2 * om * st.v[i]; st.v[i] += a * dt; st.p[i] += st.v[i] * dt; }
    var p = add(st.p, st.g.p); p[1] += lv * .7 * st.a; if (st.g.r[0] || st.g.r[1] || st.g.r[2]) M = mm(M, mm(putar([0, 0, 1], st.g.r[2]), mm(putar([1, 0, 0], st.g.r[0]), putar([0, 1, 0], st.g.r[1])))); B = this.tulang(st, st.g.jt);
    var e = nrm(st.s), sg = s ? -1 : 1;
    // cermin untuk tangan kiri, lalu ikut kepala bila menempel di wajah
    var keDunia = function (v) { return [v[0] * sg, v[1], v[2]]; }, X = keDunia(p), A = [keDunia(M[0]), keDunia(M[1]), keDunia(M[2])], el = keDunia(e);
    if (st.h > .01) { var kp = function (v, titik) { var u = titik ? [v[0], v[1] + 7, v[2] + 1] : v; u = ry(rx(rz(u, kpl.a[2]), kpl.a[0]), kpl.a[1]); if (titik) u = [u[0] + kpl.s[0], u[1] - 7 + kpl.s[1], u[2] - 1 + kpl.s[2]]; return [mix(v[0], u[0], st.h), mix(v[1], u[1], st.h), mix(v[2], u[2], st.h)]; }; X = kp(X, 1); A = [kp(A[0]), kp(A[1]), kp(A[2])]; }
    st.X = X; st.A = A; st.B = B; st.E = add(X, el, (wanita ? 22.5 : 24.5)); st.uk = uk; st.sg = sg; this.sudut[s] = Math.acos(clamp(-dot(el, nrm(A[1])), -1, 1)) * 57.3; if (X[1] + 19 * uk > -27) ada = true;
    var pt = add(X, A[1], 7 * uk), uj_ = add(X, A[1], 14 * uk), z = s * 8, vis = clamp((X[1] + 34) / 8, 0, 1); this.ba.set([pt[0] + 2.0, pt[1] - 2.4, pt[2] - 3, 9.5 * vis * uk, uj_[0] + 1.6, uj_[1] - 2, uj_[2] - 2.6, 6.5 * vis * uk], z);
  }
  var kb = 1 - Math.exp(-dt * 5); for (s = 0; s < 2; s++) this.bahu[s] += (bh * Math.min(1, k) + clamp((this.sisi[s].E[1] + 30) * .06, 0, 1.2) * this.sisi[s].a - this.bahu[s]) * kb; this.ada = ada; this.laju = Math.max(Math.abs(this.sisi[0].v[0]) + Math.abs(this.sisi[0].v[1]), Math.abs(this.sisi[1].v[0]) + Math.abs(this.sisi[1].v[1]));
};
function rx(p, a) { var c = C(a), s = S(a); return [p[0], c * p[1] - s * p[2], s * p[1] + c * p[2]]; } function ry(p, a) { var c = C(a), s = S(a); return [c * p[0] + s * p[2], p[1], -s * p[0] + c * p[2]]; } function rz(p, a) { var c = C(a), s = S(a); return [c * p[0] - s * p[1], s * p[0] + c * p[1], p[2]]; }
function W_y(st) { return st.X[1]; }
/* hitung titik: kulit tangan mengikuti tulang, lengan jaket mengikuti lengkung siku */
Rangka.prototype.bentuk = function (wanita) {
  var tb = wanita ? .02 : .13, V = this.V, n = this.n, P = this.P, N = this.N, bn = this.bn, wt = this.wt, s, i, j, z = 0;
  for (s = 0; s < 2; s++) {
    if (this.sisi[s].X[1] < -44 && this.sisi[s].tak) { z += n * 6; continue; } this.sisi[s].tak = this.sisi[s].X[1] < -44;                       // tangan yang sedang turun tidak dihitung
    var st = this.sisi[s], A = st.A, X = st.X, uk = st.uk, F = new Float32Array(16 * 12);
    for (i = 0; i < 16; i++) { var R = mm(A, st.B[i][0]), g = add(X, mul(A, st.B[i][1]), uk); F.set([R[0][0], R[0][1], R[0][2], R[1][0], R[1][1], R[1][2], R[2][0], R[2][1], R[2][2], g[0], g[1], g[2]], i * 12); }
    for (i = 0; i < n; i++) {
      var a = i * 3, nx = N[a], ny = N[a + 1], nz = N[a + 2], x = P[a] * uk + nx * tb, y = P[a + 1] * uk + ny * tb, w_ = P[a + 2] * uk + nz * tb, X0 = 0, Y0 = 0, Z0 = 0, A0 = 0, B0 = 0, C0 = 0;
      for (j = 0; j < 3; j++) { var k = wt[a + j]; if (!k) break; k /= 255; var m = bn[a + j] * 12; X0 += k * (F[m] * x + F[m + 3] * y + F[m + 6] * w_ + F[m + 9]); Y0 += k * (F[m + 1] * x + F[m + 4] * y + F[m + 7] * w_ + F[m + 10]); Z0 += k * (F[m + 2] * x + F[m + 5] * y + F[m + 8] * w_ + F[m + 11]); A0 += k * (F[m] * nx + F[m + 3] * ny + F[m + 6] * nz); B0 += k * (F[m + 1] * nx + F[m + 4] * ny + F[m + 7] * nz); C0 += k * (F[m + 2] * nx + F[m + 5] * ny + F[m + 8] * nz); }
      V[z++] = X0; V[z++] = Y0; V[z++] = Z0; var l = 1 / (Math.sqrt(A0 * A0 + B0 * B0 + C0 * C0) || 1); V[z++] = A0 * l; V[z++] = B0 * l; V[z++] = C0 * l;
    }
  }
  var U = this.U, rn = this.ring, sn = this.seg, fr = wanita ? .86 : 1, uz = n * 2 * 4;
  for (s = 0; s < 2; s++) {
    st = this.sisi[s]; var sg = st.sg, bh = [-sg * (wanita ? 11 : 13), -20.6 + this.bahu[s], -2.2], vis = clamp((W_y(st) + 48) / 14, 0, 1), E = st.E, W = st.X, dl = nrm(add(W, E, -1)), at = nrm(add(E, bh, -1)), pg = add(W, dl, -.2), up = Math.min(9, .45 * Math.sqrt(dot(add(E, bh, -1), add(E, bh, -1)))), q0 = add(E, at, -up), q1 = add(E, dl, 8), T = [], pr = null, lp = 0, tot = 0, Q = [], r;
    for (r = 0; r < rn - 4; r++) { var h = r / (rn - 5), c; if (h < .25) c = [mix(bh[0], q0[0], h * 4), mix(bh[1], q0[1], h * 4), mix(bh[2], q0[2], h * 4)]; else if (h < .6) { var b = (h - .25) / .35, b1 = 1 - b; c = [0, 1, 2].map(function (v) { return b1 * b1 * q0[v] + 2 * b1 * b * E[v] + b * b * q1[v]; }); } else c = [0, 1, 2].map(function (v) { return mix(q1[v], pg[v], (h - .6) / .4); }); Q.push(c); }
    for (r = 1; r < Q.length; r++) tot += Math.sqrt(dot(add(Q[r], Q[r - 1], -1), add(Q[r], Q[r - 1], -1)));
    var ux = nrm(cross(at, Math.abs(at[1]) > .9 ? [0, 0, 1] : [0, 1, 0])), jarak = tot;
    for (r = 0; r < rn; r++) {
      var e0 = Math.min(r, Q.length - 1), ce = Q[e0], tg = nrm(add(Q[Math.min(e0 + 1, Q.length - 1)], Q[Math.max(e0 - 1, 0)], -1)); if (r && r < Q.length) jarak -= Math.sqrt(dot(add(Q[r], Q[r - 1], -1), add(Q[r], Q[r - 1], -1)));
      ux = nrm(add(ux, tg, -dot(ux, tg))); var vy = cross(tg, ux), hh = e0 / (Q.length - 1), rad = (hh < .25 ? mix(4.6, 5.7, hh * 4) : hh < .6 ? mix(5.7, 5.3, (hh - .25) / .35) : mix(5.3, 3.75, (hh - .6) / .4)) * fr, dalam = 0, al = jarak, geser = 0;
      if (r >= Q.length) { var d = r - Q.length; rad = [3.95, 3.98, 3.35, 3.0][d] * fr; geser = [.10, .95, 1.05, -.8][d]; dalam = d > 1 ? 1 : 0; al = -[.10, .95, 1.05, -.8][d]; }
      for (var gg = 0; gg <= sn; gg++) { var an = gg / sn * 2 * PI, cx = C(an), sx = S(an), dx = [ux[0] * cx + vy[0] * sx, ux[1] * cx + vy[1] * sx, ux[2] * cx + vy[2] * sx], ld = dalam ? 1 : 1; V[z++] = ce[0] + dx[0] * rad * ld + tg[0] * geser; V[z++] = ce[1] + dx[1] * rad * ld + tg[1] * geser; V[z++] = ce[2] + dx[2] * rad * ld + tg[2] * geser; var nk = r === rn - 2 ? tg : dx; V[z++] = nk[0]; V[z++] = nk[1]; V[z++] = nk[2]; U[uz++] = 1 + vis; U[uz++] = dalam ? (r === rn - 1 ? .12 : .55) : 1; U[uz++] = al; U[uz++] = an; }
    }
  }
};
NK.tangan = { muat: function (base, ver) { return fetch(base + 'tangan.json' + (ver || '')).then(function (r) { if (!r.ok) throw new Error('tangan.json'); return r.json(); }).then(function (J) { return new Rangka(J); }); }, GERAK: GERAK, JARI: JARI, KET: KET };
})(globalThis.NK = globalThis.NK || {});
