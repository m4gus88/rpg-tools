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
   * Check whether a point is strictly dry and clear of both sea/lake and the river channel + bank buffer.
   */
  function isStrictlyDry(pt, terrain, bankMargin) {
    if (terrain.sampleElevation(pt.x, pt.y) < 1.1) return false;
    if (terrain.river) {
      const rInfo = terrain.distToRiver(pt.x, pt.y);
      const halfClear = rInfo.width * 0.56 + (bankMargin || 4);
      if (rInfo.dist < halfClear) return false;
    }
    return true;
  }

  /**
   * Check whether a point lies on or immediately adjacent to any existing bridge deck.
   */
  function isOnAnyBridge(pt, bridges) {
    const G = CityGen.core.geom;
    for (let i = 0; i < bridges.length; i++) {
      const br = bridges[i];
      if (G.pointToSegmentDist(pt, br.a, br.b) <= Math.max(12, br.width * 0.85)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Clip a line segment [a, b] against polygon containment & dry land, returning 0+ dry sub-polylines.
   */
  function clipSegmentToDryPolygon(a, b, polygon, terrain, allowBridges, stepMeters, bridges) {
    const G = CityGen.core.geom;
    const totalLen = G.dist(a, b);
    if (totalLen < 4) return [];
    const steps = Math.max(6, Math.ceil(totalLen / (stepMeters || 6)));
    const chunks = [];
    let current = [];

    for (let i = 0; i <= steps; i++) {
      const p = G.lerpVec(a, b, i / steps);
      const inside = !polygon || G.pointInPolygon(p, polygon);
      const onBridge = allowBridges && bridges && isOnAnyBridge(p, bridges);
      const dry = onBridge || isStrictlyDry(p, terrain, 3);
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
   * Remove redundant collinear intermediate points created during fine-step water clipping,
   * keeping crisp long straight segments and exact curves for road rendering & lot sampling.
   */
  function simplifyPolyline(pts, minSegmentLen, angleTol) {
    if (!pts || pts.length <= 2) return pts;
    const G = CityGen.core.geom;
    const minLen = minSegmentLen || 22;
    const cosTol = Math.cos(angleTol || 0.08);
    const out = [pts[0]];

    for (let i = 1; i < pts.length - 1; i++) {
      const prev = out[out.length - 1];
      const curr = pts[i];
      const next = pts[i + 1];
      const dPrev = G.dist(prev, curr);
      if (dPrev < 5) continue;

      const v1 = G.normalize(G.sub(curr, prev));
      const v2 = G.normalize(G.sub(next, curr));
      const straight = G.dot(v1, v2) >= cosTol;
      if (!straight || dPrev >= minLen) {
        out.push(curr);
      }
    }
    const last = pts[pts.length - 1];
    if (G.dist(out[out.length - 1], last) >= 2) {
      out.push(last);
    }
    return out;
  }

  /**
   * Sanitize any polyline (e.g. curved lanes, rings, organic tracks) against river, sea,
   * and excluded landmark interiors (Citadel summit, Necropolis tombs),
   * splitting cleanly at edges unless passing over a bridge deck.
   */
  function sanitizePolylineAgainstWater(pts, terrain, bridges, allowBridges, exclusions) {
    if (!pts || pts.length < 2) return [];
    const G = CityGen.core.geom;
    const chunks = [];
    let current = [];

    function isExcluded(p) {
      if (!exclusions || exclusions.length === 0) return false;
      for (let i = 0; i < exclusions.length; i++) {
        const ex = exclusions[i];
        if (G.dist(p, ex.point) < ex.radius) return true;
      }
      return false;
    }

    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const segLen = G.dist(a, b);
      const subSteps = Math.max(1, Math.ceil(segLen / 6));
      for (let s = 0; s < subSteps; s++) {
        const p = G.lerpVec(a, b, s / subSteps);
        const ok = !isExcluded(p) && ((allowBridges && isOnAnyBridge(p, bridges)) || isStrictlyDry(p, terrain, 2.5));
        if (ok) {
          current.push(p);
        } else {
          if (current.length >= 2) chunks.push(simplifyPolyline(current, 24, 0.08));
          current = [];
        }
      }
    }
    const last = pts[pts.length - 1];
    if (!isExcluded(last) && ((allowBridges && isOnAnyBridge(last, bridges)) || isStrictlyDry(last, terrain, 2.5))) {
      current.push(last);
    }
    if (current.length >= 2) chunks.push(simplifyPolyline(current, 24, 0.08));
    return chunks.filter((c) => c.length >= 2 && G.dist(c[0], c[c.length - 1]) >= 8);
  }

  /**
   * Detect exact intersection(s) between a polyline and the terrain river centerline.
   */
  function findRiverCrossingsOnPolyline(pts, terrain) {
    if (!terrain.river || !pts || pts.length < 2) return [];
    const G = CityGen.core.geom;
    const rPts = terrain.river.points;
    const hits = [];
    for (let i = 0; i < pts.length - 1; i++) {
      for (let k = 0; k < rPts.length - 1; k++) {
        const hit = G.segmentIntersection(pts[i], pts[i + 1], rPts[k], rPts[k + 1]);
        if (hit) {
          const tangent = G.normalize(G.sub(rPts[k + 1], rPts[k]));
          hits.push({
            point: { x: hit.x, y: hit.y },
            riverIdx: k,
            roadSegIdx: i,
            tangent,
            normal: G.perp(tangent),
            width: terrain.river.widths[k] || terrain.river.baseWidth
          });
        }
      }
    }
    return hits;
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
   * Trace a terrain-aware organic highway from startPt to endPt avoiding sea, lake,
   * meandering river channels, and steep slopes.
   */
  function traceTerrainRoad(startPt, endPt, terrain, rng, wobbleScale) {
    const G = CityGen.core.geom;
    const totalDist = G.dist(startPt, endPt);
    const segments = Math.max(6, Math.min(28, Math.round(totalDist / Math.max(32, totalDist / 20))));
    const pts = [startPt];
    const dir = G.normalize(G.sub(endPt, startPt));
    const perp = G.perp(dir);
    const phase = rng.float(0, Math.PI * 2);
    const phase2 = rng.float(0, Math.PI * 2);
    const wobble = (wobbleScale || 0.06) * totalDist;
    const startElev = terrain.sampleElevation(startPt.x, startPt.y);
    const endElev = terrain.sampleElevation(endPt.x, endPt.y);
    const probeStep = Math.max(12, Math.min(44, totalDist * 0.032));

    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const base = G.lerpVec(startPt, endPt, t);
      const targetElev = G.lerp(startElev, endElev, t);
      const env = Math.sin(t * Math.PI);
      const offset = (Math.sin(t * Math.PI * 2 + phase) * 0.72 + Math.sin(t * Math.PI * 3 + phase2) * 0.28) * wobble * env;
      const candidate = G.add(base, G.scale(perp, offset));

      // Search lateral offsets for dry, river-clear, contour-hugging, low-slope footing
      let bestPt = candidate;
      let bestCost = Infinity;
      for (let k = -6; k <= 6; k++) {
        const probe = G.add(candidate, G.scale(perp, k * probeStep));
        const h = terrain.sampleElevation(probe.x, probe.y);
        const slope = terrain.sampleSlope(probe.x, probe.y);
        let waterPenalty = h < 1.1 ? 1400 - h * 60 : 0;
        if (terrain.river) {
          const rInfo = terrain.distToRiver(probe.x, probe.y);
          const safeDist = rInfo.width * 0.72 + 6;
          if (rInfo.dist < safeDist) {
            waterPenalty += 1050 + (safeDist - rInfo.dist) * 28;
          }
        }
        const contourCost = Math.abs(h - targetElev) * 1.15;
        const slopeCost = slope * 290 + (slope > 0.22 ? (slope - 0.22) * 600 : 0);
        const cost = waterPenalty + slopeCost + contourCost + Math.abs(k) * 2.4;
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
   * Build an organic, terrain-hugging polygon for landmarks (Acropolis/Citadel hilltop,
   * Necropolis precinct, or oriented Civic Plaza) so they never look like sterile circles.
   */
  function buildOrganicLandmarkPolygon(center, radius, terrain, rng, sides, orientAngle, kind) {
    const G = CityGen.core.geom;
    if (kind === 'civic') {
      const hw = radius * 0.76;
      const hd = radius * 0.56;
      const ang = orientAngle || 0;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      const rot = (lx, ly) => ({ x: center.x + lx * c - ly * s, y: center.y + lx * s + ly * c });
      // Slightly chamfered organic plaza aligned to main city axis
      const ch = Math.min(hw, hd) * 0.18;
      return [
        rot(-hw + ch, -hd),
        rot(hw - ch, -hd),
        rot(hw, -hd + ch),
        rot(hw, hd - ch),
        rot(hw - ch, hd),
        rot(-hw + ch, hd),
        rot(-hw, hd - ch),
        rot(-hw, -hd + ch)
      ];
    }
    const n = sides || 12;
    const p1 = rng.float(0, Math.PI * 2);
    const p2 = rng.float(0, Math.PI * 2);
    const centerElev = terrain ? terrain.sampleElevation(center.x, center.y) : 10;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (orientAngle || 0);
      let r = radius * (1 + 0.13 * Math.sin(a * 2 + p1) + 0.08 * Math.sin(a * 3 + p2) + rng.float(-0.05, 0.05));
      if (terrain && kind === 'citadel') {
        // Hug the hilltop crest: extend slightly along high ridges, pull in on steep drops
        const probe = { x: center.x + Math.cos(a) * r, y: center.y + Math.sin(a) * r };
        const h = terrain.sampleElevation(probe.x, probe.y);
        if (h < centerElev - 6) r *= 0.88;
        else if (h >= centerElev - 2) r *= 1.07;
      }
      pts.push({ x: center.x + Math.cos(a) * r, y: center.y + Math.sin(a) * r });
    }
    return pts;
  }

  /**
   * Build culturally shaped, terrain-aware fortification wall polygon.
   */
  function buildFortificationPolygon(center, citadel, hasAcropolis, walledRadius, layoutStyle, terrain, rng, wallType) {
    const G = CityGen.core.geom;
    const wallShape = (layoutStyle && layoutStyle.wallShape) || 'contour_polygon';
    const isStarFort =
      wallType === 'bastion_fort' ||
      wallType === 'star_fort' ||
      wallType === 'double_star_fort' ||
      (wallShape === 'star_bastion' && wallType !== 'none' && wallType !== 'palisade');
    const rawPts = [];

    // Primary orientation angle for rectilinear cities (aligns with river or coast if present)
    let orientAngle = rng.float(-0.22, 0.22);
    if (terrain.river) {
      orientAngle = terrain.river.flowAngle;
    } else if (terrain.meta.features.includes('seashore')) {
      orientAngle = terrain.meta.seaAngle + Math.PI * 0.5;
    }

    if (isStarFort) {
      // Trace Italienne Star-Fortress: projecting angular artillery bastions joined by recessed curtain walls
      const bastions = walledRadius > 300 ? 9 : walledRadius > 160 ? 7 : 6;
      const step = (Math.PI * 2) / bastions;
      for (let i = 0; i < bastions; i++) {
        const ang = i * step + orientAngle;
        let baseR = walledRadius * rng.float(0.95, 1.04);
        if (hasAcropolis && citadel) {
          const toCitadel = G.sub(citadel, center);
          const citAng = Math.atan2(toCitadel.y, toCitadel.x);
          const diff = Math.abs(Math.atan2(Math.sin(ang - citAng), Math.cos(ang - citAng)));
          if (diff < 0.72) {
            const needed = G.len(toCitadel) + walledRadius * 0.22;
            baseR = Math.max(baseR, G.lerp(baseR, needed, Math.cos((diff / 0.72) * Math.PI * 0.5)));
          }
        }
        const shoulderOff = step * 0.22;
        const leftAng = ang - shoulderOff;
        const rightAng = ang + shoulderOff;
        const curtainAng = ang + step * 0.5;
        rawPts.push({ x: center.x + Math.cos(leftAng) * (baseR * 0.93), y: center.y + Math.sin(leftAng) * (baseR * 0.93) });
        rawPts.push({ x: center.x + Math.cos(ang) * (baseR * 1.15), y: center.y + Math.sin(ang) * (baseR * 1.15) });
        rawPts.push({ x: center.x + Math.cos(rightAng) * (baseR * 0.93), y: center.y + Math.sin(rightAng) * (baseR * 0.93) });
        rawPts.push({ x: center.x + Math.cos(curtainAng) * (baseR * 0.90), y: center.y + Math.sin(curtainAng) * (baseR * 0.90) });
      }
    } else if (wallShape === 'rectilinear_chamfered' || wallShape === 'rectilinear_enclosure') {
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
      const sides = 16;
      const p1 = rng.float(0, Math.PI * 2);
      for (let i = 0; i < sides; i++) {
        const ang = (i / sides) * Math.PI * 2 + orientAngle;
        const r = walledRadius * (1 + 0.07 * Math.sin(ang * 2 + p1) + rng.float(-0.04, 0.04));
        rawPts.push({ x: center.x + Math.cos(ang) * r, y: center.y + Math.sin(ang) * r });
      }
    } else {
      // Organic terrain-conforming contour polygon (multi-lobed valley expansion & ridge hugging — never a sterile circle!)
      const sides = wallShape === 'organic_hillfort' ? 24 : 26;
      const ph1 = rng.float(0, Math.PI * 2);
      const ph2 = rng.float(0, Math.PI * 2);
      const ph3 = rng.float(0, Math.PI * 2);
      const amp1 = wallShape === 'organic_hillfort' ? 0.16 : 0.13;
      const amp2 = wallShape === 'organic_hillfort' ? 0.10 : 0.085;
      const amp3 = 0.045;

      const radii = [];
      for (let i = 0; i < sides; i++) {
        const ang = (i / sides) * Math.PI * 2;
        const harmonic =
          1.0 +
          amp1 * Math.sin(ang * 2 + ph1) +
          amp2 * Math.sin(ang * 3 + ph2) +
          amp3 * Math.sin(ang * 5 + ph3);
        let baseR = walledRadius * harmonic;

        // Probe terrain along this ray: expand gently into flat valleys, pull in tightly along steep slopes
        let bestR = baseR;
        let bestScore = Infinity;
        for (const mult of [0.84, 0.92, 1.0, 1.09, 1.18]) {
          const testR = baseR * mult;
          const px = center.x + Math.cos(ang) * testR;
          const py = center.y + Math.sin(ang) * testR;
          const h = terrain.sampleElevation(px, py);
          const slope = terrain.sampleSlope(px, py);
          const waterPen = h < 1.2 ? 600 : 0;
          const riverBonus = terrain.river && terrain.distToRiver(px, py).dist < walledRadius * 0.24 ? -12 : 0;
          const slopePen = slope * 180;
          const devPen = Math.abs(mult - 1.0) * 32;
          const sc = waterPen + slopePen + devPen + riverBonus;
          if (sc < bestScore) {
            bestScore = sc;
            bestR = testR;
          }
        }
        let r = bestR;

        // Stretch polygon organically to enclose the Acropolis / Castle Hill
        if (hasAcropolis && citadel) {
          const toCitadel = G.sub(citadel, center);
          const citAng = Math.atan2(toCitadel.y, toCitadel.x);
          const diff = Math.abs(Math.atan2(Math.sin(ang - citAng), Math.cos(ang - citAng)));
          if (diff < 0.78) {
            const needed = G.len(toCitadel) + walledRadius * 0.24;
            r = Math.max(r, G.lerp(r, needed, Math.cos((diff / 0.78) * Math.PI * 0.5)));
          }
        }
        radii.push(r);
      }

      // Smooth adjacent radii slightly so the perimeter sweeps organically without jagged spikes
      for (let i = 0; i < sides; i++) {
        const ang = (i / sides) * Math.PI * 2;
        const rSm = radii[(i - 1 + sides) % sides] * 0.22 + radii[i] * 0.56 + radii[(i + 1) % sides] * 0.22;
        rawPts.push({ x: center.x + Math.cos(ang) * rSm, y: center.y + Math.sin(ang) * rSm });
      }
    }

    // Pull every vertex onto dry land, then refine any chord that cuts across a coastal bay
    let dryPts = rawPts.map((pt) => pullToDryLand(pt, center, terrain, 1.5));
    const refined = [];
    for (let i = 0; i < dryPts.length; i++) {
      const a = dryPts[i];
      const b = dryPts[(i + 1) % dryPts.length];
      refined.push(a);
      const mid = G.lerpVec(a, b, 0.5);
      if (terrain.sampleElevation(mid.x, mid.y) < 1.0) {
        refined.push(pullToDryLand(mid, center, terrain, 1.5));
      }
    }
    return { polygon: refined, orientAngle };
  }

  /**
   * Compute total polyline length in meters.
   */
  function polylineLength(pts) {
    const G = CityGen.core.geom;
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      total += G.dist(pts[i], pts[i + 1]);
    }
    return Math.round(total);
  }

  /**
   * Build historically grounded surface, width, drainage, and traffic specs for a road.
   */
  function describeRoad(tier, cultureId, population, ageId) {
    const isSmall = population < 650;
    const isLarge = population >= 4500;

    const surfaceByCulture = {
      roman: {
        highway: isSmall ? 'Compacted Gravel & Stone Causeway' : 'Basalt Flagstone Paved (Via Strata)',
        arterial: isSmall ? 'Gravel & Stone Slabs' : 'Dressed Basalt Flagstones',
        secondary: isSmall ? 'Packed Dirt & Gravel' : 'Cobblestone Paved',
        lane: isLarge ? 'Narrow Cobbles & Packed Earth' : 'Packed Dirt & Gravel'
      },
      greek: {
        highway: isSmall ? 'Wheel-Rutted Limestone Track' : 'Dressed Stone & Packed Gravel',
        arterial: isSmall ? 'Packed Stone & Earth' : 'Limestone Flagstone Paved',
        secondary: isSmall ? 'Packed Earth & Gravel' : 'Fitted Fieldstone & Gravel',
        lane: 'Stepped Earth & Cobbles'
      },
      persian: {
        highway: isSmall ? 'Compacted Caravan Track' : 'Gravel & Stone Royal Road',
        arterial: isSmall ? 'Packed Clay & Stone' : 'Brick & Stone Paved (Shaded Arcade)',
        secondary: isSmall ? 'Hard-Packed Earth' : 'Fired Brick & Packed Clay',
        lane: 'Narrow Shaded Clay Alley'
      },
      egyptian: {
        highway: 'Packed Silt, Sand & Stone Causeway',
        arterial: isSmall ? 'Compacted Mudbrick & Silt' : 'Limestone Processional Slabs',
        secondary: 'Hard-Packed Mudbrick & Earth',
        lane: 'Narrow Packed Earth & Sand'
      },
      celtic: {
        highway: 'Timber-Corduroy & Compacted Gravel',
        arterial: isLarge ? 'Gravel Metalled Track with Timber Kerbs' : 'Compacted Dirt & Gravel Track',
        secondary: 'Packed Dirt & Wheel-Rutted Gravel',
        lane: 'Winding Dirt & Turf Path'
      },
      feudal_west: {
        highway: isSmall ? 'Rutted Cart Track & Gravel' : 'Cobbled King\'s Highway',
        arterial: isSmall ? 'Packed Gravel & Fieldstone' : 'Cobbled Guild Street with Central Gutter',
        secondary: isLarge ? 'Cobbles & Packed Earth' : 'Hard-Packed Mud, Gravel & Straw',
        lane: 'Narrow Half-Timbered Shambles Alley'
      },
      byzantine: {
        highway: isSmall ? 'Repaired Imperial Gravel Road' : 'Stone-Paved Imperial Highway',
        arterial: isLarge ? 'Colonnaded Marble & Flagstone Avenue (Mese)' : 'Dressed Stone & Brick Street',
        secondary: 'Fitted Cobbles & Packed Earth',
        lane: 'Stepped Stone & Brick Alley'
      },
      islamic_caliphate: {
        highway: isSmall ? 'Compacted Caravan Track' : 'Flagstone & Gravel Caravan Highway',
        arterial: isLarge ? 'Shaded Stone-Paved Suq Avenue' : 'Fired-Brick & Packed Earth Street',
        secondary: 'Hard-Packed Brick & Plaster Lane',
        lane: 'Narrow Shaded Cul-de-Sac (Darb)'
      },
      norse_north: {
        highway: 'Corduroy Timber & Gravel Track',
        arterial: isLarge ? 'Split-Log Plank Road (Bryggja)' : 'Compacted Gravel & Timber Curb Way',
        secondary: 'Packed Gravel & Earth Lane',
        lane: 'Winding Mud & Plank Footpath'
      },
      eastern_frontier: {
        highway: 'Corduroy Log Highway & Packed Earth',
        arterial: isLarge ? 'Layered Split-Log Plank Street (Mostovaya)' : 'Packed Gravel & Log-Curb Road',
        secondary: 'Plank-Laid & Packed Dirt Lane',
        lane: 'Narrow Timber-Fenced Back Lane'
      },
      renaissance_europe: {
        highway: isSmall ? 'Macadam & Gravel Post Road' : 'Paved Royal Coaching Highway',
        arterial: isLarge ? 'Cut-Granite Pavé Grand Boulevard with Sidewalks' : 'Dressed Cobblestone Corso',
        secondary: 'Fitted Cobblestone Street with Stone Gutters',
        lane: 'Narrow Cobble & Flagstone Alley'
      },
      ottoman_imperial: {
        highway: isSmall ? 'Packed Stone & Caravan Track' : 'Paved Imperial Post Road',
        arterial: isLarge ? 'Dressed Stone Divan Avenue' : 'Cobblestone Bazaar Street',
        secondary: 'Stepped Cobble Mahalle Lane',
        lane: 'Shaded Timber-Overhung Alley (Cikmaz)'
      },
      maritime_republic: {
        highway: 'Brick-Paved Canal Towpath & Post Road',
        arterial: 'Clinker-Brick Paved Quay & Canal Street',
        secondary: 'Herringbone Clinker-Brick Street',
        lane: 'Narrow Brick Passage & Hofje Walk'
      },
      colonial_frontier: {
        highway: isSmall ? 'Rutted Wagon & Stagecoach Track' : 'Gravelled King\'s Highway',
        arterial: isLarge ? 'Ballast-Stone & Cobble Parade Street' : 'Packed Gravel & Shell-Metalled Street',
        secondary: 'Compacted Earth, Crushed Shell & Gravel',
        lane: 'Narrow Planked Wharf Alley'
      },
      edo_east: {
        highway: 'Gravelled Kaido Post Highway with Pine Alleys',
        arterial: isLarge ? 'Flagstone & Compacted Gravel Main Dori' : 'Well-Kept Gravel Castle Street',
        secondary: 'Packed Gravel Machi Street with Wooden Drains',
        lane: 'Narrow Timber-Fenced Roji Alley'
      },
      victorian_british: {
        highway: 'Macadamized Turnpike & Coaching Highway',
        arterial: isLarge ? 'Granite-Sett Boulevard with Gaslamps & Tramway' : 'Cobbled High Street with Kerb Pavements',
        secondary: 'Granite-Sett & Macadam Terraced Street',
        lane: 'Narrow Brick-Walled Mews & Back Alley'
      },
      continental_belle_epoque: {
        highway: 'Tree-Lined Imperial Route Nationale',
        arterial: isLarge ? 'Wide Haussmann Tree-Lined Boulevard with Gaslamps' : 'Paved Grand Avenue with Sidewalks',
        secondary: 'Stone-Paved Boulevard & Quarter Street',
        lane: 'Narrow Paved Passage & Courtyard Lane'
      },
      american_gilded: {
        highway: 'Graded Macadam & Planked Turnpike',
        arterial: isLarge ? 'Granite-Block Avenue with Streetcar Tracks & Gaslamps' : 'Brick-Paved Main Street with Boardwalks',
        secondary: 'Macadam & Brick-Paved Grid Street',
        lane: 'Narrow Service Alley & Freight Slip'
      },
      imperial_eastern: {
        highway: 'Imperial Post Highway & Cobble Road',
        arterial: isLarge ? 'Wide Granite-Block Prospekt with Gaslamps' : 'Cobbled Main Prospekt',
        secondary: 'Cobblestone Urban Street',
        lane: 'Courtyard Archway & Side Pereulok'
      },
      meiji_modernizing: {
        highway: 'Macadamized National Highway',
        arterial: isLarge ? 'Gaslit Brick-and-Macadam Ginza Avenue' : 'Graded Gravel & Stone Curb Dori',
        secondary: 'Compacted Gravel Machi Street',
        lane: 'Narrow Wooden-Eaves Roji Alley'
      },
      european_historic: {
        highway: 'Divided Multi-Lane Motorway / Autobahn',
        arterial: isLarge ? 'Tree-Lined Asphalt Boulevard with Tram & Bike Lanes' : 'Paved Urban Avenue with Sidewalks',
        secondary: 'Paved Mixed-Use Street (Cobblestone in Old Town)',
        lane: 'Pedestrianized Cobble Alley & Passage'
      },
      north_american_metro: {
        highway: 'Divided Interstate Expressway (4–6 Lanes)',
        arterial: isLarge ? 'Multi-Lane Asphalt Arterial Avenue with Traffic Signals' : 'Four-Lane Paved Boulevard',
        secondary: 'Two-Lane Curbed Asphalt Street with Street Parking',
        lane: 'Paved Rear Service Alley'
      },
      east_asian_megacity: {
        highway: 'Elevated Urban Expressway & Tollway',
        arterial: isLarge ? 'Wide Asphalt Dori with Subway Exits & Neon Signage' : 'Curbed Asphalt Avenue with Crosswalks',
        secondary: 'Compact Paved Commercial Street',
        lane: 'Narrow Lantern-Lit Pedestrian Yokocho'
      },
      middle_eastern_gulf: {
        highway: 'Multi-Lane Divided Desert & Coastal Highway',
        arterial: isLarge ? 'Palm-Lined Multi-Lane Corniche Boulevard' : 'Wide Asphalt Urban Avenue',
        secondary: 'Paved Residential & Commercial Street',
        lane: 'Shaded Pedestrian Souq Walk'
      },
      latin_american_metro: {
        highway: 'Divided Autopista & Ring Highway',
        arterial: isLarge ? 'Wide Tree-Lined Avenida with Bus Rapid Transit Lane' : 'Paved Urban Avenida',
        secondary: 'Curbed Asphalt & Cobble Neighborhood Calle',
        lane: 'Stepped Hillside Pasaje & Walk'
      }
    };

    const cultureTable = surfaceByCulture[cultureId] || surfaceByCulture.roman;
    const surface = cultureTable[tier] || 'Packed Earth & Gravel';
    const isPaved = /flagstone|cobble|slab|brick|paved/i.test(surface);

    const widthMeters =
      tier === 'highway' ? (isLarge ? 8.5 : 6.5)
      : tier === 'arterial' ? (isLarge ? 9.5 : 7.0)
      : tier === 'secondary' ? 4.5
      : 2.8;

    const condition =
      ageId === 'young'
        ? 'Freshly laid with crisp edges'
        : ageId === 'ancient'
          ? isPaved
            ? 'Deeply wheel-rutted and patched over centuries'
            : 'Deeply sunken and worn by generations of carts'
          : 'Well-traveled and periodically repaired';

    const drainage =
      isPaved && isLarge && (cultureId === 'roman' || cultureId === 'greek' || cultureId === 'persian')
        ? 'Crowned surface with stone curbs and storm drains'
        : tier === 'highway' || tier === 'arterial'
          ? 'Crowned camber with open roadside ditches'
          : 'Unlined surface runoff (muddy in heavy rain)';

    const traffic =
      tier === 'highway'
        ? 'Two-way ox-carts, merchant caravans, and mounted couriers'
        : tier === 'arterial'
          ? 'Busy two-way wagons, litters, and heavy foot traffic'
          : tier === 'secondary'
            ? 'Single cart width with pedestrian passing space'
            : 'Foot traffic, pack mules, and handcarts only';

    return {
      surface,
      isPaved,
      widthMeters,
      condition,
      drainage,
      traffic
    };
  }

  /**
   * Build grounded structural specifications for the city's fortification perimeter.
   */
  function describeFortificationWall(fort, cultureId, ageId) {
    const wt = fort.wallType;
    const condition =
      ageId === 'young'
        ? 'Newly raised; sharp stonework and sound timber'
        : ageId === 'ancient'
          ? 'Ancient lower courses topped with later repairs and buttresses'
          : 'Solid, weathered, and actively maintained by civic masons';

    if (wt === 'none') {
      return {
        kind: 'Unfortified Boundary (Pomerium)',
        material: 'Boundary stones, low field walls, and open approaches',
        heightMeters: 0,
        thicknessMeters: 0,
        hasDitch: false,
        hasWalkway: false,
        condition: 'Open settlement boundary with no defensive curtain wall'
      };
    }

    if (wt === 'palisade') {
      return {
        kind: 'Timber Palisade & Earthen Rampart',
        material: 'Sharpened oak/pine logs set atop an earthen bank behind a dry ditch (fossa)',
        heightMeters: 3.4,
        thicknessMeters: 1.5,
        hasDitch: true,
        hasWalkway: true,
        condition
      };
    }

    if (wt === 'metro_beltway') {
      return {
        kind: 'Divided Orbital Expressway & Metro Beltway',
        material: 'Grade-separated multi-lane reinforced concrete & asphalt ring highway with median barriers, noise walls, and interchange ramps',
        heightMeters: 0,
        thicknessMeters: 36,
        hasDitch: false,
        hasWalkway: false,
        condition: 'High-speed 24/7 metropolitan orbital highway encircling the urban core'
      };
    }

    if (wt === 'ring_boulevard') {
      return {
        kind: 'Grand Ring Boulevard & Municipal Promenade (Former Wall Line)',
        material: 'Wide tree-lined macadam & granite-sett circular boulevard laid directly over demolished historic ramparts, lined with parks and gaslamps',
        heightMeters: 0,
        thicknessMeters: 28,
        hasDitch: false,
        hasWalkway: true,
        condition: 'Gaslit municipal ring avenue replacing obsolete masonry fortifications'
      };
    }

    if (wt === 'detached_forts') {
      return {
        kind: 'Ring Boulevard & Outer Detached Masonry Forts',
        material: 'Inner ring boulevard backed by a defensive perimeter of polygonal brick-and-concrete casemated forts, earthworks, and military rail links',
        heightMeters: 6.5,
        thicknessMeters: 16.0,
        hasDitch: true,
        hasWalkway: true,
        condition
      };
    }

    if (wt === 'bastion_fort' || wt === 'star_fort' || wt === 'double_star_fort') {
      const isDoubleStar = wt === 'double_star_fort';
      if (cultureId === 'edo_east') {
        return {
          kind: isDoubleStar ? 'Concentric Stone-Base Castle Moats & Curtain Walls' : 'Battered Stone-Base Wall & White-Plaster Ramparts',
          material: 'Curved dry-laid granite ishigaki stone bases topped with whitewashed earthen walls, loopholes, and broad water moats',
          heightMeters: isDoubleStar ? 11.5 : 8.8,
          thicknessMeters: 6.5,
          hasDitch: true,
          hasWalkway: true,
          condition
        };
      }
      return {
        kind: isDoubleStar
          ? 'Concentric Vauban Star-Fortress, Ravelins & Glacis'
          : wt === 'star_fort'
            ? 'Trace Italienne Star-Fortress & Artillery Citadel'
            : 'Bastioned Earth-and-Brick Curtain Wall',
        material: 'Low, massive earthen ramparts revetted in fired brick and ashlar stone with projecting pentagonal cannon bastions and flooded moat',
        heightMeters: isDoubleStar ? 7.8 : 6.4,
        thicknessMeters: isDoubleStar ? 14.0 : 10.5,
        hasDitch: true,
        hasWalkway: true,
        condition
      };
    }

    const isDouble = wt === 'double_wall_citadel';
    if (cultureId === 'celtic') {
      return {
        kind: isDouble ? 'Concentric Murus Gallicus Ramparts' : 'Murus Gallicus Timber-Laced Rampart',
        material: 'Interlocking iron-spiked oak beams packed with earth/rubble and faced in drystone masonry',
        heightMeters: isDouble ? 7.2 : 5.8,
        thicknessMeters: 3.8,
        hasDitch: true,
        hasWalkway: true,
        condition
      };
    }

    if (cultureId === 'persian' || cultureId === 'egyptian' || cultureId === 'islamic_caliphate') {
      return {
        kind: isDouble ? 'Double Curtain Walls & Fortified Qasbah' : 'Battered Masonry & Mudbrick Curtain Wall',
        material: 'Thick stone-footed masonry and fired-brick/mudbrick curtain wall with merlons and corner bastions',
        heightMeters: isDouble ? 10.2 : 8.0,
        thicknessMeters: isDouble ? 4.4 : 3.4,
        hasDitch: true,
        hasWalkway: true,
        condition
      };
    }

    if (cultureId === 'feudal_west' || cultureId === 'byzantine') {
      return {
        kind: isDouble ? 'Concentric Stone Curtain Walls & Moat' : 'Crenellated Ashlar Stone Curtain Wall',
        material: 'Mortared rubble core faced in dressed stone with machicolations, arrow-slit drum towers, and parapet wall-walk',
        heightMeters: isDouble ? 10.5 : 8.2,
        thicknessMeters: isDouble ? 3.8 : 2.8,
        hasDitch: true,
        hasWalkway: true,
        condition
      };
    }

    if (cultureId === 'norse_north' || cultureId === 'eastern_frontier') {
      return {
        kind: isDouble ? 'Stone Detinets & Outer Timber-Earth Ramparts' : 'Timber-Cribbed Earth Rampart & Stone Towers',
        material: 'Earth-filled log cribs (gorodnya) faced with stone bastions, wooden hoarding galleries, and a deep ditch',
        heightMeters: isDouble ? 8.8 : 6.6,
        thicknessMeters: 3.6,
        hasDitch: true,
        hasWalkway: true,
        condition
      };
    }

    return {
      kind: isDouble ? 'Double Ashlar Stone Curtain Walls (Proteichisma)' : 'Ashlar Stone Curtain Wall',
      material: 'Mortared rubble core faced in tightly fitted dressed limestone/granite ashlar blocks',
      heightMeters: isDouble ? 9.0 : 6.8,
      thicknessMeters: isDouble ? 3.4 : 2.5,
      hasDitch: true,
      hasWalkway: true,
      condition
    };
  }

  /**
   * Build grounded details for a fortification gatehouse.
   */
  function describeGatehouse(fort, cultureId, population) {
    if (fort.wallType === 'palisade') {
      return {
        structure: 'Fortified Timber Gatehouse & Ditch Causeway',
        doors: 'Heavy iron-strapped double oak gates with wooden bar',
        customs: population >= 800 ? 'Watch booth collecting local market tolls' : 'Simple timber watch post',
        hours: 'Open dawn to dusk; barred and watched after nightfall'
      };
    }
    if (cultureId === 'celtic') {
      return {
        structure: 'Inward-Turned Pincer Gate (Zangentor) & Timber Bridge',
        doors: 'Massive timber gate leaves beneath an overhead fighting gallery',
        customs: 'Tribal gate wardens levying cattle and metal tariffs',
        hours: 'Guarded continuously; narrowed to foot passage at dusk'
      };
    }
    if (cultureId === 'feudal_west') {
      return {
        structure: population >= 4000 ? 'Twin-Drum Barbican Gatehouse & Drawbridge' : 'Crenellated Stone Gatehouse with Flanking Drum Towers',
        doors: 'Iron-shod oak portcullis, murder-holes, and heavy iron-bound oak leaves',
        customs: population >= 1200 ? 'Bailiff\'s tollgate (octroi) collecting market and cart dues' : 'Watchroom checking incoming merchants',
        hours: 'Open at prime bell; barred at curfew bell until dawn'
      };
    }
    if (fort.wallType === 'metro_beltway') {
      return {
        structure: 'Grade-Separated Highway Interchange & Overpass',
        doors: 'Multi-lane concrete on-ramps, electronic toll gantries, and LED overhead signage',
        customs: 'Automated license-plate tolling & municipal highway patrol cameras',
        hours: 'Open 24/7 with rush-hour congestion morning and evening'
      };
    }
    if (fort.wallType === 'ring_boulevard') {
      return {
        structure: 'Cast-Iron Excise Toll Barrier & Octroi Pavilion',
        doors: 'Wrought-iron carriageway gates & customs inspection booths along the Ring Boulevard',
        customs: 'Municipal octroi clerks levying duties on incoming carts, wine, coal, and livestock',
        hours: 'Open continuously; gaslit and watched by police constables through the night'
      };
    }
    if (fort.wallType === 'detached_forts') {
      return {
        structure: 'Brick-and-Iron Garrison Barrier & Casemate Gate',
        doors: 'Armored iron-grate barrier flanked by loopholed guardhouses and telegraph post',
        customs: 'Military police & municipal customs checkpoint inspecting freight and papers',
        hours: 'Open dawn to midnight; guarded around the clock by regimental sentries'
      };
    }
    if (fort.wallType === 'bastion_fort' || fort.wallType === 'star_fort' || fort.wallType === 'double_star_fort') {
      return {
        structure: cultureId === 'edo_east' ? 'Masugata Bent-Box Stone Castle Gatehouse' : 'Vaulted Brick-and-Stone Ravelin Gatehouse & Drawbridge',
        doors: 'Heavy iron-bolted oak gates flanked by cannon embrasures, guardrooms, and drawbridge chains',
        customs: 'Excise & passport checkpoint inspecting coaches, cargo manifests, and papers',
        hours: 'Open dawn to sunset drum; late carriages admitted only by governor\'s pass'
      };
    }
    if (cultureId === 'islamic_caliphate') {
      return {
        structure: 'Bent-Entrance Stone Gatehouse (Bab) with Flanking Towers',
        doors: 'Iron-plated cedar double gates behind an angled defensive passage',
        customs: 'Muhtasib customs booth inspecting caravan bales and weights',
        hours: 'Open dawn to sunset prayers; guarded continuously by shurta watch'
      };
    }
    return {
      structure: population >= 6000 ? 'Twin-Towered Vaulted Stone Gatehouse' : 'Vaulted Stone Gatehouse with Flanking Towers',
      doors: population >= 4000 ? 'Bronze-sheathed oak doors with iron portcullis & inner courtyard' : 'Iron-bound double oak doors with murder-holes above',
      customs: population >= 1500 ? 'Dedicated customs table (portorium), guardroom, and magistrate seal check' : 'Watch guardroom inspecting incoming carts',
      hours: 'Open dawn to dusk; sealed after curfew except by magistrate pass'
    };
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
      },
      feudal_west: {
        forum: 'Market & Cathedral Square',
        acropolis: 'Castle Ward',
        harbor: 'River Wharves & Quays',
        patrician: 'Aldermen\'s & Manors Ward',
        artisan: 'Guilds & Shambles Quarter',
        residential: index === 0 ? 'Old Borough Lanes' : 'Timber-Frame Ward',
        extramural: index === 0 ? 'Outer Faubourg' : 'Abbey Meadows'
      },
      byzantine: {
        forum: 'Mese & Forum Quarter',
        acropolis: 'Kastron Citadel',
        harbor: 'Emporion & Sea Wall',
        patrician: 'Dynatoi Mansions',
        artisan: 'Silk & Copper Ergasteria',
        residential: index === 0 ? 'Lower Polis' : 'Cistern Quarter',
        extramural: index === 0 ? 'Outer Proasteion' : 'Monastic Gardens'
      },
      islamic_caliphate: {
        forum: 'Grand Suq & Friday Mosque',
        acropolis: 'Qasbah Citadel',
        harbor: 'Customs Quay & Arsenal',
        patrician: 'Riad Courtyard Quarter',
        artisan: 'Brass, Dye & Carpet Suq',
        residential: index === 0 ? 'Inner Medina (Mahalla)' : 'South Mahalla',
        extramural: index === 0 ? 'Caravanserai Suburb (Rabad)' : 'Orchard & Qanat Grounds'
      },
      norse_north: {
        forum: 'Thing-Field & Market',
        acropolis: 'Jarl\'s Hill-Fort',
        harbor: 'Bryggja Longship Wharves',
        patrician: 'Hersir & Merchant Halls',
        artisan: 'Shipwrights & Smiths Row',
        residential: index === 0 ? 'Timber Yard Quarter' : 'North Garths',
        extramural: index === 0 ? 'Outer Steading' : 'Pasture & Burial Mounds'
      },
      eastern_frontier: {
        forum: 'Torg & Cathedral Square',
        acropolis: 'Kremlin (Detinets)',
        harbor: 'River Wharves & Fur Quays',
        patrician: 'Boyar Sloboda',
        artisan: 'Blacksmiths & Furriers Sloboda',
        residential: index === 0 ? 'Inner Posad' : 'Plank-Road Quarter',
        extramural: index === 0 ? 'Outer Zarechye Suburb' : 'Monastery Woods'
      },
      renaissance_europe: {
        forum: 'Grand Piazza & Bourse',
        acropolis: 'Star Citadel',
        harbor: 'Admiralty Quays & Dogana',
        patrician: 'Noble Palazzi Quarter',
        artisan: 'Printers & Guilds Ward',
        residential: index === 0 ? 'Old Town Mansards' : 'South Parish',
        extramural: index === 0 ? 'Outer Glacis Suburb' : 'Coaching Yards'
      },
      ottoman_imperial: {
        forum: 'Grand Bazaar & Külliye',
        acropolis: 'Hisar Citadel',
        harbor: 'Imperial Arsenal & Quays',
        patrician: 'Pasha Konaks Quarter',
        artisan: 'Esnaf Bazaar & Tophane',
        residential: index === 0 ? 'Inner Mahalle' : 'Cypress Mahalle',
        extramural: index === 0 ? 'Caravanserai Suburb' : 'Orchard Grounds'
      },
      maritime_republic: {
        forum: 'Bourse & Weigh Square',
        acropolis: 'Admiralty Bastion',
        harbor: 'East-India Docks & Quays',
        patrician: 'Heerengracht Canals',
        artisan: 'Printers & Shipwrights Ward',
        residential: index === 0 ? 'Jordaan Rowhouses' : 'Brick Tenements',
        extramural: index === 0 ? 'Polder Windmills' : 'Outer Timber Yards'
      },
      colonial_frontier: {
        forum: 'Plaza Mayor & Customhouse',
        acropolis: 'Presidio Star-Fort',
        harbor: 'King\'s Wharf & Sugar Docks',
        patrician: 'Governor\'s & Planters\' Row',
        artisan: 'Shipwrights & Coopers Quarter',
        residential: index === 0 ? 'Lower Port Town' : 'Sailortown',
        extramural: index === 0 ? 'Frontier Commons' : 'Plantation Road'
      },
      edo_east: {
        forum: 'Nihonbashi & Rice Market',
        acropolis: 'Tenshu Castle Inner Ward',
        harbor: 'Domain Wharves & Warehouses',
        patrician: 'Samurai Yashiki Quarter',
        artisan: 'Printers & Smiths Machi',
        residential: index === 0 ? 'Chonin Merchant Ward' : 'Nagaya Rowhouses',
        extramural: index === 0 ? 'Post-Road Suburb' : 'Temple Hills'
      },
      victorian_british: {
        forum: 'Victoria Square & Exchange',
        acropolis: 'Garrison Heights',
        harbor: 'Steamship Docks & Wharves',
        patrician: 'West End Terraces',
        artisan: 'Mill & Foundry Quarter',
        residential: index === 0 ? 'East End Tenements' : 'Railway Terraces',
        extramural: index === 0 ? 'Gasworks & Rail Sidings' : 'Suburban Villas'
      },
      continental_belle_epoque: {
        forum: 'Place de la Bourse & Opéra',
        acropolis: 'Citadel Gardens',
        harbor: 'Bassins & Entrepôt Quays',
        patrician: 'Grand Boulevard Mansards',
        artisan: 'Usines & Ateliers Quarter',
        residential: index === 0 ? 'Old Faubourg Apartments' : 'Quartier des Ouvriers',
        extramural: index === 0 ? 'Outer Rail Yards' : 'Banlieue Suburbs'
      },
      american_gilded: {
        forum: 'Union Square & Financial Row',
        acropolis: 'Armory Hill',
        harbor: 'Freight Piers & Elevators',
        patrician: 'Millionaires\' Row',
        artisan: 'Foundry & Mill District',
        residential: index === 0 ? 'Lower Tenement Ward' : 'Railroad Flats',
        extramural: index === 0 ? 'Stockyards & Rail Depot' : 'Streetcar Suburbs'
      },
      imperial_eastern: {
        forum: 'Imperial Prospekt & Bourse',
        acropolis: 'Fortress Citadel',
        harbor: 'Steamship Pristan & Silos',
        patrician: 'Noble Prospekt Palaces',
        artisan: 'Zavod Factory Quarter',
        residential: index === 0 ? 'Courtyard Tenements' : 'Vokzal District',
        extramural: index === 0 ? 'Outer Rail Yards' : 'Dacha Suburbs'
      },
      meiji_modernizing: {
        forum: 'Ginza Brick Quarter',
        acropolis: 'Imperial Garrison Hill',
        harbor: 'Treaty Port Steam Docks',
        patrician: 'Yamanote Brick Villas',
        artisan: 'Silk Filature & Ironworks',
        residential: index === 0 ? 'Shitamachi Machiya Ward' : 'Station Quarter',
        extramural: index === 0 ? 'Rail Yards & Coal Depots' : 'Outer Temple Hills'
      },
      european_historic: {
        forum: 'Historic Old Town (Altstadt)',
        acropolis: 'Heritage Castle Park',
        harbor: 'Waterfront & Container Docks',
        patrician: 'Embassy & Park Villas',
        artisan: 'Tech & Creative District',
        residential: index === 0 ? 'Inner Ring Apartments' : 'North Quarter',
        extramural: index === 0 ? 'Outer Tech & Transit Suburbs' : 'Greenbelt Park'
      },
      north_american_metro: {
        forum: 'Downtown Financial Core',
        acropolis: 'Civic Overlook Heights',
        harbor: 'Port Terminal & Waterfront',
        patrician: 'Uptown & Estate Hills',
        artisan: 'Industrial & Logistics District',
        residential: index === 0 ? 'Midtown Apartments' : 'Eastside Suburbs',
        extramural: index === 0 ? 'Airport & Beltway Corridor' : 'Suburban Commons'
      },
      east_asian_megacity: {
        forum: 'Central Station & Business Core',
        acropolis: 'Heritage Castle Park',
        harbor: 'Bayfront Container Port',
        patrician: 'Yamanote Skyline Towers',
        artisan: 'Electronics & Logistics Ward',
        residential: index === 0 ? 'High-Rise Residential Ward' : 'Neon Shopping Ward',
        extramural: index === 0 ? 'Airport & Tech Corridor' : 'Commuter Suburbs'
      },
      middle_eastern_gulf: {
        forum: 'Financial Towers & Old Souq',
        acropolis: 'Heritage Fort District',
        harbor: 'Deepwater Container Marina',
        patrician: 'Corniche & Marina Villas',
        artisan: 'Logistics & Energy Park',
        residential: index === 0 ? 'Central High-Rises' : 'Garden Townhouses',
        extramural: index === 0 ? 'Airport & Free-Trade Zone' : 'Desert Beltway'
      },
      latin_american_metro: {
        forum: 'Centro Histórico & Plaza',
        acropolis: 'Mirador Park',
        harbor: 'Malecón & Port Terminal',
        patrician: 'Zona Alta & Condos',
        artisan: 'Zona Industrial & Markets',
        residential: index === 0 ? 'Barrio Central' : 'Hillside Neighborhoods',
        extramural: index === 0 ? 'Airport & Ring Corridor' : 'Outer Barrios'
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
      rng,
      fort.wallType
    );
    const wallPolygon = wallBuild.polygon;
    const orientAngle = wallBuild.orientAngle;

    let outerWallPolygon = null;
    if (fort.wallType === 'double_wall_citadel' || fort.wallType === 'double_star_fort' || fort.wallType === 'detached_forts') {
      const outScale = fort.wallType === 'detached_forts' ? Math.max(38, walledRadius * 0.16) : Math.max(18, walledRadius * 0.085);
      outerWallPolygon = wallPolygon.map((p) => {
        const dir = G.normalize(G.sub(p, civic));
        const candidate = G.add(p, G.scale(dir, outScale));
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
    const roadSegHash = new G.SpatialHash(Math.max(48, Math.min(260, Math.round(walledRadius * 0.22))));
    const usedRadialAngles = [];

    function angDiffRad(a, b) {
      let d = Math.abs(a - b) % (Math.PI * 2);
      if (d > Math.PI) d = Math.PI * 2 - d;
      return d;
    }

    function registerRoadSegments(roadObj) {
      const pts = roadObj.points;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const len = G.dist(a, b);
        if (len < 0.5) continue;
        const dir = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
        const seg = { a, b, dir, tier: roadObj.tier, roadId: roadObj.id };
        roadSegHash.insert(seg, {
          minX: Math.min(a.x, b.x) - 2,
          minY: Math.min(a.y, b.y) - 2,
          maxX: Math.max(a.x, b.x) + 2,
          maxY: Math.max(a.y, b.y) + 2
        });
      }
    }

    /**
     * Suppress/trim near-parallel segments that would lie directly on top of an already-placed road,
     * while preserving clean perpendicular / angled street intersections and crisp T-junction joins!
     */
    function filterOverlappingRoadRuns(pts, tier) {
      if (!pts || pts.length < 2) return [];
      const overlapTol = tier === 'highway' ? 11 : tier === 'arterial' ? 14 : 11.5;
      const cosThresh = 0.72; // ~44 deg: only flags parallel/coincident runs, never perpendicular crossings

      const segFlags = [];
      let totalLen = 0;
      let overlapLen = 0;

      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const len = G.dist(a, b);
        totalLen += len;
        if (len < 0.5) {
          segFlags.push(true);
          continue;
        }
        const dir = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
        const mid = { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 };
        const nearby = roadSegHash.queryBounds({
          minX: Math.min(a.x, b.x) - overlapTol,
          minY: Math.min(a.y, b.y) - overlapTol,
          maxX: Math.max(a.x, b.x) + overlapTol,
          maxY: Math.max(a.y, b.y) + overlapTol
        });

        let overlaps = false;
        for (let k = 0; k < nearby.length; k++) {
          const es = nearby[k];
          if (Math.abs(dir.x * es.dir.x + dir.y * es.dir.y) < cosThresh) continue;
          const dMid = G.pointToSegmentDist(mid, es.a, es.b);
          if (dMid < overlapTol) {
            overlaps = true;
            break;
          }
        }
        segFlags.push(overlaps);
        if (overlaps) overlapLen += len;
      }

      if (totalLen < 1) return [];
      // If a non-highway road mostly duplicates an existing road, discard it completely
      if (tier !== 'highway' && overlapLen / totalLen > 0.52) return [];

      const runs = [];
      let cur = [];
      for (let i = 0; i < segFlags.length; i++) {
        if (!segFlags[i]) {
          if (cur.length === 0) cur.push(pts[i]);
          cur.push(pts[i + 1]);
        } else {
          if (cur.length >= 2) {
            runs.push(cur);
          }
          cur = [];
        }
      }
      if (cur.length >= 2) runs.push(cur);

      const minRunLen = tier === 'highway' ? 22 : 16;
      return runs.filter((r) => polylineLength(r) >= minRunLen);
    }

    // Exclude roads from slicing underneath Citadel summit temples (roads stop neatly at the precinct rim)
    const roadExclusions = [];
    if (citadel) {
      const citadelRadius = Math.max(20, Math.min(54, walledRadius * 0.14));
      roadExclusions.push({ point: citadel, radius: citadelRadius * 0.92 });
    }

    function addRoad(points, tier, label, allowBridges) {
      if (!points || points.length < 2) return;
      const cleanChunks = sanitizePolylineAgainstWater(points, terrain, bridges, Boolean(allowBridges), roadExclusions);
      const baseDetails = describeRoad(tier, cultureId, manifest.summary.population, manifest.meta.settlementAge);
      let labelUsed = false;
      for (let i = 0; i < cleanChunks.length; i++) {
        const nonOverlapping = filterOverlappingRoadRuns(cleanChunks[i], tier);
        for (let j = 0; j < nonOverlapping.length; j++) {
          const run = nonOverlapping[j];
          const roadObj = {
            id: `road-${roadCounter++}`,
            tier,
            label: !labelUsed && label ? label : '',
            points: run,
            details: Object.assign({ lengthMeters: polylineLength(run) }, baseDetails),
            originEra: eraId,
            status: 'active'
          };
          if (roadObj.label) labelUsed = true;
          roads.push(roadObj);
          registerRoadSegments(roadObj);
        }
      }
    }

    /**
     * Route a road between startPt and endPt so that any river crossing passes cleanly
     * perpendicular across a real stone bridge deck (reusing a nearby bridge or constructing one).
     */
    function routeRoadWithBridges(startPt, endPt, wobbleScale) {
      const direct = traceTerrainRoad(startPt, endPt, terrain, rng, wobbleScale);
      const crossings = findRiverCrossingsOnPolyline(direct, terrain);
      if (crossings.length === 0) {
        return { points: direct, usedBridge: null };
      }

      // Check if an existing bridge is reasonably close to the first crossing
      const firstHit = crossings[0];
      let chosenBridge = null;
      let bestDist = Infinity;
      for (const br of bridges) {
        const d = G.dist(br.center, firstHit.point);
        if (d < Math.max(180, urbanRadius * 0.9) && d < bestDist) {
          bestDist = d;
          chosenBridge = br;
        }
      }

      // If crossing is far out on a regional highway, build a proper stone bridge right at the crossing!
      if (!chosenBridge) {
        const halfSpan = firstHit.width * 0.72;
        chosenBridge = {
          id: `bridge-${bridges.length}`,
          name: 'Highway Stone Bridge',
          center: firstHit.point,
          a: G.add(firstHit.point, G.scale(firstHit.normal, -halfSpan)),
          b: G.add(firstHit.point, G.scale(firstHit.normal, halfSpan)),
          width: Math.max(8, Math.min(15, firstHit.width * 0.34)),
          originEra: eraId,
          status: 'active'
        };
        bridges.push(chosenBridge);
      }

      // Approach the bridge cleanly from each dry abutment (a vs b)
      const bridgeAxis = G.normalize(G.sub(chosenBridge.b, chosenBridge.a));
      const padA = G.add(chosenBridge.a, G.scale(bridgeAxis, -10));
      const padB = G.add(chosenBridge.b, G.scale(bridgeAxis, 10));
      const startToA = G.dist(startPt, padA) + G.dist(endPt, padB);
      const startToB = G.dist(startPt, padB) + G.dist(endPt, padA);
      const entryEnd = startToA <= startToB ? padA : padB;
      const exitEnd = startToA <= startToB ? padB : padA;

      const partA = traceTerrainRoad(startPt, entryEnd, terrain, rng, (wobbleScale || 0.05) * 0.7);
      const partB = traceTerrainRoad(exitEnd, endPt, terrain, rng, (wobbleScale || 0.05) * 0.7);

      // Ensure any secondary meander crossing along partA or partB also gets a clean bridge if needed
      const combined = partA.concat([chosenBridge.center], partB);
      const remainingHits = findRiverCrossingsOnPolyline(combined, terrain);
      for (const h of remainingHits) {
        const alreadyBridged = bridges.some((b) => G.dist(b.center, h.point) < b.width * 1.8 + 18);
        if (!alreadyBridged && terrain.sampleElevation(h.point.x, h.point.y) >= 0.4) {
          const hs = h.width * 0.72;
          bridges.push({
            id: `bridge-${bridges.length}`,
            name: 'Stone Crossing Bridge',
            center: h.point,
            a: G.add(h.point, G.scale(h.normal, -hs)),
            b: G.add(h.point, G.scale(h.normal, hs)),
            width: Math.max(8, Math.min(14, h.width * 0.32)),
            originEra: eraId,
            status: 'active'
          });
        }
      }

      return { points: combined, usedBridge: chosenBridge };
    }

    const neighbors = (region && Array.isArray(region.neighbors)) ? region.neighbors : [];
    const wr = terrain.meta.worldRadius;
    const seaNeighbors = neighbors.filter((n) => n.routeType === 'sea_lane');
    let seaLaneIndex = 0;

    function rayToMapBorder(origin, angle, radius, margin) {
      const bound = radius * (margin || 0.995);
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      let tMin = Infinity;
      if (Math.abs(dx) > 1e-6) {
        const tx = (dx > 0 ? bound - origin.x : -bound - origin.x) / dx;
        if (tx > 0 && tx < tMin) tMin = tx;
      }
      if (Math.abs(dy) > 1e-6) {
        const ty = (dy > 0 ? bound - origin.y : -bound - origin.y) / dy;
        if (ty > 0 && ty < tMin) tMin = ty;
      }
      if (!Number.isFinite(tMin)) tMin = bound;
      return {
        x: origin.x + dx * tMin,
        y: origin.y + dy * tMin
      };
    }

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
        const edgePt = rayToMapBorder(civic, exitAngle, wr, 0.995);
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
      // Find a dry, river-clear map-edge entry near the neighbor's bearing, separated cleanly from other highways
      let entryAngle = rad;
      let edgePt = rayToMapBorder(civic, entryAngle, wr, 0.995);
      const isGoodEntry = (ang, pt) =>
        isStrictlyDry(pt, terrain, 12) && !usedRadialAngles.some((u) => angDiffRad(u, ang) < 0.45);

      if (!isGoodEntry(entryAngle, edgePt)) {
        for (let step = 1; step <= 18; step++) {
          for (const sign of [1, -1]) {
            const testAng = rad + sign * step * 0.14;
            const testPt = rayToMapBorder(civic, testAng, wr, 0.995);
            if (isGoodEntry(testAng, testPt)) {
              entryAngle = testAng;
              edgePt = testPt;
              step = 99;
              break;
            }
          }
        }
      }
      usedRadialAngles.push(entryAngle);

      // Route highway cleanly across bridges whenever it meets the meandering river
      const routed = routeRoadWithBridges(edgePt, civic, 0.06);
      const highwayPts = routed.points;
      const usedBridge = routed.usedBridge;

      externalRoutes.push({
        id: `route-${nb.id}`,
        neighbor: nb,
        type: nb.routeType,
        points: highwayPts,
        viaBridge: usedBridge ? usedBridge.id : null
      });
      addRoad(highwayPts, 'highway', `Road to ${nb.name}`, true);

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
                details: describeGatehouse(fort, cultureId, manifest.summary.population),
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

    // Add a Harbor Gate & Harbor Way if harbor exists (tracked so cultural patterns don't draw a duplicate road on top!)
    let harborRoadAdded = false;
    if (fort.wallType !== 'none' && harbor) {
      const harborRouted = routeRoadWithBridges(civic, harbor.point, 0.03);
      const toHarbor = harborRouted.points;
      const harborLabel = roadPattern === 'river_processional_axis' ? 'Processional Way (Dromos)' : roadPattern === 'asian_patchwork_metro' ? 'Bayshore Dori' : 'Harbor Way';
      addRoad(toHarbor, 'arterial', harborLabel, true);
      harborRoadAdded = true;
      usedRadialAngles.push(Math.atan2(harbor.point.y - civic.y, harbor.point.x - civic.x));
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
                details: describeGatehouse(fort, cultureId, manifest.summary.population),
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
    const isMetroLayout = walledRadius > 620;

    /**
     * Trace scenic riverbank embankments & coastal waterfront promenades hugging real terrain waterlines.
     */
    function addWaterfrontRoads(tier) {
      const roadTier = tier || 'secondary';
      // 1. Riverbank Embankment Roads (parallel to meandering river on both dry banks)
      if (terrain.river && Array.isArray(terrain.river.points) && terrain.river.points.length >= 4) {
        const rPts = terrain.river.points;
        const rHalf = (terrain.river.width || 24) * 0.5;
        const bankOff = rHalf + Math.max(15, Math.min(34, walledRadius * 0.04));
        for (const side of [-1, 1]) {
          let strip = [];
          for (let i = 0; i < rPts.length; i++) {
            const prev = rPts[Math.max(0, i - 1)];
            const next = rPts[Math.min(rPts.length - 1, i + 1)];
            const tang = G.normalize(G.sub(next, prev));
            const nrm = G.perp(tang);
            const pt = {
              x: rPts[i].x + nrm.x * bankOff * side,
              y: rPts[i].y + nrm.y * bankOff * side
            };
            const inRange = G.dist(pt, civic) <= walledRadius * 1.06;
            const inside = !clipBounds || G.pointInPolygon(pt, clipBounds);
            if (inRange && inside && isStrictlyDry(pt, terrain, 3.0) && terrain.sampleSlope(pt.x, pt.y) < 0.34) {
              strip.push(pt);
            } else {
              if (strip.length >= 3) addRoad(smoothPolyline(strip, 1), roadTier);
              strip = [];
            }
          }
          if (strip.length >= 3) addRoad(smoothPolyline(strip, 1), roadTier);
        }
      }
      // 2. Coastal Corniche / Waterfront Drive along shoreline bays
      if (terrain.meta.features.includes('seashore') && wallPolygon.length >= 8) {
        let coastStrip = [];
        for (let i = 0; i <= wallPolygon.length; i++) {
          const wp = wallPolygon[i % wallPolygon.length];
          const toCenter = G.normalize(G.sub(civic, wp));
          const seaProbe = G.add(wp, G.scale(toCenter, -Math.max(24, walledRadius * 0.09)));
          const nearSea = terrain.sampleElevation(seaProbe.x, seaProbe.y) < 1.2;
          if (nearSea) {
            const inland = G.add(wp, G.scale(toCenter, Math.max(16, walledRadius * 0.045)));
            if (isStrictlyDry(inland, terrain, 3.0)) {
              coastStrip.push(inland);
            } else {
              if (coastStrip.length >= 3) addRoad(smoothPolyline(coastStrip, 1), roadTier);
              coastStrip = [];
            }
          } else {
            if (coastStrip.length >= 3) addRoad(smoothPolyline(coastStrip, 1), roadTier);
            coastStrip = [];
          }
        }
        if (coastStrip.length >= 3) addRoad(smoothPolyline(coastStrip, 1), roadTier);
      }
    }

    /**
     * Trace an organic ring road that mirrors the actual deformed terrain perimeter (NOT a sterile circle!).
     */
    function addWallConformingRing(ratio, tier, wobbleAmt) {
      if (!wallPolygon || wallPolygon.length < 6) return;
      const wAmp = wobbleAmt || 0.05;
      const ph = rng.float(0, Math.PI * 2);
      const pts = [];
      const n = wallPolygon.length;
      for (let i = 0; i <= n; i++) {
        const wp = wallPolygon[i % n];
        const ang = Math.atan2(wp.y - civic.y, wp.x - civic.x);
        const rScale = ratio * (1 + wAmp * Math.sin(ang * 3 + ph) + rng.float(-0.025, 0.025));
        let pt = G.lerpVec(civic, wp, G.clamp(rScale, 0.16, 0.94));
        // Nudge away from steep slopes onto gentler elevation contours
        if (terrain.sampleSlope(pt.x, pt.y) > 0.22) {
          const dir = G.normalize(G.sub(pt, civic));
          const altIn = G.add(pt, G.scale(dir, -Math.max(14, walledRadius * 0.05)));
          const altOut = G.add(pt, G.scale(dir, Math.max(14, walledRadius * 0.05)));
          if (terrain.sampleSlope(altIn.x, altIn.y) < terrain.sampleSlope(pt.x, pt.y)) pt = altIn;
          else if (terrain.sampleSlope(altOut.x, altOut.y) < terrain.sampleSlope(pt.x, pt.y)) pt = altOut;
        }
        pts.push(pt);
      }
      const smoothed = smoothPolyline(pts, 1);
      addRoad(smoothed, tier, '', false);
    }

    /**
     * Subdivide the urban footprint into organic Voronoi neighborhood wards, each with its own
     * locally rotated street orientation (aligned to local river bend, hillside contour, or arterial!)
     * so European and East Asian cities form a rich, authentic patchwork instead of one sterile grid.
     */
    function addPatchworkWardStreets(wardCount, spacingMult, styleMode) {
      const envPoly = clipBounds && clipBounds.length >= 3 ? clipBounds : wallPolygon;
      if (!envPoly || envPoly.length < 3) return;
      const isAsian = styleMode === 'asian';
      const seeds = [];
      // Place organic ward seeds inside the city envelope using golden-angle spiral + jitter
      const golden = 2.399963229728653;
      for (let i = 0; i < wardCount; i++) {
        const frac = (i + 0.5) / wardCount;
        const r = Math.sqrt(frac) * walledRadius * 0.88;
        const ang = i * golden + orientAngle + rng.float(-0.28, 0.28);
        const pt = { x: civic.x + Math.cos(ang) * r, y: civic.y + Math.sin(ang) * r };
        if (!G.pointInPolygon(pt, envPoly) || !isStrictlyDry(pt, terrain, 4)) continue;

        // Pick a locally meaningful street orientation for THIS ward:
        // align to river tangent if near river, contour tangent if on a hillside, or radial tangent + local drift!
        let localAng = ang + rng.float(-0.55, 0.55);
        if (terrain.river && terrain.distToRiver(pt.x, pt.y).dist < walledRadius * 0.28) {
          localAng = terrain.river.flowAngle + rng.float(-0.22, 0.22);
        } else if (terrain.sampleSlope(pt.x, pt.y) > 0.14) {
          // Follow elevation contour perpendicular to steepest gradient
          const eps = 12;
          const gx = terrain.sampleElevation(pt.x + eps, pt.y) - terrain.sampleElevation(pt.x - eps, pt.y);
          const gy = terrain.sampleElevation(pt.x, pt.y + eps) - terrain.sampleElevation(pt.x, pt.y - eps);
          localAng = Math.atan2(gy, gx) + Math.PI * 0.5 + rng.float(-0.15, 0.15);
        } else if (isAsian) {
          // East Asian patchwork: crisp local grids rotated at distinct 15–70° angles from neighbors
          localAng = orientAngle + rng.float(-1.1, 1.1);
        }
        seeds.push({ x: pt.x, y: pt.y, angle: localAng, dist: r });
      }
      if (seeds.length < 3) return;

      const baseStep = isMetroLayout
        ? Math.max(58, (walledRadius * 0.94) / Math.min(13, Math.max(7, Math.round(6 + Math.log2(walledRadius / 500) * 2.1))))
        : G.clamp(walledRadius / 4.8, 28, 52);
      const stepA = baseStep * (spacingMult || 1.0);
      const stepB = stepA * (isAsian ? rng.float(0.85, 1.2) : rng.float(1.15, 1.55));
      const clipStep = Math.max(8, Math.min(26, stepA * 0.25));

      for (let i = 0; i < seeds.length; i++) {
        const cell = buildVoronoiCell(seeds, i, envPoly);
        if (!cell || cell.length < 3 || G.polygonArea(cell) < stepA * stepA * 0.65) continue;

        const cent = G.polygonCentroid(cell);
        let maxR = 0;
        for (let v = 0; v < cell.length; v++) {
          const d = G.dist(cent, cell[v]);
          if (d > maxR) maxR = d;
        }
        const ux = { x: Math.cos(seeds[i].angle), y: Math.sin(seeds[i].angle) };
        const uy = { x: -ux.y, y: ux.x };
        const halfA = Math.min(6, Math.max(1, Math.floor(maxR / stepA)));
        const halfB = Math.min(5, Math.max(1, Math.floor(maxR / stepB)));

        // Subtle curved/organic deflection for European streets vs crisp angled mini-grids for Asian wards
        const curveWobble = isAsian ? 0.0 : rng.float(0.025, 0.055);

        for (let k = -halfA; k <= halfA; k++) {
          const off = k * stepA + (isAsian ? 0 : rng.float(-stepA * 0.14, stepA * 0.14));
          const p0 = G.add(G.add(cent, G.scale(ux, off)), G.scale(uy, -maxR * 1.05));
          const p1 = G.add(G.add(cent, G.scale(ux, off)), G.scale(uy, maxR * 1.05));
          const chunks = clipSegmentToDryPolygon(p0, p1, cell, terrain, false, clipStep);
          for (const ch of chunks) {
            if (polylineLength(ch) < stepA * 0.45) continue;
            if (curveWobble > 0 && ch.length >= 3) {
              const midIdx = Math.floor(ch.length * 0.5);
              const bow = (k % 2 === 0 ? 1 : -1) * polylineLength(ch) * curveWobble;
              const bent = ch.map((pt, idx) => {
                const env = Math.sin((idx / (ch.length - 1)) * Math.PI);
                return { x: pt.x + ux.x * bow * env, y: pt.y + ux.y * bow * env };
              });
              addRoad(bent, k === 0 ? 'secondary' : 'lane');
            } else {
              addRoad(ch, k === 0 && isAsian ? 'secondary' : 'lane');
            }
          }
        }
        for (let k = -halfB; k <= halfB; k++) {
          if (!isAsian && rng.chance(0.28)) continue; // Organic European irregular T-junctions & longer blocks
          const off = k * stepB + (isAsian ? 0 : rng.float(-stepB * 0.16, stepB * 0.16));
          const p0 = G.add(G.add(cent, G.scale(uy, off)), G.scale(ux, -maxR * 1.05));
          const p1 = G.add(G.add(cent, G.scale(uy, off)), G.scale(ux, maxR * 1.05));
          const chunks = clipSegmentToDryPolygon(p0, p1, cell, terrain, false, clipStep);
          for (const ch of chunks) {
            if (polylineLength(ch) < stepA * 0.4) continue;
            addRoad(ch, 'lane');
          }
        }
      }
    }

    const popForRoads = manifest.summary.population || 1500;
    const isHamlet = popForRoads < 750 || walledRadius < 110;
    const isSmallTown = !isHamlet && (popForRoads < 2400 || walledRadius < 185);

    if (roadPattern === 'organic_european_web') {
      // European Historic & Modern Web (London / Prague / Paris / Vienna / Florence / Medieval Borough):
      // Scales cleanly from quiet village crossroads (hamlets) to dense multi-ward historic metropolises!
      if (!isHamlet) {
        addWaterfrontRoads('secondary');
      }

      // 1. Organic arterial spines linking historic square to citadel & harbor (gates already sit on incoming highways!)
      if (citadel) {
        addRoad(routeRoadWithBridges(civic, citadel, 0.09).points, 'arterial', 'Castle Way', true);
        usedRadialAngles.push(Math.atan2(citadel.y - civic.y, citadel.x - civic.x));
      }
      if (harbor && !harborRoadAdded) {
        addRoad(routeRoadWithBridges(civic, harbor.point, 0.07).points, 'arterial', 'Harbor Street', true);
        harborRoadAdded = true;
        usedRadialAngles.push(Math.atan2(harbor.point.y - civic.y, harbor.point.x - civic.x));
      }

      if (isHamlet) {
        // Quiet hamlet/village: external roads converging at the green + 1 short curving village lane
        const ang1 = orientAngle + rng.float(-0.3, 0.3);
        const pA = pullToDryLand({ x: civic.x + Math.cos(ang1) * walledRadius * 0.78, y: civic.y + Math.sin(ang1) * walledRadius * 0.78 }, civic, terrain, 1.2);
        const pB = pullToDryLand({ x: civic.x - Math.cos(ang1) * walledRadius * 0.78, y: civic.y - Math.sin(ang1) * walledRadius * 0.78 }, civic, terrain, 1.2);
        addRoad(traceTerrainRoad(pA, pB, terrain, rng, 0.06), 'secondary');
      } else {
        // Add asymmetric secondary historic avenues in open gaps between existing highways/radials!
        const extraSpokes = isMetroLayout
          ? Math.min(8, Math.max(4, Math.round(4 + Math.log2(walledRadius / 500) * 1.5)))
          : isSmallTown
            ? 1
            : 3;
        for (let s = 0; s < extraSpokes; s++) {
          const ang = (s / Math.max(1, extraSpokes)) * Math.PI * 2 + orientAngle + rng.float(-0.34, 0.34);
          if (usedRadialAngles.some((u) => angDiffRad(u, ang) < 0.42)) continue;
          usedRadialAngles.push(ang);
          const tip = pullToDryLand(
            { x: civic.x + Math.cos(ang) * walledRadius * 0.94, y: civic.y + Math.sin(ang) * walledRadius * 0.94 },
            civic,
            terrain,
            1.2
          );
          addRoad(traceTerrainRoad(civic, tip, terrain, rng, 0.09), s % 2 === 0 ? 'arterial' : 'secondary');
        }

        // 2. Asymmetric wall-conforming ring roads (never circular!)
        const ringRatios = isMetroLayout
          ? walledRadius > 2200
            ? [0.28, 0.50, 0.70, 0.87]
            : [0.34, 0.62, 0.84]
          : isSmallTown
            ? [0.56]
            : walledRadius > 240
              ? [0.42, 0.74]
              : [0.56];
        ringRatios.forEach((ratio, idx) => {
          addWallConformingRing(ratio, idx === 0 || idx === ringRatios.length - 1 ? 'secondary' : 'lane', 0.06);
        });

        // 3. Patchwork organic European quarters (reserved for real cities >= 2,400 pop so small towns stay clean!)
        if (isSmallTown) {
          // 2 gentle cross-lanes linking the ring road to the central market green
          for (let l = 0; l < 2; l++) {
            const ang = orientAngle + l * Math.PI * 0.52 + rng.float(-0.2, 0.2);
            const pA = pullToDryLand({ x: civic.x + Math.cos(ang) * walledRadius * 0.62, y: civic.y + Math.sin(ang) * walledRadius * 0.62 }, civic, terrain, 1.2);
            const pB = pullToDryLand({ x: civic.x + Math.cos(ang + 1.55) * walledRadius * 0.62, y: civic.y + Math.sin(ang + 1.55) * walledRadius * 0.62 }, civic, terrain, 1.2);
            addRoad(traceTerrainRoad(pA, pB, terrain, rng, 0.06), 'lane');
          }
        } else {
          const wardCount = isMetroLayout
            ? Math.min(20, Math.max(10, Math.round(9 + Math.log2(walledRadius / 500) * 3.5)))
            : Math.max(5, Math.min(9, Math.round(walledRadius / 48)));
          addPatchworkWardStreets(wardCount, 1.05, 'european');
        }
      }
    } else if (roadPattern === 'asian_patchwork_metro') {
      // East Asian Patchwork (Tokyo / Osaka / Edo / Seoul)
      if (!isHamlet) {
        addWaterfrontRoads('arterial');
      }

      if (citadel) {
        addRoad(routeRoadWithBridges(civic, citadel, 0.06).points, 'arterial', 'Castle Approach', true);
        usedRadialAngles.push(Math.atan2(citadel.y - civic.y, citadel.x - civic.x));
      }
      if (harbor && !harborRoadAdded) {
        addRoad(routeRoadWithBridges(civic, harbor.point, 0.05).points, 'arterial', 'Bayshore Dori', true);
        harborRoadAdded = true;
        usedRadialAngles.push(Math.atan2(harbor.point.y - civic.y, harbor.point.x - civic.x));
      }

      if (isHamlet) {
        const ang1 = orientAngle + rng.float(-0.2, 0.2);
        const pA = pullToDryLand({ x: civic.x + Math.cos(ang1) * walledRadius * 0.76, y: civic.y + Math.sin(ang1) * walledRadius * 0.76 }, civic, terrain, 1.2);
        const pB = pullToDryLand({ x: civic.x - Math.cos(ang1) * walledRadius * 0.76, y: civic.y - Math.sin(ang1) * walledRadius * 0.76 }, civic, terrain, 1.2);
        addRoad(traceTerrainRoad(pA, pB, terrain, rng, 0.04), 'secondary');
      } else {
        const trunkSpokes = isMetroLayout
          ? Math.min(7, Math.max(4, Math.round(4 + Math.log2(walledRadius / 500) * 1.2)))
          : isSmallTown
            ? 2
            : 3;
        for (let s = 0; s < trunkSpokes; s++) {
          const ang = (s / trunkSpokes) * Math.PI * 2 + orientAngle + rng.float(-0.28, 0.28);
          if (usedRadialAngles.some((u) => angDiffRad(u, ang) < 0.42)) continue;
          usedRadialAngles.push(ang);
          const tip = pullToDryLand(
            { x: civic.x + Math.cos(ang) * walledRadius * 0.95, y: civic.y + Math.sin(ang) * walledRadius * 0.95 },
            civic,
            terrain,
            1.2
          );
          addRoad(traceTerrainRoad(civic, tip, terrain, rng, 0.07), 'arterial');
        }

        const ringRatios = isMetroLayout
          ? walledRadius > 2200
            ? [0.30, 0.56, 0.80]
            : [0.38, 0.72]
          : isSmallTown
            ? [0.58]
            : [0.48, 0.78];
        ringRatios.forEach((ratio) => addWallConformingRing(ratio, 'secondary', 0.045));

        if (!isSmallTown) {
          const wardCount = isMetroLayout
            ? Math.min(22, Math.max(11, Math.round(10 + Math.log2(walledRadius / 500) * 4.0)))
            : Math.max(6, Math.min(10, Math.round(walledRadius / 44)));
          addPatchworkWardStreets(wardCount, 0.92, 'asian');
        }
      }
    } else if (roadPattern === 'roman_castrum_grid') {
      // Roman / North American / Colonial Grid: Crisp rectilinear avenues + waterfront drive & optional Broadway diagonal!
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

      const halfGrid = isMetroLayout
        ? Math.min(12, Math.max(7, Math.round(6 + Math.log2(walledRadius / 500) * 2.0)))
        : isHamlet
          ? 2
          : isSmallTown
            ? 3
            : 6;
      const blockStep = isMetroLayout
        ? Math.max(64, (walledRadius * 0.96) / halfGrid)
        : isHamlet
          ? G.clamp(walledRadius / 2.2, 34, 52)
          : isSmallTown
            ? G.clamp(walledRadius / 3.2, 36, 58)
            : G.clamp(walledRadius / 4.2, 34, 64);

      for (let k = -halfGrid; k <= halfGrid; k++) {
        if (k === 0) continue;
        const off = k * blockStep;
        const tier = isMetroLayout
          ? Math.abs(k) % 4 === 0
            ? 'arterial'
            : Math.abs(k) % 2 === 0
              ? 'secondary'
              : 'lane'
          : Math.abs(k) % 2 === 0
            ? 'secondary'
            : 'lane';
        const vChunks = clipSegmentToDryPolygon(
          G.add(G.add(civic, G.scale(gridBasisX, off)), G.scale(gridBasisY, -reach)),
          G.add(G.add(civic, G.scale(gridBasisX, off)), G.scale(gridBasisY, reach)),
          clipBounds,
          terrain,
          false
        );
        vChunks.forEach((c) => addRoad(c, tier));

        const hChunks = clipSegmentToDryPolygon(
          G.add(G.add(civic, G.scale(gridBasisY, off)), G.scale(gridBasisX, -reach)),
          G.add(G.add(civic, G.scale(gridBasisY, off)), G.scale(gridBasisX, reach)),
          clipBounds,
          terrain,
          false
        );
        hChunks.forEach((c) => addRoad(c, tier));
      }

      // Modern/Industrial American & Latin American metros get waterfront drives + a historic diagonal avenue (like Broadway/Paseo)
      if (eraId === 'modern' || eraId === 'industrial') {
        addWaterfrontRoads('secondary');
        if (gates.length > 0) {
          addRoad(routeRoadWithBridges(civic, gates[0].point, 0.03).points, 'arterial', '', true);
        }
      }
    } else if (roadPattern === 'hippodamian_grid') {
      // Greek Hippodamian Grid: Elongated rectangular blocks + waterfront quay + winding Sacred Way to Acropolis
      const reach = walledRadius * 1.15;
      const halfX = isMetroLayout
        ? Math.min(12, Math.max(7, Math.round(6 + Math.log2(walledRadius / 500) * 2.0)))
        : isHamlet
          ? 2
          : isSmallTown
            ? 3
            : 6;
      const halfY = isMetroLayout
        ? Math.min(9, Math.max(6, Math.round(halfX * 0.72)))
        : isHamlet
          ? 2
          : isSmallTown
            ? 3
            : 5;
      const stepX = isMetroLayout
        ? Math.max(56, (walledRadius * 0.96) / halfX)
        : isHamlet
          ? G.clamp(walledRadius / 2.3, 32, 48)
          : isSmallTown
            ? G.clamp(walledRadius / 3.4, 32, 54)
            : G.clamp(walledRadius / 4.8, 30, 56);
      const stepY = isMetroLayout
        ? Math.max(86, (walledRadius * 0.96) / halfY)
        : stepX * 1.55;

      const mainAve = clipSegmentToDryPolygon(
        G.add(civic, G.scale(gridBasisX, -reach)),
        G.add(civic, G.scale(gridBasisX, reach)),
        clipBounds,
        terrain,
        false
      );
      mainAve.forEach((c) => addRoad(c, 'arterial', 'Agora Avenue'));

      for (let kx = -halfX; kx <= halfX; kx++) {
        const offX = kx * stepX;
        const chunks = clipSegmentToDryPolygon(
          G.add(G.add(civic, G.scale(gridBasisX, offX)), G.scale(gridBasisY, -reach)),
          G.add(G.add(civic, G.scale(gridBasisX, offX)), G.scale(gridBasisY, reach)),
          clipBounds,
          terrain,
          false
        );
        const xTier = kx === 0 || (isMetroLayout && Math.abs(kx) % 4 === 0) ? 'arterial' : 'secondary';
        chunks.forEach((c) => addRoad(c, xTier));
      }
      for (let ky = -halfY; ky <= halfY; ky++) {
        if (ky === 0) continue;
        const offY = ky * stepY;
        const chunks = clipSegmentToDryPolygon(
          G.add(G.add(civic, G.scale(gridBasisY, offY)), G.scale(gridBasisX, -reach)),
          G.add(G.add(civic, G.scale(gridBasisY, offY)), G.scale(gridBasisX, reach)),
          clipBounds,
          terrain,
          false
        );
        const yTier = isMetroLayout && Math.abs(ky) % 3 === 0 ? 'secondary' : 'lane';
        chunks.forEach((c) => addRoad(c, yTier));
      }

      if (citadel) {
        addRoad(routeRoadWithBridges(civic, citadel, 0.1).points, 'arterial', 'Sacred Way', true);
      }
    } else if (roadPattern === 'citadel_bazaar_radial') {
      // Persian / Islamic Medina / Ottoman / Eastern / Gulf:
      // Scales cleanly from compact bazaar village to dense multi-ring Medina!
      if (!isHamlet) {
        addWaterfrontRoads('secondary');
      }

      const ringCount = isMetroLayout
        ? Math.min(6, Math.max(3, Math.round(3 + Math.log2(walledRadius / 480) * 1.2)))
        : isHamlet
          ? 1
          : isSmallTown
            ? 1
            : walledRadius > 260
              ? 3
              : 2;
      for (let rIdx = 1; rIdx <= ringCount; rIdx++) {
        const ratio = isHamlet ? 0.52 : rIdx / (ringCount + 0.55);
        addWallConformingRing(ratio, rIdx === 1 || (isMetroLayout && rIdx % 2 === 1) ? 'secondary' : 'lane', 0.075);
      }

      const spokeCount = isMetroLayout
        ? Math.min(12, Math.max(8, Math.round(7 + Math.log2(walledRadius / 480) * 1.8)))
        : isHamlet
          ? 2
          : isSmallTown
            ? 4
            : 7;
      for (let s = 0; s < spokeCount; s++) {
        const ang = (s / spokeCount) * Math.PI * 2 + orientAngle + rng.float(-0.22, 0.22);
        if (usedRadialAngles.some((u) => angDiffRad(u, ang) < 0.38)) continue;
        usedRadialAngles.push(ang);
        const tip = pullToDryLand(
          { x: civic.x + Math.cos(ang) * walledRadius * 0.96, y: civic.y + Math.sin(ang) * walledRadius * 0.96 },
          civic,
          terrain,
          1.2
        );
        addRoad(traceTerrainRoad(civic, tip, terrain, rng, 0.10), s % 2 === 0 ? 'arterial' : 'secondary');
      }
      if (citadel) {
        addRoad(routeRoadWithBridges(civic, citadel, 0.06).points, 'arterial', 'Royal Citadel Road', true);
      }

      // Crooked Medina / Mahalle / Bazaar neighborhood cross-alleys (reserved for full cities >= 2,400 pop!)
      if (!isHamlet && !isSmallTown) {
        const medinaWards = isMetroLayout
          ? Math.min(14, Math.max(8, Math.round(7 + Math.log2(walledRadius / 480) * 2.5)))
          : 5;
        addPatchworkWardStreets(medinaWards, 1.18, 'european');
      }
    } else if (roadPattern === 'river_processional_axis') {
      // Egyptian / Waterfront Axial: Processional spine + river-parallel avenues spanning full envelope
      const reach = walledRadius * 1.12;
      if (harbor && !harborRoadAdded) {
        addRoad(routeRoadWithBridges(harbor.point, civic, 0.02).points, 'arterial', 'Processional Way (Dromos)', true);
        harborRoadAdded = true;
      }
      if (citadel) {
        addRoad(routeRoadWithBridges(civic, citadel, 0.03).points, 'arterial', 'Nomarch Avenue', true);
      }
      const halfLong = isMetroLayout
        ? Math.min(10, Math.max(6, Math.round(5 + Math.log2(walledRadius / 500) * 1.8)))
        : isHamlet
          ? 2
          : isSmallTown
            ? 3
            : 5;
      const halfCross = isMetroLayout
        ? Math.min(11, Math.max(7, Math.round(6 + Math.log2(walledRadius / 500) * 1.8)))
        : isHamlet
          ? 2
          : isSmallTown
            ? 3
            : 6;
      const stepLong = isMetroLayout
        ? Math.max(62, (walledRadius * 0.96) / halfLong)
        : isHamlet
          ? G.clamp(walledRadius / 2.2, 34, 52)
          : G.clamp(walledRadius / 4.2, 34, 62);
      const stepCross = isMetroLayout
        ? Math.max(52, (walledRadius * 0.96) / halfCross)
        : stepLong * 0.82;
      for (let k = -halfLong; k <= halfLong; k++) {
        const off = k * stepLong;
        const longChunks = clipSegmentToDryPolygon(
          G.add(G.add(civic, G.scale(gridBasisY, off)), G.scale(gridBasisX, -reach)),
          G.add(G.add(civic, G.scale(gridBasisY, off)), G.scale(gridBasisX, reach)),
          clipBounds,
          terrain,
          false
        );
        longChunks.forEach((c) => addRoad(c, k === 0 || (isMetroLayout && Math.abs(k) % 4 === 0) ? 'arterial' : 'secondary'));
      }
      for (let k = -halfCross; k <= halfCross; k++) {
        const off = k * stepCross;
        const crossChunks = clipSegmentToDryPolygon(
          G.add(G.add(civic, G.scale(gridBasisX, off)), G.scale(gridBasisY, -reach)),
          G.add(G.add(civic, G.scale(gridBasisX, off)), G.scale(gridBasisY, reach)),
          clipBounds,
          terrain,
          false
        );
        crossChunks.forEach((c) => addRoad(c, isMetroLayout && Math.abs(k) % 3 === 0 ? 'secondary' : 'lane'));
      }
    } else {
      // Celtic Oppidum / Organic: Winding tracks from gates to Assembly & Dun + size-scaled contour loops
      const loopRatios = isMetroLayout ? [0.42, 0.72] : isHamlet ? [] : [0.56];
      const segs = isMetroLayout ? 28 : 20;
      for (let lr = 0; lr < loopRatios.length; lr++) {
        const ringR = walledRadius * loopRatios[lr];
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
      }

      // Organic curving interior lanes connecting compounds (gates already sit on incoming highways!)
      const laneCount = isMetroLayout
        ? Math.min(14, Math.max(8, Math.round(walledRadius / 120)))
        : isHamlet
          ? 1
          : isSmallTown
            ? 2
            : Math.min(8, Math.max(4, Math.round(walledRadius / 55)));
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
        addRoad(routeRoadWithBridges(civic, citadel, 0.12).points, 'arterial', 'Dun Track', true);
      }
    }

    // Ensure Citadel always connects cleanly if not already linked
    if (citadel && roadPattern === 'roman_castrum_grid') {
      addRoad(routeRoadWithBridges(civic, citadel, 0.04).points, 'arterial', 'Via Sacra', true);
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

    // 6. Notable Landmarks (clickable in Phase 2 Viewport — organic terrain-conforming enclosures!)
    const landmarks = [];
    const civicRadius = Math.max(18, Math.min(46, walledRadius * 0.12));
    landmarks.push({
      id: 'landmark-civic',
      kind: 'civic',
      name: layoutStyle.centerLabel || 'FORUM',
      subtitle: (manifest.buildings.find((b) => b.id === 'forum') || { name: 'Civic Center' }).name,
      point: civic,
      radius: civicRadius,
      polygon: buildOrganicLandmarkPolygon(civic, civicRadius, terrain, rng, 8, orientAngle, 'civic'),
      originEra: eraId,
      status: 'active'
    });

    if (citadel) {
      const citRadius = Math.max(20, Math.min(54, walledRadius * 0.14));
      landmarks.push({
        id: 'landmark-citadel',
        kind: 'citadel',
        name: layoutStyle.citadelLabel || 'ACROPOLIS',
        subtitle: fort.name,
        point: citadel,
        radius: citRadius,
        polygon: buildOrganicLandmarkPolygon(citadel, citRadius, terrain, rng, 12, orientAngle, 'citadel'),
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

    // Extramural Necropolis along first highway outside walls (nudged cleanly clear of road, wall & water)
    const landRoute = externalRoutes.find((r) => r.type !== 'sea_lane' && r.points.length >= 4);
    if (landRoute && manifest.buildings.some((b) => b.id === 'necropolis')) {
      const idx = Math.max(1, Math.floor(landRoute.points.length * 0.34));
      const basePt = landRoute.points[idx];
      const nextPt = landRoute.points[Math.min(landRoute.points.length - 1, idx + 1)];
      const side = G.perp(G.normalize(G.sub(nextPt, basePt)));
      const necroR = Math.max(14, Math.min(30, walledRadius * 0.08));
      const necroPt = pullToDryLand(G.add(basePt, G.scale(side, necroR + 24)), civic, terrain, 1.4);
      // Verify necropolis stays outside the curtain wall
      if (fort.wallType === 'none' || !G.pointInPolygon(necroPt, wallPolygon)) {
        landmarks.push({
          id: 'landmark-necropolis',
          kind: 'necropolis',
          name: 'NECROPOLIS',
          subtitle: 'Extramural Burial Grounds & Tombs',
          point: necroPt,
          radius: necroR,
          polygon: buildOrganicLandmarkPolygon(necroPt, necroR, terrain, rng, 10, orientAngle, 'necropolis'),
          originEra: eraId,
          status: 'active'
        });
      }
    }

    const historicSkeleton = params.historicSkeleton || null;
    const historicWallRings = (historicSkeleton && historicSkeleton.historicWallRings) || [];
    const historicRoadSpines = (historicSkeleton && historicSkeleton.historicRoadSpines) || [];
    const historicRuins = (historicSkeleton && historicSkeleton.historicRuins) || [];

    // Tag Medieval arterial roads that closely follow an inherited Classical road spine
    if (historicRoadSpines.length > 0) {
      let taggedSpines = 0;
      for (let i = 0; i < roads.length && taggedSpines < historicRoadSpines.length; i++) {
        const rd = roads[i];
        if (rd.tier !== 'arterial' && rd.tier !== 'highway') continue;
        const spine = historicRoadSpines[taggedSpines];
        rd.originEra = spine.originEra || 'classical';
        rd.historicalNote = `Follows the stone alignment of the ${spine.eraName || 'Classical'} ${spine.originalName}`;
        if (!rd.label) {
          rd.label = spine.evolvedName || rd.label;
        }
        taggedSpines++;
      }
    }

    // 7. Rail Corridors & Termini (Industrial Era+, pop >= 1,500)
    // Extend cleanly to the exact square map boundary along dry regional corridors (or causeway on islands).
    const railways = [];
    if ((eraId === 'industrial' || eraId === 'modern') && manifest.summary.population >= 1500) {
      const pop = manifest.summary.population;
      const isIsland = terrain.meta.features.includes('island');
      const railLinesWanted =
        eraId === 'modern'
          ? pop >= 250000
            ? 3
            : pop >= 35000
              ? 2
              : 1
          : pop >= 300000
            ? 3
            : pop >= 45000
              ? 2
              : 1;
      const baseLandRoutes = externalRoutes.filter((r) => r.type !== 'sea_lane' && r.points.length >= 2);
      const usedRailAngles = [];

      const angDiff = (a, b) => {
        let d = Math.abs(a - b) % (Math.PI * 2);
        if (d > Math.PI) d = Math.PI * 2 - d;
        return d;
      };

      const isDryCorridor = (testAng, stationR) => {
        const bPt = rayToMapBorder(civic, testAng, wr, 0.996);
        if (terrain.sampleElevation(bPt.x, bPt.y) <= 0.6 || terrain.isInRiver(bPt.x, bPt.y)) return false;
        const stPt = { x: civic.x + Math.cos(testAng) * stationR, y: civic.y + Math.sin(testAng) * stationR };
        // Ensure outer approach doesn't cut across open sea or a lake (river crossings are bridged cleanly)
        for (const frac of [0.35, 0.65, 0.85]) {
          const sp = G.lerpVec(stPt, bPt, frac);
          if (terrain.sampleElevation(sp.x, sp.y) <= 0.2) return false;
        }
        return true;
      };

      const stationDistBase =
        eraId === 'modern'
          ? Math.max(70, Math.min(walledRadius * 0.56, urbanRadius * 0.44))
          : Math.max(65, Math.min(walledRadius * 0.78, urbanRadius * 0.64));

      for (let rIdx = 0; rIdx < railLinesWanted; rIdx++) {
        const routeRef = baseLandRoutes[rIdx];
        const preferredAng = routeRef
          ? Math.atan2(routeRef.points[0].y - civic.y, routeRef.points[0].x - civic.x) + (rIdx % 2 === 0 ? 0.2 : -0.22)
          : orientAngle + Math.PI * (0.25 + (rIdx * 2) / Math.max(2, railLinesWanted));

        let chosenAng = null;
        // Scan outward from preferredAng for a dry map-edge corridor well-separated from existing rail lines
        for (let step = 0; step <= 26 && chosenAng === null; step++) {
          const offsets = step === 0 ? [0] : [step * 0.12, -step * 0.12];
          for (const off of offsets) {
            const testAng = preferredAng + off;
            if (usedRailAngles.some((u) => angDiff(u, testAng) < 1.0)) continue;
            if (isDryCorridor(testAng, stationDistBase)) {
              chosenAng = testAng;
              break;
            }
          }
        }
        // Fallback: relax intermediate-water check (e.g. island rail causeway or coastal trestle)
        if (chosenAng === null) {
          for (let step = 0; step <= 26 && chosenAng === null; step++) {
            const offsets = step === 0 ? [0] : [step * 0.12, -step * 0.12];
            for (const off of offsets) {
              const testAng = preferredAng + off;
              if (usedRailAngles.some((u) => angDiff(u, testAng) < 0.9)) continue;
              const bPt = rayToMapBorder(civic, testAng, wr, 0.996);
              if (isIsland || terrain.sampleElevation(bPt.x, bPt.y) > 0.2) {
                chosenAng = testAng;
                break;
              }
            }
          }
        }
        if (chosenAng === null) chosenAng = preferredAng;
        usedRailAngles.push(chosenAng);

        const edgePt = rayToMapBorder(civic, chosenAng, wr, 0.996);
        const stationPt = pullToDryLand(
          { x: civic.x + Math.cos(chosenAng) * stationDistBase, y: civic.y + Math.sin(chosenAng) * stationDistBase },
          civic,
          terrain,
          1.4
        );

        if (G.dist(edgePt, stationPt) > 60) {
          // Gentle-curve rail alignment (broad curves for trains), pinned strictly to edgePt at the map border
          const pts = traceTerrainRoad(edgePt, stationPt, terrain, rng, 0.025);
          pts[0] = edgePt;
          pts[pts.length - 1] = stationPt;

          // Build a proper rail bridge/viaduct wherever a rail corridor crosses the river
          const railCrossings = findRiverCrossingsOnPolyline(pts, terrain);
          for (const h of railCrossings) {
            const alreadyBridged = bridges.some((b) => G.dist(b.center, h.point) < b.width * 1.6 + 18);
            if (!alreadyBridged && terrain.sampleElevation(h.point.x, h.point.y) >= 0.2) {
              const hs = h.width * 0.72;
              bridges.push({
                id: `bridge-${bridges.length}`,
                name: eraId === 'modern' ? 'Concrete Rail Viaduct' : 'Iron Truss Rail Bridge',
                center: h.point,
                a: G.add(h.point, G.scale(h.normal, -hs)),
                b: G.add(h.point, G.scale(h.normal, hs)),
                width: Math.max(8, Math.min(14, h.width * 0.3)),
                originEra: eraId,
                status: 'active'
              });
            }
          }

          const neighborName = (routeRef && routeRef.neighbor && routeRef.neighbor.name) || (rIdx === 0 ? 'Main' : rIdx === 1 ? 'Regional' : 'Freight');
          const lineSuffix =
            eraId === 'modern'
              ? rIdx === 0
                ? 'High-Speed Rail Corridor'
                : rIdx === 1
                  ? 'Regional Commuter Line'
                  : 'Intermodal Freight Line'
              : rIdx === 0
                ? 'Main Railway Line'
                : rIdx === 1
                  ? 'Branch Railway Line'
                  : 'Industrial Freight Spur';
          railways.push({
            id: `rail-${rIdx}`,
            name: `${neighborName} ${lineSuffix}`,
            points: pts,
            stationPoint: stationPt,
            originEra: eraId,
            status: 'active'
          });
        }
      }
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
        wallDetails: describeFortificationWall(fort, cultureId, manifest.meta.settlementAge),
        gates,
        towers
      },
      bridges,
      externalRoutes,
      roads,
      railways,
      districts,
      landmarks,
      historicWallRings,
      historicRoadSpines,
      historicRuins
    };
  }

  CityGen.sim = CityGen.sim || {};
  CityGen.sim.generateLayout = generateLayout;
})(globalThis.CityGen = globalThis.CityGen || {});
