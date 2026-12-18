# Project Status & Session Handoff

> **For Antigravity instances:** Read this file at the start of every session, and update it before ending a session so work transitions seamlessly across computers.

---

## Current State

- **Active Phase:** Phase 0–3.5 Complete (Ready for **Phase 4 — Population, Households & Social Graph**)
- **Workspace Root:** `rpg-tools/`
- **Git Status:** Initialized (user manages Git sync)
- **Verification:** `node tests/verify.js` passes all 24 automated tests (including segment-sampled road-water/bridge verification and road/wall/gate detail checks); all JS files pass `node --check`. Runs directly via `file://` by double-clicking `index.html` with zero server.

### Completed
- **Phase 0 — Project Scaffolding & Core Foundations:**
  - `src/core/namespace.js`, `src/core/rng.js`, `src/core/geom.js` — Zero-server module registry, deterministic PRNG (`xmur3` + `Mulberry32` + `fork`), 2D geometry, `SpatialHash`, and `Noise2D`.
  - `index.html`, `styles/main.css`, `src/ui/app.js` — Offline 3-pane cartographic workbench with in-browser Determinism Self-Test.
- **Phase 1 & 1.5 — Classical Antiquity Demographics, Culture Overlays, Settlement Age & Regional Context:**
  - `data/eras/classical.js` & `data/cultures/classical.js` — Classical era profile + 5 culture overlays (`roman`, `greek`, `persian`, `egyptian`, `celtic`).
  - `src/sim/demographics.js` — Headless Census & Economic Manifest with Settlement Age (`young` / `established` / `ancient`) and `foundingEraId` continuity foundation.
  - `src/sim/region.js` — Grounded Exports/Imports trade balance + 3–5 Regional Neighbors with bearings, route types, diplomatic stances, foreign neighbors, and hooks.
- **Phase 2 — Geography, Terrain & Spatial Skeleton:**
  - `src/sim/terrain.js` — Immutable 128×128 elevation/hydrology/biome terrain engine, coast/bay/island/lake carving, meandering river with bridge crossings, Marching Squares topographic contours & shorelines, and site suitability anchors.
  - `src/sim/layout.js` — Terrain-aware fortifications, gates at highway intersections, spaced watchtowers, 5 distinct cultural street networks, stone bridges, harbor quays, landmarks, and clipped Voronoi district polygons.
- **Phase 3 — Parcels, Buildings & Contextual Naming:**
  - `data/naming/classical.js` & `src/sim/naming.js` — Cultural naming corpora for all 5 Classical cultures (`roman`, `greek`, `persian`, `egyptian`, `celtic`): settlement names, contextual street names (derived from dominant trades, nearby gates, harbor/river, citadel, or district), pantheon-aware temples/shrines, evocative inns/caravanserais, and family/workshop names.
  - `src/sim/buildings.js` — Road-frontage + infill parcel generation with `SpatialHash` collision & road clearance, spatial-affinity specialized building placement (docks by harbor, tanneries/fullers near river, inns/guards by gates, civic halls around Forum/Agora/Bazaar, extramural sites outside walls), residential fill (*Domus* courtyards, *Insulae*, cottages, Celtic roundhouses), and `SpatialHash` hit-testing index.
  - `src/ui/viewport.js` & `src/ui/inspector.js` — Color-coded architectural building footprint rendering (`rect`, `courtyard`, `round`, `oval`), zoom-aware rotated street labels, `Buildings` layer toggle, bottom-center live hover pill, full **Building Inspector View**, and clickable drill-down navigation between City Overview ↔ Districts ↔ Buildings (with pan/zoom focus).
  - `tests/verify.js` — 21 automated tests covering Phase 0–3.5 determinism, dry-land & landmark clearance invariants, Citadel hilltop placement, cultural shapes/naming, global search/filter (including Phase 4 people hook), and full-pipeline performance.
- **Phase 3.5 — Global Search, Filter & Map Highlighting (Pulled Forward from Phase 5):**
  - `src/sim/search.js` — Headless multi-word search & filter engine across Buildings (name, type, classical name, category, street address, district, zone), Streets, Districts, Landmarks, Gates, and Phase 4 People hooks (highlighting both home and workplace buildings).
  - `src/ui/viewport.js` — Vivid terracotta highlight halos for matching buildings, amber highlighting for matching streets, 1-click **Dim** (grey out non-matches) vs. **Only** (hide non-matches) toggle, and **Fit** to frame matches.
  - `index.html`, `styles/main.css`, `src/ui/inspector.js`, `src/ui/app.js` — Sticky Search & Filter bar above the Inspector with Category & District dropdowns, live match count, grouped clickable results, and `← Back to Search Results` navigation.
  - **Map Labels & Named Geography:** Added cultural geography naming tables (`data/naming/classical.js` + `generateGeographyLabels` in `src/sim/naming.js`) naming active rivers, seas, lakes, mountains, hills, forests, deserts, marshes, and plains across all 5 cultures, plus toggleable **Streets**, **Gates**, and **Geo** label layers on the Canvas, a clickable Surrounding Geography list in the Inspector, and search support.
  - **Clickable Roads, Walls & Gates:** Added grounded structural details in `src/sim/layout.js` (road surface paved/dirt, width, length, drainage, traffic; wall material, height, thickness, ditch/parapet, palisade vs. ashlar vs. *Murus Gallicus* vs. mudbrick; gatehouse defenses & customs), full Canvas hover/click hit-testing & highlights, and linked Road/Wall/Gate Inspector views.

---

## Decisions Log

| Date | Decision | Rationale |
| :--- | :--- | :--- |
| 2026-12-18 | **Browser app using HTML, CSS, vanilla JS, zero build chain** | Matches user's existing experience, zero heavy build toolchain, maximally portable across computers. |
| 2026-12-18 | **100% offline, zero-server `file://` via classic `<script defer>` + `CityGen` namespace** | Double-clicking `index.html` works immediately in any browser with zero CORS errors, zero build step, full performance, and clean Node testability. |
| 2026-12-18 | **Start with Classical first + 5 Culture Overlays (`data/cultures/classical.js`)** | Chronological root for continuity; lean culture deltas drive layout geometry, density, building rosters, and terminology without duplicating era files. |
| 2026-12-18 | **Regional Trade & Neighbors (`src/sim/region.js`) wired into Phase 2 routes** | Exports/imports and neighbor bearings feed directly into external highways, sea lanes, and gate names. |
| 2026-12-18 | **Settlement Age + `foundingEraId` foundation** | Supports intra-era maturity now and expands into auto-evolving multi-era cities in Phase 6. |
| 2026-12-18 | **Immutable Terrain keyed independently of Culture/Age + Offscreen Terrain Baking** | Switching cultures transforms walls, streets, buildings, and districts on the exact same coastline/hills/river at 60fps. |
| 2026-12-18 | **Road-frontage parcel sampling + `SpatialHash` + cluster `representedUnits` cap (~1,150 footprints)** | Works uniformly across both orthogonal grids and organic Celtic/Persian curves, keeps metropolises fast (<250ms), and stores `representedUnits` for accurate Phase 4 lazy hydration. |

---

## Open Questions

- None blocking Phase 4!

---

## Next Recommended Steps

1. Have the user refresh `index.html` and inspect Phase 3: zoom in to see courtyard *Domus*, Celtic roundhouses, oval amphitheatres, contextual street labels, hover pills, and clickable Building/District inspection.
2. Execute **Phase 4 — Population, Households & Social Graph**:
   - Extend `data/naming/classical.js` with cultural given names (male/female), personality traits, and TTRPG hooks/occupations.
   - Build `src/sim/population.js`:
     - Eager full generation below threshold (e.g. <= 3,500–5,000 pop) and **deterministic lazy hydration** per building/district above threshold (always eagerly generating civic/military/religious notables & faction leaders!).
     - Households linked to concrete residential & mixed-use buildings, workers bound to concrete workplaces on the map, and small-world social edges (family, coworkers, street neighbors, tavern/guild acquaintances, rivals/hooks).
   - Upgrade `src/ui/inspector.js` with linked drill-down navigation: Building → Staff & Residents → click any Person → jump to their Home, Workplace, Family, and Social Connections right on the map!
