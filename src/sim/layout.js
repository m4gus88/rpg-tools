/**
 * Headless Layer 3 (Skeleton) Simulation: Anchors, Fortifications, Cultural Street
 * Networks, External Regional Highways/Sea Lanes, and Voronoi Urban Districts.
 * Zero DOM dependencies. Deterministic via CityGen.core.createRNG.
 */
(function (CityGen) {
  'use strict';

  /**
   * Clip a convex/simple polygon against a half-plane: dot(p - planePt, normal) <= 0.
   * Sutherland-Hodgman single-plane clip (used to build clean Voronoi district cells).
   */
  function clipPolygonHalfPlane(poly, planePt, normal) {
    if (!poly || poly.length < 3) return [];
    const G = CityGen.core.geom;
    const out = [];
    const n = poly.length;

    const evalDist = (p) => (p.x - planePt.x) * normal.x + (p.y - planePt.y) * normal.y;

    for (let i = 0; i < n; i++) {
      const curr = poly[i];
      const next = poly[(i + 1) % n];
      const dCurr = evalDist(curr);
      const dNext = evalDist(next);
      const currIn = dCurr <= 0;
      const nextIn = dNext <= 0;

      if (currIn && nextIn) {
        out.push(next);
      } else if (currIn && !nextIn) {
        const t = dCurr / (dCurr - dNext + 1e-12);
        out.push(G.lerpVec(curr, next, t));
      } else if (!currIn && nextIn) {
        const t = dCurr / (dCurr - dNext + 1e-12);
        out.push(G.lerpVec(curr, next, t));
        out.push(next);
      }
    }
    return out;
  }

  /**
   * Build Voronoi cell for siteIndex clipped to a bounding polygon.
   */
  function buildVoronoiCell(sites, siteIndex, clipPoly) {
    let cell = clipPoly.slice();
    const sA = sites[siteIndex];
    for (let i = 0; i < sites.length; i++) {
      if (i === siteIndex) continue;
      const sB = sites[i];
      const mid = { x: (sA.x + sB.x) * 0.5, y: (sA.y + sB.y) * 0.5 };
      const normal = { x: sB.x - sA.x, y: sB.y - sA.y };
      cell = clipPolygonHalfPlane(cell, mid, normal);
      if (cell.length < 3) return [];
    }
    return cell;
  }

  /**
   * Pull a point radially toward origin until it sits on dry land (or hits minimum fraction).
   */
  function pullToDryLand(pt, origin, terrain, minElevation) {
    const G = CityGen.core.geom;
    const targetElev = minElevation !== undefined ? minElevation : 1.2;
    if (terrain.sampleElevation(pt.x, pt.y) >= targetElev && !terrain.isInRiver(pt.x, pt.y)) {
      return pt;
    }
    let lo = 0.22;
    let hi = 1.0;
    let best = G.lerpVec(origin, pt, lo);
    for (let iter = 0; iter < 12; iter++) {
      const mid = (lo + hi) * 0.5;
      const test = G.lerpVec(origin, pt, mid);
      const dry = terrain.sampleElevation(test.x, test.y) >= targetElev && !terrain.isInRiver(test.x, test.y);
      if (dry) {
        best = test;
        lo = mid;
      } else {
        hi = mid;
      }
    }
    return best;
  }

  /**
   * Clip a line segment [a, b] against polygon containment & dry land, returning 0+ dry sub-polylines.
   */
  function clipSegmentToDryPolygon(a, b, polygon, terrain, allowBridges, stepMeters) {
    const G = CityGen.core.geom;
    const totalLen = G.dist(a, b);
    if (totalLen < 4) return [];
    const steps = Math.max(4, Math.ceil(totalLen / (stepMeters || 14)));
    const chunks = [];
    let current = [];

    for (let i = 0; i <= steps; i++) {
      const p = G.lerpVec(a, b, i / steps);
      const inside = !polygon || G.pointInPolygon(p, polygon);
      const dry = terrain.sampleElevation(p.x, p.y) >= 0.8 && (allowBridges || !terrain.isInRiver(p.x, p.y));
      if (inside && dry) {
        current.push(p);
      } else {
        if (current.length >= 2) chunks.push(current);
        current = [];
      }
    }
    if (current.length >= 2) chunks.push(current);
    return chunks;
  }

  /**
   * Smooth a polyline slightly with Chaikin corner-cutting (preserves endpoints).
   */
  function smoothPolyline(pts, iterations) {
    if (!pts || pts.length < 3) return pts;
    const G = CityGen.core.geom;
    let cur = pts;
    for (let it = 0; it < (iterations || 1); it++) {
      const next = [cur[0]];
      for (let i = 0; i < cur.length - 1; i++) {
        next.push(G.lerpVec(cur[i], cur[i + 1], 0.25));
        next.push(G.lerpVec(cur[i], cur[i + 1], 0.75));
      }
      next.push(cur[cur.length - 1]);
      cur = next;
    }
    return cur;
  }

  /**
   * Trace a terrain-aware organic highway from startPt to endPt avoiding deep water & steep slopes.
   */
  function traceTerrainRoad(startPt, endPt, terrain, rng, wobbleScale) {
    const G = CityGen.core.geom;
    const totalDist = G.dist(startPt, endPt);
    const segments = Math.max(6, Math.min(22, Math.round(totalDist / 48)));
    const pts = [startPt];
    const dir = G.normalize(G.sub(endPt, startPt));
    const perp = G.perp(dir);
    const phase = rng.float(0, Math.PI * 2);
    const wobble = (wobbleScale || 0.08) * totalDist;

    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const base = G.lerpVec(startPt, endPt, t);
      const env = Math.sin(t * Math.PI);
      const offset = Math.sin(t * Math.PI * 2 + phase) * wobble * env;
      let candidate = G.add(base, G.scale(perp, offset));

      // Search small lateral offsets for flatter & dry footing
      let bestPt = candidate;
      let bestCost = Infinity;
      for (let k = -3; k <= 3; k++) {
        const probe = G.add(candidate, G.scale(perp, k * 14));
        const h = terrain.sampleElevation(probe.x, probe.y);
        const slope = terrain.sampleSlope(probe.x, probe.y);
        const waterPenalty = h < 0.8 ? 500 - h * 40 : 0;
        const cost = waterPenalty + slope * 120 + Math.abs(k) * 3.5;
        if (cost < bestCost) {
          bestCost = cost;
          bestPt = probe;
        }
      }
      pts.push(bestPt);
    }
    pts.push(endPt);
    return smoothPolyline(pts, 1);
  }

  /**
   * Build culturally shaped, terrain-aware fortification wall polygon.
   */
  function buildFortificationPolygon(center, citadel, hasAcropolis, walledRadius, layoutStyle, terrain, rng) {
    const G = CityGen.core.geom;
    const wallShape = (layoutStyle && layoutStyle.wallShape) || 'contour_polygon';
    const rawPts = [];

    // Primary orientation angle for rectilinear cities (aligns with river or coast if present)
    let orientAngle = rng.float(-0.22, 0.22);
    if (terrain.river) {
      orientAngle = terrain.river.flowAngle;
    } else if (terrain.meta.features.includes('seashore')) {
      orientAngle = terrain.meta.seaAngle + Math.PI * 0.5;
    }

    if (wallShape === 'rectilinear_chamfered' || wallShape === 'rectilinear_enclosure') {
      const rx = walledRadius * (wallShape === 'rectilinear_enclosure' ? 0.88 : 1.06);
      const ry = walledRadius * (wallShape === 'rectilinear_enclosure' ? 1.16 : 0.92);
      const ch = Math.min(rx, ry) * (wallShape === 'rectilinear_chamfered' ? 0.22 : 0.08);
      const localCorners = [
        { x: -rx + ch, y: -ry },
        { x: 0, y: -ry },
        { x: rx - ch, y: -ry },
        { x: rx, y: -ry + ch },
        { x: rx, y: 0 },
        { x: rx, y: ry - ch },
        { x: rx - ch, y: ry },
        { x: 0, y: ry },
        { x: -rx + ch, y: ry },
        { x: -rx, y: ry - ch },
        { x: -rx, y: 0 },
        { x: -rx, y: -ry + ch }
      ];
      for (const lc of localCorners) {
        const rot = G.rotate(lc, orientAngle);
        rawPts.push({ x: center.x + rot.x, y: center.y + rot.y });
      }
    } else if (wallShape === 'circular_or_octagonal') {
      const sides = 12;
      for (let i = 0; i < sides; i++) {
        const ang = (i / sides) * Math.PI * 2 + orientAngle;
        const r = walledRadius * rng.float(0.95, 1.05);
        rawPts.push({ x: center.x + Math.cos(ang) * r, y: center.y + Math.sin(ang) * r });
      }
    } else {
      // Greek contour polygon or Celtic organic hillfort
      const sides = wallShape === 'organic_hillfort' ? 18 : 14;
      const jitter = wallShape === 'organic_hillfort' ? 0.17 : 0.11;
      for (let i = 0; i < sides; i++) {
        const ang = (i / sides) * Math.PI * 2;
        let r = walledRadius * rng.float(1 - jitter, 1 + jitter);
        // Stretch polygon slightly to enclose the Acropolis / Hilltop Dun
        if (hasAcropolis && citadel) {
          const toCitadel = G.sub(citadel, center);
          const citAng = Math.atan2(toCitadel.y, toCitadel.x);
          const diff = Math.abs(Math.atan2(Math.sin(ang - citAng), Math.cos(ang - citAng)));
          if (diff < 0.75) {
            const needed = G.len(toCitadel) + walledRadius * 0.24;
            r = Math.max(r, G.lerp(r, needed, Math.cos((diff / 0.75) * Math.PI * 0.5)));
          }
        }
        rawPts.push({ x: center.x + Math.cos(ang) * r, y: center.y + Math.sin(ang) * r });
      }
    }

    // Pull every vertex onto dry land (hugging coastline / avoiding deep sea or lake)
    const dryPts = rawPts.map((pt) => pullToDryLand(pt, center, terrain, 1.4));
    return { polygon: dryPts, orientAngle };
  }

  /**
   * Generate cultural district names based on culture & zone.
   */
  function getDistrictName(zone, cultureId, index) {
    const namesByCulture = {
      roman: {
        forum: 'Forum Quarter',
        acropolis: 'Capitolium Hill',
        harbor: 'Emporium & Portus',
        patrician: 'Patrician Villas',
        artisan: 'Collegia Ward',
        residential: index === 0 ? 'Subura Quarter' : 'Plebeian Insulae',
        extramural: index === 0 ? 'Via Suburbana' : 'Outlying Estates'
      },
      greek: {
        forum: 'Agora District',
        acropolis: 'Acropolis Precinct',
        harbor: 'Emporion & Shipyards',
        patrician: 'Aristoi Heights',
        artisan: 'Kerameikos (Artisans)',
        residential: index === 0 ? 'Lower Polis' : 'Inner Deme',
        extramural: index === 0 ? 'Outer Chora' : 'Sacred Suburbs'
      },
      persian: {
        forum: 'Grand Bazaar & Meydan',
        acropolis: 'Arg Citadel',
        harbor: 'Quay & Customs Ward',
        patrician: 'Pairidaeza Gardens',
        artisan: 'Carpet & Forge Quarter',
        residential: index === 0 ? 'Inner Shahrestan' : 'Courtyard Quarter',
        extramural: index === 0 ? 'Caravanserai Grounds' : 'Qanat Orchards'
      },
      egyptian: {
        forum: 'Temple Forecourt',
        acropolis: 'Nomarch Precinct',
        harbor: 'River Quays & Granaries',
        patrician: 'Scribal & Noble Villas',
        artisan: 'Linen & Potter Quarter',
        residential: index === 0 ? 'Mudbrick Quarter' : 'South Town',
        extramural: index === 0 ? 'West Necropolis Edge' : 'Floodplain Estates'
      },
      celtic: {
        forum: 'Assembly & Market Green',
        acropolis: 'Hilltop Dun',
        harbor: 'River Landing',
        patrician: 'Chieftain Enclosures',
        artisan: 'Smiths & Wheelwrights',
        residential: index === 0 ? 'Roundhouse Quarter' : 'Timber Compounds',
        extramural: index === 0 ? 'Pastures & Nemeton' : 'Outer Kraals'
      }
    };

    const table = namesByCulture[cultureId] || namesByCulture.roman;
    return table[zone] || zone;
  }

  function getDistrictSummary(zone, cultureShortName) {
    const summaries = {
      forum: `Civic, administrative, and commercial heart of this ${cultureShortName} settlement.`,
      acropolis: 'Elevated fortified precinct housing primary sanctuaries, treasury, and garrison command.',
      harbor: 'Busy waterfront quays, warehouses (horrea), customs posts, and maritime workshops.',
      patrician: 'Affluent residential district on favorable high ground with spacious courtyard residences.',
      artisan: 'Dense workshops, kilns, smithies, and guild quarters positioned near transport and water.',
      residential: 'Everyday urban neighborhoods mixing residential homes, cookshops, and neighborhood shrines.',
      extramural: 'Suburban farms, caravan yards, smoky kilns, tanneries, and extramural burial grounds.'
    };
    return summaries[zone] || 'Urban district.';
  }

  /**
   * Generate complete Phase 2 Spatial Skeleton:
   * Anchors, Fortifications, Gates, Watchtowers, Bridges, External Routes,
   * Cultural Street Network, and Clipped Voronoi Districts.
   */
  function generateLayout(params) {
    const G = CityGen.core.geom;
    const manifest = params.manifest;
    const terrain = params.terrain;
    const region = params.region;

    const eraId = manifest.meta.eraId;
    const cultureId = manifest.meta.cultureId || 'roman';
    const cultureShortName = manifest.meta.cultureShortName || 'Classical';
    const layoutStyle = manifest.meta.layoutStyle || {};
    const roadPattern = layoutStyle.roadPattern || 'roman_castrum_grid';
    const fort = manifest.fortifications;

    const rootRng = CityGen.core.createRNG(manifest.meta.seed);
    const rng = rootRng.fork(`layout:${eraId}:${cultureId}:${manifest.meta.settlementAge}`);

    const urbanRadius = Math.max(65, Math.sqrt((fort.urbanAreaHa * 10000) / Math.PI));
    const walledRadius =
      fort.wallType === 'none'
        ? urbanRadius * 0.78
        : Math.max(55, Math.min(urbanRadius * 1.05, fort.wallPerimeterMeters / (2 * Math.PI * 1.14)));

    const civic = terrain.anchors.civicCenter;
    const citadel = fort.hasAcropolis ? terrain.anchors.acropolisCandidate : null;
    const harbor = terrain.anchors.harborCandidate || null;

    // 1. Fortification Envelope
    const wallBuild = buildFortificationPolygon(
      civic,
      citadel,
      Boolean(citadel),
      walledRadius,
      layoutStyle,
      terrain,
      rng
    );
    const wallPolygon = wallBuild.polygon;
    const orientAngle = wallBuild.orientAngle;

    let outerWallPolygon = null;
    if (fort.wallType === 'double_wall_citadel') {
      outerWallPolygon = wallPolygon.map((p) => {
        const dir = G.normalize(G.sub(p, civic));
        const candidate = G.add(p, G.scale(dir, Math.max(18, walledRadius * 0.085)));
        return pullToDryLand(candidate, civic, terrain, 1.4);
      });
    }

    // 2. Bridges from Terrain River Crossings
    const bridges = [];
    if (terrain.river && Array.isArray(terrain.river.crossings)) {
      for (let i = 0; i < terrain.river.crossings.length; i++) {
        const cr = terrain.river.crossings[i];
        const halfSpan = cr.width * 0.68;
        bridges.push({
          id: cr.id,
          name: i === 0 ? 'Main Stone Bridge' : 'Upper Crossing Bridge',
          center: cr.point,
          a: G.add(cr.point, G.scale(cr.normal, -halfSpan)),
          b: G.add(cr.point, G.scale(cr.normal, halfSpan)),
          width: Math.max(8, Math.min(16, cr.width * 0.34)),
          originEra: eraId,
          status: 'active'
        });
      }
    }

    // 3. External Regional Routes (Highways, River Routes, Sea Lanes) & Gatehouses
    const externalRoutes = [];
    const gates = [];
    const roads = [];
    let roadCounter = 0;

    function addRoad(points, tier, label) {
      if (!points || points.length < 2) return;
      roads.push({
        id: `road-${roadCounter++}`,
        tier,
        label: label || '',
        points,
        originEra: eraId,
        status: 'active'
      });
    }

    const neighbors = (region && Array.isArray(region.neighbors)) ? region.neighbors : [];
    const mapEdgeR = terrain.meta.worldRadius * 0.96;
    const seaNeighbors = neighbors.filter((n) => n.routeType === 'sea_lane');
    let seaLaneIndex = 0;

    for (const nb of neighbors) {
      const rad = ((nb.bearingDeg - 90) * Math.PI) / 180;

      if (nb.routeType === 'sea_lane' && harbor) {
        // Fan sea lanes cleanly out into open sea around terrain.meta.seaAngle
        const fanSpan = seaNeighbors.length > 1 ? 0.7 : 0;
        const fanOffset =
          seaNeighbors.length > 1 ? ((seaLaneIndex / (seaNeighbors.length - 1)) - 0.5) * fanSpan : 0;
        seaLaneIndex++;
        const exitAngle = terrain.meta.features.includes('island')
          ? rad
          : terrain.meta.seaAngle + fanOffset;
        const startPt = harbor.point;
        const mouthPt = G.add(startPt, G.scale(harbor.waterDir, Math.max(55, urbanRadius * 0.36)));
        const edgePt = { x: Math.cos(exitAngle) * mapEdgeR, y: Math.sin(exitAngle) * mapEdgeR };
        const midPt = G.lerpVec(mouthPt, edgePt, 0.5);
        externalRoutes.push({
          id: `route-${nb.id}`,
          neighbor: nb,
          type: 'sea_lane',
          points: smoothPolyline([startPt, mouthPt, midPt, edgePt], 1)
        });
        continue;
      }

      // Land highway or river-bank trade road
      // Find a dry map-edge entry near the neighbor's bearing
      let entryAngle = rad;
      let edgePt = { x: Math.cos(entryAngle) * mapEdgeR, y: Math.sin(entryAngle) * mapEdgeR };
      if (terrain.sampleElevation(edgePt.x, edgePt.y) < 1.0) {
        // Rotate slightly to find dry land entry
        for (let step = 1; step <= 10; step++) {
          for (const sign of [1, -1]) {
            const testAng = rad + sign * step * 0.16;
            const testPt = { x: Math.cos(testAng) * mapEdgeR, y: Math.sin(testAng) * mapEdgeR };
            if (terrain.sampleElevation(testPt.x, testPt.y) >= 1.5) {
              entryAngle = testAng;
              edgePt = testPt;
              step = 99;
              break;
            }
          }
        }
      }

      // If highway crosses the river, route via nearest bridge
      let highwayPts;
      let usedBridge = null;
      if (bridges.length > 0 && terrain.river) {
        // Check if edgePt and civic lie on opposite sides of the river
        const br = bridges[0];
        const sideCivic = G.dot(G.sub(civic, br.center), G.normalize(G.sub(br.b, br.a)));
        const sideEdge = G.dot(G.sub(edgePt, br.center), G.normalize(G.sub(br.b, br.a)));
        if (sideCivic * sideEdge < 0) {
          usedBridge = br;
          const partA = traceTerrainRoad(edgePt, br.center, terrain, rng, 0.06);
          const partB = traceTerrainRoad(br.center, civic, terrain, rng, 0.04);
          highwayPts = partA.concat(partB.slice(1));
        }
      }
      if (!highwayPts) {
        highwayPts = traceTerrainRoad(edgePt, civic, terrain, rng, 0.07);
      }

      externalRoutes.push({
        id: `route-${nb.id}`,
        neighbor: nb,
        type: nb.routeType,
        points: highwayPts,
        viaBridge: usedBridge ? usedBridge.id : null
      });
      addRoad(highwayPts, 'highway', `Road to ${nb.name}`);

      // Detect exact intersection of highway with fortification wall to place Gatehouse
      if (fort.wallType !== 'none') {
        let gateFound = false;
        for (let i = 0; i < highwayPts.length - 1 && !gateFound; i++) {
          for (let j = 0; j < wallPolygon.length; j++) {
            const wA = wallPolygon[j];
            const wB = wallPolygon[(j + 1) % wallPolygon.length];
            const hit = G.segmentIntersection(highwayPts[i], highwayPts[i + 1], wA, wB);
            if (hit) {
              const tangent = G.normalize(G.sub(wB, wA));
              gates.push({
                id: `gate-${gates.length}`,
                name: `${nb.name} Gate`,
                point: { x: hit.x, y: hit.y },
                tangent,
                neighborName: nb.name,
                originEra: eraId,
                status: 'active'
              });
              gateFound = true;
              break;
            }
          }
        }
      }
    }

    // Add a Harbor Gate if harbor lies just outside the wall
    if (fort.wallType !== 'none' && harbor) {
      const toHarbor = traceTerrainRoad(civic, harbor.point, terrain, rng, 0.03);
      addRoad(toHarbor, 'arterial', 'Harbor Way');
      for (let i = 0; i < toHarbor.length - 1; i++) {
        let hitFound = false;
        for (let j = 0; j < wallPolygon.length; j++) {
          const wA = wallPolygon[j];
          const wB = wallPolygon[(j + 1) % wallPolygon.length];
          const hit = G.segmentIntersection(toHarbor[i], toHarbor[i + 1], wA, wB);
          if (hit) {
            const tooClose = gates.some((g) => G.dist(g.point, hit) < 28);
            if (!tooClose) {
              gates.push({
                id: `gate-${gates.length}`,
                name: 'Harbor Gate',
                point: { x: hit.x, y: hit.y },
                tangent: G.normalize(G.sub(wB, wA)),
                neighborName: null,
                originEra: eraId,
                status: 'active'
              });
            }
            hitFound = true;
            break;
          }
        }
        if (hitFound) break;
      }
    }

    // Ensure minimum watchtowers spaced cleanly along fortification walls
    const towers = [];
    if (fort.wallType !== 'none' && fort.towers > 0) {
      let totalPerim = 0;
      const segLens = [];
      for (let i = 0; i < wallPolygon.length; i++) {
        const l = G.dist(wallPolygon[i], wallPolygon[(i + 1) % wallPolygon.length]);
        segLens.push(l);
        totalPerim += l;
      }
      const targetTowers = Math.min(48, Math.max(8, fort.towers));
      const spacing = totalPerim / targetTowers;
      let accum = spacing * 0.5;
      let cursor = 0;

      for (let i = 0; i < wallPolygon.length; i++) {
        const a = wallPolygon[i];
        const b = wallPolygon[(i + 1) % wallPolygon.length];
        const l = segLens[i];
        while (accum <= cursor + l) {
          const t = (accum - cursor) / (l || 1);
          const pt = G.lerpVec(a, b, t);
          const nearGate = gates.some((g) => G.dist(g.point, pt) < 22);
          if (!nearGate) {
            towers.push({ x: pt.x, y: pt.y, tangent: G.normalize(G.sub(b, a)) });
          }
          accum += spacing;
        }
        cursor += l;
      }
    }

    // 4. Culturally Distinct Internal Street Network
    const clipBounds = fort.wallType === 'none' ? null : wallPolygon;
    const gridBasisX = { x: Math.cos(orientAngle), y: Math.sin(orientAngle) };
    const gridBasisY = { x: -gridBasisX.y, y: gridBasisX.x };

    if (roadPattern === 'roman_castrum_grid') {
      // Roman: Crisp Cardo & Decumanus + tight rectilinear insulae grid inside walls
      const reach = walledRadius * 1.12;
      const cardoChunks = clipSegmentToDryPolygon(
        G.add(civic, G.scale(gridBasisY, -reach)),
        G.add(civic, G.scale(gridBasisY, reach)),
        clipBounds,
        terrain,
        false
      );
      cardoChunks.forEach((c) => addRoad(c, 'arterial', 'Cardo Maximus'));

      const decuChunks = clipSegmentToDryPolygon(
        G.add(civic, G.scale(gridBasisX, -reach)),
        G.add(civic, G.scale(gridBasisX, reach)),
        clipBounds,
        terrain,
        false
      );
      decuChunks.forEach((c) => addRoad(c, 'arterial', 'Decumanus Maximus'));

      const blockStep = G.clamp(walledRadius / 4.2, 34, 64);
      for (let k = -6; k <= 6; k++) {
        if (k === 0) continue;
        const off = k * blockStep;
        const vChunks = clipSegmentToDryPolygon(
          G.add(G.add(civic, G.scale(gridBasisX, off)), G.scale(gridBasisY, -reach)),
          G.add(G.add(civic, G.scale(gridBasisX, off)), G.scale(gridBasisY, reach)),
          clipBounds,
          terrain,
          false
        );
        vChunks.forEach((c) => addRoad(c, Math.abs(k) % 2 === 0 ? 'secondary' : 'lane'));

        const hChunks = clipSegmentToDryPolygon(
          G.add(G.add(civic, G.scale(gridBasisY, off)), G.scale(gridBasisX, -reach)),
          G.add(G.add(civic, G.scale(gridBasisY, off)), G.scale(gridBasisX, reach)),
          clipBounds,
          terrain,
          false
        );
        hChunks.forEach((c) => addRoad(c, Math.abs(k) % 2 === 0 ? 'secondary' : 'lane'));
      }
    } else if (roadPattern === 'hippodamian_grid') {
      // Greek: Elongated Hippodamian rectangular blocks (1 : 1.6) + winding Sacred Way to Acropolis
      const reach = walledRadius * 1.15;
      const stepX = G.clamp(walledRadius / 4.8, 30, 56);
      const stepY = stepX * 1.55;

      const mainAve = clipSegmentToDryPolygon(
        G.add(civic, G.scale(gridBasisX, -reach)),
        G.add(civic, G.scale(gridBasisX, reach)),
        clipBounds,
        terrain,
        false
      );
      mainAve.forEach((c) => addRoad(c, 'arterial', 'Agora Avenue'));

      for (let kx = -6; kx <= 6; kx++) {
        const offX = kx * stepX;
        const chunks = clipSegmentToDryPolygon(
          G.add(G.add(civic, G.scale(gridBasisX, offX)), G.scale(gridBasisY, -reach)),
          G.add(G.add(civic, G.scale(gridBasisX, offX)), G.scale(gridBasisY, reach)),
          clipBounds,
          terrain,
          false
        );
        chunks.forEach((c) => addRoad(c, kx === 0 ? 'arterial' : 'secondary'));
      }
      for (let ky = -5; ky <= 5; ky++) {
        if (ky === 0) continue;
        const offY = ky * stepY;
        const chunks = clipSegmentToDryPolygon(
          G.add(G.add(civic, G.scale(gridBasisY, offY)), G.scale(gridBasisX, -reach)),
          G.add(G.add(civic, G.scale(gridBasisY, offY)), G.scale(gridBasisX, reach)),
          clipBounds,
          terrain,
          false
        );
        chunks.forEach((c) => addRoad(c, 'lane'));
      }

      if (citadel) {
        addRoad(traceTerrainRoad(civic, citadel, terrain, rng, 0.14), 'arterial', 'Sacred Way');
      }
    } else if (roadPattern === 'citadel_bazaar_radial') {
      // Persian: Covered Bazaar spine + concentric ring streets + radial neighborhood spokes
      const ringCount = walledRadius > 260 ? 3 : 2;
      for (let rIdx = 1; rIdx <= ringCount; rIdx++) {
        const r = (walledRadius * rIdx) / (ringCount + 0.85);
        const segs = 24;
        let ringPts = [];
        for (let s = 0; s <= segs; s++) {
          const ang = (s / segs) * Math.PI * 2;
          const pt = {
            x: civic.x + Math.cos(ang) * r * rng.float(0.95, 1.05),
            y: civic.y + Math.sin(ang) * r * rng.float(0.95, 1.05)
          };
          const dry = terrain.sampleElevation(pt.x, pt.y) >= 1.0 && !terrain.isInRiver(pt.x, pt.y);
          const inside = !clipBounds || G.pointInPolygon(pt, clipBounds);
          if (dry && inside) {
            ringPts.push(pt);
          } else {
            if (ringPts.length >= 2) addRoad(smoothPolyline(ringPts, 1), rIdx === 1 ? 'secondary' : 'lane');
            ringPts = [];
          }
        }
        if (ringPts.length >= 2) addRoad(smoothPolyline(ringPts, 1), rIdx === 1 ? 'secondary' : 'lane');
      }

      const spokeCount = 7;
      for (let s = 0; s < spokeCount; s++) {
        const ang = (s / spokeCount) * Math.PI * 2 + orientAngle;
        const tip = pullToDryLand(
          { x: civic.x + Math.cos(ang) * walledRadius * 0.96, y: civic.y + Math.sin(ang) * walledRadius * 0.96 },
          civic,
          terrain,
          1.2
        );
        addRoad(traceTerrainRoad(civic, tip, terrain, rng, 0.08), s % 2 === 0 ? 'arterial' : 'secondary');
      }
      if (citadel) {
        addRoad(traceTerrainRoad(civic, citadel, terrain, rng, 0.06), 'arterial', 'Royal Citadel Road');
      }
    } else if (roadPattern === 'river_processional_axis') {
      // Egyptian: Broad Processional Way from Harbor/River to Temple Precinct + river-parallel avenues
      const reach = walledRadius * 1.12;
      if (harbor) {
        addRoad(traceTerrainRoad(harbor.point, civic, terrain, rng, 0.02), 'arterial', 'Processional Way (Dromos)');
      }
      if (citadel) {
        addRoad(traceTerrainRoad(civic, citadel, terrain, rng, 0.03), 'arterial', 'Nomarch Avenue');
      }
      const stepLong = G.clamp(walledRadius / 4.2, 34, 62);
      const stepCross = stepLong * 0.82;
      for (let k = -5; k <= 5; k++) {
        const off = k * stepLong;
        const longChunks = clipSegmentToDryPolygon(
          G.add(G.add(civic, G.scale(gridBasisY, off)), G.scale(gridBasisX, -reach)),
          G.add(G.add(civic, G.scale(gridBasisY, off)), G.scale(gridBasisX, reach)),
          clipBounds,
          terrain,
          false
        );
        longChunks.forEach((c) => addRoad(c, k === 0 ? 'arterial' : 'secondary'));
      }
      for (let k = -6; k <= 6; k++) {
        const off = k * stepCross;
        const crossChunks = clipSegmentToDryPolygon(
          G.add(G.add(civic, G.scale(gridBasisX, off)), G.scale(gridBasisY, -reach)),
          G.add(G.add(civic, G.scale(gridBasisX, off)), G.scale(gridBasisY, reach)),
          clipBounds,
          terrain,
          false
        );
        crossChunks.forEach((c) => addRoad(c, 'lane'));
      }
    } else {
      // Celtic Oppidum: Organic winding tracks from gates to Assembly & Dun + loose contour loops
      const ringR = walledRadius * 0.56;
      const segs = 20;
      let loop = [];
      for (let s = 0; s <= segs; s++) {
        const ang = (s / segs) * Math.PI * 2;
        const r = ringR * rng.float(0.84, 1.16);
        const pt = { x: civic.x + Math.cos(ang) * r, y: civic.y + Math.sin(ang) * r };
        const dry = terrain.sampleElevation(pt.x, pt.y) >= 1.0 && !terrain.isInRiver(pt.x, pt.y);
        const inside = !clipBounds || G.pointInPolygon(pt, clipBounds);
        if (dry && inside) {
          loop.push(pt);
        } else {
          if (loop.length >= 2) addRoad(smoothPolyline(loop, 1), 'secondary');
          loop = [];
        }
      }
      if (loop.length >= 2) addRoad(smoothPolyline(loop, 1), 'secondary');

      // Organic curving lanes connecting gates & interior compounds
      for (const gate of gates) {
        addRoad(traceTerrainRoad(gate.point, civic, terrain, rng, 0.14), 'arterial');
      }
      const laneCount = Math.min(8, Math.max(4, Math.round(walledRadius / 55)));
      for (let i = 0; i < laneCount; i++) {
        const a1 = (i / laneCount) * Math.PI * 2 + rng.float(-0.2, 0.2);
        const a2 = a1 + rng.float(0.8, 1.4);
        const p1 = pullToDryLand(
          { x: civic.x + Math.cos(a1) * walledRadius * 0.82, y: civic.y + Math.sin(a1) * walledRadius * 0.82 },
          civic,
          terrain,
          1.2
        );
        const p2 = pullToDryLand(
          { x: civic.x + Math.cos(a2) * walledRadius * 0.72, y: civic.y + Math.sin(a2) * walledRadius * 0.72 },
          civic,
          terrain,
          1.2
        );
        addRoad(traceTerrainRoad(p1, p2, terrain, rng, 0.16), 'lane');
      }
      if (citadel) {
        addRoad(traceTerrainRoad(civic, citadel, terrain, rng, 0.15), 'arterial', 'Dun Track');
      }
    }

    // Ensure Citadel always connects cleanly if not already linked
    if (citadel && roadPattern === 'roman_castrum_grid') {
      addRoad(traceTerrainRoad(civic, citadel, terrain, rng, 0.05), 'arterial', 'Via Sacra');
    }

    // 5. Coherent Urban Districts (Voronoi cells clipped to urban footprint)
    // Build urban footprint polygon slightly larger than wallPolygon for extramural sprawl
    const outerFootprint = [];
    const footSides = 24;
    const sprawlMult = manifest.meta.settlementAge === 'ancient' ? 1.24 : manifest.meta.settlementAge === 'young' ? 1.06 : 1.15;
    for (let i = 0; i < footSides; i++) {
      const ang = (i / footSides) * Math.PI * 2;
      const candidate = {
        x: civic.x + Math.cos(ang) * Math.max(urbanRadius, walledRadius * sprawlMult),
        y: civic.y + Math.sin(ang) * Math.max(urbanRadius, walledRadius * sprawlMult)
      };
      outerFootprint.push(pullToDryLand(candidate, civic, terrain, 1.0));
    }

    // Place district seed points using real spatial logic
    const districtSeeds = [];
    districtSeeds.push({
      zone: 'forum',
      x: civic.x,
      y: civic.y,
      wealthTier: 'high',
      isWalled: fort.wallType !== 'none'
    });

    if (citadel) {
      districtSeeds.push({
        zone: 'acropolis',
        x: citadel.x,
        y: citadel.y,
        wealthTier: 'high',
        isWalled: fort.wallType !== 'none'
      });
    }

    if (harbor) {
      const harborInland = G.lerpVec(harbor.point, civic, 0.25);
      districtSeeds.push({
        zone: 'harbor',
        x: harborInland.x,
        y: harborInland.y,
        wealthTier: 'working',
        isWalled: fort.wallType !== 'none'
      });
    }

    // Patrician quarter on higher dry ground opposite the harbor/river
    const patricianAngle = harbor
      ? Math.atan2(civic.y - harbor.point.y, civic.x - harbor.point.x) + rng.float(-0.45, 0.45)
      : orientAngle + 0.6;
    const patricianPt = pullToDryLand(
      {
        x: civic.x + Math.cos(patricianAngle) * walledRadius * 0.56,
        y: civic.y + Math.sin(patricianAngle) * walledRadius * 0.56
      },
      civic,
      terrain,
      1.5
    );
    districtSeeds.push({
      zone: 'patrician',
      x: patricianPt.x,
      y: patricianPt.y,
      wealthTier: 'high',
      isWalled: fort.wallType !== 'none'
    });

    // Artisan quarter near water/gate
    const artisanAngle = patricianAngle + Math.PI * 0.68;
    const artisanPt = pullToDryLand(
      {
        x: civic.x + Math.cos(artisanAngle) * walledRadius * 0.58,
        y: civic.y + Math.sin(artisanAngle) * walledRadius * 0.58
      },
      civic,
      terrain,
      1.2
    );
    districtSeeds.push({
      zone: 'artisan',
      x: artisanPt.x,
      y: artisanPt.y,
      wealthTier: 'medium',
      isWalled: fort.wallType !== 'none'
    });

    // 1–2 Residential quarters
    const resCount = manifest.summary.population >= 3000 ? 2 : 1;
    for (let r = 0; r < resCount; r++) {
      const resAngle = patricianAngle - Math.PI * (0.62 + r * 0.55);
      const resPt = pullToDryLand(
        {
          x: civic.x + Math.cos(resAngle) * walledRadius * 0.62,
          y: civic.y + Math.sin(resAngle) * walledRadius * 0.62
        },
        civic,
        terrain,
        1.2
      );
      districtSeeds.push({
        zone: 'residential',
        x: resPt.x,
        y: resPt.y,
        wealthTier: 'working',
        isWalled: fort.wallType !== 'none'
      });
    }

    // Extramural suburb outside primary highway gate (for towns/cities)
    if (fort.wallType !== 'none' && gates.length > 0) {
      const mainGate = gates[0];
      const outDir = G.normalize(G.sub(mainGate.point, civic));
      const subPt = pullToDryLand(
        G.add(mainGate.point, G.scale(outDir, walledRadius * 0.28)),
        civic,
        terrain,
        1.2
      );
      districtSeeds.push({
        zone: 'extramural',
        x: subPt.x,
        y: subPt.y,
        wealthTier: 'rural',
        isWalled: false
      });
    }

    const zoneCounters = Object.create(null);
    const districts = [];
    for (let i = 0; i < districtSeeds.length; i++) {
      const seed = districtSeeds[i];
      const poly = buildVoronoiCell(districtSeeds, i, outerFootprint);
      if (poly.length < 3 || G.polygonArea(poly) < 400) continue;

      const zIdx = zoneCounters[seed.zone] || 0;
      zoneCounters[seed.zone] = zIdx + 1;

      districts.push({
        id: `district-${i}`,
        zone: seed.zone,
        name: getDistrictName(seed.zone, cultureId, zIdx),
        description: getDistrictSummary(seed.zone, cultureShortName),
        wealthTier: seed.wealthTier,
        isWalled: seed.isWalled,
        polygon: poly,
        centroid: G.polygonCentroid(poly),
        areaHa: Number((G.polygonArea(poly) / 10000).toFixed(1)),
        originEra: eraId,
        status: 'active'
      });
    }

    // 6. Notable Landmarks (clickable in Phase 2 Viewport!)
    const landmarks = [];
    landmarks.push({
      id: 'landmark-civic',
      kind: 'civic',
      name: layoutStyle.centerLabel || 'FORUM',
      subtitle: (manifest.buildings.find((b) => b.id === 'forum') || { name: 'Civic Center' }).name,
      point: civic,
      radius: Math.max(18, Math.min(46, walledRadius * 0.12)),
      originEra: eraId,
      status: 'active'
    });

    if (citadel) {
      landmarks.push({
        id: 'landmark-citadel',
        kind: 'citadel',
        name: layoutStyle.citadelLabel || 'ACROPOLIS',
        subtitle: fort.name,
        point: citadel,
        radius: Math.max(20, Math.min(54, walledRadius * 0.14)),
        originEra: eraId,
        status: 'active'
      });
    }

    if (harbor) {
      landmarks.push({
        id: 'landmark-harbor',
        kind: 'harbor',
        name: harbor.type === 'river' ? 'RIVER QUAYS' : 'HARBOR',
        subtitle: harbor.type === 'sea' ? 'Sheltered Maritime Port & Quays' : 'Waterfront Landing & Wharves',
        point: harbor.point,
        waterDir: harbor.waterDir,
        radius: Math.max(16, Math.min(40, walledRadius * 0.1)),
        originEra: eraId,
        status: 'active'
      });
    }

    // Extramural Necropolis along first highway outside walls
    const landRoute = externalRoutes.find((r) => r.type !== 'sea_lane' && r.points.length >= 4);
    if (landRoute && manifest.buildings.some((b) => b.id === 'necropolis')) {
      const idx = Math.max(1, Math.floor(landRoute.points.length * 0.34));
      const basePt = landRoute.points[idx];
      const nextPt = landRoute.points[Math.min(landRoute.points.length - 1, idx + 1)];
      const side = G.perp(G.normalize(G.sub(nextPt, basePt)));
      const necroPt = pullToDryLand(G.add(basePt, G.scale(side, 28)), civic, terrain, 1.2);
      landmarks.push({
        id: 'landmark-necropolis',
        kind: 'necropolis',
        name: 'NECROPOLIS',
        subtitle: 'Extramural Burial Grounds & Tombs',
        point: necroPt,
        radius: Math.max(14, Math.min(30, walledRadius * 0.08)),
        originEra: eraId,
        status: 'active'
      });
    }

    return {
      meta: {
        eraId,
        cultureId,
        roadPattern,
        orientAngle,
        walledRadius,
        urbanRadius
      },
      fortifications: {
        wallType: fort.wallType,
        wallPolygon,
        outerWallPolygon,
        gates,
        towers
      },
      bridges,
      externalRoutes,
      roads,
      districts,
      landmarks
    };
  }

  CityGen.sim = CityGen.sim || {};
  CityGen.sim.generateLayout = generateLayout;
})(globalThis.CityGen = globalThis.CityGen || {});
