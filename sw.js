// ID NAVY service worker · aplikasi f62cdac1ffc2 · mesin be2729f541
// CATATAN: hash aplikasi (f62cdac1ffc2) dihitung ULANG sha256(index.html+zxing_reader.wasm) persis spt build.mjs,
// atas index.html baru = dist/mandiri.html — permintaan pengguna (2026-12-24): kotak hitam di orb MASIH muncul
// di PC nyata meski 2 bug lain (center, resize-on-dock, hash sblmnya 4bf9514867da) sudah terbukti beres, dan
// akar masalah kotak-hitamnya sendiri blm ketemu (tak tereproduksi di sandbox tanpa GPU asli). Atas instruksi
// langsung pengguna, reaktor DIKEMBALIKAN ke versi 2D klasik (make2D di src/94-orb.js) sbg satu²nya yg dipakai
// — bukan dihapus: neural-orb (92-orbstates.js, 93-neuralorb.js, makeNeural) tetap ada di kode tapi nonaktif
// lewat flag NEURAL_ORB_ENABLED=false, siap diaktifkan lagi kapan pun kalau akar masalahnya ketemu atau
// pengguna berubah pikiran. Rancangan humanoid (contoh v1/v2 yg sempat dibuat) ikut ditunda, blm diintegrasikan.
// zxing_reader.wasm & ia/ (mesin be2729f541) tidak berubah; NAVV/nav/ (kalkulator Navigasi Anjungan, berkas
// terpisah) juga tidak berubah.
const V = 'idnavy-app-f62cdac1ffc2', IA = 'idnavy-ia-be2729f541', BASE = new URL('./', self.registration.scope).pathname;
const NAVV = '3ef5361b719f', NAV = 'idnavy-nav-' + NAVV, NAVF = ['astronomy.js', 'tide.js', 'magnet.js', 'navigasi.js', 'pasut.json'].map(f => 'nav/' + f + '?v=' + NAVV);   // kalkulator Navigasi Anjungan: simpanan sendiri, diunduh ulang hanya bila isinya berubah
const SHELL = ['manifest.webmanifest', 'icon-180.png', 'icon-512.png', 'zxing_reader.wasm', 'ia/mic-worklet.js', 'ia/files.json'];
const NEVER = p => p.startsWith(BASE + 'api/') || p === BASE + 'sw.js' || p === BASE + 'pasang' || p.startsWith(BASE + 'idnavy.mobileconfig') || p.startsWith(BASE + 'qr.') || p === BASE + 'perangkat.json';
const IOS = /iPhone|iPad|iPod/.test((self.navigator && self.navigator.userAgent) || '');
const ISO = res => {                                                                // header isolasi pada jawaban satu-asal yang utuh (bukan opaque/redirect/kosong)
  if (IOS || !res || (res.type !== 'basic' && res.type !== 'default') || res.status < 200 || res.status > 599 || res.status === 101) return res;
  const h = new Headers(res.headers); h.set('Cross-Origin-Opener-Policy', 'same-origin'); h.set('Cross-Origin-Embedder-Policy', 'credentialless');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
};
self.addEventListener('install', e => { e.waitUntil((async () => {
  const c = await caches.open(V), ia = await caches.open(IA);
  await c.add(new Request(BASE, { cache: 'reload' }));                                                              // wajib: bila gagal, pemasangan batal dan versi lama tetap dipakai
  await Promise.all(SHELL.map(u => (u.startsWith('ia/') ? ia : c).add(new Request(BASE + u, { cache: 'reload' })).catch(() => {})));   // pelengkap: tidak boleh menggagalkan pemasangan
  { const n = await caches.open(NAV); await Promise.all(NAVF.map(async u => { try { if (!(await n.match(BASE + u))) await n.add(new Request(BASE + u, { cache: 'reload' })); } catch (_) {} })); }
  await self.skipWaiting();
})()); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => (k.startsWith('idnavy-app-') && k !== V) || (k.startsWith('idnavy-ia-') && k !== IA) || (k.startsWith('idnavy-nav-') && k !== NAV) || /^idnavy-[0-9a-f]{12}$/.test(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(BASE) || NEVER(u.pathname)) return;
  if (r.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const res = await Promise.race([fetch(r), new Promise((_, rej) => setTimeout(() => rej(new Error('lambat')), 5500))]);
        if (res && res.ok && res.type !== 'opaqueredirect') { const c = await caches.open(V); c.put(BASE, res.clone()); }
        return ISO(res);
      } catch (_) { const c = await caches.open(V); const hit = await c.match(BASE); return hit ? ISO(hit) : Response.error(); }
    })());
    return;
  }
  if (u.pathname.startsWith(BASE + 'ia/')) {                                                                          // mesin AI: cache-dulu (berkas besar dan tak berubah dalam satu versi mesin)
    e.respondWith((async () => {
      const c = await caches.open(IA), hit = await c.match(r.url);
      if (hit) return ISO(hit);
      const res = await fetch(r);
      if (res && res.ok && res.status === 200 && res.type === 'basic') { try { await c.put(r.url, res.clone()); } catch (_) {} }   // kuota penuh: tetap dilayani, hanya tidak disimpan
      return ISO(res);
    })());
    return;
  }
  if (u.pathname.startsWith(BASE + 'nav/')) {                                                                         // kalkulator navigasi: cache-dulu, kunci memuat ?v=
    e.respondWith((async () => {
      const c = await caches.open(NAV), hit = await c.match(r.url);
      if (hit) return ISO(hit);
      const res = await fetch(r);
      if (res && res.ok && res.status === 200 && u.search === '?v=' + NAVV) { try { await c.put(r.url, res.clone()); } catch (_) {} }
      return ISO(res);
    })());
    return;
  }
  e.respondWith(caches.match(r).then(hit => hit || fetch(r)).then(ISO));
});
