# TTRPG City Generator — Design & Architecture

## 1. Vision & Design Pillars

1. **Believability First:** Every number on the map and in the census should feel grounded. Guard counts, defensive walls, trade diversity, household sizes, and civic buildings are driven by historically informed demographic rules modified by local geography and era.
2. **Historical Continuity:** A town is not just a one-off snapshot—it can have a *history*. Starting from **Classical** or **Medieval** origins and progressing forward through **Early Modern**, **Industrial**, and **Modern** eras, the same geographic site retains its bones: rivers, hills, old highway axes, former wall rings turned into boulevards, surviving cathedrals/ruins, street-name echoes, and multi-generational family surnames.
3. **Offline Browser-First:** Pure HTML5, CSS3, vanilla JavaScript (ES Modules), and JSON data. Zero network calls, zero external dependencies required at runtime, portable across any computer.
4. **Table-Ready Usability:** Realism without drown-out. GMs can drill down seamlessly (*City → District → Street → Building → Resident*), search/filter by need (*"inns near the river gate"*, *"off-duty watchmen"*), spot notable hooks/factions, and export maps and notes.

---

## 2. User Inputs

When generating a new settlement, the user specifies:

| Parameter | Description | Examples |
| :--- | :--- | :--- |
| **Seed** | Optional string/number for deterministic reproduction | `"AURELIA-142"` or auto-generated |
| **Era** | Target/viewed historical period | `classical` (later: `medieval`, `early_modern`, `industrial`, `modern`) |
| **Culture** | Era-appropriate cultural overlay controlling architecture, layout geometry, institutions, and naming | Classical: `roman`, `greek`, `persian`, `egyptian`, `celtic` |
| **Settlement Age / Founding Era** | Intra-era maturity now (`young`, `established`, `ancient`); expands to multi-era Founding Era (`classical`, `medieval`, etc.) in Phase 6 so newer-era cities can run continuity forward from older roots | `Newly Founded / Colony`, `Established`, `Ancient Roots` (later: `Founded in Classical Era`, `Founded in Medieval Era`, etc.) |
| **Target Population** | Approximate population (actual result varies realistically around target) | `350` (hamlet), `3,500` (town), `25,000` (city), `120,000` (metropolis) |
| **Geographic Features** | Multi-select terrain & water modifiers | `mountains`, `hills`, `plains`, `forest`, `desert`, `river`, `lake`, `seashore`, `island`, `marsh` |
| **Settlement Role (Optional)** | Economic/political emphasis (auto-inferred from terrain if omitted) | `trade_hub`, `fortress`, `port`, `mining`, `agricultural`, `religious`, `capital` |

---

## 3. Core Architecture: The 5-Layer Pipeline

The simulation engine (`src/sim/`) is completely headless (no DOM/UI coupling) and deterministic (seeded PRNG only).

```text
[Inputs + Era Profile JSON]
          │
          ▼
1. Geography & Terrain Layer       (Immutable across all eras)
          │
          ▼
2. Macro Demographics & Economy    (Era rules + population + terrain modifiers)
          │
          ▼
3. Spatial Layout & Naming         (Defenses, roads, districts, parcels, buildings, street names)
          │
          ▼
4. Population & Social Graph       (Households, workplaces, families, friends; lazy-hydrated at scale)
          │
          ▼
5. Continuity / Era Evolution      (Advances existing city snapshot into a later era)
```

### Layer 1: Geography & Terrain (`src/sim/terrain.js`)
Generates an immutable physical canvas for the settlement site:
- **Heightmap & Slope Field:** Smooth noise + directional profiles shaped by selected features (e.g., coastal slope toward sea, mountain ridge on one edge, rolling hills, flat desert basin).
- **Hydrology:**
  - `river`: carved along elevation gradient with realistic width, meanders, and narrow/shallow candidate ford or bridge sites.
  - `lake` / `seashore`: water mask with coastline, potential sheltered bay/harbor points, and elevation drop-off.
- **Land Suitability & Resources:** Arable farmland bands, timber, stone/ore hills, floodplain risk, defensible high ground (acropolis/keep candidates).
- **External Approach Vectors:** 2–5 regional trade roads / sea lanes entering from map edges along low-slope corridors.

### Layer 2: Macro Demographics, Culture Overlays & Regional Context (`src/sim/demographics.js`, `src/sim/region.js`)
Driven by external **Era Profiles** (`data/eras/<era>.js`) and lean **Culture Overlays** (`data/cultures/<era>.js`):
- **Culture Overlays:** Each culture overrides layout geometry (`roman_castrum_grid`, `hippodamian_grid`, `citadel_bazaar_radial`, `river_processional_axis`, `organic_contour_oppidum`), urban density, civic/security/housing terminology, building modifiers/replacements, disabled structures, and regional naming pools—without duplicating the base era profile.
- **Settlement Age & Founding Era:** Controls intra-era maturity (`young` colony vs. `established` vs. `ancient` roots) and records `foundingEraId` on the manifest. Once multiple eras exist (Phase 6), selecting an earlier Founding Era for a later Target Era automatically runs the continuity pipeline forward from the founding era to the target era.
- **Regional Trade & Inter-Settlement Relations (`src/sim/region.js`):** Derives grounded **Exports** and **Imports** from terrain surpluses, craft industries, and urban scale deficits, plus **3–5 Regional Neighbors** (with compass bearings, route types `land_road` / `river_route` / `sea_lane`, travel days, local or foreign Classical cultures, diplomatic stances, traded goods, and TTRPG hooks). Phase 2 anchors external trade highways, river traffic, and harbor sea lanes directly to these neighbor bearings.
- **Support Value (SV) System:** Each business/occupation/institution defines a base `supportValue` (e.g., in Medieval Europe: 1 baker per ~800 people, 1 shoemaker per ~150, 1 tavern per ~400, 1 blacksmith per ~1,500, 1 physician per ~4,000), plus minimum population threshold and terrain/role multipliers (e.g., `seashore` boosts shipwrights, rope-makers, fishmongers, customs houses; `desert` boosts caravanserais, cisterns/aqueducts, oasis irrigation).
- **Security & Law Enforcement:** Era-appropriate ratios and structures:
  - *Classical:* urban cohort / vigiles / garrison + magistrate.
  - *Medieval:* town watch (~1 per 150 residents), bailiff/captain, militia levy, watchtowers/gatehouses.
  - *Modern (future):* police precincts (~1 per 300–450), fire stations, courthouses.
- **Fortifications & Defenses:** Scaled by population, era, terrain, and role (none → earthwork/palisade → stone curtain wall + gatehouses → inner keep/citadel → concentric/star fort → obsolete/dismantled historic wall ring in modern era).
- **Civic, Religious & Infrastructure Facilities:** Temples/churches/cathedrals, forums/market squares, wells/aqueducts/sewers, granaries, baths, schools/universities, hospitals/infirmaries, cemeteries (outside walls in Classical/Medieval rules!).
- **Workforce & Household Balance:** Ensures total jobs across businesses, civic roles, laborers, servants, and dependents reconcile cleanly with total population and era-typical household sizes & age pyramids.

### Layer 3: Spatial Map Layout & Naming (`src/sim/layout.js`, `src/sim/naming.js`)
Turns the macro building inventory + geography into a believable 2D urban plan:
- **Urban Core & Anchor Placement:** Places key anchors first using suitability scoring:
  - Citadel / Keep / Acropolis → defensible high ground.
  - Forum / Market Square → flat central nexus of trade road approaches.
  - Harbor / Docks → sheltered coast or calm riverbend.
  - Bridges / Fords → narrow river crossing aligned with approach roads.
- **Fortification Envelope (when era/size warrants):** Builds defensive perimeter around the core following terrain contours, placing gates where approach roads intersect the wall.
- **Road Network Generation:**
  - *Classical:* Planned orthogonal *cardo*/*decumanus* grid inside core with organic sprawl outside gates.
  - *Medieval:* Organic radial arterial roads from market/keep to gates + winding secondary lanes following contours + narrow alleys.
  - *Later Eras:* Planned avenues/boulevards, rail corridors, ring roads along demolished walls, suburban grids.
- **District Zoning:** Partitions urban blocks into coherent districts (Old Quarter, Harbor/Docks, Market, Craftsmen/Guild Quarter, Noble/Patrician Hill, Slums/Shantytown, Extramural Suburbs/Farms) based on elevation, water proximity, road centrality, and wall enclosure.
- **Parcel Subdivision & Building Assignment:** Subdivides city blocks into realistic building footprints (narrow deep burgage plots in medieval towns, insulae/domus in classical towns, etc.) and places buildings from Layer 2 using spatial affinity rules:
  - Mills, tanneries, dyers → riverfront / downstream / downwind.
  - Inns, stables → near gates, bridges, and main market.
  - Smiths, bakers → distributed near residential demand (fire-risk spacing where applicable).
  - Noble villas/manors → high ground, low-noise districts, larger lots.
  - Housing → fills remaining residential & mixed-use upper-floor capacity to match population.
- **Contextual Naming:**
  - **Streets** are named from actual map features: destination (*Northgate Road*), dominant trade (*Tanner's Lane*), landmark (*St. Jude's Way*), terrain (*Riverbend Street*, *Highridge Walk*), or historic figures.
  - **Buildings** (inns, shops, landmarks) derive names from owners, nearby features, or era-appropriate motifs.

### Layer 4: Population & Social Graph (`src/sim/population.js`)
Populates the settlement with believable residents:
- **Household Generation:** Creates families (nuclear, extended, apprentices/servants living in-house for pre-modern eras) matching era fertility, mortality, and marriage norms, then assigns each household to a residential or mixed-use building.
- **Employment Binding:** Links working-age adults to concrete workplaces generated in Layer 3 (shop owners live above/behind their shop in pre-modern eras; laborers and guards live in affordable quarters).
- **Social Relationships (Small-World Graph):**
  - Strong ties: family (parents, children, siblings, spouses), household apprentices/servants.
  - Medium ties: coworkers / guild peers, immediate street neighbors, local tavern regulars.
  - Weak / Story ties: debtors/creditors, rivals, faction members, romantic interests.
- **Deterministic Lazy Hydration (Scaling Strategy):**
  - Below `EAGER_POP_THRESHOLD` (e.g., `5,000` residents): generate the full citizen roster and social graph immediately.
  - Above `EAGER_POP_THRESHOLD`: eagerly generate macro stats, key institutions, civic/guard leadership, faction leaders, and notable NPCs (~2–5% of population). Every remaining district and block stores a deterministic sub-seed + demographic summary so clicking any street or building generates its exact residents, jobs, and local relationships instantaneously and reproducibly.

### Layer 5: Historical Continuity Engine (`src/sim/continuity.js`)
Enables representing the **same settlement** at multiple points in time:

```text
WorldSite (immutable terrain + seed)
 └── Timeline
      ├── Snapshot[0]: Classical (e.g., Year 120, Pop ~3,000)
      │     └── Exports Persistent Anchors: roads, forum, bridge, aqueduct, temple, walls, surnames
      ├── Snapshot[1]: Medieval (e.g., Year 1180, Pop ~6,500)
      │     └── Inherits terrain + anchors: old forum becomes market square (or ruins),
      │         ancient walls partially reused/expanded, new cathedral built near old temple site,
      │         organic sprawl grows over old outer fields, some classical families/place-names survive
      └── Snapshot[2+]: Early Modern → Industrial → Modern (future eras)
            └── Medieval walls dismantled into ring boulevard, castle becomes museum/ruin,
                rail/factories added along river edge, suburbs expand outward
```

**Data Model Rules to Support Continuity from Day 1:**
- Every entity (`road`, `wallSegment`, `landmark`, `district`, `building`, `familyLineage`) carries:
  - `id`: stable deterministic identifier
  - `originEra`: era when it was first created
  - `status`: `active` | `repurposed` | `ruined` | `demolished_trace`
  - `history[]`: brief structured events (e.g., `[{ era: "classical", event: "Built as Temple of Mars" }, { era: "medieval", event: "Foundation reused for St. Michael's Abbey" }]`).
- Keeping `Geography`, `UrbanSkeleton`, and `EraSnapshot` cleanly separated means adding future eras won't break existing saves or require rewriting earlier generators.

---

## 4. Era Profile Data Schema (`data/eras/*.json`)

Each time period is defined by a human-editable JSON file (starting with `classical.json` and `medieval.json`):

```json
{
  "id": "medieval",
  "name": "High/Late Medieval",
  "order": 2,
  "demographics": {
    "avgHouseholdSize": 4.8,
    "ageDistribution": { "child": 0.34, "adult": 0.56, "elder": 0.10 },
    "guardRatio": { "perCapita": 150, "min": 2, "title": "Town Watch" },
    "socialClasses": [
      { "id": "noble", "share": 0.02 },
      { "id": "merchant_guild", "share": 0.13 },
      { "id": "artisan", "share": 0.25 },
      { "id": "laborer", "share": 0.50 },
      { "id": "destitute", "share": 0.10 }
    ]
  },
  "fortifications": {
    "tiers": [
      { "maxPop": 600, "type": "none_or_watchtower" },
      { "maxPop": 2000, "type": "palisade_and_ditch" },
      { "maxPop": 15000, "type": "stone_curtain_wall" },
      { "maxPop": 999999, "type": "double_wall_and_citadel" }
    ]
  },
  "layoutStyle": {
    "roadPattern": "organic_radial",
    "mixedUseResidential": true,
    "cemeteriesExtramural": true
  },
  "buildings": [
    {
      "id": "bakery",
      "name": "Bakery",
      "category": "food",
      "supportValue": 800,
      "minPop": 300,
      "workers": [2, 5],
      "zones": ["market", "residential", "artisan"],
      "terrainModifiers": {}
    }
  ],
  "naming": {
    "culturePack": "western_medieval_default"
  }
}
```

---

## 5. Browser UI & Offline Persistence Plan

### Map Renderer (`src/ui/mapRenderer.js`)
- **HTML5 Canvas (2D)** with pan/zoom, hit-testing (spatial index / quadtree for fast hover & click on streets, buildings, and districts), and crisp **SVG export** (or high-DPI PNG export) for printing/VTT use (Foundry, Roll20, Owlbear Rodeo).
- Toggleable map layers: Terrain/Contours, Water, Districts, Walls/Defenses, Roads & Street Labels, Buildings (color-coded by purpose), Notable Locations.

### Interactive Inspector & Search (`src/ui/inspector.js`)
- **Left Panel:** Generator controls (Era, Population, Terrain checkboxes, Seed, "Generate" button, Era Timeline switcher).
- **Center Canvas:** Interactive pan-and-zoom map.
- **Right Inspector:** Context-sensitive drill-down:
  - *City Overview:* Census summary, guard/defense breakdown, economic summary, district list.
  - *District View:* Character, socio-economic tier, notable landmarks, street list.
  - *Building View:* Purpose, architectural notes, historical origin, staff/workers, residents.
  - *Person View:* Age, occupation, workplace link, home link, family tree links, friends/rivals, brief traits/hooks.
- **Global Search / Filter:** Instant lookup by person name, occupation, building type, street name, or district.

### Offline Storage & Export (`src/ui/storage.js`)
- Save/load complete city timelines as `.json` files (portable across computers).
- Auto-save recent cities locally via `IndexedDB` (with `localStorage` fallback for lightweight settings).
- Export GM-ready summaries as Markdown (Obsidian-friendly) and map images (PNG/SVG).

### On-Demand Tactical Building & Landmark Floorplans (`src/sim/interior.js`, Phase 5)
- Lazily generated from `rng.fork('interior:' + building.id)` using the building's exact footprint dimensions (`width × depth`), `shape`, `typeId`, `cultureId`, street-facing `angle`, and Phase 4 occupant/staff counts.
- Supports **multi-story buildings** (*Insulae*, *Tabernae* with upper living lofts, multi-floor *Inns* with cellars, *Gatehouses* with guardrooms & battlements, *Towers*) aligned on shared stairwells and load-bearing walls with floor-switcher tabs (`Cellar` / `Ground` / `2F+` / `Roof`).
- Renders crisp architectural cut walls, doors, columns, stairs, simple fixtures, a toggleable **5-ft / 1.5 m combat grid**, and 1-click VTT-ready PNG/SVG export.
