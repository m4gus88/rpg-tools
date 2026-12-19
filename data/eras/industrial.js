/**
 * Era Profile: Industrial / 19th Century Era (c. 1815 – 1914 CE).
 * Pure structured data registered onto CityGen.data.eras['industrial'].
 */
(function (CityGen) {
  'use strict';

  CityGen.registerEra({
    id: 'industrial',
    name: 'Industrial / 19th Century',
    shortName: 'Industrial',
    periodLabel: 'c. 1815 – 1914 CE',
    order: 4,
    description:
      'Steam-powered rail cities defined by iron-and-glass railway termini, brick factories and mills, gaslit ring boulevards replacing demolished ramparts, metropolitan police precincts, telegraph bureaus, charity hospitals, and teeming worker tenements.',

    populationBounds: {
      min: 500,
      max: 2000000,
      defaultPop: 45000,
      presets: [
        { value: 2500, label: '2.5k' },
        { value: 15000, label: '15k' },
        { value: 65000, label: '65k' },
        { value: 250000, label: '250k' },
        { value: 1000000, label: '1M' }
      ]
    },

    settlementTiers: [
      { maxPop: 3000, id: 'vicus', label: 'Rail & Mill Town', densityPerHa: 95 },
      { maxPop: 18000, id: 'oppidum', label: 'Industrial Borough', densityPerHa: 155 },
      { maxPop: 85000, id: 'municipium', label: 'Manufacturing City', densityPerHa: 225 },
      { maxPop: 350000, id: 'civitas', label: 'Regional Metropolis', densityPerHa: 290 },
      { maxPop: 9999999, id: 'metropolis', label: 'Imperial World City', densityPerHa: 360 }
    ],

    demographics: {
      avgHouseholdSize: 4.4,
      householdSizeVariance: 0.4,
      ageDistribution: {
        child: 0.32,
        adult: 0.59,
        elder: 0.09
      },
      laborParticipation: {
        child: 0.14,
        adult: 0.82,
        elder: 0.28
      },
      security: {
        watch: {
          title: 'Metropolitan Police Constabulary',
          perCapita: 280,
          minPop: 500,
          minCount: 4,
          roleModifiers: { capital: 1.45, trade_hub: 1.2, port: 1.25, fortress: 1.1 }
        },
        garrison: {
          title: 'Regimental Garrison & Artillery Corps',
          perCapita: 420,
          minPop: 5000,
          minCount: 15,
          roleModifiers: { fortress: 4.5, capital: 2.0, port: 1.35, trade_hub: 0.9, agricultural: 0.3 },
          terrainModifiers: { mountains: 1.2, island: 1.3 }
        }
      },
      socialClasses: [
        { id: 'patrician', label: 'Industrialists, Aristocracy & Magnates', share: 0.025 },
        { id: 'equestrian', label: 'Bourgeoisie, Engineers, Bankers & Clerks', share: 0.165 },
        { id: 'artisan', label: 'Skilled Mechanics, Machinists & Shopkeepers', share: 0.26 },
        { id: 'plebeian', label: 'Factory Operatives, Railmen & Dockers', share: 0.48 },
        { id: 'servile', label: 'Domestic Staff & Indigent Casual Labor', share: 0.07 }
      ],
      housing: {
        domusHouseholdCapacity: 1,
        tabernaHouseholdCapacity: 1,
        cottageHouseholdCapacity: 1,
        insulaMinPop: 1800,
        insulaHouseholdCapacity: 8,
        insulaShareAtLargePop: 0.58
      },
      genderRoles: {
        military: 1.0,
        watch: 0.98,
        civic_leader: 0.92,
        heavy_labor: 0.90,
        craft_metal_wood: 0.92,
        craft_general: 0.66,
        craft_textile: 0.28,
        hospitality: 0.44,
        trade: 0.68,
        religious: 0.70,
        medical: 0.52,
        household_head: 0.78,
        underworld_enforcer: 0.90,
        underworld_rogue: 0.60
      }
    },

    fortifications: {
      tiers: [
        {
          id: 'unwalled',
          maxPop: 12000,
          name: 'Open Municipal Limits & Rail Yards',
          wallType: 'none',
          baseGates: 0,
          towerSpacingMeters: 0,
          description: 'Unwalled 19th-century rail and mill town ringed by brickyards, railway sidings, and suburban terraces.'
        },
        {
          id: 'ring_boulevard',
          maxPop: 220000,
          name: 'Grand Ring Boulevard & Excise Barrier',
          wallType: 'ring_boulevard',
          baseGates: 4,
          towerSpacingMeters: 0,
          description: 'Former fortifications demolished to create a wide tree-lined circular boulevard, public parks, and municipal octroi toll kiosks.'
        },
        {
          id: 'detached_forts',
          maxPop: 9999999,
          name: 'Ring Boulevard & Outer Detached Masonry Forts',
          wallType: 'detached_forts',
          baseGates: 6,
          towerSpacingMeters: 160,
          description: 'Inner urban ring boulevard backed by an outer defensive belt of polygonal brick-and-concrete casemated forts connected by military rail.'
        }
      ],
      roleTierShift: {
        fortress: 2,
        capital: 1,
        port: 0,
        trade_hub: 0,
        mining: 0,
        religious: 0,
        agricultural: -1
      }
    },

    categories: [
      { id: 'civic', label: 'Civic, Rail, Post & Health' },
      { id: 'religious', label: 'Cathedrals & Churches' },
      { id: 'military', label: 'Police & Regimental Barracks' },
      { id: 'food', label: 'Markets, Bakeries & Breweries' },
      { id: 'craft', label: 'Steam Factories & Workshops' },
      { id: 'trade', label: 'Exchanges, Banks & Arcades' },
      { id: 'hospitality', label: 'Cafés, Hotels & Music Halls' },
      { id: 'maritime', label: 'Steam Docks & Shipyards' },
      { id: 'extractive', label: 'Gasworks, Mines & Coal Yards' }
    ],

    buildings: [
      // --- CIVIC, RAIL, POST & HEALTH ---
      {
        id: 'forum',
        name: 'Central Civic Square & Monument',
        classicalName: 'Place Centrale',
        category: 'civic',
        minPop: 500,
        maxCount: 2,
        perCapita: 65000,
        workersPerUnit: 6,
        placement: { zone: 'center', prefers: ['flat'] },
        continuity: { endurance: 'very_high', ruinPotential: false }
      },
      {
        id: 'rail_station',
        name: 'Central Railway Terminus & Depot',
        classicalName: 'Gare Centrale',
        category: 'civic',
        minPop: 1500,
        maxCount: 3,
        perCapita: 55000,
        workersPerUnit: 32,
        roleModifiers: { capital: 1.6, trade_hub: 1.5, port: 1.35, mining: 1.4 },
        placement: { zone: 'inner_or_gate', prefers: ['main_road', 'gates'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },
      {
        id: 'curia',
        name: 'Municipal Town Hall & Guildhall',
        classicalName: 'Rathaus',
        category: 'civic',
        minPop: 1000,
        maxCount: 1,
        perCapita: 35000,
        workersPerUnit: 24,
        placement: { zone: 'center', prefers: ['forum'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },
      {
        id: 'basilica',
        name: 'Law Courts & Municipal Registry',
        classicalName: 'Palais de Justice',
        category: 'civic',
        minPop: 6000,
        maxCount: 2,
        perCapita: 45000,
        workersPerUnit: 22,
        roleModifiers: { capital: 1.8 },
        placement: { zone: 'center', prefers: ['forum'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'telegraph_post',
        name: 'General Post & Telegraph Office',
        classicalName: 'Telegraph Bureau',
        category: 'civic',
        minPop: 1500,
        maxCount: 4,
        perCapita: 16000,
        workersPerUnit: 14,
        roleModifiers: { capital: 1.5, trade_hub: 1.5, port: 1.3 },
        placement: { zone: 'center', prefers: ['forum', 'main_road'] },
        continuity: { endurance: 'high', ruinPotential: false }
      },
      {
        id: 'hospital',
        name: 'Municipal Hospital & Charity Infirmary',
        classicalName: 'Hôpital Général',
        category: 'civic',
        minPop: 3500,
        maxCount: 3,
        perCapita: 28000,
        workersPerUnit: 26,
        roleModifiers: { capital: 1.4, port: 1.25 },
        placement: { zone: 'inner', prefers: ['quiet', 'high_ground'] },
        continuity: { endurance: 'high', ruinPotential: false }
      },
      {
        id: 'printing_house',
        name: 'Daily Newspaper & Rotary Press',
        classicalName: 'Gazette Press',
        category: 'civic',
        minPop: 2000,
        perCapita: 9500,
        workersPerUnit: 16,
        roleModifiers: { capital: 1.8, trade_hub: 1.5 },
        placement: { zone: 'inner', prefers: ['forum', 'main_road'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'university',
        name: 'University & Polytechnic Institute',
        classicalName: 'Polytechnikum',
        category: 'civic',
        minPop: 14000,
        maxCount: 2,
        perCapita: 75000,
        workersPerUnit: 34,
        roleModifiers: { capital: 1.8 },
        placement: { zone: 'inner', prefers: ['quiet', 'high_ground'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },
      {
        id: 'school_rhetoric',
        name: 'Public Board School & Lyceum',
        classicalName: 'Lycée',
        category: 'civic',
        minPop: 1200,
        perCapita: 6200,
        workersPerUnit: 8,
        placement: { zone: 'any', prefers: ['residential_rich'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'physician',
        name: 'Chemist, Dispensary & Surgery',
        classicalName: 'Apotheke',
        category: 'civic',
        minPop: 500,
        perCapita: 2600,
        workersPerUnit: 4,
        placement: { zone: 'any', prefers: ['main_road'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'aqueduct_cistern',
        name: 'Steam Pumping Station & Waterworks',
        classicalName: 'Reservoir Tower',
        category: 'civic',
        minPop: 6000,
        maxCount: 2,
        perCapita: 45000,
        workersPerUnit: 10,
        placement: { zone: 'high_ground', prefers: ['hills', 'river'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'necropolis',
        name: 'Garden Cemetery & Mausoleums',
        classicalName: 'Cimetière',
        category: 'civic',
        minPop: 500,
        maxCount: 3,
        perCapita: 35000,
        workersPerUnit: 4,
        placement: { zone: 'extramural', prefers: ['main_road_outside_gate'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },

      // --- RELIGIOUS ---
      {
        id: 'major_temple',
        name: 'Historic Cathedral / Grand Church',
        classicalName: 'Cathedral',
        category: 'religious',
        minPop: 1800,
        maxCount: 3,
        perCapita: 35000,
        workersPerUnit: 14,
        roleModifiers: { religious: 2.0, capital: 1.3 },
        placement: { zone: 'center', prefers: ['high_ground', 'forum'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },
      {
        id: 'neighborhood_shrine',
        name: 'Parish Church & Mission Chapel',
        classicalName: 'Chapel',
        category: 'religious',
        minPop: 500,
        perCapita: 3800,
        workersPerUnit: 3,
        placement: { zone: 'any', prefers: ['crossroads'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },

      // --- POLICE & MILITARY ---
      {
        id: 'watch_station',
        name: 'Metropolitan Police Precinct',
        classicalName: 'Precinct House',
        category: 'military',
        minPop: 800,
        perCapita: 5800,
        workersPerUnit: 14,
        roleModifiers: { capital: 1.4, port: 1.3 },
        placement: { zone: 'gate_or_center', prefers: ['main_road', 'gates'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'barracks',
        name: 'Regimental Barracks & Drill Armory',
        classicalName: 'Kaserne',
        category: 'military',
        minPop: 4500,
        maxCount: 4,
        perCapita: 35000,
        workersPerUnit: 34,
        roleModifiers: { fortress: 2.8, capital: 1.7, port: 1.3 },
        placement: { zone: 'citadel_or_wall', prefers: ['high_ground', 'wall'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },

      // --- FOOD & MARKETS ---
      {
        id: 'macellum',
        name: 'Iron-and-Glass Covered Market Hall',
        classicalName: 'Les Halles',
        category: 'food',
        minPop: 2200,
        maxCount: 3,
        perCapita: 24000,
        workersPerUnit: 20,
        placement: { zone: 'center', prefers: ['forum', 'main_road'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'granary',
        name: 'Steam Flour Mill & Grain Silos',
        classicalName: 'Grain Elevator',
        category: 'food',
        minPop: 1500,
        perCapita: 14000,
        workersPerUnit: 14,
        placement: { zone: 'outer_or_harbor', prefers: ['harbor', 'river', 'gates'] },
        continuity: { endurance: 'medium', ruinPotential: true }
      },
      {
        id: 'bakery',
        name: 'Bakery & Confectionery',
        classicalName: 'Patisserie',
        category: 'food',
        minPop: 500,
        perCapita: 1400,
        workersPerUnit: 5,
        placement: { zone: 'any', prefers: ['main_road'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'butcher',
        name: 'Butcher & Provisioner',
        classicalName: 'Abattoir',
        category: 'food',
        minPop: 500,
        perCapita: 2100,
        workersPerUnit: 4,
        placement: { zone: 'market_or_outer', prefers: ['river'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'oil_wine_press',
        name: 'Steam Brewery & Distillery',
        classicalName: 'Brauerei',
        category: 'food',
        minPop: 900,
        perCapita: 5200,
        workersPerUnit: 14,
        placement: { zone: 'outer', prefers: ['river', 'gates'] },
        continuity: { endurance: 'medium', ruinPotential: true }
      },
      {
        id: 'fishmonger',
        name: 'Fish Market & Cannery',
        classicalName: 'Fish Wharf',
        category: 'food',
        minPop: 500,
        perCapita: 3400,
        workersPerUnit: 8,
        requiresAnyTerrain: ['seashore', 'river', 'lake', 'island'],
        placement: { zone: 'waterfront', prefers: ['harbor', 'river'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },

      // --- STEAM FACTORIES & WORKSHOPS ---
      {
        id: 'steam_factory',
        name: 'Steam Textile Mill / Ironworks Factory',
        classicalName: 'Manufactory',
        category: 'craft',
        minPop: 1200,
        perCapita: 4200,
        workersPerUnit: 46,
        roleModifiers: { mining: 1.7, trade_hub: 1.4, port: 1.35, agricultural: 0.6 },
        terrainModifiers: { river: 1.35, mountains: 1.25 },
        placement: { zone: 'industrial_water', prefers: ['river', 'downwind', 'extramural'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'gunsmith_foundry',
        name: 'Steel Foundry & Machine Works',
        classicalName: 'Iron Foundry',
        category: 'craft',
        minPop: 2500,
        perCapita: 9200,
        workersPerUnit: 32,
        roleModifiers: { fortress: 2.0, mining: 1.8, port: 1.4 },
        placement: { zone: 'industrial_water', prefers: ['river', 'extramural'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'blacksmith',
        name: 'Machine Shop, Farrier & Ironmonger',
        classicalName: 'Ironworks',
        category: 'craft',
        minPop: 500,
        perCapita: 2400,
        workersPerUnit: 6,
        placement: { zone: 'artisan_or_gate', prefers: ['gates', 'main_road'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'carpenter_mason',
        name: 'Builder\'s Yard & Coachworks',
        classicalName: 'Coachbuilder',
        category: 'craft',
        minPop: 500,
        perCapita: 2800,
        workersPerUnit: 8,
        placement: { zone: 'artisan', prefers: ['main_road'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'weaver_tailor',
        name: 'Haberdasher, Tailor & Milliner',
        classicalName: 'Atelier',
        category: 'craft',
        minPop: 500,
        perCapita: 1800,
        workersPerUnit: 6,
        placement: { zone: 'any', prefers: ['main_road'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'shoemaker',
        name: 'Bootmaker & Harness Shop',
        classicalName: 'Saddlery',
        category: 'craft',
        minPop: 500,
        perCapita: 2200,
        workersPerUnit: 4,
        placement: { zone: 'any', prefers: ['main_road'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'tanner',
        name: 'Chemical Tannery & Leather Works',
        classicalName: 'Tannery',
        category: 'craft',
        minPop: 1400,
        perCapita: 7800,
        workersPerUnit: 16,
        placement: { zone: 'extramural_water', prefers: ['river', 'downwind', 'extramural'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'glass_jeweler',
        name: 'Watchmaker, Photographer & Jeweler',
        classicalName: 'Optician',
        category: 'craft',
        minPop: 1800,
        perCapita: 5500,
        workersPerUnit: 5,
        placement: { zone: 'inner', prefers: ['forum', 'residential_rich'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },

      // --- TRADE, EXCHANGES & ARCADES ---
      {
        id: 'customs_bourse',
        name: 'Stock & Commodity Exchange',
        classicalName: 'Bourse',
        category: 'trade',
        minPop: 6000,
        maxCount: 2,
        perCapita: 45000,
        workersPerUnit: 28,
        roleModifiers: { capital: 1.7, trade_hub: 1.9, port: 1.6 },
        placement: { zone: 'center', prefers: ['forum'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },
      {
        id: 'department_arcade',
        name: 'Grand Arcade & Department Store',
        classicalName: 'Galeries',
        category: 'trade',
        minPop: 6000,
        maxCount: 3,
        perCapita: 28000,
        workersPerUnit: 26,
        roleModifiers: { capital: 1.8, trade_hub: 1.5 },
        placement: { zone: 'center', prefers: ['forum', 'main_road'] },
        continuity: { endurance: 'high', ruinPotential: false }
      },
      {
        id: 'moneychanger',
        name: 'Joint-Stock Bank & Brokerage',
        classicalName: 'Commercial Bank',
        category: 'trade',
        minPop: 1500,
        perCapita: 7200,
        workersPerUnit: 10,
        roleModifiers: { capital: 1.6, trade_hub: 1.6, port: 1.4 },
        placement: { zone: 'center', prefers: ['forum'] },
        continuity: { endurance: 'high', ruinPotential: false }
      },
      {
        id: 'merchant_house',
        name: 'Shipping Office & Freight Warehouse',
        classicalName: 'Entrepôt',
        category: 'trade',
        minPop: 1000,
        perCapita: 4600,
        workersPerUnit: 16,
        placement: { zone: 'inner_or_harbor', prefers: ['harbor', 'main_road'] },
        continuity: { endurance: 'medium', ruinPotential: true }
      },

      // --- HOSPITALITY, CAFES & MUSIC HALLS ---
      {
        id: 'coffeehouse',
        name: 'Grand Café & Gentlemen\'s Club',
        classicalName: 'Grand Café',
        category: 'hospitality',
        minPop: 1400,
        perCapita: 4200,
        workersPerUnit: 8,
        roleModifiers: { capital: 1.7, trade_hub: 1.4 },
        placement: { zone: 'inner', prefers: ['forum', 'main_road'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'inn',
        name: 'Grand Railway Hotel & Boarding House',
        classicalName: 'Grand Hôtel',
        category: 'hospitality',
        minPop: 700,
        perCapita: 3600,
        workersPerUnit: 14,
        placement: { zone: 'gate_or_harbor', prefers: ['gates', 'harbor', 'main_road'] },
        continuity: { endurance: 'high', ruinPotential: false }
      },
      {
        id: 'thermopolium',
        name: 'Public House, Gin Palace & Saloon',
        classicalName: 'Public House',
        category: 'hospitality',
        minPop: 500,
        perCapita: 1350,
        workersPerUnit: 4,
        placement: { zone: 'any', prefers: ['main_road'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'theatre',
        name: 'Grand Opera & Music Hall',
        classicalName: 'Opéra / Music Hall',
        category: 'hospitality',
        minPop: 6000,
        maxCount: 3,
        perCapita: 34000,
        workersPerUnit: 22,
        roleModifiers: { capital: 1.9, trade_hub: 1.3 },
        placement: { zone: 'inner', prefers: ['forum', 'residential_rich'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },

      // --- STEAM MARITIME ---
      {
        id: 'docks_wharf',
        name: 'Steamship Docks & Bonded Warehouses',
        classicalName: 'Wet Docks',
        category: 'maritime',
        minPop: 1000,
        perCapita: 9500,
        workersPerUnit: 38,
        requiresAnyTerrain: ['seashore', 'river', 'lake', 'island'],
        roleModifiers: { port: 2.2, trade_hub: 1.4 },
        placement: { zone: 'waterfront', prefers: ['harbor', 'river'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },
      {
        id: 'shipwright',
        name: 'Iron-Hull Drydock & Marine Engine Yard',
        classicalName: 'Drydock',
        category: 'maritime',
        minPop: 2500,
        perCapita: 16000,
        workersPerUnit: 42,
        requiresAnyTerrain: ['seashore', 'island', 'river'],
        roleModifiers: { port: 2.2 },
        placement: { zone: 'waterfront', prefers: ['harbor'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'lighthouse',
        name: 'Iron Lighthouse & Coastguard Signal',
        classicalName: 'Beacon',
        category: 'maritime',
        minPop: 2000,
        maxCount: 2,
        perCapita: 45000,
        workersPerUnit: 6,
        requiresAnyTerrain: ['seashore', 'island'],
        placement: { zone: 'waterfront', prefers: ['harbor', 'coast'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },

      // --- GASWORKS, COAL & EXTRACTIVE ---
      {
        id: 'gasworks_power',
        name: 'Municipal Gasworks & Coal Gasometers',
        classicalName: 'Gasworks',
        category: 'extractive',
        minPop: 4500,
        maxCount: 3,
        perCapita: 32000,
        workersPerUnit: 20,
        placement: { zone: 'industrial_water', prefers: ['river', 'downwind', 'extramural'] },
        continuity: { endurance: 'medium', ruinPotential: true }
      },
      {
        id: 'quarry_mine',
        name: 'Coal Colliery, Iron Mine & Rail Siding',
        classicalName: 'Colliery',
        category: 'extractive',
        minPop: 800,
        perCapita: 9500,
        workersPerUnit: 36,
        requiresAnyTerrain: ['mountains', 'hills'],
        roleModifiers: { mining: 2.6 },
        placement: { zone: 'extramural', prefers: ['mountains', 'hills'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'timber_yard',
        name: 'Steam Sawmill & Builders\' Timber Depot',
        classicalName: 'Steam Mill',
        category: 'extractive',
        minPop: 800,
        perCapita: 11000,
        workersPerUnit: 18,
        requiresAnyTerrain: ['forest', 'river'],
        placement: { zone: 'extramural', prefers: ['forest', 'river'] },
        continuity: { endurance: 'low', ruinPotential: false }
      }
    ]
  });
})(globalThis.CityGen = globalThis.CityGen || {});
