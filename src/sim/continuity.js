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

  const MEDIEVAL_TO_EARLY_MODERN_CULTURE = {
    feudal_west: 'renaissance_europe',
    byzantine: 'ottoman_imperial',
    islamic_caliphate: 'ottoman_imperial',
    norse_north: 'maritime_republic',
    eastern_frontier: 'renaissance_europe'
  };

  const EARLY_MODERN_TO_MEDIEVAL_CULTURE = {
    renaissance_europe: 'feudal_west',
    ottoman_imperial: 'byzantine',
    maritime_republic: 'feudal_west',
    colonial_frontier: 'feudal_west',
    edo_east: 'eastern_frontier'
  };

  const EARLY_MODERN_TO_INDUSTRIAL_CULTURE = {
    renaissance_europe: 'continental_belle_epoque',
    ottoman_imperial: 'imperial_eastern',
    maritime_republic: 'victorian_british',
    colonial_frontier: 'american_gilded',
    edo_east: 'meiji_modernizing'
  };

  const INDUSTRIAL_TO_EARLY_MODERN_CULTURE = {
    victorian_british: 'maritime_republic',
    continental_belle_epoque: 'renaissance_europe',
    american_gilded: 'colonial_frontier',
    imperial_eastern: 'ottoman_imperial',
    meiji_modernizing: 'edo_east'
  };

  const INDUSTRIAL_TO_MODERN_CULTURE = {
    victorian_british: 'european_historic',
    continental_belle_epoque: 'european_historic',
    american_gilded: 'north_american_metro',
    imperial_eastern: 'european_historic',
    meiji_modernizing: 'east_asian_megacity'
  };

  const MODERN_TO_INDUSTRIAL_CULTURE = {
    european_historic: 'continental_belle_epoque',
    north_american_metro: 'american_gilded',
    east_asian_megacity: 'meiji_modernizing',
    middle_eastern_gulf: 'imperial_eastern',
    latin_american_metro: 'american_gilded'
  };

  const ERA_SEQUENCE = ['classical', 'medieval', 'early_modern', 'industrial', 'modern'];

  const NEXT_ERA_MAP = {
    classical: 'medieval',
    medieval: 'early_modern',
    early_modern: 'industrial',
    industrial: 'modern'
  };

  function getNextEraId(eraId) {
    return NEXT_ERA_MAP[eraId] || null;
  }

  function getDefaultSuccessorCulture(fromEraId, fromCultureId, toEraId) {
    if (fromEraId === 'classical' && toEraId === 'medieval') {
      return CLASSICAL_TO_MEDIEVAL_CULTURE[fromCultureId] || 'feudal_west';
    }
    if (fromEraId === 'medieval' && toEraId === 'early_modern') {
      return MEDIEVAL_TO_EARLY_MODERN_CULTURE[fromCultureId] || 'renaissance_europe';
    }
    if (fromEraId === 'early_modern' && toEraId === 'industrial') {
      return EARLY_MODERN_TO_INDUSTRIAL_CULTURE[fromCultureId] || 'continental_belle_epoque';
    }
    if (fromEraId === 'industrial' && toEraId === 'modern') {
      return INDUSTRIAL_TO_MODERN_CULTURE[fromCultureId] || 'european_historic';
    }
    const list = CityGen.listCulturesForEra(toEraId);
    return (list[0] && list[0].id) || 'european_historic';
  }

  function getDefaultPredecessorCulture(toEraId, toCultureId, fromEraId) {
    if (fromEraId === 'classical' && toEraId === 'medieval') {
      return MEDIEVAL_TO_CLASSICAL_CULTURE[toCultureId] || 'roman';
    }
    if (fromEraId === 'medieval' && toEraId === 'early_modern') {
      return EARLY_MODERN_TO_MEDIEVAL_CULTURE[toCultureId] || 'feudal_west';
    }
    if (fromEraId === 'early_modern' && toEraId === 'industrial') {
      return INDUSTRIAL_TO_EARLY_MODERN_CULTURE[toCultureId] || 'renaissance_europe';
    }
    if (fromEraId === 'industrial' && toEraId === 'modern') {
      return MODERN_TO_INDUSTRIAL_CULTURE[toCultureId] || 'continental_belle_epoque';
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
    // Early Modern cities usually preserve established Medieval names (~65% unchanged)
    if (rng.chance(0.45)) return clean;
    if (targetCultureId === 'renaissance_europe') {
      return rng.pick([clean, `San ${root}`, `Castel ${root}`, `${root} Nuova`]);
    }
    if (targetCultureId === 'ottoman_imperial') {
      return rng.pick([clean, `Yeni ${root}`, `${root}hisar`, `${root}kale`]);
    }
    if (targetCultureId === 'maritime_republic') {
      return rng.pick([clean, `Nieuw ${root}`, `${root}dam`, `${root}haven`]);
    }
    if (targetCultureId === 'colonial_frontier') {
      return rng.pick([clean, `Port ${root}`, `New ${root}`, `Fort ${root}`]);
    }
    return clean;
  }

  /**
   * Compute a culture-invariant reference urban radius (meters) for terrain sizing.
   * Early eras (Classical/Medieval/Early Modern) keep the classic 155/ha baseline;
   * Industrial and Modern eras account for lower suburban sprawl densities so the map
   * has generous countryside headroom and full-length rail corridors.
   */
  function computeEraReferenceRadius(eraId, population) {
    const pop = Math.max(50, Number(population) || 3500);
    const classicR = Math.max(70, Math.sqrt(((pop / 155) * 10000) / Math.PI));
    if (eraId !== 'industrial' && eraId !== 'modern') {
      return classicR;
    }
    const era = CityGen.getEra(eraId);
    if (!era || !Array.isArray(era.settlementTiers) || era.settlementTiers.length === 0) {
      return classicR;
    }
    let tier = era.settlementTiers[era.settlementTiers.length - 1];
    for (const t of era.settlementTiers) {
      if (pop <= t.maxPop) {
        tier = t;
        break;
      }
    }
    // Use a culture-invariant 0.78 sprawl factor so switching cultures within the same era
    // preserves the exact same immutable terrain while preventing suburban overflow.
    const effDensity = Math.max(25, (tier.densityPerHa || 120) * 0.78);
    const eraR = Math.max(70, Math.sqrt(((pop / effDensity) * 10000) / Math.PI));
    return Math.max(classicR, eraR);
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
    // Reference radius keyed to era & targetPopulation (independent of culture) for stable immutable geography
    const popForTerrain = targetPop || manifest.summary.population;
    const refRadius = computeEraReferenceRadius(params.eraId || 'classical', popForTerrain);
    const peakUrbanRadius = Math.max(refRadius, Number(options.peakUrbanRadiusMeters) || refRadius);
    const terrain =
      options.terrain ||
      CityGen.sim.generateTerrain({
        seed: params.seed,
        terrainFeatures: manifest.meta.terrainFeatures,
        referenceRadiusMeters: refRadius,
        peakUrbanRadiusMeters: peakUrbanRadius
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

    // Tag surviving/repurposed buildings, landmarks, and bridges when evolving from earlier era foundations
    const repurposedNotes = [];
    if (options.repurposeCandidates && options.repurposeCandidates.length > 0) {
      for (const cand of options.repurposeCandidates) {
        if (cand.kind === 'building') {
          const match = buildingData.buildings.find((b) => cand.targetTypeIds.includes(b.typeId) && !b.repurposedFrom);
          if (match) {
            match.originEra = cand.originEra;
            match.status = cand.status || 'repurposed';
            match.repurposedFrom = cand.originalName;
            match.historicalNote = cand.note;
            match.history = typeof cand.buildHistory === 'function' ? cand.buildHistory(match.name, match.typeName) : cand.history || [];
            repurposedNotes.push({
              name: match.name,
              originalName: cand.originalName,
              buildingId: match.id,
              status: match.status,
              note: cand.note
            });
          }
        } else if (cand.kind === 'landmark') {
          const lm = layout.landmarks.find((l) => l.kind === cand.landmarkKind);
          if (lm) {
            lm.originEra = cand.originEra;
            lm.status = cand.status || 'repurposed';
            lm.repurposedFrom = cand.originalName;
            lm.historicalNote = cand.note;
            lm.history = typeof cand.buildHistory === 'function' ? cand.buildHistory(lm.name) : cand.history || [];
            repurposedNotes.push({
              name: lm.name,
              originalName: cand.originalName,
              landmarkId: lm.id,
              status: lm.status,
              note: cand.note
            });
          }
        } else if (cand.kind === 'bridge') {
          const br = (layout.bridges || [])[0];
          if (br) {
            br.originEra = cand.originEra;
            br.status = cand.status || 'surviving';
            br.repurposedFrom = cand.originalName;
            br.historicalNote = cand.note;
            br.history = typeof cand.buildHistory === 'function' ? cand.buildHistory(br.name) : cand.history || [];
          }
        }
      }
    }

    // Attach era chronicles to inherited Classical arterial roads
    if (options.historicSkeleton && Array.isArray(options.historicSkeleton.historicRoadSpines)) {
      const spines = options.historicSkeleton.historicRoadSpines;
      let sIdx = 0;
      for (const rd of layout.roads) {
        if (rd.originEra && rd.originEra !== manifest.meta.eraId && !rd.history && sIdx < spines.length) {
          const sp = spines[sIdx++];
          rd.repurposedFrom = sp.originalName;
          rd.history = [
            {
              era: sp.eraName || 'Classical Antiquity',
              event: `Laid out as ${sp.originalName}, one of the primary paved arteries of ${options.originalSettlementName || 'the ancient city'}.`
            },
            {
              era: 'Late Antiquity & Transition',
              event: `Even as neighboring blocks shifted and narrowed, the deep stone roadbed kept cart and caravan traffic flowing along this alignment.`
            },
            {
              era: manifest.meta.eraName || 'Medieval Era',
              event: `Now known as ${rd.name || sp.evolvedName}, surfaced in ${rd.details ? rd.details.surface.toLowerCase() : 'cobbles'} atop the surviving Classical foundation.`
            }
          ];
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

    const defaultGrowthMult =
      targetEraId === 'modern'
        ? rng.float(2.0, 3.6)
        : targetEraId === 'industrial'
          ? rng.float(1.75, 2.8)
          : targetEraId === 'early_modern'
            ? rng.float(1.35, 1.95)
            : rng.float(1.15, 1.55);
    const targetPop =
      config.targetPopulation !== undefined && config.targetPopulation !== null
        ? config.targetPopulation
        : Math.max(250, Math.round(baseScene.manifest.summary.population * defaultGrowthMult));

    const targetRole = config.targetRole || baseMeta.requestedRole || 'auto';
    const targetHeritage = config.targetHeritage || baseMeta.heritageId || 'auto';

    // 1. Carry forward any prior historic wall rings AND append the base era's curtain wall ring
    const historicWallRings = Array.isArray(baseScene.layout.historicWallRings)
      ? baseScene.layout.historicWallRings.map((r) => Object.assign({}, r, { polygon: r.polygon.map((p) => ({ x: p.x, y: p.y })) }))
      : [];
    const baseFort = baseScene.layout.fortifications;
    if (baseFort && baseFort.wallType !== 'none' && Array.isArray(baseFort.wallPolygon) && baseFort.wallPolygon.length >= 3) {
      historicWallRings.push({
        id: `hwall-${baseMeta.eraId}`,
        eraId: baseMeta.eraId,
        eraName: baseMeta.eraName || 'Earlier Era',
        label: `Former ${baseMeta.eraName ? baseMeta.eraName.split(' ')[0] : baseMeta.cultureShortName} Wall Ring`,
        wallType: baseFort.wallType,
        walledRadius: baseScene.layout.meta.walledRadius,
        polygon: baseFort.wallPolygon.map((p) => ({ x: p.x, y: p.y })),
        fate: ''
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

    // 3. Carry forward existing historic ruins & extract newly ruined/repurposed sites
    const baseEraLabel = baseMeta.eraName || 'Classical Antiquity';
    const targetEraObjPreview = CityGen.getEra(targetEraId);
    const targetEraLabel = (targetEraObjPreview && targetEraObjPreview.name) || 'Medieval Era';
    const baseCityLabel = (baseScene.buildingData && baseScene.buildingData.settlementName) || baseMeta.seed;
    const isMedToEarlyMod = baseMeta.eraId === 'medieval' && targetEraId === 'early_modern';
    const isEarlyModToInd = baseMeta.eraId === 'early_modern' && targetEraId === 'industrial';
    const isIndToMod = baseMeta.eraId === 'industrial' && targetEraId === 'modern';

    const historicRuins = Array.isArray(baseScene.layout.historicRuins)
      ? baseScene.layout.historicRuins.map((r) =>
          Object.assign({}, r, {
            point: { x: r.point.x, y: r.point.y },
            history: (Array.isArray(r.history) ? r.history : []).concat([
              {
                era: targetEraLabel,
                event: `Sketched by antiquarians and scholars as a romantic ruin embedded within the expanding ${targetEraLabel} city.`
              }
            ])
          })
        )
      : [];
    const repurposeCandidates = [];
    const baseBuildings = (baseScene.buildingData && baseScene.buildingData.buildings) || [];

    const mergePriorHistory = (priorItem, fallbackEraEvent, transitionEvent, newEraEvent) => {
      if (priorItem && Array.isArray(priorItem.history) && priorItem.history.length > 0) {
        return priorItem.history.concat([{ era: targetEraLabel, event: newEraEvent }]);
      }
      return [
        { era: baseEraLabel, event: fallbackEraEvent },
        { era: isMedToEarlyMod ? 'Renaissance Transformation' : 'Late Antiquity & Transition', event: transitionEvent },
        { era: targetEraLabel, event: newEraEvent }
      ];
    };

    const ruinRules = [
      {
        typeId: 'amphitheatre',
        ruinTitle: 'Ruined Classical Amphitheatre',
        desc: 'Weathered ashlar arcades and sunken arena floor dating from the Classical era; now partly quarried for stone and rumored to shelter smugglers after dark.',
        midEvent: 'Public spectacles ceased; outer tiers were gradually robbed for ashlar blocks while timber lean-tos and squatters moved into the vaulted arcades.'
      },
      {
        typeId: 'theatre',
        ruinTitle: 'Ruined Classical Theatre',
        desc: 'Stepped stone seating tiers half-overgrown with ivy and market stalls; locals still gather among its acoustic arches.',
        midEvent: 'Dramatic festivals ended; the proscenium wall collapsed while its curved stone cavea endured as a sheltered hollow and informal quarry.'
      },
      {
        typeId: 'aqueduct_cistern',
        ruinTitle: 'Ancient Aqueduct Arches & Cistern',
        desc: 'Broken Classical masonry arches and vaulted subterranean cisterns; sections still channel rainwater into neighborhood wells.',
        midEvent: 'Long-distance conduit maintenance lapsed during turbulent centuries, leaving weathered brick-and-stone arches and deep subterranean catch basins.'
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
          eraName: baseEraLabel,
          status: 'ruin',
          point: { x: found.x, y: found.y },
          radius: Math.max(12, Math.min(26, Math.round(found.boundRadius * 0.85))),
          shape: found.shape || 'oval',
          description: rule.desc,
          history: [
            { era: baseEraLabel, event: `Constructed as ${found.name} (${found.typeName}) in ${baseCityLabel}.` },
            { era: 'Late Antiquity & Transition', event: rule.midEvent },
            { era: targetEraLabel, event: `Stands today as ${rule.ruinTitle}—an unmistakable antique landmark and frequent rumor hub.` }
          ]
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
          eraName: baseEraLabel,
          status: 'ruin',
          point: { x: oldBath.x, y: oldBath.y },
          radius: Math.max(11, Math.min(20, Math.round(oldBath.boundRadius * 0.8))),
          shape: 'rect',
          description: 'Collapsed hypocaust vaults and mosaic paving stones from the ancient public baths.',
          history: [
            { era: baseEraLabel, event: `Built as ${oldBath.name}, heated by brick hypocaust furnaces and fed by civic conduits.` },
            { era: 'Late Antiquity & Transition', event: 'Water conduits failed and timber roofing collapsed, leaving half-buried brick vaults and mosaic floors.' },
            { era: targetEraLabel, event: 'Known to townsfolk as the Ruined Classical Thermae, partially overgrown and scavenged for dressed brick.' }
          ]
        });
      }
    }

    // Medieval Monastery -> Early Modern University Collegium or Ruined Cloister!
    if (isMedToEarlyMod) {
      const oldMonastery = baseBuildings.find((b) => b.typeId === 'monastery');
      if (oldMonastery) {
        repurposeCandidates.push({
          kind: 'building',
          targetTypeIds: ['university', 'monastery', 'school_rhetoric'],
          originEra: oldMonastery.originEra || baseMeta.eraId,
          status: 'repurposed',
          originalName: oldMonastery.name,
          note: `Cloister quad and scriptorium of the Medieval ${oldMonastery.name} converted into an Early Modern college and library.`,
          buildHistory: (newName) =>
            mergePriorHistory(
              oldMonastery,
              `Founded as ${oldMonastery.name}, a walled monastic cloister and manuscript scriptorium in ${baseCityLabel}.`,
              `During Renaissance reforms and urban expansion, the cloister buildings were secularized and endowed for academic teaching.`,
              `Operates today as ${newName}, with printing cabinets and lecture halls filling the old Gothic cloister arches.`
            )
        });
      }
      if (historicRuins.length < 2) {
        const oldKeep = baseBuildings.find((b) => b.typeId === 'barracks');
        if (oldKeep) {
          historicRuins.push({
            id: `ruin-${historicRuins.length}`,
            kind: 'ruin',
            typeId: 'barracks',
            name: 'Ruined Medieval Keep Tower',
            originalName: oldKeep.name,
            originEra: oldKeep.originEra || 'medieval',
            eraName: baseEraLabel,
            status: 'ruin',
            point: { x: oldKeep.x, y: oldKeep.y },
            radius: Math.max(11, Math.min(20, Math.round(oldKeep.boundRadius * 0.78))),
            shape: 'rect',
            description: 'Obsolete medieval stone donjon rendered defenseless by gunpowder artillery; its lower dungeon vaults remain intact.',
            history: [
              { era: baseEraLabel, event: `Raised as ${oldKeep.name} to dominate the medieval town walls.` },
              { era: 'Gunpowder & Artillery Era', event: `High vertical curtain towers proved vulnerable to bronze siege cannon; defense shifted to low outer star bastions.` },
              { era: targetEraLabel, event: `Stands half-dismantled as a historic landmark and occasional powder-store or debtors' cell.` }
            ]
          });
        }
      }
    }

    // Early Modern -> Industrial signature conversions (Foundry -> Steam Factory, Printing Press -> Daily Newspaper, Bourse -> Stock Exchange)
    if (isEarlyModToInd) {
      const oldFoundry = baseBuildings.find((b) => b.typeId === 'gunsmith_foundry');
      if (oldFoundry) {
        repurposeCandidates.push({
          kind: 'building',
          targetTypeIds: ['steam_factory', 'gunsmith_foundry'],
          originEra: oldFoundry.originEra || baseMeta.eraId,
          status: 'repurposed',
          originalName: oldFoundry.name,
          note: `Expanded from the Early Modern ${oldFoundry.name} into a multi-story steam-powered ironworks and mill.`,
          buildHistory: (newName) =>
            mergePriorHistory(
              oldFoundry,
              `Established as ${oldFoundry.name}, casting bronze ordnance and flintlocks in ${baseCityLabel}.`,
              `Coal-fired steam boilers, brick chimneys, and rail sidings transformed the old forge yard into an industrial manufactory.`,
              `Operates today as ${newName}, supplying engines, rails, and machinery across the rail network.`
            )
        });
      }
      const oldPress = baseBuildings.find((b) => b.typeId === 'printing_house');
      if (oldPress) {
        repurposeCandidates.push({
          kind: 'building',
          targetTypeIds: ['printing_house'],
          originEra: oldPress.originEra || baseMeta.eraId,
          status: 'surviving',
          originalName: oldPress.name,
          note: `Evolved from the Renaissance ${oldPress.name} into a steam-rotary daily newspaper press.`,
          buildHistory: (newName) =>
            mergePriorHistory(
              oldPress,
              `Founded as ${oldPress.name}, printing broadsheets, maps, and books on hand-pulled wooden presses.`,
              `Installed iron steam-rotary presses and telegraph wire feeds during the 19th-century media boom.`,
              `Publishes daily morning and evening editions as ${newName}.`
            )
        });
      }
    }

    // Industrial -> Modern adaptive-reuse & transit modernization conversions!
    if (isIndToMod) {
      const oldStation = baseBuildings.find((b) => b.typeId === 'rail_station');
      if (oldStation) {
        repurposeCandidates.push({
          kind: 'building',
          targetTypeIds: ['rail_station'],
          originEra: oldStation.originEra || baseMeta.eraId,
          status: 'surviving',
          originalName: oldStation.name,
          note: `Victorian iron-and-glass train shed of ${oldStation.name} restored and integrated with modern high-speed rail and metro platforms.`,
          buildHistory: (newName) =>
            mergePriorHistory(
              oldStation,
              `Opened as ${oldStation.name}, linking the 19th-century city to the national steam rail network.`,
              `Electrified in the mid-20th century with underground metro connections excavated beneath its historic concourse.`,
              `Operates today as ${newName}, a landmark transit hub pairing steel-and-glass concourses with restored 19th-century arches.`
            )
        });
      }
      const oldMill = baseBuildings.find((b) => b.typeId === 'steam_factory');
      if (oldMill) {
        repurposeCandidates.push({
          kind: 'building',
          targetTypeIds: ['museum_library', 'department_arcade', 'office_tower'],
          originEra: oldMill.originEra || baseMeta.eraId,
          status: 'repurposed',
          originalName: oldMill.name,
          note: `Adaptive-reuse heritage brick landmark converted from the 19th-century ${oldMill.name}.`,
          buildHistory: (newName) =>
            mergePriorHistory(
              oldMill,
              `Built as ${oldMill.name}, a red-brick steam factory driving the city's industrial boom.`,
              `Heavy manufacturing moved to outer logistics parks in the late 20th century, leaving the cavernous brick halls vacant before preservationists stepped in.`,
              `Reopened as ${newName}, showcasing exposed 19th-century brick walls, iron columns, and skylights.`
            )
        });
      }
    }

    // Repurposed & Surviving sacred, civic, military, infrastructure & noble sites
    const oldTemple = baseBuildings.find((b) => b.typeId === 'major_temple');
    if (oldTemple) {
      repurposeCandidates.push({
        kind: 'building',
        targetTypeIds: ['major_temple'],
        originEra: oldTemple.originEra || baseMeta.eraId,
        status: 'repurposed',
        originalName: oldTemple.name,
        note: isMedToEarlyMod
          ? `Baroque dome and grand facade added onto the older nave and crypt of ${oldTemple.name}.`
          : `Raised directly atop the dressed stone podium and subterranean crypt of the Classical ${oldTemple.name}.`,
        buildHistory: (newName) =>
          mergePriorHistory(
            oldTemple,
            `Dedicated as ${oldTemple.name}, principal sanctuary of ${baseCityLabel}.`,
            isMedToEarlyMod
              ? `Patron guilds and princes commissioned a sweeping Renaissance facade and dome over the older stone nave.`
              : `Ancient cult rites ended; the massive ashlar podium, marble columns, and vaulted cellar remained sacred ground.`,
            isMedToEarlyMod
              ? `Renovated and expanded as ${newName}, blending Renaissance marble ornament with the ancient crypt below.`
              : `Rebuilt and consecrated as ${newName}, reusing Classical stone columns in the interior and keeping the ancient crypt below.`
          )
      });
    }
    const oldCuria = baseBuildings.find((b) => b.typeId === 'curia' || b.typeId === 'basilica');
    if (oldCuria) {
      repurposeCandidates.push({
        kind: 'building',
        targetTypeIds: ['curia', 'basilica', 'customs_bourse'],
        originEra: oldCuria.originEra || baseMeta.eraId,
        status: 'repurposed',
        originalName: oldCuria.name,
        note: `Incorporates surviving masonry arcades and foundation vaults from ${oldCuria.name}.`,
        buildHistory: (newName) =>
          mergePriorHistory(
            oldCuria,
            `Served as the ${oldCuria.name} where magistrates and guild elders heard suits and registered civic charters.`,
            `Lower stone arcades and archive vaults weathered centuries of fire and repair while upper chambers were remodeled.`,
            `Adapted into ${newName}, retaining older stone ground arches and strongrooms beneath ${targetEraLabel} council chambers.`
          )
      });
    }
    const oldBarracks = baseBuildings.find((b) => b.typeId === 'barracks');
    if (oldBarracks) {
      repurposeCandidates.push({
        kind: 'building',
        targetTypeIds: ['barracks'],
        originEra: baseMeta.eraId,
        status: 'repurposed',
        originalName: oldBarracks.name,
        note: `Reinforced and crenellated atop the heavy masonry foundations and holding cells of ${oldBarracks.name}.`,
        buildHistory: (newName) => [
          { era: baseEraLabel, event: `Built as ${oldBarracks.name} to quarter the Classical garrison and guard civic approaches.` },
          { era: 'Late Antiquity & Transition', event: `Thick perimeter walls and subterranean holding cells were repeatedly fortified by successive local commanders.` },
          { era: targetEraLabel, event: `Expanded into ${newName}, with Medieval battlements raised directly over the older ashlar lower story.` }
        ]
      });
    }
    const oldBaths = baseBuildings.find((b) => b.typeId === 'public_baths');
    if (oldBaths) {
      repurposeCandidates.push({
        kind: 'building',
        targetTypeIds: ['public_baths'],
        originEra: baseMeta.eraId,
        status: 'surviving',
        originalName: oldBaths.name,
        note: `Continuous thermal bathhouse operating atop the vaulted hypocaust and cisterns of ${oldBaths.name}.`,
        buildHistory: (newName) => [
          { era: baseEraLabel, event: `Opened as ${oldBaths.name}, famed for its vaulted heated pools and marble paving.` },
          { era: 'Late Antiquity & Transition', event: `While outer exercise courts were sold off for houses, the central domed hot-rooms and cisterns remained in continuous use.` },
          { era: targetEraLabel, event: `Continues operating as ${newName}, one of the oldest continuously functioning buildings in the city.` }
        ]
      });
    }
    const oldGranary = baseBuildings.find((b) => b.typeId === 'granary' || b.typeId === 'docks_wharf' || b.typeId === 'lighthouse');
    if (oldGranary) {
      repurposeCandidates.push({
        kind: 'building',
        targetTypeIds: [oldGranary.typeId],
        originEra: baseMeta.eraId,
        status: 'surviving',
        originalName: oldGranary.name,
        note: `Heavy Classical masonry substructure of ${oldGranary.name} repaired and kept in active commercial service.`,
        buildHistory: (newName) => [
          { era: baseEraLabel, event: `Constructed as ${oldGranary.name} with buttressed stone foundations engineered for heavy bulk storage and maritime trade.` },
          { era: 'Late Antiquity & Transition', event: `Buttressed walls and deep stone footings resisted floods and fires far better than surrounding timber structures.` },
          { era: targetEraLabel, event: `Re-roofed and operated as ${newName}, still displaying weathered Classical mason marks along its lower courses.` }
        ]
      });
    }
    const oldDomus = baseBuildings.find((b) => b.typeId === 'domus');
    if (oldDomus) {
      repurposeCandidates.push({
        kind: 'building',
        targetTypeIds: ['domus'],
        originEra: baseMeta.eraId,
        status: 'repurposed',
        originalName: oldDomus.name,
        note: `Noble residence built over the mosaic cellar and courtyard cistern of ${oldDomus.name}.`,
        buildHistory: (newName) => [
          { era: baseEraLabel, event: `Originally ${oldDomus.name}, an affluent courtyard residence of ${baseCityLabel}.` },
          { era: 'Late Antiquity & Transition', event: `Subdivided and fortified into a stone family compound while the deep wine cellars and cistern endured intact.` },
          { era: targetEraLabel, event: `Rebuilt as ${newName}; servants still draw water from the Classical courtyard cistern and store casks over faded mosaics below.` }
        ]
      });
    }
    const oldCitadel = (baseScene.layout.landmarks || []).find((l) => l.kind === 'citadel');
    if (oldCitadel) {
      repurposeCandidates.push({
        kind: 'landmark',
        landmarkKind: 'citadel',
        originEra: baseMeta.eraId,
        status: 'repurposed',
        originalName: oldCitadel.name,
        note: `Medieval fortress masonry raised atop the ancient ${oldCitadel.name} hill fortifications.`,
        buildHistory: (newName) => [
          { era: baseEraLabel, event: `Fortified as ${oldCitadel.name}, commanding the highest defensive ground above ${baseCityLabel}.` },
          { era: 'Late Antiquity & Transition', event: `When lower suburbs shrank, townsfolk sheltered behind these summit walls and strengthened the gatehouse with spolia.` },
          { era: targetEraLabel, event: `Crowned today by ${newName}, whose curtain towers rise directly off the Classical bedrock terraces.` }
        ]
      });
    }
    const oldCivic = (baseScene.layout.landmarks || []).find((l) => l.kind === 'civic');
    if (oldCivic) {
      repurposeCandidates.push({
        kind: 'landmark',
        landmarkKind: 'civic',
        originEra: baseMeta.eraId,
        status: 'surviving',
        originalName: oldCivic.name,
        note: `Preserves the central open plaza footprint of the Classical ${oldCivic.name}, though Medieval booths encroach along its edges.`,
        buildHistory: (newName) => [
          { era: baseEraLabel, event: `Laid out as the paved ${oldCivic.name}, civic and commercial heart of ${baseCityLabel}.` },
          { era: 'Late Antiquity & Transition', event: `Colonnades gradually gave way to timber stalls and workshops, yet the open central gathering ground never vanished.` },
          { era: targetEraLabel, event: `Endures as ${newName}, where Medieval market days still unfold over worn Classical paving slabs.` }
        ]
      });
    }
    const oldBridge = (baseScene.layout.bridges || [])[0];
    if (oldBridge) {
      repurposeCandidates.push({
        kind: 'bridge',
        originEra: baseMeta.eraId,
        status: 'surviving',
        originalName: oldBridge.name,
        note: `Carries Medieval traffic across the river atop the heavy stone cutwater piers of the Classical ${oldBridge.name}.`,
        buildHistory: (newName) => [
          { era: baseEraLabel, event: `Spanned the river as ${oldBridge.name}, anchoring the primary regional road crossing.` },
          { era: 'Late Antiquity & Transition', event: `Upper arches were patched and timbered after floods, while the submerged Classical stone piers held firm.` },
          { era: targetEraLabel, event: `Maintained today as ${newName}, with Medieval parapets and toll posts resting on ancient ashlar piers.` }
        ]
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

    // 6. Generate the Evolved Snapshot reusing immutable terrain & geoLabels!
    // If the city has grown past the inherited map's headroom (e.g. manually advancing Classical -> Modern),
    // seamlessly expand worldRadius around the exact same siteRadius & noiseScale so the historic core stays fixed!
    const neededPeakR = computeEraReferenceRadius(targetEraId, targetPop);
    let evolvedTerrain = baseScene.terrain;
    if (evolvedTerrain && evolvedTerrain.meta.worldRadius < neededPeakR * 2.45) {
      evolvedTerrain = CityGen.sim.generateTerrain({
        seed: baseMeta.seed,
        terrainFeatures: baseMeta.terrainFeatures,
        referenceRadiusMeters: evolvedTerrain.meta.urbanRadius,
        peakUrbanRadiusMeters: Math.max(neededPeakR, evolvedTerrain.meta.peakUrbanRadius || evolvedTerrain.meta.urbanRadius)
      });
    }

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
        terrain: evolvedTerrain,
        geoLabels: baseScene.geoLabels,
        originalSettlementName,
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

    // 7. Determine Wall Ring Fate for the most recent historic ring
    let wallFate = `No prior curtain wall existed; ${targetEraLabel} fortifications are the first on this site.`;
    if (historicWallRings.length > 0) {
      const ring = historicWallRings[historicWallRings.length - 1];
      const newFort = evolvedScene.layout.fortifications;
      const newWalledR = evolvedScene.layout.meta.walledRadius;
      if (newFort.wallType === 'none') {
        ring.fate = isEarlyModToInd || isIndToMod
          ? `Absorbed into the modern street grid and municipal greenbelt parks as the metro expanded.`
          : `Dismantled ruins & robbed-out foundations marking the former ${ring.eraName} perimeter.`;
      } else if (newFort.wallType === 'metro_beltway') {
        ring.fate = `Encircled by the new orbital metro beltway while the historic ${ring.eraName} ring survives as an inner heritage boulevard.`;
      } else if (newFort.wallType === 'ring_boulevard' || newFort.wallType === 'detached_forts') {
        ring.fate = `Demolished in the 19th century and transformed into a grand tree-lined Ring Boulevard and public parks encircling the historic core.`;
      } else if (newWalledR > ring.walledRadius * 1.12) {
        ring.fate = isMedToEarlyMod
          ? `Superseded by outer trace italienne star bastions; the old ${ring.eraName} wall circuit now forms an inner ring boulevard.`
          : `Engulfed by ${targetEraLabel} growth — traces survive as an inner stone ring and street alignment inside the newer walls.`;
      } else {
        ring.fate = isMedToEarlyMod
          ? `Lowered, thickened with earthen ramparts, and refaced with angled artillery bastions atop the ${ring.eraName} curtain.`
          : `Rebuilt, thickened, and crenellated atop the surviving ${ring.eraName} ashlar wall circuit.`;
      }
      wallFate = ring.fate;
    }

    // 8. Build Accumulating Historical Continuity Chronicle
    const targetEraObj = CityGen.getEra(targetEraId);
    const targetCultureObj = CityGen.getCulture(targetCultureId);
    const popDelta = evolvedScene.manifest.summary.population - baseScene.manifest.summary.population;
    const popVerb =
      popDelta > baseScene.manifest.summary.population * 0.15
        ? `expanded to ${evolvedScene.manifest.summary.population.toLocaleString()} inhabitants`
        : popDelta < -baseScene.manifest.summary.population * 0.15
          ? `contracted to ${evolvedScene.manifest.summary.population.toLocaleString()} inhabitants`
          : `endured at roughly ${evolvedScene.manifest.summary.population.toLocaleString()} inhabitants`;

    const priorContinuity = baseScene.continuity || null;
    const eraChain = priorContinuity ? priorContinuity.eraChain.concat([targetEraId]) : [baseMeta.eraId, targetEraId];
    const foundingEraId = priorContinuity ? priorContinuity.foundingEraId : baseMeta.eraId;
    const foundingEraName = priorContinuity ? priorContinuity.foundingEraName : baseMeta.eraName || 'Classical Antiquity';
    const rootOriginalName = priorContinuity ? priorContinuity.originalSettlementName : originalSettlementName;

    const chronicle = priorContinuity
      ? priorContinuity.chronicle.filter((c) => c.era !== 'Enduring Foundations').slice()
      : [
          {
            era: baseMeta.eraName || 'Classical Antiquity',
            event: `Founded as ${originalSettlementName}, a ${baseMeta.cultureShortName} ${(baseScene.manifest.summary.tierLabel || 'settlement').toLowerCase()} of ${baseScene.manifest.summary.population.toLocaleString()} souls.`
          },
          {
            era: isMedToEarlyMod ? 'Renaissance & Gunpowder Transition' : 'Late Antiquity & Transition',
            event:
              historicRuins.length > 0
                ? `Earlier institutions shifted; ${historicRuins.map((r) => r.originalName).join(' and ')} became weathered landmarks while main street axes endured.`
                : `Civic institutions shifted across the centuries, preserving the old street axes and river crossings.`
          }
        ];

    chronicle.push({
      era: (targetEraObj && targetEraObj.name) || targetEraLabel,
      event: `${evolvedSettlementName} ${popVerb} under ${(targetCultureObj && targetCultureObj.shortName) || targetCultureId} rule. ${wallFate}`
    });

    if (evolvedScene._repurposedNotes && evolvedScene._repurposedNotes.length > 0) {
      chronicle.push({
        era: 'Enduring Foundations',
        event: evolvedScene._repurposedNotes.map((rn) => `${rn.name} built atop ${rn.originalName}`).join('; ') + '.'
      });
    }

    evolvedScene.continuity = {
      foundingEraId,
      foundingEraName,
      eraChain,
      originalSettlementName: rootOriginalName,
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
   *  - Automatically chains across ERA_SEQUENCE from foundingEraId -> target eraId
   *    (up to 4 eras: Classical -> Medieval -> Early Modern -> Industrial) on identical terrain!
   */
  function generateEraTimeline(params) {
    const eraId = params.eraId || 'classical';
    const foundingEraId = params.foundingEraId || eraId;
    const requestedPop = params.targetPopulation !== undefined ? params.targetPopulation : (params.population || 3500);

    const startIdx = ERA_SEQUENCE.indexOf(foundingEraId);
    const endIdx = ERA_SEQUENCE.indexOf(eraId);

    if (startIdx >= 0 && endIdx > startIdx) {
      const chain = ERA_SEQUENCE.slice(startIdx, endIdx + 1);
      const rng = CityGen.core.createRNG(params.seed).fork(`timeline:${chain.join('->')}:${params.cultureId}`);

      // Back-propagate predecessor cultures & realistic historical populations from target era to founding era
      const cultures = new Array(chain.length);
      const pops = new Array(chain.length);
      cultures[chain.length - 1] = params.cultureId;
      pops[chain.length - 1] = requestedPop;

      for (let i = chain.length - 2; i >= 0; i--) {
        cultures[i] =
          i === 0 && params.foundingCultureId
            ? params.foundingCultureId
            : getDefaultPredecessorCulture(chain[i + 1], cultures[i + 1], chain[i]);
        const shrink =
          chain[i + 1] === 'modern'
            ? rng.float(0.24, 0.48)
            : chain[i + 1] === 'industrial'
              ? rng.float(0.28, 0.52)
              : chain[i + 1] === 'early_modern'
                ? rng.float(0.45, 0.72)
                : rng.float(0.58, 0.86);
        const eraObj = CityGen.getEra(chain[i]);
        const maxEraPop = (eraObj && eraObj.populationBounds && eraObj.populationBounds.max) || 100000;
        pops[i] = Math.max(350, Math.min(Math.round(maxEraPop * 0.65), Math.round(pops[i + 1] * shrink)));
      }

      // Size immutable worldRadius to accommodate the largest era in the timeline (e.g. Modern sprawl)
      // while anchoring river/coast/acropolis to the founding era's site radius!
      let peakUrbanRadiusMeters = 70;
      for (let i = 0; i < chain.length; i++) {
        const r = computeEraReferenceRadius(chain[i], pops[i]);
        if (r > peakUrbanRadiusMeters) peakUrbanRadiusMeters = r;
      }

      const snapshots = [];
      let prevScene = generateCitySnapshot(
        {
          seed: params.seed,
          eraId: chain[0],
          cultureId: cultures[0],
          settlementAge: 'established',
          heritage: params.heritage || 'auto',
          targetPopulation: pops[0],
          terrainFeatures: params.terrainFeatures,
          role: params.role || 'auto'
        },
        {
          peakUrbanRadiusMeters
        }
      );
      snapshots.push(prevScene);

      for (let i = 1; i < chain.length; i++) {
        prevScene = evolveSettlementToEra({
          baseScene: prevScene,
          targetEraId: chain[i],
          targetCultureId: cultures[i],
          targetPopulation: pops[i],
          targetHeritage: params.heritage || 'auto',
          targetRole: params.role || 'auto'
        });
        snapshots.push(prevScene);
      }

      return {
        foundingEraId: chain[0],
        activeIndex: snapshots.length - 1,
        snapshots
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
   * Advance an existing timeline forward into the next historical era in-place
   * (Classical -> Medieval -> Early Modern).
   */
  function advanceTimelineToNextEra(timeline, overrides) {
    if (!timeline || !Array.isArray(timeline.snapshots) || timeline.snapshots.length === 0) {
      return timeline;
    }
    const latest = timeline.snapshots[timeline.snapshots.length - 1];
    const nextEraId = getNextEraId(latest.manifest.meta.eraId);
    if (!nextEraId || !CityGen.getEra(nextEraId)) {
      return timeline;
    }
    const ov = overrides || {};
    const nextScene = evolveSettlementToEra({
      baseScene: latest,
      targetEraId: nextEraId,
      targetCultureId: ov.cultureId || getDefaultSuccessorCulture(latest.manifest.meta.eraId, latest.manifest.meta.cultureId, nextEraId),
      targetPopulation: ov.population,
      targetHeritage: ov.heritage,
      targetRole: ov.role
    });
    return {
      foundingEraId: timeline.foundingEraId || latest.manifest.meta.eraId,
      activeIndex: timeline.snapshots.length,
      snapshots: timeline.snapshots.concat([nextScene])
    };
  }

  CityGen.sim = CityGen.sim || {};
  CityGen.sim.CLASSICAL_TO_MEDIEVAL_CULTURE = CLASSICAL_TO_MEDIEVAL_CULTURE;
  CityGen.sim.MEDIEVAL_TO_CLASSICAL_CULTURE = MEDIEVAL_TO_CLASSICAL_CULTURE;
  CityGen.sim.MEDIEVAL_TO_EARLY_MODERN_CULTURE = MEDIEVAL_TO_EARLY_MODERN_CULTURE;
  CityGen.sim.EARLY_MODERN_TO_MEDIEVAL_CULTURE = EARLY_MODERN_TO_MEDIEVAL_CULTURE;
  CityGen.sim.getNextEraId = getNextEraId;
  CityGen.sim.getDefaultSuccessorCulture = getDefaultSuccessorCulture;
  CityGen.sim.getDefaultPredecessorCulture = getDefaultPredecessorCulture;
  CityGen.sim.computeEraReferenceRadius = computeEraReferenceRadius;
  CityGen.sim.generateCitySnapshot = generateCitySnapshot;
  CityGen.sim.evolveSettlementToEra = evolveSettlementToEra;
  CityGen.sim.generateEraTimeline = generateEraTimeline;
  CityGen.sim.advanceTimelineToNextEra = advanceTimelineToNextEra;
})(globalThis.CityGen = globalThis.CityGen || {});
