//! Pendamping: program kecil yang memegang berkas, aplikasi, dan Pilot (pendamping/pendamping.mjs). Sama persis dengan pendamping laptop ID NAVY,
//! tetapi dihubungkan lewat pipa di dalam aplikasi: tidak ada port yang dibuka, jadi tidak bisa dihubungi dari jaringan atau situs lain.
use crate::Keadaan;
use serde::Serialize;
use serde_json::{json, Value};
use std::collections::HashMap;
use std::io::{BufRead, BufReader, Write};
use std::path::PathBuf;
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tauri::{AppHandle, Manager};
use tokio::sync::oneshot;

#[derive(Debug, Serialize)]
pub struct Galat {
    pub code: String,
    pub message: String,
}
impl Galat {
    pub fn baru(code: &str, message: &str) -> Self {
        Galat { code: code.into(), message: message.into() }
    }
}

type Menunggu = Arc<Mutex<HashMap<u64, oneshot::Sender<Value>>>>;

pub struct Pendamping {
    anak: Child,
    masuk: ChildStdin,
    menunggu: Menunggu,
    nomor: u64,
}

fn tersembunyi(c: &mut Command) -> &mut Command {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        c.creation_flags(0x0800_0000); // tanpa jendela konsol
    }
    c
}

fn letak(app: &AppHandle) -> Option<(PathBuf, PathBuf)> {
    let d = app.path().resource_dir().ok()?.join("pendamping");
    // Node tidak menerima awalan \\?\ yang kadang diberikan Windows
    let d = PathBuf::from(d.to_string_lossy().trim_start_matches(r"\\?\").to_string());
    let node = d.join(if cfg!(windows) { "node.exe" } else { "node" });
    let node = if node.exists() { node } else { PathBuf::from("node") };
    Some((node, d.join("pendamping.mjs")))
}

fn mulai(app: &AppHandle) -> Result<Pendamping, Galat> {
    let gagal = |e: String| Galat::baru("ENOSYS", &format!("Pendamping tidak bisa dijalankan: {e}"));
    let (node, naskah) = letak(app).ok_or_else(|| gagal("folder aplikasi tidak ditemukan".into()))?;
    let k = app.state::<Keadaan>();
    let s = k.setelan.lock().unwrap().clone();
    let mut c = Command::new(node);
    c.arg(naskah)
        .env_remove("NODE_OPTIONS")
        .env_remove("NODE_PATH")
        .env("LAPTOP_AGENT", &s.akses)
        .env("LAPTOP_PILOT", if s.pilot { "ya" } else { "mati" })
        .env("LAPTOP_LOG", k.folder.join("laptop-audit.log"))
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null());
    let mut anak = tersembunyi(&mut c).spawn().map_err(|e| gagal(e.to_string()))?;
    let masuk = anak.stdin.take().ok_or_else(|| gagal("pipa".into()))?;
    let keluar = anak.stdout.take().ok_or_else(|| gagal("pipa".into()))?;
    let menunggu: Menunggu = Arc::new(Mutex::new(HashMap::new()));
    let m2 = menunggu.clone();
    std::thread::spawn(move || {
        for baris in BufReader::new(keluar).lines() {
            let Ok(b) = baris else { break };
            let Ok(v) = serde_json::from_str::<Value>(&b) else { continue };
            if let Some(id) = v["id"].as_u64() {
                if let Some(s) = m2.lock().unwrap().remove(&id) {
                    let _ = s.send(v);
                }
            }
        }
        m2.lock().unwrap().clear(); // pengirim dibuang: semua yang menunggu mendapat galat
    });
    Ok(Pendamping { anak, masuk, menunggu, nomor: 0 })
}

pub async fn panggil(app: &AppHandle, mut pesan: Value, detik: u64) -> Result<Value, Galat> {
    let terima = {
        let k = app.state::<Keadaan>();
        let mut p = k.pendamping.lock().unwrap();
        let mati = match p.as_mut() {
            Some(x) => !matches!(x.anak.try_wait(), Ok(None)),
            None => true,
        };
        if mati {
            *p = Some(mulai(app)?);
        }
        let x = p.as_mut().unwrap();
        x.nomor += 1;
        let id = x.nomor;
        pesan["id"] = json!(id);
        let (kirim, terima) = oneshot::channel();
        x.menunggu.lock().unwrap().insert(id, kirim);
        let baris = format!("{pesan}\n");
        if x.masuk.write_all(baris.as_bytes()).and_then(|_| x.masuk.flush()).is_err() {
            x.menunggu.lock().unwrap().remove(&id);
            return Err(Galat::baru("EIO", "Pendamping berhenti. Coba lagi."));
        }
        terima
    };
    let v = match tokio::time::timeout(Duration::from_secs(detik), terima).await {
        Ok(Ok(v)) => v,
        Ok(Err(_)) => return Err(Galat::baru("EIO", "Pendamping berhenti. Coba lagi.")),
        Err(_) => return Err(Galat::baru("timeout", "Komputer tidak menjawab tepat waktu.")),
    };
    if v["ok"].as_bool() == Some(true) {
        Ok(v["result"].clone())
    } else {
        Err(Galat::baru(v["code"].as_str().unwrap_or("error"), v["message"].as_str().unwrap_or("Gagal.")))
    }
}

/// Dipakai saat izin berubah dan saat aplikasi keluar. Panggilan berikutnya memulai pendamping baru dengan izin yang baru.
pub fn hentikan(app: &AppHandle) {
    let p = app.state::<Keadaan>().pendamping.lock().unwrap().take();
    if let Some(mut p) = p {
        drop(p.masuk); // pendamping keluar sendiri begitu pipanya tertutup
        std::thread::spawn(move || {
            std::thread::sleep(Duration::from_millis(1500));
            let _ = p.anak.kill();
            let _ = p.anak.wait();
        });
    }
}

/// Windows hanya mengizinkan aplikasi terdepan memindahkan jendela lain ke depan. ID NAVY sedang terdepan saat Pilot dipanggil, jadi izinnya diteruskan ke pembantunya.
pub fn boleh_ke_depan() {
    #[cfg(windows)]
    {
        #[link(name = "user32")]
        extern "system" {
            fn AllowSetForegroundWindow(pid: u32) -> i32;
        }
        unsafe {
            AllowSetForegroundWindow(u32::MAX);
        }
    }
}

pub fn jalankan_pemasang(berkas: &str) -> Result<(), Galat> {
    if !cfg!(windows) || !berkas.to_ascii_lowercase().ends_with(".exe") {
        return Err(Galat::baru("ENOSYS", "Pembaruan otomatis hanya untuk Windows."));
    }
    // /P = hanya bilah kemajuan, /R = buka lagi setelah selesai, /UPDATE = data tidak disentuh
    Command::new(berkas)
        .args(["/P", "/R", "/UPDATE"])
        .spawn()
        .map(|_| ())
        .map_err(|e| Galat::baru("gagal", &format!("Pemasang tidak bisa dibuka: {e}")))
}
