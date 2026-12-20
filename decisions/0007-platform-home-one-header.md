# 0007: A platform home page and one header on every page

Status: accepted
Date: 2026-12-20

## Context

Breakeven is a casino helper with more than one tool (ADR 0006). The site still read as a pot odds app: the home page was the Pot odds product page, its nav jumped to sections of that page, and Count cards opened under a different header with a tools sidebar. Getting back was hard and the two felt like different sites (#39). Anthony's rule: never present Breakeven as only pot odds; pot odds is one of its tools.

## Decision

- `/` is a platform home: what Breakeven is, one card per tool, and the FAQ for every tool.
- Each tool is its own page: `/pot-odds/` (the old product page, moved as is) and `/count/`. Old `/#section` links are forwarded to `/pot-odds/`.
- Every page uses the same `@brignano/design` site-header (Pot odds, Count cards, FAQ, Download), with `aria-current` on the current page and the menu sheet on phones. The header always carries `tier-marketing`, even on Count cards (tool tier), so its height and type never change between pages. No sidebar: with a handful of tools, header links are enough. If the list outgrows the header, it becomes a Tools menu.
- Every web page loads one vendored design release from `site/design/` (`SITE_DESIGN`, 0.18.0). The desktop app's `assets/tokens.css` keeps its own pin (`DESIGN_TOKENS`), so a website change never moves the app's colours.

## Consequences

- A new tool adds a header link on every page and a card on the home page; `tests/site.test.mjs` keeps the headers identical.
- This replaces the app-shell sidebar from ADR 0006 and `proposals/web-first.md`, and parts of ADR 0005: the product page's CDN styling pinned to `DESIGN_TOKENS` and its FAQ chapter (hosting and Access in 0005 still hold).
- The home page and Count cards share a platform share image; Pot odds keeps its own.
