//! Setelan aplikasi, disimpan di folder konfigurasi pengguna (setelan.json).
use serde::{Deserialize, Serialize};
use std::path::Path;

#[derive(Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct Setelan {
    /// mati | baca | penuh
    pub akses: String,
    pub pilot: bool,
    pub pintas: String,
    /// menutup jendela = tetap siaga di dekat jam
    pub baki: bool,
    pub tahu_baki: bool,
    pub atas: bool,
}

impl Default for Setelan {
    fn default() -> Self {
        Setelan { akses: "baca".into(), pilot: false, pintas: "Ctrl+Alt+N".into(), baki: true, tahu_baki: false, atas: false }
    }
}

impl Setelan {
    pub fn baca(folder: &Path) -> Self {
        let mut s: Setelan = std::fs::read_to_string(folder.join("setelan.json"))
            .ok()
            .and_then(|t| serde_json::from_str(&t).ok())
            .unwrap_or_default();
        if !["mati", "baca", "penuh"].contains(&s.akses.as_str()) {
            s.akses = "baca".into();
        }
        if s.akses != "penuh" {
            s.pilot = false;
        }
        s
    }
    pub fn simpan(&self, folder: &Path) {
        if let Ok(t) = serde_json::to_string_pretty(self) {
            tulis(folder, "setelan.json", &t);
        }
    }
}

/// Tulis ke berkas sementara lalu ganti nama, supaya listrik padam tidak merusak isinya.
pub fn tulis(folder: &Path, nama: &str, isi: &str) {
    let t = folder.join(format!("{nama}.baru"));
    if std::fs::write(&t, isi).is_ok() {
        let _ = std::fs::rename(&t, folder.join(nama));
    }
}
