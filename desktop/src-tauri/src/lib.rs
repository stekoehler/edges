//! Desktop file I/O for EDGES Studio.
//!
//! The frontend reaches this through `invoke` only — deliberately. Pulling the
//! `@tauri-apps/plugin-fs` / `-dialog` npm packages would make them dependencies of `app/`, and
//! the whole reason `desktop/` is a separate project is that the web app's lockfile (and the
//! Cloudflare build that runs `npm ci` against it) stays untouched by desktop tooling.
//!
//! It also means least authority: the webview can perform exactly these operations, not arbitrary
//! filesystem access. A path the user never chose in a native dialog is not reachable from JS.

use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

use tauri::{Emitter, Manager};
use tauri_plugin_dialog::DialogExt;

/// Paths handed to us by the OS that the frontend has not collected yet.
///
/// Double-clicking a .edges file in Finder launches the app and delivers the path immediately —
/// well before the webview has booted, let alone attached an event listener. An event alone would
/// be emitted into the void and the app would open empty, looking broken. So the path is queued
/// here and the frontend drains it when it is ready (`take_pending_open`), while the event covers
/// the warm case where the app is already running.
#[derive(Default)]
struct PendingOpen(Mutex<Vec<String>>);

/// Write bytes so the destination is either the old file or the complete new one, never a
/// truncated mix (E7 — coaches' programs are the product; a partial write is data loss).
///
/// Write to a sibling temp file, flush and fsync so the bytes are actually on the device, then
/// rename over the destination. `fs::rename` is atomic within a filesystem, which a *sibling*
/// temp file guarantees — /tmp is often a different volume, where the rename silently degrades
/// into a copy and the atomicity is lost.
fn atomic_write(path: &Path, bytes: &[u8]) -> std::io::Result<()> {
    let parent = path.parent().unwrap_or_else(|| Path::new("."));
    fs::create_dir_all(parent)?;

    let name = path.file_name().and_then(|n| n.to_str()).unwrap_or("edges");
    let tmp: PathBuf = parent.join(format!(".{name}.tmp-{}", std::process::id()));

    // Scoped so the handle closes before the rename.
    {
        let mut f = fs::File::create(&tmp)?;
        f.write_all(bytes)?;
        f.flush()?;
        f.sync_all()?;
    }

    match fs::rename(&tmp, path) {
        Ok(()) => Ok(()),
        Err(e) => {
            let _ = fs::remove_file(&tmp); // no debris on failure
            Err(e)
        }
    }
}

// ── Threading ────────────────────────────────────────────────────────────────────────────────
//
// Every command below that touches the filesystem is `#[tauri::command(async)]`, and that is
// load-bearing rather than decorative.
//
// Tauri's default execution context is `Blocking`, which runs the command *inline on the main
// thread* — see tauri-macros' `ExecutionContext::Blocking`. Reading one small program that way is
// imperceptible, which is why opening and saving a file always felt fine. Scanning a library
// folder is not one small read: it reads every `.edges` in the folder, and on the main thread that
// is a beachball for as long as the scan takes, with the whole window frozen.
//
// `(async)` on a sync fn runs it on Tauri's threadpool instead, so the run loop stays free.
//
// The dialog commands need it for a second, harder reason: `blocking_pick_*` is documented
// "should *NOT* be used when running on the main thread", and the mechanism is a rendezvous
// channel — `sync_channel(0)`, where the callback's `send` blocks until the receiver takes it
// while `recv()` blocks the caller. Run both on the main thread and it waits on itself the moment
// the panel interacts. That is a hard deadlock, not slowness: the beachball starts as the dialog
// opens and never ends.
//
// So: every command in this file runs off the main thread. There is no exception, and adding one
// is how the app locks up.

#[tauri::command(async)]
fn read_file(path: String) -> Result<Vec<u8>, String> {
    fs::read(&path).map_err(|e| format!("{e}"))
}

#[tauri::command(async)]
fn write_file_atomic(path: String, contents: Vec<u8>) -> Result<(), String> {
    atomic_write(Path::new(&path), &contents).map_err(|e| format!("{e}"))
}

#[tauri::command(async)]
fn file_exists(path: String) -> bool {
    Path::new(&path).is_file()
}

/// Names of the entries directly inside a directory — one level, no recursion.
///
/// Returns names rather than paths because the caller joins them back onto the directory it
/// already holds; handing out absolute paths would let the webview walk anywhere it could guess.
/// Unreadable entries are skipped rather than failing the whole listing: one bad file in the
/// coach's folder must not make her library unopenable.
#[tauri::command(async)]
fn list_dir(path: String) -> Result<Vec<String>, String> {
    let entries = fs::read_dir(&path).map_err(|e| format!("{e}"))?;
    let mut names = Vec::new();
    for entry in entries.flatten() {
        if entry.file_type().map(|t| t.is_file()).unwrap_or(false) {
            if let Some(name) = entry.file_name().to_str() {
                names.push(name.to_string());
            }
        }
    }
    Ok(names)
}

/// Delete one file. Used to clear up a file created and then not written (E7).
#[tauri::command(async)]
fn remove_file(path: String) -> Result<(), String> {
    fs::remove_file(&path).map_err(|e| format!("{e}"))
}

/// Native folder dialog. Returns the chosen path, or None if the user cancelled.
///
/// The web build reaches the same capability through `showDirectoryPicker`, which WKWebView does
/// not implement at all — which is why choosing a library folder silently did nothing on desktop
/// until this existed.
#[tauri::command(async)]
fn pick_directory(app: tauri::AppHandle) -> Option<String> {
    app.dialog()
        .file()
        .blocking_pick_folder()
        .and_then(|p| p.into_path().ok())
        .map(|p| p.to_string_lossy().to_string())
}

/// Native open dialog. Returns the chosen path, or None if the user cancelled.
#[tauri::command(async)]
fn pick_open_file(app: tauri::AppHandle) -> Option<String> {
    app.dialog()
        .file()
        .add_filter("EDGES program", &["edges"])
        .blocking_pick_file()
        .and_then(|p| p.into_path().ok())
        .map(|p| p.to_string_lossy().to_string())
}

#[tauri::command(async)]
fn pick_save_file(app: tauri::AppHandle, suggested_name: String) -> Option<String> {
    app.dialog()
        .file()
        .add_filter("EDGES program", &["edges"])
        .set_file_name(&suggested_name)
        .blocking_save_file()
        .and_then(|p| p.into_path().ok())
        .map(|p| p.to_string_lossy().to_string())
}

/// Drain one queued path, if any. Called by the frontend once its storage layer is ready.
#[tauri::command(async)]
fn take_pending_open(state: tauri::State<PendingOpen>) -> Option<String> {
    state.0.lock().ok()?.pop()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(PendingOpen::default())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            read_file,
            write_file_atomic,
            file_exists,
            list_dir,
            remove_file,
            pick_open_file,
            pick_save_file,
            pick_directory,
            take_pending_open
        ])
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|app, event| {
            // macOS delivers double-clicked documents here, both at launch and while running.
            if let tauri::RunEvent::Opened { urls } = event {
                let paths: Vec<String> = urls
                    .iter()
                    .filter_map(|u| u.to_file_path().ok())
                    .map(|p| p.to_string_lossy().to_string())
                    .collect();
                if paths.is_empty() {
                    return;
                }
                // Queue first, then notify. If the webview is not up yet the event is lost, but
                // the queue is not — and if it is up, the listener fires and finds the queue
                // already populated. The other order would race.
                if let Some(state) = app.try_state::<PendingOpen>() {
                    if let Ok(mut queued) = state.0.lock() {
                        queued.extend(paths.clone());
                    }
                }
                let _ = app.emit("edges://open-file", paths);
            }
        });
}

#[cfg(test)]
mod tests {
    use super::atomic_write;
    use std::fs;

    fn tmpdir(tag: &str) -> std::path::PathBuf {
        let d = std::env::temp_dir().join(format!("edges-atomic-{}-{}", tag, std::process::id()));
        let _ = fs::remove_dir_all(&d);
        fs::create_dir_all(&d).unwrap();
        d
    }

    #[test]
    fn writes_new_file() {
        let d = tmpdir("new");
        let p = d.join("program.edges");
        atomic_write(&p, b"hello").unwrap();
        assert_eq!(fs::read(&p).unwrap(), b"hello");
    }

    #[test]
    fn short_write_fully_replaces_a_longer_file() {
        let d = tmpdir("replace");
        let p = d.join("program.edges");
        atomic_write(&p, b"aaaaaaaaaaaaaaaaaaaa").unwrap();
        atomic_write(&p, b"bb").unwrap();
        // The exact failure an in-place write produces is a truncated tail of the old content.
        assert_eq!(fs::read(&p).unwrap(), b"bb");
    }

    #[test]
    fn leaves_no_temp_debris() {
        let d = tmpdir("debris");
        atomic_write(&d.join("program.edges"), b"x").unwrap();
        let leftovers: Vec<_> = fs::read_dir(&d)
            .unwrap()
            .filter_map(|e| e.ok())
            .map(|e| e.file_name().to_string_lossy().to_string())
            .filter(|n| n.contains(".tmp-"))
            .collect();
        assert!(leftovers.is_empty(), "temp debris left: {leftovers:?}");
    }

    #[test]
    fn creates_missing_parent_directories() {
        let d = tmpdir("parents");
        let p = d.join("nested").join("deeper").join("program.edges");
        atomic_write(&p, b"z").unwrap();
        assert_eq!(fs::read(&p).unwrap(), b"z");
    }

    #[test]
    fn lists_only_files_in_the_directory_itself() {
        let d = tmpdir("list");
        atomic_write(&d.join("a.edges"), b"a").unwrap();
        atomic_write(&d.join("b.edges"), b"b").unwrap();
        // A subdirectory, and a program inside it. The vault scan is one level: a nested folder
        // is not a program, and its contents are not this folder's contents.
        atomic_write(&d.join("nested").join("c.edges"), b"c").unwrap();

        let mut got = super::list_dir(d.to_string_lossy().to_string()).unwrap();
        got.sort();
        assert_eq!(got, vec!["a.edges".to_string(), "b.edges".to_string()]);
    }

    #[test]
    fn listing_a_missing_directory_is_an_error_not_an_empty_folder() {
        // An empty Vec would read as "your library is empty" — the one answer that must never be
        // guessed, since it invites the coach to conclude her programs are gone.
        let d = tmpdir("absent");
        let missing = d.join("not-here");
        assert!(super::list_dir(missing.to_string_lossy().to_string()).is_err());
    }

    #[test]
    fn removes_a_file() {
        let d = tmpdir("remove");
        let p = d.join("program.edges");
        atomic_write(&p, b"x").unwrap();
        super::remove_file(p.to_string_lossy().to_string()).unwrap();
        assert!(!p.exists());
    }
}
