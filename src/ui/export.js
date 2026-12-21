/**
 * Offline Export Suite (Phase 5B — also provides shared download helpers for Phase 5C).
 *  - High-DPI PNG City Map Export (via viewport.renderToCanvas with Title Cartouche & Scale Bar)
 *  - Crisp Vector SVG City Map Export (pure zero-DOM string generator, honors active theme & layers)
 *  - Obsidian-Ready Markdown GM Dossier Export (YAML frontmatter, callouts, tables, factions, NPCs)
 *  - Portable JSON Download Helper
 */
(function (CityGen) {
  'use strict';

  function fmt(num) {
    return Number(num || 0).toLocaleString('en-US');
  }

  function slugify(str) {
    return (
      String(str || 'settlement')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 60) || 'settlement'
    );
  }

  function escXml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function num(n) {
    return Number(n || 0).toFixed(1);
  }

  /**
   * Reusable browser file download helper (100% offline, works on file://).
   */
  function triggerDownload(filename, dataOrBlob, mimeType) {
    if (typeof document === 'undefined' || typeof URL === 'undefined') return false;
    const blob =
      dataOrBlob instanceof Blob
        ? dataOrBlob
        : new Blob([dataOrBlob], { type: mimeType || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return true;
  }

  /**
   * Export current settlement map as a High-DPI PNG (default 2400 × 1800)
   * matching the active map theme and visible layers, with title cartouche & scale bar.
   */
  function exportMapPNG(viewport, state, opts) {
    if (!viewport || !state || !state.manifest || typeof document === 'undefined') return false;
    const options = opts || {};
    const width = options.width || 2400;
    const height = options.height || 1800;

    const off = document.createElement('canvas');
    off.width = width;
    off.height = height;
    viewport.renderToCanvas(off, width, height, {
      includeCartouche: true,
      includeScaleBar: true
    });

    const cityName = (state.buildingData && state.buildingData.settlementName) || state.manifest.meta.seed;
    const themeId = viewport.themeId || 'clean';
    const filename = `${slugify(cityName)}-${themeId}.png`;

    if (typeof off.toBlob === 'function') {
      off.toBlob((blob) => {
        if (blob) triggerDownload(filename, blob, 'image/png');
      }, 'image/png');
    } else {
      const dataUrl = off.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    return filename;
  }

  /**
   * Generate a standalone, print-ready Vector SVG string of the city map.
   * Pure zero-DOM function (verifiable in headless Node.js).
   */
  function generateMapSVG(state, opts) {
    if (!state || !state.manifest || !state.terrain || !state.layout) {
      throw new Error('Cannot export SVG: incomplete city scene.');
    }
    const options = opts || {};
    const width = options.width || 1600;
    const height = options.height || 1200;
    const theme = CityGen.ui.getMapTheme(options.themeId || 'clean');
    const layers = Object.assign(
      {
        terrain: true,
        contours: true,
        districts: true,
        roads: true,
        buildings: true,
        walls: true,
        landmarks: true,
        routes: true,
        streetLabels: false,
        gateLabels: true,
        geoLabels: true,
        grid: false
      },
      options.layers || {}
    );

    const { manifest, terrain, layout, buildingData, geoLabels } = state;
    const civic = terrain.anchors.civicCenter;
    const r = Math.max(layout.meta.urbanRadius * 1.48, 190);
    const zoom = Math.min(width, height) * 0.43 / r;
    const cx = civic.x;
    const cy = civic.y;

    const toS = (wx, wy) => ({
      x: (wx - cx) * zoom + width * 0.5,
      y: (wy - cy) * zoom + height * 0.5
    });

    const ptsStr = (pts) =>
      pts
        .map((p) => {
          const s = toS(p.x, p.y);
          return `${num(s.x)},${num(s.y)}`;
        })
        .join(' ');

    const out = [];
    out.push(`<?xml version="1.0" encoding="UTF-8"?>`);
    out.push(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`
    );
    out.push(`<defs>`);
    out.push(`<clipPath id="map-clip"><rect x="18" y="18" width="${width - 36}" height="${height - 36}"/></clipPath>`);
    out.push(`</defs>`);

    // 1. Backdrop
    const landRgb = theme.terrain.lowLand;
    const landHex = `rgb(${landRgb[0]},${landRgb[1]},${landRgb[2]})`;
    out.push(`<rect width="${width}" height="${height}" fill="${escXml(theme.backdrop)}"/>`);
    out.push(`<g clip-path="url(#map-clip)">`);
    if (layers.terrain) {
      out.push(`<rect x="18" y="18" width="${width - 36}" height="${height - 36}" fill="${landHex}"/>`);

      // Sea/Lake backdrop approximation using water triangles/shoreline + contours
      const waterRgb = theme.terrain.shallowWater;
      const waterHex = `rgb(${waterRgb[0]},${waterRgb[1]},${waterRgb[2]})`;

      // Fill coarse water cells cleanly for SVG fidelity
      const gridSize = terrain.grid.size;
      const wr = terrain.meta.worldRadius;
      const cellWorld = (wr * 2) / gridSize;
      const cellPx = cellWorld * zoom + 0.8;
      const elev = terrain.grid.elevation;
      const step = 2;
      const waterRects = [];
      for (let j = 0; j < gridSize; j += step) {
        for (let i = 0; i < gridSize; i += step) {
          const h = elev[j * gridSize + i];
          if (h <= 0) {
            const wx = -wr + (i / gridSize) * wr * 2;
            const wy = -wr + (j / gridSize) * wr * 2;
            const sp = toS(wx, wy);
            if (sp.x > -cellPx * step && sp.x < width + cellPx * step && sp.y > -cellPx * step && sp.y < height + cellPx * step) {
              waterRects.push(
                `<rect x="${num(sp.x)}" y="${num(sp.y)}" width="${num(cellPx * step)}" height="${num(cellPx * step)}"/>`
              );
            }
          }
        }
      }
      if (waterRects.length > 0) {
        out.push(`<g id="water-cells" fill="${waterHex}">${waterRects.join('')}</g>`);
      }

      // Contours
      if (layers.contours && terrain.contours.length > 0) {
        const majorD = [];
        const minorD = [];
        for (let i = 0; i < terrain.contours.length; i++) {
          const target = i % 2 === 0 ? majorD : minorD;
          for (const seg of terrain.contours[i].segments) {
            const p1 = toS(seg.x1, seg.y1);
            const p2 = toS(seg.x2, seg.y2);
            target.push(`M${num(p1.x)} ${num(p1.y)}L${num(p2.x)} ${num(p2.y)}`);
          }
        }
        out.push(`<g id="contours" fill="none" stroke-linecap="round">`);
        if (minorD.length) out.push(`<path d="${minorD.join('')}" stroke="${escXml(theme.contourMinor)}" stroke-width="0.9"/>`);
        if (majorD.length) out.push(`<path d="${majorD.join('')}" stroke="${escXml(theme.contourMajor)}" stroke-width="1.35"/>`);
        out.push(`</g>`);
      }

      // Shoreline
      if (terrain.shorelineSegments.length > 0) {
        const shoreD = terrain.shorelineSegments.map((s) => {
          const p1 = toS(s.x1, s.y1);
          const p2 = toS(s.x2, s.y2);
          return `M${num(p1.x)} ${num(p1.y)}L${num(p2.x)} ${num(p2.y)}`;
        });
        out.push(`<path id="shoreline" d="${shoreD.join('')}" fill="none" stroke="${escXml(theme.shoreline)}" stroke-width="2" stroke-linecap="round"/>`);
      }

      // River
      if (terrain.river && terrain.river.points.length >= 2) {
        const rPts = ptsStr(terrain.river.points);
        const rw = terrain.river.baseWidth * zoom;
        out.push(`<g id="river" fill="none" stroke-linecap="round" stroke-linejoin="round">`);
        out.push(`<polyline points="${rPts}" stroke="${escXml(theme.riverBank)}" stroke-width="${num(rw + 3.4)}"/>`);
        out.push(`<polyline points="${rPts}" stroke="${escXml(theme.riverFill)}" stroke-width="${num(rw)}"/>`);
        out.push(`</g>`);
      }
    }

    // 2. Districts
    if (layers.districts && layout.districts.length > 0) {
      out.push(`<g id="districts">`);
      for (const dist of layout.districts) {
        const fill = theme.districtFills[dist.zone] || theme.districtFills.residential;
        out.push(
          `<polygon points="${ptsStr(dist.polygon)}" fill="${escXml(fill)}" stroke="${escXml(theme.districtStroke)}" stroke-width="1.1" stroke-dasharray="5,5"/>`
        );
      }
      out.push(`</g>`);
    }

    // 2.5 Historic Wall Rings (from earlier eras)
    if (layers.walls && Array.isArray(layout.historicWallRings) && layout.historicWallRings.length > 0) {
      const hRingCol = theme.id === 'blueprint' ? 'rgba(253,224,71,0.55)' : 'rgba(180,83,9,0.48)';
      out.push(`<g id="historic-wall-rings" fill="none">`);
      for (const ring of layout.historicWallRings) {
        if (!ring.polygon || ring.polygon.length < 3) continue;
        out.push(`<polygon points="${ptsStr(ring.polygon)}" stroke="${hRingCol}" stroke-width="2.6" stroke-dasharray="9,6"/>`);
      }
      out.push(`</g>`);
    }

    // 3. Roads, Sea Lanes & Bridges
    if (layers.roads) {
      out.push(`<g id="roads" fill="none" stroke-linecap="round" stroke-linejoin="round">`);
      if (layers.routes) {
        for (const route of layout.externalRoutes || []) {
          if (route.type !== 'sea_lane' || route.points.length < 2) continue;
          out.push(
            `<polyline points="${ptsStr(route.points)}" stroke="${escXml(theme.seaLane)}" stroke-width="2" stroke-dasharray="8,6"/>`
          );
        }
      }
      const order = ['lane', 'secondary', 'arterial', 'highway'];
      for (const pass of ['casing', 'fill']) {
        for (const tier of order) {
          if (tier === 'highway' && !layers.routes) continue;
          const spec = theme.roads[tier];
          const w = pass === 'casing' ? spec.casing * Math.max(0.75, zoom) : spec.fill * Math.max(0.75, zoom);
          const col = pass === 'casing' ? spec.casingColor : spec.fillColor;
          for (const road of layout.roads) {
            if (road.tier !== tier || road.points.length < 2) continue;
            out.push(`<polyline points="${ptsStr(road.points)}" stroke="${escXml(col)}" stroke-width="${num(w)}"/>`);
          }
        }
      }
      for (const br of layout.bridges || []) {
        const a = toS(br.a.x, br.a.y);
        const b = toS(br.b.x, br.b.y);
        const bw = Math.max(4, br.width * zoom);
        out.push(`<line x1="${num(a.x)}" y1="${num(a.y)}" x2="${num(b.x)}" y2="${num(b.y)}" stroke="${escXml(theme.bridgeCasing)}" stroke-width="${num(bw + 3)}" stroke-linecap="butt"/>`);
        out.push(`<line x1="${num(a.x)}" y1="${num(a.y)}" x2="${num(b.x)}" y2="${num(b.y)}" stroke="${escXml(theme.bridgeFill)}" stroke-width="${num(bw * 0.65)}" stroke-linecap="butt"/>`);
      }
      out.push(`</g>`);
    }

    // 3.5 Railway Corridors (Industrial+)
    if (layers.roads && Array.isArray(layout.railways) && layout.railways.length > 0) {
      const railCol = theme.id === 'blueprint' ? '#fde047' : theme.id === 'parchment' ? '#3b2819' : '#1e293b';
      out.push(`<g id="railways" fill="none">`);
      for (const rail of layout.railways) {
        if (!rail.points || rail.points.length < 2) continue;
        const pStr = ptsStr(rail.points);
        out.push(`<polyline points="${pStr}" stroke="${railCol}" stroke-width="2.6"/>`);
        out.push(`<polyline points="${pStr}" stroke="${railCol}" stroke-width="7.5" stroke-dasharray="2,9"/>`);
      }
      out.push(`</g>`);
    }

    // 4. Landmark Grounds
    if (layers.landmarks && layout.landmarks.length > 0) {
      const lmc = theme.landmarks;
      out.push(`<g id="landmarks">`);
      for (const lm of layout.landmarks) {
        const p = toS(lm.point.x, lm.point.y);
        const rr = lm.radius * zoom;
        if (lm.kind === 'civic') {
          if (Array.isArray(lm.polygon) && lm.polygon.length >= 3) {
            out.push(`<polygon points="${ptsStr(lm.polygon)}" fill="${escXml(lmc.civicFill)}" stroke="${escXml(lmc.civicStroke)}" stroke-width="1.8"/>`);
          } else {
            const w = rr * 1.45;
            const h = rr * 1.05;
            out.push(`<rect x="${num(p.x - w * 0.5)}" y="${num(p.y - h * 0.5)}" width="${num(w)}" height="${num(h)}" fill="${escXml(lmc.civicFill)}" stroke="${escXml(lmc.civicStroke)}" stroke-width="1.8"/>`);
          }
        } else if (lm.kind === 'citadel') {
          if (Array.isArray(lm.polygon) && lm.polygon.length >= 3) {
            out.push(`<polygon points="${ptsStr(lm.polygon)}" fill="${escXml(lmc.citadelFill)}" stroke="${escXml(lmc.citadelStroke)}" stroke-width="2.2"/>`);
          } else {
            out.push(`<circle cx="${num(p.x)}" cy="${num(p.y)}" r="${num(rr)}" fill="${escXml(lmc.citadelFill)}" stroke="${escXml(lmc.citadelStroke)}" stroke-width="2.2"/>`);
          }
        } else if (lm.kind === 'harbor' && lm.waterDir) {
          const wd = lm.waterDir;
          const perp = { x: -wd.y, y: wd.x };
          const pierLen = lm.radius * 1.35;
          for (const side of [-0.7, 0, 0.7]) {
            const bPt = { x: lm.point.x + perp.x * (lm.radius * side), y: lm.point.y + perp.y * (lm.radius * side) };
            const ePt = { x: bPt.x + wd.x * pierLen, y: bPt.y + wd.y * pierLen };
            const s1 = toS(bPt.x, bPt.y);
            const s2 = toS(ePt.x, ePt.y);
            out.push(`<line x1="${num(s1.x)}" y1="${num(s1.y)}" x2="${num(s2.x)}" y2="${num(s2.y)}" stroke="${escXml(lmc.harborStroke)}" stroke-width="3.2"/>`);
          }
        } else if (lm.kind === 'necropolis') {
          if (Array.isArray(lm.polygon) && lm.polygon.length >= 3) {
            out.push(`<polygon points="${ptsStr(lm.polygon)}" fill="${escXml(lmc.necropolisFill)}" stroke="${escXml(lmc.necropolisStroke)}" stroke-width="1.4" stroke-dasharray="4,4"/>`);
          } else {
            out.push(`<circle cx="${num(p.x)}" cy="${num(p.y)}" r="${num(rr * 0.85)}" fill="${escXml(lmc.necropolisFill)}" stroke="${escXml(lmc.necropolisStroke)}" stroke-width="1.4" stroke-dasharray="4,4"/>`);
          }
        }
      }
      for (const ruin of layout.historicRuins || []) {
        if (!ruin.point) continue;
        const p = toS(ruin.point.x, ruin.point.y);
        const rr = (ruin.radius || 14) * zoom;
        out.push(`<ellipse cx="${num(p.x)}" cy="${num(p.y)}" rx="${num(rr)}" ry="${num(rr * 0.76)}" fill="rgba(180,83,9,0.16)" stroke="#92400e" stroke-width="1.6" stroke-dasharray="5,4"/>`);
      }
      out.push(`</g>`);
    }

    // 4.5 Cadastral Parcel Limits (when enabled)
    if (layers.parcels && buildingData && buildingData.buildings.length > 0) {
      const pStroke =
        theme.id === 'blueprint'
          ? 'rgba(147,197,253,0.42)'
          : theme.id === 'parchment'
            ? 'rgba(120,86,52,0.38)'
            : 'rgba(100,116,139,0.42)';
      const pFill =
        theme.id === 'blueprint'
          ? 'rgba(30,58,138,0.10)'
          : theme.id === 'parchment'
            ? 'rgba(180,142,92,0.08)'
            : 'rgba(148,163,184,0.09)';
      out.push(`<g id="parcels" fill="${pFill}" stroke="${pStroke}" stroke-width="0.9" stroke-dasharray="4,3">`);
      for (const b of buildingData.buildings) {
        if (!b.parcel || !b.parcel.polygon || b.parcel.polygon.length < 3) continue;
        out.push(`<polygon points="${ptsStr(b.parcel.polygon)}"/>`);
      }
      out.push(`</g>`);
    }

    // 5. Buildings
    if (layers.buildings && buildingData && buildingData.buildings.length > 0) {
      out.push(`<g id="buildings" stroke-width="1">`);
      for (const b of buildingData.buildings) {
        const pal = theme.buildings[b.category] || theme.buildings.residential;
        const sp = toS(b.x, b.y);
        const bw = b.width * zoom;
        const bd = b.depth * zoom;
        const deg = (b.angle * 180) / Math.PI;
        if (b.shape === 'round') {
          out.push(`<circle cx="${num(sp.x)}" cy="${num(sp.y)}" r="${num(bw * 0.5)}" fill="${escXml(pal.fill)}" stroke="${escXml(pal.stroke)}"/>`);
        } else if (b.shape === 'oval') {
          out.push(`<g transform="translate(${num(sp.x)},${num(sp.y)}) rotate(${num(deg)})">`);
          out.push(`<ellipse rx="${num(bw * 0.5)}" ry="${num(bd * 0.5)}" fill="${escXml(pal.fill)}" stroke="${escXml(pal.stroke)}"/>`);
          out.push(`<ellipse rx="${num(bw * 0.28)}" ry="${num(bd * 0.28)}" fill="${escXml(theme.ovalInnerFill)}" stroke="${escXml(pal.stroke)}"/>`);
          out.push(`</g>`);
        } else if (b.shape === 'l_shape') {
          const hw = bw * 0.5;
          const hd = bd * 0.5;
          const wx = -hw + bw * 0.44;
          const wy = -hd + bd * 0.46;
          out.push(`<g transform="translate(${num(sp.x)},${num(sp.y)}) rotate(${num(deg)})">`);
          out.push(`<polygon points="${num(-hw)},${num(-hd)} ${num(hw)},${num(-hd)} ${num(hw)},${num(wy)} ${num(wx)},${num(wy)} ${num(wx)},${num(hd)} ${num(-hw)},${num(hd)}" fill="${escXml(pal.fill)}" stroke="${escXml(pal.stroke)}"/>`);
          out.push(`</g>`);
        } else if (b.shape === 'u_shape') {
          const hw = bw * 0.5;
          const hd = bd * 0.5;
          const ix = bw * 0.22;
          const iy = -hd + bd * 0.42;
          out.push(`<g transform="translate(${num(sp.x)},${num(sp.y)}) rotate(${num(deg)})">`);
          out.push(`<polygon points="${num(-hw)},${num(-hd)} ${num(hw)},${num(-hd)} ${num(hw)},${num(hd)} ${num(ix)},${num(hd)} ${num(ix)},${num(iy)} ${num(-ix)},${num(iy)} ${num(-ix)},${num(hd)} ${num(-hw)},${num(hd)}" fill="${escXml(pal.fill)}" stroke="${escXml(pal.stroke)}"/>`);
          out.push(`</g>`);
        } else {
          out.push(`<g transform="translate(${num(sp.x)},${num(sp.y)}) rotate(${num(deg)})">`);
          out.push(`<rect x="${num(-bw * 0.5)}" y="${num(-bd * 0.5)}" width="${num(bw)}" height="${num(bd)}" fill="${escXml(pal.fill)}" stroke="${escXml(pal.stroke)}"/>`);
          if (b.shape === 'courtyard' && bw >= 8) {
            out.push(`<rect x="${num(-bw * 0.22)}" y="${num(-bd * 0.21)}" width="${num(bw * 0.44)}" height="${num(bd * 0.42)}" fill="${escXml(theme.courtyardFill)}" stroke="${escXml(pal.stroke)}"/>`);
          }
          out.push(`</g>`);
        }
      }
      out.push(`</g>`);
    }

    // 6. Fortifications (Walls, Towers, Gatehouses)
    if (layers.walls && layout.fortifications && layout.fortifications.wallPolygon.length >= 3) {
      const f = layout.fortifications;
      const wc = theme.walls;
      const isCeltic = layout.meta.cultureId === 'celtic';
      out.push(`<g id="fortifications" stroke-linejoin="round">`);
      if (f.outerWallPolygon && f.outerWallPolygon.length >= 3) {
        out.push(`<polygon points="${ptsStr(f.outerWallPolygon)}" fill="none" stroke="${escXml(wc.outer)}" stroke-width="2.4"/>`);
      }
      if (f.wallType === 'none') {
        out.push(`<polygon points="${ptsStr(f.wallPolygon)}" fill="none" stroke="${escXml(wc.pomerium)}" stroke-width="1.8" stroke-dasharray="7,6"/>`);
      } else if (f.wallType === 'metro_beltway') {
        out.push(`<polygon points="${ptsStr(f.wallPolygon)}" fill="none" stroke="#334155" stroke-width="8.4"/>`);
        out.push(`<polygon points="${ptsStr(f.wallPolygon)}" fill="none" stroke="#64748b" stroke-width="6"/>`);
        out.push(`<polygon points="${ptsStr(f.wallPolygon)}" fill="none" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="8,5"/>`);
      } else if (f.wallType === 'ring_boulevard') {
        out.push(`<polygon points="${ptsStr(f.wallPolygon)}" fill="none" stroke="#475569" stroke-width="7"/>`);
        out.push(`<polygon points="${ptsStr(f.wallPolygon)}" fill="none" stroke="#f1efe8" stroke-width="4.4"/>`);
        out.push(`<polygon points="${ptsStr(f.wallPolygon)}" fill="none" stroke="#65a30d" stroke-width="1.8" stroke-dasharray="8,4"/>`);
      } else {
        const wCol = f.wallType === 'palisade' ? wc.palisade : isCeltic ? wc.celtic : wc.stone;
        out.push(`<polygon points="${ptsStr(f.wallPolygon)}" fill="none" stroke="${escXml(wCol)}" stroke-width="${f.wallType === 'double_wall_citadel' ? 4.8 : 4}"/>`);
        for (const t of f.towers || []) {
          const tp = toS(t.x, t.y);
          out.push(`<rect x="${num(tp.x - 3.2)}" y="${num(tp.y - 3.2)}" width="6.4" height="6.4" fill="${escXml(wCol)}"/>`);
        }
        for (const g of f.gates || []) {
          const gp = toS(g.point.x, g.point.y);
          out.push(`<rect x="${num(gp.x - 5)}" y="${num(gp.y - 5)}" width="10" height="10" fill="${escXml(wc.gateFill)}" stroke="${escXml(wc.gateStroke)}" stroke-width="1.6"/>`);
        }
      }
      out.push(`</g>`);
    }

    // 7. Labels (Landmarks, Gates, Bridges, Districts, Geography)
    const lbl = theme.labels;
    const ff = theme.fontFamily;
    out.push(`<g id="labels" font-family="${escXml(ff)}" text-anchor="middle" dominant-baseline="central" paint-order="stroke" stroke-linejoin="round">`);
    if (layers.landmarks) {
      for (const lm of layout.landmarks) {
        let wy = lm.point.y;
        if (lm.kind === 'citadel') wy = lm.point.y - lm.radius - 12 / zoom;
        else if (lm.kind === 'harbor') wy = lm.point.y - lm.radius * 0.85;
        const p = toS(lm.point.x, wy);
        const col = lm.kind === 'citadel' ? lbl.landmarkCitadel : lm.kind === 'harbor' ? lbl.landmarkHarbor : lm.kind === 'necropolis' ? lbl.landmarkNecropolis : lbl.landmarkCivic;
        out.push(`<text x="${num(p.x)}" y="${num(p.y)}" font-size="13" font-weight="700" fill="${escXml(col)}" stroke="${escXml(lbl.halo)}" stroke-width="4">${escXml(lm.name)}</text>`);
      }
    }
    if (layers.walls && layers.gateLabels && layout.fortifications.wallType !== 'none') {
      for (const g of layout.fortifications.gates) {
        const p = toS(g.point.x, g.point.y);
        out.push(`<text x="${num(p.x)}" y="${num(p.y - 14)}" font-size="11.5" font-weight="700" fill="${escXml(lbl.gate)}" stroke="${escXml(lbl.halo)}" stroke-width="3.5">${escXml(g.name)}</text>`);
      }
    }
    if (layers.roads && (layers.gateLabels || layers.streetLabels)) {
      for (const br of layout.bridges || []) {
        const p = toS(br.center.x, br.center.y);
        out.push(`<text x="${num(p.x)}" y="${num(p.y - 14)}" font-size="11.5" font-weight="700" fill="${escXml(lbl.landmarkHarbor)}" stroke="${escXml(lbl.halo)}" stroke-width="3.5">${escXml(br.name)}</text>`);
      }
    }
    if (layers.districts) {
      for (const d of layout.districts) {
        const p = toS(d.centroid.x, d.centroid.y);
        out.push(`<text x="${num(p.x)}" y="${num(p.y + 16)}" font-size="11.5" font-weight="600" fill="${escXml(lbl.district)}" stroke="${escXml(lbl.districtHalo)}" stroke-width="3.5">${escXml(d.name.toUpperCase())}</text>`);
      }
    }
    if (layers.geoLabels && Array.isArray(geoLabels)) {
      for (const gl of geoLabels) {
        const p = toS(gl.x, gl.y);
        const st = lbl.geo[gl.style] || lbl.geo.plains;
        if (p.x < 40 || p.x > width - 40 || p.y < 40 || p.y > height - 40) continue;
        out.push(`<text x="${num(p.x)}" y="${num(p.y)}" font-size="13" font-style="italic" font-weight="600" fill="${escXml(st.color)}" stroke="${escXml(st.halo)}" stroke-width="3.8">${escXml(gl.name)}</text>`);
      }
    }
    out.push(`</g>`);
    out.push(`</g>`); // end map-clip

    // 8. Cartographic Border Frame, Title Cartouche, Compass Rose & Scale Bar
    out.push(`<rect x="18" y="18" width="${width - 36}" height="${height - 36}" fill="none" stroke="${escXml(theme.mapBorder)}" stroke-width="2"/>`);
    if (theme.doubleFrame) {
      out.push(`<rect x="24" y="24" width="${width - 48}" height="${height - 48}" fill="none" stroke="${escXml(theme.mapBorder)}" stroke-width="1"/>`);
    }

    // Title Cartouche (top-left)
    const cityName = (buildingData && buildingData.settlementName) || manifest.meta.seed;
    const subLine = `${manifest.meta.cultureShortName} · ${manifest.summary.tierLabel.split(' (')[0]} · Pop. ${fmt(manifest.summary.population)} · ~${fmt(manifest.meta.ageYears)} yrs`;
    const cBg = theme.compass.bg;
    const cRing = theme.compass.ring;
    const cInk = theme.compass.text;
    out.push(`<g id="title-cartouche" transform="translate(38, 38)">`);
    out.push(`<rect width="380" height="62" rx="4" fill="${escXml(cBg)}" stroke="${escXml(cRing)}" stroke-width="1.4"/>`);
    out.push(`<text x="16" y="27" font-family="${escXml(ff)}" font-size="20" font-weight="700" fill="${escXml(cInk)}">${escXml(cityName)}</text>`);
    out.push(`<text x="16" y="48" font-family="${escXml(ff)}" font-size="12" fill="${escXml(cInk)}" opacity="0.82">${escXml(subLine)}</text>`);
    out.push(`</g>`);

    // 8-Point Compass Rose (top-right)
    const cr = 28;
    const cc = theme.compass;
    out.push(`<g id="compass-rose" transform="translate(${width - 78}, 84)">`);
    out.push(`<circle r="${cr + 4}" fill="${escXml(cc.bg)}" stroke="${escXml(cc.ring)}" stroke-width="1.3"/>`);
    out.push(`<circle r="${cr - 5}" fill="none" stroke="${escXml(cc.innerRing)}" stroke-width="0.9"/>`);
    for (let i = 0; i < 4; i++) {
      const deg = i * 90 + 45;
      out.push(`<polygon points="0,${num(-cr * 0.62)} 3.6,0 0,0" fill="${escXml(cc.minorPoint)}" transform="rotate(${deg})"/>`);
      out.push(`<polygon points="0,${num(-cr * 0.62)} -3.6,0 0,0" fill="${escXml(cc.lightPoint)}" stroke="${escXml(cc.minorPoint)}" stroke-width="0.6" transform="rotate(${deg})"/>`);
    }
    for (let i = 0; i < 4; i++) {
      const deg = i * 90;
      const fill = i === 0 ? cc.northFill : cc.darkPoint;
      out.push(`<polygon points="0,${-cr + 1} 5.2,0 0,0" fill="${escXml(fill)}" transform="rotate(${deg})"/>`);
      out.push(`<polygon points="0,${-cr + 1} -5.2,0 0,0" fill="${escXml(cc.lightPoint)}" stroke="${escXml(fill)}" stroke-width="0.7" transform="rotate(${deg})"/>`);
    }
    out.push(`<circle r="2.5" fill="${escXml(cc.northFill)}"/>`);
    out.push(`<text x="0" y="${-(cr + 12)}" font-family="${escXml(ff)}" font-size="12" font-weight="700" text-anchor="middle" fill="${escXml(cc.northText)}">N</text>`);
    out.push(`<text x="0" y="${cr + 16}" font-family="${escXml(ff)}" font-size="10" font-weight="600" text-anchor="middle" fill="${escXml(cc.text)}">S</text>`);
    out.push(`<text x="${cr + 14}" y="4" font-family="${escXml(ff)}" font-size="10" font-weight="600" text-anchor="middle" fill="${escXml(cc.text)}">E</text>`);
    out.push(`<text x="${-(cr + 14)}" y="4" font-family="${escXml(ff)}" font-size="10" font-weight="600" text-anchor="middle" fill="${escXml(cc.text)}">W</text>`);
    out.push(`</g>`);

    // Alternating Scale Bar (bottom-left)
    const niceMeters = [20, 50, 100, 200, 500, 1000, 2000];
    let chosenM = 100;
    for (const m of niceMeters) {
      const px = m * zoom;
      if (px >= 100 && px <= 240) {
        chosenM = m;
        break;
      }
      if (px < 100) chosenM = m;
    }
    const barW = Math.max(90, Math.min(240, Math.round(chosenM * zoom)));
    const segW = barW / 4;
    const fmtD = (v) => (v >= 1000 ? `${v / 1000} km` : `${v} m`);
    out.push(`<g id="scale-bar" transform="translate(38, ${height - 76})">`);
    out.push(`<rect width="${barW + 32}" height="38" rx="4" fill="${escXml(cBg)}" stroke="${escXml(cRing)}" stroke-width="1.2"/>`);
    for (let s = 0; s < 4; s++) {
      out.push(`<rect x="${num(16 + s * segW)}" y="10" width="${num(segW)}" height="7" fill="${s % 2 === 0 ? escXml(cInk) : escXml(cBg)}" stroke="${escXml(cInk)}" stroke-width="1"/>`);
    }
    out.push(`<text x="16" y="30" font-family="${escXml(ff)}" font-size="10.5" fill="${escXml(cInk)}">0</text>`);
    out.push(`<text x="${num(16 + barW * 0.5)}" y="30" font-family="${escXml(ff)}" font-size="10.5" text-anchor="middle" fill="${escXml(cInk)}">${escXml(fmtD(chosenM / 2))}</text>`);
    out.push(`<text x="${num(16 + barW)}" y="30" font-family="${escXml(ff)}" font-size="10.5" text-anchor="end" fill="${escXml(cInk)}">${escXml(fmtD(chosenM))}</text>`);
    out.push(`</g>`);

    out.push(`</svg>`);
    return out.join('\n');
  }

  /**
   * Generate Obsidian-ready Markdown GM Notes Dossier for the current settlement.
   * Pure zero-DOM function (verifiable in headless Node.js).
   */
  function generateMarkdownNotes(state) {
    if (!state || !state.manifest) {
      throw new Error('Cannot export Markdown: missing city manifest.');
    }
    const { manifest, region, layout, buildingData, geoLabels, populationData, factionData } = state;
    const m = manifest;
    const cityName = (buildingData && buildingData.settlementName) || m.meta.seed;
    const lines = [];

    // YAML Frontmatter (Obsidian-ready)
    lines.push('---');
    lines.push(`title: "${cityName.replace(/"/g, '\\"')}"`);
    lines.push(`seed: "${m.meta.seed}"`);
    lines.push(`era: "${m.meta.eraName}"`);
    lines.push(`culture: "${m.meta.cultureShortName}"`);
    lines.push(`tier: "${m.summary.tierLabel}"`);
    lines.push(`population: ${m.summary.population}`);
    lines.push(`age_years: ${m.meta.ageYears}`);
    lines.push(`role: "${m.meta.effectiveRole}"`);
    lines.push(`heritage: "${m.meta.heritageId || 'auto'}"`);
    lines.push(`tags: [ttrpg, settlement, ${slugify(m.meta.eraId)}, ${slugify(m.meta.cultureId)}]`);
    lines.push('---');
    lines.push('');

    lines.push(`# ${cityName}`);
    lines.push('');
    lines.push(`> [!info] Settlement Snapshot`);
    lines.push(`> **${m.summary.tierLabel}** · **${m.meta.cultureName}** · **~${fmt(m.meta.ageYears)} years old** (${m.meta.settlementAgeLabel})`);
    lines.push(`> **Population:** ${fmt(m.summary.population)} (${fmt(m.summary.households)} households) · **Urban Footprint:** ${m.fortifications.urbanAreaHa} ha · **Role:** ${m.meta.effectiveRole}`);
    lines.push(`> **Geography:** ${(m.meta.terrainFeatures || []).join(', ') || 'None'} · **Seed:** \`${m.meta.seed}\``);
    lines.push('');
    lines.push(m.meta.ageSummary);
    lines.push('');

    // Historical Continuity & Ancient Ruins (Phase 6)
    if (state.continuity) {
      const cont = state.continuity;
      lines.push('## Historical Continuity & Ancient Ruins');
      lines.push('');
      lines.push(`- **Era Lineage:** ${cont.eraChain.join(' → ')} (Founded in **${cont.foundingEraName}**)`);
      lines.push(`- **Name History:** ${cont.originalSettlementName}${cont.originalSettlementName !== cont.evolvedSettlementName ? ` → **${cont.evolvedSettlementName}**` : ' *(Original name preserved)*'}`);
      lines.push(`- **Former Wall Ring:** ${cont.wallFate}`);
      if (cont.inheritedSurnames && cont.inheritedSurnames.length > 0) {
        lines.push(`- **Enduring Classical Family Lineages:** ${cont.inheritedSurnames.join(', ')}`);
      }
      lines.push('');
      for (const ch of cont.chronicle || []) {
        lines.push(`- **${ch.era}:** ${ch.event}`);
      }
      if (layout && Array.isArray(layout.historicRuins) && layout.historicRuins.length > 0) {
        lines.push('');
        lines.push('**Surviving Ruins:**');
        for (const r of layout.historicRuins) {
          lines.push(`- **${r.name}** *(formerly ${r.originalName})* — ${r.description}`);
        }
      }
      lines.push('');
    }

    // Fortifications & Security
    lines.push('## Defenses & Security');
    lines.push('');
    lines.push(`- **Fortifications:** **${m.fortifications.name}** — ${m.fortifications.description}`);
    lines.push(`- **Wall Perimeter:** ${m.fortifications.wallPerimeterMeters > 0 ? `${fmt(m.fortifications.wallPerimeterMeters)} m` : 'Unwalled'} (${m.fortifications.gates} gates · ${m.fortifications.towers} watchtowers${m.fortifications.hasAcropolis ? ' · Elevated Citadel' : ''})`);
    lines.push(`- **${m.security.watchTitle}:** ${fmt(m.security.watchCount)}`);
    lines.push(`- **${m.security.garrisonTitle}:** ${fmt(m.security.garrisonCount)}`);
    lines.push(`- **Total Security Force:** ${fmt(m.security.totalSecurityPersonnel)} (${m.security.securityRatio ? `1 per ${fmt(m.security.securityRatio)} residents` : 'Unpoliced'})`);
    lines.push('');

    // Cultural & Religious Composition
    if (region && region.pluralism) {
      const pl = region.pluralism;
      lines.push('## Cultural & Religious Composition');
      lines.push('');
      lines.push(pl.summary);
      lines.push('');
      lines.push('| Culture / People | Share | Residents | Status |');
      lines.push('| :--- | ---: | ---: | :--- |');
      for (const c of pl.culturalMakeup) {
        lines.push(`| ${c.label} | ${c.share}% | ${fmt(c.count)} | ${c.status} |`);
      }
      lines.push('');
      lines.push('| Religion / Cult | Share | Adherents |');
      lines.push('| :--- | ---: | ---: |');
      for (const r of pl.religiousMakeup) {
        lines.push(`| ${r.label} | ${r.share}% | ${fmt(r.count)} |`);
      }
      lines.push('');
    }

    // Factions, Guilds & Gangs
    if (factionData && Array.isArray(factionData.factions) && factionData.factions.length > 0) {
      lines.push('## Factions, Guilds & Gangs');
      lines.push('');
      for (const f of factionData.factions) {
        const stTag = f.gmStatus && f.gmStatus !== 'active' && CityGen.overrides
          ? ` · **Status: ${CityGen.overrides.getStatusMeta('faction', f.gmStatus).label}**`
          : '';
        lines.push(`### ${f.name} _(${f.typeLabel} · ${f.influence}${stTag})_`);
        lines.push(`- **Headquarters:** ${f.hqBuildingName || 'None'} (${f.turfDistrictName || 'City-wide'})`);
        lines.push(`- **Leader:** ${f.leaderName || 'Council'}`);
        lines.push(`- **Public Agenda:** ${f.agenda}`);
        if (f.relations && f.relations.length > 0) {
          const relTxt = f.relations.map((r) => `${r.targetName} (**${r.stance}**) — ${r.reason}`).join('; ');
          lines.push(`- **Relations:** ${relTxt}`);
        }
        if (f.secret) {
          lines.push(`> [!warning]- GM Secret`);
          lines.push(`> ${f.secret}`);
        }
        if (f.gmNotes) {
          lines.push(`> [!note] GM Notes`);
          lines.push(`> ${f.gmNotes.replace(/\n/g, '\n> ')}`);
        }
        lines.push('');
      }
    }

    // Notable Citizens
    if (populationData && Array.isArray(populationData.notables) && populationData.notables.length > 0) {
      lines.push('## Notable Citizens & Leadership');
      lines.push('');
      for (const p of populationData.notables) {
        const stBadge = p.gmStatus && p.gmStatus !== 'active' && CityGen.overrides
          ? ` **[${CityGen.overrides.getStatusMeta('person', p.gmStatus).label}]**`
          : '';
        lines.push(`- **${p.name}**${stBadge} — *${p.occupation}* (${p.cultureName || m.meta.cultureShortName}, ${p.religion || 'Civic Cult'}, ${p.socialClass}, Age ${p.age})`);
        lines.push(`  - **Home:** ${p.homeName} (${p.streetName || ''}, ${p.districtName || ''}) | **Workplace:** ${p.workplaceName}`);
        if (p.traits && p.traits.length) lines.push(`  - **Traits:** ${p.traits.join(', ')}`);
        if (p.hook) lines.push(`  - **Hook:** ${p.hook}`);
        if (p.gmNotes) lines.push(`  - **GM Notes:** ${p.gmNotes}`);
      }
      lines.push('');
    }

    // Urban Districts
    if (layout && Array.isArray(layout.districts) && layout.districts.length > 0) {
      lines.push('## Urban Districts');
      lines.push('');
      for (const d of layout.districts) {
        const dBlds = buildingData ? buildingData.buildings.filter((b) => b.districtId === d.id && !b.isResidential) : [];
        lines.push(`### ${d.name} _(${d.zone} · ${d.wealthTier} wealth · ${d.areaHa} ha)_`);
        lines.push(d.description);
        if (dBlds.length > 0) {
          lines.push(`- **Key Locations:** ${dBlds.slice(0, 8).map((b) => `${b.name} (${b.streetName})`).join(', ')}`);
        }
        lines.push('');
      }
    }

    // Gates, Bridges & Geography
    const gates = (layout && layout.fortifications && layout.fortifications.gates) || [];
    const bridges = (layout && layout.bridges) || [];
    if (gates.length > 0 || bridges.length > 0 || (geoLabels && geoLabels.length > 0)) {
      lines.push('## Gates, Bridges & Surrounding Geography');
      lines.push('');
      if (gates.length > 0) {
        lines.push('**Fortified Gates:**');
        for (const g of gates) {
          lines.push(`- **${g.name}**${g.neighborName ? ` → Road to ${g.neighborName}` : ''}${g.details ? ` — ${g.details.structure}` : ''}`);
        }
        lines.push('');
      }
      if (bridges.length > 0) {
        lines.push('**River Crossings & Bridges:**');
        for (const br of bridges) {
          const bd = br.details || {};
          lines.push(`- **${br.name}** — ${bd.structure || 'Bridge'}${bd.spanMeters ? ` (${bd.spanMeters} m span, ${bd.arches})` : ''}${bd.toll ? ` · ${bd.toll}` : ''}`);
        }
        lines.push('');
      }
      if (geoLabels && geoLabels.length > 0) {
        lines.push(`**Named Geography:** ${geoLabels.map((g) => `${g.name} (${g.feature})`).join(' · ')}`);
        lines.push('');
      }
    }

    // Regional Trade & Neighbors
    if (region) {
      lines.push('## Regional Trade & Neighboring Settlements');
      lines.push('');
      lines.push(`- **Primary Exports:** ${(region.exports || []).map((e) => `${e.good} (${e.strength})`).join(', ')}`);
      lines.push(`- **Primary Imports:** ${(region.imports || []).map((i) => `${i.good} (${i.strength})`).join(', ')}`);
      lines.push('');
      if (region.neighbors && region.neighbors.length > 0) {
        lines.push('| Settlement | Culture | Dir & Travel | Relationship | Imports ← / Exports → |');
        lines.push('| :--- | :--- | :--- | :--- | :--- |');
        for (const nb of region.neighbors) {
          lines.push(`| **${nb.name}** (${nb.neighborType}) | ${nb.cultureShortName}${nb.isForeign ? ' (Foreign)' : ''} | ${nb.compass}, ${nb.distanceDays}d (${nb.routeLabel}) | ${nb.relationship} | ${nb.sends} / ${nb.receives} |`);
        }
        lines.push('');
      }
    }

    // GM Campaign Notes, Overrides & Status Changes
    if (CityGen.overrides && state.gmOverrides) {
      const entries = CityGen.overrides.collectAnnotatedEntries(state, state.gmOverrides);
      if (entries.length > 0) {
        lines.push('## GM Campaign Notes & Overrides');
        lines.push('');
        for (const e of entries) {
          const stTxt = e.gmStatus && e.gmStatus !== 'active' ? ` — **Status: ${e.statusMeta.label}**` : '';
          lines.push(`- **${e.name}** _(${e.type}${e.subtitle ? ` · ${e.subtitle}` : ''})_${stTxt}`);
          if (e.gmNotes) {
            lines.push(`  > ${e.gmNotes.replace(/\n/g, '\n  > ')}`);
          }
        }
        lines.push('');
      }
    }

    // Civic & Economic Inventory
    lines.push('## Civic & Economic Inventory');
    lines.push('');
    lines.push('| Category | Structure | Qty | Staff |');
    lines.push('| :--- | :--- | ---: | ---: |');
    for (const cat of m.buildingsByCategory || []) {
      for (const b of cat.items) {
        lines.push(`| ${cat.label} | ${b.name}${b.classicalName ? ` _(${b.classicalName})_` : ''} | ${fmt(b.count)} | ${fmt(b.workers)} |`);
      }
    }
    lines.push('');

    return lines.join('\n');
  }

  CityGen.exporter = {
    slugify,
    triggerDownload,
    exportMapPNG,
    generateMapSVG,
    generateMarkdownNotes
  };
})(globalThis.CityGen = globalThis.CityGen || {});
