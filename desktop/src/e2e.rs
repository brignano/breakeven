//! Only in test builds (`--features e2e`): lets tests/desktop.mjs see what
//! happened inside the window. Each line of the BREAKEVEN_E2E file is one event.
use crate::{away, open, Breakeven};
use std::{env, fs::OpenOptions, io::Write, thread, time::Duration};
use tauri::{ipc::CapabilityBuilder, App, AppHandle, Manager, Url, WebviewUrl};

/// Runs in every page of the main window. Reports the review when it's ready and whenever its source changes.
const SCRIPT: &str = r#"addEventListener('load', async () => {
  const report = (line) => __TAURI_INTERNALS__.invoke('e2e_report', { line: JSON.stringify(line) });
  const text = (id) => { const e = document.getElementById(id); return e && e.getClientRects().length ? e.textContent.trim() : ''; };
  let refused = false; try { await breakevenApp.read('../settings.json'); } catch { refused = true; }
  let last = '';
  setInterval(() => {
    dispatchEvent(new Event('breakeven:shown'));
    const now = { event: 'review', heading: text('heading'), source: text('source'), missing: text('missing-title'), refused, chooser: !!text('start-title'), download: [...document.querySelectorAll('.site-actions a')].some((a) => a.getClientRects().length > 0) };
    if (/Checking/.test(now.heading) || !(now.heading || now.missing || now.chooser) || JSON.stringify(now) === last) return;
    last = JSON.stringify(now); report(now);
  }, 500);
});"#;

/// Runs instead when BREAKEVEN_E2E_PAGE names a website. It asks for the hands with only the
/// permissions the real app has, and reports by going to an address the app catches below.
const ASK: &str = r#"addEventListener('load', async () => {
  let answer; try { answer = 'allowed ' + (await breakevenApp.list()).files.length; } catch (e) { answer = 'refused ' + e; }
  location.href = 'https://e2e.invalid/?' + new URLSearchParams({ event: 'asked', from: location.origin, answer });
});"#;

fn other_page() -> Option<Url> {
    env::var("BREAKEVEN_E2E_PAGE").ok()?.parse().ok()
}

pub fn page() -> WebviewUrl {
    other_page().map_or_else(|| WebviewUrl::App("review/index.html".into()), WebviewUrl::External)
}

pub fn script() -> &'static str {
    if other_page().is_some() { ASK } else { SCRIPT }
}

/// Lets the window reach the website under test, which the real app would open in your browser.
pub fn navigation(url: &Url) -> Option<bool> {
    if url.host_str() == Some("e2e.invalid") {
        log(&serde_json::to_string(&url.query_pairs().collect::<std::collections::HashMap<_, _>>()).unwrap());
        return Some(false);
    }
    (other_page()?.host_str() == url.host_str()).then_some(true)
}

pub fn allow(app: &App) -> tauri::Result<()> {
    app.add_capability(["allow-hands-list", "allow-hands-read", "allow-hands-choose", "allow-e2e-report"].iter().fold(CapabilityBuilder::new("e2e").window("main"), |c, p| c.permission(*p)))
}

pub fn settings_file() -> std::path::PathBuf {
    env::var_os("BREAKEVEN_E2E_SETTINGS").expect("run this build with tests/desktop.mjs").into()
}

fn log(line: &str) {
    if let Some(file) = env::var_os("BREAKEVEN_E2E") {
        let _ = writeln!(OpenOptions::new().create(true).append(true).open(file).unwrap(), "{line}");
    }
}

/// Clicks the icon: the same call, from the same thread.
fn click(app: &AppHandle) {
    let clicked = app.clone();
    let _ = app.run_on_main_thread(move || away(&clicked, open));
}

fn comes_back(app: &AppHandle, seconds: u64) -> bool {
    (0..seconds * 4).any(|_| {
        thread::sleep(Duration::from_millis(250));
        app.get_webview_window("main").is_some_and(|w| w.is_visible().unwrap_or(false))
    })
}

/// After the first report: closes the window and clicks the icon, takes the window away as
/// PokerStars does and clicks again, then takes it away until the app is started a second time.
#[tauri::command]
pub fn e2e_report(line: String, app: AppHandle) {
    log(&line);
    static ONCE: std::sync::Once = std::sync::Once::new();
    ONCE.call_once(|| {
        thread::spawn(move || {
            let Some(window) = app.get_webview_window("main") else { return };
            let visible = || window.is_visible().unwrap_or(false); // the window goes away if PokerStars opens first
            let _ = window.close();
            thread::sleep(Duration::from_secs(1));
            let hidden = !visible();
            click(&app);
            thread::sleep(Duration::from_secs(1));
            let tray = app.tray_by_id("breakeven").is_some_and(|t| t.rect().ok().flatten().is_some());
            log(&serde_json::json!({ "event": "window", "hidden": hidden, "back": visible(), "tray": tray, "stay": app.state::<Breakeven>().stays_open() }).to_string());
            let _ = window.destroy();
            thread::sleep(Duration::from_secs(1));
            click(&app);
            click(&app);
            let rebuilt = comes_back(&app, 15);
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.destroy();
            }
            thread::sleep(Duration::from_secs(1));
            log(&serde_json::json!({ "event": "gone", "rebuilt": rebuilt }).to_string());
            log(&serde_json::json!({ "event": "second", "back": comes_back(&app, 20) }).to_string());
        });
    });
}
