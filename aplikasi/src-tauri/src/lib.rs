//! ID NAVY untuk komputer.
//!
//! Aplikasi ini adalah "rumah" bagi halaman ID NAVY. Tampilan, otak AI, dan suaranya sama dengan versi web dan diperbarui dari alamat resminya;
//! yang ditambahkan di sini hanya hal-hal yang tidak diizinkan peramban: Pilot dan berkas (lewat pendamping), alarm saat jendela ditutup,
//! ikon di dekat jam, tombol pintas, dan mulai bersama komputer.
//!
//! Batas yang ditegakkan di sini, bukan oleh halaman:
//!  * hanya halaman resmi di jendela utama yang boleh memanggil perintah (capabilities/utama.json);
//!  * jendela tidak bisa dibawa ke situs lain; tautan luar dibuka di peramban;
//!  * menyalakan Pilot atau izin mengubah berkas selalu lewat kotak tanya milik Windows, jadi halaman tidak bisa menyalakannya sendiri;
//!  * pemasang pembaruan hanya dari rilis resmi dan sidiknya dicocokkan (pendamping/pendamping.mjs).

mod pendamping;
mod pengingat;
mod setelan;

use pendamping::{Galat, Pendamping};
use pengingat::Pengingat;
use serde_json::{json, Value};
use setelan::Setelan;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::webview::NewWindowResponse;
use tauri::{AppHandle, Manager, Url, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent};
use tauri_plugin_autostart::ManagerExt as _;
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons, MessageDialogKind};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};
use tauri_plugin_notification::NotificationExt;
use tauri_plugin_opener::OpenerExt;

pub const ALAMAT: &str = "https://harits261199-cmd.github.io/idnavystudio/";
const VERSI: &str = env!("CARGO_PKG_VERSION");
const JENDELA: &str = "utama";

pub struct Keadaan {
    pub folder: PathBuf,
    pub setelan: Mutex<Setelan>,
    pub pendamping: Mutex<Option<Pendamping>>,
    pub pengingat: Mutex<Vec<Pengingat>>,
    pub dikabari: Mutex<Vec<String>>,
    pub pintas_galat: Mutex<String>,
    pub mulai_diam: bool,
    pub keluar: AtomicBool,
    pub bertanya: AtomicBool,
}

/// Alamat halaman. Hanya versi uji yang boleh mengarah ke komputer sendiri.
fn alamat() -> String {
    #[cfg(feature = "uji")]
    if let Ok(a) = std::env::var("IDNAVY_ALAMAT") {
        if a.starts_with("http://127.0.0.1:8123/") {
            return a;
        }
    }
    ALAMAT.to_string()
}

fn halaman_sendiri(u: &Url) -> bool {
    let s = u.as_str();
    s.starts_with(&alamat())
        || u.scheme() == "tauri"
        || u.host_str() == Some("tauri.localhost")
        || s == "about:blank"
}

/// Tautan luar: dibuka oleh aplikasi bawaan komputer, hanya untuk jenis yang dikenal.
fn buka_luar(app: &AppHandle, u: &Url) {
    const BOLEH: [&str; 10] = [
        "https", "http", "mailto", "tel", "sms", "whatsapp", "tg", "spotify", "webcal", "bingmaps",
    ];
    if BOLEH.contains(&u.scheme()) {
        let _ = app.opener().open_url(u.as_str(), None::<&str>);
    }
}

fn jendela_utama(app: &AppHandle) -> Option<WebviewWindow> {
    app.get_webview_window(JENDELA)
}

pub fn tampilkan(app: &AppHandle) {
    if let Some(w) = jendela_utama(app) {
        let _ = w.show();
        let _ = w.unminimize();
        let _ = w.set_focus();
        kabari_halaman(app, "tampil", json!({}));
    }
}

fn sembunyikan(app: &AppHandle) {
    if let Some(w) = jendela_utama(app) {
        let _ = w.hide();
        kabari_halaman(app, "sembunyi", json!({}));
    }
}

/// Aplikasi → halaman: satu kejadian "idnavy-app". Isinya selalu JSON buatan sendiri.
pub fn kabari_halaman(app: &AppHandle, jenis: &str, isi: Value) {
    if let Some(w) = jendela_utama(app) {
        let d = json!({ "jenis": jenis, "isi": isi }).to_string();
        let _ = w.eval(format!(
            "try{{window.dispatchEvent(new CustomEvent('idnavy-app',{{detail:{d}}}))}}catch(e){{}}"
        ));
    }
}

pub fn pemberitahuan(app: &AppHandle, judul: &str, isi: &str) {
    let _ = app
        .notification()
        .builder()
        .title(judul)
        .body(isi)
        .show();
}

/// Kotak tanya milik sistem. Halaman tidak bisa menekan tombolnya.
async fn tanya(app: &AppHandle, judul: &str, isi: &str, ya: &str) -> bool {
    let k = app.state::<Keadaan>();
    if k.bertanya.swap(true, Ordering::SeqCst) {
        return false; // satu pertanyaan pada satu waktu
    }
    let (kirim, terima) = tokio::sync::oneshot::channel();
    let mut d = app
        .dialog()
        .message(isi)
        .title(judul)
        .kind(MessageDialogKind::Warning)
        .buttons(MessageDialogButtons::OkCancelCustom(ya.into(), "Batal".into()));
    if let Some(w) = jendela_utama(app) {
        d = d.parent(&w);
    }
    d.show(move |r| {
        let _ = kirim.send(r);
    });
    let r = terima.await.unwrap_or(false);
    k.bertanya.store(false, Ordering::SeqCst);
    r
}

fn setelan_json(app: &AppHandle) -> Value {
    let k = app.state::<Keadaan>();
    let s = k.setelan.lock().unwrap().clone();
    let mulai = app.autolaunch().is_enabled().unwrap_or(false);
    let galat = k.pintas_galat.lock().unwrap().clone();
    json!({ "akses": s.akses, "pilot": s.pilot, "pintas": s.pintas, "pintas_galat": galat, "baki": s.baki, "atas": s.atas, "mulai_bersama": mulai })
}

/// Izin di capabilities/utama.json berlaku per situs. Di sini dipastikan jendelanya memang sedang menampilkan folder ID NAVY, bukan halaman lain di situs yang sama.
fn halaman_sah(app: &AppHandle) -> Result<(), Galat> {
    let u = jendela_utama(app).and_then(|w| w.url().ok());
    match u {
        Some(u) if u.as_str().starts_with(&alamat()) => Ok(()),
        _ => Err(Galat::baru("ditolak", "Halaman ini bukan ID NAVY.")),
    }
}

/* ---------------- perintah untuk halaman ---------------- */

#[tauri::command]
fn app_info(app: AppHandle) -> Value {
    let k = app.state::<Keadaan>();
    let tampak = jendela_utama(&app).and_then(|w| w.is_visible().ok()).unwrap_or(true);
    json!({
        "versi": VERSI,
        "os": std::env::consts::OS,
        "arch": std::env::consts::ARCH,
        "webview": tauri::webview_version().unwrap_or_default(),
        "mulai_diam": k.mulai_diam,
        "tampak": tampak,
        "setelan": setelan_json(&app)
    })
}

#[tauri::command]
async fn laptop_info(app: AppHandle) -> Result<Value, Galat> {
    halaman_sah(&app)?;
    pendamping::panggil(&app, json!({ "t": "info" }), 15).await
}

#[tauri::command]
async fn laptop_rpc(app: AppHandle, op: String, args: Option<Value>, detik: Option<u64>) -> Result<Value, Galat> {
    halaman_sah(&app)?;
    if op.len() > 40 {
        return Err(Galat::baru("bad_request", "Operasi tidak dikenal."));
    }
    if op.starts_with("pilot.") || op == "app.open" || op == "link.open" {
        pendamping::boleh_ke_depan();
    }
    pendamping::panggil(
        &app,
        json!({ "t": "rpc", "op": op, "args": args.unwrap_or_else(|| json!({})) }),
        detik.unwrap_or(30).clamp(1, 120),
    )
    .await
}

#[tauri::command]
async fn setelan_ubah(app: AppHandle, kunci: String, nilai: Value) -> Result<Value, Galat> {
    halaman_sah(&app)?;
    ubah(app, kunci, nilai).await
}

/// Juga dipakai menu ikon di dekat jam.
async fn ubah(app: AppHandle, kunci: String, nilai: Value) -> Result<Value, Galat> {
    let salah = || Galat::baru("bad_request", "Pengaturan tidak dikenal.");
    let ya = nilai.as_bool();
    let k = app.state::<Keadaan>();
    match kunci.as_str() {
        "pilot" => {
            let nyala = ya.ok_or_else(salah)?;
            let sudah = k.setelan.lock().unwrap().pilot;
            if nyala && !sudah {
                let ok = tanya(
                    &app,
                    "Nyalakan Pilot?",
                    "Pilot bisa menggerakkan mouse, menekan tombol, mengetik, dan mengubah berkas di folder pribadi Anda, sesuai permintaan Anda di ID NAVY.\n\nPilot menolak aplikasi bank, pengelola sandi, terminal, dan pengaturan sistem, serta bertanya dulu sebelum mengirim, menghapus, atau membeli. Gerakkan mouse untuk menghentikannya.\n\nAwasi saat Pilot bekerja, dan matikan kapan saja di Pengaturan.",
                    "Nyalakan",
                )
                .await;
                if !ok {
                    return Err(Galat::baru("ditolak", "Dibatalkan. Pilot tetap mati."));
                }
            }
            {
                let mut s = k.setelan.lock().unwrap();
                s.pilot = nyala;
                s.akses = if nyala { "penuh".into() } else { "baca".into() };
                s.simpan(&k.folder);
            }
            pendamping::hentikan(&app);
        }
        "akses" => {
            let v = nilai.as_str().unwrap_or("");
            if !["mati", "baca", "penuh"].contains(&v) {
                return Err(salah());
            }
            let lama = k.setelan.lock().unwrap().akses.clone();
            if v == "penuh" && lama != "penuh" {
                let ok = tanya(
                    &app,
                    "Izinkan mengubah berkas?",
                    "ID NAVY boleh membuat, menyalin, memindah, dan membuang berkas ke Tempat Sampah di folder pribadi Anda. Setiap perubahan tetap meminta konfirmasi di layar.\n\nFolder rahasia, program, dan berkas sistem tetap ditolak.",
                    "Izinkan",
                )
                .await;
                if !ok {
                    return Err(Galat::baru("ditolak", "Dibatalkan. Izin tidak berubah."));
                }
            }
            {
                let mut s = k.setelan.lock().unwrap();
                s.akses = v.into();
                if v != "penuh" {
                    s.pilot = false;
                }
                s.simpan(&k.folder);
            }
            pendamping::hentikan(&app);
        }
        "baki" => {
            let mut s = k.setelan.lock().unwrap();
            s.baki = ya.ok_or_else(salah)?;
            s.simpan(&k.folder);
        }
        "atas" => {
            let v = ya.ok_or_else(salah)?;
            if let Some(w) = jendela_utama(&app) {
                let _ = w.set_always_on_top(v);
            }
            let mut s = k.setelan.lock().unwrap();
            s.atas = v;
            s.simpan(&k.folder);
        }
        "mulai_bersama" => {
            let a = app.autolaunch();
            let r = if ya.ok_or_else(salah)? { a.enable() } else { a.disable() };
            r.map_err(|e| Galat::baru("gagal", &format!("Tidak bisa mengubah daftar mulai otomatis: {e}")))?;
        }
        "pintas" => {
            let v = nilai.as_str().unwrap_or("").to_string();
            if v.len() > 40 {
                return Err(salah());
            }
            pasang_pintas(&app, &v)?;
            let mut s = k.setelan.lock().unwrap();
            s.pintas = v;
            s.simpan(&k.folder);
        }
        _ => return Err(salah()),
    }
    segarkan_baki(&app);
    Ok(setelan_json(&app))
}

#[tauri::command]
fn pengingat_atur(app: AppHandle, daftar: Vec<Pengingat>) -> usize {
    pengingat::atur(&app, daftar)
}

#[tauri::command]
fn beri_tahu(app: AppHandle, id: Option<String>, judul: String, isi: String, tampil: Option<bool>) -> bool {
    pengingat::kabarkan(&app, id.as_deref().unwrap_or(""), &judul, &isi, tampil.unwrap_or(false))
}

#[tauri::command]
fn jendela(app: AppHandle, aksi: String) -> bool {
    match aksi.as_str() {
        "tampil" => tampilkan(&app),
        "sembunyi" => sembunyikan(&app),
        _ => return false,
    }
    true
}

#[tauri::command]
async fn pembaruan_cek(app: AppHandle) -> Result<Value, Galat> {
    halaman_sah(&app)?;
    pendamping::panggil(&app, json!({ "t": "perbarui-cek", "versi": VERSI }), 25).await
}

#[tauri::command]
async fn pembaruan_pasang(app: AppHandle) -> Result<Value, Galat> {
    let c = pembaruan_cek(app.clone()).await?;
    if !c["ada"].as_bool().unwrap_or(false) {
        return Ok(json!({ "ada": false }));
    }
    let v = c["versi"].as_str().unwrap_or("").to_string();
    let isi = format!(
        "ID NAVY {v} siap dipasang (sekarang {VERSI}).\n\nAplikasi akan menutup sebentar, lalu terbuka lagi sendiri. Catatan, alarm, dan pengaturan Anda tetap ada."
    );
    if !tanya(&app, "Pasang pembaruan?", &isi, "Pasang").await {
        return Err(Galat::baru("ditolak", "Pembaruan ditunda."));
    }
    let r = pendamping::panggil(&app, json!({ "t": "perbarui-unduh", "versi": VERSI }), 900).await?;
    let p = r["berkas"].as_str().unwrap_or("").to_string();
    if p.is_empty() {
        return Err(Galat::baru("gagal", "Unduhan pembaruan gagal."));
    }
    pendamping::jalankan_pemasang(&p)?;
    let k = app.state::<Keadaan>();
    k.keluar.store(true, Ordering::SeqCst);
    app.exit(0);
    Ok(json!({ "ada": true }))
}

/* ---------------- tombol pintas, ikon dekat jam ---------------- */

fn pasang_pintas(app: &AppHandle, v: &str) -> Result<(), Galat> {
    let g = app.global_shortcut();
    let _ = g.unregister_all();
    let k = app.state::<Keadaan>();
    *k.pintas_galat.lock().unwrap() = String::new();
    if v.is_empty() {
        return Ok(());
    }
    let r = g.on_shortcut(v, |app, _, ev| {
        if ev.state == ShortcutState::Pressed {
            tampilkan(app);
            kabari_halaman(app, "dengar", json!({}));
        }
    });
    if r.is_err() {
        let m = format!("{v} sedang dipakai aplikasi lain. Pilih tombol pintas yang berbeda.");
        *k.pintas_galat.lock().unwrap() = m.clone();
        return Err(Galat::baru("pintas", &m));
    }
    Ok(())
}

struct Baki {
    mulai: CheckMenuItem<tauri::Wry>,
    pilot: CheckMenuItem<tauri::Wry>,
}

fn segarkan_baki(app: &AppHandle) {
    if let Some(b) = app.try_state::<Baki>() {
        let _ = b.mulai.set_checked(app.autolaunch().is_enabled().unwrap_or(false));
        let _ = b.pilot.set_checked(app.state::<Keadaan>().setelan.lock().unwrap().pilot);
    }
}

fn buat_baki(app: &AppHandle) -> tauri::Result<()> {
    let buka = MenuItem::with_id(app, "buka", "Buka ID NAVY", true, None::<&str>)?;
    let bicara = MenuItem::with_id(app, "bicara", "Bicara sekarang", true, None::<&str>)?;
    let pilot = CheckMenuItem::with_id(app, "pilot", "Pilot", true, false, None::<&str>)?;
    let mulai = CheckMenuItem::with_id(app, "mulai", "Mulai bersama Windows", true, false, None::<&str>)?;
    let keluar = MenuItem::with_id(app, "keluar", "Keluar (alarm berhenti)", true, None::<&str>)?;
    let menu = Menu::with_items(
        app,
        &[
            &buka,
            &bicara,
            &PredefinedMenuItem::separator(app)?,
            &pilot,
            &mulai,
            &PredefinedMenuItem::separator(app)?,
            &keluar,
        ],
    )?;
    let mut t = TrayIconBuilder::with_id("baki")
        .tooltip("ID NAVY")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, e| match e.id().as_ref() {
            "buka" => tampilkan(app),
            "bicara" => {
                tampilkan(app);
                kabari_halaman(app, "dengar", json!({}));
            }
            "keluar" => {
                app.state::<Keadaan>().keluar.store(true, Ordering::SeqCst);
                app.exit(0);
            }
            x @ ("pilot" | "mulai") => {
                let app = app.clone();
                let x = x.to_string();
                tauri::async_runtime::spawn(async move {
                    let (kunci, kini) = if x == "pilot" {
                        ("pilot", app.state::<Keadaan>().setelan.lock().unwrap().pilot)
                    } else {
                        ("mulai_bersama", app.autolaunch().is_enabled().unwrap_or(false))
                    };
                    let _ = ubah(app.clone(), kunci.into(), json!(!kini)).await;
                    segarkan_baki(&app);
                    kabari_halaman(&app, "setelan", setelan_json(&app));
                });
            }
            _ => {}
        })
        .on_tray_icon_event(|t, e| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = e {
                tampilkan(t.app_handle());
            }
        });
    if let Some(i) = app.default_window_icon() {
        t = t.icon(i.clone());
    }
    t.build(app)?;
    app.manage(Baki { mulai, pilot });
    segarkan_baki(app);
    Ok(())
}

/* ---------------- jendela ---------------- */

fn buat_jendela(app: &AppHandle, diam: bool) -> tauri::Result<WebviewWindow> {
    // Halaman hanya menerima satu pintu yang jelas; tidak ada API Tauri lain yang diberi izin.
    let pintu = format!(
        "(()=>{{if(window.top!==window)return;const p=(c,a)=>window.__TAURI_INTERNALS__.invoke(c,a||{{}});Object.defineProperty(window,'IDNAVY_APP',{{value:Object.freeze({{versi:'{VERSI}',os:'{}',alamat:{},panggil:p}})}});}})();",
        std::env::consts::OS,
        json!(alamat())
    );
    // ukuran awal menyesuaikan layar; setelah itu ukuran dan letak terakhir diingat
    let (mut l, mut t) = (1180.0_f64, 780.0_f64);
    if let Ok(Some(m)) = app.primary_monitor() {
        let u = m.size().to_logical::<f64>(m.scale_factor());
        l = l.min((u.width * 0.94).max(360.0));
        t = t.min((u.height * 0.86).max(560.0));
    }
    let a1 = app.clone();
    let a2 = app.clone();
    let mut b = WebviewWindowBuilder::new(app, JENDELA, WebviewUrl::App("index.html".into()))
        .title("ID NAVY")
        .inner_size(l, t)
        .min_inner_size(360.0, 560.0)
        .center()
        .visible(!diam)
        .focused(!diam)
        .theme(Some(tauri::Theme::Dark))
        .background_color(tauri::window::Color(2, 6, 12, 255))
        .always_on_top(app.state::<Keadaan>().setelan.lock().unwrap().atas)
        .initialization_script(pintu)
        .on_navigation(move |u| {
            if halaman_sendiri(u) {
                return true;
            }
            // Di Windows kejadian ini hanya untuk halaman utama, bukan bingkai peta di dalamnya.
            if cfg!(windows) {
                buka_luar(&a1, u);
                return false;
            }
            true
        })
        .on_new_window(move |u, _| {
            buka_luar(&a2, &u);
            NewWindowResponse::Deny
        });
    #[cfg(windows)]
    {
        // Suara boleh menyapa tanpa ketukan, dan alarm/telinga tidak diperlambat saat jendela tertutup.
        #[allow(unused_mut)]
        let mut arg = String::from("--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection,CalculateNativeWinOcclusion --autoplay-policy=no-user-gesture-required --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows");
        #[cfg(feature = "uji")]
        if let Ok(x) = std::env::var("IDNAVY_UJI_ARG") {
            arg.push(' ');
            arg.push_str(&x);
        }
        b = b.additional_browser_args(&arg);
    }
    b = b.zoom_hotkeys_enabled(true);
    b.build()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn jalankan() {
    let diam = std::env::args().any(|a| a == "--sembunyi");
    tauri::Builder::default()
        // harus yang pertama: pembukaan kedua hanya memunculkan jendela yang sudah ada
        .plugin(tauri_plugin_single_instance::init(|app, arg, _| {
            if !arg.iter().any(|a| a == "--sembunyi") {
                tampilkan(app);
            }
        }))
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec!["--sembunyi"]),
        ))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_opener::Builder::new().open_js_links_on_click(false).build())
        .plugin(
            tauri_plugin_window_state::Builder::new()
                .with_state_flags(
                    tauri_plugin_window_state::StateFlags::SIZE
                        | tauri_plugin_window_state::StateFlags::POSITION
                        | tauri_plugin_window_state::StateFlags::MAXIMIZED,
                )
                .build(),
        )
        .invoke_handler(tauri::generate_handler![
            app_info,
            laptop_info,
            laptop_rpc,
            setelan_ubah,
            pengingat_atur,
            beri_tahu,
            jendela,
            pembaruan_cek,
            pembaruan_pasang
        ])
        .setup(move |app| {
            let h = app.handle().clone();
            let folder = app.path().app_config_dir()?;
            std::fs::create_dir_all(&folder)?;
            let s = Setelan::baca(&folder);
            let ingat = pengingat::baca(&folder);
            let pintas = s.pintas.clone();
            app.manage(Keadaan {
                folder,
                setelan: Mutex::new(s),
                pendamping: Mutex::new(None),
                pengingat: Mutex::new(ingat),
                dikabari: Mutex::new(Vec::new()),
                pintas_galat: Mutex::new(String::new()),
                mulai_diam: diam,
                keluar: AtomicBool::new(false),
                bertanya: AtomicBool::new(false),
            });
            buat_jendela(&h, diam)?;
            buat_baki(&h)?;
            let _ = pasang_pintas(&h, &pintas);
            pengingat::mulai(h);
            Ok(())
        })
        .on_window_event(|w, e| {
            if let WindowEvent::CloseRequested { api, .. } = e {
                let app = w.app_handle();
                let k = app.state::<Keadaan>();
                let (baki, pertama) = {
                    let mut s = k.setelan.lock().unwrap();
                    let p = s.baki && !s.tahu_baki;
                    if p {
                        s.tahu_baki = true;
                        s.simpan(&k.folder);
                    }
                    (s.baki, p)
                };
                if baki && !k.keluar.load(Ordering::SeqCst) {
                    api.prevent_close();
                    sembunyikan(app);
                    if pertama {
                        pemberitahuan(app, "ID NAVY masih siaga", "Alarm dan pengingat tetap berbunyi. Buka lagi dari ikon di dekat jam; klik kanan ikonnya untuk keluar.");
                    }
                }
            }
        })
        .build(tauri::generate_context!())
        .expect("ID NAVY gagal dimulai")
        .run(|app, e| {
            if let tauri::RunEvent::Exit = e {
                pendamping::hentikan(app);
            }
        });
}
