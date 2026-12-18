# Project Status & Session Handoff

> **For Antigravity instances:** Read this file at the start of every session, and update it before ending a session so work transitions seamlessly across computers.

---

## Current State

- **Active Phase:** Phase 0 through Phase 5 (5A, 5B, 5C) + **Phase 6A (Medieval Era & Classical → Medieval Continuity)** Complete! Ready for **Phase 6B — Early Modern / Renaissance Era**
- **Workspace Root:** `rpg-tools/`
- **Git Status:** Initialized (user manages Git sync)
- **Verification:** `node tests/verify.js` passes all 36 automated tests (including toggleable Floorplan Parcel & Yard generation/hit-testing/SVG export, Phase 6A Medieval era + 5 cultures, `Classical → Medieval` deterministic continuity engine with pixel-identical immutable terrain, preserved historic wall rings, road spines, non-overlapping Classical ruins, repurposed landmarks, enduring family surnames, SVG/Markdown continuity exports, and Monastery/Armorer floorplans; plus all Phase 0–5C checks); all JS files pass `node --check`. Runs directly via `file://` by double-clicking `index.html` with zero server.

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
  - `src/sim/interior.js` — Headless deterministic multi-story floorplan engine (`1 cell = 1.5 m = 5 ft`) with era-style registry (`classical`, `medieval`), exact shape parity (`oval`, `round`, `courtyard`, `rect`), function-specific room layouts across all building types + Monastery (`Cloister Garth`, `Scriptorium`, `Refectory`, `Under-Crypt`, `Dormitory`) and Armorer/Fletcher workshops, vertically aligned stairwells across `Cellar (-1)` / `Ground (1F)` / `2F+` / `Roof Terrace`, explicit doors & windows, labeled cover/furniture props, disambiguated Phase 4 occupant tokens (`MA1`/`MA2`), and **building- & era-specific surrounding Parcels & Yards** (labeled street frontage, stone/timber/wattle/palisade enclosures with rear gates, stables, wagons, wells, herb gardens, drying racks, training dummies, churchyard graves, charcoal heaps, exterior cellar bulkheads).
  - `src/ui/floorplan.js` — Theme-synced interactive tactical Canvas renderer with toggleable **Yard** option (full yard on `1F`, softly dimmed aerial context on `2F+`, subterranean earth + cellar bulkhead on `-1`), clickable/hoverable tokens, interior & yard props, yard zones, doors, and rooms (`hitTestFloorplan()`), pixel-exact **VTT PNG (`140 px / 5-ft square`)**, and zero-DOM **Vector SVG** exporters honoring the `Yard` toggle.
- **Phase 6A — Medieval Era & Classical → Medieval Continuity:**
  - `data/eras/medieval.js`, `data/cultures/medieval.js`, `data/naming/medieval.js` — Complete Medieval Era profile (`c. 1050 – 1450 CE`, 36 building types including `monastery` and `armorer_fletcher`), 5 culturally distinct traditions (**Western European Feudal Borough**, **Byzantine Kastron**, **Islamic Caliphate Medina**, **Norse / Northern Kaupang**, **Eastern Frontier Kremlin/Posad**), localized titles/guild prefixes/gangs/bridges/districts/religion profiles/gender roles, and full naming corpora.
  - `src/sim/continuity.js` — Headless deterministic multi-era transition engine (`generateCitySnapshot`, `evolveSettlementToEra`, `generateEraTimeline`, `advanceTimelineToNextEra`) carrying forward immutable terrain pixel-for-pixel, former Classical wall rings (`layout.historicWallRings`), inherited arterial road spines (`layout.historicRoadSpines`), Classical monument ruins (`layout.historicRuins` with zero building overlap), surviving & repurposed sites (`major_temple`, `curia`/`basilica`, `barracks`, `public_baths`, `granary`/`docks`/`lighthouse`, noble `domus`, `citadel`, `forum`, and primary `bridge` piers), evolved settlement names, enduring Classical family surnames, a city-wide **Historical Continuity Chronicle**, and individual 3-era **`history[]` chronicles** on every surviving/repurposed building, landmark, ruin, bridge, and inherited road (displayed in both the Inspector and the Tactical Floorplan sidebar).
  - Upgraded `index.html` (bumped to `?v=0.6a`), `styles/main.css`, `src/ui/viewport.js`, `src/ui/inspector.js`, `src/ui/export.js`, `src/ui/storage.js`, and `src/ui/app.js` with the **Founding Era (Continuity)** dropdown, floating **Era Timeline Switcher Bar** (`Classical ↔ Medieval` + one-click **Advance to Medieval →**), map rendering & click inspection for historic wall rings and Classical ruins, **Historical Continuity Chronicle** inspector card, and SVG/Markdown/JSON continuity persistence.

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
| 2026-12-18 | **Split Phase 6 by Historical Era (6A Medieval, 6B Early Modern, 6C Industrial, 6D Modern)** | Keeps each historical era rich, grounded, and independently verifiable while building reusable multi-era continuity infrastructure in `src/sim/continuity.js` starting with `Classical → Medieval`. |

---

## Next Recommended Steps

1. Have the user refresh `index.html` and explore **Phase 6A**:
   - Switch **Era** to **Medieval Era**, try the 5 Medieval cultures (**Feudal**, **Byzantine**, **Islamic Caliphate**, **Norse**, **Eastern Frontier**), and open a **Monastery/Abbey** or **Armorer & Fletcher** tactical floorplan.
   - Generate a **Classical** city and click **Advance to Medieval →** on the bottom timeline bar (or pick **Era: Medieval** + **Founding Era: Classical Antiquity**) to toggle live between **Classical ↔ Medieval** on the exact same terrain, inspecting the former Classical wall ring, Classical ruins, repurposed Cathedral/Mosque/Keep foundations, and Historical Continuity Chronicle.
2. Begin **Phase 6B — Early Modern / Renaissance Era** (`data/eras/early_modern.js`, `data/cultures/early_modern.js`, `data/naming/early_modern.js`, bastion star-forts / *trace italienne*, printing houses, coffeehouses, guild bourses, universities, and `Medieval → Early Modern` continuity chaining cleanly from Classical → Medieval → Early Modern).
