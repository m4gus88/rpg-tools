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
    slipway: { kind: 'Timber Cradle · Difficult Terrain', note: 'Sloped heavy oak keel-blocks holding a ship hull under construction or repair.' }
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
    const vttMode = Boolean(options.vttMode);

    const cols = floorplan.cols;
    const rows = floorplan.rows;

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

    const pad = vttMode ? 0 : 42;
    const cellPx = vttMode
      ? Math.min(cssW / cols, cssH / rows)
      : Math.floor(Math.min((cssW - pad * 2) / cols, (cssH - pad * 2) / rows));
    const mapW = cols * cellPx;
    const mapH = rows * cellPx;
    const ox = (cssW - mapW) * 0.5;
    const oy = (cssH - mapH) * 0.5;

    ctx.save();
    ctx.translate(ox, oy);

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
        ctx.fillStyle = roomFillFor(rm, floor, pal);
        ctx.fillRect(rm.x * cellPx, rm.y * cellPx, rm.w * cellPx, rm.h * cellPx);

        // Subtle diagonal courtyard paving lines for open-air courts
        if (rm.isOpenAir) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(rm.x * cellPx, rm.y * cellPx, rm.w * cellPx, rm.h * cellPx);
          ctx.clip();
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
          if (prop.type === 'stairs_up' || prop.type === 'stairs_down') {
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
      // Interior partition walls
      ctx.strokeStyle = pal.wallInner;
      ctx.lineWidth = Math.max(2.2, cellPx * 0.08);
      for (const rm of floor.rooms) {
        ctx.strokeRect(rm.x * cellPx, rm.y * cellPx, rm.w * cellPx, rm.h * cellPx);
      }
      // Heavy exterior load-bearing walls
      ctx.strokeStyle = pal.wall;
      ctx.lineWidth = Math.max(4.2, cellPx * 0.14);
      ctx.strokeRect(0, 0, mapW, mapH);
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
        const rx = (rm.x + rm.w * 0.5) * cellPx;
        const ry = (rm.y + rm.h * 0.5) * cellPx;
        ctx.strokeStyle = pal.textHalo;
        ctx.strokeText(rm.name, rx, ry);
        ctx.fillStyle = pal.text;
        ctx.fillText(rm.name, rx, ry);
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
      if (target.type === 'room' && target.item) {
        const rm = target.item;
        drawHighlightBox(rm.x * cellPx, rm.y * cellPx, rm.w * cellPx, rm.h * cellPx, isSel);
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
          ctx.fillStyle = occ.employmentStatus === 'underworld' ? pal.tokenCrim : pal.tokenFill;
          ctx.fill();
          ctx.strokeStyle = isSel ? '#ffffff' : pal.textHalo;
          ctx.lineWidth = isSel ? 2.6 : 2;
          ctx.stroke();

          ctx.fillStyle = pal.tokenText;
          ctx.font = `700 ${Math.max(7.5, Math.round(tokR * (occ.initials.length > 2 ? 0.72 : 0.85)))}px ${pal.fontFamily}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(occ.initials || '?', tx, ty + 0.5);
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
      ctx.fillText(
        `1 square = 5 ft (1.5 m) · ${cols} × ${rows} squares (${floorplan.widthFeet} × ${floorplan.depthFeet} ft) · Shape: ${floorplan.footprintShape || 'rect'}`,
        14,
        cssH - 10
      );
      ctx.textAlign = 'right';
      ctx.fillText('STREET ENTRANCE ▼', cssW - 14, cssH - 10);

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
    return { ox, oy, cellPx, mapW, mapH, cols, rows };
  }

  /**
   * Hit-test a canvas pixel coordinate (sx, sy) against tokens, props, doors, and rooms.
   */
  function hitTestFloorplan(floorplan, floorIndex, sx, sy, metrics, opts) {
    if (!floorplan || !metrics) return null;
    const floor = floorplan.floors[floorIndex] || floorplan.floors[0];
    if (!floor) return null;

    const options = opts || {};
    const showTokens = options.showTokens !== false;
    const showProps = options.showProps !== false;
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

    // 2. Props & Stairs
    if (showProps) {
      const pad = 4 / cellPx;
      for (const rm of floor.rooms) {
        for (const p of rm.props || []) {
          if (gx >= p.x - pad && gx <= p.x + p.w + pad && gy >= p.y - pad && gy <= p.y + p.h + pad) {
            return { type: 'prop', item: p, room: rm };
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

    // 4. Rooms
    for (const rm of floor.rooms) {
      if (gx >= rm.x && gx <= rm.x + rm.w && gy >= rm.y && gy <= rm.y + rm.h) {
        return { type: 'room', item: rm, room: rm };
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
    const w = floorplan.cols * pxPerSquare;
    const h = floorplan.rows * pxPerSquare;

    const off = document.createElement('canvas');
    renderFloorplanCanvas(off, floorplan, floorIndex, {
      themeId: options.themeId || 'clean',
      showGrid: options.showGrid !== false,
      showLabels: options.showLabels !== false,
      showProps: options.showProps !== false,
      showTokens: Boolean(options.showTokens),
      vttMode: true,
      width: w,
      height: h
    });

    const slug = CityGen.exporter.slugify(`${floorplan.buildingName}-${floor.label}`);
    const fname = `${slug}-${floorplan.cols}x${floorplan.rows}.png`;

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
    const cellPx = options.cellPx || 60;
    const pad = 44;
    const mapW = floorplan.cols * cellPx;
    const mapH = floorplan.rows * cellPx;
    const width = mapW + pad * 2;
    const height = mapH + pad * 2 + 28;

    const out = [];
    out.push(`<?xml version="1.0" encoding="UTF-8"?>`);
    out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`);
    out.push(`<rect width="${width}" height="${height}" fill="${escXml(pal.bg)}"/>`);
    out.push(`<text x="${pad}" y="26" font-family="${escXml(pal.fontFamily)}" font-size="16" font-weight="700" fill="${escXml(pal.text)}">${escXml(floorplan.buildingName)} — ${escXml(floor.label)}</text>`);
    out.push(`<g transform="translate(${pad}, ${pad})">`);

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
        out.push(`<rect x="${rm.x * cellPx}" y="${rm.y * cellPx}" width="${rm.w * cellPx}" height="${rm.h * cellPx}" fill="${escXml(roomFillFor(rm, floor, pal))}" stroke="${escXml(pal.wallInner)}" stroke-width="2.5"/>`);
      }
    }

    // 5-ft Grid
    if (showGrid) {
      out.push(`<g id="combat-grid" stroke="${escXml(pal.grid)}" stroke-width="1">`);
      for (let c = 0; c <= floorplan.cols; c++) {
        out.push(`<line x1="${c * cellPx}" y1="0" x2="${c * cellPx}" y2="${mapH}"/>`);
      }
      for (let r = 0; r <= floorplan.rows; r++) {
        out.push(`<line x1="0" y1="${r * cellPx}" x2="${mapW}" y2="${r * cellPx}"/>`);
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
          } else {
            out.push(`<rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="${escXml(fill)}" stroke="${escXml(pal.propStroke)}" stroke-width="1.4"/>`);
          }
        }
      }
      out.push(`</g>`);
    }

    // Exterior walls
    if (!floor.isCircular && !floor.isOval) {
      out.push(`<rect x="0" y="0" width="${mapW}" height="${mapH}" fill="none" stroke="${escXml(pal.wall)}" stroke-width="5"/>`);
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
    out.push(`<text x="${pad}" y="${height - 14}" font-family="${escXml(pal.fontFamily)}" font-size="11" fill="${escXml(pal.text)}">Scale: 1 square = 5 ft (1.5 m) · ${floorplan.cols}×${floorplan.rows} squares (${floorplan.widthFeet}×${floorplan.depthFeet} ft)</text>`);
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
