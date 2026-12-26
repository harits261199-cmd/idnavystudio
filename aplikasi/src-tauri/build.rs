// Daftar perintah yang ada. Halaman hanya boleh memakai yang tercantum di capabilities/utama.json.
fn main() {
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(tauri_build::AppManifest::new().commands(&[
        "app_info",
        "laptop_info",
        "laptop_rpc",
        "setelan_ubah",
        "pengingat_atur",
        "beri_tahu",
        "jendela",
        "pembaruan_cek",
        "pembaruan_pasang",
    ])))
    .expect("tauri-build gagal");
}
