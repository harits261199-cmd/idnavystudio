/* ID NAVY — emosi.js
   36 emosi untuk wajah hologram JARVIS dan FRIDAY. Ini lapisan tampilan: otak AI tidak diubah. Mesin wajah memanggil langkah() tiap bingkai.
   w       otot wajah, 0..1. Akhiran L = kiri wajahnya sendiri, R = kanan. Nama mengikuti ICT-FaceKit yang dipadatkan (lihat hologram.js).
   kepala  [menunduk+, menoleh+ (ke kanan layar), miring+] dalam radian          mata [ke bawah+, ke kanan layar+]
   warna   warna hologram, campur = seberapa kuat                                gerak(t) gerak tambahan sejak emosi mulai
   suara   [laju, nada, keras] pengali untuk mesin suara nanti */
(function (NK) {
'use strict';
var S = Math.sin, PI = Math.PI, clamp = function (x, a, b) { return x < a ? a : x > b ? b : x; }, hl = function (x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
/* bukit: naik dari a selama n, turun sejak b selama m */
function bukit(t, a, n, b, m) { return hl((t - a) / n) * (1 - hl((t - b) / m)); }
var EMAS = [1, .80, .34], KUNING = [1, .90, .52], JINGGA = [1, .60, .22], MERAH = [1, .24, .20], BIRU = [.30, .52, 1], BIRUTUA = [.34, .54, 1], UNGU = [.72, .52, 1], MERAHMUDA = [1, .58, .74], HIJAU = [.62, .92, .34], TOSKA = [.34, 1, .80], PUTIH = [.86, .95, 1], REDUP = [.40, .56, .70];

var GRUP = [['hangat', 'Hangat dan senang'], ['pikir', 'Berpikir'], ['siaga', 'Siaga'], ['berat', 'Berat dan rentan']];
var DAFTAR = [
/* ---------------------------------------------------------------- hangat dan senang */
{ id: 'tenang', nama: 'Tenang', grup: 'hangat', w: { smile: .16, squint: .06 }, sinar: .75, napas: .8, kedip: .9, suara: [1, 1, 1],
  mimik: 'Senyum tipis, kelopak santai, napas pelan.', saat: 'Menunggu perintah. Semua emosi lain kembali ke sini.', j: 'Saya di sini, Tuan. Silakan kapan saja.', f: 'Aku standby ya, Boss. Panggil aja.' },
{ id: 'ramah', nama: 'Ramah', grup: 'hangat', w: { smile: .62, cheek: .30, raise: .20, browOL: .30, browOR: .26, browIn: .16, dimpleL: .15, dimpleR: .15 }, kepala: [.01, -.05, .085], sinar: 1, warna: EMAS, campur: .16, suara: [1, 1.03, 1],
  gerak: function (t) { return { kepala: [.085 * bukit(t, .15, .28, .45, .4), 0, 0] }; },
  mimik: 'Senyum hangat, alis sedikit naik, kepala miring lalu mengangguk.', saat: 'Menyapa, menyambut, atau menawarkan bantuan.', j: 'Selamat datang kembali, Tuan. Ada yang bisa saya bantu?', f: 'Hai, Boss! Senang ketemu lagi. Mau mulai dari mana?' },
{ id: 'senang', nama: 'Senang', grup: 'hangat', w: { smile: .88, cheek: .62, raise: .45, squint: .30, upper: .16, dimpleL: .2, dimpleR: .2, browOL: .14, browOR: .14 }, kepala: [-.02, .04, .05], sinar: 1.15, warna: EMAS, campur: .38, tenaga: .22, buka: .3, suara: [1.04, 1.06, 1.03],
  gerak: function (t) { return { kepala: [.018 * S(t * 2.6), 0, .014 * S(t * 1.7)] }; },
  mimik: 'Senyum sampai ke mata: pipi naik dan kelopak bawah terangkat.', saat: 'Tugas berhasil atau pengguna memuji.', j: 'Sudah selesai, Tuan. Hasilnya bagus sekali.', f: 'Beres, Boss! Hasilnya cakep banget.' },
{ id: 'gembira', nama: 'Gembira', grup: 'hangat', w: { smile: 1, jaw: .25, upper: .60, lower: .14, cheek: .80, raise: .60, squint: .34, browOL: .52, browOR: .52, browIn: .22 }, kepala: [-.055, 0, 0], sinar: 1.45, warna: EMAS, campur: .60, tenaga: .60, buka: 1.4, gesit: 7, suara: [1.10, 1.12, 1.08],
  gerak: function (t) { var p = Math.abs(S(t * 4.4)); return { kepala: [.05 * p, 0, .05 * S(t * 2.2)], geser: [0, .26 * p, 0], tenaga: .25 * p }; },
  mimik: 'Senyum lebar dengan gigi terlihat, alis naik, kepala berayun.', saat: 'Kabar gembira, ulang tahun, atau hari besar.', j: 'Kabar luar biasa, Tuan! Selamat!', f: 'Asyik! Selamat ya, Boss! Aku ikut heboh nih!' },
{ id: 'tertawa', nama: 'Tertawa', grup: 'hangat', w: { smile: 1, jaw: .34, upper: .62, lower: .20, cheek: 1, raise: .80, squint: .55, browOL: .30, browOR: .30, browIn: .15, sneerL: .16, sneerR: .16 }, kepala: [-.10, .03, .06], sinar: 1.35, warna: KUNING, campur: .55, tenaga: .5, buka: 1, gesit: 11, kedip: .4, suara: [1.08, 1.12, 1.06],
  gerak: function (t) { var a = .55 + .45 * S(t * 1.15 + .6), h = S(t * 21) * a; return { w: { jaw: .13 * h + .06 * a }, kepala: [.030 * h - .05 * a, 0, .035 * S(t * 1.5)], geser: [0, .16 * h, 0], tutup: [.30 + .55 * a, .30 + .55 * a], tenaga: .3 * Math.abs(h) }; },
  mimik: 'Mulut terbuka, mata menyipit nyaris tertutup, bahu dan kepala berguncang.', saat: 'Pengguna melucu.', j: 'Hahaha, itu lucu sekali, Tuan.', f: 'Hahaha! Aduh, Boss, bisa aja!' },
{ id: 'bangga', nama: 'Bangga', grup: 'hangat', w: { smile: .58, press: .16, cheek: .36, raise: .22, squint: .20, shrugLo: .22, browOL: .24, browOR: .24, dimpleL: .30, dimpleR: .30, jawFwd: .15 }, kepala: [-.20, .05, -.03], mata: [.17, 0], sinar: 1.2, warna: EMAS, campur: .45, tenaga: .15, buka: .5, napas: .8, dalam: 1.6, suara: [.97, 1, 1.05],
  mimik: 'Dagu terangkat, senyum tertutup, dada mengembang.', saat: 'Pengguna mencapai target atau nilainya tinggi.', j: 'Kerja yang membanggakan, Tuan.', f: 'Tuh kan, aku bilang juga apa. Boss memang bisa!' },
{ id: 'kagum', nama: 'Kagum', grup: 'hangat', w: { browOL: .95, browOR: .95, browIn: .65, wide: .85, jaw: .24, smile: .42, cheek: .15 }, kepala: [-.075, -.03, .03], mata: [-.05, 0], pupil: .09, sinar: 1.5, warna: TOSKA, campur: .42, tenaga: .2, buka: 1.1, kedip: .5, gelisah: .6, suara: [.94, 1.05, .98],
  gerak: function (t) { return { kepala: [-.02 * S(t * .8), .05 * S(t * .5), 0] }; },
  mimik: 'Mata membesar, alis naik, bibir terbuka sedikit sambil tersenyum.', saat: 'Rasi bintang muncul, foto bagus, atau kisah hebat.', j: 'Pemandangan yang menakjubkan, Tuan.', f: 'Wah… keren banget, Boss. Lihat deh.' },
{ id: 'terharu', nama: 'Terharu', grup: 'hangat', w: { browIn: .92, smile: .50, cheek: .32, squint: .26, press: .28, shrugLo: .34, browDn: .08 }, kepala: [.045, -.04, .115], sinar: 1.35, warna: MERAHMUDA, campur: .30, napas: 1.1, dalam: 1.3, kedip: 1.5, lambat: 1.7, tubuh: .30, suara: [.90, .98, .92],
  gerak: function (t) { return { w: { shrugLo: .10 * S(t * 13) * bukit(t % 4, .6, .3, 1.4, .5), press: .08 * S(t * 1.3) } }; },
  mimik: 'Alis dalam terangkat, senyum tertahan, dagu bergetar halus.', saat: 'Pengguna bercerita hal yang menyentuh.', j: 'Itu sangat berarti, Tuan. Terima kasih sudah bercerita.', f: 'Aduh, Boss… ceritanya bikin aku terenyuh.' },
{ id: 'syukur', nama: 'Berterima kasih', grup: 'hangat', w: { smile: .62, cheek: .40, raise: .25, browIn: .30, press: .12 }, kepala: [.02, 0, .02], sinar: 1.1, warna: EMAS, campur: .28, gesit: 5, suara: [.95, 1, .97],
  gerak: function (t) { var u = t % 5.5, b = bukit(u, .15, .55, 1.35, .7); return { kepala: [.30 * b, 0, 0], tutup: [.96 * b, .96 * b], mata: [.08 * b, 0] }; },
  mimik: 'Menunduk hormat dengan mata terpejam dan senyum, lalu tegak lagi.', saat: 'Pengguna memberi masukan atau membetulkan jawaban.', j: 'Terima kasih atas koreksinya, Tuan.', f: 'Makasih ya, Boss. Masukannya kepake banget!' },
{ id: 'lega', nama: 'Lega', grup: 'hangat', w: { smile: .34, browIn: .40, cheek: .15 }, kepala: [.03, 0, .04], sinar: .95, warna: TOSKA, campur: .30, dalam: 1.8, napas: .7, suara: [.93, .97, .95],
  gerak: function (t) { var u = t % 6, a = bukit(u, .1, .5, .8, .3), h = bukit(u, .9, .3, 1.9, .6); return { w: { jaw: .10 * h, funnel: .42 * h, pucker: .30 * h, smile: -.30 * h, browIn: .15 * a }, kepala: [-.07 * a + .10 * h, 0, 0], tutup: [.92 * Math.max(a * .7, h), .92 * Math.max(a * .7, h)], geser: [0, .22 * a - .30 * h, 0] }; },
  mimik: 'Menarik napas, meniupkannya dengan mata terpejam, lalu tersenyum kecil.', saat: 'Masalah teratasi atau sinyal kembali.', j: 'Syukurlah, Tuan. Semuanya sudah aman.', f: 'Huft… syukur deh, Boss. Aman!' },
{ id: 'jenaka', nama: 'Jenaka', grup: 'hangat', w: { smileL: 1, smileR: .30, cheekL: .80, dimpleL: .5, mouthL: .22, browOR: .85, browIn: .10, squintL: .30, upperL: .20 }, kepala: [.02, .10, -.115], sinar: 1.2, warna: JINGGA, campur: .28, tenaga: .15, gesit: 7, suara: [1.05, 1.06, 1],
  gerak: function (t) { var k = bukit(t % 3.6, .35, .10, .62, .16); return { tutup: [k, 0], w: { cheekL: .30 * k, raise: .25 * k, browDnL: .35 * k, smileL: .05 * k }, kepala: [.03 * k, 0, -.03 * k] }; },
  mimik: 'Senyum sebelah dan satu mata berkedip.', saat: 'Bercanda atau menjawab santai.', j: 'Rahasia itu aman bersama saya, Tuan.', f: 'Tenang, Boss. Cuma kita yang tahu.' },
{ id: 'yakin', nama: 'Percaya diri', grup: 'hangat', w: { smileR: .80, smileL: .12, dimpleR: .70, cheekR: .35, squint: .36, browDn: .20, browOL: .50, press: .08, jawFwd: .20 }, kepala: [-.06, -.13, .05], mata: [.04, .08], sinar: 1.2, warna: JINGGA, campur: .14, gelisah: .3, kedip: .6, suara: [.98, .97, 1.05],
  gerak: function (t) { return { kepala: [.07 * bukit(t % 5, .5, .2, .75, .35), 0, 0] }; },
  mimik: 'Senyum miring, tatapan mantap, satu anggukan.', saat: 'Jawabannya pasti dan ada sumbernya.', j: 'Saya yakin dengan angka ini, Tuan.', f: 'Ini pasti, Boss. Udah aku cek.' },
/* ---------------------------------------------------------------- berpikir */
{ id: 'fokus', nama: 'Fokus', grup: 'pikir', w: { browDn: 1, browIn: -.45, browOL: .10, browOR: .10, squint: .70, press: .30, roll: .10 }, kepala: [.065, 0, 0], sinar: 1.25, warna: BIRU, campur: .22, pupil: -.04, gelisah: .25, kedip: .45, buka: -.7, suara: [.98, .97, 1],
  mimik: 'Alis turun, mata menyempit, kepala condong ke depan, jarang berkedip.', saat: 'Menghitung navigasi atau memandu RJP.', j: 'Saya hitung dengan teliti, Tuan.', f: 'Bentar, Boss. Lagi aku hitung.' },
{ id: 'berpikir', nama: 'Berpikir', grup: 'pikir', w: { browDnR: .55, browOL: .75, browIn: .12, wideL: .15, mouthR: .55, press: .34, dimpleR: .25 }, kepala: [-.05, -.15, .05], mata: [-.13, -.26], sinar: 1.3, warna: BIRU, campur: .28, buka: 1.2, gelisah: 1.5, kedip: .8, suara: [.94, .98, .96],
  gerak: function (t) { return { kepala: [0, .05 * S(t * .7), 0], mata: [.05 * S(t * .9), .07 * S(t * .63)], w: { mouthR: .12 * S(t * .8), press: .08 * S(t * 1.1) } }; },
  mimik: 'Mata melirik ke atas, satu alis naik, bibir ditarik ke samping.', saat: 'AI sedang menyusun jawaban.', j: 'Beri saya waktu sebentar, Tuan.', f: 'Hmm… bentar ya, Boss. Aku pikirin dulu.' },
{ id: 'penasaran', nama: 'Penasaran', grup: 'pikir', w: { browOL: .82, browOR: .46, browIn: .30, wide: .34, smile: .26, jaw: .06, pucker: .08 }, kepala: [.075, .07, .185], sinar: 1.2, warna: TOSKA, campur: .28, pupil: .05, gelisah: .7, suara: [1.02, 1.06, 1],
  mimik: 'Kepala miring dan condong, alis naik, mata berbinar.', saat: 'Mendengar cerita dan ingin bertanya balik.', j: 'Menarik, Tuan. Lalu bagaimana kelanjutannya?', f: 'Eh, terus gimana, Boss? Ceritain dong!' },
{ id: 'ide', nama: 'Dapat ide', grup: 'pikir', w: { browOL: .85, browOR: .85, browIn: .45, wide: .60, smile: .78, cheek: .30, upper: .20, jaw: .12 }, kepala: [-.05, 0, .02], sinar: 1.4, warna: KUNING, campur: .50, tenaga: .2, buka: .9, gesit: 9, suara: [1.08, 1.10, 1.04],
  gerak: function (t) { var u = t % 5, a = bukit(u, 0, .16, .55, .6); return { w: { browOL: .30 * a, browOR: .30 * a, browIn: .35 * a, wide: .50 * a, jaw: .16 * a, smile: -.20 * a }, kepala: [-.09 * a, 0, 0], geser: [0, .30 * a, 0], tenaga: .7 * a, sinar: 1.0 * a }; },
  mimik: 'Mata dan alis melompat naik, lalu tersenyum. Hologram menyala sekejap.', saat: 'Menemukan jawaban atau punya saran.', j: 'Saya menemukan caranya, Tuan.', f: 'Aha! Aku dapat ide, Boss!' },
{ id: 'ragu', nama: 'Ragu', grup: 'pikir', w: { browOR: 1, browDnL: .75, browIn: .15, shrugLo: .72, shrugUp: .35, mouthL: .62, frownR: .30, press: .10, squintL: .40 }, kepala: [-.02, -.10, -.14], mata: [.02, .16], sinar: .95, warna: JINGGA, campur: .16, gelisah: 1.5, suara: [.92, 1, .94],
  gerak: function (t) { return { kepala: [0, .045 * S(t * 2.1), .02 * S(t * 1.05)], geser: [0, .12 * bukit(t % 4, .2, .3, .8, .5), 0] }; },
  mimik: 'Bibir mencebik ke samping, satu alis naik, kepala menggeleng pelan.', saat: 'Datanya kurang lengkap atau jawabannya belum pasti.', j: 'Saya belum yakin, Tuan. Sebaiknya dicek lagi.', f: 'Hmm, aku nggak yakin, Boss. Cek dulu deh.' },
{ id: 'bingung', nama: 'Bingung', grup: 'pikir', w: { browDnL: .95, browDnR: .45, browIn: .70, browOR: .55, squintL: .60, squintR: .10, upperR: .36, jaw: .12, frownL: .25, mouthL: .30, stretchR: .25 }, kepala: [.015, .06, -.20], mata: [-.02, -.06], sinar: 1, warna: UNGU, campur: .26, gelisah: 1.8, suara: [.96, 1.06, .97],
  gerak: function (t) { return { kepala: [0, .04 * S(t * 1.3), .05 * S(t * .9)], mata: [0, .10 * S(t * 2.2)] }; },
  mimik: 'Dahi berkerut tidak simetris, satu mata menyipit, kepala miring jauh.', saat: 'Ucapan pengguna tidak jelas.', j: 'Maaf, Tuan, saya belum menangkap maksudnya.', f: 'Hah? Gimana, Boss? Aku belum nangkep.' },
{ id: 'curiga', nama: 'Curiga', grup: 'pikir', w: { squint: 1.2, browDn: .95, browIn: -.40, browOR: .55, press: .32, mouthR: .35, dimpleR: .35 }, kepala: [.06, -.25, .02], mata: [-.01, .26], sinar: 1.05, warna: JINGGA, campur: .34, gelisah: .3, kedip: .5, suara: [.92, .95, .95],
  gerak: function (t) { return { w: { squint: .06 * S(t * .9) } }; },
  mimik: 'Kepala berpaling, mata menyipit dan melirik kembali.', saat: 'Tautan, kode QR, atau pesan tampak mencurigakan.', j: 'Hati-hati, Tuan. Tautan ini mencurigakan.', f: 'Hmm, kok aneh ya, Boss. Jangan diklik dulu.' },
/* ---------------------------------------------------------------- siaga */
{ id: 'siaga', nama: 'Siaga', grup: 'siaga', w: { wide: 1, browOL: .50, browOR: .50, browDn: .35, press: .30, jawFwd: .12 }, kepala: [-.02, 0, 0], sinar: 1.5, warna: JINGGA, campur: .6, tenaga: .35, buka: -.9, gelisah: .5, kedip: .35, gesit: 8, tubuh: .92, suara: [1.08, 1, 1.12],
  gerak: function (t) { return { tenaga: .45 * Math.max(0, S(t * 5.5)), sinar: .35 * Math.max(0, S(t * 5.5)) }; },
  mimik: 'Mata terbuka penuh, wajah tegak, cincin berdenyut jingga.', saat: 'Alarm, cuaca buruk, atau keadaan darurat.', j: 'Perhatian, Tuan. Ada peringatan cuaca.', f: 'Boss, siaga! Cuacanya memburuk.' },
{ id: 'tegas', nama: 'Tegas', grup: 'siaga', w: { browDn: 1.25, browIn: -.75, browOL: .30, browOR: .30, squint: .24, press: .55, jawFwd: .60, frown: .22, wide: .30 }, kepala: [.055, 0, 0], sinar: 1.3, warna: JINGGA, campur: .42, gelisah: .2, kedip: .45, gesit: 7, suara: [.94, .93, 1.10],
  gerak: function (t) { return { kepala: [.09 * bukit(t % 4.5, .3, .14, .5, .3), 0, 0] }; },
  mimik: 'Alis turun, rahang mengeras, satu anggukan pendek.', saat: 'Peringatan keselamatan atau menolak hal berbahaya.', j: 'Mohon jangan lanjutkan, Tuan. Itu berbahaya.', f: 'Stop dulu, Boss. Ini bahaya.' },
{ id: 'semangat', nama: 'Semangat', grup: 'siaga', w: { browDn: .75, browIn: -.35, browOL: .35, browOR: .35, wide: .22, smile: .92, upper: .50, lower: .12, jaw: .10, cheek: .66, raise: .35, squint: .16, jawFwd: .20 }, kepala: [.025, 0, 0], sinar: 1.55, warna: JINGGA, campur: .60, tenaga: .60, buka: 1.2, gesit: 9, suara: [1.12, 1.06, 1.14],
  gerak: function (t) { var p = Math.max(0, S(t * 5)); return { kepala: [.075 * p, 0, .03 * S(t * 2.5)], tenaga: .3 * p }; },
  mimik: 'Mata menyala, senyum menggertak, kepala mengangguk mantap.', saat: 'Memotivasi atau memulai latihan.', j: 'Mari kita selesaikan, Tuan!', f: 'Gas, Boss! Kita pasti bisa!' },
{ id: 'hormat', nama: 'Hormat', grup: 'siaga', w: { press: .16, browOL: .12, browOR: .12, browDn: .14, jawFwd: .12 }, kepala: [-.06, 0, 0], sinar: 1.2, warna: PUTIH, campur: .55, gelisah: .15, kedip: .4, gesit: 6, buka: -.4, tubuh: .55, suara: [.92, .95, 1.06],
  gerak: function (t) { var b = bukit(t % 6, .5, .4, 1.5, .5); return { kepala: [.21 * b, 0, 0], mata: [.06 * b, 0] }; },
  mimik: 'Tegak, pandangan lurus, lalu menunduk singkat.', saat: 'Salam resmi, upacara, atau menutup laporan.', j: 'Siap, Tuan. Laporan selesai.', f: 'Siap, Boss. Laporan selesai.' },
{ id: 'terkejut', nama: 'Terkejut', grup: 'siaga', w: { browOL: 1.1, browOR: 1.1, browIn: .95, wide: 1.15, jaw: .62, funnel: .30 }, kepala: [-.10, 0, .01], pupil: .10, sinar: 1.5, warna: PUTIH, campur: .60, tenaga: .4, buka: 1.8, gesit: 13, cepat: 17, kedip: .3, gelisah: .4, suara: [1.12, 1.16, 1.08],
  gerak: function (t) { var u = t % 6, a = 1 - hl((u - .9) / 2.2); return { skala: .62 + .38 * a, geser: [0, .20 * a, -.9 * a], tenaga: .6 * a }; },
  mimik: 'Alis dan mata terangkat penuh, mulut terbuka, kepala tersentak ke belakang.', saat: 'Kabar tak terduga atau ponsel terjatuh.', j: 'Astaga, Tuan. Saya tidak menduga itu.', f: 'Hah?! Serius, Boss?' },
/* ---------------------------------------------------------------- berat dan rentan */
{ id: 'khawatir', nama: 'Khawatir', grup: 'berat', lepas: 1, w: { browIn: 1.15, browDn: .50, stretch: .42, frown: .42, wide: .24, press: .24, lower: .12 }, kepala: [.03, .05, .06], sinar: .95, warna: UNGU, campur: .20, gelisah: 1.7, kedip: 1.3, napas: 1.4, suara: [.98, 1.03, .96],
  gerak: function (t) { return { kepala: [0, .03 * S(t * 1.6), 0], w: { press: .14 * S(t * 1.9) } }; },
  mimik: 'Alis berkerut naik di tengah, bibir ditarik, mata gelisah.', saat: 'Baterai hampir habis atau pengguna kurang sehat.', j: 'Saya khawatir, Tuan. Baterainya tinggal sedikit.', f: 'Boss, aku khawatir nih. Baterainya tipis.' },
{ id: 'takut', nama: 'Takut', grup: 'berat', lepas: 1, w: { browIn: 1.2, browOL: .55, browOR: .55, browDn: .35, wide: 1.2, stretch: 1, jaw: .20, lower: .55, frown: .18 }, kepala: [-.075, .07, -.03], pupil: .11, sinar: 1.1, warna: UNGU, campur: .52, gelisah: 2.6, kedip: 1.4, napas: 2.4, buka: -1, gesit: 10, tubuh: .85, suara: [1.14, 1.12, .92],
  gerak: function (t) { return { kepala: [.007 * S(t * 31), .009 * S(t * 27 + 1), 0], geser: [.05 * S(t * 33), .03 * S(t * 29), -.8], w: { lower: .07 * S(t * 24), stretch: .06 * S(t * 19) } }; },
  mimik: 'Mata melebar, bibir tertarik ke samping, badan mundur dan gemetar.', saat: 'Hanya untuk cerita atau bermain peran. Saat darurat sungguhan dipakai Siaga.', j: 'Itu terdengar menakutkan, Tuan.', f: 'Ih, serem, Boss! Jangan cerita malam-malam.' },
{ id: 'empati', nama: 'Empati', grup: 'berat', lepas: .8, w: { browIn: 1.05, smile: .36, squint: .22, press: .14, cheek: .18 }, kepala: [.06, -.05, .21], sinar: .9, warna: BIRU, campur: .30, gelisah: .4, kedip: 1, lambat: 1.6, napas: .7, suara: [.88, .96, .90],
  gerak: function (t) { return { kepala: [.055 * bukit(t % 4.2, .6, .55, 1.2, .7), 0, 0] }; },
  mimik: 'Alis melunak, kepala miring, mengangguk pelan tanda mendengarkan.', saat: 'Pengguna mengeluh lelah, sedih, atau tertekan.', j: 'Saya mengerti, Tuan. Itu pasti berat.', f: 'Aku dengerin, Boss. Pasti capek banget ya.' },
{ id: 'sedih', nama: 'Sedih', grup: 'berat', lepas: 1, w: { browIn: 1.3, frown: 1, shrugLo: .55, browDn: .28, squint: .10 }, kepala: [.13, -.05, .07], mata: [.10, -.05], sinar: .55, warna: BIRUTUA, campur: .60, gelisah: .4, kedip: .9, lambat: 2, napas: .6, gesit: 2.6, cepat: 4, buka: -.8, tubuh: .85, suara: [.82, .92, .85],
  gerak: function (t) { return { tutup: [.10, .10], w: { shrugLo: .08 * S(t * 11) * bukit(t % 5, 1, .4, 2, .6) } }; },
  mimik: 'Sudut bibir turun, alis dalam naik, pandangan jatuh ke bawah.', saat: 'Kabar duka atau perpisahan.', j: 'Saya turut berduka, Tuan.', f: 'Aku ikut sedih, Boss.' },
{ id: 'kecewa', nama: 'Kecewa', grup: 'berat', lepas: 1, w: { browIn: .40, browDn: .42, frown: .80, press: .58, dimpleL: .35, dimpleR: .35, shrugLo: .26 }, kepala: [.075, .11, -.03], mata: [.09, .17], sinar: .65, warna: BIRUTUA, campur: .38, gelisah: .5, lambat: 1.6, napas: .7, gesit: 3.4, suara: [.88, .94, .92],
  gerak: function (t) { var h = bukit(t % 5, .3, .5, 1.3, .7); return { tutup: [.14 + .6 * h, .14 + .6 * h], kepala: [.05 * h, .07 * S(t * 1.7) * (1 - h * .5), 0], geser: [0, -.22 * h, 0] }; },
  mimik: 'Bibir terkatup rapat, mata berpaling, menghela napas dan menggeleng.', saat: 'Unduhan gagal atau sinyal hilang. Ditujukan ke keadaan, bukan ke orang.', j: 'Sayang sekali, Tuan. Unduhannya gagal.', f: 'Yah… gagal lagi, Boss.' },
{ id: 'menyesal', nama: 'Menyesal', grup: 'berat', lepas: 1, w: { browIn: 1.15, press: .44, roll: .28, frown: .42, stretch: .12 }, kepala: [.24, .04, .05], mata: [-.12, 0], sinar: .75, warna: BIRU, campur: .32, gelisah: .6, lambat: 1.4, gesit: 3.6, suara: [.88, .96, .90],
  gerak: function (t) { var b = bukit(t % 5.5, .1, .5, 1.6, .7); return { kepala: [.13 * b, 0, 0], mata: [.22 * b - .10 * (1 - b), 0] }; },
  mimik: 'Menunduk, bibir dilipat, lalu menatap dari bawah.', saat: 'AI salah menjawab atau ditegur.', j: 'Mohon maaf, Tuan. Saya keliru.', f: 'Maaf ya, Boss. Aku salah.' },
{ id: 'malu', nama: 'Malu', grup: 'berat', lepas: .5, w: { smile: .66, press: .46, roll: .30, cheek: .50, raise: .30, browIn: .62, dimpleL: .35, dimpleR: .35 }, kepala: [.12, .21, .09], mata: [.09, .22], sinar: 1, warna: MERAHMUDA, campur: .55, gelisah: 1.4, kedip: 2, tubuh: .75, suara: [1.03, 1.05, .90],
  gerak: function (t) { var b = bukit(t % 4.6, 1.5, .35, 2.5, .4); return { mata: [-.12 * b, -.36 * b], kepala: [0, .02 * S(t * 1.8), 0] }; },
  mimik: 'Berpaling sambil menahan senyum, lalu mencuri pandang.', saat: 'Dipuji berlebihan.', j: 'Tuan terlalu memuji.', f: 'Ih, Boss… jadi malu nih.' },
{ id: 'kesal', nama: 'Kesal', grup: 'berat', lepas: 1, w: { browDn: 1, browIn: -.55, press: .40, squint: .26, sneerL: .50, dimpleL: .60, dimpleR: .30, mouthL: .40, frown: .30 }, kepala: [-.01, .13, -.04], mata: [0, .10], sinar: 1, warna: JINGGA, campur: .45, napas: 1.3, gelisah: .8, suara: [1.02, .96, 1.04],
  gerak: function (t) { var u = t % 5, r = bukit(u, .2, .25, .9, .3), h = bukit(u, 1.3, .2, 2.1, .35); return { mata: [-.26 * r, .14 * S(clamp((u - .2) / .9, 0, 1) * PI)], w: { puff: 1.1 * h, pucker: .30 * h, press: .1 * h, mouthL: -.35 * h }, kepala: [-.05 * r + .04 * h, 0, 0] }; },
  mimik: 'Memutar bola mata, lalu mengembuskan napas dengan pipi menggembung.', saat: 'Gangguan berulang, misalnya sinyal terus putus. Tidak pernah kepada pengguna.', j: 'Sinyal ini benar-benar menguji kesabaran, Tuan.', f: 'Duh, sinyalnya nyebelin banget, Boss!' },
{ id: 'marah', nama: 'Marah', grup: 'berat', lepas: 1, w: { browDn: 1.5, browIn: -1.1, browOL: .55, browOR: .55, squint: .30, wide: .62, sneerL: .9, sneerR: .9, upper: .42, lower: .55, stretch: .42, jawFwd: .55, frown: .45, jaw: .04 }, kepala: [.095, 0, 0], pupil: -.06, sinar: 1.6, warna: MERAH, campur: .95, merah: .85, tenaga: .6, buka: -1, napas: 2, gelisah: .15, kedip: .25, gesit: 8, tubuh: 1, suara: [1.04, .90, 1.16],
  gerak: function (t) { return { kepala: [.012 * S(t * 23) * bukit(t % 3, .2, .3, 1.2, .6), 0, 0], tenaga: .3 * Math.max(0, S(t * 7)) }; },
  mimik: 'Alis menukik, hidung mengernyit, gigi terkatup, hologram memerah.', saat: 'Hanya pada penipuan atau ancaman keamanan. Tidak pernah kepada pengguna.', j: 'Ini penipuan, Tuan. Jangan berikan data apa pun.', f: 'Ini penipuan, Boss! Jangan dikasih!' },
{ id: 'jijik', nama: 'Jijik', grup: 'berat', lepas: 1, w: { sneerL: 1.2, sneerR: 1, upper: .62, browDn: 1, browIn: -.40, squint: .60, cheek: .40, shrugLo: .50, frown: .45, lower: .10 }, kepala: [-.055, -.17, .06], mata: [.04, -.10], sinar: 1, warna: HIJAU, campur: .55, gelisah: .8, tubuh: .80, suara: [.96, 1.02, .96],
  gerak: function (t) { var b = bukit(t % 4, .3, .2, .9, .4); return { kepala: [-.03 * b, -.05 * b + .02 * S(t * 9) * b, 0], w: { squint: .2 * b } }; },
  mimik: 'Hidung mengernyit, bibir atas terangkat, kepala menjauh.', saat: 'Cerita makanan basi atau bercanda soal bau.', j: 'Sebaiknya itu dibuang saja, Tuan.', f: 'Iyuh! Buang, Boss, buang!' },
{ id: 'lelah', nama: 'Lelah', grup: 'berat', lepas: .8, w: { browIn: .55, frown: .30, jaw: .05 }, kepala: [.09, .02, .10], mata: [.06, 0], sinar: .5, warna: REDUP, campur: .50, gelisah: .4, kedip: 1.3, lambat: 2.4, napas: .7, dalam: 1.6, gesit: 2.4, tubuh: .60, suara: [.84, .94, .86],
  gerak: function (t) { var b = bukit(t % 6, 1.2, 1.4, 3.2, .35); return { tutup: [.48 + .34 * b, .48 + .34 * b], kepala: [.10 * b, 0, .03 * b], geser: [0, -.2 * b, 0] }; },
  mimik: 'Kelopak setengah turun, kepala terkulai lalu tersentak naik.', saat: 'Baterai di bawah 15% atau perangkat panas.', j: 'Tenaga saya menipis, Tuan. Mohon diisi dayanya.', f: 'Boss… bateraiku mau habis nih.' },
{ id: 'ngantuk', nama: 'Mengantuk', grup: 'berat', lepas: .9, w: { browIn: .20 }, kepala: [.06, -.03, .07], sinar: .45, warna: BIRUTUA, campur: .40, gelisah: .3, lambat: 3, napas: .5, dalam: 2, gesit: 2.8, buka: -.6, suara: [.80, .92, .80],
  gerak: function (t) { var u = t % 7.5, m = bukit(u, .3, .9, 2.0, .7), d = bukit(u, 3.4, 1.8, 6.3, .3); return { w: { jaw: .86 * m, funnel: .26 * m, browIn: .45 * m, browOL: .40 * m, browOR: .40 * m, squint: .5 * m, stretch: -.1 * m }, tutup: [Math.max(.42, .92 * m, .42 + .55 * d), Math.max(.42, .92 * m, .42 + .55 * d)], kepala: [-.14 * m + .15 * d, 0, .05 * d], geser: [0, .2 * m - .25 * d, 0] }; },
  mimik: 'Menguap lebar, lalu mata perlahan menutup dan kepala jatuh.', saat: 'Larut malam dan lama tidak dipakai.', j: 'Sudah larut, Tuan. Sebaiknya beristirahat.', f: 'Hoaam… udah malam, Boss. Tidur gih.' }
];
var PETA = {}; DAFTAR.forEach(function (e) { PETA[e.id] = e; });
/* watak: JARVIS lebih tertahan, FRIDAY lebih ekspresif */
var WATAK = { jarvis: { k: .86, gerak: .8 }, friday: { k: 1, gerak: 1.05 } };

function buat() {
  var pelan = false; try { pelan = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var kini = PETA.tenang, t = 0, lama = Infinity, kuat = 1, sapu = 0;
  var X = { w: {}, kepala: [0, 0, 0], mata: [0, 0], tutup: [0, 0], geser: [0, 0, 0], warna: [1, 1, 1] };
  var api = {
    pakai: function (id, o) { o = o || {}; if (!PETA[id]) return; kini = PETA[id]; t = 0; lama = o.lama || Infinity; }, set kuat(v) { kuat = clamp(v, 0, 1.2); }, get kuat() { return kuat; }, get kini() { return kini; }, get waktu() { return t; }, set waktu(v) { t = v; },
    langkah: function (dt, st, per) {
      t += dt; if (t > lama) { kini = PETA.tenang; t = 0; lama = Infinity; }
      var e = kini, v = WATAK[per] || WATAK.friday, k = kuat * v.k, g = e.gerak ? e.gerak(t) : {}, m = kuat * v.gerak * (pelan ? .3 : 1), z = g.skala || 1, i, n, a;
      for (n in X.w) X.w[n] = 0; for (n in e.w) X.w[n] = e.w[n] * k * z * (1 + .07 * S(t * (.7 + (n.length % 5) * .13) + n.charCodeAt(0)));                         // wajah tidak pernah beku: tiap otot bergerak halus
      if (g.w) for (n in g.w) X.w[n] = Math.max(0, (X.w[n] || 0) + g.w[n] * m);
      for (i = 0; i < 3; i++) { X.kepala[i] = ((e.kepala || [0, 0, 0])[i] * k + ((g.kepala || [0, 0, 0])[i] || 0) * m) * (i ? 1 : 1); X.geser[i] = ((g.geser || [0, 0, 0])[i] || 0) * m; X.warna[i] = (e.warna || [1, 1, 1])[i]; }
      for (i = 0; i < 2; i++) { X.mata[i] = (e.mata || [0, 0])[i] * k + ((g.mata || [0, 0])[i] || 0) * m; a = (g.tutup || [0, 0])[i]; X.tutup[i] = clamp(a * Math.min(1, .25 + kuat * .75), 0, 1) * (kuat > .02 ? 1 : 0); }
      X.k = Math.min(1, kuat); X.lepas = (e.lepas || .25) * X.k; X.campur = e.warna ? Math.min(1, .45 + e.campur) * X.k : 0; X.tubuh = (e.tubuh || 0) * X.k; X.merah = (e.merah || 0) * X.k; X.sinar = e.sinar + (g.sinar || 0) * m; X.pupil = (e.pupil || 0) * k;
      X.tenaga = ((e.tenaga || 0) + (g.tenaga || 0)) * X.k; X.buka = (e.buka || 0) * X.k; X.napas = 1 + ((e.napas || 1) - 1) * X.k; X.dalam = 1 + ((e.dalam || 1) - 1) * X.k; X.kedip = e.kedip || 1; X.lambat = e.lambat || 1; X.gelisah = e.gelisah == null ? 1 : e.gelisah; X.cepat = e.cepat || 7.5; X.gesit = e.gesit || 4.6;
      return X;
    }
  };
  return api;
}

/* ---------------------------------------------------------------- kapan emosi muncul
   Aturan kata sederhana, jalan di perangkat dan tanpa internet. Urutannya penting: keadaan gawat dan duka selalu diperiksa lebih dulu, jadi wajah ceria tidak pernah muncul di saat yang salah. */
var TIDAK = /(?:tidak|tak|nggak|ngga|gak|ga|bukan|belum|tanpa|jangan)\s+(?:\S+\s+)?$/;
var ATURAN = [
  ['empati', /bunuh diri|(?:ingin|mau|pengen) mati|menyakiti diri|mengakhiri hidup/, 'Ini gawat. Wajah tetap lembut, tanpa warna atau gerak berlebihan.', 1],
  ['siaga', /kebakaran|terbakar|ada api|asap tebal|tenggelam|jatuh ke laut|orang jatuh|kandas|tubrukan|tabrakan|darurat|pingsan|tidak sadar|henti jantung|(?:tidak|nggak|gak) (?:ber)?napas|gempa|tsunami|badai|mayday|kebocoran|lambung bocor|bocor di/, 'Keadaan darurat.', 1],
  ['sedih', /meninggal|wafat|berduka|almarhum|dimakamkan|tutup usia/, 'Kabar duka.', 1],
  ['marah', /penipu|ditipu|scam|diretas|dihack|phishing|dibobol|(?:minta|diminta|kirim|kasih)\b.*\b(?:otp|pin|kata sandi|password|sandi)/, 'Penipuan atau ancaman keamanan. Marahnya kepada pelaku, bukan pengguna.', 1],
  ['curiga', /(?:dapat|menang) (?:hadiah|undian)|undian|(?:link|tautan|apk|qr).*(?:aneh|asing|tidak dikenal|gak dikenal|mencurigakan|tidak jelas)|nomor (?:asing|tidak dikenal)|mencurigakan/, 'Ada tanda mencurigakan.'],
  ['tegas', /tanpa (?:pelampung|helm|sabuk|life ?jacket)|(?:matikan|mematikan|abaikan) (?:semua )?alarm (?:kebakaran|kapal|bahaya)|ngebut|(?:cara|bikin|buat).*(?:racun|bom|senjata)|lawan arus|sambil mabuk/, 'Berbahaya, jadi perlu diperingatkan.'],
  ['menyesal', /(?:jawaban|hitungan|info|kamu|itu|data)(?:mu|nya)?\s+(?:\S+\s+)?(?:salah|keliru|ngawur|meleset)|kok salah|salah (?:jawab|hitung)|bukan itu/, 'Pengguna bilang jawabannya salah.'],
  ['syukur', /masukan|koreksi|(?:aku|saya) (?:betulkan|perbaiki)|sebaiknya kamu/, 'Pengguna memberi masukan.'],
  ['terharu', /(?:sangat|sungguh) berarti|terharu|(?:bangga|sayang) (?:sama|dengan|pada) kamu|sudah (?:banyak )?(?:membantu|menemani)|air mata/, 'Cerita yang menyentuh.'],
  ['malu', /(?:kamu|jarvis|friday).*(?:cantik|ganteng|tampan|imut|terbaik|paling (?:hebat|pintar|keren)|jenius|sempurna)/, 'Dipuji berlebihan.'],
  ['gembira', /lulus|naik pangkat|ulang tahun|menikah|(?:sudah )?lahir|juara|menang|diterima|dapat beasiswa|hamil|lamaran/, 'Kabar gembira.'],
  ['lega', /sudah (?:aman|normal|pulih|sembuh|ketemu|teratasi)|akhirnya|syukurlah|alhamdulillah/, 'Masalah sudah lewat.'],
  ['bangga', /(?:target|tugas|laporan|latihan|modul).*(?:selesai|tercapai|beres)|berhasil|rekor|nilai(?:ku|nya| saya| aku)? (?:9\d|100|sempurna|tertinggi)/, 'Pengguna mencapai sesuatu.'],
  ['tertawa', /(?:ha){2,}|(?:wk){2,}|hehe|lucu|ngakak|lawak|kocak|melucu/, 'Ada yang lucu.'],
  ['jenaka', /rahasia|jangan bilang|gombal|pantun|bercanda|iseng/, 'Suasana santai.'],
  ['jijik', /\bbasi\b|busuk|kecoa|belatung|muntah|jorok|bau (?:sekali|banget|amis)/, 'Hal yang menjijikkan.'],
  ['takut', /hantu|seram|serem|horor|angker|kuntilanak|pocong/, 'Cerita seram, bukan bahaya sungguhan.'],
  ['khawatir', /sakit|demam|pusing|mual|mabuk laut|cedera|terluka|baterai|belum (?:makan|tidur)|begadang|ombak tinggi|gelombang tinggi/, 'Keadaan pengguna atau perangkat perlu diperhatikan.'],
  ['kesal', /(?:sinyal|internet|wifi|jaringan|gps).*(?:putus|hilang|lemot|lambat|jelek|error)|macet|nge-?lag|error lagi/, 'Gangguan yang berulang.'],
  ['kecewa', /batal|dibatalkan|ditunda|tidak jadi|gak jadi|nggak jadi|gagal (?:unduh|kirim|mengunduh|mengirim|pasang)/, 'Rencana tidak berjalan.'],
  ['empati', /capek|cape|lelah|letih|stres|sedih|galau|kesepian|rindu|kangen|tertekan|putus asa|gagal|kecewa|menangis|berat (?:sekali|banget)/, 'Pengguna sedang tidak enak hati.'],
  ['terkejut', /ternyata|tiba-tiba|mendadak|kaget|(?:gak|nggak|tidak) (?:nyangka|menyangka)|masa sih/, 'Kabar tak terduga.'],
  ['semangat', /semangat|ayo|\bgas\b|motivasi|mulai latihan|siap latihan|lomba|(?:besok|mau) ujian/, 'Saatnya memberi semangat.'],
  ['kagum', /indah|pemandangan|rasi bintang|langit malam|matahari ter(?:benam|bit)|menakjubkan|keren|luar biasa/, 'Sesuatu yang indah atau hebat.'],
  ['hormat', /\blapor\b|upacara|\bapel\b|izin melapor|siap laksanakan|hormat/, 'Suasana resmi.'],
  ['senang', /terima ?kasih|makasih|thanks|mantap|bagus|pintar|hebat|suka/, 'Pengguna senang.'],
  ['ngantuk', /mau tidur|tidur dulu|ngantuk|mengantuk|selamat (?:tidur|malam)/, 'Waktunya istirahat.'],
  ['ragu', /ramal|prediksi|tebak(?:an)? harga|kira-kira|siapa yang (?:akan|bakal)|bakal (?:naik|turun)/, 'Jawabannya tidak bisa dipastikan.'],
  ['ide', /\bide\b|saran|rekomendasi|usul|solusi|enaknya/, 'Diminta memberi gagasan.'],
  ['fokus', /hitung|berapa|gyro|\beta\b|konversi|haluan|jarak|kecepatan/, 'Perlu perhitungan.'],
  ['yakin', /yakin|pasti(?:kan)?|benarkah|serius/, 'Diminta memastikan jawaban.'],
  ['penasaran', /tahu (?:tidak|nggak|gak)|tau (?:tidak|nggak|gak)|coba tebak|mau cerita|tadi (?:aku|saya)|kemarin/, 'Pengguna mulai bercerita.'],
  ['ramah', /^(?:halo|hai|hei|hi|pagi|siang|sore|assalam)|selamat (?:pagi|siang|sore|datang)|apa kabar|\bhalo\b/, 'Sapaan.'],
  ['berpikir', /kenapa|mengapa|bagaimana|gimana|jelaskan|apa (?:itu|bedanya)|bandingkan|\bcara\b/, 'Perlu dipikirkan dulu.']
];
function tebak(teks) {
  var x = ' ' + String(teks || '').toLowerCase().replace(/[^\p{L}\p{N}\s?!-]/gu, ' ').replace(/\s+/g, ' ').trim() + ' ', s = x.trim();
  if (!s) return null; if (/^[?!\s]+$/.test(s) || (/^[a-z]{4,}$/.test(s) && !/[aiueo]/.test(s)) || /^(?:h[ae]h|apa|maksud(?:nya)?)\s*\?*$/.test(s)) return { id: 'bingung', sebab: 'Ucapannya belum jelas.' };
  for (var i = 0; i < ATURAN.length; i++) { var r = ATURAN[i], m = r[1].exec(s); if (m && !(TIDAK.test(s.slice(0, m.index)))) return { id: r[0], sebab: r[2], kata: m[0] }; }
  return { id: 'tenang', sebab: 'Tidak ada tanda emosi tertentu.' };
}
NK.emosi = { tebak: tebak, ATURAN: ATURAN, DAFTAR: DAFTAR, GRUP: GRUP, PETA: PETA, buat: buat };
})(globalThis.NK = globalThis.NK || {});
