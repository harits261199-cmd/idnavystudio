// Tanpa jendela konsol di belakang aplikasi.
#![cfg_attr(all(windows, not(debug_assertions)), windows_subsystem = "windows")]

fn main() {
    id_navy_lib::jalankan()
}
