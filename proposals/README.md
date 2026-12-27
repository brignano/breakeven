# Proposals

Designs and specs for Breakeven, including rejected ones. One file per
proposal, `proposals/<slug>.md`, starting with a `Status:` line
(`proposed | accepted | building | done | rejected`) and the issue that tracks
it. Every proposal has an issue. The PR that adds a proposal or changes its
status adds or updates its row here. Accepted and rejected proposals get an ADR
in [`decisions/`](../decisions/README.md).

| Proposal | Status | Issue | Split into | ADR |
|---|---|---|---|---|
| [README screenshots in CI](readme-screenshots-in-ci.md) | accepted | #21 | #21 | [0004](../decisions/0004-readme-screenshots-refresh-pr.md) |
| [Product page at breakeven.brignano.io](product-page.md) | building | #24 | #24 | [0005](../decisions/0005-product-page-hosting-and-layout.md) |
| [Web first, with a tray companion](web-first.md) | building | #37 | #35, #56, #59, #61 | [0006](../decisions/0006-web-first-tray-companion.md), [0010](../decisions/0010-one-set-of-screens.md), [0011](../decisions/0011-tray-app-in-tauri.md) |
| [A daily table people come back to](daily-table.md) | done | #45 | #45 | [0008](../decisions/0008-daily-table-grades-moves.md) |
| [Teach counting at the table](count-lessons.md) | done | #54 | #54 | [0009](../decisions/0009-count-cards-teaches-at-the-table.md) |
| [A paid blackjack course](blackjack-course.md) | proposed | #67 | #67, #68 | [0012](../decisions/0012-paid-course-free-tools.md) |
