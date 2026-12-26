//! Alarm, agenda, dan timer yang tetap datang walau jendela ditutup. Halaman mengirim daftar waktunya; di sini waktunya dijaga.
use crate::{kabari_halaman, pemberitahuan, setelan, tampilkan, Keadaan};
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::path::Path;
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Manager};

const PALING_BANYAK: usize = 400;
/// lebih lama dari ini = terlewat (komputer tidur atau mati), diberitahukan tanpa membunyikan alarm
const TELAT: u64 = 5 * 60_000;

#[derive(Clone, Serialize, Deserialize)]
pub struct Pengingat {
    pub id: String,
    /// milidetik sejak 1970
    pub at: u64,
    pub judul: String,
    #[serde(default)]
    pub isi: String,
    /// alarm: jendela dimunculkan
    #[serde(default)]
    pub tampil: bool,
}

fn kini() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0)
}

pub fn baca(folder: &Path) -> Vec<Pengingat> {
    std::fs::read_to_string(folder.join("pengingat.json"))
        .ok()
        .and_then(|t| serde_json::from_str(&t).ok())
        .unwrap_or_default()
}

fn potong(s: &str, n: usize) -> String {
    s.chars().take(n).collect()
}

pub fn atur(app: &AppHandle, mut d: Vec<Pengingat>) -> usize {
    let k = app.state::<Keadaan>();
    let t = kini();
    d.retain(|p| p.at + TELAT > t && !p.id.is_empty());
    d.sort_by_key(|p| p.at);
    d.truncate(PALING_BANYAK);
    for p in d.iter_mut() {
        p.id = potong(&p.id, 80);
        p.judul = potong(&p.judul, 120);
        p.isi = potong(&p.isi, 280);
    }
    if let Ok(s) = serde_json::to_string(&d) {
        setelan::tulis(&k.folder, "pengingat.json", &s);
    }
    let n = d.len();
    *k.pengingat.lock().unwrap() = d;
    n
}

/// Satu pengingat hanya diberitahukan sekali, siapa pun yang lebih dulu: penjaga di sini atau halaman.
pub fn kabarkan(app: &AppHandle, id: &str, judul: &str, isi: &str, tampil: bool) -> bool {
    if !id.is_empty() {
        let k = app.state::<Keadaan>();
        let mut d = k.dikabari.lock().unwrap();
        if d.iter().any(|x| x == id) {
            return false;
        }
        d.push(id.to_string());
        if d.len() > 500 {
            d.drain(..200);
        }
    }
    pemberitahuan(app, &potong(judul, 120), &potong(isi, 280));
    if tampil {
        tampilkan(app);
    }
    true
}

pub fn mulai(app: AppHandle) {
    tauri::async_runtime::spawn(async move {
        loop {
            tokio::time::sleep(Duration::from_millis(1500)).await;
            let k = app.state::<Keadaan>();
            let t = kini();
            let tiba: Vec<Pengingat> = {
                let mut d = k.pengingat.lock().unwrap();
                if !d.iter().any(|p| p.at <= t) {
                    continue;
                }
                let (a, b): (Vec<_>, Vec<_>) = d.drain(..).partition(|p| p.at <= t);
                *d = b;
                if let Ok(s) = serde_json::to_string(&*d) {
                    setelan::tulis(&k.folder, "pengingat.json", &s);
                }
                a
            };
            for p in tiba {
                let telat = t.saturating_sub(p.at) > TELAT;
                let judul = if telat { format!("Terlewat: {}", p.judul) } else { p.judul.clone() };
                kabarkan(&app, &p.id, &judul, &p.isi, p.tampil && !telat);
                kabari_halaman(&app, "pengingat", json!({ "id": p.id, "telat": telat }));
            }
        }
    });
}

#[cfg(test)]
mod uji {
    use super::*;
    #[test]
    fn teks_dipotong_aman_untuk_huruf_non_latin() {
        assert_eq!(potong("héé😀x", 4), "héé😀");
    }
    #[test]
    fn berkas_rusak_dianggap_kosong() {
        let d = std::env::temp_dir().join("idnavy-uji-pengingat");
        std::fs::create_dir_all(&d).unwrap();
        std::fs::write(d.join("pengingat.json"), "{bukan json").unwrap();
        assert!(baca(&d).is_empty());
    }
}
