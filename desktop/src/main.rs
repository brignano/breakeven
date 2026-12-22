//! Breakeven's tray app. An icon beside the clock (menu bar on a Mac) whose
//! window opens the website, plus the one thing a browser can't do: find your
//! PokerStars hand histories by itself. See decisions/0011-tray-app-in-tauri.md.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[cfg(feature = "e2e")]
mod e2e;
mod hands;
mod pokerstars;
mod settings;

use serde::Serialize;
use settings::Settings;
use std::{
    collections::HashMap,
    path::PathBuf,
    sync::{
        atomic::{AtomicBool, Ordering::SeqCst},
        Mutex,
    },
    thread,
    time::Duration,
};
use tauri::{
    menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    webview::NewWindowResponse,
    AppHandle, Manager, RunEvent, State, Url, WebviewUrl, WebviewWindowBuilder, WindowEvent, Wry,
};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;

const SITE: &str = "breakeven.brignano.io";
/// How long the "Closing for PokerStars" message stays up. ui/notice.mjs counts down from the same number.
const CLOSE_AFTER: Duration = Duration::from_secs(10);
/// How often to look at the list of running programs.
const LOOK_EVERY: Duration = Duration::from_secs(2);

struct Breakeven {
    settings: Mutex<Settings>,
    settings_file: PathBuf,
    /// Where each listed hand file is. The page only ever sees the ids.
    files: Mutex<HashMap<String, PathBuf>>,
    /// PokerStars is open, so no hand is read.
    paused: AtomicBool,
    /// The closing message is up.
    closing: AtomicBool,
    stay_open: CheckMenuItem<Wry>,
}

impl Breakeven {
    fn change(&self, edit: impl FnOnce(&mut Settings)) {
        let mut settings = self.settings.lock().unwrap();
        edit(&mut settings);
        if let Err(e) = settings.save(&self.settings_file) {
            eprintln!("Couldn't save settings: {e}"); // it still applies until you quit
        }
    }

    fn stays_open(&self) -> bool {
        self.settings.lock().unwrap().stay_open
    }
}

// ── What the website can ask for (capabilities/website.json) ──

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Hands {
    files: Vec<hands::HandFile>,
    /// From a folder you picked, not one the app found.
    picked: bool,
    /// You picked a folder, but it has no hand histories, so these are the app's own finds.
    empty_pick: bool,
}

const PAUSED: &str = "Paused while PokerStars is open";

#[tauri::command(async)]
fn hands_list(app: State<Breakeven>) -> Result<Hands, String> {
    if app.paused.load(SeqCst) {
        return Err(PAUSED.into());
    }
    let folder = app.settings.lock().unwrap().folder.clone();
    let mut listed = hands::list(folder.as_slice());
    let picked = !listed.0.is_empty();
    if !picked {
        listed = hands::list(&hands::find());
    }
    *app.files.lock().unwrap() = listed.1;
    Ok(Hands { files: listed.0, picked, empty_pick: !picked && folder.is_some() })
}

#[tauri::command(async)]
fn hands_read(id: String, app: State<Breakeven>) -> Result<String, String> {
    if app.paused.load(SeqCst) {
        return Err(PAUSED.into());
    }
    let path = app.files.lock().unwrap().get(&id).cloned().ok_or("Not a hand history file")?;
    hands::read(&path).map_err(|e| e.to_string())
}

#[tauri::command]
fn hands_choose(app: AppHandle) {
    choose_folder(&app);
}

/// Your computer's own folder window. The page hears about it once you've picked.
fn choose_folder(app: &AppHandle) {
    let handle = app.clone();
    app.dialog().file().set_title("Choose your hand history folder").pick_folder(move |picked| {
        if let Some(folder) = picked.and_then(|p| p.into_path().ok()) {
            handle.state::<Breakeven>().change(|s| s.folder = Some(folder));
            tell_page(&handle, "breakeven:folder");
        }
    });
}

fn tell_page(app: &AppHandle, event: &str) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.eval(format!("dispatchEvent(new Event('{event}'))"));
    }
}

// ── What the app's own messages can do (capabilities/notice.json) ──

#[tauri::command]
fn notice_quit(app: AppHandle) {
    app.exit(0);
}

#[tauri::command(async)]
fn notice_stay(app: AppHandle) {
    let state = app.state::<Breakeven>();
    state.change(|s| s.stay_open = true);
    state.closing.store(false, SeqCst);
    let _ = state.stay_open.set_checked(true);
    close_notice(&app);
}

#[tauri::command(async)]
fn notice_close(app: AppHandle) {
    close_notice(&app);
}

// ── Windows ──

/// Gives the page `breakevenApp`, and marks it so the site can drop its Download buttons.
const BRIDGE: &str = "(() => {
  const call = (name, args) => window.__TAURI_INTERNALS__.invoke(name, args);
  Object.defineProperty(window, 'breakevenApp', { value: Object.freeze({
    version: 1,
    list: () => call('hands_list'),
    read: (id) => call('hands_read', { id }),
    choose: () => call('hands_choose'),
  }) });
  const mark = () => { document.documentElement.dataset.app = ''; };
  if (document.documentElement) mark(); else new MutationObserver((_, o) => { if (document.documentElement) { o.disconnect(); mark(); } }).observe(document, { childList: true });
})();";

fn is_ours(url: &Url) -> bool {
    match url.scheme() {
        "tauri" | "about" => true,
        "https" => url.host_str() == Some(SITE),
        "http" => url.host_str() == Some("tauri.localhost"), // the app's own pages on Windows
        _ => false,
    }
}

/// Everything that isn't Breakeven opens in your browser.
fn open_outside(app: &AppHandle, url: &Url) {
    if matches!(url.scheme(), "https" | "http" | "mailto") {
        let _ = app.opener().open_url(url.as_str(), None::<&str>);
    }
}

/// Runs something that may open a window, away from the thread that called. Windows can
/// freeze if a window is built inside a click or a second start. One at a time, so two
/// quick clicks don't both build it.
fn away(app: &AppHandle, act: impl FnOnce(&AppHandle) + Send + 'static) {
    if app.try_state::<Breakeven>().is_none() {
        return; // started twice in the same moment: the first copy is still opening its own window
    }
    let app = app.clone();
    thread::spawn(move || one_at_a_time(|| act(&app)));
}

fn one_at_a_time(act: impl FnOnce()) {
    static TURN: Mutex<()> = Mutex::new(());
    let _turn = TURN.lock().unwrap_or_else(|e| e.into_inner());
    act();
}

/// Clicking the icon, starting the app, or starting it again.
fn open(app: &AppHandle) {
    let state = app.state::<Breakeven>();
    if state.closing.load(SeqCst) {
        return notice(app, "closing");
    }
    if state.paused.load(SeqCst) {
        return notice(app, "paused");
    }
    close_notice(app);
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
        return tell_page(app, "breakeven:shown");
    }
    // start.html goes on to the website, or says you're offline.
    #[cfg(not(feature = "e2e"))]
    let page = WebviewUrl::App("app/start.html".into());
    #[cfg(feature = "e2e")]
    let page = e2e::page();
    let (inside, outside) = (app.clone(), app.clone());
    #[allow(unused_mut)]
    let mut window = WebviewWindowBuilder::new(app, "main", page)
        .title("Breakeven")
        .inner_size(1100.0, 760.0)
        .min_inner_size(380.0, 480.0)
        .center()
        .initialization_script(BRIDGE)
        .on_navigation(move |url| {
            #[cfg(feature = "e2e")]
            if let Some(answer) = e2e::navigation(url) {
                return answer;
            }
            let ours = is_ours(url);
            if !ours {
                open_outside(&inside, url);
            }
            ours
        })
        .on_new_window(move |url, _| {
            open_outside(&outside, &url);
            NewWindowResponse::Deny
        });
    #[cfg(feature = "e2e")]
    {
        window = window.initialization_script(e2e::script());
    }
    match window.build() {
        Ok(window) => {
            let this = window.clone();
            window.on_window_event(move |event| {
                if let WindowEvent::CloseRequested { api, .. } = event {
                    api.prevent_close(); // the icon stays, and so does your place on the page
                    let _ = this.hide();
                }
            });
        }
        Err(e) => eprintln!("Couldn't open the window: {e}"),
    }
}

/// One small window for the app's own messages: closing, stay or paused.
fn notice(app: &AppHandle, which: &str) {
    if let Some(window) = app.get_webview_window("notice") {
        let _ = window.eval(format!("location.hash = '{which}'"));
        let _ = window.show();
        let _ = window.set_focus();
        return;
    }
    let handle = app.clone();
    let built = WebviewWindowBuilder::new(app, "notice", WebviewUrl::App(format!("app/notice.html#{which}").into()))
        .title("Breakeven")
        .inner_size(440.0, 270.0)
        .resizable(false)
        .maximizable(false)
        .minimizable(false)
        .always_on_top(true)
        .center()
        .build();
    match built {
        Ok(window) => window.on_window_event(move |event| {
            if matches!(event, WindowEvent::CloseRequested { .. }) && handle.state::<Breakeven>().closing.load(SeqCst) {
                handle.exit(0);
            }
        }),
        Err(e) => eprintln!("Couldn't open the message: {e}"),
    }
}

fn close_notice(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("notice") {
        let _ = window.destroy();
    }
}

// ── PokerStars opening and closing ──

fn tooltip(app: &AppHandle, text: &str) {
    if let Some(tray) = app.tray_by_id("breakeven") {
        let _ = tray.set_tooltip(Some(text));
    }
}

/// Stops reading hands and takes the window away. Then closes the app, unless you chose to stay open.
fn pokerstars_opened(app: &AppHandle) {
    let state = app.state::<Breakeven>();
    state.paused.store(true, SeqCst);
    state.files.lock().unwrap().clear();
    let mut was_showing = false;
    if let Some(window) = app.get_webview_window("main") {
        was_showing = window.is_visible().unwrap_or(false);
        let _ = window.destroy();
    }
    tooltip(app, "Breakeven: paused while PokerStars is open");
    if !state.stays_open() {
        say_goodbye(app);
    } else if was_showing {
        notice(app, "paused");
    }
}

fn say_goodbye(app: &AppHandle) {
    app.state::<Breakeven>().closing.store(true, SeqCst);
    notice(app, "closing");
    let app = app.clone();
    thread::spawn(move || {
        thread::sleep(CLOSE_AFTER);
        if app.state::<Breakeven>().closing.load(SeqCst) {
            app.exit(0);
        }
    });
}

fn pokerstars_closed(app: &AppHandle) {
    let state = app.state::<Breakeven>();
    state.paused.store(false, SeqCst);
    tooltip(app, "Breakeven");
    if state.closing.load(SeqCst) {
        return; // already on its way out, unless you choose to stay
    }
    if app.get_webview_window("notice").is_some() {
        open(app); // you were waiting on the paused message, so here are your hands
    }
}

fn watch(app: AppHandle, mut system: sysinfo::System, mut was_open: bool) {
    loop {
        thread::sleep(LOOK_EVERY);
        let is_open = pokerstars::is_open(&mut system);
        if is_open != was_open {
            was_open = is_open;
            one_at_a_time(|| if is_open { pokerstars_opened(&app) } else { pokerstars_closed(&app) });
        }
    }
}

fn stay_open_clicked(app: &AppHandle) {
    let state = app.state::<Breakeven>();
    if state.stays_open() {
        state.change(|s| s.stay_open = false);
        let _ = state.stay_open.set_checked(false);
        if state.paused.load(SeqCst) {
            say_goodbye(app);
        }
    } else {
        let _ = state.stay_open.set_checked(false); // only the warning's own button turns it on
        notice(app, "stay");
    }
}

fn main() {
    let builder = tauri::Builder::default()
        // First, so a second copy shows this one's window and ends before doing anything else.
        .plugin(tauri_plugin_single_instance::init(|app, _, _| away(app, open)))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init());
    #[cfg(not(feature = "e2e"))]
    let builder = builder.invoke_handler(tauri::generate_handler![hands_list, hands_read, hands_choose, notice_quit, notice_stay, notice_close]);
    #[cfg(feature = "e2e")]
    let builder = builder.invoke_handler(tauri::generate_handler![hands_list, hands_read, hands_choose, notice_quit, notice_stay, notice_close, e2e::e2e_report]);
    builder
        .setup(|app| {
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory); // menu bar only, no Dock icon
            #[cfg(feature = "e2e")]
            e2e::allow(app)?;

            #[cfg(not(feature = "e2e"))]
            let settings_file = app.path().app_config_dir()?.join("settings.json");
            #[cfg(feature = "e2e")]
            let settings_file = e2e::settings_file(); // Windows ignores the check's pretend home folder here
            let settings = Settings::load(&settings_file);
            let stay_open = CheckMenuItem::with_id(app, "stay", "Stay open with PokerStars", true, settings.stay_open, None::<&str>)?;
            let menu = Menu::with_items(
                app,
                &[
                    &MenuItem::with_id(app, "open", "Open Breakeven", true, None::<&str>)?,
                    &MenuItem::with_id(app, "folder", "Change hands folder…", true, None::<&str>)?,
                    &PredefinedMenuItem::separator(app)?,
                    &stay_open,
                    &PredefinedMenuItem::separator(app)?,
                    &MenuItem::with_id(app, "quit", "Quit Breakeven", true, None::<&str>)?,
                ],
            )?;
            app.manage(Breakeven {
                settings: Mutex::new(settings),
                settings_file,
                files: Default::default(),
                paused: AtomicBool::new(false),
                closing: AtomicBool::new(false),
                stay_open,
            });
            TrayIconBuilder::with_id("breakeven")
                .icon(app.default_window_icon().ok_or("the app has no icon")?.clone())
                .tooltip("Breakeven")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id().as_ref() {
                    "open" => away(app, open),
                    "folder" => away(app, |app| {
                        open(app);
                        let state = app.state::<Breakeven>();
                        if !state.paused.load(SeqCst) && !state.closing.load(SeqCst) {
                            choose_folder(app);
                        }
                    }),
                    "stay" => away(app, stay_open_clicked),
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                        away(tray.app_handle(), open);
                    }
                })
                .build(app)?;

            // Looked at once before any window opens, so nothing is read if PokerStars is already open.
            let mut system = sysinfo::System::new()?;
            let is_open = pokerstars::is_open(&mut system);
            if is_open {
                pokerstars_opened(app.handle());
            }
            if !app.state::<Breakeven>().closing.load(SeqCst) {
                open(app.handle());
            }
            let handle = app.handle().clone();
            thread::spawn(move || watch(handle, system, is_open));
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("Breakeven couldn't start")
        .run(|_, event| {
            // With no window left, the icon keeps the app going. Quit passes a code.
            if let RunEvent::ExitRequested { code: None, api, .. } = event {
                api.prevent_exit();
            }
        });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_breakeven_opens_in_the_window() {
        for url in ["https://breakeven.brignano.io/review/", "tauri://localhost/app/start.html", "http://tauri.localhost/app/start.html"] {
            assert!(is_ours(&url.parse().unwrap()), "{url}");
        }
        for url in ["https://github.com/brignano/breakeven", "http://breakeven.brignano.io/", "https://breakeven.brignano.io.evil.test/", "file:///etc/passwd"] {
            assert!(!is_ours(&url.parse().unwrap()), "{url}");
        }
    }
}
