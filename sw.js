// ID NAVY service worker · aplikasi dfb1c2606e4f · mesin df5604660f
// CATATAN: hash aplikasi (dfb1c2606e4f) dihitung ULANG persis spt build.mjs — permintaan pengguna (2026-12-24,
// menyusul fix nada-saja sebelumnya yg ditolak): "ganti saja karakter suaranya, jangan damayanti lagi, cari yg
// penting pria dan wanita". Indonesia blm py suara neural pria/wanita resminya sendiri (satu²nya yg ada di Piper
// maupun iOS, pembaca berita/Damayanti, perempuan — sdh dicek ulang, tak ada alternatif terbuka yg layak), jadi
// JARVIS/FRIDAY Indonesia skrg bawaan PINJAM pasangan suara Inggris yg sdh ada & sesuai tema (Alan/pria-Britania
// & Jenny Dioco/wanita-Irlandia, sama persis dgn mode Inggris) alih² Damayanti yg nadanya diubah — logat asing
// saat baca teks Indonesia, tp karakter sungguhan berbeda. Damayanti TETAP ada di katalog, bs dipilih manual.
// Perubahan di src/87-piper.js (pemilih suara + katalog), src/17-persona.js (prosodi id disamakan dgn en, tak
// perlu kompensasi nada lagi), src/96-voicepanel.js & src/96-aipanel.js (teks bantuan Pengaturan, termasuk
// penjelasan dua subsistem: pemilih suara NEURAL [bawaan baru ini] vs pemilih suara SISTEM bawaan iPhone/Windows
// [tetap Damayanti, batasan OS, bkn ID NAVY] — keduanya py panel Pengaturan terpisah). Mesin AI (ia/) ikut
// dibangun ulang krn tools/ia/build.mjs dijalankan, TAPI dicek byte-demi-byte: voice-worker.js & semua berkas ia/
// lain SAMA PERSIS dgn sblmnya (hanya VERSI.txt/files.json yg beda, isinya cuma stempel waktu build) — jadi hash
// mesin (IA, df5604660f) SENGAJA TIDAK diubah & folder ia/ TIDAK diunggah ulang di deploy ini. NAVV/nav/
// (kalkulator Navigasi Anjungan, berkas terpisah) juga tidak berubah.
// 2026-12-24 malam: pemeriksaan mesin AI diperbaiki (src/87-ia.js). Sinyal putus, server sibuk, atau dibuka luring tidak lagi dianggap "mesin tidak ada",
// sehingga pengenal perangkat tidak ikut hilang. Folder ia/ tidak berubah.
// 2026-12-24 malam (2): suara terputar seutuhnya (src/70-voice.js, 72-mouth.js, 87-piper.js): teks panjang dibagi per kalimat, suara sistem iPhone yang macet
// dipulihkan sendiri, neural gagal diulang sekali, dan suara neural lama dipakai sementara selama suara baru diunduh. Folder ia/ tidak berubah.
// 2026-12-24 malam (3): hologram lebih lancar (holo/): 60/30 bingkai per detik yang rata, pendar tanpa menyalin layar, bercak hitam di GPU Apple hilang, proyektor diam.
// 2026-12-24 malam (4): Mac terbaca: nama chip dari Chrome dipakai, 62 model Mac (M1 sampai M6 dan Intel) + pilihan RAM, daftar iPad tidak lagi salah nama.
// 2026-12-25: Pilot (beberapa langkah sekali ucap), alarm jam tertentu, agenda .ics, ringkasan pagi, Telegram opsional, Pilot laptop Windows/Mac lewat pendamping, buka aplikasi sesuai perangkat, menu ikon + bagikan.
// 2026-12-25 (2): halaman Penjelasan, pembuat dan hak cipta (c) 2026 HARTZ, label pendengaran "DI PERANGKAT" menggantikan "OFFLINE".
// 2026-12-25 (3): panel Navigasi Anjungan dan pemberitahuan versi baru dikembalikan (tertimpa 24 Des 16.56), Pilot laptop: "buka kalkulator" langsung dikenali, hitungan ucapan, ucapan bersambung. holo/pasang.mjs kini menolak index.html yang kehilangan bagian.
// 2026-12-25 (4): peta memakai server cadangan dan menjelaskan sebabnya bila gagal (di iPhone semua ubin tampil "?"); posisi GPS 0,0 ditolak; tombol Menu dan Navigasi Anjungan langsung terlihat di ponsel.
// 2026-12-25 (5): Kompas kiblat tidak lagi meloncat naik-turun (teks di atasnya berganti satu/dua baris), angka tidak berkedip, dan haluan memakai giroskop yang dikoreksi pelan oleh kompas magnet.
// 2026-12-25 (6): suara Indonesia baru Supertonic 3 (JARVIS = Pria 2, FRIDAY = Wanita 3, sepuluh pilihan) lewat ia/st3-worker.js; FRIDAY menyapa "Boss". Versi mesin IA sengaja tetap: berkas lain di ia/ tidak berubah, jadi tidak diunduh ulang.
// 2026-12-25 (7): Kompas umum pindah dari panel LiDAR ke tab pertama Navigasi Anjungan: haluan sejati/magnet, kunci haluan, baringan balik, variasi, kemiringan, dan arah gerak GPS.
// 2026-12-25 (8): satu tempat bernama MENU untuk semua submenu di ponsel dan PC; panel RJP dan AED dengan pemandu waktu, FFA, LSA, keamanan kapal (SSO, SDSD, SAT), GMDSS dan ORU, COLREG dengan animasi (folder siaga/).
// 2026-12-25 (9): pemandu suara di MENU: JARVIS dan FRIDAY menjelaskan menu, submenu, tab, dan isi tiap bagian pengetahuan saat diketuk; pilihan Lengkap, Ringkas, Mati. Koreksi referensi: 7 pendek 1 panjang = alarm umum (berkumpul), meninggalkan kapal = perintah lisan.
// 2026-12-25 (10): Rasi Bintang (folder langit/): garis dan nama rasi langsung di atas gambar kamera, memakai kompas, giroskop, GPS, dan jam; bintang yang tertangkap kamera mengoreksi arahnya; tab di Navigasi Anjungan; tanpa mengambil foto.
// 2026-12-25 (11): JARVIS dan FRIDAY lebih aktif: menyapa menurut waktu, menyambut saat dibuka dan saat kembali, menawarkan bantuan yang bisa dijawab "ya" atau "tidak", mengabari internet/baterai/matahari terbenam, kuis singkat, dan mengajak bicara saat sepi. Pengaturan: Keaktifan menyapa.
// 2026-12-25 (12): cuaca, lokasi, peta, lagu, dan rute punya sumber cadangan dan selalu selesai dengan sebab yang jelas; mikrofon iPhone tidak lagi ditolak setelah suara diputar; kalimat sehari-hari ("lokasi saya dimana?", "besok hujan tidak?") dijawab perangkat; obrolan acak dan ringkasan seketika; pesan panjang dirapatkan, bukan dipotong; beberapa pertanyaan dalam satu pesan dijawab satu per satu
// 2026-12-25 (13): Navigasi: pilihan tempat terdekat muncul saat mengetik tujuan (juga "SPBU terdekat" dan "nomor dua" dengan suara); rute memakai garis jalan utuh dan mesin yang sesuai modanya (mobil, motor, sepeda, jalan kaki), feri dan bagian tanpa jalan digambar terpisah, rute yang memutar tidak wajar ditolak, navigasi live mengikuti jalan dan menghitung ulang bila keluar rute
// 2026-12-25 (14): tulisan yang diucapkan tidak lagi terpotong saat panel terbuka (dipecah menurut lebar layar, dua baris utuh), dan gelang suara hologram tampil utuh di kotak kecil, tidak menabrak deretan tombol
// 2026-12-26: panel tidak lagi memendek saat asisten bicara; hologram dan tulisan diperkecil dan dirapatkan (dua baris tetap); pilihan panel layar penuh (tombol di kepala panel, Pengaturan > Tampilan > Ukuran panel, suara "panel layar penuh" / "panel biasa"), diingat untuk semua panel.
// 2026-12-26 (2): pembaruan kini masuk sendiri saat online, tanpa menutup aplikasi; dipasang di saat tenang dan bisa dimatikan di Pengaturan > Umum > Pembaruan. Aplikasi ID NAVY untuk Windows (folder aplikasi/): Pilot menyatu, alarm saat jendela ditutup, tombol pintas, panggil kapan saja, mulai bersama Windows.
// 2026-12-27: JARVIS dan FRIDAY kini bicara sampai selesai, punya gerak tangan dan emosi, dan ada Mode Pilot tanpa sentuh; di HP mikrofon ditutup selama bicara dan dibuka lagi sesudahnya (ketukan tetap menyela); bibir memakai jam audio; panah peta menghadap jalur dengan pilihan arah jalan di atas; LiDAR pindah ke submenu Kompas
// 2026-12-30: suara JARVIS dan FRIDAY diperbarui: suara online Microsoft (Ardi, Gadis, Ryan, Emily), Piper untuk Windows dan Mac, suara bawaan untuk Android dan iPhone; mesin suara lama dan simpanannya dihapus sehingga lebih ringan; tombol Uji suara dan pilihan suara di Pengaturan diperbaiki
// 2026-12-30: Halaman baru Perangkat saya, dan ID NAVY menyesuaikan diri dengan laptop Anda; hologram 30 gambar per detik yang rata di grafis Intel UHD, Papan Tulis untuk pena, kompas laptop benar saat layar tegak, mikrofon kosong atau dibisukan dan penutup kamera diberitahukan, kunci memakai Windows Hello.
// 2026-12-30 (3): Tiap submenu punya pilihan bahasa, dan isi serta penjelasan suaranya ikut berganti; folder bahasa/ berisi kamus Inggris (sekitar 6.000 kalimat dan pola) serta judul dalam 8 bahasa; teks aslinya disimpan sehingga kembali ke Indonesia tepat; isi 8 bahasa lain memakai penerjemah bawaan Chrome atau Edge bila ada, selain itu Inggris; pemandu RJP, panduan jalan, dan balasan lokal ikut; tulisan "null" di panel peta dihapus.
// 2026-12-30 (4): Pemberitahuan ganti bahasa lebih tepat; bila penerjemah peramban tidak menjawab, disebutkan bahwa isinya tampil dalam bahasa Inggris.
// 2026-12-30 (5): Papan Olah Gerak (POG) di Navigasi Anjungan; tujuh hitungan otomatis, dan cara manual dengan pena, mistar, segitiga busur, jangka, dan divider di lembar seperti papan cetak; peringatan tubrukan, angin kencang, dan data yang berhenti; halu dan kecepatan dari GPS atau suara, angin dan sasaran dari anemometer dan ARPA kapal lewat port GPS kapal; 11 bahasa; bisa tanpa internet (folder pog/). Setiap pembaruan diberitahukan di dalam aplikasi beserta letaknya (folder kabar/). Kompas mengikuti bahasa yang dipilih, dan kadran yang berputar tidak lagi melebarkan panel di HP.
// 2026-12-31: Uji coba tiga otak (Gemini Helium, LFM3 1,7B, Qwen3.5 4B) di Pengaturan, mati bawaan; otak online kini sungguh bisa dinyalakan; 386 butir pengetahuan dan hitungan pelayaran dijawab langsung tanpa otak AI; halaman uji/ untuk mengukur LFM3; perbaikan: halaman lain tidak lagi menimpa simpanan luring
// 2027-01-01: otak diatur ulang ke Duo Hybrid (HP: Gemini Helium + LFM3 1,7B) dan Trio Hybrid (laptop: ditambah Qwen3.5 4B di komputer kuat); Mode Sejuk & Hemat; hologram tidak lagi 60 gambar per detik selama mikrofon menyala
// 2027-01-02: jawaban mengikuti bahasa pertanyaan walau menu berbahasa lain; petunjuk otak AI ditulis dalam bahasa Inggris untuk pertanyaan selain Indonesia/Melayu/Jawa/Sunda; pustaka rasi dan kerajaan dua bahasa; alat yang tidak perlu tidak lagi ikut dikirim ke otak
// 2027-01-02 (2): Helium mengajari otak di perangkat: jawabannya disimpan dan dipakai saat luring (langsung, dikutip, atau jadi bahan LFM3/Qwen); "ajari otak offline tentang ..."; Wi-Fi tanpa internet tidak lagi membuat tiap pertanyaan menunggu Helium
// 2027-01-02 (3): otak dirapikan menurut rencana Duo/Trio Hybrid (Helium, LFM3, Qwen3.5 4B di komputer kuat); otak lama tidak ditawarkan lagi dan dihapus sendiri sesudah LFM3 terbukti menjawab; kotak konfirmasi mengikuti bahasa menu
const V = 'idnavy-app-dfb1c2606e4f', IA = 'idnavy-ia-df5604660f', BASE = new URL('./', self.registration.scope).pathname;
const NAVV = '7e9d25ae3e18', NAV = 'idnavy-nav-' + NAVV, NAVF = ['astronomy.js', 'tide.js', 'magnet.js', 'navigasi.js', 'pasut.json'].map(f => 'nav/' + f + '?v=' + NAVV);   // kalkulator Navigasi Anjungan: simpanan sendiri, diunduh ulang hanya bila isinya berubah
const HOLOV = 'fc0169531e9c', HOLO = 'idnavy-holo-' + HOLOV, HOLOF = ['emosi.js', 'tangan.js', 'hologram.js', 'tampilan.js', 'model.json', 'model.bin', 'emosi-wajah.json', 'emosi-wajah.bin', 'tangan.json', 'f5.woff2', 'f6.woff2', 'jarvis_a.webp', 'jarvis_m.webp', 'jarvis_0.webp', 'jarvis_1.webp', 'friday_a.webp', 'friday_m.webp', 'friday_0.webp', 'friday_1.webp'].map(f => 'holo/' + f + '?v=' + HOLOV);   // hologram: simpanan sendiri, diunduh ulang hanya bila isinya berubah
const SIAGAV = 'fe895dbc5625', SIAGA = 'idnavy-siaga-' + SIAGAV, SIAGAF = ['isi.js', 'siaga.js'].map(f => 'siaga/' + f + '?v=' + SIAGAV);   // MENU dan panel Siaga: simpanan sendiri, diunduh ulang hanya bila isinya berubah
const LANGITV = 'fa73abbbfe03', LANGIT = 'idnavy-langit-' + LANGITV, LANGITF = ['data.js', 'rinci.js', 'langit.js'].map(f => 'langit/' + f + '?v=' + LANGITV);   // Rasi Bintang: simpanan sendiri, diunduh ulang hanya bila isinya berubah
const BAHASAV = '0319ed80ef8c', BAHASA = 'idnavy-bahasa-' + BAHASAV, BAHASAF = ['en.json', 'lain.json'].map(f => 'bahasa/' + f + '?v=' + BAHASAV);   // kamus isi menu dan penjelasan: simpanan sendiri, diunduh ulang hanya bila isinya berubah
const POGV = '1600dd192214', POG = 'idnavy-pog-' + POGV, POGF = ['hitung.js', 'bahasa.js', 'papan.js', 'pog.js'].map(f => 'pog/' + f + '?v=' + POGV);   // Papan Olah Gerak: simpanan sendiri, diunduh ulang hanya bila isinya berubah
const KABARV = 'ed99458860fe', KABAR = 'idnavy-kabar-' + KABARV, KABARF = ['isi.json', 'kabar.js'].map(f => 'kabar/' + f + '?v=' + KABARV);   // Pemberitahuan pembaruan: simpanan sendiri, diunduh ulang hanya bila isinya berubah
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
  { const n = await caches.open(HOLO); await Promise.all(HOLOF.map(async u => { try { if (!(await n.match(BASE + u))) await n.add(new Request(BASE + u, { cache: 'reload' })); } catch (_) {} })); }
  { const n = await caches.open(SIAGA); await Promise.all(SIAGAF.map(async u => { try { if (!(await n.match(BASE + u))) await n.add(new Request(BASE + u, { cache: 'reload' })); } catch (_) {} })); }
  { const n = await caches.open(LANGIT); await Promise.all(LANGITF.map(async u => { try { if (!(await n.match(BASE + u))) await n.add(new Request(BASE + u, { cache: 'reload' })); } catch (_) {} })); }
  { const n = await caches.open(BAHASA); await Promise.all(BAHASAF.map(async u => { try { if (!(await n.match(BASE + u))) await n.add(new Request(BASE + u, { cache: 'reload' })); } catch (_) {} })); }
  { const n = await caches.open(POG); await Promise.all(POGF.map(async u => { try { if (!(await n.match(BASE + u))) await n.add(new Request(BASE + u, { cache: 'reload' })); } catch (_) {} })); }
  { const n = await caches.open(KABAR); await Promise.all(KABARF.map(async u => { try { if (!(await n.match(BASE + u))) await n.add(new Request(BASE + u, { cache: 'reload' })); } catch (_) {} })); }
  await self.skipWaiting();
})()); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => (k.startsWith('idnavy-app-') && k !== V) || (k.startsWith('idnavy-ia-') && k !== IA) || (k.startsWith('idnavy-nav-') && k !== NAV) || (k.startsWith('idnavy-kabar-') && k !== KABAR) || (k.startsWith('idnavy-pog-') && k !== POG) || (k.startsWith('idnavy-bahasa-') && k !== BAHASA) || (k.startsWith('idnavy-langit-') && k !== LANGIT) || (k.startsWith('idnavy-siaga-') && k !== SIAGA) || (k.startsWith('idnavy-holo-') && k !== HOLO) || /^idnavy-[0-9a-f]{12}$/.test(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(BASE) || NEVER(u.pathname)) return;
  if (r.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const res = await Promise.race([fetch(r), new Promise((_, rej) => setTimeout(() => rej(new Error('lambat')), 5500))]);
        if (res && res.ok && res.type !== 'opaqueredirect' && (u.pathname === BASE || u.pathname === BASE + 'index.html')) { const c = await caches.open(V); c.put(BASE, res.clone()); }      // hanya halaman utama: halaman lain (uji/, aplikasi/) dulu ikut tersimpan sebagai ID NAVY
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
  if (u.pathname.startsWith(BASE + 'holo/')) {                                                                        // hologram: cache-dulu, kunci memuat ?v=
    e.respondWith((async () => {
      const c = await caches.open(HOLO), hit = await c.match(r.url);
      if (hit) return ISO(hit);
      const res = await fetch(r);
      if (res && res.ok && res.status === 200 && u.search === '?v=' + HOLOV) { try { await c.put(r.url, res.clone()); } catch (_) {} }
      return ISO(res);
    })());
    return;
  }
  if (u.pathname.startsWith(BASE + 'siaga/')) {                                                                       // MENU dan panel Siaga: cache-dulu, kunci memuat ?v=
    e.respondWith((async () => {
      const c = await caches.open(SIAGA), hit = await c.match(r.url);
      if (hit) return ISO(hit);
      const res = await fetch(r);
      if (res && res.ok && res.status === 200 && u.search === '?v=' + SIAGAV) { try { await c.put(r.url, res.clone()); } catch (_) {} }
      return ISO(res);
    })());
    return;
  }
  if (u.pathname.startsWith(BASE + 'langit/')) {                                                                       // Rasi Bintang: cache-dulu, kunci memuat ?v=
    e.respondWith((async () => {
      const c = await caches.open(LANGIT), hit = await c.match(r.url);
      if (hit) return ISO(hit);
      const res = await fetch(r);
      if (res && res.ok && res.status === 200 && u.search === '?v=' + LANGITV) { try { await c.put(r.url, res.clone()); } catch (_) {} }
      return ISO(res);
    })());
    return;
  }
  if (u.pathname.startsWith(BASE + 'bahasa/')) {                                                                       // kamus: cache-dulu, kunci memuat ?v=
    e.respondWith((async () => {
      const c = await caches.open(BAHASA), hit = await c.match(r.url);
      if (hit) return ISO(hit);
      const res = await fetch(r);
      if (res && res.ok && res.status === 200 && u.search === '?v=' + BAHASAV) { try { await c.put(r.url, res.clone()); } catch (_) {} }
      return ISO(res);
    })());
    return;
  }
  if (u.pathname.startsWith(BASE + 'pog/')) {                                                                       // Papan Olah Gerak: cache-dulu, kunci memuat ?v=
    e.respondWith((async () => {
      const c = await caches.open(POG), hit = await c.match(r.url);
      if (hit) return ISO(hit);
      const res = await fetch(r);
      if (res && res.ok && res.status === 200 && u.search === '?v=' + POGV) { try { await c.put(r.url, res.clone()); } catch (_) {} }
      return ISO(res);
    })());
    return;
  }
  if (u.pathname.startsWith(BASE + 'kabar/')) {                                                                       // Pemberitahuan pembaruan: cache-dulu, kunci memuat ?v=
    e.respondWith((async () => {
      const c = await caches.open(KABAR), hit = await c.match(r.url);
      if (hit) return ISO(hit);
      const res = await fetch(r);
      if (res && res.ok && res.status === 200 && u.search === '?v=' + KABARV) { try { await c.put(r.url, res.clone()); } catch (_) {} }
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
