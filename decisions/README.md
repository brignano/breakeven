# Decisions

Breakeven's decision log. One file per decision, `decisions/NNNN-slug.md`,
numbered from `0001` and never renumbered. An ADR is never edited after it
merges, except to mark it superseded: a changed mind is a new ADR that names
the one it replaces. The PR that adds or supersedes an ADR updates this index.

| ADR | Title | Status | Date |
|---|---|---|---|
| [0001](0001-releases-stay-unsigned.md) | Releases stay unsigned for now | accepted | 2026-11-09 |
| [0002](0002-one-file-windows-build.md) | The Windows build is a single exe, not a folder | accepted | 2026-10-12 |
| [0003](0003-no-architecture-model.md) | No architecture model for a desktop app | accepted | 2026-11-03 |
| [0004](0004-readme-screenshots-refresh-pr.md) | CI regenerates the README screenshots and opens a refresh PR | accepted | 2026-11-09 |
| [0005](0005-product-page-hosting-and-layout.md) | The product page is static HTML on a Worker, public on its hostname only | accepted | 2026-11-09 |
| [0006](0006-web-first-tray-companion.md) | Breakeven is web first; the desktop app becomes a tray companion | accepted, in part replaced by [0010](0010-one-set-of-screens.md) and [0011](0011-tray-app-in-tauri.md) | 2026-12-20 |
| [0007](0007-platform-home-one-header.md) | A platform home page and one header on every page | accepted | 2026-12-20 |
| [0008](0008-daily-table-grades-moves.md) | The daily table grades moves, and the date picks the cards | accepted | 2026-12-22 |
| [0009](0009-count-cards-teaches-at-the-table.md) | Count cards teaches at the Daily table's felt | accepted | 2026-12-22 |
| [0010](0010-one-set-of-screens.md) | The website and the desktop app share one set of screens | accepted | 2026-12-22 |
| [0011](0011-tray-app-in-tauri.md) | The tray app is built with Tauri and opens the live website | accepted | 2026-12-22 |
| [0012](0012-paid-course-free-tools.md) | The tools stay free, and the paid course lives in a private repo | proposed | 2026-12-27 |
