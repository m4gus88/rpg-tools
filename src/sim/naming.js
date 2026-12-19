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
    if (cultureId === 'islamic_caliphate' || cultureId === 'colonial_frontier' || cultureId === 'middle_eastern_gulf' || cultureId === 'latin_american_metro') {
      if (p.endsWith('-') || p.endsWith(' ')) return `${p}${s}`;
      return `${p} ${s}`;
    }
    if (cultureId === 'renaissance_europe') {
      if (p === 'San' || p === 'Santa' || p === 'Porto' || p === 'Villa') return `${p} ${s.charAt(0).toUpperCase() + s.slice(1)}`;
      return `${p}${s.toLowerCase()}`;
    }
    if (cultureId === 'maritime_republic' || cultureId === 'ottoman_imperial' || cultureId === 'edo_east' || cultureId === 'victorian_british' || cultureId === 'continental_belle_epoque' || cultureId === 'american_gilded' || cultureId === 'imperial_eastern' || cultureId === 'meiji_modernizing' || cultureId === 'european_historic' || cultureId === 'north_american_metro' || cultureId === 'east_asian_megacity') {
      if (p.endsWith('-') || p.endsWith('\'')) return `${p}${s}`;
      return `${p}${s.toLowerCase()}`;
    }
    if (cultureId === 'feudal_west' || cultureId === 'norse_north' || cultureId === 'eastern_frontier') {
      if (cultureId === 'feudal_west' && tSet.has('river') && rng.chance(0.35)) return `${p}ford`;
      if (cultureId === 'norse_north' && (tSet.has('seashore') || tSet.has('island')) && rng.chance(0.35)) return `${p}vik`;
      return `${p}${s.toLowerCase()}`;
    }
    if (cultureId === 'byzantine') {
      return `${p}${s.toLowerCase()}`;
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
        if (manifest.meta.cultureId === 'greek' || manifest.meta.cultureId === 'byzantine') return `Oikos of ${surname}`;
        if (manifest.meta.cultureId === 'persian') return `Garden Compound of ${surname}`;
        if (manifest.meta.cultureId === 'egyptian') return `Villa of ${surname}`;
        if (manifest.meta.cultureId === 'feudal_west') return `House of ${surname}`;
        if (manifest.meta.cultureId === 'islamic_caliphate') return `Dar ${surname}`;
        if (manifest.meta.cultureId === 'norse_north') return `${surname}'s Longhouse`;
        if (manifest.meta.cultureId === 'eastern_frontier') return `Boyar Manor of ${surname}`;
        if (manifest.meta.cultureId === 'renaissance_europe') return `Palazzo ${surname}`;
        if (manifest.meta.cultureId === 'ottoman_imperial') return `${surname} Konak`;
        if (manifest.meta.cultureId === 'maritime_republic') return `Huis ${surname}`;
        if (manifest.meta.cultureId === 'colonial_frontier') return `${surname} Manor House`;
        if (manifest.meta.cultureId === 'edo_east') return `${surname} Yashiki`;
        if (manifest.meta.cultureId === 'victorian_british') return `${surname} House`;
        if (manifest.meta.cultureId === 'continental_belle_epoque') return `Hôtel ${surname}`;
        if (manifest.meta.cultureId === 'american_gilded') return `${surname} Brownstone`;
        if (manifest.meta.cultureId === 'imperial_eastern') return `${surname} Mansion`;
        if (manifest.meta.cultureId === 'meiji_modernizing') return `${surname} Brick Villa`;
        if (manifest.meta.cultureId === 'european_historic' || manifest.meta.cultureId === 'north_american_metro') return `${surname} Residence`;
        if (manifest.meta.cultureId === 'east_asian_megacity') return `${surname} Tower Residence`;
        if (manifest.meta.cultureId === 'middle_eastern_gulf') return `${surname} Villa`;
        if (manifest.meta.cultureId === 'latin_american_metro') return `Casa ${surname}`;
        return `Hall of Clan ${surname}`;
      }
      if (id === 'insula') {
        if (manifest.meta.cultureId === 'roman') return `Insula ${surname}`;
        if (manifest.meta.cultureId === 'feudal_west') return `${surname} Timber Tenement`;
        if (manifest.meta.cultureId === 'islamic_caliphate') return `${surname} Courtyard Quarters`;
        if (manifest.meta.cultureId === 'maritime_republic') return `${surname} Canal Rowhouses`;
        if (manifest.meta.cultureId === 'edo_east' || manifest.meta.cultureId === 'meiji_modernizing') return `${surname} Nagaya Row`;
        if (manifest.meta.cultureId === 'continental_belle_epoque') return `Immeuble ${surname}`;
        if (manifest.meta.cultureId === 'victorian_british') return `${surname} Terrace Row`;
        if (manifest.meta.cultureId === 'american_gilded') return `${surname} Tenements`;
        if (manifest.meta.eraId === 'modern') return `${surname} Apartments`;
        return `${surname} Tenement Block`;
      }
      return `${surname} Household`;
    }

    // Temples, Cathedrals, Mosques, Monasteries & Shrines
    if (id === 'major_temple' || id === 'neighborhood_shrine' || id === 'monastery') {
      let pool = pack.deities.civic;
      if (districtZone === 'harbor') pool = pack.deities.water;
      else if (districtZone === 'artisan') pool = pack.deities.craft;
      else if (districtZone === 'acropolis' && rng.chance(0.4)) pool = pack.deities.war;
      const deity = rng.pick(pool);
      const cid = manifest.meta.cultureId;
      if (id === 'monastery') {
        if (cid === 'islamic_caliphate' || cid === 'ottoman_imperial') return `Sufi Tekke of ${deity}`;
        if (cid === 'byzantine' || cid === 'eastern_frontier') return `Monastery of ${deity}`;
        if (cid === 'norse_north') return `Cloister of ${deity}`;
        if (cid === 'edo_east') return `Zen Cloister of ${deity}`;
        return `Abbey of ${deity}`;
      }
      if (id === 'major_temple') {
        if (cid === 'persian') return `Fire Temple of ${deity}`;
        if (cid === 'celtic') return `Sacred Grove of ${deity}`;
        if (
          cid === 'feudal_west' ||
          cid === 'renaissance_europe' ||
          cid === 'colonial_frontier' ||
          cid === 'victorian_british' ||
          cid === 'continental_belle_epoque' ||
          cid === 'american_gilded' ||
          cid === 'imperial_eastern' ||
          cid === 'european_historic' ||
          cid === 'north_american_metro' ||
          cid === 'latin_american_metro'
        ) {
          return `Cathedral of ${deity}`;
        }
        if (cid === 'maritime_republic') return `${deity} Cathedral`;
        if (cid === 'byzantine') return `Basilica of ${deity}`;
        if (cid === 'islamic_caliphate' || cid === 'ottoman_imperial' || cid === 'middle_eastern_gulf') return `Great Mosque of ${deity}`;
        if (cid === 'norse_north') return `Great Stave Church of ${deity}`;
        if (cid === 'eastern_frontier') return `Cathedral of ${deity}`;
        if (cid === 'edo_east' || cid === 'meiji_modernizing' || cid === 'east_asian_megacity') return `Grand Temple of ${deity}`;
        return `Temple of ${deity}`;
      }
      if (
        cid === 'feudal_west' ||
        cid === 'byzantine' ||
        cid === 'eastern_frontier' ||
        cid === 'norse_north' ||
        cid === 'renaissance_europe' ||
        cid === 'maritime_republic' ||
        cid === 'colonial_frontier' ||
        cid === 'victorian_british' ||
        cid === 'continental_belle_epoque' ||
        cid === 'american_gilded' ||
        cid === 'imperial_eastern' ||
        cid === 'european_historic' ||
        cid === 'north_american_metro' ||
        cid === 'latin_american_metro'
      ) {
        return manifest.meta.eraId === 'modern' ? `${deity} Church` : `Chapel of ${deity}`;
      }
      if (cid === 'islamic_caliphate' || cid === 'ottoman_imperial' || cid === 'middle_eastern_gulf') return `Mosque of ${deity}`;
      if (cid === 'edo_east' || cid === 'meiji_modernizing' || cid === 'east_asian_megacity') return `Shrine of ${deity}`;
      return `Shrine of ${deity}`;
    }

    // Early Modern signature civic/trade/hospitality institutions
    if (id === 'printing_house') {
      return manifest.meta.cultureId === 'edo_east'
        ? `${surname} Woodblock Print House`
        : `${surname} Press & Bookshop`;
    }
    if (id === 'coffeehouse') {
      const adj = rng.pick(pack.innAdjectives);
      const noun = rng.pick(pack.innNouns);
      if (manifest.meta.cultureId === 'edo_east') return `${adj} ${noun} Tea House`;
      if (manifest.meta.cultureId === 'ottoman_imperial') return `${surname}'s Kahvehane`;
      return `Café ${surname} (${adj} ${noun})`;
    }
    if (id === 'university') {
      const deity = rng.pick(pack.deities.civic);
      return `Collegium & University of ${deity}`;
    }
    if (id === 'customs_bourse') {
      return building.typeName;
    }
    if (id === 'gunsmith_foundry') {
      return `${surname} Foundry & Machine Works`;
    }
    if (id === 'rail_station') {
      const cid = manifest.meta.cultureId;
      if (cid === 'continental_belle_epoque') return `Gare ${surname}`;
      if (cid === 'imperial_eastern') return `${surname}sky Vokzal`;
      if (cid === 'meiji_modernizing') return `${surname} Station`;
      if (cid === 'american_gilded') return `Union Station (${surname} Line)`;
      return `${surname} Central Station`;
    }
    if (id === 'steam_factory') {
      return `${surname} & Sons Steam Mill`;
    }
    if (id === 'gasworks_power') {
      return `Municipal Gasworks (${districtZone.charAt(0).toUpperCase() + districtZone.slice(1)})`;
    }
    if (id === 'telegraph_post') {
      return `General Post & Telegraph (${districtZone.charAt(0).toUpperCase() + districtZone.slice(1)})`;
    }
    if (id === 'hospital') {
      const deity = rng.pick(pack.deities.civic);
      return `${deity} Charity Hospital`;
    }
    if (id === 'department_arcade') {
      return manifest.meta.cultureId === 'continental_belle_epoque'
        ? `Galeries ${surname}`
        : `${surname}'s Grand Emporium`;
    }
    if (id === 'office_tower') {
      return `${surname} Plaza Tower`;
    }
    if (id === 'police_fire_hq') {
      return `${districtZone.charAt(0).toUpperCase() + districtZone.slice(1)} Fire & Rescue Station`;
    }
    if (id === 'airport_heliport') {
      return `Regional Airport & Heliport Terminal`;
    }
    if (id === 'museum_library') {
      return `${surname} Civic Museum & Central Library`;
    }
    if (id === 'stadium_arena') {
      return `${surname} Metro Stadium`;
    }
    if (id === 'tech_industrial_park') {
      return `${surname} Tech & Logistics Park`;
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

  /**
   * Assign culturally grounded names and architectural details to every bridge in layout.bridges.
   */
  function nameBridges(layout, manifest, terrain) {
    if (!layout || !Array.isArray(layout.bridges) || layout.bridges.length === 0) return;
    const G = CityGen.core.geom;
    const { seed, eraId, cultureId, settlementAge } = manifest.meta;
    const pop = manifest.summary.population;
    const pack = getNamingPack(eraId, cultureId);
    const rng = CityGen.core.createRNG(seed).fork(`naming:bridges:${eraId}:${cultureId}`);

    const civic = terrain.anchors.civicCenter;
    const harbor = terrain.anchors.harborCandidate;
    const usedNames = new Set();

    const cultureBridgeTemplates = {
      roman: {
        prefix: 'Pons',
        old: 'Pons Vetustus',
        harbor: 'Pons Portus',
        market: 'Pons Mercatorum',
        timber: 'Pons Sublicius',
        structure: pop >= 2000 ? 'Multi-Arch Ashlar Stone Bridge with Cutwaters' : 'Timber-Decked Masonry Pier Bridge',
        toll: pop >= 3500 ? 'River-crossing cart toll & customs post' : 'Open civic crossing (watch patrols)'
      },
      greek: {
        prefix: 'Gephyra',
        old: 'Old Stone Bridge',
        harbor: 'Harbor Quay Bridge',
        market: 'Agora Crossing Bridge',
        timber: 'Timber Plank Bridge',
        structure: pop >= 2000 ? 'Dressed Limestone Arch & Corbel Bridge' : 'Stone Abutment & Cedar-Beam Bridge',
        toll: pop >= 3500 ? 'Agoranomos cart & amphora toll' : 'Free civic crossing'
      },
      persian: {
        prefix: 'Pol-e',
        old: 'Old Caravan Bridge',
        harbor: 'River Quay Bridge',
        market: 'Bazaar Arch Bridge',
        timber: 'Timber Caravan Crossing',
        structure: pop >= 2000 ? 'Fired-Brick Pointed-Arch Bridge' : 'Mudbrick-Pier & Timber Bridge',
        toll: pop >= 2500 ? 'Royal Road caravan tollhouse' : 'Local satrapal toll post'
      },
      egyptian: {
        prefix: 'Bridge of',
        old: 'Old Nile Causeway',
        harbor: 'Quay & Barge Bridge',
        market: 'Granary Crossing',
        timber: 'Pontoon & Timber Crossing',
        structure: pop >= 2000 ? 'Dressed Limestone Causeway & Timber Span' : 'Palm-Timber & Reed-Mat Pile Bridge',
        toll: pop >= 2500 ? 'Nomarch river-barge & grain toll' : 'Medjay river-watch checkpoint'
      },
      celtic: {
        prefix: 'Briva',
        old: 'Old Oak Bridge',
        harbor: 'Weir & Boat Bridge',
        market: 'Ford-Market Bridge',
        timber: 'Great Oak-Pile Bridge',
        structure: pop >= 3500 ? 'Heavy Oak-Pile Timber Bridge with Stone Abutments' : 'Mortised Oak-Pile & Turf-Deck Bridge',
        toll: pop >= 2000 ? 'Chieftain\'s livestock & wagon crossing toll' : 'Tribal watch crossing'
      },
      feudal_west: {
        prefix: 'Old',
        old: 'Old Stone Bridge',
        harbor: 'Quayside Bridge',
        market: 'Chapel & Market Bridge',
        timber: 'Timber Mill Bridge',
        structure: pop >= 2000 ? 'Pointed-Arch Stone Bridge with Bridge Chapel & Tollhouse' : 'Cut-Stone Piers with Heavy Oak Span',
        toll: pop >= 1500 ? 'Lord\'s pontage tollgate & bailiff\'s watch' : 'Borough crossing watch'
      },
      byzantine: {
        prefix: 'Gephyra',
        old: 'Old Imperial Bridge',
        harbor: 'Harbor Chain Bridge',
        market: 'Emporion Arch Bridge',
        timber: 'Timber Pier Bridge',
        structure: pop >= 2000 ? 'Brick-and-Ashlar Ribbed Arch Bridge' : 'Stone Pier & Cedar Span Bridge',
        toll: pop >= 2000 ? 'Imperial kommerkiarios customs gate' : 'Thematic watch post'
      },
      islamic_caliphate: {
        prefix: 'Qantara',
        old: 'Al-Qantara al-Qadima',
        harbor: 'Quay Arch Bridge',
        market: 'Suq River Bridge',
        timber: 'Bridge of Boats',
        structure: pop >= 2000 ? 'Pointed-Arch Dressed Stone Qantara with Cutwaters' : 'Brick-Arch & Timber Span Bridge',
        toll: pop >= 2000 ? 'Muhtasib customs & caravan crossing post' : 'Open civic river crossing'
      },
      norse_north: {
        prefix: 'Bryggja',
        old: 'Old Runestone Bridge',
        harbor: 'Longship Quay Bridge',
        market: 'Kaupang Market Bridge',
        timber: 'Great Pine-Timber Bridge',
        structure: pop >= 2500 ? 'Stone-Crib Pier & Heavy Oak Beam Bridge' : 'Heavy Pine-Pile Timber Bridge',
        toll: pop >= 1800 ? 'Jarl\'s wagon & trade-pack toll' : 'Open Thing-way crossing'
      },
      eastern_frontier: {
        prefix: 'Most',
        old: 'Old Kremlin Bridge',
        harbor: 'River Wharf Bridge',
        market: 'Torg Market Bridge',
        timber: 'Great Log-Pile Bridge',
        structure: pop >= 2500 ? 'Stone-Abutment & Heavy Timber Truss Bridge' : 'Log-Crib & Plank Timber Bridge',
        toll: pop >= 1800 ? 'Prince\'s bridge-toll & gatehouse watch' : 'Posad river crossing'
      },
      renaissance_europe: {
        prefix: 'Ponte',
        old: 'Ponte Vecchio',
        harbor: 'Admiralty Arch Bridge',
        market: 'Exchange Stone Bridge',
        timber: 'Timber Truss Bridge',
        structure: pop >= 3000 ? 'Elliptical Cut-Stone Arch Bridge with Shop Pavilions & Lamps' : 'Brick-and-Stone Multi-Arch Coaching Bridge',
        toll: pop >= 2500 ? 'Municipal excise booth & lantern watch' : 'Open civic carriageway bridge'
      },
      ottoman_imperial: {
        prefix: 'Kopru',
        old: 'Eski Stone Bridge',
        harbor: 'Arsenal Quay Bridge',
        market: 'Bazaar Arch Bridge',
        timber: 'Galley Pontoon Bridge',
        structure: pop >= 3000 ? 'High Pointed-Arch Cut-Stone Ottoman Bridge' : 'Stone Pier & Timber Deck Bridge',
        toll: pop >= 2500 ? 'Imperial customs & Subasi watch booth' : 'Open imperial crossing'
      },
      maritime_republic: {
        prefix: 'Brug',
        old: 'Oude Sluis Bridge',
        harbor: 'Admiralty Drawbridge',
        market: 'Beurs Canal Bridge',
        timber: 'Counterweighted Timber Drawbridge',
        structure: pop >= 2500 ? 'Brick-Arch Bridge with Central Timber Bascule Drawbridge' : 'Counterweighted White-Timber Dutch Drawbridge',
        toll: pop >= 2000 ? 'Canal lock-keeper & harbor tollhouse' : 'Open canal bridge'
      },
      colonial_frontier: {
        prefix: 'King\'s',
        old: 'Old Post Bridge',
        harbor: 'Customhouse Wharf Bridge',
        market: 'Market Crossing Bridge',
        timber: 'Great Timber Drawbridge',
        structure: pop >= 3500 ? 'Masonry Pier & Heavy Timber Coach Bridge' : 'Timber-Pile & Plank Drawbridge',
        toll: pop >= 2000 ? 'Governor\'s turnpike & coach tollhouse' : 'Open frontier river bridge'
      },
      edo_east: {
        prefix: 'Bashi',
        old: 'Nihonbashi Great Bridge',
        harbor: 'Domain Quay Bridge',
        market: 'Chonin Market Bridge',
        timber: 'Arched Cypress Timber Bridge',
        structure: 'Arched Keyaki & Cypress Timber Bridge with Bronze Giboshi Finials',
        toll: pop >= 2500 ? 'Shogunal noticeboard plaza & watch post' : 'Open town bridge'
      },
      victorian_british: {
        prefix: 'Iron',
        old: 'Old Victoria Bridge',
        harbor: 'Docklands Iron Bridge',
        market: 'Exchange Cast-Iron Bridge',
        timber: 'Iron-Truss Railway & Road Bridge',
        structure: 'Riveted Cast-Iron & Granite-Pier Arch Bridge with Gaslamps',
        toll: 'Open municipal carriageway with tramway rails'
      },
      continental_belle_epoque: {
        prefix: 'Pont',
        old: 'Pont Neuf',
        harbor: 'Pont du Port',
        market: 'Pont de la Bourse',
        timber: 'Pont Métallique',
        structure: 'Ornamental Cast-Iron & Cut-Stone Arch Bridge with Bronze Streetlamps',
        toll: 'Open boulevard carriageway & pedestrian promenade'
      },
      american_gilded: {
        prefix: 'Steel',
        old: 'Union Truss Bridge',
        harbor: 'Harbor Suspension Bridge',
        market: 'Broadway Steel Bridge',
        timber: 'Iron Pratt-Truss Bridge',
        structure: 'Riveted Steel Pratt-Truss / Suspension Bridge with Masonry Towers',
        toll: pop >= 25000 ? 'Streetcar & carriage toll kiosk' : 'Free municipal steel bridge'
      },
      imperial_eastern: {
        prefix: 'Most',
        old: 'Nikolayevsky Iron Bridge',
        harbor: 'Pristan Steel Bridge',
        market: 'Prospekt Stone Bridge',
        timber: 'Riveted Steel Truss Bridge',
        structure: 'Granite-Pier & Riveted Steel Arch Bridge with Imperial Lanterns',
        toll: 'Open imperial carriageway & police post'
      },
      meiji_modernizing: {
        prefix: 'Bashi',
        old: 'Shin-Bashi Iron Bridge',
        harbor: 'Minato Steel Bridge',
        market: 'Ginza Stone Bridge',
        timber: 'Iron-Truss Bridge',
        structure: 'Western-Engineered Iron Truss & Brick-Abutment Bridge',
        toll: 'Open rickshaw, tram & pedestrian crossing'
      },
      european_historic: {
        prefix: 'Pont',
        old: 'Old Town Heritage Bridge',
        harbor: 'Harbor Cable-Stayed Bridge',
        market: 'Central Tram & Road Bridge',
        timber: 'Pedestrian Footbridge',
        structure: 'Reinforced Concrete & Steel Arch Bridge with Tramway & Cycle Lanes',
        toll: 'Open municipal bridge'
      },
      north_american_metro: {
        prefix: 'Metro',
        old: 'Memorial Suspension Bridge',
        harbor: 'Bayfront Expressway Bridge',
        market: 'Downtown Steel Bridge',
        timber: 'Riverfront Viaduct',
        structure: 'Multi-Lane Steel Suspension / Box-Girder Concrete Highway Bridge',
        toll: pop >= 200000 ? 'Electronic expressway toll gantry' : 'Open municipal highway bridge'
      },
      east_asian_megacity: {
        prefix: 'Ohashi',
        old: 'Central Ohashi Bridge',
        harbor: 'Bayshore Cable-Stayed Bridge',
        market: 'Station Transit Bridge',
        timber: 'Expressway Viaduct',
        structure: 'Seismic-Engineered Cable-Stayed Steel & Concrete Highway/Rail Bridge',
        toll: 'Automated ETC expressway toll'
      },
      middle_eastern_gulf: {
        prefix: 'Al-Jisr',
        old: 'Old Corniche Bridge',
        harbor: 'Marina Cable-Stayed Bridge',
        market: 'Financial Bay Bridge',
        timber: 'Expressway Overpass',
        structure: 'Illuminated Modern Cable-Stayed Concrete & Steel Bridge',
        toll: 'Automated Salik electronic gantry'
      },
      latin_american_metro: {
        prefix: 'Puente',
        old: 'Puente Histórico',
        harbor: 'Puente del Malecón',
        market: 'Puente Reforma',
        timber: 'Viaducto Central',
        structure: 'Reinforced Concrete Box-Girder & Cable-Stayed Urban Bridge',
        toll: 'Open municipal avenue crossing'
      }
    };

    const cfg = cultureBridgeTemplates[cultureId] || cultureBridgeTemplates.roman;
    const surnames = (pack && pack.surnames) || ['Aurelius', 'Valerius'];
    const deitiesRaw = (pack && pack.deities) || ['Neptune', 'Apollo'];
    const deities = Array.isArray(deitiesRaw) ? deitiesRaw : (deitiesRaw.civic || deitiesRaw.water || ['St. Nicholas']);

    // Sort bridges by distance to civic center so the central bridge gets the primary name
    const ordered = layout.bridges.slice().sort((a, b) => G.dist(a.center, civic) - G.dist(b.center, civic));

    for (let idx = 0; idx < ordered.length; idx++) {
      const br = ordered[idx];
      const spanMeters = Math.max(10, Math.round(G.dist(br.a, br.b)));
      const arches = cultureId === 'celtic' ? Math.max(2, Math.round(spanMeters / 8)) : Math.max(1, Math.min(9, Math.round(spanMeters / 11)));

      // Check if a regional highway or named gate sits close to this bridge
      let nearNeighbor = null;
      if (Array.isArray(layout.externalRoutes)) {
        for (const route of layout.externalRoutes) {
          if (route.type === 'sea_lane' || !route.neighbor) continue;
          for (const pt of route.points) {
            if (G.dist(pt, br.center) < Math.max(35, spanMeters * 0.8)) {
              nearNeighbor = route.neighbor.name;
              break;
            }
          }
          if (nearNeighbor) break;
        }
      }

      const candidates = [];
      if (harbor && G.dist(br.center, harbor.point) < 120) {
        candidates.push(cfg.harbor);
      }
      if (idx === 0) {
        if (settlementAge === 'ancient') candidates.push(cfg.old);
        const founder = rng.pick(surnames);
        candidates.push(
          cultureId === 'roman' ? `Pons ${founder}` : cultureId === 'persian' ? `Pol-e ${founder}` : `${founder}'s Bridge`
        );
        candidates.push(cfg.market);
      }
      if (nearNeighbor) {
        candidates.push(`${nearNeighbor} Road Bridge`);
        candidates.push(cultureId === 'roman' ? `Pons ${nearNeighbor}` : `${nearNeighbor} Crossing`);
      }
      const deity = rng.pick(deities);
      const sur2 = rng.pick(surnames);
      candidates.push(
        cultureId === 'roman'
          ? `Pons ${deity}`
          : cultureId === 'celtic'
            ? `Briva of ${deity}`
            : cultureId === 'greek'
              ? `Gephyra of ${deity}`
              : `Bridge of ${deity}`
      );
      candidates.push(
        cultureId === 'roman' ? `Pons ${sur2}` : cultureId === 'persian' ? `Pol-e ${sur2}` : `${sur2} Bridge`
      );
      candidates.push(cfg.old, cfg.timber, `North River Bridge`, `South River Bridge`);

      let chosen = candidates.find((c) => c && !usedNames.has(c)) || `${cfg.prefix} Crossing ${idx + 1}`;
      usedNames.add(chosen);
      br.name = chosen;

      br.details = {
        structure: cfg.structure,
        spanMeters,
        deckWidthMeters: Math.round(br.width),
        arches: cultureId === 'celtic' ? `${arches} oak-pile bays` : `${arches} masonry ${arches === 1 ? 'arch' : 'arches'}`,
        toll: cfg.toll,
        condition:
          settlementAge === 'ancient'
            ? 'Weathered foundations with generations of stone repairs'
            : settlementAge === 'young'
              ? 'Newly built and solidly timbered'
              : 'Well-maintained civic crossing'
      };
    }
  }

  CityGen.sim = CityGen.sim || {};
  CityGen.sim.getNamingPack = getNamingPack;
  CityGen.sim.generateSettlementName = generateSettlementName;
  CityGen.sim.nameStreets = nameStreets;
  CityGen.sim.nameBridges = nameBridges;
  CityGen.sim.nameBuilding = nameBuilding;
  CityGen.sim.generateGeographyLabels = generateGeographyLabels;
})(globalThis.CityGen = globalThis.CityGen || {});
