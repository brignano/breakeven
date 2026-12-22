//! Collects the app's own pages with the website's design files and icon, so
//! there's one copy of each in git, then lets Tauri pack them into the app.
use std::{env, fs, path::Path};

fn copy(from: &Path, to: &Path) {
    println!("cargo:rerun-if-changed={}", from.display());
    if from.is_dir() {
        fs::create_dir_all(to).unwrap();
        for entry in fs::read_dir(from).unwrap() {
            let entry = entry.unwrap();
            copy(&entry.path(), &to.join(entry.file_name()));
        }
    } else {
        fs::create_dir_all(to.parent().unwrap()).unwrap();
        fs::copy(from, to).unwrap_or_else(|e| panic!("{}: {e}", from.display()));
    }
}

fn main() {
    let dist = Path::new("dist");
    // Collected afresh every time (a missing file always counts as changed), because test
    // and release builds share this folder and need different pages.
    println!("cargo:rerun-if-changed=always");
    let _ = fs::remove_dir_all(dist);
    if env::var_os("CARGO_FEATURE_E2E").is_some() {
        copy(Path::new("../_site"), dist); // run scripts/build-site.sh first
    }
    copy(Path::new("ui"), &dist.join("app"));
    for file in ["tokens.css", "components.css"] {
        copy(&Path::new("../site/design").join(file), &dist.join("design").join(file));
    }
    copy(Path::new("../assets/icon.svg"), &dist.join("icon.svg"));

    // e2e_report exists only in test builds, and no capability file allows it.
    let commands: &[&str] = &["hands_list", "hands_read", "hands_choose", "notice_quit", "notice_stay", "notice_close", "e2e_report"];
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(tauri_build::AppManifest::new().commands(commands))).unwrap();
}
