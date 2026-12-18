# Project Status & Session Handoff

> **For Antigravity instances:** Read this file at the start of every session, and update it before ending a session so work transitions seamlessly across computers.

---

## Current State

- **Active Phase:** Phase 0 through Phase 5 (5A, 5B, 5C) Complete! Ready for **Phase 6 — Historical Continuity & Forward Era Progression**
- **Workspace Root:** `rpg-tools/`
- **Git Status:** Initialized (user manages Git sync)
- **Verification:** `node tests/verify.js` passes all 33 automated tests (including Phase 5C multi-story floorplan determinism, vertical stairwell alignment, occupant room tokens, circular Celtic roundhouses & multi-theme VTT SVG export, Phase 5B portable JSON save + localStorage auto-session + SVG/Markdown export, Cultural & Religious Pluralism, named cultural bridges, Phase 5A map themes, Phase 4.5 Factions/Guilds/Gangs, exhaustive corner-exact zero-overlap geometry audit across all 5 cultures, gender roles, eager & lazy hydration, road-water/bridge invariants, search & geography); all JS files pass `node --check`. Runs directly via `file://` by double-clicking `index.html` with zero server.

### Completed
- **Phase 0 — Project Scaffolding & Core Foundations:** `namespace.js`, `rng.js`, `geom.js`, 3-pane offline cartographic app shell.
- **Phase 1 & 1.5 — Classical Demographics, Culture Overlays, Settlement Age & Regional Context:** `data/eras/classical.js`, `data/cultures/classical.js` (Roman, Greek, Persian, Egyptian, Celtic), `src/sim/demographics.js`, `src/sim/region.js`.
- **Phase 2 — Geography, Terrain & Spatial Skeleton:** Immutable `src/sim/terrain.js` (heightmap, coast/bay/island/lake, meandering river + bridge crossings, Marching Squares contours), `src/sim/layout.js` (terrain-aware walls/gates/towers, river-safe bridge-routed roads, 5 distinct cultural street networks, Voronoi districts, structural road/wall/gate metadata).
- **Phase 3 & 3.5 — Parcels, Buildings, Contextual Naming, Global Search & Atlas Labels:**
  - `data/naming/classical.js`, `src/sim/naming.js`, `src/sim/buildings.js` — Cultural settlement, street, building, and geographic feature names; `SpatialHash` building placement with Forum/Necropolis/Wall/Gate clearance and Citadel hilltop terrace lots; `src/sim/search.js` with **Dim / Only** map highlighting, **Fit**, and clickable Roads, Walls, Gates, Districts, Landmarks, and Buildings.
- **Phase 4 — Population, Households & Social Graph:**
  - Extended `data/naming/classical.js` with male/female cultural given names across all 5 Classical cultures.
  - `src/sim/population.js` — Headless deterministic household, workplace, notable leadership, and small-world social graph engine:
    - **Eager mode** (`<= 4,500` residents): hydrates all placed buildings upfront for instant full-town NPC search.
    - **Lazy mode** (`> 4,500` residents): eagerly generates civic/military/religious/guild notables and deterministically hydrates any clicked building on demand (`getBuildingOccupants(buildingId)`) independent of click order.
    - Links every resident to a concrete Home & Workplace on the map with localized cultural Social Classes, Employment Status (`employed` / `dependent` / `unemployed` / `underworld` + Underworld Boss notable), era/culture-driven `genderRoles`, bidirectional Family, Coworker, Street Neighbor, and Social/Rival ties plus TTRPG Story Hooks.
  - Upgraded `src/ui/inspector.js`, `src/ui/viewport.js`, and `src/ui/app.js` with **Notable Citizens**, live Building **Staff & Residents**, full **Person View**, **HOME / WORK** map pins + dashed commute line, and **Citizens (People)** filtering in Global Search.
- **Phase 4.5 — Factions, Guilds, Cults & Underworld Gangs:**
  - `src/sim/factions.js` — Headless deterministic faction generator producing cultural Political Blocs, industry-matched Trade/Craft Guilds, Temple Priesthoods & Mystery Cults, Civic Watch/Military Orders, and Underworld Gangs (`pop >= 1,200`), anchored to real HQ buildings, primary turf districts, notable leaders, citizen members (`person.factionIds`), affiliated sites, public agendas, GM secrets, and symmetric inter-faction relations (`allied`, `rival`, `tense`, `hostile`).
  - Upgraded `src/ui/viewport.js`, `src/ui/inspector.js`, `src/ui/app.js`, and `src/sim/search.js` with color-coded faction HQ + affiliated site map halos & dashed network lines, `HQ:` screen-space pin, full Faction Inspector view, cross-links on People & Buildings, and Global Search `Factions, Guilds & Gangs` filtering.
- **Phase 5A — Cartographic Polish & Map Themes:**
  - `src/ui/themes.js` — Reusable zero-DOM theme registry defining **Clean Architectural**, **Aged Parchment** (seeded paper grain, sepia ink, double-rule frame, serif typography, warm vignette), and **Architectural Blueprint** (cyanotype drafting palette, dark HUD adaptation, monospace technical labels).
  - Upgraded `src/ui/viewport.js`, `src/ui/app.js`, `index.html`, and `styles/main.css` with top-right **Clean / Parchment / Blueprint** theme switcher (persisted in `localStorage`), **8-point cartographic compass rose**, **4-segment alternating scale bar** (`0 / mid / max`), collapsible theme-synced **Map Legend**, and **Contours** / **Routes** layer toggles.
- **Cultural & Religious Pluralism:**
  - Extended `data/cultures/classical.js` with per-culture `religion` profiles (`stateFaith`, `folkFaith`, `militaryCult`, `syncreticPrefix`, `diasporaFaiths`, `conqueredSubstrates`) and `src/sim/demographics.js` with `HERITAGE_CATALOG` (`auto`, `homeland`, `crossroads`, `conquered`).
  - Added `computePluralism()` in `src/sim/region.js` to compute exact population-reconciled `culturalMakeup[]` and `religiousMakeup[]` driven by era, ruling culture, size, role, heritage mode, and actual foreign regional neighbors.
  - Upgraded `src/sim/population.js`, `src/sim/factions.js`, `src/sim/search.js`, and `src/ui/inspector.js` so every citizen carries a contextually weighted `cultureId`/`cultureName` (skewed by social class, occupation, and foreign-quarter/extramural clustering), authentic naming from their own culture's naming pack, context-aware `religion` (including garrison *Mithraic Mysteries*, urban diaspora/mystery cults, and provincial syncretism), minority enclave / conquered *Elders' Circle* factions, and full search/inspector display.
- **Named Cultural Bridges & Structural Details:**
  - Added `nameBridges()` in `src/sim/naming.js` (called from `src/sim/buildings.js`) with unique cultural names (*Pons*, *Gephyra*, *Pol-e*, *Bridge of*, *Briva*), architectural details (masonry arches vs. oak-pile bays, span, tollhouse, condition), collision-free map labels in `src/ui/viewport.js`, and search/inspector integration.
- **Phase 5B — Offline Save/Load & Export Suite:**
  - `src/ui/storage.js` — Compact deterministic `.city.json` save format (`schemaVersion: 1`, < 1 KB), automatic active-session `localStorage` persistence across tab refreshes (`saveActiveSession` / `loadActiveSession`), and offline **Saved Cities Library** backed by IndexedDB with automatic `localStorage` fallback.
  - `src/ui/export.js` & `viewport.renderToCanvas()` — High-DPI **PNG** (`2400 × 1800`) and crisp zero-DOM **Vector SVG** (`1600 × 1200`) city map exports honoring the active theme (`Clean` / `Parchment` / `Blueprint`) and visible layers with Title Cartouche, 8-Point Compass Rose, and Segmented Scale Bar; plus **Obsidian-ready Markdown GM Notes** (YAML frontmatter, callouts, collapsible GM Secrets, pluralism tables, factions, notables, districts, bridges/gates, regional trade & civic inventory).
  - Added **Offline Library & Save** / **Export Map & GM Notes** controls and the **Saved Cities Library** modal to `index.html`, `styles/main.css`, and `src/ui/app.js`.
- **Phase 5C — Multi-Story Tactical Building & Landmark Floorplans:**
  - `src/sim/interior.js` — Headless deterministic multi-story floorplan engine (`1 cell = 1.5 m = 5 ft`) supporting 11 architectural archetypes (`domus`, `insula`, `tavern`, `temple`, `military`, `civic_hall`, `baths`, `warehouse`, `workshop`, `cottage`, circular `roundhouse`), vertically aligned stairwells across `Cellar (-1)` / `Ground (1F)` / `2F+` / `Roof Terrace`, explicit doors & windows (including smuggler secret doors & barred cells), contextual furniture/cover props, and real Phase 4 occupant room tokens.
  - `src/ui/floorplan.js` — Theme-synced interactive tactical Canvas renderer + pixel-exact **VTT PNG (`140 px / 5-ft square`)** and zero-DOM **Vector SVG** exporters, opened from any clicked building via the **Open Tactical Floorplan (5ft Grid)** button in `src/ui/inspector.js` with floor tabs, toggleable 5-ft grid/props/labels/tokens, and a Room Key + Occupant/Faction Secret sidebar.

---

## Decisions Log

| Date | Decision | Rationale |
| :--- | :--- | :--- |
| 2026-12-18 | **Zero-server `file://` execution via classic `<script defer>` + `CityGen` namespace** | Double-clicking `index.html` works immediately offline on any computer with zero server, zero build chain, full Canvas performance, and Node testability. |
| 2026-12-18 | **Classical First + 5 Culture Overlays + Settlement Age / `foundingEraId`** | Enables authentic Classical diversity now and clean Classical → Medieval → Modern auto-continuity in Phase 6. |
| 2026-12-18 | **Immutable Terrain keyed independently of Culture/Age + Offscreen Terrain Baking** | Switching cultures transforms urban architecture on identical physical land at 60fps. |
| 2026-12-18 | **Eager (`<= 4,500`) + Order-Independent Deterministic Lazy Hydration (`> 4,500`)** | Keeps small/medium towns 100% searchable immediately while 40k+ metropolises stay snappy (<250 ms) with instant deterministic building hydration on click. |
| 2026-12-18 | **On-Demand Multi-Story Tactical Building Floorplans scheduled in Phase 5** | Uses Phase 4 occupant counts and shares Phase 5's VTT-ready PNG/SVG export pipeline (single- & multi-story buildings with shared stairwells & 5-ft/1.5 m grid toggle). |
| 2026-12-18 | **Phase 4.5 Factions, Guilds & Gangs built atop Phase 4 Population** | Anchoring organizations directly to real buildings, real notable leaders, real member NPCs, and real industries makes them immediately playable at the table and preserves `originEra` for Phase 6 continuity. |
| 2026-12-18 | **Context-Aware Cultural & Religious Pluralism (`HERITAGE_CATALOG` + `region.pluralism`)** | Models realistic cultural/religious diversity driven by role, scale, regional neighbors, social class, occupation, and district clustering — supporting homogeneous homelands, cosmopolitan ports, and conquered imperial provinces with syncretic faiths and authentic per-culture citizen naming. |

---

## Next Recommended Steps

1. Have the user refresh `index.html`, click any building (try an **Inn**, **Domus**, **Insula**, **Temple**, **Watchhouse/Barracks**, or **Celtic Roundhouse**), click **Open Tactical Floorplan (5ft Grid)**, flip through floor tabs, toggle grid/props/labels/tokens, and try **VTT PNG** / **SVG** export.
2. Begin **Phase 6 — Historical Continuity & Forward Era Progression**:
   - Design and implement **Medieval Era** (`data/eras/medieval.js`, `data/cultures/medieval.js`, `data/naming/medieval.js`) and `src/sim/continuity.js` so any Classical settlement can evolve forward into a Medieval town (preserving terrain, historic road spines, repurposed ruins/landmarks, former wall rings turned into inner boulevards, expanded outer walls, and multi-generational family surnames), with an **Era Timeline switcher** and **Founding Era → Target Era** auto-progression.
   - Follow with Early Modern, Industrial, and Modern eras sequentially.
