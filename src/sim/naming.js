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

  CityGen.sim = CityGen.sim || {};
  CityGen.sim.getNamingPack = getNamingPack;
  CityGen.sim.generateSettlementName = generateSettlementName;
  CityGen.sim.nameStreets = nameStreets;
  CityGen.sim.nameBuilding = nameBuilding;
})(globalThis.CityGen = globalThis.CityGen || {});
