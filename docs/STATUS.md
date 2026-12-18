# Project Status & Session Handoff

> **For Antigravity instances:** Read this file at the start of every session, and update it before ending a session so work transitions seamlessly across computers.

---

## Current State

- **Active Phase:** Phase 0, Phase 1, and Phase 1.5 Complete (Ready for **Phase 2 — Geography, Terrain & Spatial Skeleton**)
- **Workspace Root:** `rpg-tools/`
- **Git Status:** Initialized (user manages Git sync)
- **Verification:** `node tests/verify.js` passes all 14 automated tests; all JS files pass `node --check`. Works directly via `file://` by double-clicking `index.html` with zero server.

### Completed
- **Phase 0 — Project Scaffolding & Core Foundations:**
  - `src/core/namespace.js` — Zero-server `CityGen` module registry (`registerEra`, `registerCulture`, `listCulturesForEra`, `registerNaming`).
  - `src/core/rng.js` — Deterministic PRNG (`xmur3` string hash + `Mulberry32`, `fork(label)`, `normal`, `clampNormal`, `poisson`, `weightedPick`, `shuffle`).
  - `src/core/geom.js` — 2D vectors, line segment intersection, polygon area/centroid/bounds, point-in-polygon, `SpatialHash` grid, and seeded `Noise2D` (gradient noise + fBm).
  - `index.html`, `styles/main.css`, `src/ui/viewport.js`, `src/ui/app.js` — 3-pane offline cartographic workbench with HiDPI pan/zoom Canvas viewport, adaptive coordinate grid, compass rose, live scale bar, world-meter readout, and in-browser Determinism Self-Test.
- **Phase 1 — Era Profiles & Macro Demographics Engine (Classical First):**
  - `data/eras/classical.js` — Classical Antiquity base era profile (`classical`: 5 settlement tiers, demographics, security rules, 5 fortification tiers, housing rules, and 38 Support Value building definitions with continuity metadata).
  - `src/sim/demographics.js` — Headless deterministic Census & Economic Manifest engine with auto role inference, fortification/perimeter sizing, housing stock breakdown, and 100% macro workforce reconciliation.
- **Phase 1.5 — Culture Overlays, Settlement Age & Regional Context:**
  - `data/cultures/classical.js` — 5 distinct Classical Culture Overlays (`roman`, `greek`, `persian`, `egyptian`, `celtic`) overriding layout geometry, density, civic/security/housing terminology, building modifiers/swaps, disabled structures, and regional naming pools.
  - **Settlement Age & Founding Era foundation:** Added `AGE_CATALOG` (`young` / `established` / `ancient`) and `foundingEraId` metadata on manifests so Phase 6 can run `foundingEra → ... → targetEra` continuity pipelines automatically (e.g., generating a Modern city with Classical or Medieval roots).
  - `src/sim/region.js` — Headless Regional Context engine generating grounded **Exports & Imports** (from terrain/craft surpluses and urban/resource deficits) and **3–5 Regional Neighbors** (with compass bearings, route types `land_road` / `river_route` / `sea_lane`, travel days, local or foreign culture identity, diplomatic stances, traded goods, and TTRPG hooks).
  - Updated `src/ui/viewport.js` (culturally shaped schematic walls/grids + directional regional route arrows) and `src/ui/inspector.js` (Regional Trade Balance & Neighbors cards + localized cultural housing/security labels).
  - `tests/verify.js` — 14 automated tests verifying PRNG, geometry/noise, demographics reconciliation, all 5 Classical cultures, Settlement Age behavior, and Regional Trade/Neighbors.

---

## Decisions Log

| Date | Decision | Rationale |
| :--- | :--- | :--- |
| 2026-12-18 | **Browser app using HTML, CSS, vanilla JS, zero build chain** | Matches user's existing experience, zero heavy build toolchain, maximally portable across computers. |
| 2026-12-18 | **100% offline** | No external APIs or CDN dependencies; works locally anywhere with local JSON save/load and IndexedDB. |
| 2026-12-18 | **Start with Classical first (then Medieval & later eras)** | User confirmed Classical as chronological root so Classical → Medieval historical continuity can be built cleanly on top of real Classical bones. |
| 2026-12-18 | **Zero-server `file://` execution via classic `<script defer>` + `CityGen` namespace + `.js` data modules** | User requested running directly in the browser with no local server. Classic IIFE modules give identical runtime performance, zero CORS issues on `file://`, zero build step, full Node testability, and preserved `data/` / `src/core/` / `src/sim/` / `src/ui/` boundaries. |
| 2026-12-18 | **Clean cartographic map style first, switchable themes later** | User confirmed starting with a clean architectural/cartographic aesthetic and adding parchment/alternate themes in Phase 5. |
| 2026-12-18 | **Era-scoped Culture Overlays (`data/cultures/*.js`)** | Allows Roman, Greek, Persian, Egyptian, Celtic (and later era-specific cultures) to control layout geometry, terminology, density, and buildings as lean deltas without duplicating era files. |
| 2026-12-18 | **Regional Trade & Neighbors (`src/sim/region.js`)** | Settlements don't exist in a vacuum; exports/imports and directional neighbor routes feed directly into Phase 2 external highways/sea lanes and Phase 3 gate/road naming. |
| 2026-12-18 | **Settlement Age & Founding Era continuity hook** | Supports intra-era maturity (`young`/`established`/`ancient`) now and expands in Phase 6 to auto-run multi-era continuity from `foundingEraId` forward to `targetEraId`. |

---

## Open Questions

- None blocking Phase 2! Ready to begin terrain, water, walls, cultural street networks, and districts whenever the user gives the go-ahead.

---

## Next Recommended Steps

1. Have the user reload `index.html` and inspect the new **Culture**, **Settlement Age**, **Regional Trade**, and **Regional Neighbors** features.
2. Execute **Phase 2 — Geography, Terrain & Spatial Skeleton**:
   - Build `src/sim/terrain.js` (heightmap, slope, coastline/lake mask, meandering river + bridge/ford crossings, defensible acropolis high ground, resource zones, and external approach corridors aligned with `region.neighbors` bearings!).
   - Build `src/sim/layout.js` consuming `manifest.meta.layoutStyle` so Roman (*castrum* grid), Greek (Hippodamian hill grid), Persian (citadel + bazaar radial), Egyptian (river processional axis), and Celtic (organic contour *oppidum*) visibly generate distinct walls, gates, road networks, and districts.
   - Upgrade `src/ui/viewport.js` to render real terrain contours, water, river crossings, walls/gates/towers, districts, and streets cleanly in the architectural cartographic style.
