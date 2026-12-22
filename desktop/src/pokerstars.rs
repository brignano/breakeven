//! Whether PokerStars is open, from the names of the running programs. It never
//! looks at PokerStars' windows, memory or network.
use sysinfo::{ProcessRefreshKind, ProcessesToUpdate, System};

pub fn is_open(system: &mut System) -> bool {
    system.refresh_processes_specifics(ProcessesToUpdate::All, true, ProcessRefreshKind::nothing());
    system.processes().values().any(|p| is_pokerstars(&p.name().to_string_lossy()))
}

/// PokerStars.exe, PokerStars, PokerStarsUK and its other country versions.
fn is_pokerstars(name: &str) -> bool {
    name.to_lowercase().starts_with("pokerstars")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn knows_pokerstars_by_name() {
        for name in ["PokerStars.exe", "PokerStars", "PokerStarsUK", "pokerstars.exe"] {
            assert!(is_pokerstars(name), "{name}");
        }
        for name in ["Breakeven.exe", "PokerTracker4.exe", "explorer.exe", ""] {
            assert!(!is_pokerstars(name), "{name}");
        }
    }
}
