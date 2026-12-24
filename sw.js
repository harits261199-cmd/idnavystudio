// ID NAVY service worker · aplikasi db2abd91dad2 · mesin df5604660f
// CATATAN: hash aplikasi (db2abd91dad2) & mesin (df5604660f) dihitung ULANG persis spt build.mjs — permintaan
// pengguna (2026-12-24): suara JARVIS Indonesia kedengaran spt perempuan (satu²nya suara Piper & suara sistem
// Indonesia yg ada memang perempuan, "id_ID-news_tts"/Damayanti — tak ada pilihan pria resmi di Piper maupun
// iOS; sudah dicek, belum ada alternatif terbuka yg layak pakai). Nada JARVIS Indonesia diturunkan lbh dalam
// (0,86 → 0,72×, src/17-persona.js) & batas aman kode dilonggarkan agar penurunan sebesar itu diizinkan
// (server/lib/piper.mjs, clamp 0,7 → 0,55). Krn ini mengubah mesin suara (ia/voice-worker.js), bukan cuma
// index.html, mesin AI ikut dibangun ulang (hash be2729f541 → df5604660f) — HANYA voice-worker.js, VERSI.txt,
// files.json di dalam ia/ yg berubah; webllm/wllama/ort/piper-wasm/dict/devicedb.json/mic-worklet.js SAMA
// persis dgn sblmnya (dicek byte-demi-byte). NAVV/nav/ (kalkulator Navigasi Anjungan, berkas terpisah) juga
// tidak berubah.
const V = 'idnavy-app-db2abd91dad2', IA = 'idnavy-ia-df5604660f', BASE = new URL('./', self.registration.scope).pathname;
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
