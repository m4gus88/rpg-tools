/**
 * Era Profile: Early Modern / Renaissance Era (c. 1500 – 1780 CE).
 * Pure structured data registered onto CityGen.data.eras['early_modern'].
 */
(function (CityGen) {
  'use strict';

  CityGen.registerEra({
    id: 'early_modern',
    name: 'Early Modern / Renaissance',
    shortName: 'Early Modern',
    periodLabel: 'c. 1500 – 1780 CE',
    order: 3,
    description:
      'Star-fortified Renaissance and Baroque cities featuring trace italienne bastions, printing houses, coffeehouses, chartered exchanges (bourses), universities, gunsmith foundries, opera playhouses, and global maritime trade.',

    populationBounds: {
      min: 150,
      max: 500000,
      defaultPop: 12000,
      presets: [
        { value: 600, label: '600' },
        { value: 3500, label: '3.5k' },
        { value: 15000, label: '15k' },
        { value: 60000, label: '60k' },
        { value: 250000, label: '250k' }
      ]
    },

    settlementTiers: [
      { maxPop: 700, id: 'vicus', label: 'Parish Village', densityPerHa: 85 },
      { maxPop: 2800, id: 'oppidum', label: 'Market Town', densityPerHa: 130 },
      { maxPop: 14000, id: 'municipium', label: 'Chartered City', densityPerHa: 185 },
      { maxPop: 65000, id: 'civitas', label: 'Provincial / Maritime Capital', densityPerHa: 240 },
      { maxPop: 9999999, id: 'metropolis', label: 'Imperial Metropolis', densityPerHa: 300 }
    ],

    demographics: {
      avgHouseholdSize: 4.6,
      householdSizeVariance: 0.35,
      ageDistribution: {
        child: 0.33,
        adult: 0.57,
        elder: 0.10
      },
      laborParticipation: {
        child: 0.12,
        adult: 0.81,
        elder: 0.28
      },
      security: {
        watch: {
          title: 'Civic Watch & Night Constables',
          perCapita: 210,
          minPop: 250,
          minCount: 2,
          roleModifiers: { capital: 1.4, trade_hub: 1.2, port: 1.25, fortress: 1.1 }
        },
        garrison: {
          title: 'Standing Musketeer & Artillery Garrison',
          perCapita: 260,
          minPop: 1600,
          minCount: 10,
          roleModifiers: { fortress: 4.5, capital: 2.1, port: 1.4, trade_hub: 1.0, agricultural: 0.35 },
          terrainModifiers: { mountains: 1.2, hills: 1.15, island: 1.3 }
        }
      },
      socialClasses: [
        { id: 'patrician', label: 'Aristocracy, Magistrates & Magnates', share: 0.03 },
        { id: 'equestrian', label: 'Merchant Bourgeoisie, Bankers & Scholars', share: 0.14 },
        { id: 'artisan', label: 'Master Artisans, Printers & Shopkeepers', share: 0.29 },
        { id: 'plebeian', label: 'Journeymen, Sailors & Wage Laborers', share: 0.44 },
        { id: 'servile', label: 'Domestic Servants & Indigent Poor', share: 0.10 }
      ],
      housing: {
        domusHouseholdCapacity: 1,
        tabernaHouseholdCapacity: 1,
        cottageHouseholdCapacity: 1,
        insulaMinPop: 2200,
        insulaHouseholdCapacity: 5,
        insulaShareAtLargePop: 0.44
      },
      genderRoles: {
        military: 1.0,
        watch: 1.0,
        civic_leader: 0.94,
        heavy_labor: 0.94,
        craft_metal_wood: 0.94,
        craft_general: 0.70,
        craft_textile: 0.36,
        hospitality: 0.46,
        trade: 0.74,
        religious: 0.68,
        medical: 0.62,
        household_head: 0.80,
        underworld_enforcer: 0.92,
        underworld_rogue: 0.62
      }
    },

    fortifications: {
      tiers: [
        {
          id: 'unwalled',
          maxPop: 750,
          name: 'Unfortified (Excise Toll Gates & Boundary Posts)',
          wallType: 'none',
          baseGates: 0,
          towerSpacingMeters: 0,
          description: 'Open market settlement marked by excise toll barriers, milestone markers, and coaching inns.'
        },
        {
          id: 'earthwork_palisade',
          maxPop: 2400,
          name: 'Earthen Rampart, Hornwork & Palisade',
          wallType: 'palisade',
          baseGates: 2,
          towerSpacingMeters: 95,
          description: 'Sloped turf-and-earth cannon ramparts reinforced with palisade stakes, a flooded ditch, and brick guardhouses.'
        },
        {
          id: 'bastion_fort',
          maxPop: 14000,
          name: 'Bastioned Curtain Wall (Trace Italienne)',
          wallType: 'bastion_fort',
          baseGates: 4,
          towerSpacingMeters: 80,
          description: 'Low, thick brick-and-earth ramparts with angled pentagonal artillery bastions, broad glacis, and wet moat.'
        },
        {
          id: 'star_fort_citadel',
          maxPop: 65000,
          name: 'Star-Fort Curtain & Artillery Citadel',
          wallType: 'star_fort',
          baseGates: 5,
          towerSpacingMeters: 75,
          description: 'Full trace italienne star-fortress perimeter anchored by a pentagonal garrison citadel overlooking city approaches.'
        },
        {
          id: 'double_star_fort',
          maxPop: 9999999,
          name: 'Concentric Star-Fortress, Ravelins & Citadel',
          wallType: 'double_star_fort',
          baseGates: 6,
          towerSpacingMeters: 70,
          description: 'Vauban-grade layered artillery fortifications with outer ravelins, hornworks, wet moats, and vaulted casemates.'
        }
      ],
      roleTierShift: {
        fortress: 2,
        capital: 1,
        port: 1,
        trade_hub: 0,
        mining: 0,
        religious: 0,
        agricultural: -1
      }
    },

    categories: [
      { id: 'civic', label: 'Civic, Learning & Print' },
      { id: 'religious', label: 'Churches & Foundations' },
      { id: 'military', label: 'Fortress, Arsenal & Watch' },
      { id: 'food', label: 'Food, Markets & Brewing' },
      { id: 'craft', label: 'Artisans, Foundries & Guilds' },
      { id: 'trade', label: 'Bourses, Banks & Commerce' },
      { id: 'hospitality', label: 'Coffeehouses, Inns & Opera' },
      { id: 'maritime', label: 'Admiralty, Docks & Shipping' },
      { id: 'extractive', label: 'Quarries, Mills & Yards' }
    ],

    buildings: [
      // --- CIVIC, LEARNING & PRINT ---
      {
        id: 'forum',
        name: 'Grand Plaza / Parade Square',
        classicalName: 'Piazza Maggiore',
        category: 'civic',
        minPop: 150,
        maxCount: 2,
        perCapita: 28000,
        workersPerUnit: 5,
        placement: { zone: 'center', prefers: ['flat'] },
        continuity: { endurance: 'very_high', ruinPotential: false }
      },
      {
        id: 'curia',
        name: 'City Hall / Palazzo Pubblico',
        classicalName: 'Hôtel de Ville',
        category: 'civic',
        minPop: 600,
        maxCount: 1,
        perCapita: 18000,
        workersPerUnit: 14,
        placement: { zone: 'center', prefers: ['forum'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },
      {
        id: 'basilica',
        name: 'High Court & Chancellery',
        classicalName: 'Palais de Justice',
        category: 'civic',
        minPop: 3500,
        maxCount: 2,
        perCapita: 22000,
        workersPerUnit: 18,
        roleModifiers: { capital: 1.7, trade_hub: 1.2 },
        placement: { zone: 'center', prefers: ['forum'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'printing_house',
        name: 'Printing Press & Bookshop',
        classicalName: 'Officina Typographica',
        category: 'civic',
        minPop: 1200,
        perCapita: 4500,
        workersPerUnit: 7,
        roleModifiers: { capital: 1.7, trade_hub: 1.45, religious: 1.25 },
        placement: { zone: 'inner', prefers: ['forum', 'main_road'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'university',
        name: 'University & Collegium',
        classicalName: 'Universitas',
        category: 'civic',
        minPop: 8000,
        maxCount: 2,
        perCapita: 34000,
        workersPerUnit: 26,
        roleModifiers: { capital: 1.8, religious: 1.5 },
        placement: { zone: 'inner', prefers: ['quiet', 'high_ground'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },
      {
        id: 'school_rhetoric',
        name: 'Academy & Grammar School',
        classicalName: 'Collegium',
        category: 'civic',
        minPop: 1400,
        perCapita: 5200,
        workersPerUnit: 5,
        roleModifiers: { capital: 1.4, trade_hub: 1.2 },
        placement: { zone: 'inner', prefers: ['residential_rich'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'physician',
        name: 'Apothecary & Barber-Surgeon',
        classicalName: 'Spezieria',
        category: 'civic',
        minPop: 450,
        perCapita: 1650,
        workersPerUnit: 3,
        placement: { zone: 'any', prefers: ['main_road'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'aqueduct_cistern',
        name: 'Municipal Conduit & Waterworks',
        classicalName: 'Fontana Pubblica',
        category: 'civic',
        minPop: 4000,
        maxCount: 2,
        perCapita: 24000,
        workersPerUnit: 7,
        terrainModifiers: { desert: 1.6, hills: 1.2, river: 0.9 },
        placement: { zone: 'high_ground', prefers: ['hills'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },
      {
        id: 'public_fountain',
        name: 'Baroque Plaza Fountain & Pump',
        classicalName: 'Fontana',
        category: 'civic',
        minPop: 350,
        perCapita: 1800,
        workersPerUnit: 1,
        placement: { zone: 'any', prefers: ['crossroads'] },
        continuity: { endurance: 'high', ruinPotential: false }
      },
      {
        id: 'necropolis',
        name: 'Parish Cemetery & Vaults',
        classicalName: 'Camposanto',
        category: 'civic',
        minPop: 200,
        maxCount: 3,
        perCapita: 14000,
        workersPerUnit: 3,
        placement: { zone: 'extramural', prefers: ['main_road_outside_gate'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },

      // --- RELIGIOUS ---
      {
        id: 'major_temple',
        name: 'Cathedral / Baroque Basilica',
        classicalName: 'Duomo',
        category: 'religious',
        minPop: 900,
        maxCount: 3,
        perCapita: 15000,
        workersPerUnit: 18,
        roleModifiers: { religious: 2.0, capital: 1.4 },
        placement: { zone: 'center', prefers: ['high_ground', 'forum'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },
      {
        id: 'monastery',
        name: 'Seminary / Confraternity Abbey',
        classicalName: 'Convento',
        category: 'religious',
        minPop: 2200,
        maxCount: 2,
        perCapita: 18000,
        workersPerUnit: 15,
        roleModifiers: { religious: 2.0 },
        placement: { zone: 'inner', prefers: ['quiet', 'high_ground'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'neighborhood_shrine',
        name: 'Parish Church & Chapel',
        classicalName: 'Parrocchia',
        category: 'religious',
        minPop: 200,
        perCapita: 1900,
        workersPerUnit: 3,
        roleModifiers: { religious: 1.5 },
        placement: { zone: 'any', prefers: ['crossroads'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },

      // --- MILITARY & WATCH ---
      {
        id: 'watch_station',
        name: 'Constabulary & Guardhouse',
        classicalName: 'Corps de Garde',
        category: 'military',
        minPop: 550,
        perCapita: 3200,
        workersPerUnit: 8,
        roleModifiers: { capital: 1.4, port: 1.25, fortress: 1.3 },
        placement: { zone: 'gate_or_center', prefers: ['gates', 'main_road'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'barracks',
        name: 'Citadel Barracks & Arsenal',
        classicalName: 'Arsenale',
        category: 'military',
        minPop: 1600,
        maxCount: 4,
        perCapita: 14000,
        workersPerUnit: 24,
        roleModifiers: { fortress: 2.6, capital: 1.6, port: 1.3 },
        placement: { zone: 'citadel_or_wall', prefers: ['high_ground', 'wall'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },

      // --- FOOD & MARKETS ---
      {
        id: 'macellum',
        name: 'Covered Market Hall & Weigh House',
        classicalName: 'Halle / Waag',
        category: 'food',
        minPop: 1200,
        maxCount: 3,
        perCapita: 12000,
        workersPerUnit: 14,
        roleModifiers: { trade_hub: 1.5, port: 1.3 },
        placement: { zone: 'center', prefers: ['forum', 'main_road'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'granary',
        name: 'Municipal Granary & Storehouse',
        classicalName: 'Magazzino',
        category: 'food',
        minPop: 800,
        perCapita: 6200,
        workersPerUnit: 8,
        roleModifiers: { agricultural: 1.4, port: 1.3, fortress: 1.5 },
        placement: { zone: 'outer_or_harbor', prefers: ['harbor', 'river', 'gates'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'bakery',
        name: 'Bakery & Confectioner',
        classicalName: 'Boulangerie',
        category: 'food',
        minPop: 150,
        perCapita: 620,
        workersPerUnit: 4,
        placement: { zone: 'any', prefers: ['main_road'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'butcher',
        name: 'Butcher & Victualler',
        classicalName: 'Boucherie',
        category: 'food',
        minPop: 250,
        perCapita: 1050,
        workersPerUnit: 3,
        placement: { zone: 'market_or_outer', prefers: ['river'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'oil_wine_press',
        name: 'Brewery, Distillery & Vintner',
        classicalName: 'Brasserie',
        category: 'food',
        minPop: 300,
        perCapita: 1550,
        workersPerUnit: 5,
        terrainModifiers: { hills: 1.35, plains: 1.25 },
        placement: { zone: 'outer', prefers: ['river', 'gates'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'fishmonger',
        name: 'Fish Market & Smokehouse',
        classicalName: 'Pescheria',
        category: 'food',
        minPop: 200,
        perCapita: 1200,
        workersPerUnit: 3,
        requiresAnyTerrain: ['seashore', 'river', 'lake', 'island'],
        terrainModifiers: { seashore: 1.7, island: 1.9, river: 0.9 },
        placement: { zone: 'waterfront', prefers: ['harbor', 'river'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },

      // --- CRAFTS & FOUNDRIES ---
      {
        id: 'blacksmith',
        name: 'Blacksmith & Ironmonger',
        classicalName: 'Ferronnerie',
        category: 'craft',
        minPop: 150,
        perCapita: 950,
        workersPerUnit: 4,
        placement: { zone: 'artisan_or_gate', prefers: ['gates', 'main_road'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'gunsmith_foundry',
        name: 'Gunsmith & Cannon Foundry',
        classicalName: 'Fonderie d\'Armes',
        category: 'craft',
        minPop: 1500,
        perCapita: 5200,
        workersPerUnit: 8,
        roleModifiers: { fortress: 2.3, capital: 1.5, port: 1.35, mining: 1.4 },
        placement: { zone: 'artisan_or_outer', prefers: ['wall', 'river'] },
        continuity: { endurance: 'medium', ruinPotential: true }
      },
      {
        id: 'carpenter_mason',
        name: 'Joiner, Cabinetmaker & Mason',
        classicalName: 'Menuiserie',
        category: 'craft',
        minPop: 200,
        perCapita: 1050,
        workersPerUnit: 5,
        placement: { zone: 'artisan', prefers: ['main_road'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'weaver_tailor',
        name: 'Draper, Silk Weaver & Tailor',
        classicalName: 'Draperie',
        category: 'craft',
        minPop: 200,
        perCapita: 780,
        workersPerUnit: 5,
        roleModifiers: { trade_hub: 1.4, capital: 1.3 },
        placement: { zone: 'any', prefers: ['main_road'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'shoemaker',
        name: 'Cordwainer & Saddler',
        classicalName: 'Cordonnerie',
        category: 'craft',
        minPop: 180,
        perCapita: 820,
        workersPerUnit: 3,
        placement: { zone: 'any', prefers: ['main_road'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'fuller_dyer',
        name: 'Cloth Dyer & Finishing Works',
        classicalName: 'Teinturerie',
        category: 'craft',
        minPop: 600,
        perCapita: 2300,
        workersPerUnit: 6,
        terrainModifiers: { river: 1.45, lake: 1.2 },
        placement: { zone: 'industrial_water', prefers: ['river', 'downwind'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'tanner',
        name: 'Tannery & Leatherworks',
        classicalName: 'Tannerie',
        category: 'craft',
        minPop: 450,
        perCapita: 2200,
        workersPerUnit: 6,
        terrainModifiers: { river: 1.4, plains: 1.2 },
        placement: { zone: 'extramural_water', prefers: ['river', 'downwind', 'extramural'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'potter_kiln',
        name: 'Porcelain, Faience & Brick Kiln',
        classicalName: 'Faïencerie',
        category: 'craft',
        minPop: 350,
        perCapita: 1850,
        workersPerUnit: 6,
        placement: { zone: 'outer', prefers: ['river', 'extramural'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'glass_jeweler',
        name: 'Clockmaker, Optician & Goldsmith',
        classicalName: 'Horlogerie',
        category: 'craft',
        minPop: 1400,
        perCapita: 3600,
        workersPerUnit: 4,
        roleModifiers: { capital: 1.65, trade_hub: 1.45 },
        placement: { zone: 'inner', prefers: ['forum', 'residential_rich'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },

      // --- TRADE, BOURSES & BANKING ---
      {
        id: 'customs_bourse',
        name: 'Chartered Exchange & Customs House',
        classicalName: 'Bourse / Dogana',
        category: 'trade',
        minPop: 2500,
        maxCount: 2,
        perCapita: 18000,
        workersPerUnit: 16,
        roleModifiers: { port: 2.0, trade_hub: 1.9, capital: 1.4 },
        placement: { zone: 'center_or_harbor', prefers: ['harbor', 'forum'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },
      {
        id: 'moneychanger',
        name: 'Merchant Bank & Counting House',
        classicalName: 'Banco',
        category: 'trade',
        minPop: 1200,
        perCapita: 4200,
        workersPerUnit: 5,
        roleModifiers: { trade_hub: 1.7, port: 1.5, capital: 1.5 },
        placement: { zone: 'center', prefers: ['forum'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'merchant_house',
        name: 'Chartered Trading Company & Warehouse',
        classicalName: 'Comptoir',
        category: 'trade',
        minPop: 600,
        perCapita: 2100,
        workersPerUnit: 8,
        roleModifiers: { trade_hub: 1.6, port: 1.7 },
        placement: { zone: 'inner_or_harbor', prefers: ['harbor', 'main_road'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'caravanserai',
        name: 'Coaching Depot & Post House',
        classicalName: 'Poste aux Chevaux',
        category: 'trade',
        minPop: 900,
        perCapita: 4800,
        workersPerUnit: 8,
        terrainModifiers: { desert: 2.0, plains: 1.3 },
        roleModifiers: { trade_hub: 1.6, capital: 1.3 },
        placement: { zone: 'gate', prefers: ['gates', 'extramural'] },
        continuity: { endurance: 'medium', ruinPotential: true }
      },

      // --- HOSPITALITY, COFFEEHOUSES & OPERA ---
      {
        id: 'coffeehouse',
        name: 'Coffeehouse & Literary Salon',
        classicalName: 'Kaffeehaus',
        category: 'hospitality',
        minPop: 1000,
        perCapita: 2400,
        workersPerUnit: 5,
        roleModifiers: { capital: 1.7, trade_hub: 1.6, port: 1.4 },
        placement: { zone: 'inner', prefers: ['forum', 'main_road'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'inn',
        name: 'Coaching Inn & Tavern',
        classicalName: 'Auberge',
        category: 'hospitality',
        minPop: 180,
        perCapita: 950,
        workersPerUnit: 5,
        placement: { zone: 'gate_or_harbor', prefers: ['gates', 'harbor', 'main_road'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'thermopolium',
        name: 'Alehouse & Eating Ordinary',
        classicalName: 'Cabaret',
        category: 'hospitality',
        minPop: 250,
        perCapita: 900,
        workersPerUnit: 3,
        placement: { zone: 'any', prefers: ['main_road'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'theatre',
        name: 'Opera House & Playhouse',
        classicalName: 'Teatro',
        category: 'hospitality',
        minPop: 5000,
        maxCount: 2,
        perCapita: 28000,
        workersPerUnit: 16,
        roleModifiers: { capital: 1.9, trade_hub: 1.3 },
        placement: { zone: 'inner', prefers: ['forum', 'residential_rich'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'public_baths',
        name: 'Spa Bathhouse / Hammam',
        classicalName: 'Bagno',
        category: 'hospitality',
        minPop: 2500,
        perCapita: 9500,
        workersPerUnit: 7,
        placement: { zone: 'inner', prefers: ['river'] },
        continuity: { endurance: 'medium', ruinPotential: true }
      },

      // --- MARITIME ---
      {
        id: 'docks_wharf',
        name: 'Stone Quays & Admiralty Docks',
        classicalName: 'Quai Maritime',
        category: 'maritime',
        minPop: 350,
        perCapita: 3800,
        workersPerUnit: 16,
        requiresAnyTerrain: ['seashore', 'river', 'lake', 'island'],
        terrainModifiers: { seashore: 1.8, island: 2.0, river: 1.0 },
        roleModifiers: { port: 2.0, trade_hub: 1.3 },
        placement: { zone: 'waterfront', prefers: ['harbor', 'river'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },
      {
        id: 'shipwright',
        name: 'Admiralty Shipyard & Rope-Walk',
        classicalName: 'Chantier Naval',
        category: 'maritime',
        minPop: 800,
        perCapita: 6200,
        workersPerUnit: 18,
        requiresAnyTerrain: ['seashore', 'island', 'river'],
        terrainModifiers: { seashore: 1.7, island: 1.9, forest: 1.35 },
        roleModifiers: { port: 2.0 },
        placement: { zone: 'waterfront', prefers: ['harbor'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'lighthouse',
        name: 'Harbor Lighthouse & Signal Battery',
        classicalName: 'Phare',
        category: 'maritime',
        minPop: 1400,
        maxCount: 2,
        perCapita: 22000,
        workersPerUnit: 6,
        requiresAnyTerrain: ['seashore', 'island'],
        roleModifiers: { port: 1.6 },
        placement: { zone: 'waterfront', prefers: ['harbor', 'coast'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },

      // --- EXTRACTIVE & MILLS ---
      {
        id: 'quarry_mine',
        name: 'Quarry, Mine & Ore Stamp Mill',
        classicalName: 'Carrière',
        category: 'extractive',
        minPop: 350,
        perCapita: 4200,
        workersPerUnit: 16,
        requiresAnyTerrain: ['mountains', 'hills'],
        terrainModifiers: { mountains: 1.9, hills: 1.2 },
        roleModifiers: { mining: 2.4 },
        placement: { zone: 'extramural', prefers: ['mountains', 'hills'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'timber_yard',
        name: 'Wind/Water Sawmill & Lumber Yard',
        classicalName: 'Scierie',
        category: 'extractive',
        minPop: 250,
        perCapita: 3600,
        workersPerUnit: 10,
        requiresAnyTerrain: ['forest', 'river'],
        terrainModifiers: { forest: 1.8, river: 1.25 },
        placement: { zone: 'extramural', prefers: ['forest', 'river'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'salt_works',
        name: 'Salt Evaporation Works & Brine House',
        classicalName: 'Saline',
        category: 'extractive',
        minPop: 300,
        perCapita: 4800,
        workersPerUnit: 12,
        requiresAnyTerrain: ['seashore', 'marsh', 'island'],
        placement: { zone: 'extramural', prefers: ['coast', 'marsh'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      }
    ]
  });
})(globalThis.CityGen = globalThis.CityGen || {});
