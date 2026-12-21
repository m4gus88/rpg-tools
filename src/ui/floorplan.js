/**
 * Phase 5C Tactical Floorplan Renderer & VTT Exporter (Canvas + Zero-DOM Vector SVG).
 * Honors active Map Theme (Clean / Parchment / Blueprint), 5-ft / 1.5 m combat grid,
 * architectural wall thickness, door swings, stair treads, furniture/cover props,
 * and Phase 4 occupant tokens.
 */
(function (CityGen) {
  'use strict';

  function escXml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function getFloorplanPalette(themeId) {
    if (themeId === 'blueprint') {
      return {
        bg: '#0d223b',
        floor: '#153761',
        floorAlt: '#194170',
        openAir: '#102b4d',
        cellar: '#0f2847',
        wall: '#e0f2fe',
        wallInner: '#93c5fd',
        grid: 'rgba(147, 197, 253, 0.24)',
        doorFill: '#0d223b',
        doorStroke: '#fde047',
        secretStroke: '#f472b6',
        propFill: 'rgba(186, 230, 253, 0.24)',
        propStroke: '#bae6fd',
        hearthFill: 'rgba(251, 146, 60, 0.35)',
        poolFill: 'rgba(56, 189, 248, 0.35)',
        text: '#e0f2fe',
        textHalo: 'rgba(13, 34, 59, 0.9)',
        tokenFill: '#fde047',
        tokenText: '#0d223b',
        tokenCrim: '#f87171',
        yardGrass: '#11304a',
        yardEarth: '#0f2944',
        yardCobble: '#143356',
        yardFlagstone: '#16385e',
        yardSand: '#122d4c',
        yardAsphalt: '#0b1e34',
        yardConcrete: '#173a62',
        yardLawn: '#11344d',
        streetFill: '#0b1e34',
        streetAsphalt: '#09182b',
        streetStroke: '#60a5fa',
        streetLine: '#fde047',
        treeFill: 'rgba(52, 211, 153, 0.28)',
        treeStroke: '#6ee7b7',
        gardenFill: 'rgba(52, 211, 153, 0.20)',
        fenceStroke: '#93c5fd',
        earthCutFill: '#081729',
        fontFamily: '"Cascadia Code", "Consolas", monospace'
      };
    }
    if (themeId === 'parchment') {
      return {
        bg: '#d9c8a5',
        floor: '#efe2c6',
        floorAlt: '#e7d6b4',
        openAir: '#ded5bd',
        cellar: '#d8c7a6',
        wall: '#3b2819',
        wallInner: '#593d27',
        grid: 'rgba(92, 64, 38, 0.22)',
        doorFill: '#efe2c6',
        doorStroke: '#8b2e16',
        secretStroke: '#9f1239',
        propFill: '#c9ae82',
        propStroke: '#593d27',
        hearthFill: '#c96f43',
        poolFill: '#9cb5ad',
        text: '#3b2819',
        textHalo: 'rgba(239, 226, 198, 0.92)',
        tokenFill: '#8b2e16',
        tokenText: '#f7ebd2',
        tokenCrim: '#991b1b',
        yardGrass: '#cfc9a3',
        yardEarth: '#d6c39d',
        yardCobble: '#d4c6a8',
        yardFlagstone: '#ddd1b5',
        yardSand: '#decba3',
        yardAsphalt: '#b8a88d',
        yardConcrete: '#dfd4bb',
        yardLawn: '#c5c79c',
        streetFill: '#c4b18e',
        streetAsphalt: '#a9977c',
        streetStroke: '#6e5237',
        streetLine: '#f5e7c1',
        treeFill: '#9cae83',
        treeStroke: '#4c5c38',
        gardenFill: '#b5bf94',
        fenceStroke: '#593d27',
        earthCutFill: '#b49e79',
        fontFamily: 'Georgia, "Palatino Linotype", serif'
      };
    }
    return {
      bg: '#e7e5dd',
      floor: '#faf8f3',
      floorAlt: '#f2eee4',
      openAir: '#e8eee3',
      cellar: '#e9e6de',
      wall: '#1e293b',
      wallInner: '#475569',
      grid: 'rgba(71, 85, 105, 0.19)',
      doorFill: '#faf8f3',
      doorStroke: '#9a3412',
      secretStroke: '#be123c',
      propFill: '#d6cbb8',
      propStroke: '#5c5346',
      hearthFill: '#df8c63',
      poolFill: '#a8d1e4',
      text: '#1e293b',
      textHalo: 'rgba(255, 255, 255, 0.92)',
      tokenFill: '#9a3412',
      tokenText: '#ffffff',
      tokenCrim: '#b91c1c',
      yardGrass: '#dde8d5',
      yardEarth: '#e5dfd1',
      yardCobble: '#e2e0da',
      yardFlagstone: '#eae8e2',
      yardSand: '#ece2cb',
      yardAsphalt: '#c5cbd3',
      yardConcrete: '#e2e5ea',
      yardLawn: '#d2e5c7',
      streetFill: '#cfd3d8',
      streetAsphalt: '#64748b',
      streetStroke: '#64748b',
      streetLine: '#fbbf24',
      treeFill: '#9ec496',
      treeStroke: '#3f6212',
      gardenFill: '#bdd8ad',
      fenceStroke: '#57534e',
      earthCutFill: '#c7c1b5',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    };
  }

  const PROP_TACTICAL_NOTES = {
    table: { kind: 'Furniture · Half Cover', note: 'Sturdy timber table; can be overturned for half cover (+2 AC) or climbed.' },
    bench: { kind: 'Seating · Difficult Terrain', note: 'Long wooden bench; easy to vault or kick aside during a scuffle.' },
    counter: { kind: 'Service Counter · Half Cover', note: 'Solid shop or taproom counter providing half cover and concealing items underneath.' },
    desk: { kind: 'Office Desk · Half Cover', note: 'Contains wax tablets, ink, ledgers, or correspondence of local interest.' },
    hearth: { kind: 'Open Fire · Hazard', note: 'Live coals, embers, or forge fire; pushing a foe into it deals fire damage.' },
    anvil: { kind: 'Heavy Iron · Half Cover', note: 'Solid wrought-iron anvil bolted to an oak block; immovable cover and heavy improvised tools nearby.' },
    bed: { kind: 'Bedding · Difficult Terrain', note: 'Timber bedframe or straw pallet; small personal belongings often tucked beneath.' },
    chest: { kind: 'Container · Locked?', note: 'Iron-banded strongbox or wardrobe chest; likely locked if belonging to a wealthy household.' },
    barrels: { kind: 'Casks & Amphorae · Cover', note: 'Heavy clay amphorae or wooden casks of wine, olive oil, ale, or salted fish.' },
    crates: { kind: 'Cargo & Supplies · Half Cover', note: 'Stacked trade crates and grain sacks offering cover and climbable vantage.' },
    pillar: { kind: 'Structural Column · 3/4 Cover', note: 'Load-bearing stone or masonry column providing three-quarters cover.' },
    altar: { kind: 'Sacred Feature · Cover', note: 'Consecrated cult altar, statue plinth, or fire-bowl; desecrating it provokes immediate outcry.' },
    dais: { kind: 'Elevated Platform', note: 'Raised stone or timber dais granting slight high ground for speakers or magistrates.' },
    pool: { kind: 'Water Basin · Difficult Terrain', note: 'Shallow tiled rainwater impluvium or bath pool; slippery flagstones along the rim.' },
    bookshelf: { kind: 'Archives · Half Cover', note: 'Pigeonhole shelves packed with papyrus scrolls, deeds, or civic tax rolls.' },
    weapon_rack: { kind: 'Armory Rack', note: 'Holds spears, short swords, shields, or cudgels ready for quick grabs.' },
    stairs_up: { kind: 'Vertical Access', note: 'Stairway leading up to the next story above (aligned directly with the upper landing).' },
    stairs_down: { kind: 'Vertical Access', note: 'Stairway descending to the level below (aligned directly with the lower landing).' },
    vat: { kind: 'Industrial Vat · Hazard / Cover', note: 'Sunken masonry or timber vat filled with tanning liquor, dye, brine, or fermenting garum — pungent and slippery.' },
    loom: { kind: 'Craft Frame · Half Cover', note: 'Tall vertical timber loom weighted with clay loomweights; obscures sightlines and can be toppled.' },
    press: { kind: 'Heavy Mechanism · Half Cover', note: 'Massive weighted oak beam press used to crush olives or grapes into stone settling basins.' },
    millstone: { kind: 'Heavy Stone · Half Cover', note: 'Paired volcanic-stone grinding mill or potter\'s kick-wheel bolted to the floor.' },
    exam_table: { kind: 'Medical Bench · Half Cover', note: 'Timber examination & surgical table with bronze probes, linen bandages, and herbal salves nearby.' },
    slipway: { kind: 'Timber Cradle · Difficult Terrain', note: 'Sloped heavy oak keel-blocks holding a ship hull under construction or repair.' },
    tree: { kind: 'Foliage · 3/4 Cover & Climbable', note: 'Mature shade tree offering three-quarters cover behind the trunk and climbable branches reaching upper windows.' },
    garden_bed: { kind: 'Tilled Plot · Difficult Terrain', note: 'Raised herb, vegetable, or ornamental beds; soft soil leaves clear footprints.' },
    well: { kind: 'Stone Well · Half Cover & Hazard', note: 'Waist-high stone coping providing half cover; deep shaft drops 20–40 ft to groundwater.' },
    wagon: { kind: 'Vehicle · 3/4 Cover', note: 'Heavy spoked wooden cart or merchant wagon; can be crawled beneath, vaulted, or rolled down-slope.' },
    hitching_post: { kind: 'Timber Rail & Trough · Half Cover', note: 'Stout hitching rail and filled water trough; mounts may be tied here during daytime.' },
    woodpile: { kind: 'Stacked Timber · Half Cover', note: 'Head-high cord of split firewood or beams; climbable onto nearby eaves or easily set alight.' },
    outhouse: { kind: 'Outbuilding · Full Cover', note: 'Narrow timber privy shack with latched door; useful hiding spot or noisy trap.' },
    drying_rack: { kind: 'Timber Frame · Concealment', note: 'Tall wooden frame draped with drying hides or dyed cloth; lightly obscures sightlines.' },
    charcoal_pile: { kind: 'Loose Mound · Difficult Terrain', note: 'Blackened heap of charcoal and slag; kicks up blinding soot clouds if disturbed.' },
    training_dummy: { kind: 'Practice Yard · Half Cover', note: 'Battered oak pell post and straw archery butt bristling with practice arrows.' },
    stable_shed: { kind: 'Roofed Outbuilding · Full Cover', note: 'Open-sided timber lean-to or stable shelter with low pitched roof easily climbed to reach 2F.' },
    grave_stones: { kind: 'Sanctuary Markers · Half Cover', note: 'Weathered carved tombstones and family crypt slabs offering low cover along the churchyard.' },
    crane: { kind: 'Heavy Winch · Cover & Mechanism', note: 'Swiveling timber loading crane and rope capstan capable of hoisting heavy cargo or crates.' },
    bulkhead: { kind: 'Exterior Cellar Entry · Locked?', note: 'Sloped double oak cellar doors opening directly into the subterranean level (-1); often padlocked.' },
    coop_pen: { kind: 'Enclosure · Noisy Obstacle', note: 'Wattle pen holding chickens, geese, or pigs—disturbing it raises an immediate racket!' },
    sentry_box: { kind: 'Guard Shelter · 3/4 Cover', note: 'Narrow watchman or automated security booth overlooking the main street entrance.' },
    laundry_line: { kind: 'Hanging Cloth · Obscures Vision', note: 'Criss-crossing ropes of drying linens that block clear line of sight across the yard.' },
    elevator: { kind: 'Vertical Lift · Keycard?', note: 'High-speed elevator shaft linking basement, lobby, upper levels, and roof. Power cut traps occupants inside.' },
    server_rack: { kind: 'Network Hardware · 3/4 Cover', note: 'Heavy steel server cabinet humming with cooling fans; holds corporate files, CCTV backups, or financial records.' },
    cubicle: { kind: 'Office Workstations · Half Cover', note: 'Cluster of partitioned desks, monitors, and rolling chairs providing waist-high cover across an open floor.' },
    car: { kind: 'Motor Vehicle · 3/4 Cover', note: 'Parked sedan, SUV, or patrol cruiser; engine block provides solid cover, windows shatter easily.' },
    truck: { kind: 'Heavy Vehicle · Full Cover', note: 'Delivery box truck, ambulance, or fire apparatus offering full cover and climbable roof height.' },
    dumpster: { kind: 'Steel Container · 3/4 Cover', note: 'Heavy hinged steel commercial dumpster in the service alley — classic hiding spot or improvised step-up.' },
    hvac: { kind: 'Mechanical Plant · 3/4 Cover', note: 'Noisy rooftop or yard HVAC chiller and backup diesel generator; masks quiet movement nearby.' },
    helipad: { kind: 'Landing Pad · Open Air', note: 'Reinforced concrete helipad marked with painted landing circle (H) and perimeter safety lights.' },
    smokestack: { kind: 'Masonry Flue · Full Cover', note: 'Thick red-brick factory chimney base radiating furnace warmth and soot across the yard.' },
    gas_lamp: { kind: 'Streetlight · Bright Light', note: 'Cast-iron gas or electric lamp post casting a 20-ft radius of bright illumination at night.' },
    bike_rack: { kind: 'Street Furniture · Difficult Terrain', note: 'Bolted steel bicycle hoops and concrete planters along the front sidewalk.' },
    patio_pool: { kind: 'Backyard Deck & Pool · Difficult Terrain', note: 'Paved concrete patio surrounding an in-ground swimming pool (4–8 ft deep water hazard).' },
    market_stall: { kind: 'Market Booth · Half Cover', note: 'Timber vendor stall with striped cloth awning loaded with wares, produce, or crafts — easily overturned for cover.' },
    market_pitch: { kind: 'Open Vendor Pitch', note: 'Marked cobble market pitch with corner post sockets reserved for market-day carts, awnings, and pop-up stalls.' },
    fountain_monument: { kind: 'Civic Centerpiece · 3/4 Cover', note: 'Stone fountain basin, statue plinth, or market cross anchoring the plaza — provides sturdy cover and high vantage.' },
    portcullis: { kind: 'Fortified Gate · Heavy Barrier', note: 'Counterweighted iron-shod timber portcullis controlled from the gatehouse winch chamber above.' },
    battlement: { kind: 'Crenellated Parapet · 3/4 Cover', note: 'Stone merlons, embrasures, and firing step granting three-quarters cover to defenders along the wall-walk.' },
    boat: { kind: 'Moored Vessel · Cover & Transport', note: 'Tied merchant boat, river barge, or harbor tug bobbing alongside the pier — gangplank leads aboard.' }
  };

  const DOOR_TACTICAL_NOTES = {
    main: { label: 'Main Street Entrance', note: 'Heavy reinforced street door with crossbar or lock after curfew.' },
    wood: { label: 'Timber Interior Door', note: 'Standard hinged wooden door with simple latch.' },
    arch: { label: 'Open Archway', note: 'Unobstructed colonnaded or arched passage with clear sightlines.' },
    bars: { label: 'Iron-Barred Gate / Cell Door', note: 'Heavy iron grillwork or locked vault gate; permits sightlines and speech through the bars.' },
    secret: { label: 'Hidden Secret Door', note: 'Concealed panel or false wine-rack latch — requires keen perception to spot!' }
  };

  function describeProp(prop) {
    const info = PROP_TACTICAL_NOTES[prop.type] || { kind: 'Interior Feature', note: 'Everyday architectural furnishing.' };
    return {
      label: prop.label || prop.type,
      kind: info.kind,
      note: info.note
    };
  }

  function describeDoor(door) {
    const info = DOOR_TACTICAL_NOTES[door.kind] || DOOR_TACTICAL_NOTES.wood;
    return { label: info.label, note: info.note };
  }

  function roomFillFor(room, floor, pal) {
    if (room.isOpenAir || room.kind === 'courtyard') return pal.openAir;
    if (floor.level < 0) return pal.cellar;
    if (['hall', 'sanctuary', 'bath'].includes(room.kind)) return pal.floor;
    return pal.floorAlt;
  }

  function yardFillFor(surface, pal) {
    if (surface === 'grass_garden') return pal.yardGrass;
    if (surface === 'suburban_lawn') return pal.yardLawn || pal.yardGrass;
    if (surface === 'asphalt_lot') return pal.yardAsphalt || pal.streetFill;
    if (surface === 'concrete_plaza') return pal.yardConcrete || pal.yardFlagstone;
    if (surface === 'cobbles') return pal.yardCobble;
    if (surface === 'flagstones') return pal.yardFlagstone;
    if (surface === 'sand_gravel') return pal.yardSand;
    return pal.yardEarth;
  }

  function drawYardPropCanvas(ctx, prop, cellPx, pal) {
    const px = prop.x * cellPx;
    const py = prop.y * cellPx;
    const pw = prop.w * cellPx;
    const ph = prop.h * cellPx;
    ctx.save();
    if (prop.type === 'tree') {
      const cx = px + pw * 0.5;
      const cy = py + ph * 0.5;
      const r = Math.min(pw, ph) * 0.46;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = pal.treeFill;
      ctx.fill();
      ctx.strokeStyle = pal.treeStroke;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(2.5, r * 0.18), 0, Math.PI * 2);
      ctx.fillStyle = pal.propStroke;
      ctx.fill();
    } else if (prop.type === 'garden_bed') {
      ctx.fillStyle = pal.gardenFill;
      ctx.strokeStyle = pal.treeStroke;
      ctx.lineWidth = 1.3;
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeRect(px, py, pw, ph);
      ctx.strokeStyle = pal.treeStroke;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      for (let ry = py + Math.max(5, ph * 0.25); ry < py + ph - 3; ry += Math.max(5, ph * 0.25)) {
        ctx.moveTo(px + 3, ry);
        ctx.lineTo(px + pw - 3, ry);
      }
      ctx.stroke();
    } else if (prop.type === 'well') {
      const cx = px + pw * 0.5;
      const cy = py + ph * 0.5;
      const r = Math.min(pw, ph) * 0.44;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = pal.propFill;
      ctx.fill();
      ctx.strokeStyle = pal.wallInner;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.58, 0, Math.PI * 2);
      ctx.fillStyle = pal.poolFill;
      ctx.fill();
      ctx.strokeStyle = pal.propStroke;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.9, cy);
      ctx.lineTo(cx + r * 0.9, cy);
      ctx.stroke();
    } else if (prop.type === 'wagon') {
      ctx.fillStyle = pal.propFill;
      ctx.strokeStyle = pal.propStroke;
      ctx.lineWidth = 1.5;
      ctx.fillRect(px + pw * 0.1, py + ph * 0.14, pw * 0.72, ph * 0.72);
      ctx.strokeRect(px + pw * 0.1, py + ph * 0.14, pw * 0.72, ph * 0.72);
      // Wheels & shafts
      ctx.fillStyle = pal.wall;
      const ww = Math.max(3, pw * 0.14);
      const wh = Math.max(2, ph * 0.12);
      ctx.fillRect(px + pw * 0.18, py + ph * 0.04, ww, wh);
      ctx.fillRect(px + pw * 0.6, py + ph * 0.04, ww, wh);
      ctx.fillRect(px + pw * 0.18, py + ph * 0.84, ww, wh);
      ctx.fillRect(px + pw * 0.6, py + ph * 0.84, ww, wh);
      ctx.beginPath();
      ctx.moveTo(px + pw * 0.82, py + ph * 0.35);
      ctx.lineTo(px + pw, py + ph * 0.35);
      ctx.moveTo(px + pw * 0.82, py + ph * 0.65);
      ctx.lineTo(px + pw, py + ph * 0.65);
      ctx.stroke();
    } else if (prop.type === 'hitching_post') {
      ctx.fillStyle = pal.poolFill;
      ctx.strokeStyle = pal.propStroke;
      ctx.lineWidth = 1.3;
      ctx.fillRect(px, py + ph * 0.18, pw * 0.52, ph * 0.64);
      ctx.strokeRect(px, py + ph * 0.18, pw * 0.52, ph * 0.64);
      ctx.beginPath();
      ctx.moveTo(px + pw * 0.58, py + ph * 0.5);
      ctx.lineTo(px + pw, py + ph * 0.5);
      ctx.strokeStyle = pal.wall;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    } else if (prop.type === 'stable_shed' || prop.type === 'outhouse' || prop.type === 'sentry_box' || prop.type === 'coop_pen') {
      ctx.fillStyle = pal.propFill;
      ctx.strokeStyle = pal.wallInner;
      ctx.lineWidth = 1.6;
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeRect(px, py, pw, ph);
      // Pitched roof ridge line
      ctx.beginPath();
      if (pw >= ph) {
        ctx.moveTo(px, py + ph * 0.5);
        ctx.lineTo(px + pw, py + ph * 0.5);
      } else {
        ctx.moveTo(px + pw * 0.5, py);
        ctx.lineTo(px + pw * 0.5, py + ph);
      }
      ctx.strokeStyle = pal.propStroke;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (prop.type === 'bulkhead') {
      ctx.fillStyle = pal.propFill;
      ctx.strokeStyle = pal.doorStroke;
      ctx.lineWidth = 1.8;
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeRect(px, py, pw, ph);
      ctx.beginPath();
      ctx.moveTo(px + pw * 0.5, py);
      ctx.lineTo(px + pw * 0.5, py + ph);
      ctx.stroke();
    } else if (prop.type === 'drying_rack' || prop.type === 'laundry_line') {
      ctx.strokeStyle = pal.propStroke;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px, py + ph * 0.25);
      ctx.lineTo(px + pw, py + ph * 0.25);
      ctx.moveTo(px, py + ph * 0.75);
      ctx.lineTo(px + pw, py + ph * 0.75);
      ctx.stroke();
      ctx.fillStyle = pal.floor;
      ctx.fillRect(px + pw * 0.15, py + ph * 0.12, pw * 0.28, ph * 0.76);
      ctx.strokeRect(px + pw * 0.15, py + ph * 0.12, pw * 0.28, ph * 0.76);
      ctx.fillRect(px + pw * 0.56, py + ph * 0.12, pw * 0.28, ph * 0.76);
      ctx.strokeRect(px + pw * 0.56, py + ph * 0.12, pw * 0.28, ph * 0.76);
    } else if (prop.type === 'charcoal_pile') {
      ctx.beginPath();
      ctx.ellipse(px + pw * 0.5, py + ph * 0.5, pw * 0.46, ph * 0.44, 0, 0, Math.PI * 2);
      ctx.fillStyle = pal.wallInner;
      ctx.fill();
      ctx.strokeStyle = pal.wall;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (prop.type === 'grave_stones') {
      ctx.fillStyle = pal.propFill;
      ctx.strokeStyle = pal.wallInner;
      ctx.lineWidth = 1.2;
      const colsG = Math.max(2, Math.floor(pw / Math.max(10, cellPx * 0.6)));
      const rowsG = Math.max(2, Math.floor(ph / Math.max(10, cellPx * 0.75)));
      for (let gx = 0; gx < colsG; gx++) {
        for (let gy = 0; gy < rowsG; gy++) {
          const sx = px + (gx + 0.2) * (pw / colsG);
          const sy = py + (gy + 0.2) * (ph / rowsG);
          ctx.fillRect(sx, sy, (pw / colsG) * 0.55, (ph / rowsG) * 0.45);
          ctx.strokeRect(sx, sy, (pw / colsG) * 0.55, (ph / rowsG) * 0.45);
        }
      }
    } else if (prop.type === 'training_dummy') {
      const cy = py + ph * 0.5;
      ctx.strokeStyle = pal.wall;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + pw * 0.25, py + ph * 0.2);
      ctx.lineTo(px + pw * 0.25, py + ph * 0.8);
      ctx.moveTo(px + pw * 0.1, cy);
      ctx.lineTo(px + pw * 0.4, cy);
      ctx.stroke();
      const tr = Math.min(pw * 0.22, ph * 0.36);
      ctx.beginPath();
      ctx.arc(px + pw * 0.74, cy, tr, 0, Math.PI * 2);
      ctx.fillStyle = pal.propFill;
      ctx.fill();
      ctx.strokeStyle = pal.doorStroke;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (prop.type === 'crane') {
      const cx = px + pw * 0.4;
      const cy = py + ph * 0.5;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(pw, ph) * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = pal.propFill;
      ctx.fill();
      ctx.strokeStyle = pal.wall;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(px + pw, py + ph * 0.15);
      ctx.lineWidth = 2.6;
      ctx.stroke();
    } else if (prop.type === 'woodpile') {
      ctx.fillStyle = pal.propFill;
      ctx.strokeStyle = pal.propStroke;
      ctx.lineWidth = 1.2;
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeRect(px, py, pw, ph);
      ctx.beginPath();
      for (let lx = px + 4; lx < px + pw - 2; lx += Math.max(4, pw * 0.2)) {
        ctx.moveTo(lx, py);
        ctx.lineTo(lx, py + ph);
      }
      ctx.stroke();
    } else if (prop.type === 'vat') {
      ctx.fillStyle = pal.poolFill;
      ctx.strokeStyle = pal.wallInner;
      ctx.lineWidth = 1.6;
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeRect(px, py, pw, ph);
    } else if (prop.type === 'barrels') {
      ctx.fillStyle = pal.propFill;
      ctx.strokeStyle = pal.propStroke;
      ctx.lineWidth = 1.2;
      const rB = Math.min(pw, ph) * 0.26;
      ctx.beginPath();
      ctx.arc(px + rB * 1.15, py + rB * 1.15, rB, 0, Math.PI * 2);
      ctx.arc(px + pw - rB * 1.15, py + rB * 1.15, rB, 0, Math.PI * 2);
      ctx.arc(px + pw * 0.5, py + ph - rB * 1.15, rB, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (prop.type === 'car' || prop.type === 'truck') {
      const isTruck = prop.type === 'truck';
      const horiz = pw >= ph;
      ctx.fillStyle = isTruck ? pal.propFill : pal.floor;
      ctx.strokeStyle = pal.wall;
      ctx.lineWidth = 1.6;
      const rx = px + pw * 0.06;
      const ry = py + ph * 0.08;
      const rw = pw * 0.88;
      const rh = ph * 0.84;
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeRect(rx, ry, rw, rh);
      ctx.fillStyle = pal.poolFill;
      if (horiz) {
        ctx.fillRect(rx + rw * (isTruck ? 0.72 : 0.62), ry + rh * 0.14, rw * (isTruck ? 0.16 : 0.18), rh * 0.72);
        if (!isTruck) ctx.fillRect(rx + rw * 0.18, ry + rh * 0.16, rw * 0.14, rh * 0.68);
        else {
          ctx.beginPath();
          ctx.moveTo(rx + rw * 0.68, ry);
          ctx.lineTo(rx + rw * 0.68, ry + rh);
          ctx.stroke();
        }
      } else {
        ctx.fillRect(rx + rw * 0.14, ry + rh * (isTruck ? 0.72 : 0.62), rw * 0.72, rh * (isTruck ? 0.16 : 0.18));
        if (!isTruck) ctx.fillRect(rx + rw * 0.16, ry + rh * 0.18, rw * 0.68, rh * 0.14);
      }
      ctx.fillStyle = pal.wall;
      if (horiz) {
        const ww = Math.max(3, rw * 0.16);
        const wh = Math.max(2, ph * 0.1);
        ctx.fillRect(rx + rw * 0.14, py, ww, wh);
        ctx.fillRect(rx + rw * 0.7, py, ww, wh);
        ctx.fillRect(rx + rw * 0.14, py + ph - wh, ww, wh);
        ctx.fillRect(rx + rw * 0.7, py + ph - wh, ww, wh);
      } else {
        const ww = Math.max(2, pw * 0.1);
        const wh = Math.max(3, rh * 0.16);
        ctx.fillRect(px, ry + rh * 0.14, ww, wh);
        ctx.fillRect(px, ry + rh * 0.7, ww, wh);
        ctx.fillRect(px + pw - ww, ry + rh * 0.14, ww, wh);
        ctx.fillRect(px + pw - ww, ry + rh * 0.7, ww, wh);
      }
    } else if (prop.type === 'helipad') {
      const cx = px + pw * 0.5;
      const cy = py + ph * 0.5;
      const r = Math.min(pw, ph) * 0.46;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = pal.yardAsphalt || pal.streetFill;
      ctx.fill();
      ctx.strokeStyle = pal.streetLine || pal.doorStroke;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = pal.streetLine || pal.doorStroke;
      ctx.font = `800 ${Math.max(12, Math.round(r * 0.95))}px ${pal.fontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('H', cx, cy + 1);
    } else if (prop.type === 'hvac') {
      ctx.fillStyle = pal.propFill;
      ctx.strokeStyle = pal.wall;
      ctx.lineWidth = 1.5;
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeRect(px, py, pw, ph);
      ctx.beginPath();
      ctx.arc(px + pw * 0.5, py + ph * 0.5, Math.min(pw, ph) * 0.32, 0, Math.PI * 2);
      ctx.strokeStyle = pal.wallInner;
      ctx.stroke();
    } else if (prop.type === 'dumpster') {
      ctx.fillStyle = pal.wallInner;
      ctx.strokeStyle = pal.wall;
      ctx.lineWidth = 1.5;
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeRect(px, py, pw, ph);
      ctx.strokeStyle = pal.floor;
      ctx.beginPath();
      ctx.moveTo(px + pw * 0.5, py + 2);
      ctx.lineTo(px + pw * 0.5, py + ph - 2);
      ctx.stroke();
    } else if (prop.type === 'patio_pool') {
      ctx.fillStyle = pal.yardConcrete || pal.yardFlagstone;
      ctx.strokeStyle = pal.wallInner;
      ctx.lineWidth = 1.3;
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeRect(px, py, pw, ph);
      ctx.fillStyle = pal.poolFill;
      ctx.strokeStyle = pal.streetStroke;
      ctx.fillRect(px + pw * 0.14, py + ph * 0.18, pw * 0.72, ph * 0.64);
      ctx.strokeRect(px + pw * 0.14, py + ph * 0.18, pw * 0.72, ph * 0.64);
    } else if (prop.type === 'smokestack') {
      const cx = px + pw * 0.5;
      const cy = py + ph * 0.5;
      const r = Math.min(pw, ph) * 0.45;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = pal.hearthFill;
      ctx.fill();
      ctx.strokeStyle = pal.wall;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = pal.wall;
      ctx.fill();
    } else if (prop.type === 'gas_lamp') {
      const cx = px + pw * 0.5;
      const cy = py + ph * 0.5;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(4, Math.min(pw, ph) * 0.42), 0, Math.PI * 2);
      ctx.fillStyle = pal.streetLine || '#fbbf24';
      ctx.fill();
      ctx.strokeStyle = pal.wall;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (prop.type === 'bike_rack') {
      ctx.strokeStyle = pal.wall;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 1; i <= 4; i++) {
        const bx = px + (pw * i) / 5;
        ctx.moveTo(bx, py + ph * 0.2);
        ctx.lineTo(bx, py + ph * 0.8);
      }
      ctx.stroke();
    } else {
      ctx.fillStyle = pal.propFill;
      ctx.strokeStyle = pal.propStroke;
      ctx.lineWidth = 1.3;
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeRect(px, py, pw, ph);
    }
    ctx.restore();
  }

  /**
   * Draw a tactical floorplan onto an HTML5 Canvas (live viewer or VTT PNG export).
   */
  function renderFloorplanCanvas(canvas, floorplan, floorIndex, opts) {
    if (!canvas || !floorplan) return;
    const floor = floorplan.floors[floorIndex] || floorplan.floors[0];
    if (!floor) return;

    const options = opts || {};
    const themeId = options.themeId || 'clean';
    const pal = getFloorplanPalette(themeId);
    const showGrid = options.showGrid !== false;
    const showLabels = options.showLabels !== false;
    const showProps = options.showProps !== false;
    const showTokens = options.showTokens !== false;
    const parcel = floorplan.parcel || null;
    const showYard = options.showYard !== false && Boolean(parcel);
    const vttMode = Boolean(options.vttMode);

    const cols = floorplan.cols;
    const rows = floorplan.rows;
    const totalCols = showYard ? parcel.totalCols : cols;
    const totalRows = showYard ? parcel.totalRows : rows;

    const dpr = vttMode ? 1 : window.devicePixelRatio || 1;
    const cssW = options.width || canvas.clientWidth || 720;
    const cssH = options.height || canvas.clientHeight || 520;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Backdrop
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, cssW, cssH);

    const pad = vttMode ? 0 : 38;
    const cellPx = vttMode
      ? Math.min(cssW / totalCols, cssH / totalRows)
      : Math.floor(Math.min((cssW - pad * 2) / totalCols, (cssH - pad * 2) / totalRows));
    const totalMapW = totalCols * cellPx;
    const totalMapH = totalRows * cellPx;
    const totalOx = (cssW - totalMapW) * 0.5;
    const totalOy = (cssH - totalMapH) * 0.5;

    const mapW = cols * cellPx;
    const mapH = rows * cellPx;
    // Building (0, 0) origin in screen coordinates — keeps all interior coords untouched!
    const ox = totalOx + (showYard ? parcel.padLeft * cellPx : 0);
    const oy = totalOy + (showYard ? parcel.padTop * cellPx : 0);

    ctx.save();
    ctx.translate(ox, oy);

    // 0. Optional Surrounding Parcel / Yard & Street Frontage
    if (showYard) {
      const yLeft = -parcel.padLeft * cellPx;
      const yTop = -parcel.padTop * cellPx;
      const yFullW = parcel.totalCols * cellPx;
      const yFullH = parcel.totalRows * cellPx;
      const streetYpx = parcel.streetY * cellPx;
      const streetHpx = parcel.streetDepth * cellPx;
      const yardOnlyH = (parcel.padTop + rows + parcel.apronDepth) * cellPx;

      if (floor.level < 0) {
        // Subterranean earth/bedrock surrounding the cellar walls
        ctx.save();
        ctx.fillStyle = pal.earthCutFill;
        ctx.fillRect(yLeft, yTop, yFullW, yFullH);
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let d = -yFullH; d < yFullW + yFullH; d += Math.max(12, cellPx * 0.65)) {
          ctx.moveTo(yLeft + d, yTop);
          ctx.lineTo(yLeft + d - yFullH, yTop + yFullH);
        }
        ctx.stroke();
        // Highlight exterior bulkhead entry if present
        const bh = (parcel.props || []).find((p) => p.type === 'bulkhead');
        if (bh && showProps) {
          drawYardPropCanvas(ctx, bh, cellPx, pal);
        }
        ctx.restore();
      } else {
        ctx.save();
        // Dim the yard subtly on upper stories (2F+) so the upstairs rooms pop clearly
        if (floor.level > 0) ctx.globalAlpha = 0.44;

        // Yard ground surface (exact real parcel polygon when available!)
        const hasRealParcelPoly = Boolean(parcel.isRealParcel && Array.isArray(parcel.polygon) && parcel.polygon.length >= 3);
        if (hasRealParcelPoly) {
          ctx.beginPath();
          parcel.polygon.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x * cellPx, p.y * cellPx) : ctx.lineTo(p.x * cellPx, p.y * cellPx)));
          ctx.closePath();
          ctx.fillStyle = yardFillFor(parcel.surface, pal);
          ctx.fill();

          // Real angled frontage street strip outside `parcel.frontageEdge`
          if (Array.isArray(parcel.streetPolygon) && parcel.streetPolygon.length >= 3) {
            const isAsphaltSt = parcel.streetSurface === 'asphalt';
            ctx.beginPath();
            parcel.streetPolygon.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x * cellPx, p.y * cellPx) : ctx.lineTo(p.x * cellPx, p.y * cellPx)));
            ctx.closePath();
            ctx.fillStyle = isAsphaltSt ? pal.streetAsphalt || pal.streetFill : pal.streetFill;
            ctx.fill();
            ctx.strokeStyle = pal.streetStroke;
            ctx.lineWidth = 1.5;
            ctx.stroke();

            if (isAsphaltSt && parcel.streetPolygon.length >= 4) {
              const s0 = parcel.streetPolygon[0];
              const s1 = parcel.streetPolygon[1];
              const s2 = parcel.streetPolygon[2];
              const s3 = parcel.streetPolygon[3];
              ctx.save();
              ctx.strokeStyle = pal.streetLine || '#fbbf24';
              ctx.lineWidth = 1.8;
              ctx.setLineDash([10, 8]);
              ctx.beginPath();
              ctx.moveTo(((s0.x + s3.x) * 0.5) * cellPx, ((s0.y + s3.y) * 0.5) * cellPx);
              ctx.lineTo(((s1.x + s2.x) * 0.5) * cellPx, ((s1.y + s2.y) * 0.5) * cellPx);
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.restore();
            }
          }

          // Parcel perimeter fence / stone wall / palisade / chain-link along all non-frontage edges of the real polygon!
          if (parcel.enclosure && parcel.enclosure.kind !== 'open') {
            const enc = parcel.enclosure;
            const fi = Number.isInteger(parcel.frontageEdgeIndex) ? parcel.frontageEdgeIndex : -1;
            ctx.save();
            ctx.strokeStyle =
              enc.kind === 'low_hedge'
                ? pal.treeStroke
                : enc.kind === 'stone_wall' || enc.kind === 'palisade' || enc.kind === 'iron_railings'
                  ? pal.wallInner
                  : pal.fenceStroke;
            ctx.lineWidth =
              enc.kind === 'low_hedge'
                ? Math.max(4, cellPx * 0.14)
                : enc.kind === 'stone_wall' || enc.kind === 'palisade'
                  ? Math.max(3, cellPx * 0.1)
                  : Math.max(2, cellPx * 0.065);
            if (enc.kind === 'wattle_fence') ctx.setLineDash([6, 3]);
            else if (enc.kind === 'chain_link') ctx.setLineDash([3, 3]);
            else if (enc.kind === 'iron_railings') ctx.setLineDash([2, 4]);
            ctx.beginPath();
            for (let e = 0; e < parcel.polygon.length; e++) {
              if (e === fi) continue;
              const a = parcel.polygon[e];
              const b = parcel.polygon[(e + 1) % parcel.polygon.length];
              ctx.moveTo(a.x * cellPx, a.y * cellPx);
              ctx.lineTo(b.x * cellPx, b.y * cellPx);
            }
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          } else {
            // Subtle cadastral parcel outline for open lots / landmark approach bounds
            ctx.save();
            ctx.beginPath();
            parcel.polygon.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x * cellPx, p.y * cellPx) : ctx.lineTo(p.x * cellPx, p.y * cellPx)));
            ctx.closePath();
            ctx.strokeStyle = pal.streetStroke;
            ctx.lineWidth = 1.2;
            ctx.setLineDash([5, 4]);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }
        } else {
          // Legacy rectangular yard fallback
          ctx.fillStyle = yardFillFor(parcel.surface, pal);
          ctx.fillRect(yLeft, yTop, yFullW, yardOnlyH);

          // Front street frontage strip
          const isAsphaltSt = parcel.streetSurface === 'asphalt';
          ctx.fillStyle = isAsphaltSt ? pal.streetAsphalt || pal.streetFill : pal.streetFill;
          ctx.fillRect(yLeft, streetYpx, yFullW, streetHpx);
          ctx.strokeStyle = pal.streetStroke;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(yLeft, streetYpx);
          ctx.lineTo(yLeft + yFullW, streetYpx);
          ctx.stroke();
          if (isAsphaltSt) {
            ctx.save();
            ctx.strokeStyle = pal.streetLine || '#fbbf24';
            ctx.lineWidth = 1.8;
            ctx.setLineDash([10, 8]);
            ctx.beginPath();
            ctx.moveTo(yLeft, streetYpx + streetHpx * 0.5);
            ctx.lineTo(yLeft + yFullW, streetYpx + streetHpx * 0.5);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }

          // Parcel perimeter fence / stone wall / palisade / chain-link / iron railings
          if (parcel.enclosure && parcel.enclosure.kind !== 'open') {
            const enc = parcel.enclosure;
            const gateXpx = (enc.rearGateX || Math.floor(cols * 0.5)) * cellPx;
            const gateSpan = cellPx * 1.1;
            ctx.save();
            ctx.strokeStyle =
              enc.kind === 'low_hedge'
                ? pal.treeStroke
                : enc.kind === 'stone_wall' || enc.kind === 'palisade' || enc.kind === 'iron_railings'
                  ? pal.wallInner
                  : pal.fenceStroke;
            ctx.lineWidth =
              enc.kind === 'low_hedge'
                ? Math.max(4, cellPx * 0.14)
                : enc.kind === 'stone_wall' || enc.kind === 'palisade'
                  ? Math.max(3, cellPx * 0.1)
                  : Math.max(2, cellPx * 0.065);
            if (enc.kind === 'wattle_fence') ctx.setLineDash([6, 3]);
            else if (enc.kind === 'chain_link') ctx.setLineDash([3, 3]);
            else if (enc.kind === 'iron_railings') ctx.setLineDash([2, 4]);
            ctx.beginPath();
            ctx.moveTo(yLeft + 2, streetYpx);
            ctx.lineTo(yLeft + 2, yTop + 2);
            ctx.lineTo(gateXpx - gateSpan * 0.5, yTop + 2);
            ctx.moveTo(gateXpx + gateSpan * 0.5, yTop + 2);
            ctx.lineTo(yLeft + yFullW - 2, yTop + 2);
            ctx.lineTo(yLeft + yFullW - 2, streetYpx);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.strokeStyle = pal.doorStroke;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(gateXpx - gateSpan * 0.5, yTop + 2);
            ctx.lineTo(gateXpx + gateSpan * 0.5, yTop + 2 + gateSpan * 0.28);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Unified tactical grid across yard & street (visual measurement overlay only!)
        if (showGrid) {
          ctx.save();
          ctx.strokeStyle = pal.grid;
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          for (let c = Math.floor(-parcel.padLeft); c <= Math.ceil(cols + parcel.padRight); c++) {
            const x = Math.round(c * cellPx) + 0.5;
            ctx.moveTo(x, yTop);
            ctx.lineTo(x, yTop + yFullH);
          }
          for (let r = Math.floor(-parcel.padTop); r <= Math.ceil(rows + parcel.padBottom); r++) {
            const y = Math.round(r * cellPx) + 0.5;
            ctx.moveTo(yLeft, y);
            ctx.lineTo(yLeft + yFullW, y);
          }
          ctx.stroke();
          ctx.restore();
        }

        // Yard props (trees, wells, wagons, stables, gardens, drying racks, etc.)
        if (showProps && Array.isArray(parcel.props)) {
          for (const yp of parcel.props) {
            drawYardPropCanvas(ctx, yp, cellPx, pal);
          }
        }

        // Street name label along street strip (aligned cleanly with real frontage edge!)
        if (showLabels && (!hasRealParcelPoly || (Array.isArray(parcel.streetPolygon) && parcel.streetPolygon.length >= 4))) {
          const sFs = Math.max(9, Math.min(12, Math.round(cellPx * 0.24)));
          ctx.save();
          ctx.font = `600 italic ${sFs}px ${pal.fontFamily}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 3;
          ctx.strokeStyle = pal.textHalo;
          const stLabel = (floorplan.streetName || 'City Street').toUpperCase();
          if (hasRealParcelPoly && parcel.streetPolygon.length >= 4) {
            const sp = parcel.streetPolygon;
            const cx = ((sp[0].x + sp[1].x + sp[2].x + sp[3].x) * 0.25) * cellPx;
            const cy = ((sp[0].y + sp[1].y + sp[2].y + sp[3].y) * 0.25) * cellPx;
            let ang = Math.atan2(sp[1].y - sp[0].y, sp[1].x - sp[0].x);
            if (ang > Math.PI * 0.5 || ang < -Math.PI * 0.5) ang += Math.PI;
            ctx.translate(cx, cy);
            ctx.rotate(ang);
            ctx.strokeText(stLabel, 0, 0);
            ctx.fillStyle = pal.text;
            ctx.fillText(stLabel, 0, 0);
          } else {
            ctx.strokeText(stLabel, mapW * 0.5, streetYpx + streetHpx * 0.5);
            ctx.fillStyle = pal.text;
            ctx.fillText(stLabel, mapW * 0.5, streetYpx + streetHpx * 0.5);
          }
          ctx.restore();
        }

        ctx.restore();

        // Subtle roof-eaves elevation shadow beneath upper floors (2F+)
        if (floor.level > 0 && !floor.isOval && !floor.isCircular) {
          ctx.save();
          ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
          if (Array.isArray(floor.exteriorPolygon) && floor.exteriorPolygon.length >= 3) {
            ctx.beginPath();
            floor.exteriorPolygon.forEach((p, idx) =>
              idx === 0 ? ctx.moveTo(p.x * cellPx + 6, p.y * cellPx + 6) : ctx.lineTo(p.x * cellPx + 6, p.y * cellPx + 6)
            );
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.fillRect(6, 6, mapW, mapH);
          }
          ctx.restore();
        }
      }
    }

    // 1. Rooms fill
    if (floor.isOval) {
      const cx = mapW * 0.5;
      const cy = mapH * 0.5;
      const rx = mapW * 0.49;
      const ry = mapH * 0.49;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = floor.level < 0 ? pal.cellar : pal.floorAlt;
      ctx.fill();

      // Concentric seating tier rings & inner open-air sand arena for Ground Level
      if (floor.level >= 0) {
        ctx.save();
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1.1;
        for (const scale of [0.86, 0.74, 0.62]) {
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx * scale, ry * scale, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.54, ry * 0.54, 0, 0, Math.PI * 2);
        ctx.fillStyle = pal.openAir;
        ctx.fill();
        ctx.strokeStyle = pal.wallInner;
        ctx.lineWidth = Math.max(2.2, cellPx * 0.08);
        ctx.stroke();
        ctx.restore();
      }
    } else if (floor.isCircular) {
      const cx = mapW * 0.5;
      const cy = mapH * 0.5;
      const rad = Math.min(mapW, mapH) * 0.48;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fillStyle = floor.rooms[0] && floor.rooms[0].isOpenAir ? pal.openAir : pal.floor;
      ctx.fill();
    } else {
      for (const rm of floor.rooms) {
        const hasPoly = Array.isArray(rm.polygon) && rm.polygon.length >= 3;
        const hasHole = hasPoly && Array.isArray(rm.holePolygon) && rm.holePolygon.length >= 3;
        ctx.fillStyle = roomFillFor(rm, floor, pal);
        if (hasPoly) {
          ctx.beginPath();
          rm.polygon.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x * cellPx, p.y * cellPx) : ctx.lineTo(p.x * cellPx, p.y * cellPx)));
          ctx.closePath();
          if (hasHole) {
            rm.holePolygon.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x * cellPx, p.y * cellPx) : ctx.lineTo(p.x * cellPx, p.y * cellPx)));
            ctx.closePath();
            ctx.fill('evenodd');
          } else {
            ctx.fill();
          }
        } else {
          ctx.fillRect(rm.x * cellPx, rm.y * cellPx, rm.w * cellPx, rm.h * cellPx);
        }

        // Subtle diagonal courtyard paving lines for open-air courts
        if (rm.isOpenAir) {
          ctx.save();
          ctx.beginPath();
          if (hasPoly) {
            rm.polygon.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x * cellPx, p.y * cellPx) : ctx.lineTo(p.x * cellPx, p.y * cellPx)));
            ctx.closePath();
            if (hasHole) {
              rm.holePolygon.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x * cellPx, p.y * cellPx) : ctx.lineTo(p.x * cellPx, p.y * cellPx)));
              ctx.closePath();
              ctx.clip('evenodd');
            } else {
              ctx.clip();
            }
          } else {
            ctx.rect(rm.x * cellPx, rm.y * cellPx, rm.w * cellPx, rm.h * cellPx);
            ctx.clip();
          }
          ctx.strokeStyle = pal.grid;
          ctx.lineWidth = 1;
          for (let d = -rm.h; d < rm.w + rm.h; d += 0.7) {
            ctx.beginPath();
            ctx.moveTo((rm.x + d) * cellPx, rm.y * cellPx);
            ctx.lineTo((rm.x + d - rm.h) * cellPx, (rm.y + rm.h) * cellPx);
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    }

    // 1.5 Embedded Placed City Buildings on Landmarks (e.g. Cisterns, Summit Temples, Barracks inside Citadel!)
    if (Array.isArray(floor.embeddedBuildings) && floor.embeddedBuildings.length > 0) {
      for (const emb of floor.embeddedBuildings) {
        if (!Array.isArray(emb.polygon) || emb.polygon.length < 3) continue;
        ctx.save();
        if (emb.isUpperGhost) ctx.globalAlpha = 0.42;
        ctx.beginPath();
        emb.polygon.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x * cellPx, p.y * cellPx) : ctx.lineTo(p.x * cellPx, p.y * cellPx)));
        ctx.closePath();
        ctx.fillStyle = emb.isCistern ? pal.poolFill : emb.isTemple ? pal.floor : pal.floorAlt;
        ctx.fill();
        ctx.strokeStyle = pal.wall;
        ctx.lineWidth = Math.max(3.2, cellPx * 0.11);
        ctx.stroke();

        // Contextual interior detail for embedded city structures
        if (emb.isCistern) {
          const rIn = Math.max(4, Math.min(emb.w, emb.h) * cellPx * 0.34);
          ctx.beginPath();
          ctx.arc(emb.cx * cellPx, emb.cy * cellPx, rIn, 0, Math.PI * 2);
          ctx.fillStyle = pal.poolFill;
          ctx.fill();
          ctx.strokeStyle = pal.wallInner;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        } else if (emb.isTemple) {
          const aw = Math.max(6, Math.min(emb.w, emb.h) * cellPx * 0.28);
          ctx.fillStyle = pal.propFill;
          ctx.strokeStyle = pal.doorStroke;
          ctx.lineWidth = 1.5;
          ctx.fillRect(emb.cx * cellPx - aw * 0.5, emb.cy * cellPx - aw * 0.35, aw, aw * 0.7);
          ctx.strokeRect(emb.cx * cellPx - aw * 0.5, emb.cy * cellPx - aw * 0.35, aw, aw * 0.7);
        }
        ctx.restore();
      }
    }

    // 2. 5-ft / 1.5 m Combat Grid
    if (showGrid) {
      ctx.save();
      if (floor.isOval) {
        ctx.beginPath();
        ctx.ellipse(mapW * 0.5, mapH * 0.5, mapW * 0.49, mapH * 0.49, 0, 0, Math.PI * 2);
        ctx.clip();
      } else if (floor.isCircular) {
        ctx.beginPath();
        ctx.arc(mapW * 0.5, mapH * 0.5, Math.min(mapW, mapH) * 0.48, 0, Math.PI * 2);
        ctx.clip();
      }
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let c = 0; c <= cols; c++) {
        const x = Math.round(c * cellPx) + 0.5;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, mapH);
      }
      for (let r = 0; r <= rows; r++) {
        const y = Math.round(r * cellPx) + 0.5;
        ctx.moveTo(0, y);
        ctx.lineTo(mapW, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 3. Furniture, Cover & Stair Props
    if (showProps) {
      for (const rm of floor.rooms) {
        for (const prop of rm.props || []) {
          const px = prop.x * cellPx;
          const py = prop.y * cellPx;
          const pw = prop.w * cellPx;
          const ph = prop.h * cellPx;

          ctx.save();
          if (prop.type === 'elevator') {
            ctx.fillStyle = pal.floorAlt;
            ctx.strokeStyle = pal.wall;
            ctx.lineWidth = 1.8;
            ctx.fillRect(px, py, pw, ph);
            ctx.strokeRect(px, py, pw, ph);
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px + pw, py + ph);
            ctx.moveTo(px + pw, py);
            ctx.lineTo(px, py + ph);
            ctx.strokeStyle = pal.grid;
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.fillStyle = pal.doorStroke;
            ctx.font = `700 ${Math.max(8, Math.round(cellPx * 0.24))}px ${pal.fontFamily}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('ELV', px + pw * 0.5, py + ph * 0.5);
          } else if (prop.type === 'server_rack') {
            ctx.fillStyle = pal.wallInner;
            ctx.strokeStyle = pal.wall;
            ctx.lineWidth = 1.4;
            ctx.fillRect(px, py, pw, ph);
            ctx.strokeRect(px, py, pw, ph);
            ctx.strokeStyle = pal.poolFill;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            for (let sy = py + 4; sy < py + ph - 2; sy += Math.max(4, ph * 0.25)) {
              ctx.moveTo(px + 3, sy);
              ctx.lineTo(px + pw - 3, sy);
            }
            ctx.stroke();
          } else if (prop.type === 'cubicle') {
            ctx.fillStyle = pal.propFill;
            ctx.strokeStyle = pal.wallInner;
            ctx.lineWidth = 1.3;
            ctx.fillRect(px, py, pw, ph);
            ctx.strokeRect(px, py, pw, ph);
            ctx.beginPath();
            ctx.moveTo(px + pw * 0.5, py);
            ctx.lineTo(px + pw * 0.5, py + ph);
            ctx.moveTo(px, py + ph * 0.5);
            ctx.lineTo(px + pw, py + ph * 0.5);
            ctx.stroke();
          } else if (prop.type === 'market_stall') {
            ctx.fillStyle = pal.hearthFill;
            ctx.strokeStyle = pal.wall;
            ctx.lineWidth = 1.4;
            ctx.fillRect(px, py, pw, ph);
            ctx.strokeRect(px, py, pw, ph);
            // Striped cloth awning canopy!
            ctx.fillStyle = pal.floor;
            const stripes = Math.max(3, Math.round(pw / 10));
            for (let s = 0; s < stripes; s += 2) {
              ctx.fillRect(px + (pw * s) / stripes, py + 1, pw / stripes, ph - 2);
            }
            ctx.strokeStyle = pal.wall;
            ctx.strokeRect(px, py, pw, ph);
          } else if (prop.type === 'market_pitch') {
            ctx.save();
            ctx.strokeStyle = pal.wallInner;
            ctx.lineWidth = 1.3;
            ctx.setLineDash([4, 3]);
            ctx.strokeRect(px, py, pw, ph);
            ctx.setLineDash([]);
            ctx.fillStyle = pal.wall;
            const cr = 2.5;
            ctx.fillRect(px - cr * 0.5, py - cr * 0.5, cr, cr);
            ctx.fillRect(px + pw - cr * 0.5, py - cr * 0.5, cr, cr);
            ctx.fillRect(px - cr * 0.5, py + ph - cr * 0.5, cr, cr);
            ctx.fillRect(px + pw - cr * 0.5, py + ph - cr * 0.5, cr, cr);
            ctx.restore();
          } else if (prop.type === 'fountain_monument') {
            const cx = px + pw * 0.5;
            const cy = py + ph * 0.5;
            const r = Math.min(pw, ph) * 0.46;
            ctx.beginPath();
            for (let i = 0; i < 8; i++) {
              const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
              const ox = cx + Math.cos(a) * r;
              const oy = cy + Math.sin(a) * r;
              if (i === 0) ctx.moveTo(ox, oy);
              else ctx.lineTo(ox, oy);
            }
            ctx.closePath();
            ctx.fillStyle = pal.poolFill;
            ctx.fill();
            ctx.strokeStyle = pal.wall;
            ctx.lineWidth = 1.8;
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(cx, cy, r * 0.34, 0, Math.PI * 2);
            ctx.fillStyle = pal.propFill;
            ctx.fill();
            ctx.stroke();
          } else if (prop.type === 'portcullis') {
            ctx.fillStyle = pal.wallInner;
            ctx.strokeStyle = pal.wall;
            ctx.lineWidth = 1.8;
            ctx.fillRect(px, py, pw, ph);
            ctx.strokeRect(px, py, pw, ph);
            ctx.strokeStyle = pal.doorStroke;
            ctx.beginPath();
            for (let bx = px + 4; bx < px + pw - 2; bx += Math.max(5, pw / 6)) {
              ctx.moveTo(bx, py);
              ctx.lineTo(bx, py + ph);
            }
            ctx.stroke();
          } else if (prop.type === 'battlement') {
            ctx.fillStyle = pal.wallInner;
            ctx.strokeStyle = pal.wall;
            ctx.lineWidth = 1.5;
            const merlons = Math.max(3, Math.round(pw / 14));
            for (let m = 0; m < merlons; m++) {
              const mx = px + (pw * m) / merlons;
              ctx.fillRect(mx + 1, py, (pw / merlons) * 0.65, ph);
              ctx.strokeRect(mx + 1, py, (pw / merlons) * 0.65, ph);
            }
          } else if (prop.type === 'boat') {
            ctx.beginPath();
            ctx.moveTo(px + pw, py + ph * 0.5);
            ctx.quadraticCurveTo(px + pw * 0.72, py, px + pw * 0.12, py + ph * 0.12);
            ctx.lineTo(px, py + ph * 0.25);
            ctx.lineTo(px, py + ph * 0.75);
            ctx.lineTo(px + pw * 0.12, py + ph * 0.88);
            ctx.quadraticCurveTo(px + pw * 0.72, py + ph, px + pw, py + ph * 0.5);
            ctx.closePath();
            ctx.fillStyle = pal.propFill;
            ctx.fill();
            ctx.strokeStyle = pal.wall;
            ctx.lineWidth = 1.6;
            ctx.stroke();
            // Mast & deck ribs
            ctx.beginPath();
            ctx.arc(px + pw * 0.48, py + ph * 0.5, Math.max(3, ph * 0.14), 0, Math.PI * 2);
            ctx.fillStyle = pal.wall;
            ctx.fill();
          } else if (prop.type === 'car' || prop.type === 'truck' || prop.type === 'helipad' || prop.type === 'hvac' || prop.type === 'well' || prop.type === 'wagon' || prop.type === 'hitching_post' || prop.type === 'training_dummy' || prop.type === 'crane' || prop.type === 'grave_stones' || prop.type === 'tree') {
            drawYardPropCanvas(ctx, prop, cellPx, pal);
          } else if (prop.type === 'stairs_up' || prop.type === 'stairs_down') {
            ctx.fillStyle = pal.floorAlt;
            ctx.strokeStyle = pal.wallInner;
            ctx.lineWidth = 1.4;
            ctx.fillRect(px, py, pw, ph);
            ctx.strokeRect(px, py, pw, ph);
            const treads = Math.max(4, Math.round(pw / 8));
            ctx.beginPath();
            for (let t = 1; t < treads; t++) {
              const tx = px + (pw * t) / treads;
              ctx.moveTo(tx, py);
              ctx.lineTo(tx, py + ph);
            }
            ctx.stroke();
            ctx.fillStyle = pal.doorStroke;
            ctx.font = `700 ${Math.max(8, Math.round(cellPx * 0.26))}px ${pal.fontFamily}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(prop.type === 'stairs_up' ? '▲ UP' : '▼ DN', px + pw * 0.5, py + ph * 0.5);
          } else if (prop.type === 'pool' || prop.type === 'vat') {
            ctx.fillStyle = pal.poolFill;
            ctx.strokeStyle = pal.wallInner;
            ctx.lineWidth = 1.6;
            ctx.fillRect(px, py, pw, ph);
            ctx.strokeRect(px, py, pw, ph);
          } else if (prop.type === 'millstone') {
            ctx.beginPath();
            ctx.arc(px + pw * 0.5, py + ph * 0.5, Math.min(pw, ph) * 0.48, 0, Math.PI * 2);
            ctx.fillStyle = pal.propFill;
            ctx.fill();
            ctx.strokeStyle = pal.propStroke;
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(px + pw * 0.5, py + ph * 0.5, Math.min(pw, ph) * 0.14, 0, Math.PI * 2);
            ctx.fillStyle = pal.wall;
            ctx.fill();
          } else if (prop.type === 'hearth') {
            ctx.fillStyle = pal.hearthFill;
            ctx.strokeStyle = pal.wall;
            ctx.lineWidth = 1.5;
            ctx.fillRect(px, py, pw, ph);
            ctx.strokeRect(px, py, pw, ph);
          } else if (prop.type === 'pillar') {
            ctx.beginPath();
            ctx.arc(px + pw * 0.5, py + ph * 0.5, Math.max(3, pw * 0.5), 0, Math.PI * 2);
            ctx.fillStyle = pal.wall;
            ctx.fill();
          } else if (prop.type === 'altar' || prop.type === 'dais') {
            ctx.fillStyle = pal.propFill;
            ctx.strokeStyle = pal.doorStroke;
            ctx.lineWidth = 1.8;
            ctx.fillRect(px, py, pw, ph);
            ctx.strokeRect(px, py, pw, ph);
          } else if (prop.type === 'barrels') {
            ctx.fillStyle = pal.propFill;
            ctx.strokeStyle = pal.propStroke;
            ctx.lineWidth = 1.2;
            const rB = Math.min(pw, ph) * 0.28;
            ctx.beginPath();
            ctx.arc(px + rB * 1.1, py + rB * 1.1, rB, 0, Math.PI * 2);
            ctx.arc(px + pw - rB * 1.1, py + rB * 1.1, rB, 0, Math.PI * 2);
            ctx.arc(px + pw * 0.5, py + ph - rB * 1.1, rB, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else if (prop.type === 'bed') {
            ctx.fillStyle = pal.propFill;
            ctx.strokeStyle = pal.propStroke;
            ctx.lineWidth = 1.2;
            ctx.fillRect(px, py, pw, ph);
            ctx.strokeRect(px, py, pw, ph);
            // Pillow mark
            ctx.fillStyle = pal.floor;
            ctx.fillRect(px + 2, py + 2, Math.max(4, pw * 0.24), ph - 4);
            ctx.strokeRect(px + 2, py + 2, Math.max(4, pw * 0.24), ph - 4);
          } else {
            ctx.fillStyle = pal.propFill;
            ctx.strokeStyle = pal.propStroke;
            ctx.lineWidth = 1.2;
            ctx.fillRect(px, py, pw, ph);
            ctx.strokeRect(px, py, pw, ph);
          }
          ctx.restore();
        }
      }
    }

    // 4. Interior & Exterior Architectural Walls
    ctx.save();
    if (floor.isOval) {
      ctx.beginPath();
      ctx.ellipse(mapW * 0.5, mapH * 0.5, mapW * 0.49, mapH * 0.49, 0, 0, Math.PI * 2);
      ctx.strokeStyle = pal.wall;
      ctx.lineWidth = Math.max(4.5, cellPx * 0.15);
      ctx.stroke();
      if (floor.level < 0) {
        ctx.beginPath();
        ctx.ellipse(mapW * 0.5, mapH * 0.5, mapW * 0.49, mapH * 0.49, 0, 0, Math.PI * 2);
        ctx.clip();
        ctx.strokeStyle = pal.wallInner;
        ctx.lineWidth = Math.max(2, cellPx * 0.07);
        for (const rm of floor.rooms) {
          ctx.strokeRect(rm.x * cellPx, rm.y * cellPx, rm.w * cellPx, rm.h * cellPx);
        }
      }
    } else if (floor.isCircular) {
      ctx.beginPath();
      ctx.arc(mapW * 0.5, mapH * 0.5, Math.min(mapW, mapH) * 0.48, 0, Math.PI * 2);
      ctx.strokeStyle = pal.wall;
      ctx.lineWidth = Math.max(4, cellPx * 0.14);
      ctx.stroke();
    } else {
      // Interior partition walls (polygon-aware!)
      ctx.strokeStyle = pal.wallInner;
      ctx.lineWidth = Math.max(2.2, cellPx * 0.08);
      for (const rm of floor.rooms) {
        if (Array.isArray(rm.polygon) && rm.polygon.length >= 3) {
          ctx.beginPath();
          rm.polygon.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x * cellPx, p.y * cellPx) : ctx.lineTo(p.x * cellPx, p.y * cellPx)));
          ctx.closePath();
          ctx.stroke();
          if (Array.isArray(rm.holePolygon) && rm.holePolygon.length >= 3) {
            ctx.beginPath();
            rm.holePolygon.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x * cellPx, p.y * cellPx) : ctx.lineTo(p.x * cellPx, p.y * cellPx)));
            ctx.closePath();
            ctx.stroke();
          }
        } else {
          ctx.strokeRect(rm.x * cellPx, rm.y * cellPx, rm.w * cellPx, rm.h * cellPx);
        }
      }
      // Heavy exterior load-bearing / curtain walls (exact L/U/compound/landmark polygon if defined!)
      ctx.strokeStyle = pal.wall;
      ctx.lineWidth = Math.max(4.2, cellPx * 0.14);
      if (Array.isArray(floor.exteriorPolygon) && floor.exteriorPolygon.length >= 3) {
        ctx.beginPath();
        floor.exteriorPolygon.forEach((p, idx) =>
          idx === 0 ? ctx.moveTo(p.x * cellPx, p.y * cellPx) : ctx.lineTo(p.x * cellPx, p.y * cellPx)
        );
        ctx.closePath();
        ctx.stroke();
      } else {
        ctx.strokeRect(0, 0, mapW, mapH);
      }

      // Salient Curtain Wall Bastion Towers (drawn cleanly atop polygon vertices!)
      if (Array.isArray(floor.towers) && floor.towers.length > 0) {
        for (const tw of floor.towers) {
          const tx = tw.x * cellPx;
          const ty = tw.y * cellPx;
          const tr = (tw.r || 1.2) * cellPx;
          ctx.beginPath();
          ctx.arc(tx, ty, tr, 0, Math.PI * 2);
          ctx.fillStyle = floor.level >= 1 ? pal.openAir : pal.floorAlt;
          ctx.fill();
          ctx.strokeStyle = pal.wall;
          ctx.lineWidth = Math.max(3.4, cellPx * 0.12);
          ctx.stroke();
        }
      }
    }
    ctx.restore();

    // 5. Doors & Windows (cut cleanly through walls)
    for (const d of floor.doors || []) {
      const dx = d.x * cellPx;
      const dy = d.y * cellPx;
      const span = cellPx * 0.78;
      const gapOffset = (cellPx - span) * 0.5;
      ctx.save();
      if (d.orientation === 'h') {
        const yPos = floor.isCircular ? mapH * 0.5 + Math.min(mapW, mapH) * 0.48 : dy;
        ctx.fillStyle = pal.doorFill;
        ctx.fillRect(dx + gapOffset, yPos - 4, span, 8);
        ctx.strokeStyle = d.kind === 'secret' ? pal.secretStroke : pal.doorStroke;
        ctx.lineWidth = d.kind === 'main' ? 3 : 2;
        if (d.kind === 'secret') ctx.setLineDash([4, 3]);
        if (d.kind === 'bars') {
          ctx.beginPath();
          ctx.moveTo(dx + gapOffset, yPos);
          ctx.lineTo(dx + gapOffset + span, yPos);
          for (let b = 1; b < 4; b++) {
            const bx = dx + gapOffset + (span * b) / 4;
            ctx.moveTo(bx, yPos - 4);
            ctx.lineTo(bx, yPos + 4);
          }
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(dx + gapOffset, yPos);
          ctx.lineTo(dx + gapOffset + span, yPos - span * 0.35);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = pal.doorFill;
        ctx.fillRect(dx - 4, dy + gapOffset, 8, span);
        ctx.strokeStyle = d.kind === 'secret' ? pal.secretStroke : pal.doorStroke;
        ctx.lineWidth = 2;
        if (d.kind === 'secret') ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(dx, dy + gapOffset);
        ctx.lineTo(dx + span * 0.35, dy + gapOffset + span);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const win of floor.windows || []) {
      const wx = win.x * cellPx;
      const wy = win.y * cellPx;
      ctx.save();
      ctx.fillStyle = pal.poolFill;
      ctx.strokeStyle = pal.wall;
      ctx.lineWidth = 1;
      if (win.orientation === 'h') {
        ctx.fillRect(wx + cellPx * 0.15, wy - 2.5, cellPx * 0.7, 5);
        ctx.strokeRect(wx + cellPx * 0.15, wy - 2.5, cellPx * 0.7, 5);
      } else {
        ctx.fillRect(wx - 2.5, wy + cellPx * 0.15, 5, cellPx * 0.7);
        ctx.strokeRect(wx - 2.5, wy + cellPx * 0.15, 5, cellPx * 0.7);
      }
      ctx.restore();
    }

    // 6. Room Labels
    if (showLabels) {
      const fs = Math.max(9.5, Math.min(13, Math.round(cellPx * 0.25)));
      ctx.save();
      ctx.font = `700 ${fs}px ${pal.fontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.2;
      ctx.lineJoin = 'round';
      for (const rm of floor.rooms) {
        if (rm.kind === 'stairwell') continue;
        let rx = (rm.x + rm.w * 0.5) * cellPx;
        let ry = (rm.y + rm.h * 0.5) * cellPx;
        if (Array.isArray(rm.polygon) && rm.polygon.length >= 3) {
          if (Array.isArray(rm.holePolygon) && rm.holePolygon.length >= 3) {
            // Place wall-walk label along top parapet segment
            const pb = CityGen.core.geom.polygonBounds(rm.polygon);
            rx = ((pb.minX + pb.maxX) * 0.5) * cellPx;
            ry = (pb.minY + 0.75) * cellPx;
          } else {
            const c = CityGen.core.geom.polygonCentroid(rm.polygon);
            rx = c.x * cellPx;
            ry = c.y * cellPx;
            // Offset bailey/square background label subtly downward if embedded buildings or keep sit near center
            if (rm.id === 'cg-bailey' || rm.id === 'mq-square' || rm.id === 'ng-grounds') {
              const pb = CityGen.core.geom.polygonBounds(rm.polygon);
              ry = (pb.maxY - Math.min(2.2, pb.height * 0.16)) * cellPx;
            }
          }
        }
        ctx.strokeStyle = pal.textHalo;
        ctx.strokeText(rm.name, rx, ry);
        ctx.fillStyle = pal.text;
        ctx.fillText(rm.name, rx, ry);
      }
      // Labels for Embedded Placed City Buildings on Landmarks
      if (Array.isArray(floor.embeddedBuildings) && floor.embeddedBuildings.length > 0) {
        ctx.font = `700 ${Math.max(8.5, fs - 1)}px ${pal.fontFamily}`;
        for (const emb of floor.embeddedBuildings) {
          if (emb.isUpperGhost) continue;
          ctx.strokeStyle = pal.textHalo;
          ctx.strokeText(emb.name, emb.cx * cellPx, emb.cy * cellPx);
          ctx.fillStyle = pal.doorStroke;
          ctx.fillText(emb.name, emb.cx * cellPx, emb.cy * cellPx);
        }
      }
      ctx.restore();
    }

    // 7. Phase 4 Occupant Tokens
    const sel = options.selected || null;
    const hov = options.hovered || null;

    // Subtle selection/hover highlight on Room, Prop, or Door
    const drawHighlightBox = (rx, ry, rw, rh, isSel) => {
      ctx.save();
      ctx.fillStyle = isSel ? 'rgba(234, 88, 12, 0.22)' : 'rgba(234, 88, 12, 0.12)';
      ctx.strokeStyle = isSel ? '#ea580c' : '#fb923c';
      ctx.lineWidth = isSel ? 2.6 : 1.8;
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeRect(rx, ry, rw, rh);
      ctx.restore();
    };

    for (const target of [hov, sel]) {
      if (!target) continue;
      const isSel = target === sel;
      if (target.type === 'embedded_building' && target.item && Array.isArray(target.item.polygon)) {
        ctx.save();
        ctx.beginPath();
        target.item.polygon.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x * cellPx, p.y * cellPx) : ctx.lineTo(p.x * cellPx, p.y * cellPx)));
        ctx.closePath();
        ctx.fillStyle = isSel ? 'rgba(234, 88, 12, 0.24)' : 'rgba(234, 88, 12, 0.14)';
        ctx.fill();
        ctx.strokeStyle = isSel ? '#ea580c' : '#fb923c';
        ctx.lineWidth = isSel ? 2.8 : 2.0;
        ctx.stroke();
        ctx.restore();
      } else if (target.type === 'tower' && target.item) {
        const tw = target.item;
        ctx.save();
        ctx.beginPath();
        ctx.arc(tw.x * cellPx, tw.y * cellPx, (tw.r || 1.2) * cellPx + 3, 0, Math.PI * 2);
        ctx.fillStyle = isSel ? 'rgba(234, 88, 12, 0.25)' : 'rgba(234, 88, 12, 0.14)';
        ctx.fill();
        ctx.strokeStyle = isSel ? '#ea580c' : '#fb923c';
        ctx.lineWidth = isSel ? 2.6 : 1.8;
        ctx.stroke();
        ctx.restore();
      } else if (target.type === 'room' && target.item) {
        const rm = target.item;
        if (Array.isArray(rm.polygon) && rm.polygon.length >= 3) {
          ctx.save();
          ctx.beginPath();
          rm.polygon.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x * cellPx, p.y * cellPx) : ctx.lineTo(p.x * cellPx, p.y * cellPx)));
          ctx.closePath();
          ctx.fillStyle = isSel ? 'rgba(234, 88, 12, 0.18)' : 'rgba(234, 88, 12, 0.10)';
          ctx.fill();
          ctx.strokeStyle = isSel ? '#ea580c' : '#fb923c';
          ctx.lineWidth = isSel ? 2.6 : 1.8;
          ctx.stroke();
          ctx.restore();
        } else {
          drawHighlightBox(rm.x * cellPx, rm.y * cellPx, rm.w * cellPx, rm.h * cellPx, isSel);
        }
      } else if (target.type === 'yard' && target.item && showYard) {
        const z = target.item;
        drawHighlightBox(z.x * cellPx, z.y * cellPx, z.w * cellPx, z.h * cellPx, isSel);
      } else if (target.type === 'prop' && target.item) {
        const p = target.item;
        drawHighlightBox(p.x * cellPx - 2, p.y * cellPx - 2, p.w * cellPx + 4, p.h * cellPx + 4, isSel);
      } else if (target.type === 'door' && target.item) {
        const d = target.item;
        const cx = (d.orientation === 'h' ? d.x + 0.5 : d.x) * cellPx;
        const cy = (d.orientation === 'h' ? (floor.isCircular ? mapH * 0.5 + Math.min(mapW, mapH) * 0.48 : d.y * cellPx) : (d.y + 0.5) * cellPx);
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(10, cellPx * 0.34), 0, Math.PI * 2);
        ctx.fillStyle = isSel ? 'rgba(234, 88, 12, 0.28)' : 'rgba(234, 88, 12, 0.16)';
        ctx.fill();
        ctx.strokeStyle = isSel ? '#ea580c' : '#fb923c';
        ctx.lineWidth = isSel ? 2.4 : 1.6;
        ctx.stroke();
        ctx.restore();
      }
    }

    if (showTokens) {
      const tokR = Math.max(8, Math.min(15, cellPx * 0.28));
      for (const rm of floor.rooms) {
        for (const occ of rm.occupants || []) {
          const tx = occ.gx * cellPx;
          const ty = occ.gy * cellPx;
          const isSel = sel && sel.type === 'token' && sel.item && sel.item.id === occ.id;
          const isHov = hov && hov.type === 'token' && hov.item && hov.item.id === occ.id;
          ctx.save();
          if (isSel || isHov) {
            ctx.beginPath();
            ctx.arc(tx, ty, tokR + 5, 0, Math.PI * 2);
            ctx.fillStyle = isSel ? 'rgba(234, 88, 12, 0.34)' : 'rgba(234, 88, 12, 0.20)';
            ctx.fill();
            ctx.strokeStyle = '#ea580c';
            ctx.lineWidth = isSel ? 2.2 : 1.5;
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(tx, ty, tokR, 0, Math.PI * 2);
          const isDeadTok = occ.gmStatus === 'dead';
          const isInjuredTok = occ.gmStatus === 'injured' || occ.gmStatus === 'imprisoned';
          ctx.fillStyle = isDeadTok ? '#64748b' : occ.employmentStatus === 'underworld' ? pal.tokenCrim : pal.tokenFill;
          ctx.fill();
          ctx.strokeStyle = isSel ? '#ffffff' : isDeadTok ? '#dc2626' : isInjuredTok ? '#f59e0b' : pal.textHalo;
          ctx.lineWidth = isSel || isDeadTok || isInjuredTok ? 2.6 : 2;
          ctx.stroke();

          ctx.fillStyle = pal.tokenText;
          ctx.font = `700 ${Math.max(7.5, Math.round(tokR * (occ.initials.length > 2 ? 0.72 : 0.85)))}px ${pal.fontFamily}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(occ.initials || '?', tx, ty + 0.5);
          if (isDeadTok) {
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(tx - tokR * 0.68, ty - tokR * 0.68);
            ctx.lineTo(tx + tokR * 0.68, ty + tokR * 0.68);
            ctx.moveTo(tx + tokR * 0.68, ty - tokR * 0.68);
            ctx.lineTo(tx - tokR * 0.68, ty + tokR * 0.68);
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    }

    ctx.restore(); // end map translate

    // Footer scale bar & rotated North arrow (non-VTT viewer mode)
    if (!vttMode) {
      ctx.save();
      ctx.fillStyle = pal.text;
      ctx.font = `600 11px ${pal.fontFamily}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      const cFt = floorplan.cellFeet || 5;
      const cM = floorplan.cellMeters || 1.5;
      const dimLabel = showYard
        ? `${Number(totalCols.toFixed(1))} × ${Number(totalRows.toFixed(1))} sq (${parcel.totalWidthFeet} × ${parcel.totalDepthFeet} ft incl. parcel)`
        : `${Number(cols.toFixed(1))} × ${Number(rows.toFixed(1))} sq (${floorplan.widthFeet} × ${floorplan.depthFeet} ft)`;
      ctx.fillText(
        `1 sq = ${cFt} ft (${cM} m) · ${dimLabel} · Shape: ${floorplan.footprintShape || 'rect'}`,
        14,
        cssH - 10
      );
      ctx.textAlign = 'right';
      ctx.fillText(
        floorplan.isLandmark
          ? 'EXACT MAP POLYGON · NORTH ▲'
          : parcel && parcel.isRealParcel
            ? 'EXACT CADASTRAL PARCEL'
            : 'STREET ENTRANCE ▼',
        cssW - 14,
        cssH - 10
      );

      // Rotated North compass matching building's map orientation
      const ncx = cssW - 28;
      const ncy = 28;
      ctx.translate(ncx, ncy);
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fillStyle = pal.floor;
      ctx.fill();
      ctx.strokeStyle = pal.wallInner;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.rotate(-(floorplan.buildingAngle || 0));
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(3.5, 4);
      ctx.lineTo(0, 1.5);
      ctx.lineTo(-3.5, 4);
      ctx.closePath();
      ctx.fillStyle = pal.doorStroke;
      ctx.fill();
      ctx.font = `700 8px ${pal.fontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('N', 0, -10.5);
      ctx.restore();
    }

    ctx.restore();
    return { ox, oy, cellPx, mapW, mapH, cols, rows, totalCols, totalRows, showYard };
  }

  /**
   * Hit-test a canvas pixel coordinate (sx, sy) against tokens, props (interior + yard), doors, rooms, and yard zones.
   */
  function hitTestFloorplan(floorplan, floorIndex, sx, sy, metrics, opts) {
    if (!floorplan || !metrics) return null;
    const floor = floorplan.floors[floorIndex] || floorplan.floors[0];
    if (!floor) return null;

    const options = opts || {};
    const showTokens = options.showTokens !== false;
    const showProps = options.showProps !== false;
    const parcel = floorplan.parcel || null;
    const showYard = Boolean(metrics.showYard && parcel);
    const { ox, oy, cellPx, mapW, mapH } = metrics;
    const gx = (sx - ox) / cellPx;
    const gy = (sy - oy) / cellPx;

    // 1. Occupant Tokens (highest priority)
    if (showTokens) {
      const tokR = Math.max(10, Math.min(18, cellPx * 0.34));
      let best = null;
      let bestDist = tokR;
      for (const rm of floor.rooms) {
        for (const occ of rm.occupants || []) {
          const d = Math.hypot(sx - (ox + occ.gx * cellPx), sy - (oy + occ.gy * cellPx));
          if (d <= bestDist) {
            bestDist = d;
            best = { type: 'token', item: occ, room: rm };
          }
        }
      }
      if (best) return best;
    }

    // 2. Interior & Exterior Yard Props & Stairs
    if (showProps) {
      const pad = 4 / cellPx;
      for (const rm of floor.rooms) {
        for (const p of rm.props || []) {
          if (gx >= p.x - pad && gx <= p.x + p.w + pad && gy >= p.y - pad && gy <= p.y + p.h + pad) {
            return { type: 'prop', item: p, room: rm };
          }
        }
      }
      if (showYard && Array.isArray(parcel.props)) {
        const yardRoomStub = { name: floor.level < 0 ? 'Exterior Cellar Access' : 'Exterior Parcel / Yard' };
        for (const yp of parcel.props) {
          if (floor.level < 0 && yp.type !== 'bulkhead') continue;
          if (gx >= yp.x - pad && gx <= yp.x + yp.w + pad && gy >= yp.y - pad && gy <= yp.y + yp.h + pad) {
            return { type: 'prop', item: yp, room: yardRoomStub, isYard: true };
          }
        }
      }
    }

    // 3. Doors
    const doorTol = Math.max(10, cellPx * 0.3);
    for (const d of floor.doors || []) {
      const cx = ox + (d.orientation === 'h' ? d.x + 0.5 : d.x) * cellPx;
      const cy = oy + (d.orientation === 'h' ? (floor.isCircular ? mapH * 0.5 + Math.min(mapW, mapH) * 0.48 : d.y * cellPx) : (d.y + 0.5) * cellPx);
      if (Math.hypot(sx - cx, sy - cy) <= doorTol) {
        return { type: 'door', item: d, room: null };
      }
    }

    // 3.5 Curtain Wall Bastion Towers
    if (Array.isArray(floor.towers) && floor.towers.length > 0) {
      for (const tw of floor.towers) {
        if (Math.hypot(gx - tw.x, gy - tw.y) <= (tw.r || 1.2) + 0.25) {
          return { type: 'tower', item: tw, room: null };
        }
      }
    }

    // 3.6 Embedded Placed City Buildings on Landmarks (higher priority than open bailey courtyard!)
    if (Array.isArray(floor.embeddedBuildings) && floor.embeddedBuildings.length > 0) {
      const G = CityGen.core.geom;
      for (const emb of floor.embeddedBuildings) {
        if (Array.isArray(emb.polygon) && emb.polygon.length >= 3 && G.pointInPolygon({ x: gx, y: gy }, emb.polygon)) {
          return { type: 'embedded_building', item: emb, room: null };
        }
      }
    }

    // 4. Interior Rooms (check enclosed structures first, then background polygon courtyards!)
    const G = CityGen.core.geom;
    for (let pass = 0; pass < 2; pass++) {
      for (const rm of floor.rooms) {
        const isBgPoly = Boolean(Array.isArray(rm.polygon) && rm.polygon.length >= 3 && rm.isOpenAir);
        if ((pass === 0 && isBgPoly) || (pass === 1 && !isBgPoly)) continue;
        if (Array.isArray(rm.polygon) && rm.polygon.length >= 3) {
          if (G.pointInPolygon({ x: gx, y: gy }, rm.polygon)) {
            if (Array.isArray(rm.holePolygon) && rm.holePolygon.length >= 3 && G.pointInPolygon({ x: gx, y: gy }, rm.holePolygon)) {
              continue;
            }
            return { type: 'room', item: rm, room: rm };
          }
        } else if (gx >= rm.x && gx <= rm.x + rm.w && gy >= rm.y && gy <= rm.y + rm.h) {
          return { type: 'room', item: rm, room: rm };
        }
      }
    }

    // 5. Exterior Parcel / Yard Zones & Street Frontage
    if (showYard && floor.level >= 0 && Array.isArray(parcel.zones)) {
      for (const z of parcel.zones) {
        if (gx >= z.x && gx <= z.x + z.w && gy >= z.y && gy <= z.y + z.h) {
          return { type: 'yard', item: z, room: z };
        }
      }
    }

    return null;
  }

  /**
   * Export a VTT-ready pixel-exact PNG (140 px per 5-ft square, zero outer margin!)
   * so it drops straight into Roll20, Foundry VTT, or Owlbear Rodeo with exact grid snap.
   */
  function exportFloorplanPNG(floorplan, floorIndex, opts) {
    if (!floorplan || typeof document === 'undefined' || !CityGen.exporter) return false;
    const options = opts || {};
    const floor = floorplan.floors[floorIndex] || floorplan.floors[0];
    const pxPerSquare = options.pxPerSquare || 140;
    const parcel = floorplan.parcel || null;
    const showYard = options.showYard !== false && Boolean(parcel);
    const outCols = showYard ? parcel.totalCols : floorplan.cols;
    const outRows = showYard ? parcel.totalRows : floorplan.rows;
    const w = outCols * pxPerSquare;
    const h = outRows * pxPerSquare;

    const off = document.createElement('canvas');
    renderFloorplanCanvas(off, floorplan, floorIndex, {
      themeId: options.themeId || 'clean',
      showGrid: options.showGrid !== false,
      showLabels: options.showLabels !== false,
      showProps: options.showProps !== false,
      showTokens: Boolean(options.showTokens),
      showYard,
      vttMode: true,
      width: w,
      height: h
    });

    const slug = CityGen.exporter.slugify(`${floorplan.buildingName}-${floor.label}`);
    const fname = `${slug}-${outCols}x${outRows}.png`;

    if (typeof off.toBlob === 'function') {
      off.toBlob((blob) => {
        if (blob) CityGen.exporter.triggerDownload(fname, blob, 'image/png');
      }, 'image/png');
    } else {
      const a = document.createElement('a');
      a.href = off.toDataURL('image/png');
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    return fname;
  }

  /**
   * Generate a crisp standalone Vector SVG string of a building floorplan.
   * Pure zero-DOM function (verifiable in headless Node.js).
   */
  function generateFloorplanSVG(floorplan, floorIndex, opts) {
    if (!floorplan) throw new Error('generateFloorplanSVG requires a floorplan.');
    const floor = floorplan.floors[floorIndex] || floorplan.floors[0];
    const options = opts || {};
    const pal = getFloorplanPalette(options.themeId || 'clean');
    const showGrid = options.showGrid !== false;
    const showLabels = options.showLabels !== false;
    const showProps = options.showProps !== false;
    const parcel = floorplan.parcel || null;
    const showYard = options.showYard !== false && Boolean(parcel);
    const cellPx = options.cellPx || 60;
    const pad = 44;
    const outCols = showYard ? parcel.totalCols : floorplan.cols;
    const outRows = showYard ? parcel.totalRows : floorplan.rows;
    const mapW = floorplan.cols * cellPx;
    const mapH = floorplan.rows * cellPx;
    const totalW = outCols * cellPx;
    const totalH = outRows * cellPx;
    const width = totalW + pad * 2;
    const height = totalH + pad * 2 + 28;
    const bOx = pad + (showYard ? parcel.padLeft * cellPx : 0);
    const bOy = pad + (showYard ? parcel.padTop * cellPx : 0);

    const out = [];
    out.push(`<?xml version="1.0" encoding="UTF-8"?>`);
    out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`);
    out.push(`<rect width="${width}" height="${height}" fill="${escXml(pal.bg)}"/>`);
    out.push(`<text x="${pad}" y="26" font-family="${escXml(pal.fontFamily)}" font-size="16" font-weight="700" fill="${escXml(pal.text)}">${escXml(floorplan.buildingName)} — ${escXml(floor.label)}</text>`);
    out.push(`<g transform="translate(${bOx}, ${bOy})">`);

    // Optional Parcel / Yard & Street Frontage
    if (showYard) {
      const yL = -parcel.padLeft * cellPx;
      const yT = -parcel.padTop * cellPx;
      const stY = parcel.streetY * cellPx;
      const stH = parcel.streetDepth * cellPx;
      const yH = (parcel.padTop + floorplan.rows + parcel.apronDepth) * cellPx;
      out.push(`<g id="parcel-yard"${floor.level > 0 ? ' opacity="0.45"' : ''}>`);
      if (floor.level < 0) {
        out.push(`<rect x="${yL}" y="${yT}" width="${totalW}" height="${totalH}" fill="${escXml(pal.earthCutFill)}"/>`);
      } else {
        const isAsphaltSvg = parcel.streetSurface === 'asphalt';
        const hasRealParcelSvg = Boolean(parcel.isRealParcel && Array.isArray(parcel.polygon) && parcel.polygon.length >= 3);
        if (hasRealParcelSvg) {
          const pPts = parcel.polygon.map((p) => `${p.x * cellPx},${p.y * cellPx}`).join(' ');
          out.push(`<polygon points="${pPts}" fill="${escXml(yardFillFor(parcel.surface, pal))}" stroke="${escXml(pal.streetStroke)}" stroke-width="1.2" stroke-dasharray="5,4"/>`);
          if (Array.isArray(parcel.streetPolygon) && parcel.streetPolygon.length >= 3) {
            const sPts = parcel.streetPolygon.map((p) => `${p.x * cellPx},${p.y * cellPx}`).join(' ');
            out.push(`<polygon points="${sPts}" fill="${escXml(isAsphaltSvg ? pal.streetAsphalt || pal.streetFill : pal.streetFill)}" stroke="${escXml(pal.streetStroke)}" stroke-width="1.5"/>`);
          }
          if (parcel.enclosure && parcel.enclosure.kind !== 'open') {
            const fi = Number.isInteger(parcel.frontageEdgeIndex) ? parcel.frontageEdgeIndex : -1;
            const dashAttr = parcel.enclosure.kind === 'chain_link' ? ' stroke-dasharray="4,4"' : parcel.enclosure.kind === 'iron_railings' ? ' stroke-dasharray="2,4"' : '';
            for (let e = 0; e < parcel.polygon.length; e++) {
              if (e === fi) continue;
              const a = parcel.polygon[e];
              const b = parcel.polygon[(e + 1) % parcel.polygon.length];
              out.push(`<line x1="${a.x * cellPx}" y1="${a.y * cellPx}" x2="${b.x * cellPx}" y2="${b.y * cellPx}" stroke="${escXml(parcel.enclosure.kind === 'low_hedge' ? pal.treeStroke : pal.fenceStroke)}" stroke-width="3"${dashAttr}/>`);
            }
          }
        } else {
          out.push(`<rect x="${yL}" y="${yT}" width="${totalW}" height="${yH}" fill="${escXml(yardFillFor(parcel.surface, pal))}"/>`);
          out.push(`<rect x="${yL}" y="${stY}" width="${totalW}" height="${stH}" fill="${escXml(isAsphaltSvg ? pal.streetAsphalt || pal.streetFill : pal.streetFill)}" stroke="${escXml(pal.streetStroke)}" stroke-width="1.5"/>`);
          if (isAsphaltSvg) {
            out.push(`<line x1="${yL}" y1="${stY + stH * 0.5}" x2="${yL + totalW}" y2="${stY + stH * 0.5}" stroke="${escXml(pal.streetLine || '#fbbf24')}" stroke-width="2" stroke-dasharray="10,8"/>`);
          }
          if (parcel.enclosure && parcel.enclosure.kind !== 'open') {
            const dashAttr = parcel.enclosure.kind === 'chain_link' ? ' stroke-dasharray="4,4"' : parcel.enclosure.kind === 'iron_railings' ? ' stroke-dasharray="2,4"' : '';
            out.push(`<polyline points="${yL + 2},${stY} ${yL + 2},${yT + 2} ${yL + totalW - 2},${yT + 2} ${yL + totalW - 2},${stY}" fill="none" stroke="${escXml(parcel.enclosure.kind === 'low_hedge' ? pal.treeStroke : pal.fenceStroke)}" stroke-width="3"${dashAttr}/>`);
          }
        }
        if (showProps) {
          for (const yp of parcel.props || []) {
            const px = yp.x * cellPx;
            const py = yp.y * cellPx;
            const pw = yp.w * cellPx;
            const ph = yp.h * cellPx;
            if (yp.type === 'tree') {
              out.push(`<circle cx="${px + pw * 0.5}" cy="${py + ph * 0.5}" r="${Math.min(pw, ph) * 0.45}" fill="${escXml(pal.treeFill)}" stroke="${escXml(pal.treeStroke)}" stroke-width="1.5"/>`);
            } else if (yp.type === 'well' || yp.type === 'smokestack' || yp.type === 'gas_lamp') {
              const cf = yp.type === 'smokestack' ? pal.hearthFill : yp.type === 'gas_lamp' ? pal.streetLine || '#fbbf24' : pal.poolFill;
              out.push(`<circle cx="${px + pw * 0.5}" cy="${py + ph * 0.5}" r="${Math.min(pw, ph) * 0.42}" fill="${escXml(cf)}" stroke="${escXml(pal.wallInner)}" stroke-width="2.2"/>`);
            } else if (yp.type === 'helipad') {
              const r = Math.min(pw, ph) * 0.45;
              out.push(`<circle cx="${px + pw * 0.5}" cy="${py + ph * 0.5}" r="${r}" fill="${escXml(pal.yardAsphalt || pal.streetFill)}" stroke="${escXml(pal.streetLine || pal.doorStroke)}" stroke-width="2.5"/>`);
              out.push(`<text x="${px + pw * 0.5}" y="${py + ph * 0.5}" font-family="${escXml(pal.fontFamily)}" font-size="${Math.round(r * 0.9)}" font-weight="800" text-anchor="middle" dominant-baseline="central" fill="${escXml(pal.streetLine || pal.doorStroke)}">H</text>`);
            } else {
              const fill = yp.type === 'garden_bed' ? pal.gardenFill : yp.type === 'vat' || yp.type === 'patio_pool' ? pal.poolFill : yp.type === 'car' ? pal.floor : pal.propFill;
              out.push(`<rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="${escXml(fill)}" stroke="${escXml(pal.propStroke)}" stroke-width="1.4"/>`);
            }
          }
        }
        if (showLabels) {
          out.push(`<text x="${mapW * 0.5}" y="${stY + stH * 0.5}" font-family="${escXml(pal.fontFamily)}" font-size="11" font-style="italic" font-weight="600" text-anchor="middle" dominant-baseline="central" fill="${escXml(pal.text)}">${escXml((floorplan.streetName || 'City Street').toUpperCase())}</text>`);
        }
      }
      out.push(`</g>`);
    }

    // Rooms
    if (floor.isOval) {
      out.push(`<ellipse cx="${mapW * 0.5}" cy="${mapH * 0.5}" rx="${mapW * 0.49}" ry="${mapH * 0.49}" fill="${escXml(pal.floorAlt)}" stroke="${escXml(pal.wall)}" stroke-width="5"/>`);
      if (floor.level >= 0) {
        out.push(`<ellipse cx="${mapW * 0.5}" cy="${mapH * 0.5}" rx="${mapW * 0.27}" ry="${mapH * 0.27}" fill="${escXml(pal.openAir)}" stroke="${escXml(pal.wallInner)}" stroke-width="2.5"/>`);
      }
    } else if (floor.isCircular) {
      out.push(`<circle cx="${mapW * 0.5}" cy="${mapH * 0.5}" r="${Math.min(mapW, mapH) * 0.48}" fill="${escXml(pal.floor)}" stroke="${escXml(pal.wall)}" stroke-width="5"/>`);
    } else {
      for (const rm of floor.rooms) {
        if (Array.isArray(rm.polygon) && rm.polygon.length >= 3) {
          const pts = rm.polygon.map((p) => `${p.x * cellPx},${p.y * cellPx}`).join(' ');
          out.push(`<polygon points="${pts}" fill="${escXml(roomFillFor(rm, floor, pal))}" stroke="${escXml(pal.wallInner)}" stroke-width="2.5"/>`);
        } else {
          out.push(`<rect x="${rm.x * cellPx}" y="${rm.y * cellPx}" width="${rm.w * cellPx}" height="${rm.h * cellPx}" fill="${escXml(roomFillFor(rm, floor, pal))}" stroke="${escXml(pal.wallInner)}" stroke-width="2.5"/>`);
        }
      }
    }

    // Embedded City Buildings on Landmarks
    if (Array.isArray(floor.embeddedBuildings) && floor.embeddedBuildings.length > 0) {
      out.push(`<g id="embedded-buildings">`);
      for (const emb of floor.embeddedBuildings) {
        if (!Array.isArray(emb.polygon) || emb.polygon.length < 3) continue;
        const pts = emb.polygon.map((p) => `${p.x * cellPx},${p.y * cellPx}`).join(' ');
        const fill = emb.isCistern ? pal.poolFill : emb.isTemple ? pal.floor : pal.floorAlt;
        out.push(`<polygon points="${pts}" fill="${escXml(fill)}" stroke="${escXml(pal.wall)}" stroke-width="3.5"${emb.isUpperGhost ? ' opacity="0.42"' : ''}/>`);
      }
      out.push(`</g>`);
    }

    // 5-ft Grid
    if (showGrid) {
      const cMin = showYard ? -parcel.padLeft : 0;
      const cMax = showYard ? floorplan.cols + parcel.padRight : floorplan.cols;
      const rMin = showYard ? -parcel.padTop : 0;
      const rMax = showYard ? floorplan.rows + parcel.padBottom : floorplan.rows;
      out.push(`<g id="combat-grid" stroke="${escXml(pal.grid)}" stroke-width="1">`);
      for (let c = cMin; c <= cMax; c++) {
        out.push(`<line x1="${c * cellPx}" y1="${rMin * cellPx}" x2="${c * cellPx}" y2="${rMax * cellPx}"/>`);
      }
      for (let r = rMin; r <= rMax; r++) {
        out.push(`<line x1="${cMin * cellPx}" y1="${r * cellPx}" x2="${cMax * cellPx}" y2="${r * cellPx}"/>`);
      }
      out.push(`</g>`);
    }

    // Props
    if (showProps) {
      out.push(`<g id="props">`);
      for (const rm of floor.rooms) {
        for (const p of rm.props || []) {
          const px = p.x * cellPx;
          const py = p.y * cellPx;
          const pw = p.w * cellPx;
          const ph = p.h * cellPx;
          const fill = p.type === 'pool' ? pal.poolFill : p.type === 'hearth' ? pal.hearthFill : pal.propFill;
          if (p.type === 'pillar') {
            out.push(`<circle cx="${px + pw * 0.5}" cy="${py + ph * 0.5}" r="${Math.max(4, pw * 0.5)}" fill="${escXml(pal.wall)}"/>`);
          } else if (p.type === 'helipad') {
            const r = Math.min(pw, ph) * 0.45;
            out.push(`<circle cx="${px + pw * 0.5}" cy="${py + ph * 0.5}" r="${r}" fill="${escXml(pal.yardAsphalt || pal.streetFill)}" stroke="${escXml(pal.streetLine || pal.doorStroke)}" stroke-width="2.5"/>`);
            out.push(`<text x="${px + pw * 0.5}" y="${py + ph * 0.5}" font-family="${escXml(pal.fontFamily)}" font-size="${Math.round(r * 0.9)}" font-weight="800" text-anchor="middle" dominant-baseline="central" fill="${escXml(pal.streetLine || pal.doorStroke)}">H</text>`);
          } else if (p.type === 'elevator') {
            out.push(`<rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="${escXml(pal.floorAlt)}" stroke="${escXml(pal.wall)}" stroke-width="1.8"/>`);
            out.push(`<text x="${px + pw * 0.5}" y="${py + ph * 0.5}" font-family="${escXml(pal.fontFamily)}" font-size="11" font-weight="700" text-anchor="middle" dominant-baseline="central" fill="${escXml(pal.doorStroke)}">ELV</text>`);
          } else if (p.type === 'market_stall') {
            out.push(`<rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="${escXml(pal.hearthFill)}" stroke="${escXml(pal.wall)}" stroke-width="1.5"/>`);
          } else if (p.type === 'market_pitch') {
            out.push(`<rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="none" stroke="${escXml(pal.wallInner)}" stroke-width="1.3" stroke-dasharray="4,3"/>`);
          } else if (p.type === 'fountain_monument') {
            out.push(`<circle cx="${px + pw * 0.5}" cy="${py + ph * 0.5}" r="${Math.min(pw, ph) * 0.45}" fill="${escXml(pal.poolFill)}" stroke="${escXml(pal.wall)}" stroke-width="1.8"/>`);
          } else if (p.type === 'boat') {
            out.push(`<ellipse cx="${px + pw * 0.5}" cy="${py + ph * 0.5}" rx="${pw * 0.48}" ry="${ph * 0.42}" fill="${escXml(pal.propFill)}" stroke="${escXml(pal.wall)}" stroke-width="1.6"/>`);
          } else {
            out.push(`<rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="${escXml(fill)}" stroke="${escXml(pal.propStroke)}" stroke-width="1.4"/>`);
          }
        }
      }
      out.push(`</g>`);
    }

    // Exterior walls (exact L/U/compound/landmark polygon + vertex towers if defined!)
    if (!floor.isCircular && !floor.isOval) {
      if (Array.isArray(floor.exteriorPolygon) && floor.exteriorPolygon.length >= 3) {
        const pts = floor.exteriorPolygon.map((p) => `${p.x * cellPx},${p.y * cellPx}`).join(' ');
        out.push(`<polygon points="${pts}" fill="none" stroke="${escXml(pal.wall)}" stroke-width="5"/>`);
      } else {
        out.push(`<rect x="0" y="0" width="${mapW}" height="${mapH}" fill="none" stroke="${escXml(pal.wall)}" stroke-width="5"/>`);
      }
    }
    if (Array.isArray(floor.towers) && floor.towers.length > 0) {
      out.push(`<g id="bastion-towers">`);
      for (const tw of floor.towers) {
        out.push(`<circle cx="${tw.x * cellPx}" cy="${tw.y * cellPx}" r="${(tw.r || 1.2) * cellPx}" fill="${escXml(pal.floorAlt)}" stroke="${escXml(pal.wall)}" stroke-width="3.5"/>`);
      }
      out.push(`</g>`);
    }

    // Doors
    out.push(`<g id="doors">`);
    for (const d of floor.doors || []) {
      const dx = d.x * cellPx;
      const dy = d.y * cellPx;
      const col = d.kind === 'secret' ? pal.secretStroke : pal.doorStroke;
      if (d.orientation === 'h') {
        out.push(`<line x1="${dx + cellPx * 0.12}" y1="${dy}" x2="${dx + cellPx * 0.88}" y2="${dy}" stroke="${escXml(pal.doorFill)}" stroke-width="6"/>`);
        out.push(`<line x1="${dx + cellPx * 0.12}" y1="${dy}" x2="${dx + cellPx * 0.88}" y2="${dy - cellPx * 0.25}" stroke="${escXml(col)}" stroke-width="2.5"/>`);
      } else {
        out.push(`<line x1="${dx}" y1="${dy + cellPx * 0.12}" x2="${dx}" y2="${dy + cellPx * 0.88}" stroke="${escXml(pal.doorFill)}" stroke-width="6"/>`);
        out.push(`<line x1="${dx}" y1="${dy + cellPx * 0.12}" x2="${dx + cellPx * 0.25}" y2="${dy + cellPx * 0.88}" stroke="${escXml(col)}" stroke-width="2.5"/>`);
      }
    }
    out.push(`</g>`);

    // Labels
    if (showLabels) {
      out.push(`<g id="room-labels" font-family="${escXml(pal.fontFamily)}" font-size="12" font-weight="700" text-anchor="middle" dominant-baseline="central" paint-order="stroke">`);
      for (const rm of floor.rooms) {
        if (rm.kind === 'stairwell') continue;
        out.push(`<text x="${(rm.x + rm.w * 0.5) * cellPx}" y="${(rm.y + rm.h * 0.5) * cellPx}" fill="${escXml(pal.text)}" stroke="${escXml(pal.textHalo)}" stroke-width="3.5">${escXml(rm.name)}</text>`);
      }
      out.push(`</g>`);
    }

    out.push(`</g>`);
    const svgCellFt = floorplan.cellFeet || 5;
    const svgCellM = floorplan.cellMeters || 1.5;
    out.push(`<text x="${pad}" y="${height - 14}" font-family="${escXml(pal.fontFamily)}" font-size="11" fill="${escXml(pal.text)}">Scale: 1 square = ${svgCellFt} ft (${svgCellM} m) · ${Number(outCols.toFixed(1))}×${Number(outRows.toFixed(1))} squares (${Math.round(outCols * svgCellFt)}×${Math.round(outRows * svgCellFt)} ft${showYard ? ' incl. parcel/yard' : ''})</text>`);
    out.push(`</svg>`);
    return out.join('\n');
  }

  CityGen.ui = CityGen.ui || {};
  CityGen.ui.floorplan = {
    getFloorplanPalette,
    describeProp,
    describeDoor,
    hitTestFloorplan,
    renderFloorplanCanvas,
    exportFloorplanPNG,
    generateFloorplanSVG
  };
})(globalThis.CityGen = globalThis.CityGen || {});
