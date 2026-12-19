/**
 * Era Profile: Medieval Era (High / Late Middle Ages, c. 1050 – 1450 CE).
 * Pure structured data registered onto CityGen.data.eras['medieval'].
 */
(function (CityGen) {
  'use strict';

  CityGen.registerEra({
    id: 'medieval',
    name: 'Medieval Era',
    shortName: 'Medieval',
    periodLabel: 'c. 1050 – 1450 CE',
    order: 2,
    description:
      'Walled charter towns, cathedral cities, castle keeps, winding guild streets, parish churches, watermills, craft guilds, and bustling market squares.',

    populationBounds: {
      min: 50,
      max: 120000,
      defaultPop: 3000,
      presets: [
        { value: 250, label: '250' },
        { value: 1200, label: '1.2k' },
        { value: 4000, label: '4k' },
        { value: 15000, label: '15k' },
        { value: 45000, label: '45k' }
      ]
    },

    settlementTiers: [
      { maxPop: 350, id: 'vicus', label: 'Hamlet / Thorp', densityPerHa: 75 },
      { maxPop: 1400, id: 'oppidum', label: 'Market Village / Burgh', densityPerHa: 115 },
      { maxPop: 5500, id: 'municipium', label: 'Chartered Town / Borough', densityPerHa: 155 },
      { maxPop: 22000, id: 'civitas', label: 'Cathedral / Free City', densityPerHa: 195 },
      { maxPop: 9999999, id: 'metropolis', label: 'Royal Metropolis', densityPerHa: 245 }
    ],

    demographics: {
      avgHouseholdSize: 4.8,
      householdSizeVariance: 0.35,
      ageDistribution: {
        child: 0.35,
        adult: 0.56,
        elder: 0.09
      },
      laborParticipation: {
        child: 0.14,
        adult: 0.80,
        elder: 0.25
      },
      security: {
        watch: {
          title: 'Town Watch & Bailiff\'s Sergeants',
          perCapita: 190,
          minPop: 150,
          minCount: 2,
          roleModifiers: { capital: 1.35, trade_hub: 1.2, port: 1.15, fortress: 1.1 }
        },
        garrison: {
          title: 'Castle Garrison & Men-at-Arms',
          perCapita: 300,
          minPop: 1200,
          minCount: 6,
          roleModifiers: { fortress: 4.2, capital: 1.85, port: 1.15, trade_hub: 1.0, agricultural: 0.4 },
          terrainModifiers: { mountains: 1.25, hills: 1.15, island: 1.2 }
        }
      },
      socialClasses: [
        { id: 'patrician', label: 'Nobility, Knights & High Clergy', share: 0.03 },
        { id: 'equestrian', label: 'Burghers, Guildmasters & Merchants', share: 0.11 },
        { id: 'artisan', label: 'Craftsmen, Journeymen & Shopkeepers', share: 0.28 },
        { id: 'plebeian', label: 'Townsfolk, Laborers & Yeomen', share: 0.44 },
        { id: 'servile', label: 'Servants, Cottars & Unfree Labor', share: 0.14 }
      ],
      housing: {
        domusHouseholdCapacity: 1,
        tabernaHouseholdCapacity: 1,
        cottageHouseholdCapacity: 1,
        insulaMinPop: 2600,
        insulaHouseholdCapacity: 4,
        insulaShareAtLargePop: 0.34
      },
      genderRoles: {
        military: 1.0,
        watch: 1.0,
        civic_leader: 0.94,
        heavy_labor: 0.95,
        craft_metal_wood: 0.94,
        craft_general: 0.72,
        craft_textile: 0.34,
        hospitality: 0.48,
        trade: 0.78,
        religious: 0.62,
        medical: 0.58,
        household_head: 0.82,
        underworld_enforcer: 0.94,
        underworld_rogue: 0.65
      }
    },

    fortifications: {
      tiers: [
        {
          id: 'unwalled',
          maxPop: 400,
          name: 'Unwalled (Boundary Ditch & Toll Bar)',
          wallType: 'none',
          baseGates: 0,
          towerSpacingMeters: 0,
          description: 'Open agrarian village marked by timber toll bars, hedgerow ditches, and perhaps a stone parish belfry.'
        },
        {
          id: 'earthwork_palisade',
          maxPop: 1300,
          name: 'Moat Ditch & Timber Palisade',
          wallType: 'palisade',
          baseGates: 2,
          towerSpacingMeters: 90,
          description: 'Wet or dry defensive ditch backed by a stout oak palisade, earthen bank, and timber gate towers.'
        },
        {
          id: 'ashlar_curtain_wall',
          maxPop: 5500,
          name: 'Crenellated Stone Curtain Wall & Gatehouses',
          wallType: 'stone_wall',
          baseGates: 4,
          towerSpacingMeters: 60,
          description: 'High masonry curtain wall with machicolations, drum flanking towers, portcullis gatehouses, and moat.'
        },
        {
          id: 'citadel_and_circuit',
          maxPop: 24000,
          name: 'Stone Curtain Wall & Elevated Castle Keep',
          wallType: 'stone_wall_citadel',
          baseGates: 5,
          towerSpacingMeters: 52,
          description: 'Full fortified stone town circuit anchored by a stone castle keep and inner bailey overlooking the town.'
        },
        {
          id: 'monumental_double_wall',
          maxPop: 9999999,
          name: 'Concentric Stone Walls, Barbicans & Royal Citadel',
          wallType: 'double_wall_citadel',
          baseGates: 7,
          towerSpacingMeters: 44,
          description: 'Double concentric curtain walls with fortified barbican gateways, water-filled moats, and a massive royal fortress.'
        }
      ],
      roleTierShift: {
        fortress: 1,
        capital: 1,
        agricultural: -1
      }
    },

    layoutStyle: {
      roadPattern: 'organic_medieval_radial',
      primaryAxes: ['High Street', 'Market Way'],
      mixedUseResidential: true,
      cemeteriesExtramural: false,
      hasAcropolisOnHighGround: true
    },

    categories: [
      { id: 'civic', label: 'Civic & Guild Halls' },
      { id: 'religious', label: 'Churches, Abbeys & Shrines' },
      { id: 'military', label: 'Castle & Town Watch' },
      { id: 'infrastructure', label: 'Wells, Mills & Granaries' },
      { id: 'food', label: 'Food, Mills & Brewing' },
      { id: 'craft', label: 'Craft Guilds & Workshops' },
      { id: 'trade', label: 'Markets, Banks & Trade' },
      { id: 'hospitality', label: 'Inns, Taverns & Baths' },
      { id: 'maritime', label: 'Harbor & River Quays' },
      { id: 'extractive', label: 'Extractive & Rural Yards' }
    ],

    buildings: [
      // --- CIVIC & GUILD HALLS ---
      {
        id: 'forum',
        name: 'Market Square & Cross',
        classicalName: 'Mercatum',
        category: 'civic',
        minPop: 100,
        supportValue: 9000,
        minCount: 1,
        maxCount: 3,
        workersPerUnit: 4,
        mixedUseResidential: false,
        placement: { zone: 'core', affinity: ['road_hub'] },
        continuity: { endurance: 'very_high', ruinPotential: false }
      },
      {
        id: 'curia',
        name: 'Guildhall & Town Council',
        classicalName: 'Rathaus / Guildhall',
        category: 'civic',
        minPop: 600,
        supportValue: 7500,
        minCount: 1,
        maxCount: 3,
        workersPerUnit: 9,
        mixedUseResidential: false,
        roleModifiers: { capital: 1.5, trade_hub: 1.4, port: 1.25 },
        placement: { zone: 'core', affinity: ['forum'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'basilica',
        name: 'Cloth Hall & Bailiff\'s Court',
        classicalName: 'Halle / Curia',
        category: 'civic',
        minPop: 1400,
        supportValue: 6200,
        minCount: 1,
        maxCount: 4,
        workersPerUnit: 11,
        mixedUseResidential: false,
        roleModifiers: { capital: 1.6, trade_hub: 1.5 },
        placement: { zone: 'core', affinity: ['forum'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'macellum',
        name: 'Shambles & Covered Market',
        classicalName: 'Macellum / Shambles',
        category: 'trade',
        minPop: 900,
        supportValue: 3400,
        minCount: 1,
        maxCount: 8,
        workersPerUnit: 14,
        mixedUseResidential: false,
        roleModifiers: { trade_hub: 1.4, port: 1.25 },
        placement: { zone: 'core', affinity: ['forum', 'arterial'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'school_rhetoric',
        name: 'Cathedral School & Scriptorium',
        classicalName: 'Schola / Studium',
        category: 'civic',
        minPop: 2200,
        supportValue: 6500,
        minCount: 1,
        maxCount: 5,
        workersPerUnit: 7,
        mixedUseResidential: false,
        roleModifiers: { capital: 1.7, religious: 1.8 },
        placement: { zone: 'core', affinity: ['temple', 'patrician'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'physician',
        name: 'Apothecary & Barber-Surgeon',
        classicalName: 'Apotheca',
        category: 'civic',
        minPop: 500,
        supportValue: 1150,
        minCount: 1,
        maxCount: 30,
        workersPerUnit: 3,
        mixedUseResidential: true,
        placement: { zone: 'urban', affinity: ['arterial', 'market'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },

      // --- RELIGIOUS ---
      {
        id: 'major_temple',
        name: 'Cathedral / Great Abbey Church',
        classicalName: 'Ecclesia Major',
        category: 'religious',
        minPop: 500,
        supportValue: 4800,
        minCount: 1,
        maxCount: 6,
        workersPerUnit: 16,
        mixedUseResidential: false,
        roleModifiers: { religious: 2.2, capital: 1.4 },
        placement: { zone: 'core', affinity: ['high_ground', 'forum'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },
      {
        id: 'neighborhood_shrine',
        name: 'Parish Church & Belltower',
        classicalName: 'Parochia',
        category: 'religious',
        minPop: 150,
        supportValue: 900,
        minCount: 1,
        maxCount: 35,
        workersPerUnit: 3,
        mixedUseResidential: false,
        roleModifiers: { religious: 1.6 },
        placement: { zone: 'urban', affinity: ['residential', 'crossroads'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'monastery',
        name: 'Monastery / Priory Cloister',
        classicalName: 'Monasterium',
        category: 'religious',
        minPop: 1800,
        supportValue: 7200,
        minCount: 1,
        maxCount: 4,
        workersPerUnit: 18,
        mixedUseResidential: false,
        roleModifiers: { religious: 2.1, agricultural: 1.2 },
        placement: { zone: 'outer', affinity: ['high_ground', 'river'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },
      {
        id: 'necropolis',
        name: 'Churchyard & Plague Burial Ground',
        classicalName: 'Coemeterium',
        category: 'religious',
        minPop: 150,
        supportValue: 9000,
        minCount: 1,
        maxCount: 3,
        workersPerUnit: 2,
        mixedUseResidential: false,
        placement: { zone: 'extramural', affinity: ['gate', 'outside_wall'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },

      // --- MILITARY & WATCH ---
      {
        id: 'watch_station',
        name: 'Town Watchhouse & Gaol',
        classicalName: 'Custodia',
        category: 'military',
        minPop: 350,
        supportValue: 1800,
        minCount: 1,
        maxCount: 20,
        workersPerUnit: 8,
        mixedUseResidential: false,
        roleModifiers: { capital: 1.35, fortress: 1.5, port: 1.2 },
        placement: { zone: 'urban', affinity: ['gate', 'arterial'] },
        continuity: { endurance: 'medium', ruinPotential: true }
      },
      {
        id: 'barracks',
        name: 'Castle Keep & Garrison Barracks',
        classicalName: 'Castellum / Donjon',
        category: 'military',
        minPop: 1200,
        supportValue: 5800,
        minCount: 1,
        maxCount: 6,
        workersPerUnit: 24,
        mixedUseResidential: false,
        roleModifiers: { fortress: 2.5, capital: 1.6 },
        placement: { zone: 'citadel', affinity: ['high_ground', 'wall'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },

      // --- WATER, MILLS & INFRASTRUCTURE ---
      {
        id: 'public_fountain',
        name: 'Stone Town Well & Conduit',
        classicalName: 'Puteus',
        category: 'infrastructure',
        minPop: 100,
        supportValue: 650,
        minCount: 1,
        maxCount: 45,
        workersPerUnit: 0,
        mixedUseResidential: false,
        placement: { zone: 'urban', affinity: ['crossroads', 'residential'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'aqueduct_cistern',
        name: 'Conduit House & Cistern',
        classicalName: 'Cisterna',
        category: 'infrastructure',
        minPop: 2000,
        supportValue: 5600,
        minCount: 1,
        maxCount: 6,
        workersPerUnit: 4,
        mixedUseResidential: false,
        terrainModifiers: { desert: 2.0, hills: 1.25 },
        placement: { zone: 'urban', affinity: ['high_ground', 'arterial'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },
      {
        id: 'granary',
        name: 'Tithe Barn & Municipal Granary',
        classicalName: 'Granarium',
        category: 'infrastructure',
        minPop: 400,
        supportValue: 2600,
        minCount: 1,
        maxCount: 14,
        workersPerUnit: 6,
        mixedUseResidential: false,
        terrainModifiers: { river: 1.25, seashore: 1.2 },
        roleModifiers: { agricultural: 1.5, fortress: 1.4, capital: 1.4 },
        placement: { zone: 'outer', affinity: ['harbor', 'gate', 'river'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },

      // --- FOOD, MILLS & BREWING ---
      {
        id: 'bakery',
        name: 'Bakehouse & Flour Mill',
        classicalName: 'Pistrina / Bakehouse',
        category: 'food',
        minPop: 100,
        supportValue: 480,
        minCount: 1,
        maxCount: 75,
        workersPerUnit: 4,
        mixedUseResidential: true,
        placement: { zone: 'urban', affinity: ['residential', 'arterial'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'butcher',
        name: 'Butcher & Flesh-Shambles',
        classicalName: 'Carnificina',
        category: 'food',
        minPop: 200,
        supportValue: 820,
        minCount: 1,
        maxCount: 42,
        workersPerUnit: 3,
        mixedUseResidential: true,
        placement: { zone: 'outer', affinity: ['market', 'river'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'oil_wine_press',
        name: 'Brewhouse, Vintner & Maltster',
        classicalName: 'Braciatorium',
        category: 'food',
        minPop: 200,
        supportValue: 920,
        minCount: 1,
        maxCount: 40,
        workersPerUnit: 5,
        mixedUseResidential: true,
        terrainModifiers: { river: 1.3, hills: 1.2 },
        roleModifiers: { agricultural: 1.4, trade_hub: 1.2 },
        placement: { zone: 'outer', affinity: ['river', 'gate'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'fishmonger',
        name: 'Fishmonger & Smokehouse',
        classicalName: 'Piscaria',
        category: 'food',
        minPop: 150,
        supportValue: 760,
        minCount: 1,
        maxCount: 38,
        workersPerUnit: 4,
        mixedUseResidential: true,
        requiresTerrainAny: ['seashore', 'island', 'river', 'lake'],
        terrainModifiers: { seashore: 1.7, island: 1.7, river: 1.15 },
        placement: { zone: 'waterfront', affinity: ['harbor', 'river'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },

      // --- CRAFT GUILDS & WORKSHOPS ---
      {
        id: 'shoemaker',
        name: 'Cordwainer & Cobbler',
        classicalName: 'Cordwainer',
        category: 'craft',
        minPop: 150,
        supportValue: 460,
        minCount: 1,
        maxCount: 65,
        workersPerUnit: 3,
        mixedUseResidential: true,
        placement: { zone: 'urban', affinity: ['arterial', 'artisan'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'fuller_dyer',
        name: 'Fulling Mill & Cloth Dyer',
        classicalName: 'Tinctor / Fuller',
        category: 'craft',
        minPop: 350,
        supportValue: 1050,
        minCount: 1,
        maxCount: 34,
        workersPerUnit: 6,
        mixedUseResidential: true,
        terrainModifiers: { river: 1.4 },
        roleModifiers: { trade_hub: 1.35 },
        placement: { zone: 'industrial', affinity: ['river', 'downwind'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'weaver_tailor',
        name: 'Weaver, Draper & Tailor',
        classicalName: 'Drapery',
        category: 'craft',
        minPop: 150,
        supportValue: 560,
        minCount: 1,
        maxCount: 60,
        workersPerUnit: 5,
        mixedUseResidential: true,
        roleModifiers: { trade_hub: 1.3, capital: 1.2 },
        placement: { zone: 'urban', affinity: ['artisan', 'market'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'potter_kiln',
        name: 'Potter & Tile Kiln',
        classicalName: 'Figlina',
        category: 'craft',
        minPop: 250,
        supportValue: 1200,
        minCount: 1,
        maxCount: 28,
        workersPerUnit: 5,
        mixedUseResidential: false,
        terrainModifiers: { river: 1.25 },
        placement: { zone: 'extramural', affinity: ['outside_wall', 'river', 'downwind'] },
        continuity: { endurance: 'medium', ruinPotential: true }
      },
      {
        id: 'blacksmith',
        name: 'Blacksmith & Farrier',
        classicalName: 'Faber / Smithy',
        category: 'craft',
        minPop: 100,
        supportValue: 680,
        minCount: 1,
        maxCount: 45,
        workersPerUnit: 4,
        mixedUseResidential: true,
        roleModifiers: { fortress: 1.5, mining: 1.5 },
        placement: { zone: 'outer', affinity: ['gate', 'artisan'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'armorer_fletcher',
        name: 'Armorer, Bladesmith & Fletcher',
        classicalName: 'Armamentaria',
        category: 'craft',
        minPop: 700,
        supportValue: 1850,
        minCount: 1,
        maxCount: 18,
        workersPerUnit: 5,
        mixedUseResidential: true,
        roleModifiers: { fortress: 2.2, capital: 1.5, mining: 1.35 },
        placement: { zone: 'outer', affinity: ['citadel', 'gate', 'artisan'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'carpenter_mason',
        name: 'Carpenter, Cooper & Stonemason',
        classicalName: 'Lodge / Wrights',
        category: 'craft',
        minPop: 150,
        supportValue: 740,
        minCount: 1,
        maxCount: 42,
        workersPerUnit: 5,
        mixedUseResidential: true,
        terrainModifiers: { forest: 1.35, mountains: 1.2 },
        placement: { zone: 'outer', affinity: ['gate', 'artisan'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'tanner',
        name: 'Tannery & Parchment Maker',
        classicalName: 'Tannery',
        category: 'craft',
        minPop: 350,
        supportValue: 1500,
        minCount: 1,
        maxCount: 22,
        workersPerUnit: 5,
        mixedUseResidential: false,
        terrainModifiers: { river: 1.35 },
        placement: { zone: 'extramural', affinity: ['river', 'downwind', 'outside_wall'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'glass_jeweler',
        name: 'Goldsmith & Glazier',
        classicalName: 'Aurifaber',
        category: 'craft',
        minPop: 1400,
        supportValue: 2600,
        minCount: 1,
        maxCount: 18,
        workersPerUnit: 4,
        mixedUseResidential: true,
        roleModifiers: { capital: 1.6, trade_hub: 1.4, religious: 1.3 },
        placement: { zone: 'core', affinity: ['forum', 'patrician'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },

      // --- COMMERCE & FINANCE ---
      {
        id: 'moneychanger',
        name: 'Moneylender, Exchange & Mint',
        classicalName: 'Cambium',
        category: 'trade',
        minPop: 850,
        supportValue: 2400,
        minCount: 1,
        maxCount: 18,
        workersPerUnit: 4,
        mixedUseResidential: true,
        roleModifiers: { trade_hub: 1.8, port: 1.5, capital: 1.5 },
        placement: { zone: 'core', affinity: ['forum', 'market'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'merchant_house',
        name: 'Merchant Counting House & Warehouse',
        classicalName: 'Fondaco / Kontor',
        category: 'trade',
        minPop: 450,
        supportValue: 1350,
        minCount: 1,
        maxCount: 38,
        workersPerUnit: 7,
        mixedUseResidential: true,
        roleModifiers: { trade_hub: 1.8, port: 1.7, capital: 1.3 },
        placement: { zone: 'urban', affinity: ['harbor', 'forum', 'arterial'] },
        continuity: { endurance: 'medium', ruinPotential: true }
      },
      {
        id: 'caravanserai',
        name: 'Coaching Yard & Customs House',
        classicalName: 'Khan / Staple',
        category: 'trade',
        minPop: 750,
        supportValue: 3200,
        minCount: 1,
        maxCount: 12,
        workersPerUnit: 9,
        mixedUseResidential: false,
        terrainModifiers: { desert: 2.2, plains: 1.2 },
        roleModifiers: { trade_hub: 1.8, port: 1.3 },
        placement: { zone: 'outer', affinity: ['gate', 'highway'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },

      // --- INNS, TAVERNS & BATHS ---
      {
        id: 'thermopolium',
        name: 'Alehouse & Pie-Shop',
        classicalName: 'Taberna / Alehouse',
        category: 'hospitality',
        minPop: 150,
        supportValue: 540,
        minCount: 1,
        maxCount: 70,
        workersPerUnit: 3,
        mixedUseResidential: true,
        roleModifiers: { port: 1.35, trade_hub: 1.25 },
        placement: { zone: 'urban', affinity: ['arterial', 'harbor', 'market'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'inn',
        name: 'Coaching Inn & Stables',
        classicalName: 'Hospitium / Inn',
        category: 'hospitality',
        minPop: 200,
        supportValue: 1050,
        minCount: 1,
        maxCount: 32,
        workersPerUnit: 6,
        mixedUseResidential: true,
        roleModifiers: { trade_hub: 1.6, port: 1.5, religious: 1.4 },
        placement: { zone: 'urban', affinity: ['gate', 'harbor', 'arterial'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'public_baths',
        name: 'Public Bathhouse / Stews',
        classicalName: 'Stupa / Hammam',
        category: 'hospitality',
        minPop: 1400,
        supportValue: 4800,
        minCount: 1,
        maxCount: 8,
        workersPerUnit: 8,
        mixedUseResidential: false,
        roleModifiers: { capital: 1.4, trade_hub: 1.2 },
        placement: { zone: 'urban', affinity: ['river', 'arterial'] },
        continuity: { endurance: 'medium', ruinPotential: true }
      },

      // --- MARITIME ---
      {
        id: 'docks_wharf',
        name: 'Timber Quays, Crane & Wharf',
        classicalName: 'Portus / Quay',
        category: 'maritime',
        minPop: 250,
        supportValue: 3000,
        minCount: 1,
        maxCount: 24,
        workersPerUnit: 14,
        mixedUseResidential: false,
        requiresTerrainAny: ['seashore', 'island', 'river', 'lake'],
        terrainModifiers: { seashore: 1.6, island: 1.6, river: 1.15 },
        roleModifiers: { port: 1.85, trade_hub: 1.2 },
        placement: { zone: 'waterfront', affinity: ['harbor', 'river'] },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'shipwright',
        name: 'Shipyard, Sailmaker & Ropewalk',
        classicalName: 'Navale / Yard',
        category: 'maritime',
        minPop: 700,
        supportValue: 2600,
        minCount: 1,
        maxCount: 14,
        workersPerUnit: 11,
        mixedUseResidential: false,
        requiresTerrainAny: ['seashore', 'island', 'river'],
        terrainModifiers: { seashore: 1.8, island: 1.8, forest: 1.25 },
        roleModifiers: { port: 2.0 },
        placement: { zone: 'waterfront', affinity: ['harbor', 'outside_wall'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'lighthouse',
        name: 'Harbor Chain-Tower & Beacon',
        classicalName: 'Turris Maris',
        category: 'maritime',
        minPop: 1400,
        supportValue: 18000,
        minCount: 1,
        maxCount: 2,
        workersPerUnit: 6,
        mixedUseResidential: false,
        requiresTerrainAny: ['seashore', 'island'],
        roleModifiers: { port: 1.8 },
        placement: { zone: 'waterfront', affinity: ['headland', 'harbor'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },

      // --- EXTRACTIVE ---
      {
        id: 'quarry_mine',
        name: 'Quarry & Bloomery Smelter',
        classicalName: 'Lapidicina',
        category: 'extractive',
        minPop: 200,
        supportValue: 2200,
        minCount: 1,
        maxCount: 14,
        workersPerUnit: 12,
        mixedUseResidential: false,
        requiresTerrainAny: ['mountains', 'hills'],
        terrainModifiers: { mountains: 2.1, hills: 1.35 },
        roleModifiers: { mining: 2.8, fortress: 1.2 },
        placement: { zone: 'extramural', affinity: ['hills', 'outside_wall'] },
        continuity: { endurance: 'very_high', ruinPotential: true }
      },
      {
        id: 'timber_yard',
        name: 'Sawpit, Timber Yard & Charcoal Burners',
        classicalName: 'Lignaria',
        category: 'extractive',
        minPop: 150,
        supportValue: 1900,
        minCount: 1,
        maxCount: 14,
        workersPerUnit: 9,
        mixedUseResidential: false,
        requiresTerrainAny: ['forest'],
        terrainModifiers: { forest: 2.0 },
        roleModifiers: { port: 1.3 },
        placement: { zone: 'extramural', affinity: ['forest', 'outside_wall'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'salt_works',
        name: 'Salt Pans & Brine Boilers',
        classicalName: 'Salinae',
        category: 'extractive',
        minPop: 350,
        supportValue: 3200,
        minCount: 1,
        maxCount: 10,
        workersPerUnit: 10,
        mixedUseResidential: false,
        requiresTerrainAny: ['seashore', 'marsh', 'island'],
        terrainModifiers: { marsh: 1.7, seashore: 1.4 },
        placement: { zone: 'extramural', affinity: ['marsh', 'coast', 'outside_wall'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      }
    ]
  });
})(globalThis.CityGen = globalThis.CityGen || {});
