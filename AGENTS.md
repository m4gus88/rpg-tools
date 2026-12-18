# Antigravity Project Context — TTRPG City Generator (`rpg-tools`)

This file is automatically loaded by Antigravity on any machine that opens this workspace. Read [docs/STATUS.md](docs/STATUS.md) at the start of every session for current progress, active tasks, and recent decisions.

---

## Project Vision

A **fully offline, browser-based TTRPG City Generator** focused on **believability** and **historical continuity**.

Given inputs like **time period**, **approximate population**, and **geographic features** (mountains, hills, desert, river, lake, seashore, etc.), the generator produces:
1. A realistic, terrain-aware **city map** with districts, fortifications, named streets, landmarks, and purpose-built structures.
2. A believable **economy & civic structure** (appropriate guard/police force, defenses, trades, shops, markets, institutions, and housing density for the era and population).
3. A populated **social world** where citizens have homes, workplaces, families, friends, neighbors, and relationships.
4. **Historical continuity across eras**: starting with **Classical** and/or **Medieval** foundations and progressing forward through history so the *same* settlement can be viewed across different time periods (retaining geography, ancient road spines, former wall rings, historic landmarks, ruins, and family lineages).

---

## Tech Stack & Hard Constraints

- **Frontend:** Vanilla HTML5, CSS3, and modern JavaScript (ES Modules, `.js`), plus `.json` data files.
- **Fully Offline:** Zero external API calls, zero CDN links, zero required cloud services. Everything must run locally in a standard browser (via a lightweight local static server or bundled local files) with local JSON save/load and optional IndexedDB/LocalStorage persistence.
- **No Heavy Build Chain (Default):** Prefer zero-build vanilla ES Modules unless a specific technical bottleneck justifies introducing a lightweight bundler later (record any change in `docs/STATUS.md`).
- **Deterministic Generation:** All procedural generation must use a seeded PRNG (never `Math.random()` inside generation logic) so any city, era snapshot, or lazily generated block reproduces identically from its seed and inputs.

---

## Architecture Principles & Invariants

1. **Strict Separation of Concerns:**
   - `data/` — Pure JSON era profiles, demographic tables, naming corpora, architectural/defense rules.
   - `src/core/` — Seeded PRNG, geometry/math utilities, event/state helpers.
   - `src/sim/` — Headless simulation modules (terrain, demographics/economy, spatial layout, population/social graph, era evolution). Must have **zero DOM dependencies** so they can be tested and reused cleanly.
   - `src/ui/` — Map renderer (Canvas/SVG), inspector panels, search/filter controls, save/export UI.
2. **Design for Continuity from Day One:**
   - Separate **Immutable Geography** (heightmap, water, coast, resources), **Persistent Urban Skeleton** (historic roads, crossings, wall footprints, enduring landmarks), and **Era Snapshots** (active buildings, demographics, population for a given period).
   - Never hardcode a single era's assumptions (e.g., "every city has a stone wall and a blacksmith") into core layout or population engines—drive them from era profile JSONs.
3. **Believability First:**
   - Every ratio (guards per capita, shops per capita, household size, fortification tier) must come from explicit, inspectable, historically grounded rules in era profiles—not arbitrary uniform randomness.
   - Spatial placement must obey real-world logic (harbors on sheltered coasts, bridges at narrow crossings, smelly/water-heavy trades like tanneries/mills near water and downwind, keeps/citadels on high ground, markets at major road junctions).
4. **Scale via Deterministic Lazy Hydration:**
   - Small/medium settlements (up to ~5,000–10,000 people) can generate every building and person eagerly.
   - Larger cities must generate macro structures (districts, major roads, institutions, economy, notable NPCs) eagerly, and deterministically hydrate individual houses, minor citizens, and local social edges on demand by district/block seed.

---

## Key Documentation

- [README.md](README.md) — Project overview and local run instructions.
- [docs/DESIGN.md](docs/DESIGN.md) — Full architectural design, pipeline specs, continuity model, and data schemas.
- [docs/ROADMAP.md](docs/ROADMAP.md) — Phased implementation plan and definitions of done.
- [docs/STATUS.md](docs/STATUS.md) — **Living handoff doc**: current milestone, completed work, key decisions, open questions, and exact next steps.

---

## Multi-Computer Session Protocol

Because this project is developed across multiple computers using separate Antigravity instances:

1. **At session start:** Read `docs/STATUS.md` (and `docs/DESIGN.md` / `docs/ROADMAP.md` as needed) before proposing changes or writing code.
2. **During work:** Record significant architectural or design choices in `docs/STATUS.md` under *Decisions Log* (and update `docs/DESIGN.md` if the architecture evolves).
3. **Before ending a session:** Update `docs/STATUS.md` with:
   - What was completed
   - Current state of the repo / any half-finished work
   - Exact recommended next step(s) for the next machine/session
4. **Portability:** Keep paths relative, avoid OS-specific assumptions, and ensure the app works identically on any computer without manual environment setup.
