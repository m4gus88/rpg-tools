/**
 * Headless Layer 2.5 Simulation: Regional Trade (Exports/Imports) & Neighbor Relations.
 * Zero DOM dependencies. Deterministic via CityGen.core.createRNG.
 *
 * Produces:
 *  - exports[] / imports[] grounded in terrain, role, culture, population, and buildings
 *  - neighbors[] with compass bearings, route types (land_road / river_route / sea_lane),
 *    travel times, cultural identity (including foreign trade/border partners), diplomatic
 *    stance, and goods exchanged — ready for Phase 2 external road & harbor lane anchoring.
 */
(function (CityGen) {
  'use strict';

  const COMPASS_POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

  function bearingToCompass(deg) {
    const norm = ((deg % 360) + 360) % 360;
    const idx = Math.round(norm / 45) % 8;
    return COMPASS_POINTS[idx];
  }

  function hasBuilding(manifest, id, minCount) {
    const b = manifest.buildings.find((item) => item.id === id);
    return Boolean(b && b.count >= (minCount || 1));
  }

  /**
   * Compute grounded Exports and Imports from settlement manifest & culture.
   */
  function computeTradeBalance(manifest, culture, rng) {
    const tSet = new Set(manifest.meta.terrainFeatures);
    const role = manifest.meta.effectiveRole;
    const pop = manifest.summary.population;
    const cId = manifest.meta.cultureId;

    const exportsMap = new Map();
    const importsMap = new Map();

    function addExport(good, strength, reason) {
      if (!exportsMap.has(good)) {
        exportsMap.set(good, { good, strength, reason });
      }
    }

    function addImport(good, strength, reason) {
      if (!importsMap.has(good) && !exportsMap.has(good)) {
        importsMap.set(good, { good, strength, reason });
      }
    }

    // --- EXPORTS (Driven by terrain, buildings, role, and culture) ---
    if ((tSet.has('plains') || (tSet.has('river') && cId === 'egyptian')) && (pop < 9000 || role === 'agricultural')) {
      addExport(
        'Grain & Flour',
        role === 'agricultural' || cId === 'egyptian' ? 'Major' : 'Moderate',
        'Fertile river/plains hinterland yields harvest surplus'
      );
    }

    if (hasBuilding(manifest, 'oil_wine_press', 2) && (tSet.has('hills') || tSet.has('plains'))) {
      const label = cId === 'celtic' ? 'Ale, Mead & Livestock' : 'Olive Oil & Wine';
      addExport(label, tSet.has('hills') ? 'Major' : 'Moderate', 'Surplus from regional groves, vineyards, and presses');
    }

    if (hasBuilding(manifest, 'fishmonger', 1) && (tSet.has('seashore') || tSet.has('island'))) {
      addExport(
        cId === 'roman' || cId === 'greek' ? 'Salted Fish & Garum' : 'Dried & Salted Fish',
        role === 'port' ? 'Major' : 'Moderate',
        'Coastal fisheries and curing works'
      );
    }

    if (hasBuilding(manifest, 'quarry_mine', 1)) {
      const oreLabel = role === 'mining' ? 'Silver, Iron Ore & Cut Stone' : 'Cut Stone & Raw Ore';
      addExport(oreLabel, role === 'mining' || tSet.has('mountains') ? 'Major' : 'Moderate', 'Nearby mountain/hill quarries and smelting yards');
    }

    if (hasBuilding(manifest, 'timber_yard', 1) && tSet.has('forest')) {
      addExport('Timber & Charcoal', 'Major', 'Forested hinterland supplies construction & shipbuilding lumber');
    }

    if (hasBuilding(manifest, 'salt_works', 1)) {
      addExport('Sea Salt & Preserved Provisions', tSet.has('marsh') ? 'Major' : 'Moderate', 'Evaporation pans and brine works');
    }

    if (hasBuilding(manifest, 'potter_kiln', 2) && (role === 'trade_hub' || role === 'port' || pop >= 2000)) {
      const potteryName = cId === 'greek' ? 'Painted Amphorae & Pottery' : 'Transport Amphorae & Pottery';
      addExport(potteryName, 'Moderate', 'Active kiln quarter supplying shipping containers');
    }

    if (hasBuilding(manifest, 'blacksmith', 2) && (cId === 'celtic' || role === 'mining' || role === 'fortress')) {
      addExport('Wrought Iron Tools & Arms', cId === 'celtic' ? 'Major' : 'Moderate', 'Skilled metalworking smithies and foundries');
    }

    if (hasBuilding(manifest, 'weaver_tailor', 3) && (cId === 'persian' || cId === 'egyptian' || pop >= 3500)) {
      const cloth =
        cId === 'egyptian'
          ? 'Fine Linen & Papyrus'
          : cId === 'persian'
            ? 'Woven Carpets & Dyed Textiles'
            : 'Woven Wool & Dyed Cloth';
      addExport(cloth, cId === 'persian' || cId === 'egyptian' ? 'Major' : 'Moderate', 'Concentrated weaving and dyeing workshops');
    }

    if (hasBuilding(manifest, 'glass_jeweler', 1) && pop >= 3000) {
      addExport('Glassware & Fine Metalwork', 'Moderate', 'Urban luxury artisans');
    }

    if (tSet.has('desert') && hasBuilding(manifest, 'caravanserai', 1)) {
      addExport('Spices, Incense & Caravan Goods', 'Major', 'Transshipment hub linking desert caravan tracks');
    }

    // Ensure at least 2 exports even for small/unusual terrain combos
    if (exportsMap.size < 2 && culture && Array.isArray(culture.signatureExports)) {
      for (const fallbackGood of rng.shuffle(culture.signatureExports)) {
        if (exportsMap.size >= 2) break;
        addExport(fallbackGood, 'Moderate', `Local ${culture.shortName} specialty craft`);
      }
    }

    // --- IMPORTS (Driven by real terrain & urban scale deficits) ---
    const grainDeficit =
      pop >= 5500 ||
      tSet.has('desert') ||
      tSet.has('island') ||
      (tSet.has('mountains') && !tSet.has('plains')) ||
      role === 'mining';
    if (grainDeficit && !exportsMap.has('Grain & Flour')) {
      addImport(
        'Grain & Staples',
        pop >= 10000 || tSet.has('desert') ? 'Major' : 'Moderate',
        pop >= 5500
          ? 'Urban population exceeds immediate local harvest capacity'
          : 'Arid, rugged, or island terrain limits local grain acreage'
      );
    }

    if (!tSet.has('forest') && (tSet.has('desert') || tSet.has('island') || hasBuilding(manifest, 'shipwright', 1) || pop >= 1200)) {
      addImport(
        'Timber & Fuelwood',
        tSet.has('desert') || hasBuilding(manifest, 'shipwright', 1) ? 'Major' : 'Moderate',
        hasBuilding(manifest, 'shipwright', 1)
          ? 'Essential for shipbuilding, kilns, and urban construction'
          : 'No forested hinterland for building beams and kiln fuel'
      );
    }

    if (!tSet.has('mountains') && !tSet.has('hills')) {
      addImport('Iron, Copper & Tin Ingots', 'Major', 'No local upland ore deposits for smithies and tools');
      if (manifest.fortifications.wallType !== 'none' && pop >= 1500) {
        addImport('Cut Stone & Lime Mortar', 'Moderate', 'Required for masonry walls, paving, and civic buildings');
      }
    }

    if (!tSet.has('seashore') && !tSet.has('island') && !hasBuilding(manifest, 'salt_works', 1)) {
      addImport('Salt & Preserved Fish', 'Moderate', 'Inland settlement requires salt for food preservation');
    }

    if ((tSet.has('desert') || tSet.has('mountains') || cId === 'celtic') && !exportsMap.has('Olive Oil & Wine')) {
      addImport('Fine Wine & Olive Oil', 'Moderate', 'Prized Mediterranean culinary and lamp-oil staples');
    }

    if (pop >= 3000 || role === 'capital' || role === 'trade_hub' || role === 'port') {
      addImport(
        'Spices, Incense & Exotic Luxuries',
        role === 'capital' || pop >= 12000 ? 'Major' : 'Moderate',
        'Consumed by elite households, temples, and urban markets'
      );
    }

    if (importsMap.size < 2) {
      addImport('Worked Metal & Specialty Tools', 'Moderate', 'Manufactured goods from larger regional centers');
      addImport('Salt & Fine Textiles', 'Moderate', 'Everyday trade goods brought by itinerant merchants');
    }

    return {
      exports: Array.from(exportsMap.values()).slice(0, 6),
      imports: Array.from(importsMap.values()).slice(0, 6)
    };
  }

  /**
   * Generate 3–5 regional neighbors with directions, routes, diplomatic stances, and hooks.
   */
  function generateRegionalContext(manifest) {
    const eraId = manifest.meta.eraId;
    const culture = CityGen.getCulture(manifest.meta.cultureId) || CityGen.listCulturesForEra(eraId)[0];
    const allEraCultures = CityGen.listCulturesForEra(eraId);
    const otherCultures = allEraCultures.filter((c) => !culture || c.id !== culture.id);

    const rng = CityGen.core
      .createRNG(manifest.meta.seed)
      .fork(`region:${eraId}:${manifest.meta.cultureId}:${manifest.meta.settlementAge}`);

    const trade = computeTradeBalance(manifest, culture, rng);
    const tSet = new Set(manifest.meta.terrainFeatures);
    const pop = manifest.summary.population;
    const role = manifest.meta.effectiveRole;
    const ageId = manifest.meta.settlementAge;

    const hasSea = tSet.has('seashore') || tSet.has('island');
    const hasRiver = tSet.has('river') || tSet.has('lake');

    const neighborCount = pop < 600 ? 3 : pop < 4000 ? 4 : 5;

    // Build an ordered list of relationship archetypes tailored to settlement age, role, and size
    const templates = [];

    if (ageId === 'young') {
      templates.push({
        relationship: 'Founding Mother City',
        stance: 'allied',
        neighborType: hasSea ? 'Metropolis Port' : 'Regional Metropolis',
        preferRoute: hasSea ? 'sea_lane' : 'land_road',
        daysRange: [3, 7],
        allowForeign: false,
        hook: 'Sent the original charter settlers; still expects favorable tariffs and sends magistrates or reinforcements.'
      });
    } else if (role !== 'capital' && pop < 20000) {
      templates.push({
        relationship: 'Provincial Overlord',
        stance: rng.chance(0.7) ? 'allied' : 'neutral',
        neighborType: 'Regional Capital',
        preferRoute: hasRiver ? 'river_route' : 'land_road',
        daysRange: [2, 6],
        allowForeign: false,
        hook: 'Collects annual tribute and adjudicates major legal disputes while maintaining the royal highway.'
      });
    } else {
      templates.push({
        relationship: 'Tributary Trade Partner',
        stance: 'allied',
        neighborType: hasSea ? 'Client Port' : 'Market Town',
        preferRoute: hasSea ? 'sea_lane' : 'land_road',
        daysRange: [2, 5],
        allowForeign: false,
        hook: 'Relies on this city for defense and coinage while shipping raw staples to the urban markets.'
      });
    }

    // Agricultural or resource hinterland partner
    templates.push({
      relationship: 'Hinterland Supplier',
      stance: 'allied',
      neighborType: tSet.has('mountains') ? 'Mining & Timber Valley' : 'Farming Breadbasket',
      preferRoute: hasRiver ? 'river_route' : 'land_road',
      daysRange: [1, 2],
      allowForeign: false,
      hook: 'Cluster of satellite estates and villages sending weekly carts and barges of raw provisions.'
    });

    // Commercial rival or overseas trade partner
    templates.push({
      relationship: rng.chance(0.55) ? 'Commercial Rival' : 'Foreign Trade Partner',
      stance: rng.chance(0.55) ? 'rival' : 'neutral',
      neighborType: hasSea ? 'Maritime Port' : tSet.has('desert') ? 'Caravan Oasis' : 'Trade Hub',
      preferRoute: hasSea ? 'sea_lane' : 'land_road',
      daysRange: [3, 8],
      allowForeign: true,
      hook: hasSea
        ? 'Competes fiercely for shipping lanes and customs tolls, though merchants still trade between both harbors.'
        : 'Vies for caravan traffic along the main road; smuggling and tariff disputes are common.'
    });

    // Fourth slot: Border / Fortress tension or Sacred Pilgrimage link
    if (role === 'fortress' || tSet.has('mountains') || rng.chance(0.45)) {
      templates.push({
        relationship: 'Tense Frontier Neighbor',
        stance: 'tense',
        neighborType: 'Border Stronghold',
        preferRoute: 'land_road',
        daysRange: [2, 5],
        allowForeign: true,
        hook: 'Uneasy truce along the frontier; scouts watch the passes while quiet border bartering continues.'
      });
    } else {
      templates.push({
        relationship: 'Sacred Pilgrimage Link',
        stance: 'allied',
        neighborType: 'Oracle / Sanctuary Town',
        preferRoute: 'land_road',
        daysRange: [2, 4],
        allowForeign: false,
        hook: 'Seasonal festivals draw pilgrims, vows, and coin along the sacred processional road.'
      });
    }

    // Fifth slot (for larger cities): Overseas / Distant Hub
    templates.push({
      relationship: 'Long-Distance Trade Partner',
      stance: 'neutral',
      neighborType: hasSea ? 'Overseas Emporium' : 'Distant Caravan City',
      preferRoute: hasSea ? 'sea_lane' : hasRiver ? 'river_route' : 'land_road',
      daysRange: [5, 10],
      allowForeign: true,
      hook: 'Seasonal fleets or merchant caravans exchange bulk local exports for high-value foreign luxuries.'
    });

    // Spread bearings evenly around 360° with deterministic jitter so Phase 2 approach roads never overlap
    const baseAngle = rng.float(0, 360);
    const usedNames = new Set();
    const neighbors = [];

    for (let i = 0; i < neighborCount; i++) {
      const tpl = templates[i];
      const useForeign = tpl.allowForeign && otherCultures.length > 0 && rng.chance(0.6);
      const nCulture = useForeign ? rng.pick(otherCultures) : culture;

      const pool = (nCulture && nCulture.regionalNames) || ['Vetus', 'Nora', 'Sora', 'Bara'];
      let name = rng.pick(pool);
      let attempts = 0;
      while (usedNames.has(name) && attempts < 12) {
        name = rng.pick(pool);
        attempts++;
      }
      if (usedNames.has(name)) name = `${name} Minor`;
      usedNames.add(name);

      const sectorSpan = 360 / neighborCount;
      const bearingDeg = Math.round((baseAngle + i * sectorSpan + rng.float(-sectorSpan * 0.22, sectorSpan * 0.22) + 360) % 360);
      const compass = bearingToCompass(bearingDeg);

      let routeType = tpl.preferRoute;
      if (routeType === 'sea_lane' && !hasSea) routeType = hasRiver ? 'river_route' : 'land_road';
      if (routeType === 'river_route' && !hasRiver) routeType = 'land_road';

      const distanceDays = rng.int(tpl.daysRange[0], tpl.daysRange[1]);

      const sendsObj = trade.imports.length > 0 ? trade.imports[i % trade.imports.length] : { good: 'Raw Provisions' };
      const receivesObj = trade.exports.length > 0 ? trade.exports[i % trade.exports.length] : { good: 'Local Crafts' };

      neighbors.push({
        id: `neighbor-${i}`,
        name,
        cultureId: nCulture ? nCulture.id : 'base',
        cultureShortName: nCulture ? nCulture.shortName : 'Local',
        isForeign: Boolean(useForeign),
        neighborType: tpl.neighborType,
        relationship: tpl.relationship,
        stance: tpl.stance,
        bearingDeg,
        compass,
        routeType,
        routeLabel:
          routeType === 'sea_lane' ? 'Sea Lane' : routeType === 'river_route' ? 'River Route' : 'Highway',
        distanceDays,
        sends: sendsObj.good,
        receives: receivesObj.good,
        hook: tpl.hook
      });
    }

    const pluralism = computePluralism(manifest, culture, neighbors, allEraCultures);

    return {
      exports: trade.exports,
      imports: trade.imports,
      neighbors,
      pluralism
    };
  }

  /**
   * Compute historically grounded cultural & religious composition for the city,
   * driven by era, ruling culture, settlement size, role, heritage mode, and
   * actual regional neighbors.
   */
  function computePluralism(manifest, rulingCulture, neighbors, allEraCultures) {
    const eraId = manifest.meta.eraId;
    const pop = manifest.summary.population;
    const role = manifest.meta.effectiveRole;
    const ageId = manifest.meta.settlementAge;
    const requestedHeritage = manifest.meta.heritageId || 'auto';
    const tSet = new Set(manifest.meta.terrainFeatures || []);

    const pRng = CityGen.core
      .createRNG(manifest.meta.seed)
      .fork(`pluralism:${eraId}:${rulingCulture.id}:${ageId}:${requestedHeritage}`);

    const otherCultures = allEraCultures.filter((c) => c.id !== rulingCulture.id);
    const otherById = new Map(otherCultures.map((c) => [c.id, c]));

    // Determine effective heritage archetype
    let effectiveMode = requestedHeritage;
    if (requestedHeritage === 'auto') {
      if ((role === 'port' || role === 'trade_hub' || role === 'capital') && pop >= 2200) {
        effectiveMode = 'crossroads';
      } else if (role === 'fortress' && ageId === 'young' && neighbors.some((n) => n.isForeign)) {
        effectiveMode = 'frontier_colony';
      } else {
        effectiveMode = 'standard';
      }
    }

    const isConquered = effectiveMode === 'conquered';

    // Select conquered native substrate culture (if applicable)
    let substrateCulture = null;
    if (isConquered || effectiveMode === 'frontier_colony') {
      const preferredIds = (rulingCulture.religion && rulingCulture.religion.conqueredSubstrates) || [];
      const foreignNeighborIds = neighbors.filter((n) => n.isForeign).map((n) => n.cultureId);
      const matchFromNeighbor = preferredIds.find((id) => foreignNeighborIds.includes(id) && otherById.has(id));
      const matchFromPreferred = preferredIds.find((id) => otherById.has(id));
      substrateCulture =
        (matchFromNeighbor && otherById.get(matchFromNeighbor)) ||
        (matchFromPreferred && otherById.get(matchFromPreferred)) ||
        otherCultures[0] ||
        null;
    }

    // Gather candidate foreign trade/resident minority cultures (preferring real regional neighbors!)
    const minorityPool = [];
    const seenIds = new Set([rulingCulture.id]);
    if (substrateCulture) seenIds.add(substrateCulture.id);

    for (const nb of neighbors) {
      if (nb.isForeign && otherById.has(nb.cultureId) && !seenIds.has(nb.cultureId)) {
        minorityPool.push(otherById.get(nb.cultureId));
        seenIds.add(nb.cultureId);
      }
    }
    for (const c of pRng.shuffle(otherCultures)) {
      if (!seenIds.has(c.id)) {
        minorityPool.push(c);
        seenIds.add(c.id);
      }
    }

    // Compute raw cultural weights based on size, role, terrain, and heritage mode
    const sizeCosmo = Math.min(1, Math.log10(Math.max(100, pop) / 100) / 2.8); // 0 at 100 pop -> ~1 at 60k
    const roleBonus =
      role === 'port' ? 0.11 : role === 'trade_hub' ? 0.10 : role === 'capital' ? 0.09 : role === 'fortress' ? 0.04 : role === 'agricultural' ? -0.04 : 0;

    let rulingShare = 0.94;
    let substrateShare = 0;
    let foreignTotalShare = 0.06;

    if (effectiveMode === 'homeland') {
      foreignTotalShare = Math.max(0.02, Math.min(0.09, 0.02 + sizeCosmo * 0.05 + Math.max(0, roleBonus * 0.35)));
      rulingShare = 1 - foreignTotalShare;
    } else if (effectiveMode === 'conquered' && substrateCulture) {
      // Ruling imperial/colonial minority governs a larger conquered native population
      rulingShare = pRng.float(0.26, 0.38) + (role === 'fortress' || role === 'capital' ? 0.04 : 0);
      foreignTotalShare = Math.min(0.18, 0.05 + sizeCosmo * 0.08 + Math.max(0, roleBonus * 0.5));
      substrateShare = Math.max(0.42, 1 - rulingShare - foreignTotalShare);
    } else if (effectiveMode === 'frontier_colony' && substrateCulture) {
      rulingShare = pRng.float(0.56, 0.68);
      foreignTotalShare = Math.min(0.12, 0.04 + sizeCosmo * 0.05);
      substrateShare = Math.max(0.20, 1 - rulingShare - foreignTotalShare);
    } else if (effectiveMode === 'crossroads') {
      foreignTotalShare = Math.max(0.18, Math.min(0.42, 0.17 + sizeCosmo * 0.14 + Math.max(0, roleBonus) + pRng.float(-0.02, 0.03)));
      rulingShare = 1 - foreignTotalShare;
    } else {
      // Standard town/village: small villages mostly homogeneous, larger towns moderately mixed
      foreignTotalShare = Math.max(0.03, Math.min(0.22, 0.025 + sizeCosmo * 0.11 + roleBonus + pRng.float(-0.01, 0.02)));
      rulingShare = 1 - foreignTotalShare;
    }

    const rawCultures = [
      {
        cultureId: rulingCulture.id,
        label: rulingCulture.shortName,
        weight: rulingShare,
        status: isConquered ? 'ruling' : 'majority'
      }
    ];
    if (substrateCulture && substrateShare > 0.01) {
      rawCultures.push({
        cultureId: substrateCulture.id,
        label: substrateCulture.shortName,
        weight: substrateShare,
        status: 'substrate'
      });
    }

    // Split foreignTotalShare among 1–3 minority communities
    const desiredMinorities =
      foreignTotalShare < 0.05 ? 1 : foreignTotalShare < 0.14 ? 2 : Math.min(3, minorityPool.length);
    const chosenMinorities = minorityPool.slice(0, Math.max(1, Math.min(desiredMinorities, minorityPool.length)));
    if (chosenMinorities.length > 0 && foreignTotalShare > 0.005) {
      const decay = [1.0, 0.52, 0.28];
      let dSum = 0;
      for (let i = 0; i < chosenMinorities.length; i++) dSum += decay[i] || 0.2;
      for (let i = 0; i < chosenMinorities.length; i++) {
        const mc = chosenMinorities[i];
        rawCultures.push({
          cultureId: mc.id,
          label: mc.shortName,
          weight: foreignTotalShare * ((decay[i] || 0.2) / dSum),
          status: 'minority'
        });
      }
    }

    // Reconcile cultural percentages and counts to exact population
    const cWeightSum = rawCultures.reduce((s, c) => s + c.weight, 0) || 1;
    let allocatedPop = 0;
    const culturalMakeup = rawCultures
      .map((c) => ({
        cultureId: c.cultureId,
        label: c.label,
        status: c.status,
        rawShare: c.weight / cWeightSum
      }))
      .sort((a, b) => b.rawShare - a.rawShare)
      .map((c, idx, arr) => {
        const count =
          idx === arr.length - 1 ? Math.max(0, pop - allocatedPop) : Math.round(pop * c.rawShare);
        allocatedPop += count;
        return {
          cultureId: c.cultureId,
          label: c.label,
          status: c.status,
          count,
          share: Number(((count / Math.max(1, pop)) * 100).toFixed(1))
        };
      });

    // --- RELIGIOUS MAKEUP (driven by cultures, syncretism, garrison cults & diaspora) ---
    const relMap = new Map(); // label -> { label, kind, weight, cultureId }
    function addFaith(label, kind, weight, cultureId) {
      if (!label || weight <= 0.004) return;
      const existing = relMap.get(label);
      if (existing) {
        existing.weight += weight;
      } else {
        relMap.set(label, { label, kind, weight, cultureId: cultureId || null });
      }
    }

    const rRel = rulingCulture.religion || {
      stateFaith: `${rulingCulture.shortName} Civic Cult`,
      folkFaith: 'Local Folk Rites',
      militaryCult: 'Soldiers\' Mysteries',
      syncreticPrefix: rulingCulture.shortName,
      diasporaFaiths: ['Urban Mystery Cult']
    };

    const hasGarrison = manifest.security && manifest.security.garrisonCount >= 12;
    const isCosmoUrban = pop >= 2200 && effectiveMode !== 'homeland';

    for (const cm of culturalMakeup) {
      const frac = cm.count / Math.max(1, pop);
      const cObj = CityGen.getCulture(cm.cultureId);
      const cRel = (cObj && cObj.religion) || rRel;

      if (cm.cultureId === rulingCulture.id) {
        let stateFrac = 0.78;
        let folkFrac = 0.14;
        let milFrac = hasGarrison ? (role === 'fortress' ? 0.09 : 0.04) : 0;
        let mysteryFrac = isCosmoUrban ? (effectiveMode === 'crossroads' ? 0.09 : 0.05) : 0;
        if (isConquered && substrateCulture) {
          const synLabel = `${rRel.syncreticPrefix}-${substrateCulture.shortName} Syncretism`;
          addFaith(synLabel, 'syncretic', frac * 0.14, rulingCulture.id);
          stateFrac -= 0.14;
        }
        stateFrac = Math.max(0.35, stateFrac - milFrac - mysteryFrac);
        addFaith(rRel.stateFaith, 'state', frac * stateFrac, rulingCulture.id);
        addFaith(rRel.folkFaith, 'folk', frac * folkFrac, rulingCulture.id);
        if (milFrac > 0) addFaith(rRel.militaryCult, 'military', frac * milFrac, rulingCulture.id);
        if (mysteryFrac > 0 && rRel.diasporaFaiths && rRel.diasporaFaiths.length > 0) {
          addFaith(rRel.diasporaFaiths[0], 'mystery', frac * mysteryFrac, null);
        }
      } else if (cm.status === 'substrate') {
        const synLabel = `${rRel.syncreticPrefix}-${cm.label} Syncretism`;
        addFaith(cRel.stateFaith, 'substrate', frac * 0.56, cm.cultureId);
        addFaith(synLabel, 'syncretic', frac * 0.34, cm.cultureId);
        addFaith(rRel.stateFaith, 'state', frac * 0.10, rulingCulture.id);
      } else {
        // Foreign trade/resident minority
        const keepOwn = 0.72;
        const adoptLocal = 0.14;
        const diasporaShare = 0.14;
        addFaith(cRel.stateFaith, 'foreign', frac * keepOwn, cm.cultureId);
        addFaith(rRel.stateFaith, 'state', frac * adoptLocal, rulingCulture.id);
        const diasporaName =
          rRel.diasporaFaiths && rRel.diasporaFaiths.length > 1
            ? rRel.diasporaFaiths[1]
            : (rRel.diasporaFaiths && rRel.diasporaFaiths[0]) || cRel.folkFaith;
        addFaith(diasporaName, 'diaspora', frac * diasporaShare, null);
      }
    }

    const rawReligions = Array.from(relMap.values()).sort((a, b) => b.weight - a.weight);
    // Keep top 6 religions cleanly, folding tiny tail into top folk/state
    const keptReligions = rawReligions.slice(0, 6);
    const relWeightSum = keptReligions.reduce((s, r) => s + r.weight, 0) || 1;
    let allocatedRel = 0;
    const religiousMakeup = keptReligions.map((r, idx, arr) => {
      const count =
        idx === arr.length - 1 ? Math.max(0, pop - allocatedRel) : Math.round((pop * r.weight) / relWeightSum);
      allocatedRel += count;
      return {
        label: r.label,
        kind: r.kind,
        cultureId: r.cultureId,
        count,
        share: Number(((count / Math.max(1, pop)) * 100).toFixed(1))
      };
    });

    const foreignQuarterZone =
      tSet.has('seashore') || tSet.has('island') || role === 'port'
        ? 'harbor'
        : isConquered
          ? 'extramural'
          : 'artisan';

    const topMinority = culturalMakeup.find((c) => c.cultureId !== rulingCulture.id);
    let summary = '';
    if (isConquered && substrateCulture) {
      summary = `${rulingCulture.shortName} provincial rule over a conquered ${substrateCulture.shortName} populace: ${rulingCulture.shortName} elites and garrison hold civic authority while ${substrateCulture.shortName} traditions and ${rRel.syncreticPrefix}-${substrateCulture.shortName} syncretism thrive in the workshops and outer wards.`;
    } else if (effectiveMode === 'crossroads' && topMinority) {
      summary = `Cosmopolitan ${role === 'port' ? 'maritime port' : 'trade crossroads'} with sizable ${topMinority.label} and regional merchant enclaves clustered around the ${foreignQuarterZone} quarter, bringing foreign shrines and mystery cults.`;
    } else if (effectiveMode === 'homeland') {
      summary = `Predominantly homogeneous ${rulingCulture.shortName} heartland settlement with only a small circle of visiting merchants and foreign artisans.`;
    } else if (topMinority && topMinority.share >= 6) {
      summary = `Primarily ${rulingCulture.shortName} community with a visible ${topMinority.label} trading minority (${topMinority.share}%) drawn along regional routes.`;
    } else {
      summary = `Close-knit ${rulingCulture.shortName} settlement with modest regional contact and traditional civic and household rites.`;
    }

    return {
      heritageId: requestedHeritage,
      effectiveMode,
      isConqueredProvince: isConquered,
      rulingCultureId: rulingCulture.id,
      rulingCultureName: rulingCulture.shortName,
      substrateCultureId: substrateCulture ? substrateCulture.id : null,
      substrateCultureName: substrateCulture ? substrateCulture.shortName : null,
      foreignQuarterZone,
      culturalMakeup,
      religiousMakeup,
      summary
    };
  }

  CityGen.sim = CityGen.sim || {};
  CityGen.sim.generateRegionalContext = generateRegionalContext;
})(globalThis.CityGen = globalThis.CityGen || {});
