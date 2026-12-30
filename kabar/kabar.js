/* ID NAVY — kabar/kabar.js: pemberitahuan sesudah pembaruan: apa yang berubah dan di mana letaknya, dengan tombol untuk langsung membukanya.
   Isinya di kabar/isi.json, yang terbaru di atas. Kunci "sw" sama dengan tanggal dan nomor catatan versi di sw.js.
   Bila sebuah pembaruan belum punya butir di isi.json, ringkasan dari catatan sw.js yang ditampilkan, jadi tidak ada pembaruan yang lewat tanpa kabar. */
(function (NK) {
'use strict';
if (!NK.widgets || !NK.ui || !document.currentScript) return;
const SRC = document.currentScript.src, BASE = SRC.replace(/[^/]*$/, ''), VER = (SRC.match(/\?v=\w+/) || [''])[0], KUNCI = 'idnavy.kabar', W = NK.widgets, U = () => NK.ui, h = (...a) => NK.ui.h(...a), kv = () => NK.kv || { get() {}, set() {} }, jeda = ms => new Promise(r => setTimeout(r, ms));
/* sudah pernah dipakai sebelum halaman ini dibuka? Halaman yang baru pertama kali dipasang belum dikendalikan service worker, jadi tidak perlu kabar pembaruan */
const PERNAH = (() => { try { return !!(navigator.serviceWorker && navigator.serviceWorker.controller) || !!localStorage.getItem('idnavy.narasi.kenal') || !!(NK.segar && NK.segar.lanjut); } catch (_) { return false; } })();
/* pemasangan pertama ditandai saat ini juga, sebab halaman memuat ulang sendiri begitu service worker terpasang dan sesudah itu tampak seperti pemakai lama */
const BARU = 'pemasangan'; if (!PERNAH) { try { if (!localStorage.getItem(KUNCI)) localStorage.setItem(KUNCI, BARU); } catch (_) {} }
let isiP = null, kartu = null, tampilT = 0;
const isi = () => isiP || (isiP = fetch(BASE + 'isi.json' + VER).then(r => { if (!r.ok) throw new Error('kabar'); return r.json(); }).catch(e => { isiP = null; throw e; }));
async function catatanSw() { try { const s = await (await fetch('./sw.js?t=' + Date.now(), { cache: 'no-store' })).text(), L = [...s.matchAll(/^\/\/ (20\d\d-\d\d-\d\d(?: \(\d+\))?): (.+)$/gm)], a = L[L.length - 1]; if (!a) return null; const k = a[2].trim().split(/;\s|\.\s/)[0].replace(/[.;]$/, ''); return { sw: a[1], apa: k.charAt(0).toUpperCase() + k.slice(1) + '.' }; } catch (_) { return null; } }
/* daftar lengkap, terbaru di atas; catatan sw.js yang belum punya butir ditambahkan paling atas */
async function daftar() { const L = (await isi()).slice(), c = await catatanSw(); if (c && !L.some(x => x.sw === c.sw)) L.unshift({ sw: c.sw, tgl: '', butir: [{ apa: c.apa, di: '' }] }); return L; }

const BUKA = { pog: d => NK.pog && NK.pog.tampil(d), rasi: () => NK.langit && NK.langit.tampil() };
const buka = b => { tutup(true); const [k, d] = b; try { if (BUKA[k]) BUKA[k](d || {}); else W.show(k, d || {}); } catch (e) { NK.log && NK.log('error', 'kabar', e && e.message); } };
const baris = x => h('li', null, h('p', { text: x.apa }), x.di || x.buka ? h('div', { class: 'kbr-l' }, x.di ? h('span', null, h('b', { text: 'Letak:' }), ' ', h('i', { text: x.di })) : null, x.buka ? h('button', { type: 'button', class: 'wd-btn', text: 'Buka', 'aria-label': 'Buka ' + (x.di || x.apa), on: { click: () => buka(x.buka) } }) : null) : null);

/* =============== kartu pemberitahuan =============== */
const selesai = L => { if (L && L[0]) kv().set(KUNCI, L[0].sw); };
function tutup(ingat) { clearTimeout(tampilT); if (!kartu) return; const k = kartu; kartu = null; if (ingat !== false) selesai(k._L); k.remove(); }
const lisanDi = s => String(s || '').replace(/^MENU › /, 'Menu, ').replace(/ › /g, ', ');
function naskah(B) { return ['ID NAVY baru diperbarui.', ...B.slice(0, 3).flatMap(x => [x.apa.split(/: |\. /)[0].replace(/\.$/, '') + '.', x.di ? 'Letaknya di ' + lisanDi(x.di) + '.' : ''])].filter(Boolean); }
function gambar(L, baru) {
  tutup(false); const B = baru.flatMap(x => x.butir), n = 8;
  const baca = h('button', { type: 'button', class: 'wd-btn', text: 'Bacakan', on: { click: () => { if (NK.narasi && NK.narasi.ucapkan) NK.narasi.ucapkan('kabar', naskah(B), { paksa: true }); } } });
  kartu = h('section', { class: 'kbr', role: 'dialog', 'aria-labelledby': 'kbJ' }, h('div', { class: 'kbr-h' }, h('div', null, h('b', { id: 'kbJ', text: 'Yang baru di ID NAVY' }), h('small', { text: baru[0].tgl })), h('button', { type: 'button', class: 'wd-x', 'aria-label': 'Tutup', on: { click: () => tutup() } }, U().icon('x'))),
    h('ul', { class: 'kbr-i' }, B.slice(0, n).map(baris)), h('div', { class: 'wd-act' }, h('button', { type: 'button', class: 'wd-btn pri', text: 'Mengerti', on: { click: () => tutup() } }), baca, h('button', { type: 'button', class: 'wd-btn', text: 'Semua pembaruan', on: { click: () => buka(['pembaruan', {}]) } })));
  kartu._L = L; document.body.append(kartu); tampilT = setTimeout(() => selesai(L), 25000);
  try { if (U().addSystem) U().addSystem('ID NAVY diperbarui. ' + B.slice(0, n).map(x => x.apa.split(': ')[0].replace(/\.$/, '') + (x.di ? ' (' + x.di + ')' : '')).join('; ') + '.'); } catch (_) {}
  if (NK.narasi && NK.narasi.ucapkan && navigator.userActivation && navigator.userActivation.hasBeenActive && NK.narasi.mode !== 'mati' && !NK.narasi.jalan) NK.narasi.ucapkan('kabar', naskah(B).slice(0, 3));
}
async function luar(baru) { try { if (!document.hidden || !globalThis.Notification || Notification.permission !== 'granted') return; const r = await navigator.serviceWorker.getRegistration(), x = baru[0].butir[0]; if (r) await r.showNotification('ID NAVY diperbarui', { body: x.apa.split(': ')[0] + (x.di ? '. Letak: ' + x.di : ''), icon: 'icon-180.png', tag: 'idnavy-kabar' }); } catch (_) {} }
const terkunci = () => { const k = document.getElementById('lock'); return !!(k && !k.hidden); }, repot = () => terkunci() || !!document.querySelector('body > .sg-p[role=dialog]') || !!document.getElementById('ringBox') || !!(NK.narasi && NK.narasi.jalan) || !!(NK.app && NK.app.narrator && NK.app.narrator.busy);
/* dipanggil saat aplikasi siap: true bila ada kabar yang ditampilkan */
let jalanP = null;
function periksa(paksa) { return jalanP || (jalanP = (async () => {
  let L; try { L = await daftar(); } catch (_) { return false; } if (!L.length) return false; const lalu = kv().get(KUNCI); if ((lalu === BARU || !lalu && !PERNAH) && !paksa) { selesai(L); return false; } if (lalu === L[0].sw && !paksa) return false;
  const i = L.findIndex(x => x.sw === lalu), baru = L.slice(0, paksa ? 1 : i > 0 ? i : 1); luar(baru); for (let n = 0; n < 600 && (repot() || document.hidden); n++) await jeda(500); gambar(L, baru); return true;
})().finally(() => { jalanP = null; })); }
const adaKabar = async () => { try { const L = await daftar(), lalu = kv().get(KUNCI); return lalu !== BARU && (!!lalu || PERNAH) && lalu !== L[0].sw; } catch (_) { return false; } };
(async () => { for (let i = 0; i < 600 && !(NK.app && NK.app.ready && W.view); i++) await jeda(100); await jeda(1200); periksa(); })();

/* =============== panel riwayat: MENU, Alat perangkat, Pembaruan =============== */
W.register('pembaruan', () => {
  const f = h('div', { class: 'kbr-p' }, h('p', { class: 'wd-note', text: 'Memuat daftar pembaruan…' }));
  daftar().then(L => { f.replaceChildren(...L.map((x, i) => h('section', null, h('h3', { class: 'sg-g', text: i ? x.tgl || x.sw : 'Terbaru' + (x.tgl ? ', ' + x.tgl : '') }), h('ul', { class: 'kbr-i' }, x.butir.map(baris))))); selesai(L); }).catch(() => { f.replaceChildren(h('p', { class: 'wd-note warn', text: 'Daftar pembaruan belum tersimpan di perangkat. Sambungkan internet sekali, lalu buka lagi.' })); });
  return f;
}, 'Pembaruan', { sticky: true });
if (NK.narasi && NK.narasi.PANEL) NK.narasi.PANEL.pembaruan = ['Ini daftar pembaruan ID NAVY. Yang terbaru ada di atas.', 'Tiap pembaruan ditulis bersama letaknya. Ketuk Buka untuk langsung ke tempatnya.', '|This is the list of ID NAVY updates, newest first, with where to find each one.'];
const AJ = NK.anjungan;
if (AJ && AJ.match && AJ.act) {
  const m0 = AJ.match, a0 = AJ.act, RX = /^(?:(?:tolong|coba|buka|tampilkan|lihat|bacakan|sebutkan|jelaskan) )*(?:apa(?: saja)? (?:yang (?:baru|berubah|diperbarui|di ?update)|(?:pembaruan|pembaharuan|update)(?:nya)?(?: (?:terbaru|terakhir|hari ini))?)|(?:daftar|riwayat|catatan|isi) (?:pembaruan|pembaharuan|update)|(?:pembaruan|pembaharuan|update) (?:terbaru|terakhir|apa saja)|fitur (?:baru|terbaru)|ada fitur baru(?: apa)?)(?: (?:di|dari|pada) (?:id navy|aplikasi ini|sini))?$/;
  AJ.match = s => (RX.test(String(s || '').toLowerCase().replace(/[?!.,]+/g, ' ').replace(/\s+/g, ' ').trim()) ? { type: 'anjungan', kabar: 1 } : m0(s));
  AJ.act = async m => { if (!m.kabar) return a0(m); W.show('pembaruan', {}); try { const L = await daftar(), B = L[0].butir; return { shown: 'Pembaruan terbaru:\n' + B.map(x => '- ' + x.apa + (x.di ? ' Letak: ' + x.di + '.' : '')).join('\n'), spoken: naskah(B).slice(1).join(' '), tag: 'Pembaruan' }; } catch (_) { return { shown: 'Daftar pembaruan dibuka.', spoken: 'Daftar pembaruan saya buka.', tag: 'Pembaruan' }; } };
}
/* awalan kelasnya kbr, bukan kb: #app.kb sudah dipakai aplikasi untuk keadaan papan ketik terbuka */
document.head.append(h('style', { id: 'kabar-gaya', text: `
.kbr{position:fixed;z-index:58;left:50%;top:calc(env(safe-area-inset-top) + 12px);transform:translateX(-50%);width:min(560px,calc(100vw - 24px));max-height:min(88dvh,720px);display:flex;flex-direction:column;gap:8px;padding:12px 16px 14px;border:1px solid var(--a1);border-radius:8px;background:var(--sheet);color:var(--text);box-shadow:var(--shadow)}
.kbr-h{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}.kbr-h b{display:block;font-size:19px;line-height:1.25}.kbr-h small{color:var(--muted);font-size:14px}
.kbr-i{list-style:none;margin:0;padding:0;overflow-y:auto;overscroll-behavior:contain}.kbr-i li{padding:8px 0;border-top:1px solid var(--line)}.kbr-i p{margin:0;font-size:16px;line-height:1.45}
.kbr-l{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:4px}.kbr-l span{font-size:15px;color:var(--muted);line-height:1.35}.kbr-l b{color:var(--a1);font-weight:600}.kbr-l i{font-style:normal}.kbr-l .wd-btn{flex:none;min-height:44px}
.kbr .wd-act{margin:0;flex-wrap:wrap}.kbr-p section+section{margin-top:14px}` }));
NK.kabar = { periksa, ada: adaKabar, tutup, daftar, naskah, get kartu() { return kartu; }, PERNAH };
})(globalThis.NK = globalThis.NK || {});
