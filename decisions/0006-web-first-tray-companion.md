# 0006: Breakeven is web first; the desktop app becomes a tray companion

Status: accepted, in part replaced by [0010](0010-one-set-of-screens.md) and [0011](0011-tray-app-in-tauri.md)
Date: 2026-12-20

## Context

Breakeven is growing from one poker calculator into a casino helper with more tools ([proposal](../proposals/web-first.md), #37). Shipping each tool inside a Tkinter download means a new release for every change and no phone support.

## Decision

Every tool runs in the browser at breakeven.brignano.io, as static files with no accounts or backend. Tools use manual entry with nothing pre-filled. The desktop download will shrink to an optional tray companion that only bridges local data (hand history files) to the page, over a paired localhost connection. Count cards (#35) ships first, under `/count/`, on `@brignano/design` 0.18.0's app-shell template.

## Consequences

- One codebase per tool, on the web, and it works on a phone. Still $0 to run.
- The product page and the tools pin different design releases until the product page is bumped (`DESIGN_TOKENS` vs `COUNT_DESIGN`). Superseded in part by ADR 0007: the web pages now share `site/design/` and one header, with no sidebar.
- The Python app stays until the web covers pot odds and review (phases 2 and 3). Its logic gets ported to JS with its tests.
- ADR 0003 (no architecture model) is revisited when the tray companion lands, since there will then be two deployed parts.
