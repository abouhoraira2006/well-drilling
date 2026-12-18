fn main() {
    println!("cargo::rustc-check-cfg=cfg(has_offline_payload)");
    println!("cargo:rerun-if-changed=offline_payload.exe");
    if std::path::Path::new("offline_payload.exe").exists() {
        println!("cargo:rustc-cfg=has_offline_payload");
    }
    tauri_build::build()
}
