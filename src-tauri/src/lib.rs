use std::{fs, io, path::{Path, PathBuf}};

/// Export: the page's own window can't download, so it hands the file over and it is written to Downloads.
/// A file already there is never replaced: "name (2).xlsx", like a browser.
#[tauri::command]
fn save_file(app: tauri::AppHandle, name: String, data: Vec<u8>) -> Result<String, String> {
    use tauri::Manager;
    let dir = app.path().download_dir().map_err(|e| e.to_string())?;
    write_new(&dir, &name, &data).map(|p| p.display().to_string()).map_err(|e| e.to_string())
}

fn write_new(dir: &Path, name: &str, data: &[u8]) -> io::Result<PathBuf> {
    let safe: String = name.chars().map(|c| if c == '/' || c == '\\' || c == ':' || c.is_control() { '-' } else { c }).collect();
    let safe = safe.trim_start_matches('.');
    let (stem, ext) = match safe.rsplit_once('.') {
        Some((s, e)) if !s.is_empty() => (s, format!(".{e}")),
        _ => (if safe.is_empty() { "export" } else { safe }, String::new()),
    };
    for n in 1..1000 {
        let p = dir.join(if n == 1 { format!("{stem}{ext}") } else { format!("{stem} ({n}){ext}") });
        match fs::OpenOptions::new().write(true).create_new(true).open(&p) {
            Ok(mut f) => { io::Write::write_all(&mut f, data)?; return Ok(p); }
            Err(e) if e.kind() == io::ErrorKind::AlreadyExists => continue,
            Err(e) => return Err(e),
        }
    }
    Err(io::Error::new(io::ErrorKind::AlreadyExists, "too many copies in Downloads"))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // requests from the page (Apps Script API, AI servers) go out through Rust, so no browser CORS rules apply
        .plugin(tauri_plugin_http::init())
        // self-update from GitHub Releases (latest.json, signed with the key whose public half is in tauri.conf.json)
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())   // relaunch after an update
        // a link to a website opens in the Mac's browser: the app's own window can't open a new tab, so clicking one did nothing
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![save_file])
        .run(tauri::generate_context!())
        .expect("error while running M Workspace");
}

#[cfg(test)]
mod tests {
    use super::write_new;

    #[test]
    fn export_never_replaces_a_file_and_stays_in_the_folder() {
        let dir = std::env::temp_dir().join(format!("m-app-save-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let a = write_new(&dir, "Studio M_Backup 2026.xlsx", b"one").unwrap();
        let b = write_new(&dir, "Studio M_Backup 2026.xlsx", b"two").unwrap();
        let c = write_new(&dir, "../../x.csv", b"three").unwrap();
        assert_eq!(a.file_name().unwrap(), "Studio M_Backup 2026.xlsx");
        assert_eq!(b.file_name().unwrap(), "Studio M_Backup 2026 (2).xlsx");
        assert_eq!(std::fs::read(&a).unwrap(), b"one");
        assert_eq!(std::fs::read(&b).unwrap(), b"two");
        assert_eq!(c.parent().unwrap(), dir);
        std::fs::remove_dir_all(&dir).unwrap();
    }
}
