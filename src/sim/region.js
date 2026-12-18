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

    return {
      exports: trade.exports,
      imports: trade.imports,
      neighbors
    };
  }

  CityGen.sim = CityGen.sim || {};
  CityGen.sim.generateRegionalContext = generateRegionalContext;
})(globalThis.CityGen = globalThis.CityGen || {});
