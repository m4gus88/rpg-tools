# Implementation Roadmap

This roadmap builds the generator incrementally so every milestone produces a working, testable offline browser tool rather than waiting until the end to see results.

---

## Phase 0 — Project Scaffolding & Core Foundations
**Goal:** Establish the offline browser app shell, deterministic PRNG, and clean module structure.

- [x] Initialize folder structure (`index.html`, `styles/`, `src/core/`, `src/sim/`, `src/ui/`, `data/`).
- [x] Implement deterministic seeded PRNG (`Mulberry32` + string-to-seed hashing + scoped child seeds like `rng.fork("district-3")`).
- [x] Implement core math/geometry helpers (2D vectors, polygons, point-in-polygon, line intersection, spatial grid/quadtree, simplex/value noise).
- [x] Build basic browser shell (3-pane layout: controls, canvas viewport with pan/zoom, inspector sidebar) running cleanly offline.

**Definition of Done:** Opening the app locally shows an interactive pan/zoom canvas, deterministic seed input, and a verified unit-test page or console check confirming identical outputs from identical seeds.

---

## Phase 1 — Era Profiles & Macro Demographics Engine
**Goal:** Prove the **believability** engine before drawing a single building.

- [x] Author first Era Profile (`data/eras/classical.js` — Medieval deferred until Classical vertical slice is established) with demographic ratios, guard/garrison counts, fortification tiers, Support Value business tables, civic/religious buildings, and terrain modifiers.
- [x] Build `src/sim/demographics.js` to turn `(era, population, terrainFeatures, role)` into a complete, internally consistent **City Census & Economic Manifest** (exact counts of every shop, civic building, guard post, fortification tier, household count, and workforce balance).
- [x] Display the generated manifest in the Inspector UI so ratios can be inspected and tuned across scales (e.g., 250 / 1,500 / 8,000 / 40,000 residents) and terrains (coastal, desert, mountain river, etc.).

**Definition of Done:** Changing population, era, or terrain produces realistic, non-absurd counts of guards, bakers, smiths, temples, docks, taverns, and households that pass manual sanity checks.

---

## Phase 1.5 — Culture Overlays, Settlement Age & Regional Context
**Goal:** Break out of single-culture assumptions and situate every settlement inside a living regional economy before drawing terrain and street layouts.

- [x] Add Culture registry and 5 Classical Culture Overlays (`data/cultures/classical.js`: Roman, Greek/Hellenistic, Persian, Egyptian, Celtic/Gallic) controlling layout geometry, urban density, building weights/overrides, fortifications, and terminology.
- [x] Add **Settlement Age** (`young` / `established` / `ancient`) and `foundingEraId` foundation for future multi-era auto-evolution in Phase 6.
- [x] Build `src/sim/region.js`: deterministic **Exports & Imports** balance and **Regional Neighbors & Routes** (compass bearings, highways/river routes/sea lanes, diplomatic stances, foreign neighbors, traded goods, and hooks).
- [x] Wire Culture, Settlement Age, Regional Trade, and directional neighbor route vectors into the UI controls, Inspector, and schematic Canvas preview.

**Definition of Done:** Switching between Roman, Greek, Persian, Egyptian, and Celtic visibly reshapes building rosters, urban density, terminology, and schematic layout; every settlement displays grounded exports/imports and regional neighbor routes.

---

## Phase 2 — Geography, Terrain & Spatial Skeleton
**Goal:** Generate believable landscapes, defenses, districts, and organic road networks.

- [x] Build `src/sim/terrain.js`: heightmap, slope, coast/lake water mask, meandering river with crossing points, defensible high ground, arable/resource zones, and topographic contours.
- [x] Build anchor placement (keep/acropolis, market/forum, harbor/docks, bridges, extramural necropolis).
- [x] Build fortification perimeter generator (terrain- and contour-aware walls + gatehouses + watchtowers + double walls).
- [x] Build era/culture-styled road network generator:
  - *Classical (5 cultures):* Roman *castrum* grid, Greek Hippodamian blocks + Sacred Way, Persian citadel + concentric bazaar rings, Egyptian river-parallel avenues + Processional Way, Celtic organic contour *oppidum* tracks (Medieval organic radial roads follow when Medieval era is added).
- [x] Partition city blocks into coherent districts (Forum/Agora/Bazaar, Acropolis/Citadel, Harbor, Patrician, Artisan, Residential, Extramural).
- [x] Render terrain, water, contours, walls, districts, roads, bridges, and landmarks cleanly on the Canvas with layer toggles and click-to-inspect drill-down.

**Definition of Done:** Generated maps look visually distinct and believable across terrain combos (river valley, coastal bay, mountain pass, desert oasis) and clearly differ between Classical and Medieval layouts.

---

## Phase 3 — Parcels, Buildings & Contextual Naming
**Goal:** Populate the map with individual clickable buildings and grounded street/location names.

- [x] Subdivide city blocks/road frontages into realistic lots/parcels scaled by district wealth and culture.
- [x] Assign every business, civic facility, military structure, and residential house from Phase 1 to appropriate parcels using spatial affinity rules (tanneries/fullers near river, inns/caravanserais by gates/market, nobles on high ground, docks by harbor, extramural structures outside walls).
- [x] Build `src/sim/naming.js` + cultural naming corpora (`data/naming/classical.js` for all 5 Classical cultures):
  - Contextual street naming (tied to landmarks, gates, terrain, dominant trade).
  - Settlement, building, temple, and inn naming.
- [x] Render building footprints color-coded by category (`rect`, `courtyard`, `round`, `oval`), plus zoom-aware street labels and O(1) `SpatialHash` hover/click hit-testing.

**Definition of Done:** Every building on the map has a clear purpose, lives on a sensibly named street in an appropriate district, and clicking it displays its details in the inspector.

---

## Phase 4 — Population, Households & Social Graph
**Goal:** Fill every home and workplace with interconnected people, with smooth performance at all scales.

- [x] Build `src/sim/population.js`:
  - Generate households matching cultural & era demographics and place them in residential / mixed-use buildings.
  - Assign working-age adults to concrete workplaces on the map (ensuring shop owners, guards, priests, laborers, etc. match the buildings).
  - Build small-world social graph: family ties, coworkers, street neighbors, notable/tavern acquaintances, and grounded TTRPG story hooks.
- [x] Implement **deterministic lazy hydration** for cities above the eager threshold (`4,500` residents) so macro leadership/notables load immediately and individual buildings hydrate instantaneously and order-independently on click.
- [x] Build linked drill-down navigation in the Inspector (click a building → see staff & residents → click a person → jump to their Home, Workplace, Family, Coworkers, Neighbors, and Social Ties on the map with Home ↔ Work visual pins).

**Definition of Done:** Clicking any house or shop shows believable occupants with linked jobs, homes, families, and friends, and generating a 50,000+ city stays responsive in the browser.

---

## Phase 4.5 — Factions, Guilds, Cults & Underworld Gangs
**Goal:** Organize civic power, commerce, religion, watch orders, and crime into interconnected, map-anchored groups.

- [x] Build `src/sim/factions.js`:
  - Generate era- and culture-appropriate Political Blocs, industry-matched Trade/Craft Guilds, Temple Priesthoods & Mystery Cults, Watch/Military Orders, and Underworld Gangs scaled to settlement size.
  - Anchor every group to a concrete Headquarters building, primary Turf district, real Notable/Citizen Leader, hydrated Members (`person.factionIds`), and Affiliated Buildings.
  - Generate public Agendas, GM Secrets / Hooks, and symmetric inter-faction Alliances, Rivalries, Tensions, and Hostilities.
- [x] Integrate factions across the UI:
  - Color-coded map overlay highlighting HQ + affiliated buildings with dashed influence links and an `HQ` pin when a faction is inspected.
  - Cross-links in City Overview, Faction Inspector, Building Inspector (`Faction & Guild Presence`), and Person Inspector (`Guilds, Factions & Gangs`).
  - Global Search `Factions, Guilds & Gangs` category and keyword search highlighting matched HQ & affiliated sites.

**Definition of Done:** Clicking any faction shows its HQ, turf, leader, members, agenda, GM secret, and rivalries while lighting up its sites on the map, and citizens/buildings cross-link cleanly back to their factions.

---

## Phase 5 — GM Usability, Map Themes, Tactical Floorplans & Offline Save/Export
**Goal:** Make the tool genuinely useful at the TTRPG table, split into three focused sub-phases.

- [x] Global search & filter bar (find buildings by name/type/category/address/district, citizens, factions, streets, landmarks, gates, and geography — with **Dim** / **Only** map highlighting).

### Phase 5A — Cartographic Polish & Map Themes
- [x] Switchable map themes (`src/ui/themes.js`): **Clean Architectural**, **Aged Parchment** (procedural paper grain, sepia ink, serif cartography), and **Blueprint** (cyanotype drafting style).
- [x] Upgraded 8-point cartographic compass rose, segmented alternating scale bar, collapsible theme-synced **Map Legend**, and expanded layer toggles (**Contours**, **Routes**, **Streets**, **Gates**, **Geo**, **Grid**).

### Phase 5B — Offline Save/Load & Export Suite
- [x] Full offline Save / Load (`.json` export/import + IndexedDB local city library to save, browse, reopen, and delete settlements).
- [x] High-DPI **PNG** and crisp **SVG** city map export (honoring the active map theme & visible layers) plus **Obsidian-ready Markdown GM Notes** export (census, factions, notables, districts, regional trade & hooks).

### Phase 5C — Multi-Story Tactical Building & Landmark Floorplans
- [x] On-demand **Tactical Building & Landmark Floorplans** (`src/sim/interior.js`): deterministic single- and multi-story interior floorplans (shared stairwells, floor tabs `Cellar` / `Ground` / `2F+` / `Roof`, cultural archetypes, room furnishings, toggleable 5-ft/1.5 m combat grid, and VTT-ready PNG/SVG export).

**Definition of Done:** A GM can style and inspect a town cleanly at the table, generate multi-story combat floorplans for any building, export maps and Markdown notes, save to JSON/IndexedDB, and reopen the exact same town offline on another computer.

---

## Phase 6 — Historical Continuity & Forward Era Progression
**Goal:** Advance an existing town forward through history while preserving its identity, split by historical era.

### Phase 6A — Medieval Era & Classical → Medieval Continuity
- [x] Create Medieval era profile (`data/eras/medieval.js`), 5 Medieval culture overlays (`data/cultures/medieval.js`: Western Feudal, Byzantine, Islamic Caliphate, Norse/Northern, Eastern Frontier), and Medieval naming packs (`data/naming/medieval.js`).
- [x] Build `src/sim/continuity.js`: snapshot transition engine that evolves a Classical city into a Medieval settlement:
  - Preserves immutable terrain, hydrology, and ancient road spines (with evolved names).
  - Preserves former Classical wall rings as visible inner boulevards / historic remnants when the city expands (or repairs/reuses them if compact).
  - Carries forward landmarks as surviving, repurposed (e.g., Temple → Cathedral/Great Mosque, Acropolis → Castle Keep), or ruined structures (e.g., Ruined Amphitheatre / Aqueduct Arches).
  - Retains multi-generational family surnames and generates a readable **Historical Chronicle** of what endured, changed, or fell to ruin.
- [x] Add **Founding Era** control (`Same as Era` or `Classical Foundation`) + interactive **Era Timeline Switcher** (`Classical ↔ Medieval`) in the viewport, render historic wall rings & ruins cleanly on the map, and register Medieval interior floorplan styles.

### Phase 6B — Early Modern / Renaissance Era
- [x] Add `early_modern` era profile, cultures, naming, bastion star-forts (*trace italienne*), printing houses, coffeehouses, guild bourses, universities, era-scaled UI population bounds/presets, and `Medieval → Early Modern` (and full 3-era `Classical → Medieval → Early Modern`) continuity.

### Phase 6C — Industrial / 19th Century Era
- [x] Add `industrial` era profile, cultures, naming, rail corridors & stations, factories, tenement blocks, police precincts, demolished medieval/star-fort wall ring boulevards, population bounds up to 2M, and `Early Modern → Industrial` (up to 4-era `Classical → Industrial`) continuity.

### Phase 6D — Modern Era
- [x] Add `modern` era profile, cultures, naming, divided orbital expressways/beltways & transit rails, commercial downtown towers, police/fire HQs, hospitals, airports/heliports, museums/libraries, stadiums, tech parks, population bounds up to 10M, historic preserved old-town core & ruins, and full `Classical → Medieval → Early Modern → Industrial → Modern` 5-era progression.

**Definition of Done:** A user can generate a Classical settlement, advance it through Medieval (and later eras), toggle between eras in the timeline, and visibly trace how the ancient bones shaped the later city.
