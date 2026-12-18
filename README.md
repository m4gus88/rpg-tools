# TTRPG City Generator (`rpg-tools`)

A fully offline, browser-based procedural city generator for tabletop RPGs focused on **historical believability** and **multi-era continuity**.

## Features (Planned)

- **Configurable Inputs:** Time period, approximate population, terrain and geographic features (mountains, hills, desert, river, lake, seashore, etc.), and deterministic seed.
- **Believable Simulation:** Era-accurate ratios for guards/police, fortifications, civic institutions, trades, shops, taverns, housing, and regional resource industries.
- **Terrain-Aware City Maps:** Organic road networks, walls and defenses, districts, plazas, named streets, landmarks, and zoned building footprints.
- **Living Population:** Citizens with homes, jobs linked to actual buildings, families, friends, coworkers, and neighbors—with deterministic lazy generation to support large cities smoothly.
- **Historical Continuity:** Start from Classical or Medieval roots and evolve the *same* settlement forward through later eras, preserving geography, ancient road spines, wall rings, landmarks, ruins, and local history.
- **100% Offline:** Runs locally in the browser using HTML, CSS, vanilla JS (ES Modules), and JSON data files, with offline JSON save/load and map/note export.

## Documentation

- [AGENTS.md](AGENTS.md) — Automatic context & rules for Antigravity instances across computers.
- [docs/DESIGN.md](docs/DESIGN.md) — Detailed architecture, simulation pipeline, continuity model, and data schemas.
- [docs/ROADMAP.md](docs/ROADMAP.md) — Phased implementation roadmap and milestones.
- [docs/STATUS.md](docs/STATUS.md) — Current progress, decisions log, open questions, and session handoff notes.

## Planned Directory Layout

```text
rpg-tools/
├── AGENTS.md           # Auto-loaded Antigravity context & rules
├── README.md           # Project overview
├── docs/
│   ├── DESIGN.md       # System design & architecture
│   ├── ROADMAP.md      # Phased development plan
│   └── STATUS.md       # Living progress & multi-PC handoff log
├── data/               # Era profiles, demographic tables, naming corpora (JSON)
├── src/
│   ├── core/           # Seeded PRNG, geometry, utilities
│   ├── sim/            # Headless generation & historical continuity engines
│   └── ui/             # Map renderer, inspector, search, offline export
├── styles/             # CSS stylesheets
└── index.html          # Browser entry point
```

## Syncing Across Computers

Sync this repository via Git (recommended) or cloud drive. Any Antigravity instance opened in this folder will automatically read `AGENTS.md` and pick up current state from `docs/STATUS.md`.
