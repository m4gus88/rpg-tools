/**
 * Headless Global Search & Filter Engine.
 * Zero DOM dependencies. Supports instant multi-word filtering across:
 *   - Buildings (name, type, classical name, category, street address, district, zone)
 *   - Streets (name, tier)
 *   - Districts (name, zone, wealth tier)
 *   - Landmarks, Gates & Bridges
 *   - Citizens / People (Phase 4 ready: highlights matching people's Home & Workplace buildings)
 */
(function (CityGen) {
  'use strict';

  function tokenize(query) {
    return String(query || '')
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
  }

  function matchesTokens(haystack, tokens) {
    if (tokens.length === 0) return true;
    const lower = String(haystack || '').toLowerCase();
    for (let i = 0; i < tokens.length; i++) {
      if (!lower.includes(tokens[i])) return false;
    }
    return true;
  }

  /**
   * Execute a search & filter query against the current city scene.
   * @param {object} scene  { manifest, layout, buildingData, populationData? }
   * @param {object} filter { query?: string, category?: string, districtId?: string, hideNonMatches?: boolean }
   */
  function searchCity(scene, filter) {
    const f = filter || {};
    const query = String(f.query || '').trim();
    const tokens = tokenize(query);
    const category = f.category || 'all';
    const districtId = f.districtId || 'all';
    const hideNonMatches = Boolean(f.hideNonMatches);

    const isActive = tokens.length > 0 || category !== 'all' || districtId !== 'all';

    const matchedBuildings = [];
    const matchedBuildingIds = new Set();
    const matchedStreets = [];
    const matchedStreetIds = new Set();
    const matchedDistricts = [];
    const matchedDistrictIds = new Set();
    const matchedLandmarks = [];
    const matchedGates = [];
    const matchedBridges = [];
    const matchedGeo = [];
    const matchedPeople = [];
    const matchedFactions = [];

    if (!isActive || !scene) {
      return {
        isActive: false,
        query,
        category,
        districtId,
        hideNonMatches,
        matchedBuildings,
        matchedBuildingIds,
        matchedStreets,
        matchedStreetIds,
        matchedDistricts,
        matchedDistrictIds,
        matchedLandmarks,
        matchedGates,
        matchedBridges,
        matchedGeo,
        matchedPeople,
        matchedFactions,
        totalMatches: 0
      };
    }

    const buildings = (scene.buildingData && scene.buildingData.buildings) || [];
    const layout = scene.layout || null;
    const people = (scene.populationData && scene.populationData.people) || [];
    const factions = (scene.factionData && scene.factionData.factions) || [];
    const gmOnly = category === 'gm_notes';

    const statusWords = (type, st) => {
      if (!st || st === 'active') return '';
      const meta = CityGen.overrides ? CityGen.overrides.getStatusMeta(type, st) : null;
      return `${st} ${meta ? meta.label : ''}`;
    };
    const hasGmFlag = (obj) => Boolean(obj && (obj.gmOverridden || (obj.gmNotes && obj.gmNotes.trim()) || (obj.gmStatus && obj.gmStatus !== 'active')));

    // 1. Filter Buildings
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (!gmOnly && category !== 'all' && category !== 'people' && category !== 'factions' && b.category !== category) continue;
      if (districtId !== 'all' && b.districtId !== districtId) continue;
      if (category === 'people' || category === 'factions') continue;
      if (gmOnly && !hasGmFlag(b)) continue;

      const haystack = `${b.name} ${b.typeName} ${b.classicalName} ${b.category} ${b.streetName} ${b.districtName} ${b.zone} ${statusWords('building', b.gmStatus)} ${b.gmNotes || ''}`;
      if (matchesTokens(haystack, tokens)) {
        matchedBuildings.push(b);
        matchedBuildingIds.add(b.id);
      }
    }

    // 2. Filter Citizens / People (Phase 4 ready!)
    if (people.length > 0 && (category === 'all' || category === 'people' || gmOnly)) {
      for (let i = 0; i < people.length; i++) {
        const p = people[i];
        if (districtId !== 'all' && p.districtId !== districtId) continue;
        if (gmOnly && !hasGmFlag(p)) continue;
        const extraKeywords =
          p.employmentStatus === 'underworld'
            ? 'criminal underworld thief outlaw smuggler'
            : p.employmentStatus === 'unemployed'
              ? 'unemployed destitute beggar jobless'
              : '';
        const haystack = `${p.name} ${p.cultureName || ''} ${p.cultureId || ''} ${p.religion || ''} ${p.occupation || ''} ${p.socialClass || ''} ${p.socialClassId || ''} ${p.employmentStatus || ''} ${extraKeywords} ${p.homeName || ''} ${p.workplaceName || ''} ${p.streetName || ''} ${p.districtName || ''} ${statusWords('person', p.gmStatus)} ${p.gmNotes || ''}`;
        if (matchesTokens(haystack, tokens)) {
          matchedPeople.push(p);
          if (p.homeBuildingId) matchedBuildingIds.add(p.homeBuildingId);
          if (p.workplaceBuildingId) matchedBuildingIds.add(p.workplaceBuildingId);
        }
      }
    }

    // 2.5 Filter Factions, Guilds, Cults & Gangs
    if (factions.length > 0 && (category === 'all' || category === 'factions' || gmOnly)) {
      for (let i = 0; i < factions.length; i++) {
        const fac = factions[i];
        if (districtId !== 'all' && fac.turfDistrictId !== districtId) continue;
        if (gmOnly && !hasGmFlag(fac)) continue;
        const typeHints =
          fac.type === 'underworld'
            ? 'gang crime criminal syndicate thieves smuggler underworld faction'
            : fac.type === 'guild'
              ? 'guild collegium trade craft syndicate faction'
              : fac.type === 'religious'
                ? 'cult religion priesthood temple faction'
                : fac.type === 'political'
                  ? 'political bloc council senate faction'
                  : 'military watch guard garrison faction';
        const haystack = `${fac.name} ${fac.type} ${fac.typeLabel} ${typeHints} ${fac.influence} ${fac.hqBuildingName || ''} ${fac.turfDistrictName || ''} ${fac.leaderName || ''} ${fac.agenda || ''} ${statusWords('faction', fac.gmStatus)} ${fac.gmNotes || ''}`;
        if (matchesTokens(haystack, tokens)) {
          matchedFactions.push(fac);
          if (fac.hqBuildingId) matchedBuildingIds.add(fac.hqBuildingId);
          for (const bid of fac.affiliatedBuildingIds || []) {
            matchedBuildingIds.add(bid);
          }
        }
      }
    }

    // 3. Filter Streets, Districts, Landmarks & Gates when text query is entered (or GM Notes filter is active!)
    if (layout && ((tokens.length > 0 && category === 'all') || gmOnly)) {
      for (const road of layout.roads) {
        if (!road.name && !gmOnly) continue;
        if (gmOnly && !hasGmFlag(road)) continue;
        if (matchesTokens(`${road.name || ''} ${road.tier} ${statusWords('road', road.gmStatus)} ${road.gmNotes || ''}`, tokens)) {
          matchedStreets.push(road);
          matchedStreetIds.add(road.id);
        }
      }

      for (const dist of layout.districts) {
        if (districtId !== 'all' && dist.id !== districtId) continue;
        if (gmOnly && !hasGmFlag(dist)) continue;
        if (matchesTokens(`${dist.name} ${dist.zone} ${dist.wealthTier} ${statusWords('district', dist.gmStatus)} ${dist.gmNotes || ''}`, tokens)) {
          matchedDistricts.push(dist);
          matchedDistrictIds.add(dist.id);
        }
      }

      for (const lm of layout.landmarks) {
        if (gmOnly && !hasGmFlag(lm)) continue;
        if (matchesTokens(`${lm.name} ${lm.subtitle || ''} ${lm.kind} ${statusWords('landmark', lm.gmStatus)} ${lm.gmNotes || ''}`, tokens)) {
          matchedLandmarks.push(lm);
        }
      }

      for (const gate of layout.fortifications.gates) {
        if (gmOnly && !hasGmFlag(gate)) continue;
        if (matchesTokens(`${gate.name} ${gate.neighborName || ''} gate ${statusWords('gate', gate.gmStatus)} ${gate.gmNotes || ''}`, tokens)) {
          matchedGates.push(gate);
        }
      }

      for (const br of layout.bridges || []) {
        if (gmOnly && !hasGmFlag(br)) continue;
        const surf = br.details ? br.details.structure : '';
        if (matchesTokens(`${br.name} bridge crossing pons gephyra briva ${surf} ${statusWords('bridge', br.gmStatus)} ${br.gmNotes || ''}`, tokens)) {
          matchedBridges.push(br);
        }
      }

      if (Array.isArray(scene.geoLabels)) {
        for (const gl of scene.geoLabels) {
          if (matchesTokens(`${gl.name} ${gl.feature}`, tokens)) {
            matchedGeo.push(gl);
          }
        }
      }
    } else if (layout && districtId !== 'all' && tokens.length === 0 && category === 'all') {
      const dist = layout.districts.find((d) => d.id === districtId);
      if (dist) {
        matchedDistricts.push(dist);
        matchedDistrictIds.add(dist.id);
      }
    }

    const totalMatches =
      matchedBuildings.length +
      matchedPeople.length +
      matchedFactions.length +
      matchedStreets.length +
      matchedDistricts.length +
      matchedLandmarks.length +
      matchedGates.length +
      matchedBridges.length +
      matchedGeo.length;

    return {
      isActive: true,
      query,
      category,
      districtId,
      hideNonMatches,
      matchedBuildings,
      matchedBuildingIds,
      matchedStreets,
      matchedStreetIds,
      matchedDistricts,
      matchedDistrictIds,
      matchedLandmarks,
      matchedGates,
      matchedBridges,
      matchedGeo,
      matchedPeople,
      matchedFactions,
      totalMatches
    };
  }

  CityGen.sim = CityGen.sim || {};
  CityGen.sim.searchCity = searchCity;
})(globalThis.CityGen = globalThis.CityGen || {});
