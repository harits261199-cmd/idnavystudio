/* ID NAVY — pog/pog.js: Papan Olah Gerak (POG) sebagai submenu di Navigasi Anjungan.
   Berkas ini kecil dan selalu dimuat: tab, perintah suara dan ketikan, penjelasan suara, serta pembaca data alat kapal.
   Papan dan hitungannya (hitung.js, bahasa.js, papan.js) baru dimuat saat dibuka. Berkas nav/ hanya menyediakan kaitannya. */
(function (NK) {
'use strict';
if (!NK.widgets || !NK.ui || !document.currentScript) return;
const SRC = document.currentScript.src, BASE = SRC.replace(/[^/]*$/, ''), VER = (SRC.match(/\?v=\w+/) || [''])[0], W = NK.widgets, h = (...a) => NK.ui.h(...a), jeda = ms => new Promise(r => setTimeout(r, ms));
let siap = null, app = null, mau = null;
const skrip = f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + f + VER; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('Berkas papan olah gerak belum tersimpan di perangkat. Sambungkan internet sekali, lalu buka lagi.')); }; document.head.append(s); });
const muat = () => siap || (siap = skrip('hitung.js').then(() => skrip('bahasa.js')).then(() => skrip('papan.js')).then(() => NK.pogPapan).catch(e => { siap = null; throw e; }));

/* =============== tab "Olah gerak" di Navigasi Anjungan =============== */
function sisip(host) {
  const r = host.shadowRoot, brs = r && r.querySelector('nav .in'), main = r && r.querySelector('main'); if (!brs || !main || r.getElementById('s-pog')) return;
  const a = h('a', { href: '#pog' }, 'Olah gerak', h('b', { text: 'POG' })), sec = h('section', { id: 's-pog', class: 'band' }, h('div', { class: 'in' }, h('slot', { name: 'pog' }))), isi = h('div', { slot: 'pog' }); sec.hidden = true;
  const kom = brs.querySelector('a[href="#kompas"]'); if (kom) kom.after(a); else brs.append(a); main.append(sec); host.append(isi); let milik = null;
  const tutup = () => { sec.hidden = true; a.removeAttribute('aria-current'); if (milik) { milik.lepas(); if (app === milik) app = null; milik = null; } isi.replaceChildren(); };
  /* barisan submenu naik ke atas panel, supaya papannya langsung terlihat */
  const keAtas = () => { const b = host.closest('.wd-body'); if (b) b.scrollTop += brs.getBoundingClientRect().top - b.getBoundingClientRect().top - 8; };
  const buka1 = async d => {
    const eta = brs.querySelector('a[href="#eta"]'); if (eta) eta.click();                    // bagian lain dirapikan dulu lewat jalurnya sendiri (kompas, rasi bintang)
    r.querySelectorAll('main > section').forEach(s => { s.hidden = s !== sec; }); brs.querySelectorAll('a').forEach(x => { if (x === a) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); }); brs.scrollLeft = a.offsetLeft - brs.offsetLeft - (brs.clientWidth - a.offsetWidth) / 2;
    if (milik) { if (d) milik.isi(d); return; } const st = h('p', { class: 'wd-note', text: 'Menyiapkan papan olah gerak…' }), k = h('div', { class: 'pog-w' }); isi.replaceChildren(st, k);
    try { const P = await muat(); if (sec.hidden || !k.isConnected || milik) return; st.remove(); milik = app = P.mount(k, { mode: d && d.mode, cara: d && d.cara, lembar: d && d.lembar, onmode: m => setTimeout(() => ucap(m), 60), onbahaya: (b, c) => bahaya(b, c), onbaca: (L, c) => setTimeout(() => bacakan(L, c), 60) }); if (d && d.nilai) milik.isi(d); keAtas(); }
    catch (e) { st.textContent = (e && e.message) || 'Papan olah gerak gagal dimuat.'; st.classList.add('warn'); NK.log && NK.log('error', 'pog', e && e.message); }
  };
  a.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); buka1(); });
  r.addEventListener('click', e => { const x = e.target.closest && e.target.closest('nav a'); if (x && x !== a && !sec.hidden) tutup(); }, true);
  if (mau) { const d = mau; mau = null; buka1(d); } return tutup;
}
const kait = k => { if (!k || k.pog || !k.mount) return; const m0 = k.mount; k.pog = true; k.mount = (host, o) => { const x = m0(host, o); let tutup = null; try { tutup = sisip(host); } catch (e) { NK.log && NK.log('error', 'pog', e && e.message); } const d0 = x.destroy; x.destroy = () => { try { if (tutup) tutup(); } catch (_) {} return d0.call(x); }; return x; }; };
/* Rasi Bintang juga menunggu NK.navkalk dengan cara yang sama, jadi penunggu yang sudah ada diteruskan */
if (NK.navkalk) kait(NK.navkalk); else { const d0 = Object.getOwnPropertyDescriptor(NK, 'navkalk'); let v; Object.defineProperty(NK, 'navkalk', { configurable: true, enumerable: true, get: () => (d0 && d0.get ? d0.get() : v), set: x => { v = x; if (d0 && d0.set) d0.set(x); kait(x); } }); }
function tampil(d) { d = d || {}; if (app && W.current === 'anjungan') { app.isi(d); return; } mau = d; W.show('anjungan', { view: 'pog' }); }
async function tunggu() { for (let i = 0; i < 120 && !app; i++) await jeda(50); if (!app) throw new Error('Papan olah gerak belum bisa dibuka. Coba lagi.'); return app; }
if (NK.i18n && NK.i18n.on) NK.i18n.on(() => { if (app) app.bahasa(); });

/* =============== penjelasan suara (JARVIS atau FRIDAY) =============== */
const NASKAH = {
  cpa: ['CPA adalah jarak terdekat antara kapal kita dan sasaran bila keduanya tetap halu dan kecepatannya. TCPA adalah waktu sampai jarak itu tercapai.', 'Isi halu dan kecepatan kapal kita, lalu baringan, jarak, halu, dan kecepatan sasaran.', 'Bila CPA di bawah jarak aman, saya beri peringatan. Warnanya merah bila waktunya sudah dekat.'],
  egs: ['Halu sasaran dihitung dari dua pengamatan atau lebih. Catat jam, baringan, dan jaraknya.', 'Perpindahannya di papan adalah gerak relatif. Gerak relatif ditambah gerak kapal kita menjadi halu dan kecepatan sasaran yang sebenarnya.'],
  angin: ['Angin benar didapat dari angin relatif dan gerak kapal sendiri.', 'Isi halu dan kecepatan kapal, lalu arah dan kecepatan angin dari anemometer. Arahnya dihitung dari haluan, searah jarum jam.'],
  terbang: ['Flying course mencari halu dan kecepatan kapal supaya angin di geladak sesuai kebutuhan heli.', 'Isi angin benar, lalu angin relatif yang diinginkan. Batas anginnya ikuti buku heli dan kapal Anda.'],
  stasiun: ['Menempati stasiun mencari halu menuju posisi baru terhadap kapal pemandu, dengan kecepatan yang diperintahkan.', 'Isi halu dan kecepatan pemandu, posisi sekarang, posisi baru, dan kecepatan perintah.'],
  intercept: ['Intercept mencari halu supaya kapal kita bertemu sasaran.', 'Isi baringan, jarak, halu, dan kecepatan sasaran, lalu kecepatan kapal kita. Bila sasaran terlalu cepat untuk dikejar, saya beri tahu.'],
  lewat: ['Jarak aman mencari halu supaya CPA tidak kurang dari jarak yang Anda tentukan.', 'Pilihan lewat buritan dan belok kanan ada di urutan teratas. Keputusannya tetap menurut P2TL dan perintah.'],
  manual: ['Cara manual. Gambar sendiri di papan dengan pena, jari, atau tetikus.', 'Ada mistar, mistar sejajar, segitiga busur, jangka, dan divider. Arah dan panjang garis terbaca saat digambar.', 'Sesudah selesai, ketuk Cocokkan dengan hitungan untuk melihat selisihnya.']
};
const MI = () => NK.narasi, sudah = new Set();
const satuan = { id: ['derajat', 'mil laut'], ms: ['darjah', 'batu nautika'], en: ['degrees', 'nautical miles'], ja: ['度', '海里'], zh: ['度', '海里'], ar: ['درجة', 'ميل بحري'], es: ['grados', 'millas náuticas'], fr: ['degrés', 'milles marins'], de: ['Grad', 'Seemeilen'], ko: ['도', '해리'], ru: ['градусов', 'морских миль'] };
/* arah dieja per angka seperti di anjungan: 020° menjadi "0 2 0 derajat" */
const lisan = (s, c) => { const u = satuan[c] || satuan.en; return String(s).replace(/[\u2068\u2069]/g, '').replace(/(^|[^\d.,])(\d)(\d)(\d)°/g, '$1$2 $3 $4 ' + u[0]).replace(/°/g, ' ' + u[0]).replace(/\bNM\b/g, u[1]).replace(/\byd\b/g, 'yard').replace(/([erRmMw])[–-]([erRmMw])\b/g, '$1 $2').replace(/ ÷ /g, c === 'id' || c === 'ms' ? ' dibagi ' : c === 'en' ? ' divided by ' : ' ÷ ').replace(/ = /g, c === 'id' || c === 'ms' ? ' sama dengan ' : c === 'en' ? ' equals ' : ' = '); };
const bhsSuara = c => (c === 'ms' ? 'id' : c);
function hasilLisan() { if (!app || app.contoh || app.cara === 'manual') return null; const s = app.ringkas(true); return s ? { t: lisan(s, app.bhs()) } : null; }
function naskah() { const k = app ? (app.cara === 'manual' ? 'manual' : app.mode) : 'cpa'; return [app ? null : 'Papan olah gerak, atau POG.', ...NASKAH[k], hasilLisan()].filter(Boolean); }
function ucap(k) { const N = MI(), a = NASKAH[k]; if (!N || !N.ucapkan || !a || N.mode === 'mati') return; const singkat = N.mode === 'ringkas' || sudah.has(k); sudah.add(k); N.ucapkan('pog:' + k, singkat ? a.slice(0, 1) : a); }
/* peringatan: bunyi dua nada, getar, lalu suara. Bila layar sedang tidak dilihat dan notifikasi sudah diizinkan, muncul juga sebagai notifikasi */
function bunyi(lv) { try { const c = NK.audio && NK.audio.ctx && NK.audio.ctx(); if (!c) return; if (c.state !== 'running' && c.resume) c.resume(); const t = c.currentTime + .03, N1 = lv === 2 ? [[988, 0], [740, .2], [988, .4], [740, .6], [988, .8], [740, 1]] : [[784, 0], [784, .28]]; for (const [f, d] of N1) { const o = c.createOscillator(), g = c.createGain(); o.type = lv === 2 ? 'square' : 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(lv === 2 ? .09 : .14, t + d + .015); g.gain.setValueAtTime(lv === 2 ? .09 : .14, t + d + .14); g.gain.linearRampToValueAtTime(0, t + d + .18); o.connect(g); g.connect(c.destination); o.start(t + d); o.stop(t + d + .2); } } catch (_) {} }
function bahaya(b, c) {
  bunyi(b.lv); try { if (navigator.vibrate) navigator.vibrate(b.lv === 2 ? [300, 120, 300, 120, 500] : [180, 100, 180]); } catch (_) {} if (!b.teks.length) return; const N = MI(), s = b.judul + '. ' + b.teks.join(' ');
  if (N && N.ucapkan && N.mode !== 'mati') setTimeout(() => N.ucapkan('pog:bahaya', [{ t: lisan(s, c) }], { paksa: true, lang: bhsSuara(c) }), b.lv === 2 ? 1250 : 520);
  try { if (document.hidden && globalThis.Notification && Notification.permission === 'granted') navigator.serviceWorker.getRegistration().then(r => r && r.showNotification(b.judul, { body: b.teks.join(' '), icon: 'icon-180.png', tag: 'idnavy-pog', requireInteraction: b.lv === 2 })).catch(() => {}); } catch (_) {}
}
function bacakan(L, c) { const N = MI(); if (N && N.ucapkan && L.length) N.ucapkan('pog:langkah', L.map(x => ({ t: lisan(x, c) })), { paksa: true, lang: bhsSuara(c) }); }
if (NK.narasi && NK.narasi.TAB && NK.narasi.TAB.anjungan) NK.narasi.TAB.anjungan.pog = naskah;
if (NK.narasi && NK.narasi.PANEL && Array.isArray(NK.narasi.PANEL.anjungan)) NK.narasi.PANEL.anjungan = NK.narasi.PANEL.anjungan.map(t => typeof t === 'string' ? t.replace('Ada kompas, ', 'Ada kompas, papan olah gerak, ').replace('compass, ', 'compass, maneuvering board, ') : t);

/* =============== data alat kapal dari port yang sama dengan GPS kapal (nav/navigasi.js meneruskan tiap barisnya) ===============
   MWV = anemometer (angin relatif), TTM = sasaran yang dijejak ARPA, HDT = haluan gyro */
const ALAT = NK.pogAlat = { angin: null, ttm: new Map(), hdt: null };
function nmea(baris) {
  const m = /\$(..)(MWV|TTM|HDT|THS),([^*\r\n]*)\*([0-9A-F]{2})/i.exec(String(baris)); if (!m) return null; let c = 0; for (const q of m[0].slice(1, -3)) c ^= q.charCodeAt(0); if (c !== parseInt(m[4], 16)) return null;
  const p = m[3].split(','), t = m[2].toUpperCase(), at = Date.now(), kn = (v, u) => v * ({ N: 1, K: 1 / 1.852, M: 1.943844, S: 1 / 1.15078 }[u] || 1), ada = s => s !== undefined && s !== '' && isFinite(s);
  if (t === 'HDT' || t === 'THS') { if (ada(p[0]) && !(t === 'THS' && p[1] && p[1] !== 'A')) ALAT.hdt = { h: +p[0], at }; return ALAT.hdt; }
  if (t === 'MWV') { if (p[1] !== 'R' || p[4] !== 'A' || !ada(p[0]) || !ada(p[2])) return null; return ALAT.angin = { a: (+p[0] % 360 + 360) % 360, kn: kn(+p[2], p[3]), at }; }
  const [no, jr, br, bt, sg, cg, ct, , , un, nm, stt] = p; if (!ada(no)) return null; if (stt === 'L') { ALAT.ttm.delete(no); return null; } if (stt && stt !== 'T' && stt !== 'Q') return null; if (!ada(jr) || !ada(br)) return null;
  const jauh = +jr * ({ K: 1 / 1.852, S: 1 / 1.15078 }[un] || 1); let bar = +br; if (bt === 'R') { if (!ALAT.hdt || at - ALAT.hdt.at > 5000) return null; bar += ALAT.hdt.h; }
  const x = { no, nm: jauh, bar: (bar % 360 + 360) % 360, sog: ada(sg) && ct === 'T' ? kn(+sg, un || 'N') : null, cog: ada(cg) && ct === 'T' ? +cg : null, nama: (nm || '').trim(), at }; ALAT.ttm.set(no, x); if (ALAT.ttm.size > 40) ALAT.ttm.delete(ALAT.ttm.keys().next().value); return x;
}
NK.nmeaLain = nmea;

/* =============== perintah suara dan ketikan =============== */
const SATU = { nol: 0, kosong: 0, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9 };
/* "nol dua nol" → "020"; "dua ratus sembilan puluh lima" → "295"; "enam koma lima" → "6.5"; "020" tetap */
function bilang(L) {
  let i = 0, out = ''; const baca = () => {
    if (i >= L.length) return null; if (/^\d+(?:[.,]\d+)?$/.test(L[i])) { let s = L[i++].replace(',', '.'); while (i < L.length && /^\d$/.test(L[i]) && /^\d+$/.test(s) && s.length < 3) s += L[i++]; return s; }
    if (L[i] in SATU || /^(?:sepuluh|sebelas|seratus|seribu)$/.test(L[i])) {
      let j = i, d = ''; while (L[j] in SATU) d += SATU[L[j++]]; if (d.length > 1 && !/^(?:puluh|belas|ratus|ribu)$/.test(L[j] || '')) { i = j; return d; }
      let tot = 0, kini = null; for (; i < L.length; i++) { const w = L[i]; if (w in SATU) { if (kini !== null) break; kini = SATU[w]; } else if (w === 'sepuluh') tot += 10; else if (w === 'sebelas') tot += 11; else if (w === 'seratus') tot += 100; else if (w === 'seribu') tot += 1000; else if (w === 'belas' && kini !== null) { tot += 10 + kini; kini = null; } else if (w === 'puluh' && kini !== null) { tot += kini * 10; kini = null; } else if (w === 'ratus' && kini !== null) { tot += kini * 100; kini = null; } else if (w === 'ribu' && kini !== null) { tot = (tot + kini) * 1000; kini = null; } else break; }
      return String(tot + (kini || 0));
    } return null; };
  const a = baca(); if (a === null) return null; out = a; if (/^(?:koma|titik)$/.test(L[i] || '')) { i++; const b = baca(); if (b !== null) out += '.' + b; } return { v: out, n: i };
}
const SUBJEK = [[/^(?:kapal )?(?:kita|sendiri|saya)\b/, 'kita'], [/^(?:sasaran|target|kontak|musuh)\b/, 'sas'], [/^(?:kapal )?pemandu\b/, 'pandu'], [/^angin relatif\b/, 'arel'], [/^angin (?:benar|sejati)\b/, 'abenar']];
const RUANG = { kita: { halu: 'oc', kec: 'os' }, sas: { halu: 'tc', kec: 'ts', bar: 'tb', jrk: 'tr' }, pandu: { halu: 'gc', kec: 'gs' }, arel: { halu: 'wr', bar: 'wr', dari: 'wr', kec: 'wk' }, abenar: { halu: 'tw', bar: 'tw', dari: 'tw', kec: 'tv' } };
/* "halu kita 020 kecepatan 14, sasaran baringan 065 jarak 8 halu 295 kecepatan 12" → isian papan */
function urai(s, mode) {
  const L = String(s || '').toLowerCase().replace(/[°]|\b(?:derajat|knot|knots|mil|mil laut|nm|laut|yard|adalah|di|dengan|dan|nya|pada|yang|menjadi|jadi|sama)\b/g, ' ').replace(/(\d),(?=\d)/g, '$1.').replace(/[^a-z0-9. ]+/g, ' ').replace(/\.(?!\d)/g, ' ').replace(/\s+/g, ' ').trim().split(' '), nilai = {}; let sub = '', i = 0, n = 0, asing = 0, tunda = null;
  const taruh = (medan, v) => { const k = medan === 'aman' ? 'cl' : medan === 'maks' ? 'mx' : medan === 'jam' ? 'jp' : medan === 'btcpa' ? 'bt' : medan === 'bangin' ? 'bw' : (RUANG[sub || (medan === 'bar' || medan === 'jrk' ? 'sas' : 'kita')] || {})[medan]; if (!k) return; let kk = k; if (kk === 'os' && mode === 'intercept') kk = 'sk'; if (kk === 'os' && mode === 'stasiun') kk = 'ms'; if (/^(?:oc|tb|tc|wr|tw|gc)$/.test(kk) && +v > 360) return; nilai[kk] = /^(?:oc|tb|tc|wr|tw|gc)$/.test(kk) && /^\d+$/.test(v) ? v.padStart(3, '0') : v; n++; };
  while (i < L.length) {
    const sisa = L.slice(i).join(' '), sb = SUBJEK.find(([r]) => r.test(sisa)); if (sb) { sub = sb[1]; i += sb[0].exec(sisa)[0].split(' ').length; if (tunda && bilang(L.slice(i))) { const b = bilang(L.slice(i)); taruh(tunda, b.v); i += b.n; tunda = null; } else if (/^a/.test(sub) && bilang(L.slice(i))) { const b = bilang(L.slice(i)); taruh('dari', b.v); i += b.n; } continue; }
    const md = /^(?:jarak aman|cpa minimum)\b/.test(sisa) ? ['aman', 2] : /^kecepatan maksimum\b/.test(sisa) ? ['maks', 2] : /^batas (?:tcpa|waktu)\b/.test(sisa) ? ['btcpa', 2] : /^batas angin\b/.test(sisa) ? ['bangin', 2] : /^jam\b/.test(sisa) ? ['jam', 1] : /^(?:halu|haluan|course|arah)\b/.test(sisa) ? ['halu', 1] : /^(?:kecepatan|laju|speed)\b/.test(sisa) ? ['kec', 1] : /^(?:baringan|bearing)\b/.test(sisa) ? ['bar', 1] : /^(?:jarak|range)\b/.test(sisa) ? ['jrk', 1] : /^dari\b/.test(sisa) ? ['dari', 1] : null;
    if (md) { i += md[1]; const b = bilang(L.slice(i)); if (b) { taruh(md[0], b.v); i += b.n; tunda = null; } else tunda = md[0]; continue; } i++; asing++;
  }
  return n ? { nilai, n, asing } : null;
}
const AWAL = '^(?:(?:tolong|coba|buka|bukakan|tampilkan|lihat|mulai|hitung|hitungkan|cari|carikan|siapkan|panel|menu|fitur|berapa) )*';
const POLA = [['cpa', '(?:cpa|tcpa|cpa dan tcpa|jarak terdekat (?:ke )?sasaran|titik pendekatan terdekat)'], ['egs', '(?:egs|(?:halu|haluan|gerak|halu dan kecepatan|kecepatan dan halu) sasaran)'], ['angin', 'angin (?:benar|sejati)'], ['terbang', '(?:flying course|halu (?:penerbangan|operasi heli|flying))'], ['stasiun', '(?:(?:halu )?(?:menempati|ambil|pindah) stasiun)'], ['intercept', '(?:(?:halu )?(?:intercept|intersep|mencegat|pencegatan))'], ['lewat', '(?:(?:halu )?(?:melewati sasaran|lewat jarak aman)(?: (?:dalam )?jarak aman)?)']];
function cocok(s0) {
  const s = String(s0 || '').toLowerCase().replace(/\bp ?o ?g\b/g, 'pog').replace(/[?!]+/g, ' ').replace(/\s+/g, ' ').trim(); if (!s || s.length > 260) return null; let m;
  const cara = /\b(?:manual|pakai pena|dengan pena|gambar tangan)\b/.test(s) ? 'manual' : /\botomatis\b/.test(s) ? 'otomatis' : undefined;
  if ((m = new RegExp(AWAL + '(?:pog|papan olah gerak|papan manuver|papan manuever|maneuvering board|manoeuvring board|olah gerak taktis)(.*)$').exec(s))) { const ekor = m[1].trim(), u = urai(ekor); let md; for (const [k, r] of POLA) if (new RegExp('\\b' + r + '\\b').test(ekor)) { md = k; break; } if (!ekor || u || md || cara) return { buka: 1, mode: md, cara, nilai: u ? urai(ekor, md).nilai : undefined }; return null; }
  for (const [k, r] of POLA) if ((m = new RegExp(AWAL + r + '(?: (?:di|pakai|dengan) (?:papan|pog|papan olah gerak))?(?:[,.:]? (.*))?$').exec(s))) { const u = m[1] ? urai(m[1], k) : null; if (!m[1] || u) return { buka: 1, mode: k, nilai: u ? u.nilai : undefined }; }
  if (app && W.current === 'anjungan') { if (/^(?:mode |cara )?(?:manual|otomatis)$/.test(s)) return { cara }; if (/^(?:baca(?:kan)?|sebutkan|berapa) (?:hasil|hasilnya|jawabannya)$/.test(s)) return { hasil: 1 }; const u = urai(s.replace(/^(?:isi|isikan|masukkan|catat|ubah|ganti) /, ''), app.mode); if (u && !u.asing) return { nilai: u.nilai, isi: 1 }; }   // hanya kalimat yang seluruhnya isian papan; "alarm jam 5" bukan
  return null;
}
const AJ = NK.anjungan;
if (AJ && AJ.match && AJ.act) {
  const m0 = AJ.match, a0 = AJ.act; AJ.match = s => { const k = cocok(s); return k ? { type: 'anjungan', pog: k } : m0(s); };
  AJ.act = async m => {
    const k = m.pog, tag = 'Olah gerak'; if (!k) return a0(m);
    if (k.hasil) { const s = app ? app.ringkas(true) : ''; return { shown: s || 'Belum ada hasil.', spoken: lisan(s || 'Belum ada hasil.', app ? app.bhs() : 'id'), tag }; }
    tampil({ mode: k.mode, cara: k.cara, nilai: k.nilai }); let x; try { x = await tunggu(); } catch (e) { const t = (e && e.message) || 'Papan olah gerak gagal dimuat.'; return { shown: t, spoken: t, tag }; }
    if (k.nilai) { const s = x.ringkas(true); return { shown: s, spoken: lisan(s, x.bhs()), tag }; } if (k.cara) return { shown: k.cara === 'manual' ? 'Papan olah gerak siap digambar dengan pena, mistar, segitiga, jangka, dan divider.' : 'Papan olah gerak menggambar sendiri dari isian.', spoken: k.cara === 'manual' ? 'Papan siap digambar. Ada pena, mistar, segitiga, jangka, dan divider.' : 'Papan sekarang menggambar sendiri.', tag };
    return { shown: 'Papan olah gerak dibuka. Isi angkanya, atau ucapkan: halu kita 020 kecepatan 14, sasaran baringan 065 jarak 8 halu 295 kecepatan 12.', spoken: 'Papan olah gerak saya buka. Isi angkanya, atau sebutkan saja kepada saya.', tag };
  };
}
NK.pog = { tampil, muat, cocok, urai, bilang, nmea, naskah, lisan, get app() { return app; }, get sibuk() { return !!(app && app.sibuk); } };
})(globalThis.NK = globalThis.NK || {});
