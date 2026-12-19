/**
 * Headless Layer 2 Simulation: Macro Demographics & Economic Manifest Engine.
 * Zero DOM dependencies. Deterministic via CityGen.core.createRNG.
 *
 * Converts (seed, eraId, cultureId, settlementAge, targetPopulation, terrainFeatures, role)
 * into a complete, internally reconciled City Census & Economic Manifest.
 */
(function (CityGen) {
  'use strict';

  const TERRAIN_CATALOG = [
    { id: 'plains', label: 'Plains' },
    { id: 'hills', label: 'Hills' },
    { id: 'mountains', label: 'Mountains' },
    { id: 'forest', label: 'Forest' },
    { id: 'desert', label: 'Desert' },
    { id: 'river', label: 'River' },
    { id: 'lake', label: 'Lake' },
    { id: 'seashore', label: 'Seashore' },
    { id: 'island', label: 'Island' },
    { id: 'marsh', label: 'Marsh' }
  ];

  const ROLE_CATALOG = [
    { id: 'auto', label: 'Auto (Infer from Terrain)' },
    { id: 'trade_hub', label: 'Trade Hub' },
    { id: 'port', label: 'Maritime Port' },
    { id: 'fortress', label: 'Fortress / Garrison' },
    { id: 'agricultural', label: 'Agricultural Center' },
    { id: 'mining', label: 'Mining & Quarry' },
    { id: 'religious', label: 'Religious Sanctuary' },
    { id: 'capital', label: 'Regional Capital' }
  ];

  const AGE_CATALOG = [
    {
      id: 'young',
      label: 'Newly Founded / Colony',
      yearRange: [15, 75],
      elderShift: -0.025,
      adultShift: 0.03,
      garrisonMult: 1.25,
      walledShareBoost: 0.08,
      buildingModifiers: {
        carpenter_mason: 1.25,
        major_temple: 0.72,
        neighborhood_shrine: 0.78,
        necropolis: 0.65
      },
      summary: 'Recent planned foundation with fresh defenses, younger settlers, and growing civic institutions.'
    },
    {
      id: 'established',
      label: 'Established (1–3 Centuries)',
      yearRange: [110, 360],
      elderShift: 0,
      adultShift: 0,
      garrisonMult: 1.0,
      walledShareBoost: 0,
      buildingModifiers: {},
      summary: 'Mature settlement with established guilds, temples, and organic suburbs outside its primary walls.'
    },
    {
      id: 'ancient',
      label: 'Ancient Roots (4+ Centuries)',
      yearRange: [450, 1250],
      elderShift: 0.015,
      adultShift: -0.01,
      garrisonMult: 0.95,
      walledShareBoost: -0.07,
      buildingModifiers: {
        major_temple: 1.32,
        neighborhood_shrine: 1.25,
        necropolis: 1.45,
        public_fountain: 1.15
      },
      summary: 'Venerable site layered atop earlier foundations, marked by revered shrines, sprawling necropoleis, and rebuilt walls.'
    }
  ];

  const HERITAGE_CATALOG = [
    { id: 'auto', label: 'Auto (Role & Scale)' },
    { id: 'homeland', label: 'Native Homeland (Homogeneous)' },
    { id: 'crossroads', label: 'Cosmopolitan Trade Crossroads' },
    { id: 'conquered', label: 'Conquered Province / Colony' }
  ];

  function resolveHeritageProfile(heritageId) {
    return HERITAGE_CATALOG.find((h) => h.id === heritageId) || HERITAGE_CATALOG[0];
  }

  function resolveAgeProfile(ageId) {
    return AGE_CATALOG.find((a) => a.id === ageId) || AGE_CATALOG[1];
  }

  /**
   * Infer a believable primary settlement role when user leaves role on "auto".
   */
  function inferRole(terrainSet, population, rng) {
    const has = (t) => terrainSet.has(t);

    if (population >= 25000) {
      if (has('seashore') || has('island')) return rng.chance(0.55) ? 'port' : 'capital';
      return 'capital';
    }
    if (has('seashore') || has('island')) {
      return population >= 800 ? 'port' : rng.chance(0.75) ? 'port' : 'agricultural';
    }
    if (has('mountains')) {
      if (has('river')) return rng.chance(0.5) ? 'fortress' : 'mining';
      return rng.chance(0.6) ? 'mining' : 'fortress';
    }
    if (has('desert')) {
      return 'trade_hub';
    }
    if (has('river') && population >= 1200) {
      return rng.chance(0.65) ? 'trade_hub' : 'agricultural';
    }
    if (has('hills') && population >= 1500) {
      return rng.chance(0.45) ? 'fortress' : rng.chance(0.5) ? 'religious' : 'trade_hub';
    }
    if (has('plains') && population < 2000) {
      return 'agricultural';
    }
    return population >= 3500 ? 'trade_hub' : 'agricultural';
  }

  /**
   * Compute multiplicative terrain, role, culture, and age modifier for a rule.
   */
  function computeModifier(rule, terrainSet, role, cultureMod, ageMod, cultureName, ageLabel) {
    let factor = 1.0;
    const reasons = [];

    if (rule.terrainModifiers) {
      for (const [terrainId, mult] of Object.entries(rule.terrainModifiers)) {
        if (terrainSet.has(terrainId) && mult !== 1) {
          factor *= mult;
          reasons.push(`${terrainId} ×${mult}`);
        }
      }
    }
    if (rule.roleModifiers && rule.roleModifiers[role] !== undefined && rule.roleModifiers[role] !== 1) {
      const mult = rule.roleModifiers[role];
      factor *= mult;
      reasons.push(`${role} ×${mult}`);
    }
    if (cultureMod !== undefined && cultureMod !== 1) {
      factor *= cultureMod;
      reasons.push(`${cultureName || 'culture'} ×${cultureMod}`);
    }
    if (ageMod !== undefined && ageMod !== 1) {
      factor *= ageMod;
      reasons.push(`${ageLabel || 'age'} ×${ageMod}`);
    }

    return { factor, reasons };
  }

  /**
   * Pick settlement tier from Era Profile based on actual population.
   */
  function resolveTier(era, culture, population) {
    let base = era.settlementTiers[era.settlementTiers.length - 1];
    for (const tier of era.settlementTiers) {
      if (population <= tier.maxPop) {
        base = tier;
        break;
      }
    }
    const label = (culture && culture.tierLabels && culture.tierLabels[base.id]) || base.label;
    return {
      id: base.id,
      label,
      densityPerHa: base.densityPerHa
    };
  }

  /**
   * Resolve fortification tier and estimate perimeter, gates, and watchtowers.
   */
  function resolveFortifications(era, culture, ageProfile, population, tier, terrainSet, role, rng) {
    const tiers = era.fortifications.tiers;
    let idx = tiers.findIndex((t) => population <= t.maxPop);
    if (idx === -1) idx = tiers.length - 1;

    const roleShift = (era.fortifications.roleTierShift && era.fortifications.roleTierShift[role]) || 0;
    const terrainShift = terrainSet.has('mountains') && population >= 700 ? 1 : 0;
    const finalIdx = Math.max(0, Math.min(tiers.length - 1, idx + roleShift + (roleShift === 0 ? terrainShift : 0)));
    const fortBase = tiers[finalIdx];
    const fortOverride =
      (culture && culture.fortificationOverrides && culture.fortificationOverrides[fortBase.id]) || null;

    const fortName = (fortOverride && fortOverride.name) || fortBase.name;
    const fortDesc = (fortOverride && fortOverride.description) || fortBase.description;

    // Estimate urban area in hectares (culture density multiplier handles Celtic oppida vs Roman insulae)
    const cultureDensity = (culture && culture.densityMultiplier) || 1.0;
    const densityVariance = rng.clampNormal(1.0, 0.08, 0.82, 1.18);
    const effectiveDensity = Math.max(30, tier.densityPerHa * cultureDensity * densityVariance);
    const urbanAreaHa = Math.max(1.2, population / effectiveDensity);

    // Walled core typically encloses ~70-92% of urban footprint (younger colonies are tighter inside walls)
    const baseWalledShare = population > 15000 ? 0.72 : population > 3000 ? 0.82 : 0.90;
    const walledShare = Math.max(0.58, Math.min(0.96, baseWalledShare + (ageProfile.walledShareBoost || 0)));
    const walledAreaM2 = urbanAreaHa * walledShare * 10000;
    const irregularity = rng.float(1.12, 1.24);
    const wallPerimeterMeters =
      fortBase.wallType === 'none' ? 0 : Math.round(2 * Math.sqrt(Math.PI * walledAreaM2) * irregularity);

    const gates =
      fortBase.wallType === 'none'
        ? 0
        : Math.max(2, fortBase.baseGates + (terrainSet.has('seashore') || terrainSet.has('river') ? 1 : 0));
    const towers =
      fortBase.wallType === 'none' || !fortBase.towerSpacingMeters
        ? 0
        : Math.max(gates * 2, Math.round(wallPerimeterMeters / fortBase.towerSpacingMeters));

    const hasAcropolis =
      fortBase.wallType === 'stone_wall_citadel' ||
      fortBase.wallType === 'double_wall_citadel' ||
      fortBase.wallType === 'star_fort' ||
      fortBase.wallType === 'double_star_fort' ||
      (role === 'fortress' && population >= 600) ||
      ((terrainSet.has('hills') || terrainSet.has('mountains')) && population >= (ageProfile.id === 'ancient' ? 1100 : 1800));

    return {
      tierId: fortBase.id,
      name: fortName,
      wallType: fortBase.wallType,
      description: fortDesc,
      urbanAreaHa: Number(urbanAreaHa.toFixed(1)),
      densityPerHa: Math.round(effectiveDensity),
      wallPerimeterMeters,
      gates,
      towers,
      hasAcropolis
    };
  }

  /**
   * Generate a complete, reconciled City Census & Economic Manifest.
   * @param {object} input
   * @param {string} input.seed
   * @param {string} input.eraId
   * @param {string} [input.cultureId]
   * @param {string} [input.settlementAge='established']
   * @param {string} [input.foundingEraId]
   * @param {number} input.targetPopulation
   * @param {string[]} input.terrainFeatures
   * @param {string} [input.role='auto']
   */
  function generateDemographics(input) {
    const eraId = input.eraId || 'classical';
    const era = CityGen.getEra(eraId);
    if (!era) {
      throw new Error(`Unknown eraId "${eraId}". Registered eras: ${CityGen.listEras().map((e) => e.id).join(', ')}`);
    }

    const eraCultures = CityGen.listCulturesForEra(era.id);
    const requestedCulture = input.cultureId ? CityGen.getCulture(input.cultureId) : null;
    const culture =
      (requestedCulture && requestedCulture.eras.includes(era.id) ? requestedCulture : eraCultures[0]) || null;

    const ageProfile = resolveAgeProfile(input.settlementAge || 'established');
    const heritageProfile = resolveHeritageProfile(input.heritage || 'auto');
    const foundingEraId =
      input.foundingEraId || (era.id === 'classical' && ageProfile.id === 'ancient' ? 'pre_classical' : era.id);

    const seed = String(input.seed || 'AURELIA-101').trim() || 'AURELIA-101';
    const popBounds = era.populationBounds || { min: 50, max: 250000, defaultPop: 3500 };
    const maxAllowedPop = Math.max(250000, popBounds.max || 250000);
    const targetPop = Math.max(50, Math.min(maxAllowedPop, Math.round(Number(input.targetPopulation) || popBounds.defaultPop || 3500)));
    const terrainFeatures = Array.isArray(input.terrainFeatures)
      ? Array.from(new Set(input.terrainFeatures.filter(Boolean)))
      : ['plains', 'river'];
    const terrainSet = new Set(terrainFeatures);

    const rootRng = CityGen.core.createRNG(seed);
    const scopeKey = `${era.id}:${culture ? culture.id : 'base'}:${ageProfile.id}`;
    const popRng = rootRng.fork(`demographics:${scopeKey}:pop`);
    const secRng = rootRng.fork(`demographics:${scopeKey}:security`);
    const bldRng = rootRng.fork(`demographics:${scopeKey}:buildings`);
    const fortRng = rootRng.fork(`demographics:${scopeKey}:fortifications`);

    // 1. Resolve role, actual population (±5% realistic variance), and age in years
    const requestedRole = input.role || 'auto';
    const effectiveRole = requestedRole === 'auto' ? inferRole(terrainSet, targetPop, popRng) : requestedRole;
    const popJitter = popRng.clampNormal(1.0, 0.035, 0.91, 1.09);
    const actualPopulation = Math.max(50, Math.round(targetPop * popJitter));
    const ageYears = popRng.int(ageProfile.yearRange[0], ageProfile.yearRange[1]);
    const tier = resolveTier(era, culture, actualPopulation);

    // 2. Age pyramid & Households
    const demo = era.demographics;
    const elderBase = demo.ageDistribution.elder + (ageProfile.elderShift || 0);
    const adultBase = demo.ageDistribution.adult + (ageProfile.adultShift || 0);
    const childBase = Math.max(0.24, 1 - adultBase - elderBase);

    const childRatio = popRng.clampNormal(childBase, 0.015, 0.24, 0.42);
    const elderRatio = popRng.clampNormal(elderBase, 0.01, 0.04, 0.16);
    const adultRatio = 1 - childRatio - elderRatio;

    const children = Math.round(actualPopulation * childRatio);
    const elders = Math.round(actualPopulation * elderRatio);
    const adults = actualPopulation - children - elders;

    const avgHouseholdSize = Number(
      popRng.clampNormal(
        demo.avgHouseholdSize,
        demo.householdSizeVariance || 0.3,
        demo.avgHouseholdSize - 0.8,
        demo.avgHouseholdSize + 0.8
      ).toFixed(2)
    );
    const householdCount = Math.max(10, Math.round(actualPopulation / avgHouseholdSize));

    // Total active workforce (reconciliation target)
    const lp = demo.laborParticipation;
    const totalWorkforce = Math.round(adults * lp.adult + elders * lp.elder + children * lp.child);

    // 3. Social classes (localized by culture & shifted subtly by city size/role)
    const classWeights = demo.socialClasses.map((sc) => {
      let w = sc.share;
      if (sc.id === 'patrician' && effectiveRole === 'capital') w *= 1.45;
      if (sc.id === 'equestrian' && (effectiveRole === 'trade_hub' || effectiveRole === 'port')) w *= 1.35;
      if (sc.id === 'artisan' && actualPopulation >= 3000) w *= 1.15;
      if (sc.id === 'plebeian' && actualPopulation < 600) w *= 1.25;
      const localizedLabel =
        (culture && culture.socialClassLabels && culture.socialClassLabels[sc.id]) || sc.label;
      return { id: sc.id, label: localizedLabel, weight: w };
    });
    const totalClassWeight = classWeights.reduce((acc, c) => acc + c.weight, 0);
    let assignedPop = 0;
    const socialClasses = classWeights.map((c, i) => {
      const share = c.weight / totalClassWeight;
      const count =
        i === classWeights.length - 1
          ? actualPopulation - assignedPop
          : Math.round(actualPopulation * share);
      assignedPop += count;
      return {
        id: c.id,
        label: c.label,
        count,
        share: Number(((count / actualPopulation) * 100).toFixed(1))
      };
    });

    // 4. Fortifications
    const fortifications = resolveFortifications(
      era,
      culture,
      ageProfile,
      actualPopulation,
      tier,
      terrainSet,
      effectiveRole,
      fortRng
    );

    // 5. Security & Garrison
    const watchRule = demo.security.watch;
    const watchTitle = (culture && culture.securityTitles && culture.securityTitles.watch) || watchRule.title;
    const watchMod = computeModifier(watchRule, terrainSet, effectiveRole);
    let watchCount = 0;
    if (actualPopulation >= watchRule.minPop) {
      const expected = (actualPopulation / watchRule.perCapita) * watchMod.factor;
      watchCount = Math.max(
        watchRule.minCount,
        Math.round(expected * secRng.clampNormal(1.0, 0.08, 0.82, 1.2))
      );
    }

    const garrisonRule = demo.security.garrison;
    const garrisonTitle =
      (culture && culture.securityTitles && culture.securityTitles.garrison) || garrisonRule.title;
    const garrisonMod = computeModifier(
      garrisonRule,
      terrainSet,
      effectiveRole,
      1,
      ageProfile.garrisonMult || 1,
      null,
      ageProfile.id
    );
    const effectiveGarrisonMinPop =
      effectiveRole === 'fortress'
        ? 350
        : effectiveRole === 'capital'
          ? 800
          : ageProfile.id === 'young'
            ? 1000
            : garrisonRule.minPop;
    let garrisonCount = 0;
    if (actualPopulation >= effectiveGarrisonMinPop) {
      const expected = (actualPopulation / garrisonRule.perCapita) * garrisonMod.factor;
      garrisonCount = Math.max(
        garrisonRule.minCount,
        Math.round(expected * secRng.clampNormal(1.0, 0.1, 0.78, 1.25))
      );
    }

    const totalSecurityPersonnel = watchCount + garrisonCount;

    // 6. Buildings & Economic Inventory (with Culture overrides & Age modifiers)
    const disabledSet = new Set((culture && culture.disabledBuildings) || []);
    const modifierLog = [];
    const buildings = [];
    let totalSpecializedBuildings = 0;
    let totalBuildingWorkers = 0;

    for (const def of era.buildings) {
      if (disabledSet.has(def.id)) continue;

      if (def.requiredTerrains && def.requiredTerrains.length > 0) {
        const matched = def.requiredTerrains.some((t) => terrainSet.has(t));
        if (!matched) continue;
      }

      const override = (culture && culture.buildingOverrides && culture.buildingOverrides[def.id]) || null;
      const bName = (override && override.name) || def.name;
      const bLocalName = (override && override.classicalName !== undefined) ? override.classicalName : (def.classicalName || '');

      const cultureMult = (culture && culture.buildingModifiers && culture.buildingModifiers[def.id]) || 1;
      const ageMult = (ageProfile.buildingModifiers && ageProfile.buildingModifiers[def.id]) || 1;

      const mod = computeModifier(
        def,
        terrainSet,
        effectiveRole,
        cultureMult,
        ageMult,
        culture ? culture.shortName.toLowerCase() : 'culture',
        ageProfile.id
      );

      const adjustedMinPop = Math.round((def.minPop || 0) / Math.max(0.75, Math.sqrt(mod.factor)));

      let count = 0;
      if (def.scaling === 'singleton') {
        if (actualPopulation >= adjustedMinPop) {
          count = 1;
          if (def.supportValue && def.maxCount > 1 && actualPopulation > def.supportValue) {
            const extra = Math.floor((actualPopulation * mod.factor) / def.supportValue);
            count = Math.min(def.maxCount, 1 + extra);
          }
        } else if (actualPopulation >= adjustedMinPop * 0.65) {
          const prob = ((actualPopulation - adjustedMinPop * 0.65) / (adjustedMinPop * 0.35)) * 0.45 * mod.factor;
          if (bldRng.chance(Math.min(0.6, prob))) count = 1;
        }
      } else {
        const expected = (actualPopulation / (def.supportValue || 1000)) * mod.factor;
        if (actualPopulation >= adjustedMinPop) {
          if (expected < 1.2) {
            count = Math.max(1, bldRng.poisson(expected));
          } else {
            const stdDev = Math.sqrt(expected) * 0.65;
            count = Math.max(1, Math.round(bldRng.clampNormal(expected, stdDev, expected * 0.65, expected * 1.38)));
          }
        } else if (actualPopulation >= adjustedMinPop * 0.55 && expected >= 0.25) {
          if (bldRng.chance(Math.min(0.5, expected * 0.5))) count = 1;
        }
      }

      if (def.maxCount && count > def.maxCount) {
        count = def.maxCount;
      }
      if (count <= 0) continue;

      const [minW, maxW] = def.workers || [1, 3];
      let workers = 0;
      for (let i = 0; i < count; i++) {
        workers += bldRng.int(minW, maxW);
      }

      buildings.push({
        id: def.id,
        name: bName,
        classicalName: bLocalName,
        category: def.category,
        count,
        workers,
        supportValue: def.supportValue || null,
        modifierFactor: Number(mod.factor.toFixed(2)),
        modifierReasons: mod.reasons,
        zones: def.zones || [],
        continuity: def.continuity || { endurance: 'low', ruinPotential: false }
      });

      totalSpecializedBuildings += count;
      totalBuildingWorkers += workers;

      if (mod.reasons.length > 0 && Math.abs(mod.factor - 1) >= 0.25) {
        modifierLog.push(`${bName}: ×${mod.factor.toFixed(2)} (${mod.reasons.join(', ')})`);
      }
    }

    // 7. Housing Stock Estimate (localized by culture)
    const housingRules = demo.housing;
    const housingLabels = (culture && culture.housingLabels) || {
      elite: 'Domus (Elite Townhouses)',
      dense: 'Insulae (Multi-family Tenements)',
      modest: 'Modest Cottages & Suburban Homes',
      mixedUse: 'Mixed-use Tabernae Households'
    };

    const mixedUseTabernae = buildings
      .filter(
        (b) =>
          ['food', 'craft', 'trade', 'hospitality'].includes(b.category) &&
          b.id !== 'amphitheatre' &&
          b.id !== 'theatre' &&
          b.id !== 'public_baths'
      )
      .reduce((acc, b) => acc + b.count, 0);

    const householdsInTabernae = Math.min(Math.round(householdCount * 0.35), Math.round(mixedUseTabernae * 0.85));
    const patricianClass = socialClasses.find((c) => c.id === 'patrician');
    const equestrianClass = socialClasses.find((c) => c.id === 'equestrian');
    const elitePop = (patricianClass ? patricianClass.count : 0) + (equestrianClass ? equestrianClass.count : 0);
    const domusCount = Math.max(1, Math.round(elitePop / (avgHouseholdSize * 1.45)));

    let remainingHouseholds = Math.max(0, householdCount - householdsInTabernae - domusCount);
    let insulaeCount = 0;
    let householdsInInsulae = 0;

    // Low-density cultures like Celtic Oppida use fewer multi-story blocks
    const denseFactor = culture && culture.densityMultiplier < 0.8 ? 0.35 : 1.0;
    if (actualPopulation >= housingRules.insulaMinPop && remainingHouseholds > 10) {
      const scaleT = Math.min(1, (actualPopulation - housingRules.insulaMinPop) / 18000);
      const insulaShare = (0.15 + scaleT * (housingRules.insulaShareAtLargePop - 0.15)) * denseFactor;
      householdsInInsulae = Math.round(remainingHouseholds * insulaShare);
      const perBlock = culture && culture.densityMultiplier < 0.8 ? 3 : housingRules.insulaHouseholdCapacity;
      insulaeCount = householdsInInsulae > 0 ? Math.max(1, Math.ceil(householdsInInsulae / perBlock)) : 0;
      remainingHouseholds = Math.max(0, remainingHouseholds - householdsInInsulae);
    }

    const cottageCount = remainingHouseholds;
    const totalResidentialStructures = domusCount + insulaeCount + cottageCount;
    const totalStructures = totalSpecializedBuildings + totalResidentialStructures;

    // 8. Macro Workforce Reconciliation
    const directAssignedJobs = totalBuildingWorkers + totalSecurityPersonnel;
    let remainingWorkforce = totalWorkforce - directAssignedJobs;
    const notes = [];

    if (remainingWorkforce < Math.round(totalWorkforce * 0.15)) {
      notes.push(
        'High specialist density for settlement size; many artisans and watchmen also work seasonal family plots.'
      );
      remainingWorkforce = Math.max(0, remainingWorkforce);
    }

    const hasWater =
      terrainSet.has('seashore') || terrainSet.has('island') || terrainSet.has('river') || terrainSet.has('lake');
    const hasExtractive = terrainSet.has('mountains') || terrainSet.has('hills') || terrainSet.has('forest');

    const sectorWeights = [
      {
        id: 'agriculture',
        label: 'Peri-urban Farming, Orchards & Herding',
        weight:
          (actualPopulation < 1500 ? 0.52 : actualPopulation < 8000 ? 0.36 : 0.22) *
          (terrainSet.has('plains') ? 1.35 : 1.0) *
          (terrainSet.has('desert') ? 0.55 : 1.0) *
          (effectiveRole === 'agricultural' ? 1.45 : 1.0)
      },
      {
        id: 'general_labor',
        label: 'Porters, Builders, Carters & Day Laborers',
        weight: 0.34 * (effectiveRole === 'trade_hub' || effectiveRole === 'capital' ? 1.25 : 1.0)
      },
      {
        id: 'domestic',
        label: 'Domestic Service & Household Staff',
        weight: 0.24 * (actualPopulation >= 5000 ? 1.2 : 0.85)
      },
      {
        id: 'maritime_crew',
        label: 'Sailors, Fishermen & Boatmen',
        weight: hasWater
          ? (terrainSet.has('seashore') || terrainSet.has('island') ? 0.24 : 0.12) *
            (effectiveRole === 'port' ? 1.65 : 1.0)
          : 0
      },
      {
        id: 'extractive_labor',
        label: 'Quarrymen, Miners & Woodcutters',
        weight: hasExtractive
          ? 0.14 * (effectiveRole === 'mining' ? 1.9 : 1.0) * (terrainSet.has('mountains') ? 1.3 : 1.0)
          : 0
      }
    ].filter((s) => s.weight > 0);

    const sectorWeightSum = sectorWeights.reduce((acc, s) => acc + s.weight, 0);
    let allocatedMacro = 0;
    const macroSectors = sectorWeights.map((s, idx) => {
      const count =
        idx === sectorWeights.length - 1
          ? Math.max(0, remainingWorkforce - allocatedMacro)
          : Math.round((remainingWorkforce * s.weight) / (sectorWeightSum || 1));
      allocatedMacro += count;
      return { id: s.id, label: s.label, workers: count };
    });

    const workforceBreakdown = [
      { id: 'specialized', label: 'Shops, Workshops, Civic & Temples', workers: totalBuildingWorkers },
      { id: 'security', label: 'Watch & Garrison Personnel', workers: totalSecurityPersonnel },
      ...macroSectors
    ];
    const workforceTotalReconciled = workforceBreakdown.reduce((acc, item) => acc + item.workers, 0);

    // Group buildings by category
    const buildingsByCategory = era.categories
      .map((cat) => {
        const items = buildings
          .filter((b) => b.category === cat.id)
          .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
        return {
          id: cat.id,
          label: cat.label,
          buildingCount: items.reduce((s, b) => s + b.count, 0),
          workerCount: items.reduce((s, b) => s + b.workers, 0),
          items
        };
      })
      .filter((g) => g.items.length > 0);

    const layoutStyle = (culture && culture.layoutStyle) || era.layoutStyle;

    return {
      meta: {
        seed,
        seedHash: rootRng.seedHash,
        eraId: era.id,
        eraName: era.name,
        periodLabel: era.periodLabel,
        cultureId: culture ? culture.id : 'base',
        cultureName: culture ? culture.name : era.name,
        cultureShortName: culture ? culture.shortName : era.shortName,
        cultureDescription: culture ? culture.description : era.description,
        layoutStyle,
        settlementAge: ageProfile.id,
        settlementAgeLabel: ageProfile.label,
        heritageId: heritageProfile.id,
        heritageLabel: heritageProfile.label,
        ageYears,
        ageSummary: ageProfile.summary,
        foundingEraId,
        requestedPopulation: targetPop,
        requestedRole,
        effectiveRole,
        terrainFeatures
      },
      summary: {
        population: actualPopulation,
        tierId: tier.id,
        tierLabel: tier.label,
        households: householdCount,
        avgHouseholdSize,
        ageGroups: { children, adults, elders },
        totalWorkforce,
        workforceTotalReconciled,
        totalStructures,
        totalSpecializedBuildings,
        totalResidentialStructures
      },
      socialClasses,
      fortifications,
      security: {
        watchTitle,
        watchCount,
        watchPerCapitaActual: watchCount > 0 ? Math.round(actualPopulation / watchCount) : 0,
        garrisonTitle,
        garrisonCount,
        totalSecurityPersonnel,
        securityRatio: totalSecurityPersonnel > 0 ? Math.round(actualPopulation / totalSecurityPersonnel) : 0
      },
      housing: {
        labels: housingLabels,
        domusCount,
        insulaeCount,
        householdsInInsulae,
        cottageCount,
        mixedUseTabernaeHouseholds: householdsInTabernae,
        totalHouseholdsHoused: domusCount + householdsInInsulae + cottageCount + householdsInTabernae
      },
      workforceBreakdown,
      buildings,
      buildingsByCategory,
      modifierLog: modifierLog.slice(0, 12),
      notes
    };
  }

  CityGen.sim = CityGen.sim || {};
  CityGen.sim.TERRAIN_CATALOG = TERRAIN_CATALOG;
  CityGen.sim.ROLE_CATALOG = ROLE_CATALOG;
  CityGen.sim.AGE_CATALOG = AGE_CATALOG;
  CityGen.sim.HERITAGE_CATALOG = HERITAGE_CATALOG;
  CityGen.sim.generateDemographics = generateDemographics;
})(globalThis.CityGen = globalThis.CityGen || {});
