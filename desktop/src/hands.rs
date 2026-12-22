//! Finds the PokerStars hand history folder and reads the files in it. Reads
//! only: nothing here writes, moves or deletes.
use serde::Serialize;
use std::{
    collections::HashMap,
    env, fs,
    path::{Path, PathBuf},
};

/// How many folders deep to look. PokerStars uses one, for your player name.
const DEPTH: usize = 5;

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct HandFile {
    /// What the page passes back to read this file. Never a path it can choose.
    pub id: String,
    pub name: String,
    pub size: u64,
    pub modified: u64,
}

/// The folder PokerStars keeps its settings and hands in, on this computer.
fn base() -> Option<PathBuf> {
    if cfg!(windows) {
        env::var_os("LOCALAPPDATA").map(PathBuf::from)
    } else if cfg!(target_os = "macos") {
        env::var_os("HOME").map(|home| Path::new(&home).join("Library/Application Support"))
    } else if cfg!(feature = "e2e") {
        env::var_os("HOME").map(PathBuf::from) // so the check can run on Linux too
    } else {
        None
    }
}

/// Every hand history folder PokerStars has here: the usual place for each copy
/// of PokerStars (PokerStars, PokerStars.UK and so on), and the folder set in
/// its settings, if you moved it.
pub fn find() -> Vec<PathBuf> {
    base().map(|b| find_in(&b)).unwrap_or_default()
}

fn find_in(base: &Path) -> Vec<PathBuf> {
    let mut installs: Vec<PathBuf> = fs::read_dir(base)
        .into_iter()
        .flatten()
        .flatten()
        .filter(|e| e.file_name().to_string_lossy().to_lowercase().starts_with("pokerstars"))
        .map(|e| e.path())
        .collect();
    installs.sort();
    let mut found: Vec<PathBuf> = Vec::new();
    for install in installs {
        let custom = fs::read(install.join("user.ini")).ok().and_then(|ini| path_in_settings(&String::from_utf8_lossy(&ini)));
        for folder in [Some(install.join("HandHistory")), custom].into_iter().flatten() {
            if let Ok(folder) = folder.canonicalize() {
                // One folder inside another would read the same hands twice.
                if folder.is_dir() && !found.iter().any(|f| folder.starts_with(f)) {
                    found.retain(|f| !f.starts_with(&folder));
                    found.push(folder);
                }
            }
        }
    }
    found
}

/// The hand history folder in PokerStars' user.ini, such as
/// `SaveMyHandsPath=D:\Poker\Hands`. Ignored unless it's a full path.
fn path_in_settings(ini: &str) -> Option<PathBuf> {
    ini.lines().find_map(|line| {
        let (key, value) = line.split_once('=')?;
        let path = PathBuf::from(value.trim().trim_matches('"'));
        (key.trim().eq_ignore_ascii_case("SaveMyHandsPath") && path.is_absolute() && path.parent().is_some()).then_some(path)
    })
}

/// The .txt files in these folders, and where each one is.
pub fn list(folders: &[PathBuf]) -> (Vec<HandFile>, HashMap<String, PathBuf>) {
    let (mut files, mut paths) = (Vec::new(), HashMap::new());
    for (n, folder) in folders.iter().enumerate() {
        walk(folder, DEPTH, &mut |path, meta| {
            let id = format!("{n}/{}", path.strip_prefix(folder).unwrap_or(path).to_string_lossy().replace('\\', "/"));
            let modified = meta.modified().ok().and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok()).map_or(0, |d| d.as_secs());
            files.push(HandFile { id: id.clone(), name: path.file_name().unwrap_or_default().to_string_lossy().into(), size: meta.len(), modified });
            paths.insert(id, path.to_path_buf());
        });
    }
    files.sort_by(|a, b| a.id.cmp(&b.id));
    (files, paths)
}

fn walk(folder: &Path, depth: usize, found: &mut dyn FnMut(&Path, &fs::Metadata)) {
    for entry in fs::read_dir(folder).into_iter().flatten().flatten() {
        // DirEntry::metadata doesn't follow links, so a link can't lead outside the folder.
        let (path, Ok(meta)) = (entry.path(), entry.metadata()) else { continue };
        if meta.is_dir() && depth > 1 {
            walk(&path, depth - 1, found);
        } else if meta.is_file() && path.extension().is_some_and(|e| e.eq_ignore_ascii_case("txt")) {
            found(&path, &meta);
        }
    }
}

pub fn read(path: &Path) -> std::io::Result<String> {
    if !fs::symlink_metadata(path)?.is_file() {
        return Err(std::io::ErrorKind::NotFound.into()); // swapped for a link since it was listed
    }
    let text = String::from_utf8_lossy(&fs::read(path)?).into_owned();
    Ok(text.strip_prefix('\u{feff}').map(str::to_owned).unwrap_or(text))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp(name: &str) -> PathBuf {
        let dir = env::temp_dir().join(format!("breakeven-{}-{name}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        dir.canonicalize().unwrap()
    }
    fn write(path: PathBuf, text: &str) {
        fs::create_dir_all(path.parent().unwrap()).unwrap();
        fs::write(path, text).unwrap();
    }

    #[test]
    fn finds_every_copy_of_pokerstars_and_the_folder_in_its_settings() {
        let base = temp("find");
        let moved = temp("moved");
        write(base.join("PokerStars/HandHistory/me/a.txt"), "");
        write(base.join("PokerStars.UK/HandHistory/me/b.txt"), "");
        write(base.join("PokerStars.UK/user.ini"), &format!("[Options]\r\nSaveMyHands=1\r\nSaveMyHandsPath={}\r\n", moved.display()));
        write(base.join("Other/HandHistory/c.txt"), "");
        assert_eq!(find_in(&base), [base.join("PokerStars/HandHistory"), base.join("PokerStars.UK/HandHistory"), moved]);
    }

    #[test]
    fn a_settings_folder_inside_the_usual_one_is_read_once() {
        let base = temp("nested");
        write(base.join("PokerStars/HandHistory/me/a.txt"), "");
        write(base.join("PokerStars/user.ini"), &format!("SaveMyHandsPath={}", base.join("PokerStars/HandHistory/me").display()));
        assert_eq!(find_in(&base), [base.join("PokerStars/HandHistory")]);
    }

    #[test]
    fn ignores_settings_that_are_not_a_real_folder() {
        assert_eq!(path_in_settings("SaveMyHandsPath="), None);
        assert_eq!(path_in_settings("SaveMyHandsPath=HandHistory"), None);
        assert_eq!(path_in_settings(if cfg!(windows) { "SaveMyHandsPath=C:\\" } else { "SaveMyHandsPath=/" }), None, "a whole disk");
        assert_eq!(path_in_settings("OtherPath=/tmp"), None);
        assert!(find_in(Path::new("/nowhere")).is_empty());
    }

    #[test]
    fn lists_only_text_files_and_reads_them() {
        let dir = temp("list");
        write(dir.join("me/One.TXT"), "\u{feff}PokerStars Hand");
        write(dir.join("me/notes.xml"), "no");
        let (files, paths) = list(&[dir.clone()]);
        assert_eq!(files.iter().map(|f| f.id.as_str()).collect::<Vec<_>>(), ["0/me/One.TXT"]);
        assert_eq!(files[0].name, "One.TXT");
        assert_eq!(read(&paths["0/me/One.TXT"]).unwrap(), "PokerStars Hand");
    }

    #[cfg(unix)]
    #[test]
    fn never_follows_a_link_out_of_the_folder() {
        let (dir, outside) = (temp("link"), temp("outside"));
        write(outside.join("secret.txt"), "secret");
        std::os::unix::fs::symlink(outside.join("secret.txt"), dir.join("file.txt")).unwrap();
        std::os::unix::fs::symlink(&outside, dir.join("folder")).unwrap();
        assert!(list(&[dir.clone()]).0.is_empty());
        assert!(read(&dir.join("file.txt")).is_err());
    }
}
