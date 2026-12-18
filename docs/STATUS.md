# Project Status & Session Handoff

> **For Antigravity instances:** Read this file at the start of every session, and update it before ending a session so work transitions seamlessly across computers.

---

## Current State

- **Active Phase:** Pre-Phase 0 (Planning & Documentation complete; no application code written yet)
- **Workspace Root:** `rpg-tools/`
- **Git Status:** Not yet initialized (user may initialize Git to sync across computers)

### Completed
- Created project planning & handoff documentation:
  - `AGENTS.md` — Auto-loaded Antigravity context, invariants, and multi-PC handoff protocol.
  - `README.md` — Project overview and planned folder structure.
  - `docs/DESIGN.md` — Full 5-layer architecture, continuity model, era JSON schema, and UI/offline plan.
  - `docs/ROADMAP.md` — Phased milestones (Phase 0 through Phase 6).
  - `docs/STATUS.md` — This living handoff log.

---

## Decisions Log

| Date | Decision | Rationale |
| :--- | :--- | :--- |
| 2026-12-18 | **Browser app using HTML, CSS, vanilla JS (ES Modules), JSON** | Matches user's existing experience, zero heavy build toolchain, maximally portable across computers. |
| 2026-12-18 | **100% offline** | No external APIs or CDN dependencies; works locally anywhere with local JSON save/load and IndexedDB. |
| 2026-12-18 | **Start with Classical & Medieval, then advance forward in history** | Enables historical continuity features where the *same* settlement evolves across eras. |
| 2026-12-18 | **Separate Terrain, Urban Skeleton, and Era Snapshots from Day 1** | Prevents costly rewrites when implementing multi-era continuity in Phase 6. |
| 2026-12-18 | **Deterministic PRNG + Lazy Hydration for large cities** | Full eager simulation for towns (~5k–10k), deterministic on-demand block hydration for large cities so browser stays fast. |

---

## Open Questions to Resolve Before Phase 0/1 Coding

1. **First Vertical Slice Era:** Should we author **Medieval** first (fastest to validate organic streets + classic TTRPG tropes) or **Classical** first (true chronological root so Classical → Medieval continuity is tested immediately)?
2. **Local Serving Setup:** Modern browser ES Modules (`<script type="module">`) require a local HTTP server (e.g., VS Code Live Server, `python -m http.server`, or `npx serve`) because `file://` blocks module `fetch()` for JSON files. Confirm if running a tiny local server is fine, or if we want a `file://`-compatible fallback (e.g., `.js` data modules instead of `fetch('*.json')`).
3. **Visual Style Preference:** For the map canvas, does the user prefer a clean architectural/cartographic look (Watabou / OpenStreetMap-style), hand-drawn parchment aesthetics, or switchable themes?
4. **Repository Sync:** Initialize Git in `rpg-tools/` (and push to a private/public repo) for clean multi-computer syncing?

---

## Next Recommended Steps

1. Resolve the 4 open questions above with the user.
2. Execute **Phase 0**: scaffold `index.html`, `styles/`, `src/core/rng.js`, `src/core/geom.js`, and the 3-pane interactive Canvas viewport.
3. Move directly into **Phase 1**: build the first Era Profile (`classical.json` and/or `medieval.json`) and the headless `src/sim/demographics.js` engine with a live Inspector preview.
