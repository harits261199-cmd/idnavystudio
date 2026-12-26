/* Layar pembuka: menunggu alamat ID NAVY siap, lalu pindah ke sana.
   Setelah pernah terbuka sekali, halamannya tersimpan di komputer ini, jadi tetap terbuka walau tanpa internet. */
(function () {
  'use strict';
  var A = window.IDNAVY_APP, alamat = (A && A.alamat) || 'https://harits261199-cmd.github.io/idnavystudio/', s = document.getElementById('s'), b = document.getElementById('b'), KUNCI = 'idnavy.pernah';
  function pernah() { try { return localStorage.getItem(KUNCI) === '1'; } catch (_) { return false; } }
  function buka() { try { localStorage.setItem(KUNCI, '1'); } catch (_) {} location.replace(alamat); }
  function coba() {
    b.hidden = true; s.textContent = 'Membuka…';
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, pernah() ? 3500 : 15000);
    fetch(alamat + 'manifest.webmanifest', { mode: 'no-cors', cache: 'no-store', signal: c.signal }).then(function () { clearTimeout(t); buka(); }, function () {
      clearTimeout(t); if (pernah()) { buka(); return; }
      s.textContent = 'Pembukaan pertama membutuhkan internet sekali saja. Setelah itu ID NAVY tetap terbuka tanpa internet. Sambungkan internet, lalu coba lagi.'; b.hidden = false; b.focus();
    });
  }
  b.addEventListener('click', coba); window.addEventListener('online', function () { if (!b.hidden) coba(); }); coba();
})();
