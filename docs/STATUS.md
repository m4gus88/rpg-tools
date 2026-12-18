# Project Status & Session Handoff

> **For Antigravity instances:** Read this file at the start of every session, and update it before ending a session so work transitions seamlessly across computers.

---

## Current State

- **Active Phase:** Phase 0, Phase 1, Phase 1.5, and Phase 2 Complete (Ready for **Phase 3 — Parcels, Buildings & Contextual Naming**)
- **Workspace Root:** `rpg-tools/`
- **Git Status:** Initialized (user manages Git sync)
- **Verification:** `node tests/verify.js` passes all 18 automated tests (40,000-pop metropolis full Phase 0–2 pipeline runs in ~74 ms); all JS files pass `node --check`. Runs directly via `file://` by double-clicking `index.html` with zero server.

### Completed
- **Phase 0 — Project Scaffolding & Core Foundations:**
  - `src/core/namespace.js`, `src/core/rng.js`, `src/core/geom.js` — Zero-server module registry, deterministic PRNG (`xmur3` + `Mulberry32` + `fork`), 2D geometry, `SpatialHash`, and `Noise2D`.
  - `index.html`, `styles/main.css`, `src/ui/app.js` — Offline 3-pane cartographic workbench with in-browser Determinism Self-Test.
- **Phase 1 & 1.5 — Classical Antiquity Demographics, Culture Overlays, Settlement Age & Regional Context:**
  - `data/eras/classical.js` & `data/cultures/classical.js` — Classical era profile + 5 culture overlays (`roman`, `greek`, `persian`, `egyptian`, `celtic`).
  - `src/sim/demographics.js` — Headless Census & Economic Manifest with Settlement Age (`young` / `established` / `ancient`) and `foundingEraId` continuity foundation.
  - `src/sim/region.js` — Grounded Exports/Imports trade balance + 3–5 Regional Neighbors with bearings, route types, diplomatic stances, foreign neighbors, and hooks.
- **Phase 2 — Geography, Terrain & Spatial Skeleton:**
  - `src/sim/terrain.js` — Immutable 128×128 elevation/hydrology/biome terrain engine (strictly keyed by seed, terrain features, and reference scale so terrain never shifts across cultures or eras), coast/bay/island/lake carving, meandering river with bridge crossings, Marching Squares topographic contours & shorelines, and site suitability anchors (`civicCenter`, `acropolisCandidate`, `harborCandidate`).
  - `src/sim/layout.js` — Terrain-aware fortification wall envelope (dry-land clamped, with double-wall *proteichisma*, gatehouses placed at highway intersections, and spaced watchtowers), external highways & sea lanes wired to `region.neighbors`, 5 distinct cultural street networks (`roman_castrum_grid`, `hippodamian_grid`, `citadel_bazaar_radial`, `river_processional_axis`, `organic_contour_oppidum`), stone bridges, harbor quays, landmarks, and clipped Voronoi district polygons.
  - `src/ui/viewport.js` & `src/ui/inspector.js` — Offscreen baked terrain raster + NW hillshade + crisp vector rendering for contours, river, districts, cased architectural roads, walls/gates/towers, bridges, and landmarks; floating Layer Toggle bar (`Terrain`, `Districts`, `Roads`, `Walls`, `Landmarks`, `Grid`); hover/click hit-testing with Inspector drill-down for Districts, Landmarks, Gates, and Bridges.
  - `tests/verify.js` — 18 automated tests verifying Phase 0–2 determinism, terrain immutability, dry-land wall invariants, all 5 cultural layouts, and performance (< 80 ms for a 40k metropolis).

---

## Decisions Log

| Date | Decision | Rationale |
| :--- | :--- | :--- |
| 2026-12-18 | **Browser app using HTML, CSS, vanilla JS, zero build chain** | Matches user's existing experience, zero heavy build toolchain, maximally portable across computers. |
| 2026-12-18 | **100% offline, zero-server `file://` via classic `<script defer>` + `CityGen` namespace** | Double-clicking `index.html` works immediately in any browser with zero CORS errors, zero build step, full performance, and clean Node testability. |
| 2026-12-18 | **Start with Classical first + 5 Culture Overlays (`data/cultures/classical.js`)** | Chronological root for continuity; lean culture deltas drive layout geometry, density, building rosters, and terminology without duplicating era files. |
| 2026-12-18 | **Regional Trade & Neighbors (`src/sim/region.js`) wired into Phase 2 routes** | Exports/imports and neighbor bearings feed directly into external highways, sea lanes, and gate names. |
| 2026-12-18 | **Settlement Age + `foundingEraId` foundation** | Supports intra-era maturity now and expands into auto-evolving multi-era cities in Phase 6. |
| 2026-12-18 | **Immutable Terrain keyed independently of Culture/Age + Offscreen Terrain Baking** | Switching cultures transforms walls, streets, and districts on the exact same coastline/hills/river, and raster baking keeps Canvas pan/zoom at 60fps. |

---

## Open Questions

- None blocking Phase 3! User can test Phase 2 in `index.html` and flag any visual or layout tweaks before we add individual buildings and contextual street naming.

---

## Next Recommended Steps

1. Have the user refresh `index.html` to test Phase 2 across different cultures (Roman, Greek, Persian, Egyptian, Celtic) and terrain combos (coastal hills, desert oasis, mountain river fortress, island port), try the layer toggles, and click Districts/Landmarks/Gates/Bridges on the map.
2. Execute **Phase 3 — Parcels, Buildings & Contextual Naming**:
   - Subdivide urban blocks/road frontages into realistic building footprints scaled by district wealth and culture (`domus`, `insulae`, roundhouses, courtyard workshops, temples, baths, warehouses).
   - Place every specialized building from Phase 1 into matching district zones using spatial affinity rules (tanneries/fullers/mills near water & downstream, inns/caravanserais near gates/harbor, nobles on high ground, monumental civic buildings around the Forum/Agora/Bazaar).
   - Build `src/sim/naming.js` + cultural naming packs (`data/naming/classical.js`) for contextual street names, inn/shop/temple names, and settlement names.
   - Render individual building footprints color-coded by category with `SpatialHash` click-to-inspect in the Inspector.
