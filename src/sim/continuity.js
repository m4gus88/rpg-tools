/**
 * Headless Multi-Era Historical Continuity Engine (Phase 6A: Classical -> Medieval).
 * Zero DOM dependencies. Deterministic via CityGen.core.createRNG.
 *
 * Architectural separation per AGENTS.md & docs/DESIGN.md:
 *  1. Immutable Geography (`terrain`, `geoLabels`) is generated once and reused
 *     pixel-for-pixel across every era snapshot of the same settlement.
 *  2. Persistent Urban Skeleton (`historicWallRings`, `historicRoadSpines`,
 *     `historicRuins`, enduring landmarks, and ancestral family surnames) carries
 *     forward from earlier eras into successor eras.
 *  3. Era Snapshots hold each era's active demographics, regional trade, layout,
 *     buildings, population, factions, and continuity chronicle so the user can
 *     scrub seamlessly across time.
 */
(function (CityGen) {
  'use strict';

  const CLASSICAL_TO_MEDIEVAL_CULTURE = {
    roman: 'feudal_west',
    greek: 'byzantine',
    persian: 'islamic_caliphate',
    egyptian: 'islamic_caliphate',
    celtic: 'feudal_west'
  };

  const MEDIEVAL_TO_CLASSICAL_CULTURE = {
    feudal_west: 'roman',
    byzantine: 'greek',
    islamic_caliphate: 'persian',
    norse_north: 'celtic',
    eastern_frontier: 'greek'
  };

  function getDefaultSuccessorCulture(fromEraId, fromCultureId, toEraId) {
    if (fromEraId === 'classical' && toEraId === 'medieval') {
      return CLASSICAL_TO_MEDIEVAL_CULTURE[fromCultureId] || 'feudal_west';
    }
    const list = CityGen.listCulturesForEra(toEraId);
    return (list[0] && list[0].id) || 'feudal_west';
  }

  function getDefaultPredecessorCulture(toEraId, toCultureId, fromEraId) {
    if (fromEraId === 'classical' && toEraId === 'medieval') {
      return MEDIEVAL_TO_CLASSICAL_CULTURE[toCultureId] || 'roman';
    }
    const list = CityGen.listCulturesForEra(fromEraId);
    return (list[0] && list[0].id) || 'roman';
  }

  /**
   * Organically evolve a settlement name from Classical antiquity into Medieval speech
   * while preserving recognizable historical roots.
   */
  function evolveSettlementName(classicalName, targetCultureId, rng) {
    const clean = String(classicalName || 'Antiqua').trim();
    const parts = clean.split(/[\s-]+/).filter(Boolean);
    const root = parts[0] || clean;

    if (rng.chance(0.45)) {
      return clean; // Preserved ancient name intact
    }

    if (targetCultureId === 'feudal_west') {
      const stripped = root.replace(/(um|ium|ia|us|is)$/i, '');
      const base = stripped.length >= 4 ? stripped : root;
      return rng.pick([
        `${base}burg`,
        `Castel ${root}`,
        `${base}ford`,
        `Old ${root}`,
        `${base}ton`
      ]);
    }
    if (targetCultureId === 'byzantine') {
      if (/polis$/i.test(clean)) return clean;
      return rng.pick([`${root}polis`, `Kastron ${root}`, `Nea ${root}`]);
    }
    if (targetCultureId === 'islamic_caliphate') {
      return rng.pick([`Al-${root}`, `Madinat ${root}`, `Qasr ${root}`]);
    }
    if (targetCultureId === 'norse_north') {
      const stripped = root.replace(/(um|ium|ia|us|on)$/i, '');
      const base = stripped.length >= 4 ? stripped : root;
      return rng.pick([`${base}borg`, `${base}vik`, `${base}heim`]);
    }
    if (targetCultureId === 'eastern_frontier') {
      const stripped = root.replace(/(um|ium|ia|us|is)$/i, '');
      const base = stripped.length >= 4 ? stripped : root;
      return rng.pick([`${base}grad`, `Stary ${root}`, `${base}sk`]);
    }
    return clean;
  }

  /**
   * Run the complete headless simulation stack for a single era snapshot.
   * Accepts an optional pre-built immutable `terrain` + `geoLabels`, plus optional
   * `historicSkeleton` and `inheritedSurnames` when evolving from an earlier era.
   */
  function generateCitySnapshot(params, opts) {
    const options = opts || {};
    const targetPop = params.targetPopulation !== undefined ? params.targetPopulation : params.population;
    const manifest = CityGen.sim.generateDemographics({
      seed: params.seed,
      eraId: params.eraId || 'classical',
      cultureId: params.cultureId,
      settlementAge: params.settlementAge || 'established',
      heritage: params.heritage || 'auto',
      targetPopulation: targetPop,
      terrainFeatures: params.terrainFeatures,
      role: params.role || 'auto'
    });

    const region = CityGen.sim.generateRegionalContext(manifest);

    // Reuse immutable terrain pixel-for-pixel if provided!
    // Reference radius keyed to targetPopulation (independent of culture/era) for stable immutable geography
    const refRadius = Math.max(70, Math.sqrt((((targetPop || manifest.summary.population) / 155) * 10000) / Math.PI));
    const terrain =
      options.terrain ||
      CityGen.sim.generateTerrain({
        seed: params.seed,
        terrainFeatures: manifest.meta.terrainFeatures,
        referenceRadiusMeters: refRadius
      });

    const layout = CityGen.sim.generateLayout({
      manifest,
      terrain,
      region,
      historicSkeleton: options.historicSkeleton || null
    });

    const buildingData = CityGen.sim.generateBuildings({
      manifest,
      terrain,
      layout
    });

    // If evolving from an earlier era, preserve or evolve the settlement name cleanly
    if (options.settlementNameOverride) {
      buildingData.settlementName = options.settlementNameOverride;
    }

    // Tag repurposed buildings/landmarks when evolving from earlier era foundations
    const repurposedNotes = [];
    if (options.repurposeCandidates && options.repurposeCandidates.length > 0) {
      for (const cand of options.repurposeCandidates) {
        if (cand.kind === 'building') {
          const match = buildingData.buildings.find((b) => cand.targetTypeIds.includes(b.typeId) && !b.repurposedFrom);
          if (match) {
            match.originEra = cand.originEra;
            match.repurposedFrom = cand.originalName;
            match.historicalNote = cand.note;
            repurposedNotes.push({
              name: match.name,
              originalName: cand.originalName,
              buildingId: match.id,
              note: cand.note
            });
          }
        } else if (cand.kind === 'landmark') {
          const lm = layout.landmarks.find((l) => l.kind === cand.landmarkKind);
          if (lm) {
            lm.originEra = cand.originEra;
            lm.repurposedFrom = cand.originalName;
            lm.historicalNote = cand.note;
            repurposedNotes.push({
              name: lm.name,
              originalName: cand.originalName,
              landmarkId: lm.id,
              note: cand.note
            });
          }
        }
      }
    }

    const populationData = CityGen.sim.generatePopulation({
      manifest,
      layout,
      region,
      buildingData,
      inheritedSurnames: options.inheritedSurnames || null
    });

    const factionData = CityGen.sim.generateFactions({
      manifest,
      layout,
      region,
      buildingData,
      populationData
    });

    const geoLabels =
      options.geoLabels ||
      (CityGen.sim.generateGeographyLabels
        ? CityGen.sim.generateGeographyLabels(terrain, manifest)
        : []);

    return {
      manifest,
      region,
      terrain,
      layout,
      buildingData,
      populationData,
      factionData,
      geoLabels,
      continuity: options.continuity || null,
      _repurposedNotes: repurposedNotes
    };
  }

  /**
   * Extract enduring skeleton artifacts (former wall ring, major road spines,
   * ruins of classical monuments, repurposed foundation targets, and notable family
   * surnames) from a base era snapshot and evolve the settlement into a later era.
   */
  function evolveSettlementToEra(config) {
    const baseScene = config.baseScene;
    const targetEraId = config.targetEraId || 'medieval';
    const baseMeta = baseScene.manifest.meta;
    const targetCultureId =
      config.targetCultureId || getDefaultSuccessorCulture(baseMeta.eraId, baseMeta.cultureId, targetEraId);

    const rng = CityGen.core
      .createRNG(baseMeta.seed)
      .fork(`continuity:${baseMeta.eraId}:${baseMeta.cultureId}->${targetEraId}:${targetCultureId}`);

    const targetPop =
      config.targetPopulation !== undefined && config.targetPopulation !== null
        ? config.targetPopulation
        : Math.max(250, Math.round(baseScene.manifest.summary.population * rng.float(1.15, 1.55)));

    const targetRole = config.targetRole || baseMeta.requestedRole || 'auto';
    const targetHeritage = config.targetHeritage || baseMeta.heritageId || 'auto';

    // 1. Extract Former Classical Wall Ring
    const historicWallRings = [];
    const baseFort = baseScene.layout.fortifications;
    if (baseFort && baseFort.wallType !== 'none' && Array.isArray(baseFort.wallPolygon) && baseFort.wallPolygon.length >= 3) {
      historicWallRings.push({
        id: `hwall-${baseMeta.eraId}`,
        eraId: baseMeta.eraId,
        eraName: baseMeta.eraName || 'Classical Antiquity',
        label: `Former ${baseMeta.cultureShortName || 'Classical'} Wall Ring`,
        wallType: baseFort.wallType,
        walledRadius: baseScene.layout.meta.walledRadius,
        polygon: baseFort.wallPolygon.map((p) => ({ x: p.x, y: p.y })),
        fate: '' // filled after evolved layout computes its own walledRadius
      });
    }

    // 2. Extract Major Classical Arterial Road Spines (top 2–3 longest named arterials)
    const historicRoadSpines = [];
    const baseArterials = (baseScene.layout.roads || [])
      .filter((r) => (r.tier === 'arterial' || r.tier === 'highway') && r.points && r.points.length >= 2)
      .slice()
      .sort((a, b) => ((b.details && b.details.lengthMeters) || 0) - ((a.details && a.details.lengthMeters) || 0));

    for (let i = 0; i < Math.min(3, baseArterials.length); i++) {
      const rd = baseArterials[i];
      const oldName = rd.name || rd.label || 'Ancient Way';
      const evolvedName =
        targetCultureId === 'feudal_west'
          ? `Old ${oldName.replace(/^Via /i, '')} Way`
          : targetCultureId === 'byzantine'
            ? oldName
            : `Old ${oldName}`;
      historicRoadSpines.push({
        id: `hspine-${i}`,
        originEra: baseMeta.eraId,
        eraName: baseMeta.eraName || 'Classical Antiquity',
        originalName: oldName,
        evolvedName,
        points: rd.points.map((p) => ({ x: p.x, y: p.y }))
      });
    }

    // 3. Extract Classical Monument Ruins & Repurposed Foundation Candidates
    const historicRuins = [];
    const repurposeCandidates = [];
    const baseBuildings = (baseScene.buildingData && baseScene.buildingData.buildings) || [];

    const ruinRules = [
      {
        typeId: 'amphitheatre',
        ruinTitle: 'Ruined Classical Amphitheatre',
        desc: 'Weathered ashlar arcades and sunken arena floor dating from the Classical era; now partly quarried for stone and rumored to shelter smugglers after dark.'
      },
      {
        typeId: 'theatre',
        ruinTitle: 'Ruined Classical Theatre',
        desc: 'Stepped stone seating tiers half-overgrown with ivy and market stalls; locals still gather among its acoustic arches.'
      },
      {
        typeId: 'aqueduct_cistern',
        ruinTitle: 'Ancient Aqueduct Arches & Cistern',
        desc: 'Broken Classical masonry arches and vaulted subterranean cisterns; sections still channel rainwater into neighborhood wells.'
      }
    ];

    for (const rule of ruinRules) {
      const found = baseBuildings.find((b) => b.typeId === rule.typeId);
      if (found) {
        historicRuins.push({
          id: `ruin-${historicRuins.length}`,
          kind: 'ruin',
          typeId: found.typeId,
          name: rule.ruinTitle,
          originalName: found.name,
          originEra: baseMeta.eraId,
          eraName: baseMeta.eraName || 'Classical Antiquity',
          status: 'ruin',
          point: { x: found.x, y: found.y },
          radius: Math.max(12, Math.min(26, Math.round(found.boundRadius * 0.85))),
          shape: found.shape || 'oval',
          description: rule.desc
        });
      }
    }

    // If Classical city had baths and none of the big ruins above appeared, add a ruined thermae vault
    if (historicRuins.length === 0) {
      const oldBath = baseBuildings.find((b) => b.typeId === 'public_baths');
      if (oldBath) {
        historicRuins.push({
          id: 'ruin-0',
          kind: 'ruin',
          typeId: 'public_baths',
          name: 'Ruined Classical Thermae',
          originalName: oldBath.name,
          originEra: baseMeta.eraId,
          eraName: baseMeta.eraName || 'Classical Antiquity',
          status: 'ruin',
          point: { x: oldBath.x, y: oldBath.y },
          radius: Math.max(11, Math.min(20, Math.round(oldBath.boundRadius * 0.8))),
          shape: 'rect',
          description: 'Collapsed hypocaust vaults and mosaic paving stones from the ancient public baths.'
        });
      }
    }

    // Repurposed sacred & civic sites
    const oldTemple = baseBuildings.find((b) => b.typeId === 'major_temple');
    if (oldTemple) {
      repurposeCandidates.push({
        kind: 'building',
        targetTypeIds: ['major_temple'],
        originEra: baseMeta.eraId,
        originalName: oldTemple.name,
        note: `Raised directly atop the dressed stone podium and subterranean crypt of the Classical ${oldTemple.name}.`
      });
    }
    const oldCuria = baseBuildings.find((b) => b.typeId === 'curia' || b.typeId === 'basilica');
    if (oldCuria) {
      repurposeCandidates.push({
        kind: 'building',
        targetTypeIds: ['curia', 'basilica'],
        originEra: baseMeta.eraId,
        originalName: oldCuria.name,
        note: `Incorporates surviving masonry arcades and foundation vaults from the Classical ${oldCuria.name}.`
      });
    }
    const oldCitadel = (baseScene.layout.landmarks || []).find((l) => l.kind === 'citadel');
    if (oldCitadel) {
      repurposeCandidates.push({
        kind: 'landmark',
        landmarkKind: 'citadel',
        originEra: baseMeta.eraId,
        originalName: oldCitadel.name,
        note: `Medieval fortress masonry raised atop the ancient ${oldCitadel.name} hill fortifications.`
      });
    }

    // 4. Extract Enduring Notable Family Surnames (top 5 distinct surnames)
    const inheritedSurnames = [];
    const baseNotables = (baseScene.populationData && baseScene.populationData.notables) || [];
    for (const n of baseNotables) {
      if (n.surname && !inheritedSurnames.includes(n.surname)) {
        inheritedSurnames.push(n.surname);
        if (inheritedSurnames.length >= 5) break;
      }
    }

    // 5. Evolve Settlement Name
    const originalSettlementName = (baseScene.buildingData && baseScene.buildingData.settlementName) || baseMeta.seed;
    const evolvedSettlementName = evolveSettlementName(originalSettlementName, targetCultureId, rng);

    // 6. Generate the Evolved Medieval Snapshot reusing immutable terrain & geoLabels!
    const evolvedScene = generateCitySnapshot(
      {
        seed: baseMeta.seed,
        eraId: targetEraId,
        cultureId: targetCultureId,
        settlementAge: 'ancient', // Multi-era evolved cities always carry ancient roots
        heritage: targetHeritage,
        population: targetPop,
        terrainFeatures: baseMeta.terrainFeatures,
        role: targetRole
      },
      {
        terrain: baseScene.terrain,
        geoLabels: baseScene.geoLabels,
        settlementNameOverride: evolvedSettlementName,
        historicSkeleton: {
          historicWallRings,
          historicRoadSpines,
          historicRuins
        },
        repurposeCandidates,
        inheritedSurnames
      }
    );

    // 7. Determine Wall Ring Fate by comparing Classical vs Medieval walled perimeters
    let wallFate = 'No Classical curtain wall existed; Medieval fortifications are the first on this site.';
    if (historicWallRings.length > 0) {
      const ring = historicWallRings[0];
      const newFort = evolvedScene.layout.fortifications;
      const newWalledR = evolvedScene.layout.meta.walledRadius;
      if (newFort.wallType === 'none') {
        ring.fate = 'Dismantled ruins & robbed-out foundations marking the ancient Classical perimeter.';
      } else if (newWalledR > ring.walledRadius * 1.12) {
        ring.fate = 'Engulfed by Medieval growth — traces survive as an inner stone ring and street alignment inside the newer walls.';
      } else {
        ring.fate = 'Rebuilt, thickened, and crenellated atop the surviving Classical ashlar wall circuit.';
      }
      wallFate = ring.fate;
    }

    // 8. Build Historical Continuity Chronicle
    const targetEraObj = CityGen.getEra(targetEraId);
    const targetCultureObj = CityGen.getCulture(targetCultureId);
    const popDelta = evolvedScene.manifest.summary.population - baseScene.manifest.summary.population;
    const popVerb =
      popDelta > baseScene.manifest.summary.population * 0.15
        ? `expanded to ${evolvedScene.manifest.summary.population.toLocaleString()} inhabitants`
        : popDelta < -baseScene.manifest.summary.population * 0.15
          ? `contracted to ${evolvedScene.manifest.summary.population.toLocaleString()} inhabitants`
          : `endured at roughly ${evolvedScene.manifest.summary.population.toLocaleString()} inhabitants`;

    const chronicle = [
      {
        era: baseMeta.eraName || 'Classical Antiquity',
        event: `Founded as ${originalSettlementName}, a ${baseMeta.cultureShortName} ${(baseScene.manifest.summary.tierLabel || 'settlement').toLowerCase()} of ${baseScene.manifest.summary.population.toLocaleString()} souls.`
      },
      {
        era: 'Late Antiquity & Transition',
        event:
          historicRuins.length > 0
            ? `Imperial institutions waned; the ${historicRuins.map((r) => r.originalName).join(' and ')} fell into ruin while the main street axes endured.`
            : `Civic institutions shifted across the centuries, preserving the old street axes and river crossings.`
      },
      {
        era: (targetEraObj && targetEraObj.name) || 'Medieval Era',
        event: `${evolvedSettlementName} ${popVerb} under ${(targetCultureObj && targetCultureObj.shortName) || targetCultureId} rule. ${wallFate}`
      }
    ];

    if (evolvedScene._repurposedNotes && evolvedScene._repurposedNotes.length > 0) {
      chronicle.push({
        era: 'Enduring Foundations',
        event: evolvedScene._repurposedNotes.map((rn) => `${rn.name} built atop ${rn.originalName}`).join('; ') + '.'
      });
    }

    evolvedScene.continuity = {
      foundingEraId: baseMeta.eraId,
      foundingEraName: baseMeta.eraName || 'Classical Antiquity',
      eraChain: [baseMeta.eraId, targetEraId],
      originalSettlementName,
      evolvedSettlementName,
      inheritedSurnames,
      wallFate,
      historicWallRingsCount: historicWallRings.length,
      historicRoadSpinesCount: historicRoadSpines.length,
      ruinsCount: historicRuins.length,
      repurposedSites: evolvedScene._repurposedNotes || [],
      chronicle
    };

    delete evolvedScene._repurposedNotes;
    return evolvedScene;
  }

  /**
   * Top-level Timeline Generator:
   *  - If eraId === 'medieval' and foundingEraId === 'classical', generates the
   *    Classical foundation first and evolves it forward to Medieval, returning both
   *    snapshots so the user can toggle back and forth across eras!
   *  - Otherwise generates a single-era snapshot.
   */
  function generateEraTimeline(params) {
    const eraId = params.eraId || 'classical';
    const foundingEraId = params.foundingEraId || eraId;

    if (eraId === 'medieval' && foundingEraId === 'classical') {
      const rng = CityGen.core.createRNG(params.seed).fork(`timeline:classical->medieval:${params.cultureId}`);
      const requestedPop = params.targetPopulation !== undefined ? params.targetPopulation : (params.population || 2500);
      const classicalCultureId =
        params.foundingCultureId || getDefaultPredecessorCulture('medieval', params.cultureId, 'classical');
      const classicalPop = Math.max(
        350,
        Math.min(40000, Math.round(requestedPop * rng.float(0.58, 0.86)))
      );

      const classicalScene = generateCitySnapshot({
        seed: params.seed,
        eraId: 'classical',
        cultureId: classicalCultureId,
        settlementAge: 'established',
        heritage: params.heritage || 'auto',
        targetPopulation: classicalPop,
        terrainFeatures: params.terrainFeatures,
        role: params.role || 'auto'
      });

      const medievalScene = evolveSettlementToEra({
        baseScene: classicalScene,
        targetEraId: 'medieval',
        targetCultureId: params.cultureId,
        targetPopulation: requestedPop,
        targetHeritage: params.heritage || 'auto',
        targetRole: params.role || 'auto'
      });

      return {
        foundingEraId: 'classical',
        activeIndex: 1,
        snapshots: [classicalScene, medievalScene]
      };
    }

    const single = generateCitySnapshot(params);
    return {
      foundingEraId: eraId,
      activeIndex: 0,
      snapshots: [single]
    };
  }

  /**
   * Advance an existing Classical timeline forward into the Medieval Era in-place.
   */
  function advanceTimelineToNextEra(timeline, overrides) {
    if (!timeline || !Array.isArray(timeline.snapshots) || timeline.snapshots.length === 0) {
      return timeline;
    }
    const latest = timeline.snapshots[timeline.snapshots.length - 1];
    if (latest.manifest.meta.eraId !== 'classical') {
      return timeline;
    }
    const ov = overrides || {};
    const nextScene = evolveSettlementToEra({
      baseScene: latest,
      targetEraId: 'medieval',
      targetCultureId: ov.cultureId || getDefaultSuccessorCulture('classical', latest.manifest.meta.cultureId, 'medieval'),
      targetPopulation: ov.population,
      targetHeritage: ov.heritage,
      targetRole: ov.role
    });
    return {
      foundingEraId: timeline.foundingEraId || 'classical',
      activeIndex: timeline.snapshots.length,
      snapshots: timeline.snapshots.concat([nextScene])
    };
  }

  CityGen.sim = CityGen.sim || {};
  CityGen.sim.CLASSICAL_TO_MEDIEVAL_CULTURE = CLASSICAL_TO_MEDIEVAL_CULTURE;
  CityGen.sim.MEDIEVAL_TO_CLASSICAL_CULTURE = MEDIEVAL_TO_CLASSICAL_CULTURE;
  CityGen.sim.getDefaultSuccessorCulture = getDefaultSuccessorCulture;
  CityGen.sim.getDefaultPredecessorCulture = getDefaultPredecessorCulture;
  CityGen.sim.generateCitySnapshot = generateCitySnapshot;
  CityGen.sim.evolveSettlementToEra = evolveSettlementToEra;
  CityGen.sim.generateEraTimeline = generateEraTimeline;
  CityGen.sim.advanceTimelineToNextEra = advanceTimelineToNextEra;
})(globalThis.CityGen = globalThis.CityGen || {});
