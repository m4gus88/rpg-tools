/**
 * Headless Layer 4 Simulation: Population, Households, Workplaces & Social Graph.
 * Zero DOM dependencies. Deterministic via CityGen.core.createRNG.
 *
 * Scaling Strategy:
 *  - Below EAGER_POP_THRESHOLD (4,500): hydrates every placed building eagerly so
 *    the entire town's citizens are immediately searchable and interconnected.
 *  - Above EAGER_POP_THRESHOLD: eagerly generates Civic/Military/Religious/Guild
 *    Notables + their buildings, and deterministically lazy-hydrates any building
 *    on demand in < 1 ms via getBuildingOccupants(buildingId).
 */
(function (CityGen) {
  'use strict';

  const EAGER_POP_THRESHOLD = 4500;

  const TRAITS = [
    'Observant', 'Shrewd', 'Superstitious', 'Generous', 'Boisterous', 'Secretive',
    'Stern', 'Devout', 'Ambitious', 'Weary', 'Hospitable', 'Calculating',
    'Stubborn', 'Quick-witted', 'Cautious', 'Proud', 'Soft-spoken', 'Restless',
    'Loyal', 'Cynical', 'Jovial', 'Meticulous', 'Hot-tempered', 'Pious'
  ];

  const WORKPLACE_ROLES = {
    curia: { lead: 'Chief Magistrate', staff: 'Council Scribe' },
    basilica: { lead: 'Senior Jurist', staff: 'Court Clerk' },
    macellum: { lead: 'Market Overseer', staff: 'Stall Factor' },
    school_rhetoric: { lead: 'Master Rhetorician', staff: 'Tutor' },
    printing_house: { lead: 'Master Printer & Publisher', staff: 'Typesetter & Pressman' },
    university: { lead: 'University Rector', staff: 'Professor & Fellow' },
    customs_bourse: { lead: 'Bourse Director', staff: 'Exchange Broker & Clerk' },
    coffeehouse: { lead: 'Coffeehouse Proprietor', staff: 'Coffee Roaster & Server' },
    gunsmith_foundry: { lead: 'Master Gunsmith & Founder', staff: 'Armory Apprentice' },
    rail_station: { lead: 'Stationmaster', staff: 'Signalman & Porter' },
    steam_factory: { lead: 'Mill Owner & Foreman', staff: 'Factory Operative' },
    gasworks_power: { lead: 'Chief Gas Engineer', staff: 'Stoker & Lampman' },
    telegraph_post: { lead: 'Postmaster', staff: 'Telegraph Operator & Clerk' },
    hospital: { lead: 'Chief Surgeon', staff: 'Nurse & Orderly' },
    department_arcade: { lead: 'Emporium Manager', staff: 'Shop Clerk & Draper' },
    office_tower: { lead: 'Corporate Director', staff: 'Analyst & Office Staff' },
    police_fire_hq: { lead: 'Fire Chief', staff: 'Firefighter & Paramedic' },
    airport_heliport: { lead: 'Terminal Director', staff: 'Air-Traffic Controller & Crew' },
    museum_library: { lead: 'Chief Curator & Librarian', staff: 'Archivist & Docent' },
    stadium_arena: { lead: 'Arena Operations Director', staff: 'Event & Security Staff' },
    tech_industrial_park: { lead: 'Operations Engineer', staff: 'Lab Technician & Logistics' },
    physician: { lead: 'Master Physician', staff: 'Apothecary Assistant' },
    major_temple: { lead: 'High Priest', staff: 'Temple Acolyte' },
    monastery: { lead: 'Abbot / Prior', staff: 'Monk / Scribe' },
    neighborhood_shrine: { lead: 'Shrine Keeper', staff: 'Attendant' },
    watch_station: { lead: 'Watch Sergeant', staff: 'Watchman' },
    barracks: { lead: 'Garrison Officer', staff: 'Soldier' },
    aqueduct_cistern: { lead: 'Water Warden', staff: 'Conduit Mason' },
    granary: { lead: 'Granary Steward', staff: 'Grain Porter' },
    bakery: { lead: 'Master Baker', staff: 'Baker\'s Hand' },
    butcher: { lead: 'Master Butcher', staff: 'Slaughterhand' },
    oil_wine_press: { lead: 'Vintner & Press Master', staff: 'Press Worker' },
    fishmonger: { lead: 'Fish Factor', staff: 'Fish Curer' },
    shoemaker: { lead: 'Master Cobbler', staff: 'Leather Stitcher' },
    fuller_dyer: { lead: 'Master Fuller', staff: 'Cloth Dyer' },
    weaver_tailor: { lead: 'Master Weaver', staff: 'Loom Hand' },
    potter_kiln: { lead: 'Master Potter', staff: 'Kiln Worker' },
    blacksmith: { lead: 'Master Blacksmith', staff: 'Hammerhand' },
    armorer_fletcher: { lead: 'Master Armorer', staff: 'Fletcher & Polisher' },
    carpenter_mason: { lead: 'Master Builder', staff: 'Carpenter' },
    tanner: { lead: 'Master Tanner', staff: 'Hide Worker' },
    glass_jeweler: { lead: 'Master Goldsmith', staff: 'Artisan Apprentice' },
    moneychanger: { lead: 'Chief Banker', staff: 'Moneychanger Clerk' },
    merchant_house: { lead: 'Merchant Factor', staff: 'Trade Clerk' },
    caravanserai: { lead: 'Caravanserai Master', staff: 'Caravan Groom' },
    thermopolium: { lead: 'Cookshop Keeper', staff: 'Server' },
    inn: { lead: 'Innkeeper', staff: 'Taproom Server' },
    public_baths: { lead: 'Bathhouse Keeper', staff: 'Bath Attendant' },
    theatre: { lead: 'Theatre Director', staff: 'Stagehand' },
    amphitheatre: { lead: 'Arena Lanista', staff: 'Arena Attendant' },
    docks_wharf: { lead: 'Harbor Master', staff: 'Dockworker' },
    shipwright: { lead: 'Master Shipwright', staff: 'Ship Carpenter' },
    lighthouse: { lead: 'Pharos Keeper', staff: 'Signal Tender' },
    quarry_mine: { lead: 'Quarry Overseer', staff: 'Stonecutter' },
    timber_yard: { lead: 'Timber Factor', staff: 'Sawyer' },
    salt_works: { lead: 'Salt Overseer', staff: 'Brine Worker' }
  };

  const UNEMPLOYED_ROLES = [
    'Unemployed Day-Laborer',
    'Street Beggar',
    'Out-of-Work Veteran',
    'Destitute Porter',
    'Seasonal Dockhand (Out of Work)',
    'Unemployed Brickmaker',
    'Penurious Scribal Clerk'
  ];

  const CRIMINAL_ROLES = [
    'Pickpocket & Cutpurse',
    'Harbor Smuggler',
    'Fence of Stolen Goods',
    'Back-Alley Enforcer',
    'Dice Shark & Gambling Tout',
    'Gate-Bribe Runner',
    'Burglar & Second-Story Thief',
    'Coin Clipper & Forger',
    'Informant & Rumor Broker'
  ];

  const UNDERWORLD_HOOKS = [
    'Stashes untaxed amphorae and contraband in a flooded cellar near the river.',
    'Pays off a nervous watchman to look away during the third night watch.',
    'Holding a stolen signet ring belonging to a wealthy household and looking for a quiet buyer.',
    'Running an illegal dice-and-wager den in the back room of a neighborhood cookshop.',
    'Recruiting desperate hands for a midnight wagon heist outside the main gate.',
    'Suspects an informer inside their own crew is feeding names to the magistrate.'
  ];

  const TYPE_GENDER_DOMAIN = {
    barracks: 'military',
    amphitheatre: 'military',
    watch_station: 'watch',
    police_fire_hq: 'watch',
    curia: 'civic_leader',
    museum_library: 'civic_leader',
    basilica: 'civic_leader',
    docks_wharf: 'heavy_labor',
    airport_heliport: 'trade',
    stadium_arena: 'hospitality',
    office_tower: 'trade',
    tech_industrial_park: 'craft_general',
    shipwright: 'heavy_labor',
    lighthouse: 'heavy_labor',
    quarry_mine: 'heavy_labor',
    timber_yard: 'heavy_labor',
    salt_works: 'heavy_labor',
    aqueduct_cistern: 'heavy_labor',
    granary: 'heavy_labor',
    tanner: 'heavy_labor',
    blacksmith: 'craft_metal_wood',
    armorer_fletcher: 'craft_metal_wood',
    gunsmith_foundry: 'craft_metal_wood',
    steam_factory: 'craft_textile',
    gasworks_power: 'heavy_labor',
    rail_station: 'heavy_labor',
    carpenter_mason: 'craft_metal_wood',
    weaver_tailor: 'craft_textile',
    fuller_dyer: 'craft_general',
    bakery: 'craft_general',
    butcher: 'craft_general',
    oil_wine_press: 'craft_general',
    fishmonger: 'craft_general',
    shoemaker: 'craft_general',
    potter_kiln: 'craft_general',
    glass_jeweler: 'craft_general',
    inn: 'hospitality',
    coffeehouse: 'hospitality',
    thermopolium: 'hospitality',
    public_baths: 'hospitality',
    theatre: 'hospitality',
    caravanserai: 'trade',
    merchant_house: 'trade',
    moneychanger: 'trade',
    customs_bourse: 'trade',
    department_arcade: 'trade',
    macellum: 'trade',
    major_temple: 'religious',
    monastery: 'religious',
    neighborhood_shrine: 'religious',
    physician: 'medical',
    hospital: 'medical',
    telegraph_post: 'trade',
    printing_house: 'craft_general',
    university: 'civic_leader',
    school_rhetoric: 'civic_leader'
  };

  function localizeRoleBySex(roleTitle, sex) {
    if (sex !== 'F' || !roleTitle) return roleTitle;
    return roleTitle
      .replace(/\bAbbot \/ Prior\b/g, 'Abbess / Prioress')
      .replace(/\bMonk \/ Scribe\b/g, 'Nun / Scribe')
      .replace(/\bHigh Priest\b/g, 'High Priestess')
      .replace(/\bPriest\b/g, 'Priestess')
      .replace(/\bMaster Physician\b/g, 'Midwife & Physician')
      .replace(/\bWatchman\b/g, 'Watchwoman')
      .replace(/\bMaster Weaver\b/g, 'Mistress Weaver')
      .replace(/\bMaster Baker\b/g, 'Mistress Baker')
      .replace(/\bMaster\b/g, 'Mistress');
  }

  function getCulturalLeaderTitles(cultureId) {
    const map = {
      roman: { civic: 'Duumvir (Chief Magistrate)', watch: 'Prefect of the Vigiles', military: 'Tribune of the Cohort', religious: 'Pontifex (High Priest)' },
      greek: { civic: 'Archon (Chief Magistrate)', watch: 'Chief Astynomos', military: 'Strategos (Garrison Commander)', religious: 'Hiereus (High Priest)' },
      persian: { civic: 'Satrapal Governor', watch: 'Captain of the Bazaar Watch', military: 'Arg Citadel Commander', religious: 'Chief Magus' },
      egyptian: { civic: 'Nomarch (District Governor)', watch: 'Captain of the Medjay', military: 'Royal Garrison Commander', religious: 'First Prophet (High Priest)' },
      celtic: { civic: 'Vergobret (High Chieftain)', watch: 'Master of the Gates', military: 'Warband Captain', religious: 'Arch-Druid' },
      feudal_west: { civic: 'Lord Mayor / Alderman', watch: 'Town Bailiff & Watch Captain', military: 'Castellan of the Keep', religious: 'Bishop / Cathedral Dean' },
      byzantine: { civic: 'Imperial Eparch', watch: 'Captain of the Vigla', military: 'Thematic Strategos', religious: 'Metropolitan Bishop' },
      islamic_caliphate: { civic: 'Wali / Qadi (Governor-Judge)', watch: 'Sahib al-Shurta (Watch Chief)', military: 'Qasbah Garrison Emir', religious: 'Chief Imam & Mufti' },
      norse_north: { civic: 'Jarl / Lawspeaker', watch: 'Master of the Quay-Watch', military: 'Hird Captain (Hersir)', religious: 'Bishop / Gothi' },
      eastern_frontier: { civic: 'Posadnik (Elected Mayor)', watch: 'Tysyatsky (Watch Commander)', military: 'Voivode of the Detinets', religious: 'Archbishop / Hegumen' },
      renaissance_europe: { civic: 'Lord Mayor / Podestà', watch: 'Chief Constable of the Watch', military: 'Fortress Commandant & Colonel', religious: 'Archbishop / Cathedral Dean' },
      ottoman_imperial: { civic: 'Pasha / Chief Kadi', watch: 'Subasi (Watch Commander)', military: 'Janissary Agha', religious: 'Provincial Mufti & Shaykh' },
      maritime_republic: { civic: 'Burgomaster (Regent)', watch: 'Schutterij Captain', military: 'Admiralty Commodore', religious: 'Senior Predikant' },
      colonial_frontier: { civic: 'Royal Governor / Alcalde', watch: 'Provost Marshal & Alguacil', military: 'Presidio Colonel', religious: 'Colonial Dean / Rector' },
      edo_east: { civic: 'Machi-Bugyo (City Magistrate)', watch: 'Yoriki Chief Constable', military: 'Castle Castellan (Karo)', religious: 'Head Abbot / Chief Kannushi' },
      victorian_british: { civic: 'Lord Mayor & Alderman', watch: 'Chief Inspector of Police', military: 'Brigadier Commandant', religious: 'Cathedral Dean / Bishop' },
      continental_belle_epoque: { civic: 'Monsieur le Maire / Oberbürgermeister', watch: 'Prefect of Police', military: 'Garrison General', religious: 'Archbishop / Senior Pastor' },
      american_gilded: { civic: 'City Mayor & Boss', watch: 'Chief of Police', military: 'National Guard Colonel', religious: 'Senior Reverend / Bishop' },
      imperial_eastern: { civic: 'Imperial Governor-General', watch: 'Police Chief (Politsmeyster)', military: 'Garrison General', religious: 'Metropolitan / Archbishop' },
      meiji_modernizing: { civic: 'Prefectural Governor', watch: 'Metropolitan Police Superintendent', military: 'Imperial Division Commander', religious: 'Chief Priest / Abbot' },
      european_historic: { civic: 'City Mayor', watch: 'Police Commissioner', military: 'Regional Defense Commander', religious: 'Cathedral Dean / Interfaith Chair' },
      north_american_metro: { civic: 'City Mayor', watch: 'Chief of Police', military: 'National Guard Commander', religious: 'Senior Pastor / Civic Chaplain' },
      east_asian_megacity: { civic: 'Metropolitan Governor / Mayor', watch: 'Police Superintendent General', military: 'Regional Defense Chief', religious: 'Head Priest / Shrine Director' },
      middle_eastern_gulf: { civic: 'Municipal Governor / Mayor', watch: 'Police Directorate Chief', military: 'Regional Defense Commander', religious: 'Grand Mosque Imam' },
      latin_american_metro: { civic: 'Alcalde / City Mayor', watch: 'Metropolitan Police Commissioner', military: 'Regional Garrison Commander', religious: 'Archbishop / Cathedral Dean' }
    };
    return map[cultureId] || map.roman;
  }

  function formatFullName(given, surname, cultureId, sex) {
    if (cultureId === 'celtic') {
      return sex === 'F' ? `${given} of ${surname}` : `${given} mac ${surname}`;
    }
    if (cultureId === 'greek') {
      return `${given} of ${surname}`;
    }
    if (cultureId === 'norse_north') {
      return sex === 'F' ? `${given} ${surname}dottir` : `${given} ${surname}son`;
    }
    if (cultureId === 'edo_east' || cultureId === 'meiji_modernizing' || cultureId === 'east_asian_megacity') {
      return `${surname} ${given}`;
    }
    return `${given} ${surname}`;
  }

  function buildStoryHook(person, context, rng) {
    const neighborName =
      context.region && context.region.neighbors && context.region.neighbors.length > 0
        ? rng.pick(context.region.neighbors).name
        : 'the neighboring city';
    const gateName =
      context.layout && context.layout.fortifications.gates.length > 0
        ? rng.pick(context.layout.fortifications.gates).name
        : 'the main gate';

    const hooks = [
      `Quietly owes silver to a local moneychanger and needs a discreet side job.`,
      `Seeking reliable armed escorts for an upcoming shipment bound for ${neighborName}.`,
      `Knows a watchman at ${gateName} who looks the other way after dusk for the right coin.`,
      `In a bitter trade dispute with a rival workshop over raw supply deliveries.`,
      `Claims to have spotted strangers meeting near the old cistern after curfew.`,
      `Collecting gossip on travelers arriving from ${neighborName} for an influential patron.`,
      `Trying to clear a younger relative accused of smuggling untaxed goods past ${gateName}.`,
      `Holds a faded property deed or family relic dating back to the city's earlier foundations.`,
      `Suspects a corrupt tax factor of skimming grain and wine tariffs.`,
      `Willing to pay handsomely for rare imported herbs, dyes, or scrolls from ${neighborName}.`
    ];
    return rng.pick(hooks);
  }

  /**
   * Initialize the Population & Social Graph manager for a city.
   * Eagerly populates towns <= 4,500; eagerly generates notables and lazy-hydrates
   * individual buildings on demand for larger cities.
   */
  function generatePopulation(params) {
    const manifest = params.manifest;
    const layout = params.layout;
    const region = params.region;
    const buildingData = params.buildingData;

    const eraId = manifest.meta.eraId;
    const cultureId = manifest.meta.cultureId || 'roman';
    const popCount = manifest.summary.population;
    const mode = popCount <= EAGER_POP_THRESHOLD ? 'eager' : 'lazy';

    const pack = CityGen.sim.getNamingPack(eraId, cultureId);
    const packCache = new Map();
    function getCultureNaming(cId) {
      const key = cId || cultureId;
      if (packCache.has(key)) return packCache.get(key);
      const p = CityGen.sim.getNamingPack(eraId, key) || pack;
      const obj = {
        maleNames: (p && p.maleNames) || ['Marcus', 'Gaius', 'Lucius', 'Titus'],
        femaleNames: (p && p.femaleNames) || ['Julia', 'Cornelia', 'Livia', 'Valeria'],
        surnames: (p && p.surnames) || ['Aurelius', 'Valerius', 'Fabius', 'Cassius']
      };
      packCache.set(key, obj);
      return obj;
    }
    const baseNaming = getCultureNaming(cultureId);
    const maleNames = baseNaming.maleNames;
    const femaleNames = baseNaming.femaleNames;
    const inheritedSurnames = Array.isArray(params.inheritedSurnames) ? params.inheritedSurnames : [];
    const surnames = inheritedSurnames.length > 0 ? inheritedSurnames.concat(baseNaming.surnames) : baseNaming.surnames;

    const pluralism = (region && region.pluralism) || null;
    const rulingCultureObj = CityGen.getCulture(cultureId);
    const rulingRel = (rulingCultureObj && rulingCultureObj.religion) || {
      stateFaith: 'Civic Cult',
      folkFaith: 'Local Folk Rites',
      militaryCult: 'Soldiers\' Mysteries',
      syncreticPrefix: (rulingCultureObj && rulingCultureObj.shortName) || 'Local',
      diasporaFaiths: ['Urban Mystery Cult']
    };

    function getCultureShortName(cId) {
      const c = CityGen.getCulture(cId);
      return (c && c.shortName) || (rulingCultureObj && rulingCultureObj.shortName) || cId;
    }

    function pickCultureForContext(ctx, rng) {
      if (!pluralism || !Array.isArray(pluralism.culturalMakeup) || pluralism.culturalMakeup.length <= 1) {
        return cultureId;
      }
      const cls = ctx.socialClassId || 'plebeian';
      const bld = ctx.building || null;
      const wp = ctx.workplace || bld;
      const wpType = wp && !wp.isResidential ? wp.typeId : null;
      const zone = (bld && bld.zone) || (wp && wp.zone) || '';

      // Top ruling state offices stay ruling culture in conquered provinces & strongly so elsewhere
      if (ctx.isNotable && (wpType === 'curia' || wpType === 'basilica' || wpType === 'major_temple')) {
        if (pluralism.isConqueredProvince || rng.chance(0.92)) return cultureId;
      }

      const tradeTypes = new Set(['merchant_house', 'moneychanger', 'caravanserai', 'docks_wharf', 'shipwright', 'inn', 'physician', 'school_rhetoric']);
      const stateTypes = new Set(['curia', 'basilica', 'watch_station', 'barracks', 'major_temple']);

      const weighted = pluralism.culturalMakeup.map((cm) => {
        let w = Math.max(0.5, cm.share);
        const isRuling = cm.cultureId === cultureId;
        const isSub = cm.status === 'substrate';
        const isForeign = !isRuling && !isSub;

        if (cls === 'patrician') {
          if (isRuling) w *= pluralism.isConqueredProvince ? 11.0 : 4.2;
          else w *= 0.28;
        } else if (cls === 'equestrian') {
          if (isRuling) w *= 1.45;
          else if (isForeign) w *= 1.75;
          else if (isSub) w *= 0.72;
        } else if (cls === 'artisan') {
          if (isSub) w *= 1.35;
          else if (isForeign) w *= 1.25;
        } else if (cls === 'plebeian') {
          if (isSub) w *= 1.55;
          else if (isRuling && pluralism.isConqueredProvince) w *= 0.55;
        } else if (cls === 'servile') {
          if (isForeign) w *= 1.75;
          else if (isSub) w *= 1.45;
          else if (isRuling) w *= 0.65;
        }

        if (wpType && tradeTypes.has(wpType)) {
          if (isForeign) w *= 2.4;
        } else if (wpType && stateTypes.has(wpType)) {
          if (isRuling) w *= 3.8;
          else if (isForeign && wpType === 'barracks') w *= 0.75;
          else w *= 0.3;
        }

        if (zone && zone === pluralism.foreignQuarterZone && isForeign) {
          w *= 1.85;
        }
        if (zone === 'extramural' && isSub) {
          w *= 1.55;
        }
        return { item: cm.cultureId, weight: Math.max(0.05, w) };
      });

      const picked = rng.weightedPick(weighted);
      return picked ? picked.item : cultureId;
    }

    function pickReligionForPerson(personCultureId, socialClassId, workplaceTypeId, rng) {
      const pCulture = CityGen.getCulture(personCultureId) || rulingCultureObj;
      const pRel = (pCulture && pCulture.religion) || rulingRel;
      const hasSubstrate = Boolean(pluralism && pluralism.substrateCultureId);
      const subName = pluralism && pluralism.substrateCultureName;
      const syncreticLabel = hasSubstrate ? `${rulingRel.syncreticPrefix}-${subName} Syncretism` : null;

      if (workplaceTypeId === 'major_temple') {
        return rulingRel.stateFaith;
      }
      if (workplaceTypeId === 'barracks' && rulingRel.militaryCult && rng.chance(0.36)) {
        return rulingRel.militaryCult;
      }

      if (personCultureId === cultureId) {
        if (pluralism && pluralism.isConqueredProvince && syncreticLabel && socialClassId !== 'patrician' && rng.chance(0.18)) {
          return syncreticLabel;
        }
        const mysteryProb = popCount >= 2200 && pluralism && pluralism.effectiveMode !== 'homeland'
          ? (pluralism.effectiveMode === 'crossroads' ? 0.12 : 0.06)
          : 0;
        if (mysteryProb > 0 && rulingRel.diasporaFaiths && rulingRel.diasporaFaiths.length > 0 && rng.chance(mysteryProb)) {
          return rulingRel.diasporaFaiths[0];
        }
        const folkChance = socialClassId === 'plebeian' || socialClassId === 'servile' ? 0.24 : 0.12;
        return rng.chance(folkChance) ? rulingRel.folkFaith : rulingRel.stateFaith;
      }

      if (pluralism && pluralism.substrateCultureId === personCultureId) {
        const roll = rng.next();
        const asymLocal = socialClassId === 'patrician' || socialClassId === 'equestrian' ? 0.24 : 0.09;
        if (roll < asymLocal) return rulingRel.stateFaith;
        if (syncreticLabel && roll < asymLocal + 0.36) return syncreticLabel;
        return pRel.stateFaith;
      }

      // Foreign resident minority
      const roll = rng.next();
      if (roll < 0.72) return pRel.stateFaith;
      if (roll < 0.86) {
        const diasporaName =
          rulingRel.diasporaFaiths && rulingRel.diasporaFaiths.length > 1
            ? rulingRel.diasporaFaiths[1]
            : (rulingRel.diasporaFaiths && rulingRel.diasporaFaiths[0]) || pRel.folkFaith;
        return diasporaName;
      }
      return rulingRel.stateFaith;
    }

    const rootRng = CityGen.core.createRNG(manifest.meta.seed).fork(`population:${eraId}:${cultureId}:${manifest.meta.settlementAge}`);
    const buildings = (buildingData && buildingData.buildings) || [];
    const buildingsById = new Map(buildings.map((b) => [b.id, b]));

    // Index buildings by type, residential status, district, and street for fast realistic linking
    const residentialBuildings = buildings.filter((b) => b.isResidential);
    const workplaceBuildings = buildings.filter((b) => !b.isResidential && b.workers > 0);
    const innBuildings = buildings.filter((b) => b.typeId === 'inn' || b.typeId === 'thermopolium' || b.typeId === 'caravanserai');

    const residentialByDistrict = new Map();
    const workplacesByDistrict = new Map();
    const buildingsByStreet = new Map();

    for (const b of buildings) {
      if (b.isResidential) {
        if (!residentialByDistrict.has(b.districtId)) residentialByDistrict.set(b.districtId, []);
        residentialByDistrict.get(b.districtId).push(b);
      } else if (b.workers > 0) {
        if (!workplacesByDistrict.has(b.districtId)) workplacesByDistrict.set(b.districtId, []);
        workplacesByDistrict.get(b.districtId).push(b);
      }
      if (b.streetId) {
        if (!buildingsByStreet.has(b.streetId)) buildingsByStreet.set(b.streetId, []);
        buildingsByStreet.get(b.streetId).push(b);
      }
    }

    // Core registries
    const people = [];
    const peopleById = new Map();
    const householdsById = new Map();
    const residentsByBuilding = new Map();
    const staffByBuilding = new Map();
    const hydratedBuildings = new Set();
    const notables = [];
    const relationsByPerson = new Map(); // personId -> [{ targetId, kind, label }]

    function addRelation(idA, idB, kind, labelAtoB, labelBtoA) {
      if (!idA || !idB || idA === idB) return;
      if (!relationsByPerson.has(idA)) relationsByPerson.set(idA, []);
      if (!relationsByPerson.has(idB)) relationsByPerson.set(idB, []);

      const listA = relationsByPerson.get(idA);
      if (!listA.some((e) => e.targetId === idB && e.kind === kind)) {
        listA.push({ targetId: idB, kind, label: labelAtoB });
      }
      const listB = relationsByPerson.get(idB);
      if (!listB.some((e) => e.targetId === idA && e.kind === kind)) {
        listB.push({ targetId: idA, kind, label: labelBtoA || labelAtoB });
      }
    }

    function registerPerson(p) {
      people.push(p);
      peopleById.set(p.id, p);
      if (p.homeBuildingId) {
        if (!residentsByBuilding.has(p.homeBuildingId)) residentsByBuilding.set(p.homeBuildingId, []);
        const list = residentsByBuilding.get(p.homeBuildingId);
        if (!list.includes(p.id)) list.push(p.id);
      }
      if (p.workplaceBuildingId) {
        if (!staffByBuilding.has(p.workplaceBuildingId)) staffByBuilding.set(p.workplaceBuildingId, []);
        const list = staffByBuilding.get(p.workplaceBuildingId);
        if (!list.includes(p.id)) list.push(p.id);
      }
      return p;
    }

    function pickTraits(rng) {
      const t1 = rng.pick(TRAITS);
      let t2 = rng.pick(TRAITS);
      if (t2 === t1) t2 = TRAITS[(TRAITS.indexOf(t1) + 5) % TRAITS.length];
      return [t1, t2];
    }

    const era = CityGen.getEra(eraId);
    const culture = CityGen.getCulture(cultureId);
    const genderRoles = Object.assign(
      {
        military: 1.0,
        watch: 1.0,
        civic_leader: 0.98,
        heavy_labor: 0.96,
        craft_metal_wood: 0.95,
        craft_general: 0.78,
        craft_textile: 0.3,
        hospitality: 0.55,
        trade: 0.85,
        religious: 0.55,
        medical: 0.72,
        household_head: 0.84,
        underworld_enforcer: 0.95,
        underworld_rogue: 0.62
      },
      (era && era.demographics && era.demographics.genderRoles) || {},
      (culture && culture.genderRoles) || {}
    );

    function maleChanceForBuilding(typeId) {
      const domain = TYPE_GENDER_DOMAIN[typeId] || 'craft_general';
      return genderRoles[domain] !== undefined ? genderRoles[domain] : 0.75;
    }

    function isBuildingAllowedForSex(building, sex) {
      if (!building || building.isResidential) return true;
      const mc = maleChanceForBuilding(building.typeId);
      if (sex === 'F' && mc >= 0.95) return false;
      if (sex === 'M' && mc <= 0.05) return false;
      return true;
    }

    const socialClassMap = new Map(
      (manifest.socialClasses || []).map((sc) => [sc.id, sc.label])
    );

    function getClassLabel(classId) {
      return socialClassMap.get(classId) || classId;
    }

    function inferSocialClassId(building, rng) {
      if (!building) return 'plebeian';
      if (building.typeId === 'domus' || building.typeId === 'curia' || building.typeId === 'basilica' || building.typeId === 'major_temple') {
        return rng && rng.chance(0.45) ? 'equestrian' : 'patrician';
      }
      if (['trade', 'civic'].includes(building.category) || building.typeId === 'inn' || building.typeId === 'public_baths') {
        return 'equestrian';
      }
      if (['craft', 'food', 'hospitality'].includes(building.category)) {
        return 'artisan';
      }
      if (building.typeId === 'cottage' || building.typeId === 'insula') {
        return rng && rng.chance(0.24) ? 'servile' : 'plebeian';
      }
      return 'plebeian';
    }

    function pickNearbyHome(workplace, socialClassId, rng) {
      const sameDist = residentialByDistrict.get(workplace.districtId) || [];
      const pool = sameDist.length > 0 ? sameDist : residentialBuildings;
      if (pool.length === 0) return workplace;
      if (socialClassId === 'patrician' || socialClassId === 'equestrian') {
        const elite = pool.filter((b) => b.typeId === 'domus');
        if (elite.length > 0) return rng.pick(elite);
      }
      return rng.pick(pool);
    }

    function pickNearbyWorkplace(home, socialClassId, sex, rng) {
      const sameDist = workplacesByDistrict.get(home.districtId) || [];
      const rawPool = sameDist.length > 0 && rng.chance(0.72) ? sameDist : workplaceBuildings;
      let pool = rawPool.filter((b) => isBuildingAllowedForSex(b, sex));
      if (pool.length === 0) {
        pool = workplaceBuildings.filter((b) => isBuildingAllowedForSex(b, sex));
      }
      if (pool.length === 0) return null;
      if (socialClassId === 'patrician') {
        const eliteWork = pool.filter((b) => ['civic', 'religious', 'trade', 'military'].includes(b.category));
        if (eliteWork.length > 0) return rng.pick(eliteWork);
      }
      return rng.pick(pool);
    }

    function pickCriminalHangout(home, rng) {
      if (innBuildings.length > 0 && rng.chance(0.7)) {
        return rng.pick(innBuildings);
      }
      const docks = workplaceBuildings.filter((b) => b.typeId === 'docks_wharf' || b.typeId === 'granary');
      if (docks.length > 0) return rng.pick(docks);
      return home;
    }

    function createHouseholdInBuilding(homeBld, hhIndex, options, rng) {
      const opts = options || {};
      const hhId = `hh-${homeBld.id}-${hhIndex}`;
      if (householdsById.has(hhId)) return householdsById.get(hhId);

      const socialClassId = opts.socialClassId || inferSocialClassId(homeBld, rng);
      const socialClass = getClassLabel(socialClassId);
      const metaRng = rng.fork(`heritage:${homeBld.id}:${hhIndex}`);
      const hhCultureId =
        opts.cultureId ||
        pickCultureForContext(
          {
            socialClassId,
            building: homeBld,
            workplace: opts.headWorkplace,
            isNotable: opts.isNotable,
            notableTitle: opts.notableTitle
          },
          metaRng
        );
      const hhCultureName = getCultureShortName(hhCultureId);
      const hhNaming = getCultureNaming(hhCultureId);

      // Extract surname from building name when possible for majority-culture named homes
      let surname = opts.surname || null;
      if (!surname && hhCultureId === cultureId && homeBld.name) {
        const matched = surnames.find((s) => homeBld.name.includes(s));
        if (matched) surname = matched;
      }
      if (!surname) surname = rng.pick(hhNaming.surnames);

      const headMaleProb =
        opts.headWorkplace && !opts.headWorkplace.isResidential
          ? maleChanceForBuilding(opts.headWorkplace.typeId)
          : !homeBld.isResidential
            ? maleChanceForBuilding(homeBld.typeId)
            : genderRoles.household_head;
      const headSex = opts.headSex || (rng.chance(headMaleProb) ? 'M' : 'F');
      const headGiven = rng.pick(headSex === 'M' ? hhNaming.maleNames : hhNaming.femaleNames);
      const headAge = opts.headAge || rng.int(26, 56);

      // Determine employment status (Employed, Unemployed, or Underworld for non-notable residential adults)
      let headStatus = opts.employmentStatus || 'employed';
      let headWorkplace = opts.headWorkplace;
      let headOccupation = opts.headOccupation;
      let headHook = '';

      if (!opts.isNotable && homeBld.isResidential && socialClassId !== 'patrician') {
        const isCrowded = homeBld.typeId === 'insula' || homeBld.zone === 'harbor' || homeBld.zone === 'extramural' || homeBld.typeId === 'cottage';
        const crimChance = isCrowded ? 0.09 : 0.04;
        const unempChance = isCrowded ? 0.19 : 0.11;
        const roll = rng.next();
        if (roll < crimChance) {
          headStatus = 'underworld';
          const crimPool = headSex === 'F'
            ? CRIMINAL_ROLES.filter((r) => !/Enforcer|Smuggler/i.test(r))
            : CRIMINAL_ROLES;
          headOccupation = rng.pick(crimPool);
          headWorkplace = pickCriminalHangout(homeBld, rng);
          headHook = rng.pick(UNDERWORLD_HOOKS);
        } else if (roll < crimChance + unempChance) {
          headStatus = 'unemployed';
          const unempPool = headSex === 'F'
            ? UNEMPLOYED_ROLES.filter((r) => !/Veteran|Dockhand|Brickmaker/i.test(r))
            : UNEMPLOYED_ROLES;
          headOccupation = rng.pick(unempPool);
          headWorkplace = null;
          headHook = rng.chance(0.3) ? buildStoryHook(null, { region, layout }, rng) : '';
        }
      }

      if (headWorkplace === undefined) {
        headWorkplace = homeBld.isResidential ? pickNearbyWorkplace(homeBld, socialClassId, headSex, rng) : homeBld;
      }

      const roleInfo = headWorkplace ? WORKPLACE_ROLES[headWorkplace.typeId] : null;
      if (!headOccupation) {
        headOccupation =
          !homeBld.isResidential && roleInfo
            ? roleInfo.lead
            : headWorkplace && roleInfo
              ? rng.chance(0.3) ? roleInfo.lead : roleInfo.staff
              : socialClassId === 'patrician'
                ? headSex === 'F' ? 'Estate Matron' : 'Landowner & Patron'
                : headSex === 'F' ? 'Laundress & Spinner' : 'Day Laborer & Porter';
      }
      headOccupation = localizeRoleBySex(headOccupation, headSex);
      if (!headHook && (opts.isNotable || rng.chance(0.24))) {
        headHook = headStatus === 'underworld' ? rng.pick(UNDERWORLD_HOOKS) : buildStoryHook(null, { region, layout }, rng);
      }

      const memberIds = [];

      const headReligion = pickReligionForPerson(
        hhCultureId,
        socialClassId,
        headWorkplace && !headWorkplace.isResidential ? headWorkplace.typeId : null,
        metaRng
      );

      const headId = `p-${homeBld.id}-${hhIndex}-0`;
      const head = registerPerson({
        id: headId,
        name: formatFullName(headGiven, surname, hhCultureId, headSex),
        surname,
        cultureId: hhCultureId,
        cultureName: hhCultureName,
        religion: headReligion,
        sex: headSex,
        age: headAge,
        lifeStage: headAge >= 55 ? 'Elder' : 'Adult',
        socialClassId,
        socialClass,
        employmentStatus: headStatus,
        occupation: headOccupation,
        isNotable: Boolean(opts.isNotable),
        notableTitle: opts.notableTitle || '',
        traits: pickTraits(rng),
        hook: headHook,
        householdId: hhId,
        homeBuildingId: homeBld.id,
        homeName: homeBld.name,
        workplaceBuildingId: headWorkplace ? headWorkplace.id : null,
        workplaceName:
          headStatus === 'unemployed'
            ? 'None (Unemployed)'
            : headStatus === 'underworld' && headWorkplace
              ? `${headWorkplace.name} (Hangout / Front)`
              : headWorkplace
                ? headWorkplace.name
                : 'Peri-urban Farms / Local Labor',
        streetId: homeBld.streetId,
        streetName: homeBld.streetName,
        districtId: homeBld.districtId,
        districtName: homeBld.districtName
      });
      memberIds.push(head.id);

      // Spouse (78% chance — occasional intermarriage in cosmopolitan / conquered cities)
      let spouse = null;
      if (rng.chance(0.78)) {
        const spSex = headSex === 'M' ? 'F' : 'M';
        const intermarryChance = pluralism && (pluralism.isConqueredProvince || pluralism.effectiveMode === 'crossroads') ? 0.14 : 0.05;
        const spCultureId = metaRng.chance(intermarryChance)
          ? pickCultureForContext({ socialClassId, building: homeBld }, metaRng)
          : hhCultureId;
        const spNaming = getCultureNaming(spCultureId);
        const spGiven = rng.pick(spSex === 'M' ? spNaming.maleNames : spNaming.femaleNames);
        const spAge = Math.max(18, Math.min(68, headAge + rng.int(-6, 5)));
        const spWorksHere = !homeBld.isResidential && isBuildingAllowedForSex(homeBld, spSex) && rng.chance(0.7);
        const spUnemployed = socialClassId !== 'patrician' && rng.chance(0.11);
        const spCriminal = !spUnemployed && socialClassId !== 'patrician' && !opts.isNotable && rng.chance(0.035);
        const spWork = spUnemployed
          ? null
          : spCriminal
            ? pickCriminalHangout(homeBld, rng)
            : spWorksHere
              ? homeBld
              : rng.chance(spSex === 'F' ? 0.34 : 0.65)
                ? pickNearbyWorkplace(homeBld, socialClassId, spSex, rng)
                : null;
        const spStatus = spUnemployed ? 'unemployed' : spCriminal ? 'underworld' : spWork ? 'employed' : 'dependent';
        const spUnempPool = spSex === 'F' ? UNEMPLOYED_ROLES.filter((r) => !/Veteran|Dockhand|Brickmaker/i.test(r)) : UNEMPLOYED_ROLES;
        const spCrimPool = spSex === 'F' ? CRIMINAL_ROLES.filter((r) => !/Enforcer|Smuggler/i.test(r)) : CRIMINAL_ROLES;
        const spRoleRaw = spUnemployed
          ? rng.pick(spUnempPool)
          : spCriminal
            ? rng.pick(spCrimPool)
            : spWork && WORKPLACE_ROLES[spWork.typeId]
              ? WORKPLACE_ROLES[spWork.typeId].staff
              : 'Household Manager & Weaver';
        const spRole = localizeRoleBySex(spRoleRaw, spSex);
        const spReligion =
          spCultureId === hhCultureId && metaRng.chance(0.78)
            ? headReligion
            : pickReligionForPerson(spCultureId, socialClassId, spWork && !spWork.isResidential ? spWork.typeId : null, metaRng);

        spouse = registerPerson({
          id: `p-${homeBld.id}-${hhIndex}-1`,
          name: formatFullName(spGiven, surname, spCultureId, spSex),
          surname,
          cultureId: spCultureId,
          cultureName: getCultureShortName(spCultureId),
          religion: spReligion,
          sex: spSex,
          age: spAge,
          lifeStage: spAge >= 55 ? 'Elder' : 'Adult',
          socialClassId,
          socialClass,
          employmentStatus: spStatus,
          occupation: spRole,
          isNotable: false,
          notableTitle: '',
          traits: pickTraits(rng),
          hook: rng.chance(0.14) ? buildStoryHook(null, { region, layout }, rng) : '',
          householdId: hhId,
          homeBuildingId: homeBld.id,
          homeName: homeBld.name,
          workplaceBuildingId: spWork ? spWork.id : null,
          workplaceName: spUnemployed ? 'None (Unemployed)' : spWork ? spWork.name : homeBld.name,
          streetId: homeBld.streetId,
          streetName: homeBld.streetName,
          districtId: homeBld.districtId,
          districtName: homeBld.districtName
        });
        memberIds.push(spouse.id);
        addRelation(head.id, spouse.id, 'family', 'Spouse', 'Spouse');
      }

      // Children (0–3 based on parent age)
      const childCount = headAge < 26 ? rng.int(0, 1) : rng.int(1, 3);
      const childIds = [];
      for (let c = 0; c < childCount; c++) {
        const cSex = rng.chance(0.5) ? 'M' : 'F';
        const cGiven = rng.pick(cSex === 'M' ? hhNaming.maleNames : hhNaming.femaleNames);
        const maxChildAge = Math.max(2, Math.min(20, headAge - 18));
        const cAge = rng.int(1, maxChildAge);
        const isYouthHelper = cAge >= 14;
        const isStreetUrchin = isYouthHelper && (socialClassId === 'plebeian' || socialClassId === 'servile') && rng.chance(0.08);
        const cWork =
          isYouthHelper && !isStreetUrchin && !homeBld.isResidential && isBuildingAllowedForSex(homeBld, cSex)
            ? homeBld
            : null;

        const child = registerPerson({
          id: `p-${homeBld.id}-${hhIndex}-c${c}`,
          name: formatFullName(cGiven, surname, hhCultureId, cSex),
          surname,
          cultureId: hhCultureId,
          cultureName: hhCultureName,
          religion: headReligion,
          sex: cSex,
          age: cAge,
          lifeStage: cAge >= 16 ? 'Adult' : 'Child',
          socialClassId,
          socialClass,
          employmentStatus: isStreetUrchin ? 'underworld' : isYouthHelper && cWork ? 'employed' : 'dependent',
          occupation: isStreetUrchin
            ? 'Street Urchin & Lookout'
            : isYouthHelper
              ? (cWork ? 'Apprentice' : 'Errand Runner / Helper')
              : 'Child',
          isNotable: false,
          notableTitle: '',
          traits: pickTraits(rng),
          hook: isStreetUrchin ? rng.pick(UNDERWORLD_HOOKS) : '',
          householdId: hhId,
          homeBuildingId: homeBld.id,
          homeName: homeBld.name,
          workplaceBuildingId: cWork ? cWork.id : null,
          workplaceName: cWork ? cWork.name : homeBld.name,
          streetId: homeBld.streetId,
          streetName: homeBld.streetName,
          districtId: homeBld.districtId,
          districtName: homeBld.districtName
        });
        memberIds.push(child.id);
        childIds.push(child.id);
        addRelation(head.id, child.id, 'family', 'Child', 'Parent');
        if (spouse) addRelation(spouse.id, child.id, 'family', 'Child', 'Parent');
      }

      for (let i = 0; i < childIds.length; i++) {
        for (let j = i + 1; j < childIds.length; j++) {
          addRelation(childIds[i], childIds[j], 'family', 'Sibling', 'Sibling');
        }
      }

      // Optional elder grandparent (25% chance)
      if (rng.chance(0.25)) {
        const eSex = rng.chance(0.5) ? 'M' : 'F';
        const eGiven = rng.pick(eSex === 'M' ? hhNaming.maleNames : hhNaming.femaleNames);
        const elder = registerPerson({
          id: `p-${homeBld.id}-${hhIndex}-e0`,
          name: formatFullName(eGiven, surname, hhCultureId, eSex),
          surname,
          cultureId: hhCultureId,
          cultureName: hhCultureName,
          religion: headReligion,
          sex: eSex,
          age: rng.int(58, 76),
          lifeStage: 'Elder',
          socialClassId,
          socialClass,
          employmentStatus: 'dependent',
          occupation: 'Retired Elder',
          isNotable: false,
          notableTitle: '',
          traits: pickTraits(rng),
          hook: rng.chance(0.18) ? buildStoryHook(null, { region, layout }, rng) : '',
          householdId: hhId,
          homeBuildingId: homeBld.id,
          homeName: homeBld.name,
          workplaceBuildingId: null,
          workplaceName: homeBld.name,
          streetId: homeBld.streetId,
          streetName: homeBld.streetName,
          districtId: homeBld.districtId,
          districtName: homeBld.districtName
        });
        memberIds.push(elder.id);
        addRelation(head.id, elder.id, 'family', 'Parent', 'Child');
      }

      // Live-in servant/apprentice for Domus or larger workshops (often foreign/substrate in classical antiquity!)
      if (homeBld.typeId === 'domus' || (!homeBld.isResidential && homeBld.workers >= 4)) {
        const isApprentice = !homeBld.isResidential;
        const retClassId = isApprentice ? 'artisan' : 'servile';
        const sCultureId = pickCultureForContext({ socialClassId: retClassId, building: homeBld }, metaRng);
        const sNaming = getCultureNaming(sCultureId);
        const sSex = rng.chance(isApprentice ? maleChanceForBuilding(homeBld.typeId) : 0.45) ? 'M' : 'F';
        const sGiven = rng.pick(sSex === 'M' ? sNaming.maleNames : sNaming.femaleNames);
        const sSurname = rng.pick(sNaming.surnames);
        const retainer = registerPerson({
          id: `p-${homeBld.id}-${hhIndex}-r0`,
          name: formatFullName(sGiven, sSurname, sCultureId, sSex),
          surname: sSurname,
          cultureId: sCultureId,
          cultureName: getCultureShortName(sCultureId),
          religion: pickReligionForPerson(sCultureId, retClassId, isApprentice ? homeBld.typeId : null, metaRng),
          sex: sSex,
          age: rng.int(16, 34),
          lifeStage: 'Adult',
          socialClassId: retClassId,
          socialClass: getClassLabel(retClassId),
          employmentStatus: 'employed',
          occupation: isApprentice ? 'Live-in Apprentice' : 'Household Servant',
          isNotable: false,
          notableTitle: '',
          traits: pickTraits(rng),
          hook: rng.chance(0.15) ? buildStoryHook(null, { region, layout }, rng) : '',
          householdId: hhId,
          homeBuildingId: homeBld.id,
          homeName: homeBld.name,
          workplaceBuildingId: homeBld.id,
          workplaceName: homeBld.name,
          streetId: homeBld.streetId,
          streetName: homeBld.streetName,
          districtId: homeBld.districtId,
          districtName: homeBld.districtName
        });
        memberIds.push(retainer.id);
        addRelation(
          head.id,
          retainer.id,
          'coworker',
          isApprentice ? 'Apprentice' : 'Household Servant',
          isApprentice ? 'Master' : 'Household Patron'
        );
      }

      const hh = {
        id: hhId,
        surname,
        buildingId: homeBld.id,
        headId: head.id,
        memberIds
      };
      householdsById.set(hhId, hh);
      return hh;
    }

    /**
     * Deterministically hydrate a single building's residents, staff, and local social links.
     * Safe to call repeatedly — idempotent and cached!
     */
    function hydrateBuilding(buildingId) {
      if (hydratedBuildings.has(buildingId)) return;
      const bld = buildingsById.get(buildingId);
      if (!bld) return;
      hydratedBuildings.add(buildingId);

      const bRng = rootRng.fork(`bld:${buildingId}`);

      // 1. Hydrate resident households (skip only if this specific household slot already exists, e.g. from a Notable)
      if (bld.households > 0) {
        const hhToMake = bld.typeId === 'insula' ? Math.min(4, Math.max(2, bld.households)) : 1;
        for (let h = 0; h < hhToMake; h++) {
          if (householdsById.has(`hh-${bld.id}-${h}`)) continue;
          createHouseholdInBuilding(bld, h, {}, bRng);
        }
      }

      // 2. Hydrate additional staff for non-residential workplaces so worker count matches realistically
      if (!bld.isResidential && bld.workers > 0) {
        const currentStaff = staffByBuilding.get(bld.id) || [];
        const targetStaff = Math.min(10, Math.max(1, bld.workers));
        const roleInfo = WORKPLACE_ROLES[bld.typeId] || { lead: 'Proprietor', staff: 'Worker' };
        const socialClassId = inferSocialClassId(bld, bRng);

        for (let s = currentStaff.length; s < targetStaff; s++) {
          const isLead = s === 0 && currentStaff.length === 0;
          const staffClassId = isLead ? socialClassId : socialClassId === 'patrician' ? 'equestrian' : bRng.chance(0.28) ? 'servile' : 'plebeian';
          const wCultureId = pickCultureForContext({ socialClassId: staffClassId, building: bld, workplace: bld }, bRng);
          const wNaming = getCultureNaming(wCultureId);
          const sex = bRng.chance(maleChanceForBuilding(bld.typeId)) ? 'M' : 'F';
          const given = bRng.pick(sex === 'M' ? wNaming.maleNames : wNaming.femaleNames);
          const surname = bRng.pick(wNaming.surnames);
          const livesOnSite = bld.typeId === 'barracks' || bld.typeId === 'lighthouse';
          const homeBld = livesOnSite ? bld : pickNearbyHome(bld, staffClassId, bRng);

          const worker = registerPerson({
            id: `p-staff-${bld.id}-${s}`,
            name: formatFullName(given, surname, wCultureId, sex),
            surname,
            cultureId: wCultureId,
            cultureName: getCultureShortName(wCultureId),
            religion: pickReligionForPerson(wCultureId, staffClassId, bld.typeId, bRng),
            sex,
            age: bRng.int(18, 54),
            lifeStage: 'Adult',
            socialClassId: staffClassId,
            socialClass: getClassLabel(staffClassId),
            employmentStatus: 'employed',
            occupation: localizeRoleBySex(isLead ? roleInfo.lead : roleInfo.staff, sex),
            isNotable: false,
            notableTitle: '',
            traits: pickTraits(bRng),
            hook: isLead && bRng.chance(0.28) ? buildStoryHook(null, { region, layout }, bRng) : '',
            householdId: null,
            homeBuildingId: homeBld ? homeBld.id : null,
            homeName: homeBld ? homeBld.name : 'City Quarters',
            workplaceBuildingId: bld.id,
            workplaceName: bld.name,
            streetId: homeBld ? homeBld.streetId : bld.streetId,
            streetName: homeBld ? homeBld.streetName : bld.streetName,
            districtId: homeBld ? homeBld.districtId : bld.districtId,
            districtName: homeBld ? homeBld.districtName : bld.districtName
          });
          currentStaff.push(worker.id);
        }

        // Link coworkers inside this workplace
        const staffIds = staffByBuilding.get(bld.id) || [];
        for (let i = 0; i < staffIds.length; i++) {
          for (let j = i + 1; j < Math.min(staffIds.length, i + 4); j++) {
            addRelation(staffIds[i], staffIds[j], 'coworker', 'Coworker', 'Coworker');
          }
        }
      }

      // 3. Link street neighbors & local tavern/social ties for residents of this building
      const resIds = residentsByBuilding.get(bld.id) || [];
      if (resIds.length > 0) {
        const primaryId = resIds[0];
        const streetPeers = (buildingsByStreet.get(bld.streetId) || []).filter((x) => x.id !== bld.id);
        if (streetPeers.length > 0) {
          const peerBld = bRng.pick(streetPeers);
          const peerRes = residentsByBuilding.get(peerBld.id) || [];
          if (peerRes.length > 0) {
            addRelation(primaryId, peerRes[0], 'neighbor', 'Street Neighbor', 'Street Neighbor');
          }
        }

        // Social tie to a notable or local innkeeper (small-world bridge!)
        if (notables.length > 0 && bRng.chance(0.45)) {
          const target = bRng.pick(notables);
          if (target.id !== primaryId) {
            const tieKind = bRng.pick([
              { a: 'Local Acquaintance', b: 'Local Acquaintance' },
              { a: 'Patron / Contact', b: 'Client' },
              { a: 'Tavern Regular', b: 'Known Local' },
              { a: 'Rival', b: 'Rival' }
            ]);
            addRelation(primaryId, target.id, 'social', tieKind.a, tieKind.b);
          }
        }
      }
    }

    // --- STEP A: Eagerly Generate Civic, Military, Religious, Maritime & Guild Notables ---
    const leaderTitles = getCulturalLeaderTitles(cultureId);
    const notableSpecs = [
      { typeIds: ['curia', 'basilica', 'domus'], title: leaderTitles.civic, cls: 'patrician' },
      { typeIds: ['watch_station', 'barracks', 'curia'], title: leaderTitles.watch, cls: 'equestrian' },
      { typeIds: ['barracks', 'watch_station'], title: leaderTitles.military, cls: 'patrician' },
      { typeIds: ['major_temple', 'neighborhood_shrine'], title: leaderTitles.religious, cls: 'patrician' },
      { typeIds: ['docks_wharf', 'shipwright', 'lighthouse'], title: 'Harbor Master', cls: 'equestrian' },
      { typeIds: ['moneychanger', 'merchant_house', 'macellum'], title: 'Master of the Trade Guild', cls: 'equestrian' },
      { typeIds: ['inn', 'caravanserai'], title: 'Prominent Innkeeper', cls: 'artisan' },
      { typeIds: ['public_baths', 'school_rhetoric', 'physician'], title: 'Civic Scholar & Physician', cls: 'patrician' },
      { typeIds: ['blacksmith', 'potter_kiln', 'weaver_tailor', 'bakery'], title: 'Master of Artisans', cls: 'artisan' }
    ];

    const usedNotableBuildings = new Set();
    const notableRng = rootRng.fork('notables');
    let watchCaptainId = null;

    for (let i = 0; i < notableSpecs.length; i++) {
      const spec = notableSpecs[i];
      let workBld = null;
      for (const tid of spec.typeIds) {
        const match = buildings.find((b) => b.typeId === tid && !usedNotableBuildings.has(b.id));
        if (match) {
          workBld = match;
          break;
        }
      }
      if (!workBld) continue;
      usedNotableBuildings.add(workBld.id);

      const livesAtWork = !workBld.isResidential && workBld.households > 0;
      const homeBld = livesAtWork ? workBld : pickNearbyHome(workBld, spec.cls, notableRng);
      if (!homeBld) continue;

      const hh = createHouseholdInBuilding(
        homeBld,
        0,
        {
          socialClassId: spec.cls,
          headOccupation: spec.title,
          headWorkplace: workBld,
          isNotable: true,
          notableTitle: spec.title,
          headAge: notableRng.int(34, 60)
        },
        notableRng
      );
      const leader = peopleById.get(hh.headId);
      if (leader) {
        notables.push(leader);
        if (spec.title === leaderTitles.watch) watchCaptainId = leader.id;
      }
    }

    // Add a prominent Underworld / Smuggler Boss notable for towns >= 1,200 pop
    if (popCount >= 1200) {
      const underworldHome =
        residentialBuildings.find((b) => (b.typeId === 'insula' || b.zone === 'harbor' || b.zone === 'extramural') && !usedNotableBuildings.has(b.id)) ||
        residentialBuildings.find((b) => !usedNotableBuildings.has(b.id));
      if (underworldHome) {
        usedNotableBuildings.add(underworldHome.id);
        const hangout = pickCriminalHangout(underworldHome, notableRng);
        const bossTitle =
          manifest.meta.terrainFeatures.includes('seashore') || manifest.meta.terrainFeatures.includes('river')
            ? 'Smuggler Ring Boss'
            : 'Underworld Syndicate Boss';
        const hh = createHouseholdInBuilding(
          underworldHome,
          0,
          {
            socialClassId: 'plebeian',
            employmentStatus: 'underworld',
            headOccupation: bossTitle,
            headWorkplace: hangout,
            isNotable: true,
            notableTitle: bossTitle,
            headAge: notableRng.int(30, 52)
          },
          notableRng
        );
        const boss = peopleById.get(hh.headId);
        if (boss) {
          notables.push(boss);
          if (watchCaptainId) {
            addRelation(boss.id, watchCaptainId, 'social', 'Bitter Nemesis (Watch)', 'Suspected Crime Boss');
          }
        }
      }
    }

    // Add a few extra Innkeepers as notables for medium+ cities
    if (innBuildings.length > 0) {
      for (const inn of innBuildings.slice(0, 3)) {
        if (usedNotableBuildings.has(inn.id)) continue;
        usedNotableBuildings.add(inn.id);
        const hh = createHouseholdInBuilding(
          inn,
          0,
          {
            socialClassId: 'artisan',
            headOccupation: `Keeper of ${inn.name}`,
            headWorkplace: inn,
            isNotable: true,
            notableTitle: `Keeper of ${inn.name}`
          },
          notableRng
        );
        const keeper = peopleById.get(hh.headId);
        if (keeper) notables.push(keeper);
      }
    }

    // Weave meaningful civic/political ties between the city's Notables!
    for (let i = 0; i < notables.length; i++) {
      for (let j = i + 1; j < notables.length; j++) {
        if (notableRng.chance(0.28)) {
          const tie = notableRng.pick([
            { a: 'Political Ally', b: 'Political Ally' },
            { a: 'Civic Rival', b: 'Civic Rival' },
            { a: 'Trade Partner', b: 'Trade Partner' },
            { a: 'Wary Colleague', b: 'Wary Colleague' }
          ]);
          addRelation(notables[i].id, notables[j].id, 'social', tie.a, tie.b);
        }
      }
    }

    // Hydrate notables' own workplaces immediately
    for (const n of notables) {
      if (n.workplaceBuildingId) hydrateBuilding(n.workplaceBuildingId);
      if (n.homeBuildingId) hydrateBuilding(n.homeBuildingId);
    }

    // --- STEP B: Eager Full Hydration for Small/Medium Towns (<= 4,500 pop) ---
    if (mode === 'eager') {
      for (let i = 0; i < buildings.length; i++) {
        hydrateBuilding(buildings[i].id);
      }
    }

    /**
     * Public API: Fetch residents, staff, and households for any building (lazily hydrates if needed!).
     */
    function getBuildingOccupants(buildingId) {
      hydrateBuilding(buildingId);
      const resIds = residentsByBuilding.get(buildingId) || [];
      const staffIds = staffByBuilding.get(buildingId) || [];
      const res = resIds.map((id) => peopleById.get(id)).filter(Boolean);
      const st = staffIds.map((id) => peopleById.get(id)).filter(Boolean);
      if (typeof popApi._applyPersonOverride === 'function') {
        for (let i = 0; i < res.length; i++) popApi._applyPersonOverride(res[i]);
        for (let i = 0; i < st.length; i++) popApi._applyPersonOverride(st[i]);
      }
      return { residents: res, staff: st };
    }

    /**
     * Public API: Fetch structured social graph for any person.
     */
    function getPersonRelations(personId) {
      const person = peopleById.get(personId);
      if (!person) return { family: [], coworkers: [], neighbors: [], social: [] };
      if (person.homeBuildingId) hydrateBuilding(person.homeBuildingId);
      if (person.workplaceBuildingId) hydrateBuilding(person.workplaceBuildingId);

      const raw = relationsByPerson.get(personId) || [];
      const out = { family: [], coworkers: [], neighbors: [], social: [] };
      for (const edge of raw) {
        const target = peopleById.get(edge.targetId);
        if (!target) continue;
        if (typeof popApi._applyPersonOverride === 'function') {
          popApi._applyPersonOverride(target);
        }
        const entry = { person: target, label: edge.label };
        if (edge.kind === 'family') out.family.push(entry);
        else if (edge.kind === 'coworker') out.coworkers.push(entry);
        else if (edge.kind === 'neighbor') out.neighbors.push(entry);
        else out.social.push(entry);
      }
      return out;
    }

    const popApi = {
      mode,
      eagerThreshold: EAGER_POP_THRESHOLD,
      notables,
      people,
      peopleById,
      hydratedBuildings,
      getBuildingOccupants,
      getPersonRelations,
      hydrateBuilding,
      _applyPersonOverride: null
    };
    return popApi;
  }

  CityGen.sim = CityGen.sim || {};
  CityGen.sim.generatePopulation = generatePopulation;
})(globalThis.CityGen = globalThis.CityGen || {});
