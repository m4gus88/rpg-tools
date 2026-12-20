/**
 * Headless Layer 3 (Buildings & Parcels) Simulation Engine.
 * Zero DOM dependencies. Deterministic via CityGen.core.createRNG.
 *
 * Generates road-frontage & infill parcels, places specialized civic/commercial/craft
 * buildings from Phase 1 using spatial affinity rules, fills residential housing stock
 * (Domus, Insulae, Cottages, Celtic Roundhouses), runs contextual street & building
 * naming, and builds a SpatialHash for O(1) Canvas hover/click hit-testing.
 */
(function (CityGen) {
  'use strict';

  const MAX_SPECIALIZED_FOOTPRINTS = 480;
  const MAX_TOTAL_FOOTPRINTS = 1150;

  const PLACEMENT_PRIORITY = {
    amphitheatre: 1,
    stadium_arena: 1.2,
    airport_heliport: 1.5,
    theatre: 2,
    major_temple: 3,
    rail_station: 3.5,
    monastery: 4,
    university: 4.5,
    hospital: 4.8,
    curia: 5,
    museum_library: 5.5,
    basilica: 6,
    customs_bourse: 6.5,
    office_tower: 6.6,
    department_arcade: 6.8,
    macellum: 7,
    steam_factory: 7.5,
    tech_industrial_park: 7.8,
    gasworks_power: 8.5,
    public_baths: 8,
    barracks: 9,
    police_fire_hq: 9.5,
    aqueduct_cistern: 10,
    lighthouse: 11,
    docks_wharf: 12,
    shipwright: 13,
    granary: 14,
    caravanserai: 15,
    quarry_mine: 16,
    timber_yard: 17,
    salt_works: 18,
    tanner: 19,
    potter_kiln: 20,
    fuller_dyer: 21,
    inn: 22,
    coffeehouse: 22.5,
    watch_station: 23,
    telegraph_post: 23.5,
    merchant_house: 24,
    moneychanger: 25,
    printing_house: 25.5,
    school_rhetoric: 26,
    physician: 27,
    fishmonger: 28,
    bakery: 29,
    blacksmith: 30,
    armorer_fletcher: 31,
    gunsmith_foundry: 31.5,
    carpenter_mason: 32,
    oil_wine_press: 33,
    weaver_tailor: 34,
    butcher: 35,
    glass_jeweler: 36,
    thermopolium: 37,
    shoemaker: 38,
    neighborhood_shrine: 39,
    public_fountain: 40
  };

  function getMetroScale(urbanRadius) {
    if (!urbanRadius || urbanRadius <= 750) return 1.0;
    return Math.min(5.4, Math.pow(urbanRadius / 750, 0.66));
  }

  /**
   * Era urban packing factor: cities grow progressively DENSER (tighter street frontage,
   * closer rowhouses/towers, compact inner-city parcels) from Classical -> Medieval -> Modern.
   */
  function getEraDensityPack(eraId) {
    if (eraId === 'modern') return 0.72;
    if (eraId === 'industrial') return 0.78;
    if (eraId === 'early_modern') return 0.90;
    if (eraId === 'medieval') return 0.94;
    return 1.0;
  }

  function getEraBuildingGap(eraId, metroScale) {
    const ms = metroScale || 1.0;
    const base =
      eraId === 'modern'
        ? 0.65
        : eraId === 'industrial'
          ? 0.75
          : eraId === 'early_modern'
            ? 1.15
            : eraId === 'medieval'
              ? 1.3
              : 2.0;
    // Never inflate gaps into huge voids at metropolitan scale
    return base * (1 + Math.max(0, Math.min(3.5, ms) - 1) * 0.14);
  }

  function getFootprintSpec(typeId, isResidential, cultureId, rng, metroScale) {
    const ms = metroScale || 1.0;
    const isCeltic = cultureId === 'celtic';
    const isNorse = cultureId === 'norse_north';
    const scaleSpec = (spec, factor) => {
      const f = factor || ms;
      if (f === 1.0) return spec;
      return { width: spec.width * f, depth: spec.depth * f, shape: spec.shape };
    };

    if (isResidential) {
      if (typeId === 'domus') {
        if (isCeltic) {
          const r = rng.float(11, 15);
          return scaleSpec({ width: r, depth: r, shape: 'round' });
        }
        if (isNorse) {
          return scaleSpec({ width: rng.float(15, 20), depth: rng.float(8.5, 11.5), shape: 'rect' });
        }
        const sh = rng.chance(0.36) ? 'l_shape' : 'courtyard';
        return scaleSpec({ width: rng.float(13, 18), depth: rng.float(11, 16), shape: sh });
      }
      if (typeId === 'insula') {
        const roll = rng.next();
        const sh = roll < 0.34 ? 'l_shape' : roll < 0.52 ? 'u_shape' : roll < 0.66 ? 'courtyard' : 'rect';
        return scaleSpec({ width: rng.float(13, 19), depth: rng.float(11, 16), shape: sh });
      }
      // Cottage / Roundhouse
      if (isCeltic) {
        const d = rng.float(7.5, 10.5);
        return scaleSpec({ width: d, depth: d, shape: 'round' });
      }
      return scaleSpec({ width: rng.float(7.5, 10.8), depth: rng.float(6.5, 9.5), shape: rng.chance(0.2) ? 'l_shape' : 'rect' });
    }

    const minorScale = ms > 1.0 ? 1.0 + (ms - 1.0) * 0.45 : 1.0;
    switch (typeId) {
      case 'amphitheatre':
      case 'stadium_arena':
        return scaleSpec({ width: rng.float(34, 42), depth: rng.float(26, 33), shape: 'oval' });
      case 'airport_heliport':
        return scaleSpec({ width: rng.float(28, 36), depth: rng.float(15, 20), shape: 'l_shape' });
      case 'office_tower':
        return scaleSpec({ width: rng.float(15, 22), depth: rng.float(14, 20), shape: rng.chance(0.45) ? 'l_shape' : 'rect' });
      case 'museum_library':
        return scaleSpec({ width: rng.float(18, 24), depth: rng.float(14, 19), shape: rng.chance(0.5) ? 'u_shape' : 'courtyard' });
      case 'police_fire_hq':
        return scaleSpec({ width: rng.float(14, 19), depth: rng.float(11, 15), shape: rng.chance(0.4) ? 'l_shape' : 'rect' });
      case 'tech_industrial_park':
        return scaleSpec({ width: rng.float(20, 28), depth: rng.float(13, 18), shape: rng.chance(0.5) ? 'u_shape' : 'l_shape' });
      case 'theatre':
        return scaleSpec({ width: rng.float(24, 30), depth: rng.float(18, 24), shape: 'oval' });
      case 'major_temple':
        return scaleSpec({
          width: rng.float(17, 24),
          depth: rng.float(12, 17),
          shape: isCeltic ? 'round' : 'rect'
        });
      case 'rail_station':
        return scaleSpec({ width: rng.float(22, 30), depth: rng.float(13, 17), shape: 'rect' });
      case 'steam_factory':
        return scaleSpec({ width: rng.float(18, 26), depth: rng.float(11, 16), shape: rng.chance(0.45) ? 'l_shape' : 'rect' });
      case 'hospital':
      case 'department_arcade':
        return scaleSpec({ width: rng.float(18, 25), depth: rng.float(14, 19), shape: rng.chance(0.45) ? 'u_shape' : 'courtyard' });
      case 'gasworks_power': {
        const d = rng.float(13, 17);
        return scaleSpec({ width: d, depth: d, shape: 'round' });
      }
      case 'telegraph_post':
        return scaleSpec({ width: rng.float(11, 15), depth: rng.float(9, 12), shape: 'rect' });
      case 'monastery':
      case 'university':
        return scaleSpec({ width: rng.float(18, 25), depth: rng.float(15, 21), shape: 'courtyard' });
      case 'customs_bourse':
        return scaleSpec({ width: rng.float(18, 24), depth: rng.float(14, 19), shape: 'courtyard' });
      case 'gunsmith_foundry':
        return scaleSpec({ width: rng.float(12, 16), depth: rng.float(9.5, 13), shape: 'rect' });
      case 'printing_house':
      case 'coffeehouse':
        return scaleSpec({ width: rng.float(10, 14), depth: rng.float(8.5, 11.5), shape: 'rect' });
      case 'armorer_fletcher':
        return scaleSpec({ width: rng.float(10, 14), depth: rng.float(8.5, 11.5), shape: 'rect' });
      case 'curia':
      case 'basilica':
      case 'macellum':
      case 'public_baths':
      case 'barracks':
      case 'caravanserai':
        return scaleSpec({ width: rng.float(17, 25), depth: rng.float(13, 19), shape: 'courtyard' });
      case 'granary':
      case 'docks_wharf':
      case 'shipwright':
        return scaleSpec({ width: rng.float(15, 22), depth: rng.float(9, 13), shape: 'rect' });
      case 'lighthouse':
        return scaleSpec({ width: 10, depth: 10, shape: 'round' }, minorScale);
      case 'aqueduct_cistern':
      case 'public_fountain':
        return scaleSpec({ width: rng.float(8, 12), depth: rng.float(8, 12), shape: 'round' }, minorScale);
      case 'inn':
      case 'merchant_house':
      case 'school_rhetoric':
        return scaleSpec({ width: rng.float(12, 16), depth: rng.float(10, 14), shape: isCeltic ? 'rect' : 'courtyard' });
      default:
        if (isCeltic && ['neighborhood_shrine', 'shoemaker', 'weaver_tailor', 'thermopolium'].includes(typeId)) {
          const d = rng.float(8.5, 11.5);
          return scaleSpec({ width: d, depth: d, shape: 'round' });
        }
        return scaleSpec({ width: rng.float(9, 13.5), depth: rng.float(8, 11.5), shape: 'rect' });
    }
  }

  /**
   * Build a SpatialHash of road segments for fast road-clearance checks.
   */
  function buildRoadSegmentHash(roads) {
    const G = CityGen.core.geom;
    const hash = new G.SpatialHash(44);
    for (const r of roads) {
      const halfW = r.tier === 'highway' ? 6.5 : r.tier === 'arterial' ? 5.5 : r.tier === 'secondary' ? 4.0 : 2.8;
      for (let i = 0; i < r.points.length - 1; i++) {
        const a = r.points[i];
        const b = r.points[i + 1];
        const seg = { a, b, halfW, roadId: r.id };
        hash.insert(seg, {
          minX: Math.min(a.x, b.x) - halfW,
          minY: Math.min(a.y, b.y) - halfW,
          maxX: Math.max(a.x, b.x) + halfW,
          maxY: Math.max(a.y, b.y) + halfW
        });
      }
    }
    return hash;
  }

  /**
   * Compute exact world-space sample points (center + 4 rotated corners + 4 edge midpoints)
   * for a building footprint, padded outward by extraPad meters.
   */
  function getFootprintTestPoints(x, y, width, depth, angle, shape, extraPad) {
    const pad = extraPad || 0;
    const hw = width * 0.5 + pad;
    const hd = depth * 0.5 + pad;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const rot = (lx, ly) => ({ x: x + lx * cos - ly * sin, y: y + lx * sin + ly * cos });

    if (shape === 'round') {
      const r = hw;
      return [
        { x, y },
        { x: x + r, y },
        { x: x - r, y },
        { x, y: y + r },
        { x, y: y - r },
        { x: x + r * 0.707, y: y + r * 0.707 },
        { x: x - r * 0.707, y: y + r * 0.707 },
        { x: x + r * 0.707, y: y - r * 0.707 },
        { x: x - r * 0.707, y: y - r * 0.707 }
      ];
    }

    return [
      { x, y },
      rot(-hw, -hd),
      rot(hw, -hd),
      rot(hw, hd),
      rot(-hw, hd),
      rot(0, -hd),
      rot(0, hd),
      rot(-hw, 0),
      rot(hw, 0)
    ];
  }

  /**
   * Exact 2D Separating Axis Theorem (SAT) overlap check between two oriented footprints.
   */
  function footprintsOverlap(ax, ay, aw, ad, aAng, aShape, b, gap) {
    const pad = (gap || 1.8) * 0.5;
    const rA = (aShape === 'round' ? Math.max(aw, ad) * 0.5 : Math.hypot(aw * 0.5, ad * 0.5)) + pad;
    const rB = b.boundRadius + pad;
    const dx = b.x - ax;
    const dy = b.y - ay;
    const distSq = dx * dx + dy * dy;
    if (distSq >= (rA + rB) * (rA + rB)) return false;

    // Both circular: exact circle-circle check
    if (aShape === 'round' && b.shape === 'round') {
      return true;
    }

    // Exact 4-axis OBB SAT test (treats round/oval conservatively as oriented square/rect)
    const ahw = aw * 0.5 + pad;
    const ahd = ad * 0.5 + pad;
    const bhw = b.width * 0.5 + pad;
    const bhd = b.depth * 0.5 + pad;

    const ac = Math.cos(aAng);
    const as = Math.sin(aAng);
    const bc = Math.cos(b.angle);
    const bs = Math.sin(b.angle);

    const axes = [
      { x: ac, y: as },
      { x: -as, y: ac },
      { x: bc, y: bs },
      { x: -bs, y: bc }
    ];

    for (let i = 0; i < 4; i++) {
      const axis = axes[i];
      const distProj = Math.abs(dx * axis.x + dy * axis.y);
      const aProj =
        Math.abs(axis.x * ac + axis.y * as) * ahw +
        Math.abs(axis.x * -as + axis.y * ac) * ahd;
      const bProj =
        Math.abs(axis.x * bc + axis.y * bs) * bhw +
        Math.abs(axis.x * -bs + axis.y * bc) * bhd;
      if (distProj >= aProj + bProj) return false;
    }
    return true;
  }

  function isClearOfRoads(x, y, radius, roadHash) {
    const G = CityGen.core.geom;
    const nearby = roadHash.queryBounds({
      minX: x - radius - 10,
      minY: y - radius - 10,
      maxX: x + radius + 10,
      maxY: y + radius + 10
    });
    const pt = { x, y };
    for (let i = 0; i < nearby.length; i++) {
      const seg = nearby[i];
      if (G.pointToSegmentDist(pt, seg.a, seg.b) < radius + seg.halfW) {
        return false;
      }
    }
    return true;
  }

  /**
   * Exact footprint-vs-roads & bridges clearance checking center + corners + edge midpoints.
   */
  function isFootprintClearOfRoads(testPts, centerX, centerY, boundRadius, roadHash, bridges) {
    const G = CityGen.core.geom;
    const nearby = roadHash.queryBounds({
      minX: centerX - boundRadius - 10,
      minY: centerY - boundRadius - 10,
      maxX: centerX + boundRadius + 10,
      maxY: centerY + boundRadius + 10
    });
    for (let i = 0; i < nearby.length; i++) {
      const seg = nearby[i];
      const minD = seg.halfW + 1.6;
      for (let p = 0; p < testPts.length; p++) {
        if (G.pointToSegmentDist(testPts[p], seg.a, seg.b) < minD) {
          return false;
        }
      }
    }
    if (bridges && bridges.length > 0) {
      for (let i = 0; i < bridges.length; i++) {
        const br = bridges[i];
        const minBrD = br.width * 0.65 + 4.0;
        for (let p = 0; p < testPts.length; p++) {
          if (G.pointToSegmentDist(testPts[p], br.a, br.b) < minBrD) {
            return false;
          }
        }
      }
    }
    return true;
  }

  /**
   * Verify every point of a building footprint sits strictly on dry land clear of riverbanks & sea.
   */
  function isFootprintDry(testPts, terrain) {
    for (let i = 0; i < testPts.length; i++) {
      const pt = testPts[i];
      if (terrain.sampleElevation(pt.x, pt.y) < 1.1) return false;
      if (terrain.river) {
        const rInfo = terrain.distToRiver(pt.x, pt.y);
        if (rInfo.dist < rInfo.width * 0.56 + 2.5) return false;
      }
    }
    return true;
  }

  function isClearOfPlaced(x, y, width, depth, angle, shape, boundRadius, placedHash, metroScale, eraId) {
    const ms = metroScale || 1.0;
    const pad = 28 * ms;
    const gap = getEraBuildingGap(eraId, ms);
    const nearby = placedHash.queryBounds({
      minX: x - boundRadius - pad,
      minY: y - boundRadius - pad,
      maxX: x + boundRadius + pad,
      maxY: y + boundRadius + pad
    });
    for (let i = 0; i < nearby.length; i++) {
      if (footprintsOverlap(x, y, width, depth, angle, shape, nearby[i], gap)) {
        return false;
      }
    }
    return true;
  }

  /**
   * Ensure a building footprint respects a clean defensive intervallum clearance
   * from curtain walls, outer proteichisma walls, watchtowers, and gatehouses.
   */
  function isClearOfWalls(x, y, radius, layout, testPts) {
    const f = layout.fortifications;
    if (!f || f.wallType === 'none') return true;
    const G = CityGen.core.geom;
    const pts = testPts || [{ x, y }];
    const margin = f.wallType === 'palisade' ? 4.5 : 5.5;
    const checkDist = testPts ? margin : radius + margin;

    const poly = f.wallPolygon;
    if (poly && poly.length >= 3) {
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        for (let p = 0; p < pts.length; p++) {
          if (G.pointToSegmentDist(pts[p], a, b) < checkDist) {
            return false;
          }
        }
      }
    }

    const outer = f.outerWallPolygon;
    if (outer && outer.length >= 3) {
      for (let i = 0; i < outer.length; i++) {
        const a = outer[i];
        const b = outer[(i + 1) % outer.length];
        for (let p = 0; p < pts.length; p++) {
          if (G.pointToSegmentDist(pts[p], a, b) < checkDist) {
            return false;
          }
        }
      }
      if (poly && poly.length >= 3) {
        for (let p = 0; p < pts.length; p++) {
          if (G.pointInPolygon(pts[p], outer) && !G.pointInPolygon(pts[p], poly)) {
            return false;
          }
        }
      }
    }

    if (f.towers) {
      const towerDist = testPts ? 5.5 : radius + 5.5;
      for (let i = 0; i < f.towers.length; i++) {
        for (let p = 0; p < pts.length; p++) {
          if (G.dist(pts[p], f.towers[i]) < towerDist) return false;
        }
      }
    }

    if (f.gates) {
      const gateDist = testPts ? 9.5 : radius + 9.5;
      for (let i = 0; i < f.gates.length; i++) {
        for (let p = 0; p < pts.length; p++) {
          if (G.dist(pts[p], f.gates[i].point) < gateDist) return false;
        }
      }
    }

    return true;
  }

  /**
   * Verify footprint clearance against Forum open plaza, Citadel precinct rim,
   * Harbor piers, and extramural Necropolis.
   */
  function isFootprintClearOfLandmarks(testPts, lot, landmarks) {
    const G = CityGen.core.geom;
    for (let i = 0; i < landmarks.length; i++) {
      const lm = landmarks[i];
      if (lm.kind === 'civic') {
        const hw = lm.radius * 0.725 + 3.5;
        const hd = lm.radius * 0.525 + 3.5;
        for (let p = 0; p < testPts.length; p++) {
          if (Math.abs(testPts[p].x - lm.point.x) < hw && Math.abs(testPts[p].y - lm.point.y) < hd) {
            return false;
          }
        }
      } else if (lm.kind === 'citadel') {
        if (lot.inCitadelPrecinct) {
          // Citadel structures must stay cleanly INSIDE the Acropolis perimeter wall
          const maxInner = lm.radius - 3.5;
          for (let p = 0; p < testPts.length; p++) {
            if (G.dist(testPts[p], lm.point) > maxInner) return false;
          }
        } else {
          // Non-citadel structures must stay cleanly OUTSIDE the Acropolis perimeter wall
          const minOuter = lm.radius + 4.5;
          for (let p = 0; p < testPts.length; p++) {
            if (G.dist(testPts[p], lm.point) < minOuter) return false;
          }
        }
      } else if (lm.kind === 'necropolis') {
        const minNecro = lm.radius * 0.92 + 4.0;
        for (let p = 0; p < testPts.length; p++) {
          if (G.dist(testPts[p], lm.point) < minNecro) return false;
        }
      } else if (lm.kind === 'harbor' && lm.waterDir) {
        const wd = lm.waterDir;
        const perp = { x: -wd.y, y: wd.x };
        const pierLen = lm.radius * 1.35;
        for (const side of [-0.7, 0, 0.7]) {
          const base = {
            x: lm.point.x + perp.x * (lm.radius * side),
            y: lm.point.y + perp.y * (lm.radius * side)
          };
          const tip = { x: base.x + wd.x * pierLen, y: base.y + wd.y * pierLen };
          for (let p = 0; p < testPts.length; p++) {
            if (G.pointToSegmentDist(testPts[p], base, tip) < 5.5) return false;
          }
        }
      }
    }
    return true;
  }

  /**
   * Generate candidate building lots along road frontages + subtle inner-block infill.
   */
  function generateCandidateLots(layout, terrain, manifest, roadHash, rng, metroScale) {
    const ms = metroScale || 1.0;
    const G = CityGen.core.geom;
    const civic = terrain.anchors.civicCenter;
    const harbor = terrain.anchors.harborCandidate;
    const gates = layout.fortifications.gates;
    const wallPoly = layout.fortifications.wallPolygon;
    const hasWalls = layout.fortifications.wallType !== 'none';
    const maxUrbanReach = layout.meta.urbanRadius * 1.48;
    const civicLandmark = layout.landmarks.find((l) => l.kind === 'civic');
    const citadelLandmark = layout.landmarks.find((l) => l.kind === 'citadel');
    const necroLandmark = layout.landmarks.find((l) => l.kind === 'necropolis');
    const civicClearR = civicLandmark ? civicLandmark.radius * 0.92 : 18;
    const citadelR = citadelLandmark ? citadelLandmark.radius : 0;
    const necroClearR = necroLandmark ? necroLandmark.radius * 1.1 : 0;

    const lots = [];
    const lotHash = new G.SpatialHash(Math.round(20 * ms));
    const eraPack = getEraDensityPack(manifest.meta.eraId);
    const minLotDist = Math.max(5.8, 9.5 * ms * eraPack);
    const roadClearLot = Math.max(2.6, 4.2 * Math.min(2.0, ms) * eraPack);
    const wallClearLot = 4.5 * Math.min(2.2, ms);

    function findDistrict(pt) {
      for (let i = 0; i < layout.districts.length; i++) {
        if (G.pointInPolygon(pt, layout.districts[i].polygon)) {
          return layout.districts[i];
        }
      }
      return null;
    }

    function tryPushLot(x, y, angle, roadId, roadTier, isFrontage, options) {
      const opts = options || {};
      const inCitadelPrecinct = Boolean(opts.inCitadelPrecinct);

      if (G.dist({ x, y }, civic) > maxUrbanReach) return;
      if (G.dist({ x, y }, civic) < civicClearR) return;
      if (necroLandmark && G.dist({ x, y }, necroLandmark.point) < necroClearR) return;

      // Ordinary street lots do not intrude into the fortified Citadel precinct;
      // the Citadel gets its own curated hilltop terrace lots below.
      if (!inCitadelPrecinct && citadelLandmark && G.dist({ x, y }, citadelLandmark.point) < citadelR * 1.05) {
        return;
      }

      const elev = terrain.sampleElevation(x, y);
      if (elev < 1.1 || terrain.isInRiver(x, y)) return;
      if (!inCitadelPrecinct && terrain.sampleSlope(x, y) > 0.36) return;

      // Avoid piling candidate lots right on top of each other
      const existing = lotHash.queryBounds({
        minX: x - minLotDist,
        minY: y - minLotDist,
        maxX: x + minLotDist,
        maxY: y + minLotDist
      });
      for (let i = 0; i < existing.length; i++) {
        if (Math.hypot(x - existing[i].x, y - existing[i].y) < minLotDist) return;
      }

      if (!inCitadelPrecinct && !isClearOfRoads(x, y, roadClearLot, roadHash)) return;
      if (!isClearOfWalls(x, y, wallClearLot, layout)) return;

      const dist = findDistrict({ x, y });
      const insideWall = hasWalls ? G.pointInPolygon({ x, y }, wallPoly) : true;
      const distCivic = G.dist({ x, y }, civic);
      const distHarbor = harbor ? G.dist({ x, y }, harbor.point) : Infinity;
      const distRiver = terrain.river ? terrain.distToRiver(x, y).dist : Infinity;
      let distNearestGate = Infinity;
      for (let g = 0; g < gates.length; g++) {
        const d = G.dist({ x, y }, gates[g].point);
        if (d < distNearestGate) distNearestGate = d;
      }

      const lot = {
        x,
        y,
        angle,
        roadId,
        roadTier,
        isFrontage,
        inCitadelPrecinct,
        districtId: dist ? dist.id : null,
        districtName: dist ? dist.name : 'Outskirts',
        zone: inCitadelPrecinct ? 'acropolis' : dist ? dist.zone : 'extramural',
        wealthTier: inCitadelPrecinct ? 'high' : dist ? dist.wealthTier : 'rural',
        insideWall,
        elev,
        distCivic,
        distHarbor,
        distRiver,
        distNearestGate,
        used: false
      };
      lots.push(lot);
      lotHash.insert(lot, { minX: x - 4 * ms, minY: y - 4 * ms, maxX: x + 4 * ms, maxY: y + 4 * ms });
    }

    const stepSize =
      ms > 1.0
        ? Math.max(11, Math.round(16 * ms * eraPack))
        : layout.meta.urbanRadius > 450
          ? Math.max(12, Math.round(17 * eraPack))
          : layout.meta.urbanRadius > 260
            ? Math.max(10, Math.round(13.5 * eraPack))
            : Math.max(9, Math.round(11 * eraPack));

    // 1. Road-frontage lots (primary + multi-row infill packed tighter in Industrial/Modern cities)
    for (const road of layout.roads) {
      const halfW =
        road.tier === 'highway' ? 7 : road.tier === 'arterial' ? 6 : road.tier === 'secondary' ? 4.6 : 3.4;

      for (let i = 0; i < road.points.length - 1; i++) {
        const a = road.points[i];
        const b = road.points[i + 1];
        const segLen = G.dist(a, b);
        if (segLen < 8) continue;

        const dir = G.normalize(G.sub(b, a));
        const perp = G.perp(dir);
        const angle = Math.atan2(dir.y, dir.x);
        const steps = Math.max(1, Math.floor(segLen / stepSize));

        for (let s = 0; s <= steps; s++) {
          const t = (s + 0.5) / (steps + 1);
          const base = G.lerpVec(a, b, t);
          if (G.dist(base, civic) > maxUrbanReach) continue;

          for (const side of [-1, 1]) {
            const offset1 = halfW + rng.float(7.2, 9.6) * ms * eraPack;
            tryPushLot(
              base.x + perp.x * offset1 * side,
              base.y + perp.y * offset1 * side,
              angle,
              road.id,
              road.tier,
              true
            );

            // Second-row courtyard/infill lot inside urban blocks
            if (road.tier !== 'highway' && rng.chance(ms > 1.0 ? 0.88 : eraPack < 0.85 ? 0.72 : 0.55)) {
              const offset2 = halfW + rng.float(18.5, 23.0) * ms * eraPack;
              tryPushLot(
                base.x + perp.x * offset2 * side,
                base.y + perp.y * offset2 * side,
                angle,
                road.id,
                road.tier,
                false
              );
            }

            // Deep block infill rows for large Industrial/Modern metropolises
            if ((ms > 1.1 || eraPack <= 0.78) && road.tier !== 'highway' && rng.chance(0.84)) {
              const offset3 = halfW + rng.float(29, 36) * ms * eraPack;
              tryPushLot(
                base.x + perp.x * offset3 * side,
                base.y + perp.y * offset3 * side,
                angle,
                road.id,
                road.tier,
                false
              );
            }
          }
        }
      }
    }

    // 1.5 Metropolitan Interior Block Infill (aligned to nearest local street tangent, packed tightly in Industrial/Modern!)
    if (ms > 1.1 || (eraPack <= 0.78 && layout.meta.urbanRadius > 320)) {
      const roadPat = (layout.meta && layout.meta.roadPattern) || '';
      const isOrganicPattern =
        roadPat === 'organic_european_web' ||
        roadPat === 'asian_patchwork_metro' ||
        roadPat === 'citadel_bazaar_radial' ||
        roadPat === 'organic_contour_oppidum';
      const infillStep = Math.max(12, Math.round(19.5 * ms * eraPack));
      const orient = layout.meta.orientAngle || 0;
      const bx = { x: Math.cos(orient), y: Math.sin(orient) };
      const by = { x: -bx.y, y: bx.x };
      const scanR = Math.max(layout.meta.walledRadius * 1.04, layout.meta.urbanRadius * 0.94);
      const nSteps = Math.min(34, Math.ceil(scanR / infillStep));
      const fallbackRoad = layout.roads[0] ? layout.roads[0].id : null;
      const searchPad = Math.max(90, infillStep * 2.4);

      for (let gx = -nSteps; gx <= nSteps; gx++) {
        for (let gy = -nSteps; gy <= nSteps; gy++) {
          const jitterAmt = isOrganicPattern ? 5.2 : 2.0;
          const px = civic.x + (bx.x * gx + by.x * gy) * infillStep + rng.float(-jitterAmt, jitterAmt) * ms * eraPack;
          const py = civic.y + (bx.y * gx + by.y * gy) * infillStep + rng.float(-jitterAmt, jitterAmt) * ms * eraPack;
          if (Math.hypot(px - civic.x, py - civic.y) > scanR) continue;
          if (hasWalls && layout.fortifications.wallType !== 'metro_beltway' && layout.fortifications.wallType !== 'ring_boulevard' && !G.pointInPolygon({ x: px, y: py }, wallPoly)) continue;
          if (!rng.chance(0.92)) continue;

          let lotAng = orient;
          let lotRoadId = fallbackRoad;
          if (isOrganicPattern) {
            // Find nearest road segment so interior infill aligns with the local curved street / neighborhood ward!
            const nearSegs = roadHash.queryBounds({
              minX: px - searchPad,
              minY: py - searchPad,
              maxX: px + searchPad,
              maxY: py + searchPad
            });
            let bestD = Infinity;
            const pt = { x: px, y: py };
            for (let k = 0; k < nearSegs.length; k++) {
              const seg = nearSegs[k];
              const d = G.pointToSegmentDist(pt, seg.a, seg.b);
              if (d < bestD) {
                bestD = d;
                lotAng = Math.atan2(seg.b.y - seg.a.y, seg.b.x - seg.a.x);
                lotRoadId = seg.roadId || fallbackRoad;
              }
            }
            if (roadPat !== 'asian_patchwork_metro') {
              lotAng += rng.float(-0.07, 0.07);
            }
          }
          tryPushLot(px, py, lotAng, lotRoadId, 'lane', false);
        }
      }
    }

    // 2. Perimeter ring framing the open Forum / Agora plaza cleanly
    const ringR = civicClearR + 20 * ms;
    const ringSlots = 12;
    for (let k = 0; k < ringSlots; k++) {
      const ang = (k / ringSlots) * Math.PI * 2 + layout.meta.orientAngle;
      tryPushLot(
        civic.x + Math.cos(ang) * ringR,
        civic.y + Math.sin(ang) * ringR,
        ang + Math.PI * 0.5,
        layout.roads[0] ? layout.roads[0].id : null,
        'arterial',
        true
      );
    }

    // 3. Dedicated hilltop terrace lots INSIDE the Capitolium / Acropolis / Citadel precinct
    // Reserved for major temples, garrison barracks, council halls, and cisterns!
    if (citadelLandmark && citadelR >= 18) {
      const citRoad =
        layout.roads.find((r) => r.label && /sacred|citadel|nomarch|dun|sacra/i.test(r.label)) ||
        layout.roads[0];
      const citRoadId = citRoad ? citRoad.id : null;
      const baseAng = layout.meta.orientAngle;

      // Primary sanctuary summit lot right near the center of the Acropolis/Capitolium
      tryPushLot(
        citadelLandmark.point.x,
        citadelLandmark.point.y,
        baseAng,
        citRoadId,
        'arterial',
        true,
        { inCitadelPrecinct: true }
      );

      // Flanking precinct terrace lots (for secondary temples, barracks, treasury/cistern)
      const flankCount = citadelR >= 34 ? 4 : 2;
      const flankR = citadelR * 0.44;
      for (let f = 0; f < flankCount; f++) {
        const ang = baseAng + (f / flankCount) * Math.PI * 2 + Math.PI * 0.25;
        tryPushLot(
          citadelLandmark.point.x + Math.cos(ang) * flankR,
          citadelLandmark.point.y + Math.sin(ang) * flankR,
          ang + Math.PI * 0.5,
          citRoadId,
          'arterial',
          true,
          { inCitadelPrecinct: true }
        );
      }
    }

    return lots;
  }

  const CITADEL_ALLOWED_TYPES = new Set([
    'major_temple',
    'barracks',
    'curia',
    'aqueduct_cistern',
    'watch_station'
  ]);

  /**
   * Score how well a candidate lot fits a specialized building type.
   */
  function scoreLotForBuilding(lot, def, layout, rng) {
    let score = rng.float(0, 8);
    const id = def.id;

    // Citadel hilltop lots are strictly reserved for sacred/military/civic-citadel buildings
    if (lot.inCitadelPrecinct) {
      if (!CITADEL_ALLOWED_TYPES.has(id)) return -10000;
      if (id === 'major_temple') return 160 + rng.float(0, 10);
      if (id === 'barracks') return 135 + rng.float(0, 10);
      if (id === 'curia' || id === 'aqueduct_cistern') return 115 + rng.float(0, 10);
      return 95 + rng.float(0, 10);
    }

    // Zone affinity from Era Profile
    if (Array.isArray(def.zones) && def.zones.includes(lot.zone)) {
      score += 42;
    }

    // Extramural structures strongly prefer outside walls
    const wantsExtramural = ['amphitheatre', 'quarry_mine', 'timber_yard', 'salt_works', 'tanner', 'potter_kiln'].includes(id);
    if (wantsExtramural) {
      score += lot.insideWall ? -28 : 36;
    } else if (layout.fortifications.wallType !== 'none') {
      score += lot.insideWall ? 16 : -10;
    }

    // Road frontage preference
    if (lot.isFrontage) score += 10;

    // Specific real-world spatial rules
    if (['docks_wharf', 'shipwright', 'lighthouse', 'fishmonger'].includes(id)) {
      if (Number.isFinite(lot.distHarbor)) {
        score += Math.max(0, 75 - lot.distHarbor * 0.35);
      } else if (Number.isFinite(lot.distRiver)) {
        score += Math.max(0, 55 - lot.distRiver * 0.3);
      }
    }

    if (['tanner', 'fuller_dyer', 'potter_kiln'].includes(id)) {
      if (Number.isFinite(lot.distRiver)) {
        score += Math.max(0, 48 - lot.distRiver * 0.25);
      }
    }

    if (['inn', 'caravanserai', 'watch_station', 'barracks'].includes(id)) {
      if (Number.isFinite(lot.distNearestGate)) {
        score += Math.max(0, 52 - lot.distNearestGate * 0.32);
      }
      if (lot.roadTier === 'highway' || lot.roadTier === 'arterial') score += 14;
    }

    if (['curia', 'basilica', 'macellum', 'moneychanger', 'merchant_house', 'public_baths'].includes(id)) {
      score += Math.max(0, 58 - lot.distCivic * 0.25);
    }

    if (id === 'major_temple') {
      if (lot.zone === 'acropolis' || lot.zone === 'forum') score += 32;
      score += lot.elev * 0.35;
    }

    if (id === 'bakery' || id === 'thermopolium' || id === 'shoemaker' || id === 'neighborhood_shrine') {
      if (lot.roadTier === 'arterial' || lot.roadTier === 'secondary') score += 10;
    }

    return score;
  }

  /**
   * Place all specialized and residential buildings on the map, run contextual
   * naming, and build a SpatialHash for instant hit-testing.
   */
  function generateBuildings(params) {
    const G = CityGen.core.geom;
    const manifest = params.manifest;
    const terrain = params.terrain;
    const layout = params.layout;

    const eraId = manifest.meta.eraId;
    const cultureId = manifest.meta.cultureId || 'roman';
    const rootRng = CityGen.core.createRNG(manifest.meta.seed);
    const rng = rootRng.fork(`buildings:${eraId}:${cultureId}:${manifest.meta.settlementAge}`);
    const nameRng = rootRng.fork(`naming:buildings:${eraId}:${cultureId}`);

    const urbanR = layout.meta.urbanRadius || 300;
    const metroScale = getMetroScale(urbanR);
    const maxTotalFootprints =
      metroScale > 1.0
        ? Math.min(4400, Math.round(MAX_TOTAL_FOOTPRINTS + (urbanR - 750) * 0.72))
        : eraId === 'modern' || eraId === 'industrial'
          ? 1450
          : MAX_TOTAL_FOOTPRINTS;
    const maxSpecFootprints =
      metroScale > 1.0
        ? Math.min(1350, Math.round(maxTotalFootprints * 0.34))
        : MAX_SPECIALIZED_FOOTPRINTS;

    const roadHash = buildRoadSegmentHash(layout.roads);
    const lots = generateCandidateLots(layout, terrain, manifest, roadHash, rng, metroScale);
    const placedHash = new G.SpatialHash(Math.round(28 * metroScale));
    const buildings = [];
    let bCounter = 0;

    function placeOnLot(lot, spec, data) {
      const boundRadius =
        spec.shape === 'round'
          ? Math.max(spec.width, spec.depth) * 0.5
          : Math.hypot(spec.width * 0.5, spec.depth * 0.5);

      const testPts = getFootprintTestPoints(lot.x, lot.y, spec.width, spec.depth, lot.angle, spec.shape, 0.8);

      // 1. All footprint corners must be strictly on dry land & clear of riverbanks
      if (!isFootprintDry(testPts, terrain)) {
        return null;
      }
      // 2. Exact clearance against Forum box, Citadel perimeter, Harbor piers, Necropolis & Historic Ruins
      if (!isFootprintClearOfLandmarks(testPts, lot, layout.landmarks)) {
        return null;
      }
      if (Array.isArray(layout.historicRuins) && layout.historicRuins.length > 0) {
        const G = CityGen.core.geom;
        for (let rIdx = 0; rIdx < layout.historicRuins.length; rIdx++) {
          const ruin = layout.historicRuins[rIdx];
          if (ruin.status !== 'ruin' || !ruin.point) continue;
          const minR = (ruin.radius || 16) + 3.5;
          for (let p = 0; p < testPts.length; p++) {
            if (G.dist(testPts[p], ruin.point) < minR) return null;
          }
        }
      }
      // 2.5 Exact clearance against active Railway Corridors (stations may sit close alongside!)
      if (Array.isArray(layout.railways) && layout.railways.length > 0 && data.typeId !== 'rail_station') {
        const G = CityGen.core.geom;
        for (const rail of layout.railways) {
          for (let s = 0; s < rail.points.length - 1; s++) {
            for (let p = 0; p < testPts.length; p++) {
              if (G.pointToSegmentDist(testPts[p], rail.points[s], rail.points[s + 1]) < 6.5) {
                return null;
              }
            }
          }
        }
      }
      // 3. Exact clearance against all streets & bridge decks
      if (!isFootprintClearOfRoads(testPts, lot.x, lot.y, boundRadius, roadHash, layout.bridges)) {
        return null;
      }
      // 4. Exact clearance against curtain walls, outer proteichisma walls, watchtowers, and gatehouses
      if (!isClearOfWalls(lot.x, lot.y, boundRadius, layout, testPts)) {
        return null;
      }
      // 5. Exact OBB SAT clearance against all already-placed buildings
      if (!isClearOfPlaced(lot.x, lot.y, spec.width, spec.depth, lot.angle, spec.shape, boundRadius, placedHash, metroScale, eraId)) {
        return null;
      }

      lot.used = true;
      const building = {
        id: `bld-${bCounter++}`,
        typeId: data.typeId,
        typeName: data.typeName,
        classicalName: data.classicalName || '',
        name: '',
        category: data.category,
        isResidential: Boolean(data.isResidential),
        x: Number(lot.x.toFixed(1)),
        y: Number(lot.y.toFixed(1)),
        width: Number(spec.width.toFixed(1)),
        depth: Number(spec.depth.toFixed(1)),
        angle: Number(lot.angle.toFixed(3)),
        shape: spec.shape,
        boundRadius: Number(boundRadius.toFixed(1)),
        districtId: lot.districtId,
        districtName: lot.districtName,
        zone: lot.zone,
        inCitadelPrecinct: Boolean(lot.inCitadelPrecinct),
        streetId: lot.roadId,
        streetName: 'Unnamed Lane',
        workers: data.workers || 0,
        households: data.households || 0,
        representedUnits: data.representedUnits || 1,
        originEra: eraId,
        status: 'active',
        continuity: data.continuity || { endurance: 'low', ruinPotential: false }
      };

      building.name = CityGen.sim.nameBuilding(building, manifest, lot.zone, nameRng);
      buildings.push(building);
      placedHash.insert(building, {
        minX: building.x - boundRadius,
        minY: building.y - boundRadius,
        maxX: building.x + boundRadius,
        maxY: building.y + boundRadius
      });
      return building;
    }

    // 1. Place Specialized Buildings from Phase 1 manifest (skip abstract open-space forum/necropolis already shown as landmarks)
    const specDefs = manifest.buildings
      .filter((b) => b.id !== 'forum' && b.id !== 'necropolis')
      .slice()
      .sort((a, b) => (PLACEMENT_PRIORITY[a.id] || 50) - (PLACEMENT_PRIORITY[b.id] || 50));

    const totalSpecCount = specDefs.reduce((s, d) => s + d.count, 0);
    const scaleFactor =
      totalSpecCount > maxSpecFootprints ? maxSpecFootprints / totalSpecCount : 1.0;

    for (const def of specDefs) {
      const toPlace = Math.max(1, Math.round(def.count * scaleFactor));
      const unitsPerFootprint = def.count / toPlace;
      const workersPerFootprint = Math.max(1, Math.round(def.workers / toPlace));
      const isMixedUse = ['food', 'craft', 'trade', 'hospitality'].includes(def.category) &&
        !['amphitheatre', 'theatre', 'public_baths', 'stadium_arena', 'airport_heliport'].includes(def.id);

      // Rank available lots once per building type for fast greedy placement
      const scored = [];
      for (let i = 0; i < lots.length; i++) {
        if (lots[i].used) continue;
        const s = scoreLotForBuilding(lots[i], def, layout, rng);
        if (s < -1000) continue;
        scored.push({ lot: lots[i], score: s });
      }
      scored.sort((a, b) => b.score - a.score);

      let placed = 0;
      for (let i = 0; i < scored.length && placed < toPlace; i++) {
        const spec = getFootprintSpec(def.id, false, cultureId, rng, metroScale);
        const ok = placeOnLot(scored[i].lot, spec, {
          typeId: def.id,
          typeName: def.name,
          classicalName: def.classicalName,
          category: def.category,
          isResidential: false,
          workers: workersPerFootprint,
          households: isMixedUse ? 1 : 0,
          representedUnits: Number(unitsPerFootprint.toFixed(1)),
          continuity: def.continuity
        });
        if (ok) placed++;
      }
    }

    // 2. Fill Remaining Lots with Residential Stock matching manifest.housing proportions
    const h = manifest.housing;
    const totalResTarget = Math.max(12, h.domusCount + h.insulaeCount + h.cottageCount);
    const remainingBudget = Math.max(0, maxTotalFootprints - buildings.length);
    const resToPlace = Math.min(remainingBudget, totalResTarget);

    const domusTarget = Math.max(1, Math.round((h.domusCount / totalResTarget) * resToPlace));
    const insulaTarget = h.insulaeCount > 0 ? Math.max(1, Math.round((h.insulaeCount / totalResTarget) * resToPlace)) : 0;
    const cottageTarget = Math.max(0, resToPlace - domusTarget - insulaTarget);

    const hLabels = h.labels || {
      elite: 'Domus',
      dense: 'Insula',
      modest: 'Cottage'
    };

    // Place Domus (prefer patrician, acropolis slopes, forum, elevated high ground — never inside citadel precinct)
    const freeLots = lots.filter((l) => !l.used && !l.inCitadelPrecinct);
    const domusLots = freeLots
      .slice()
      .sort((a, b) => {
        const sa =
          (a.zone === 'patrician' ? 50 : a.zone === 'forum' || a.zone === 'acropolis' ? 25 : 0) +
          (a.insideWall ? 15 : -20) +
          a.elev * 0.4;
        const sb =
          (b.zone === 'patrician' ? 50 : b.zone === 'forum' || b.zone === 'acropolis' ? 25 : 0) +
          (b.insideWall ? 15 : -20) +
          b.elev * 0.4;
        return sb - sa;
      });

    let placedDomus = 0;
    for (let i = 0; i < domusLots.length && placedDomus < domusTarget; i++) {
      if (domusLots[i].used) continue;
      const spec = getFootprintSpec('domus', true, cultureId, rng, metroScale);
      const ok = placeOnLot(domusLots[i], spec, {
        typeId: 'domus',
        typeName: hLabels.elite,
        category: 'residential',
        isResidential: true,
        households: 1,
        representedUnits: Number((h.domusCount / Math.max(1, domusTarget)).toFixed(1)),
        continuity: { endurance: 'medium', ruinPotential: true }
      });
      if (ok) placedDomus++;
    }

    // Place Insulae (prefer dense walled urban quarters; spread across all metro districts when large)
    if (insulaTarget > 0) {
      const distPenalty = 0.05 / (metroScale * metroScale);
      const insulaLots = lots
        .filter((l) => !l.used && !l.inCitadelPrecinct)
        .sort((a, b) => {
          const sa = (a.insideWall ? 40 : -30) + (a.zone === 'residential' || a.zone === 'artisan' ? 20 : 0) - a.distCivic * distPenalty;
          const sb = (b.insideWall ? 40 : -30) + (b.zone === 'residential' || b.zone === 'artisan' ? 20 : 0) - b.distCivic * distPenalty;
          return sb - sa;
        });

      const hhPerInsula = Math.max(2, Math.round(h.householdsInInsulae / Math.max(1, h.insulaeCount)));
      let placedInsula = 0;
      for (let i = 0; i < insulaLots.length && placedInsula < insulaTarget; i++) {
        if (insulaLots[i].used) continue;
        const spec = getFootprintSpec('insula', true, cultureId, rng, metroScale);
        const ok = placeOnLot(insulaLots[i], spec, {
          typeId: 'insula',
          typeName: hLabels.dense,
          category: 'residential',
          isResidential: true,
          households: hhPerInsula,
          representedUnits: Number((h.insulaeCount / Math.max(1, insulaTarget)).toFixed(1)),
          continuity: { endurance: 'low', ruinPotential: false }
        });
        if (ok) placedInsula++;
      }
    }

    // Fill remaining lots with Cottages / Roundhouses
    const cottageLots = rng.shuffle(lots.filter((l) => !l.used && !l.inCitadelPrecinct));
    let placedCottage = 0;
    for (let i = 0; i < cottageLots.length && placedCottage < cottageTarget; i++) {
      if (cottageLots[i].used) continue;
      const spec = getFootprintSpec('cottage', true, cultureId, rng, metroScale);
      const ok = placeOnLot(cottageLots[i], spec, {
        typeId: 'cottage',
        typeName: hLabels.modest,
        category: 'residential',
        isResidential: true,
        households: 1,
        representedUnits: Number((h.cottageCount / Math.max(1, cottageTarget)).toFixed(1)),
        continuity: { endurance: 'low', ruinPotential: false }
      });
      if (ok) placedCottage++;
    }

    // 2.5 Prune orphaned empty minor 'lane' roads that ended up with zero buildings near them!
    // (Never prunes highways, arterials, secondary streets, named streets, or inherited historic spines.)
    const prunedCount = pruneEmptyLanes(layout, placedHash, metroScale, eraId);
    const activeRoadHash = prunedCount > 0 ? buildRoadSegmentHash(layout.roads) : roadHash;

    // 3. Run contextual street & bridge naming now that buildings & trades are placed!
    CityGen.sim.nameStreets(layout, buildings, manifest, terrain);
    if (typeof CityGen.sim.nameBridges === 'function') {
      CityGen.sim.nameBridges(layout, manifest, terrain);
    }

    // 4. Generate exact non-overlapping Cadastral Parcel Polygons & world-space footprints
    //    for every placed building so the map's Parcels layer and Pass 2 Floorplan Engine share
    //    exact real-world property lines, street frontages, and yard shapes!
    buildBuildingParcels(buildings, placedHash, activeRoadHash, layout, terrain, metroScale, eraId);

    return {
      settlementName: CityGen.sim.generateSettlementName(manifest),
      buildings,
      index: placedHash,
      stats: {
        totalPlaced: buildings.length,
        specializedPlaced: buildings.filter((b) => !b.isResidential).length,
        residentialPlaced: buildings.filter((b) => b.isResidential).length,
        candidateLotsEvaluated: lots.length
      }
    };
  }

  /**
   * Remove orphaned minor 'lane' roads that have zero placed buildings anywhere along their length
   * so small towns and outer wards never display pointless empty winding road stubs.
   */
  function pruneEmptyLanes(layout, placedHash, metroScale, eraId) {
    if (!layout || !Array.isArray(layout.roads) || layout.roads.length === 0) return 0;
    const G = CityGen.core.geom;
    const ms = metroScale || 1.0;
    const searchR = Math.max(15, 16 * ms);
    const kept = [];
    let pruned = 0;

    for (let i = 0; i < layout.roads.length; i++) {
      const r = layout.roads[i];
      // Preserve all highways, arterials, secondary avenues, labeled streets, and inherited historic spines
      if (r.tier !== 'lane' || r.label || (r.originEra && r.originEra !== eraId)) {
        kept.push(r);
        continue;
      }
      let hasBuilding = false;
      const pts = r.points || [];
      for (let k = 0; k < pts.length && !hasBuilding; k++) {
        const p = pts[k];
        const near = placedHash.queryBounds({
          minX: p.x - searchR,
          minY: p.y - searchR,
          maxX: p.x + searchR,
          maxY: p.y + searchR
        });
        for (let bIdx = 0; bIdx < near.length; bIdx++) {
          const b = near[bIdx];
          if (b.streetId === r.id || G.dist(p, b) <= searchR + (b.boundRadius || 5)) {
            hasBuilding = true;
            break;
          }
        }
      }
      if (hasBuilding) {
        kept.push(r);
      } else {
        pruned++;
      }
    }
    if (pruned > 0) {
      layout.roads = kept;
    }
    return pruned;
  }

  /**
   * Compute exact world-space footprint polygons (`b.footprintPolygon`) and non-overlapping
   * cadastral parcel polygons (`b.parcel`) via symmetric half-plane clipping against neighbor
   * buildings, adjacent street curbs, fortification walls, and landmark boundaries.
   */
  function buildBuildingParcels(buildings, placedHash, roadHash, layout, terrain, metroScale, eraId) {
    const G = CityGen.core.geom;
    const ms = metroScale || 1.0;
    const eraPack = getEraDensityPack(eraId || 'classical');

    // Precompute exact world-space footprint polygons for all buildings
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      const localFoot = G.buildBuildingFootprintPolygon(b.width, b.depth, b.shape);
      b.footprintPolygon = G.transformPolygon(localFoot, b.x, b.y, b.angle);
    }

    function maxExtentAlong(poly, ox, oy, dx, dy) {
      let maxP = 0;
      for (let i = 0; i < poly.length; i++) {
        const proj = (poly[i].x - ox) * dx + (poly[i].y - oy) * dy;
        if (proj > maxP) maxP = proj;
      }
      return maxP;
    }

    const denseTypes = new Set([
      'office_tower', 'insula', 'department_arcade', 'thermopolium', 'bakery',
      'moneychanger', 'coffeehouse', 'printing_house', 'shoemaker', 'weaver_tailor',
      'butcher', 'fishmonger', 'glass_jeweler', 'telegraph_post'
    ]);
    const spaciousTypes = new Set([
      'domus', 'inn', 'caravanserai', 'blacksmith', 'armorer_fletcher', 'gunsmith_foundry',
      'carpenter_mason', 'tanner', 'potter_kiln', 'timber_yard', 'monastery', 'hospital',
      'university', 'major_temple', 'steam_factory', 'tech_industrial_park',
      'stadium_arena', 'airport_heliport', 'barracks', 'oil_wine_press'
    ]);

    const wallPoly = layout.fortifications && layout.fortifications.wallType !== 'none'
      ? layout.fortifications.wallPolygon
      : null;
    const landmarks = Array.isArray(layout.landmarks) ? layout.landmarks : [];
    const citadelLm = landmarks.find((l) => l.kind === 'citadel') || null;

    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      const foot = b.footprintPolygon;
      const isDense = denseTypes.has(b.typeId);
      const isSpacious = spaciousTypes.has(b.typeId);

      const isSuburbanDetached = b.zone === 'extramural' && (b.typeId === 'cottage' || b.typeId === 'domus');
      const lotScale = ms * (isSuburbanDetached ? Math.max(0.88, eraPack) : eraPack);
      const padFront = (b.inCitadelPrecinct ? 2.2 : isDense ? 1.8 : isSpacious ? 3.8 : 2.6) * lotScale;
      const padBack = (b.inCitadelPrecinct ? 2.8 : isDense ? 4.2 : isSpacious ? 8.8 : 6.0) * lotScale;
      const padSide = (b.inCitadelPrecinct ? 2.2 : isDense ? 2.0 : isSpacious ? 5.0 : 3.4) * lotScale;
      const maxReach = b.boundRadius + Math.max(padBack, padSide) + 5 * lotScale;

      // 1. Identify nearest road segment to orient street frontage accurately
      const roadSegs = roadHash.queryBounds({
        minX: b.x - maxReach,
        minY: b.y - maxReach,
        maxX: b.x + maxReach,
        maxY: b.y + maxReach
      });

      let nearestRoadDist = Infinity;
      let nearestRoadDir = { x: -Math.sin(b.angle), y: Math.cos(b.angle) };
      const bAxisX = { x: Math.cos(b.angle), y: Math.sin(b.angle) };
      const bAxisY = { x: -Math.sin(b.angle), y: Math.cos(b.angle) };

      for (let r = 0; r < roadSegs.length; r++) {
        const seg = roadSegs[r];
        const cp = G.closestPointOnSegment(b, seg.a, seg.b);
        const d = G.dist(b, cp);
        if (d < nearestRoadDist && d > 0.5) {
          nearestRoadDist = d;
          nearestRoadDir = G.normalize(G.sub(cp, b));
        }
      }

      // Determine whether +bAxisY or -bAxisY faces the road
      const frontSign = G.dot(nearestRoadDir, bAxisY) >= 0 ? 1 : -1;
      const hw = b.width * 0.5 + padSide;
      const hdPos = b.depth * 0.5 + (frontSign > 0 ? padFront : padBack);
      const hdNeg = b.depth * 0.5 + (frontSign < 0 ? padFront : padBack);

      // Start with oriented base parcel rectangle in world space (positive signed area winding)
      const localBox = [
        { x: -hw, y: -hdNeg },
        { x: hw, y: -hdNeg },
        { x: hw, y: hdPos },
        { x: -hw, y: hdPos }
      ];
      let poly = G.transformPolygon(localBox, b.x, b.y, b.angle);

      // 2. Symmetric half-plane clips against nearby neighbor buildings (guarantees zero parcel overlap!)
      const neighbors = placedHash.queryBounds({
        minX: b.x - maxReach * 1.85,
        minY: b.y - maxReach * 1.85,
        maxX: b.x + maxReach * 1.85,
        maxY: b.y + maxReach * 1.85
      });

      for (let nIdx = 0; nIdx < neighbors.length && poly.length >= 3; nIdx++) {
        const nb = neighbors[nIdx];
        if (nb.id === b.id) continue;
        const dx = nb.x - b.x;
        const dy = nb.y - b.y;
        const d = Math.hypot(dx, dy);
        if (d < 1e-4) continue;
        const dirX = dx / d;
        const dirY = dy / d;
        const extB = maxExtentAlong(foot, b.x, b.y, dirX, dirY);
        const extNb = maxExtentAlong(nb.footprintPolygon, nb.x, nb.y, -dirX, -dirY);
        const gap = d - extB - extNb;
        // Exact symmetric midpoint between the two building outer walls
        const cutDist = extB + Math.max(0.3, gap * 0.5);
        if (cutDist < maxReach * 1.5) {
          const px = b.x + dirX * cutDist;
          const py = b.y + dirY * cutDist;
          const next = G.clipPolygonHalfPlane(poly, px, py, dirX, dirY);
          if (next.length >= 3) poly = next;
        }
      }

      // 3. Clip cleanly against nearby road curbs so parcels never encroach onto pavement
      for (let r = 0; r < roadSegs.length && poly.length >= 3; r++) {
        const seg = roadSegs[r];
        const cp = G.closestPointOnSegment(b, seg.a, seg.b);
        const dx = cp.x - b.x;
        const dy = cp.y - b.y;
        const d = Math.hypot(dx, dy);
        if (d < 0.5 || d > maxReach) continue;
        const dirX = dx / d;
        const dirY = dy / d;
        const extB = maxExtentAlong(foot, b.x, b.y, dirX, dirY);
        const curbDist = Math.max(extB + 0.35, d - (seg.halfW || 4.0) - 0.5);
        if (curbDist < d) {
          const next = G.clipPolygonHalfPlane(poly, b.x + dirX * curbDist, b.y + dirY * curbDist, dirX, dirY);
          if (next.length >= 3) poly = next;
        }
      }

      // 4. Clip against curtain walls (keep parcels cleanly clear of city ramparts)
      if (wallPoly && wallPoly.length >= 3 && poly.length >= 3) {
        const bInsideWall = G.pointInPolygon(b, wallPoly);
        for (let w = 0; w < wallPoly.length; w++) {
          const wa = wallPoly[w];
          const wb = wallPoly[(w + 1) % wallPoly.length];
          const cp = G.closestPointOnSegment(b, wa, wb);
          const d = G.dist(b, cp);
          if (d > maxReach || d < 0.5) continue;
          const dirX = (cp.x - b.x) / d;
          const dirY = (cp.y - b.y) / d;
          const extB = maxExtentAlong(foot, b.x, b.y, dirX, dirY);
          const clearWall = Math.max(extB + 0.35, d - (bInsideWall ? 2.2 : 2.5));
          const next = G.clipPolygonHalfPlane(poly, b.x + dirX * clearWall, b.y + dirY * clearWall, dirX, dirY);
          if (next.length >= 3) poly = next;
        }
      }

      // 5. Clip against Citadel precinct (inside if citadel building, outside otherwise) & Civic plaza
      for (let l = 0; l < landmarks.length && poly.length >= 3; l++) {
        const lm = landmarks[l];
        if (!Array.isArray(lm.polygon) || lm.polygon.length < 3) continue;
        const dLm = G.dist(b, lm.point);
        if (dLm > (lm.radius || 30) + maxReach + 12) continue;

        if (lm.kind === 'citadel' && b.inCitadelPrecinct) {
          // Keep precinct building parcel cleanly inside citadel perimeter wall
          for (let e = 0; e < lm.polygon.length; e++) {
            const ea = lm.polygon[e];
            const eb = lm.polygon[(e + 1) % lm.polygon.length];
            const cp = G.closestPointOnSegment(b, ea, eb);
            const d = G.dist(b, cp);
            if (d < 0.5 || d > maxReach) continue;
            const dirX = (cp.x - b.x) / d;
            const dirY = (cp.y - b.y) / d;
            const extB = maxExtentAlong(foot, b.x, b.y, dirX, dirY);
            const cut = Math.max(extB + 0.3, d - 1.8);
            const next = G.clipPolygonHalfPlane(poly, b.x + dirX * cut, b.y + dirY * cut, dirX, dirY);
            if (next.length >= 3) poly = next;
          }
        } else if (lm.kind === 'civic' || lm.kind === 'citadel' || lm.kind === 'necropolis') {
          // Clip outside landmark perimeter
          let bestEdgePt = null;
          let bestEdgeD = Infinity;
          for (let e = 0; e < lm.polygon.length; e++) {
            const cp = G.closestPointOnSegment(b, lm.polygon[e], lm.polygon[(e + 1) % lm.polygon.length]);
            const d = G.dist(b, cp);
            if (d < bestEdgeD) {
              bestEdgeD = d;
              bestEdgePt = cp;
            }
          }
          if (bestEdgePt && bestEdgeD > 0.5 && bestEdgeD < maxReach) {
            const dirX = (bestEdgePt.x - b.x) / bestEdgeD;
            const dirY = (bestEdgePt.y - b.y) / bestEdgeD;
            const extB = maxExtentAlong(foot, b.x, b.y, dirX, dirY);
            const cut = Math.max(extB + 0.35, bestEdgeD - 1.5);
            const next = G.clipPolygonHalfPlane(poly, b.x + dirX * cut, b.y + dirY * cut, dirX, dirY);
            if (next.length >= 3) poly = next;
          }
        }
      }

      // 6. Safety check: ensure parcel fully contains footprint area (fallback to tight padded box if needed)
      const footArea = G.polygonArea(foot);
      if (poly.length < 3 || G.polygonArea(poly) < footArea * 0.95) {
        const pad = 1.0 * ms;
        poly = G.transformPolygon(
          [
            { x: -b.width * 0.5 - pad, y: -b.depth * 0.5 - pad },
            { x: b.width * 0.5 + pad, y: -b.depth * 0.5 - pad },
            { x: b.width * 0.5 + pad, y: b.depth * 0.5 + pad },
            { x: -b.width * 0.5 - pad, y: b.depth * 0.5 + pad }
          ],
          b.x,
          b.y,
          b.angle
        );
      }

      // 7. Identify the exact frontage edge index of `poly` facing the nearest road
      let frontageEdgeIndex = 0;
      let bestFrontScore = -Infinity;
      for (let e = 0; e < poly.length; e++) {
        const ea = poly[e];
        const eb = poly[(e + 1) % poly.length];
        const mid = { x: (ea.x + eb.x) * 0.5, y: (ea.y + eb.y) * 0.5 };
        const outDir = G.normalize(G.sub(mid, b));
        const align = G.dot(outDir, nearestRoadDir);
        if (align > bestFrontScore) {
          bestFrontScore = align;
          frontageEdgeIndex = e;
        }
      }

      const roundedPoly = poly.map((p) => ({
        x: Number(p.x.toFixed(2)),
        y: Number(p.y.toFixed(2))
      }));

      b.parcel = {
        polygon: roundedPoly,
        areaM2: Math.round(G.polygonArea(roundedPoly)),
        frontageDir: {
          x: Number(nearestRoadDir.x.toFixed(3)),
          y: Number(nearestRoadDir.y.toFixed(3))
        },
        frontageEdgeIndex,
        streetName: b.streetName
      };
    }
  }

  CityGen.sim = CityGen.sim || {};
  CityGen.sim.generateBuildings = generateBuildings;
})(globalThis.CityGen = globalThis.CityGen || {});
