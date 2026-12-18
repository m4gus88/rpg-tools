/**
 * Headless Contextual Naming Engine (Phase 3).
 * Generates grounded settlement names, contextual street names (tied to gates,
 * terrain, landmarks, and dominant trades), and culturally flavored building names.
 * Zero DOM dependencies. Deterministic via CityGen.core.createRNG.
 */
(function (CityGen) {
  'use strict';

  function getNamingPack(eraId, cultureId) {
    const key = `${eraId}_${cultureId}`;
    return (
      (CityGen.data && CityGen.data.naming && CityGen.data.naming[key]) ||
      (CityGen.data && CityGen.data.naming && CityGen.data.naming.classical_roman) ||
      null
    );
  }

  /**
   * Generate a deterministic cultural settlement name.
   */
  function generateSettlementName(manifest) {
    const { seed, eraId, cultureId, terrainFeatures } = manifest.meta;
    const pack = getNamingPack(eraId, cultureId);
    const rng = CityGen.core.createRNG(seed).fork(`naming:settlement:${eraId}:${cultureId}`);
    if (!pack) return seed;

    const p = rng.pick(pack.settlementPrefixes);
    const s = rng.pick(pack.settlementSuffixes);
    const tSet = new Set(terrainFeatures || []);

    if (cultureId === 'roman') {
      if (tSet.has('seashore') && rng.chance(0.45)) return `${p} Maritima`;
      if (tSet.has('river') && rng.chance(0.35)) return `${p} Fluvia`;
      if (tSet.has('mountains') && rng.chance(0.35)) return `${p} Montana`;
      return `${p} ${s}`;
    }
    if (cultureId === 'egyptian') {
      return `${p}-${s}`;
    }
    // Compound Classical town name (Greek, Persian, Celtic)
    return `${p}${s.toLowerCase()}`;
  }

  /**
   * Assign contextual names to every road in layout.roads based on:
   *  - existing explicit labels (e.g. "Road to Korinthos", "Cardo Maximus")
   *  - proximity to gates, harbor, river, civic center, or citadel
   *  - dominant trade building lining that street
   */
  function nameStreets(layout, buildings, manifest, terrain) {
    const G = CityGen.core.geom;
    const { seed, eraId, cultureId } = manifest.meta;
    const pack = getNamingPack(eraId, cultureId);
    const rng = CityGen.core.createRNG(seed).fork(`naming:streets:${eraId}:${cultureId}`);

    const civic = terrain.anchors.civicCenter;
    const citadel = layout.landmarks.find((l) => l.kind === 'citadel');
    const harbor = terrain.anchors.harborCandidate;

    // Group placed specialized buildings by streetId to spot dominant trade streets
    const tradesByStreet = new Map();
    for (const b of buildings) {
      if (!b.streetId || b.isResidential) continue;
      let counts = tradesByStreet.get(b.streetId);
      if (!counts) {
        counts = Object.create(null);
        tradesByStreet.set(b.streetId, counts);
      }
      counts[b.typeId] = (counts[b.typeId] || 0) + 1;
    }

    const usedNames = new Set();
    const fallbackDescriptors = [
      'Old Wall', 'Cistern', 'Stone Well', 'Cypress', 'Olive', 'Highridge',
      'Millstone', 'Fountain', 'South Wind', 'Watchtower', 'Granary', 'Crossroads',
      'Sunlit', 'Terrace', 'Orchard', 'Market', 'Lower Gate', 'Upper Step'
    ];

    for (const road of layout.roads) {
      if (road.label && road.label.trim().length > 0) {
        road.name = road.label;
        usedNames.add(road.name);
        continue;
      }

      const pts = road.points;
      const mid = pts[Math.floor(pts.length * 0.5)];
      const start = pts[0];
      const end = pts[pts.length - 1];

      const types = (pack && pack.streetTypes && pack.streetTypes[road.tier]) || ['Street'];
      const prefixOrSuffix = rng.pick(types);

      let candidate = '';

      // 1. Check dominant trade lining this street
      const tradeMap = tradesByStreet.get(road.id);
      if (tradeMap && pack && pack.tradeStreets) {
        let bestTrade = null;
        let bestCnt = 0;
        for (const [tid, cnt] of Object.entries(tradeMap)) {
          if (pack.tradeStreets[tid] && cnt > bestCnt) {
            bestCnt = cnt;
            bestTrade = tid;
          }
        }
        if (bestTrade) {
          const tradeLabel = pack.tradeStreets[bestTrade];
          candidate = cultureId === 'roman' ? `${prefixOrSuffix} ${tradeLabel}` : `${tradeLabel} ${prefixOrSuffix}`;
        }
      }

      // 2. Check proximity to a Gatehouse
      if (!candidate && layout.fortifications.gates.length > 0) {
        for (const gate of layout.fortifications.gates) {
          if (G.dist(start, gate.point) < 42 || G.dist(end, gate.point) < 42) {
            candidate = `${gate.name} ${prefixOrSuffix === 'Via' ? 'Way' : prefixOrSuffix}`;
            break;
          }
        }
      }

      // 3. Check proximity to Harbor, River, Citadel, or Civic center
      if (!candidate && harbor && G.dist(mid, harbor.point) < 95) {
        candidate = cultureId === 'roman' ? 'Via Portus' : 'Harborfront Way';
      } else if (!candidate && terrain.river && terrain.distToRiver(mid.x, mid.y).dist < terrain.river.baseWidth * 1.8) {
        candidate = cultureId === 'roman' ? 'Via Riparia' : 'Riverbank Walk';
      } else if (!candidate && citadel && G.dist(mid, citadel.point) < 95) {
        candidate = `${citadel.name.charAt(0) + citadel.name.slice(1).toLowerCase()} Ascent`;
      } else if (!candidate && G.dist(mid, civic) < 85) {
        const centerLabel = (manifest.meta.layoutStyle && manifest.meta.layoutStyle.centerLabel) || 'Forum';
        const niceCenter = centerLabel.charAt(0) + centerLabel.slice(1).toLowerCase();
        candidate = `${niceCenter} ${prefixOrSuffix === 'Via' ? 'Lane' : prefixOrSuffix}`;
      }

      // 4. Contextual District / Surname / Landmark fallback
      if (!candidate || usedNames.has(candidate)) {
        const dist = layout.districts.find((d) => G.pointInPolygon(mid, d.polygon));
        const surname = pack ? rng.pick(pack.surnames) : 'Aurelius';
        const desc = rng.pick(fallbackDescriptors);

        const options = [
          cultureId === 'roman' ? `${prefixOrSuffix} ${surname}` : `${surname}'s ${prefixOrSuffix}`,
          `${desc} ${prefixOrSuffix === 'Via' || prefixOrSuffix === 'Vicus' ? 'Way' : prefixOrSuffix}`,
          dist ? `${dist.name.split(' ')[0]} ${prefixOrSuffix === 'Via' ? 'Lane' : prefixOrSuffix}` : `${desc} Lane`
        ];

        candidate = options.find((opt) => !usedNames.has(opt)) || `${desc} ${prefixOrSuffix}`;
      }

      // Guarantee unique street name within the city
      if (usedNames.has(candidate)) {
        const cardinal = mid.y < civic.y ? 'North' : 'South';
        const alt = `${cardinal} ${candidate}`;
        candidate = usedNames.has(alt) ? `${candidate} ${rng.int(2, 9)}` : alt;
      }

      usedNames.add(candidate);
      road.name = candidate;
    }

    // Back-propagate finalized street names onto placed buildings
    const roadMap = new Map(layout.roads.map((r) => [r.id, r.name]));
    for (const b of buildings) {
      if (b.streetId && roadMap.has(b.streetId)) {
        b.streetName = roadMap.get(b.streetId);
      }
    }
  }

  /**
   * Generate a grounded cultural name for an individual placed building.
   */
  function nameBuilding(building, manifest, districtZone, rng) {
    const pack = getNamingPack(manifest.meta.eraId, manifest.meta.cultureId);
    if (!pack) return building.typeName;

    const surname = rng.pick(pack.surnames);
    const id = building.typeId;

    // Residential buildings
    if (building.isResidential) {
      if (id === 'domus') {
        if (manifest.meta.cultureId === 'roman') return `Domus of Gens ${surname}`;
        if (manifest.meta.cultureId === 'greek') return `Oikos of ${surname}`;
        if (manifest.meta.cultureId === 'persian') return `Garden Compound of ${surname}`;
        if (manifest.meta.cultureId === 'egyptian') return `Villa of ${surname}`;
        return `Hall of Clan ${surname}`;
      }
      if (id === 'insula') {
        return manifest.meta.cultureId === 'roman'
          ? `Insula ${surname}`
          : `${surname} Tenement Block`;
      }
      return `${surname} Household`;
    }

    // Temples & Shrines
    if (id === 'major_temple' || id === 'neighborhood_shrine') {
      let pool = pack.deities.civic;
      if (districtZone === 'harbor') pool = pack.deities.water;
      else if (districtZone === 'artisan') pool = pack.deities.craft;
      else if (districtZone === 'acropolis' && rng.chance(0.4)) pool = pack.deities.war;
      const deity = rng.pick(pool);
      if (id === 'major_temple') {
        return manifest.meta.cultureId === 'persian'
          ? `Fire Temple of ${deity}`
          : manifest.meta.cultureId === 'celtic'
            ? `Sacred Grove of ${deity}`
            : `Temple of ${deity}`;
      }
      return `Shrine of ${deity}`;
    }

    // Inns, Cookshops, Caravanserais
    if (id === 'inn' || id === 'thermopolium' || id === 'caravanserai') {
      const adj = rng.pick(pack.innAdjectives);
      const noun = rng.pick(pack.innNouns);
      if (id === 'caravanserai') return `Caravanserai of the ${adj} ${noun}`;
      return `The ${adj} ${noun}`;
    }

    // Civic / Military / Infrastructure singletons & landmarks
    if (['forum', 'curia', 'basilica', 'macellum', 'theatre', 'amphitheatre', 'aqueduct_cistern', 'lighthouse', 'necropolis'].includes(id)) {
      return building.typeName;
    }

    if (id === 'public_baths') {
      return `Baths of ${surname}`;
    }
    if (id === 'watch_station') {
      return `${districtZone.charAt(0).toUpperCase() + districtZone.slice(1)} ${building.typeName}`;
    }
    if (id === 'granary') {
      return `${surname} ${building.typeName.split(' ')[0]} Storehouses`;
    }

    // Craft workshops, food shops, merchants
    const shortType = building.typeName.split('&')[0].trim();
    return `${surname}'s ${shortType}`;
  }

  /**
   * Generate deterministic culturally authentic names & clean world-space label anchors
   * for every geographic feature present in terrain.meta.features.
   */
  function generateGeographyLabels(terrain, manifest) {
    const G = CityGen.core.geom;
    const { seed, eraId, cultureId } = manifest.meta;
    const pack = getNamingPack(eraId, cultureId);
    const geoTable = (pack && pack.geo) || {};
    const rng = CityGen.core.createRNG(seed).fork(`naming:geo:${eraId}:${cultureId}`);

    const features = terrain.meta.features || [];
    const wr = terrain.meta.worldRadius;
    const urbanR = terrain.meta.urbanRadius;
    const civic = terrain.anchors.civicCenter;
    const size = terrain.grid.size;
    const cellWorld = terrain.grid.cellWorld;
    const elev = terrain.grid.elevation;
    const forestMask = terrain.grid.forestMask;
    const marshMask = terrain.grid.marshMask;

    const labels = [];

    function pickGeoName(featureId, fallback) {
      const pool = geoTable[featureId];
      return pool && pool.length ? rng.pick(pool) : fallback;
    }

    // Helper: average world position of cells matching a predicate
    function findRegionCentroid(predicate) {
      let sx = 0;
      let sy = 0;
      let count = 0;
      for (let j = 4; j < size - 4; j += 2) {
        const wy = -wr + j * cellWorld;
        for (let i = 4; i < size - 4; i += 2) {
          const wx = -wr + i * cellWorld;
          const idx = j * size + i;
          if (predicate(wx, wy, idx)) {
            sx += wx;
            sy += wy;
            count++;
          }
        }
      }
      if (count < 4) return null;
      return { x: sx / count, y: sy / count, count };
    }

    // 1. River label placed smoothly along an uncluttered outer stretch of the river
    if (features.includes('river') && terrain.river && terrain.river.points.length >= 6) {
      const pts = terrain.river.points;
      // Pick an upstream or downstream point well clear of the urban core
      let chosenIdx = Math.floor(pts.length * 0.22);
      if (G.dist(pts[chosenIdx], civic) < urbanR * 1.15) {
        chosenIdx = Math.floor(pts.length * 0.78);
      }
      chosenIdx = G.clamp(chosenIdx, 2, pts.length - 3);
      const a = pts[chosenIdx - 1];
      const b = pts[chosenIdx + 1];
      let angle = Math.atan2(b.y - a.y, b.x - a.x);
      if (angle > Math.PI * 0.5 || angle < -Math.PI * 0.5) angle += Math.PI;

      labels.push({
        id: 'geo-river',
        feature: 'river',
        name: pickGeoName('river', 'Great River'),
        x: Number(pts[chosenIdx].x.toFixed(1)),
        y: Number(pts[chosenIdx].y.toFixed(1)),
        angle: Number(angle.toFixed(3)),
        style: 'water'
      });
    }

    // 2. Seashore / Island Sea label over deep open water
    if (features.includes('seashore') || features.includes('island')) {
      const fKey = features.includes('seashore') ? 'seashore' : 'island';
      const seaPt = findRegionCentroid((wx, wy, idx) => {
        if (elev[idx] >= -7) return false;
        if (features.includes('island')) {
          const ang = Math.atan2(wy, wx);
          const diff = Math.abs(Math.atan2(Math.sin(ang - terrain.meta.seaAngle), Math.cos(ang - terrain.meta.seaAngle)));
          return diff < 0.85 && Math.hypot(wx, wy) > wr * 0.62;
        }
        return true;
      });
      if (seaPt) {
        labels.push({
          id: `geo-${fKey}`,
          feature: fKey,
          name: pickGeoName(fKey, 'Open Sea'),
          x: Number(seaPt.x.toFixed(1)),
          y: Number(seaPt.y.toFixed(1)),
          angle: 0,
          style: 'water'
        });
      }
    }

    // 3. Lake label over lake water basin (excluding sea side if seashore is also active)
    if (features.includes('lake')) {
      const seaDir = { x: Math.cos(terrain.meta.seaAngle), y: Math.sin(terrain.meta.seaAngle) };
      const lakePt = findRegionCentroid((wx, wy, idx) => {
        if (elev[idx] >= -1.5) return false;
        if (features.includes('seashore') || features.includes('island')) {
          // Lake lies away from deep sea direction
          const proj = wx * seaDir.x + wy * seaDir.y;
          return proj < urbanR * 0.45 && Math.hypot(wx, wy) < wr * 0.86;
        }
        return true;
      });
      if (lakePt) {
        labels.push({
          id: 'geo-lake',
          feature: 'lake',
          name: pickGeoName('lake', 'Highland Lake'),
          x: Number(lakePt.x.toFixed(1)),
          y: Number(lakePt.y.toFixed(1)),
          angle: 0,
          style: 'water'
        });
      }
    }

    // 4. Mountains label over high mountain massif
    if (features.includes('mountains')) {
      const mtnPt = findRegionCentroid((wx, wy, idx) => elev[idx] > 56 && G.dist({ x: wx, y: wy }, civic) > urbanR * 0.9);
      if (mtnPt) {
        labels.push({
          id: 'geo-mountains',
          feature: 'mountains',
          name: pickGeoName('mountains', 'High Mountains'),
          x: Number(mtnPt.x.toFixed(1)),
          y: Number(mtnPt.y.toFixed(1)),
          angle: 0,
          style: 'relief'
        });
      }
    }

    // 5. Hills label over hilly countryside outside the urban walls
    if (features.includes('hills')) {
      const hillPt = findRegionCentroid((wx, wy, idx) => {
        const d = G.dist({ x: wx, y: wy }, civic);
        return elev[idx] > 24 && elev[idx] < 54 && d > urbanR * 1.18 && d < wr * 0.85;
      });
      if (hillPt) {
        labels.push({
          id: 'geo-hills',
          feature: 'hills',
          name: pickGeoName('hills', 'Rolling Hills'),
          x: Number(hillPt.x.toFixed(1)),
          y: Number(hillPt.y.toFixed(1)),
          angle: 0,
          style: 'relief'
        });
      }
    }

    // 6. Forest label over woodland canopy
    if (features.includes('forest')) {
      const forestPt = findRegionCentroid((wx, wy, idx) => forestMask[idx] > 0.46 && elev[idx] > 3);
      if (forestPt) {
        labels.push({
          id: 'geo-forest',
          feature: 'forest',
          name: pickGeoName('forest', 'Ancient Woods'),
          x: Number(forestPt.x.toFixed(1)),
          y: Number(forestPt.y.toFixed(1)),
          angle: 0,
          style: 'forest'
        });
      }
    }

    // 7. Marsh label over wetland pockets
    if (features.includes('marsh')) {
      const marshPt = findRegionCentroid((wx, wy, idx) => marshMask[idx] > 0.46 && elev[idx] > 0.4);
      if (marshPt) {
        labels.push({
          id: 'geo-marsh',
          feature: 'marsh',
          name: pickGeoName('marsh', 'Reed Marshes'),
          x: Number(marshPt.x.toFixed(1)),
          y: Number(marshPt.y.toFixed(1)),
          angle: 0,
          style: 'marsh'
        });
      }
    }

    // 8. Desert or Plains countryside label on open flat dry terrain
    for (const biome of ['desert', 'plains']) {
      if (!features.includes(biome)) continue;
      const pt = findRegionCentroid((wx, wy, idx) => {
        const d = G.dist({ x: wx, y: wy }, civic);
        if (d < urbanR * 1.35 || d > wr * 0.84) return false;
        if (elev[idx] < 3 || elev[idx] > 34) return false;
        if (forestMask[idx] > 0.45 || marshMask[idx] > 0.45) return false;
        // Avoid stacking right on top of another already-placed geo label
        for (const existing of labels) {
          if (Math.hypot(wx - existing.x, wy - existing.y) < wr * 0.25) return false;
        }
        return true;
      });
      if (pt) {
        labels.push({
          id: `geo-${biome}`,
          feature: biome,
          name: pickGeoName(biome, biome === 'desert' ? 'Great Wastes' : 'Fertile Plains'),
          x: Number(pt.x.toFixed(1)),
          y: Number(pt.y.toFixed(1)),
          angle: 0,
          style: biome
        });
      }
    }

    return labels;
  }

  CityGen.sim = CityGen.sim || {};
  CityGen.sim.getNamingPack = getNamingPack;
  CityGen.sim.generateSettlementName = generateSettlementName;
  CityGen.sim.nameStreets = nameStreets;
  CityGen.sim.nameBuilding = nameBuilding;
  CityGen.sim.generateGeographyLabels = generateGeographyLabels;
})(globalThis.CityGen = globalThis.CityGen || {});
