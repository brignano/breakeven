//! What the app remembers between runs: a folder you picked, and whether to stay
//! open while PokerStars is.
use serde::{Deserialize, Serialize};
use std::{
    fs, io,
    path::{Path, PathBuf},
};

#[derive(Serialize, Deserialize, Default, Clone, Debug, PartialEq)]
#[serde(default)]
pub struct Settings {
    pub folder: Option<PathBuf>,
    pub stay_open: bool,
}

impl Settings {
    /// A missing or damaged file means the defaults, so the app always starts.
    pub fn load(file: &Path) -> Self {
        fs::read(file).ok().and_then(|json| serde_json::from_slice(&json).ok()).unwrap_or_default()
    }

    pub fn save(&self, file: &Path) -> io::Result<()> {
        if let Some(dir) = file.parent() {
            fs::create_dir_all(dir)?;
        }
        fs::write(file, serde_json::to_vec_pretty(self)?)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn remembers_and_survives_a_damaged_file() {
        let file = std::env::temp_dir().join(format!("breakeven-settings-{}/settings.json", std::process::id()));
        assert_eq!(Settings::load(&file), Settings::default());
        let s = Settings { folder: Some("/hands".into()), stay_open: true };
        s.save(&file).unwrap();
        assert_eq!(Settings::load(&file), s);
        fs::write(&file, "{").unwrap();
        assert!(!Settings::load(&file).stay_open, "staying open is never the default");
    }
}
