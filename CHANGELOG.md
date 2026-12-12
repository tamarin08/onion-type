# Changelog

## 1.1.0 — 2026-12-11

- Add native macOS (Apple Silicon and Intel) and Linux (AppImage and Debian/Ubuntu) packages alongside Windows.
- Add native fullscreen with full-display layout, F11, Escape, and Mac fullscreen shortcuts.
- Import and export Word DOCX manuscripts, with headings, emphasis, underline, paragraph alignment, links, and tables. Add PDF export for either pane or both.
- Add table editing and hyperlink controls; preserve tables and links in Markdown exports.
- Add **Trace Forward**: copy the reference into the active draft, backing up an existing active draft in Pass History first.
- Bundle 365 supplied mindful messages, selected by the local date, with a leap-day fallback and quiet dismissible presentation.
- Refine the Literary, Terminal, Aqua Lab, and Metro controls and surfaces without changing writing geometry.
- Extend packaged-app checks to fullscreen, document round-trips, safe cloning, daily messages, and table alignment on native platform runners.

## 1.0.1 — 2026-12-11

- Correct onion-skin baselines after trailing hard breaks, including marked text, headings, lists, and task items.
- Keep ghost tint independent of inline text colours and preserve ordered-list starting numbers.
- Add packaged-app alignment regression checks across all four themes.

## 1.0.0

First packaged Windows release of Onion Type.

- Dual-pane writing with a locked reference and an adjustable onion-skin layer.
- Four writing atmospheres, typography preferences, snapshots, and writing passes.
- Disk-backed local manuscripts through a bundled PGlite database.
- Offline runtime and fonts, with no separate server installation.
- Windows installer with Start menu and desktop shortcuts.
- Text, Markdown, HTML, and Onion Type bundle export and manuscript import.
- Close-time saving that waits for pending writes and keeps the window open on failure.
