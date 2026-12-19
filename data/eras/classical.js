/**
 * Era Profile: Classical Antiquity (Greco-Roman Polis / Civitas, ~200 BCE – 300 CE).
 * Pure structured data registered onto CityGen.data.eras['classical'].
 */
(function (CityGen) {
  'use strict';

  CityGen.registerEra({
    id: 'classical',
    name: 'Classical Antiquity',
    shortName: 'Classical',
    periodLabel: 'c. 200 BCE – 300 CE',
    order: 1,
    description:
      'Planned Greco-Roman civitas and polis settlements featuring orthogonal street cores, forums, temples, public baths, aqueducts, collegia workshops, and ashlar fortifications.',

    populationBounds: {
      min: 50,
      max: 100000,
      defaultPop: 3500,
      presets: [
        { value: 300, label: '300' },
        { value: 1500, label: '1.5k' },
        { value: 5000, label: '5k' },
        { value: 18000, label: '18k' },
        { value: 50000, label: '50k' }
      ]
    },

    settlementTiers: [
      { maxPop: 400, id: 'vicus', label: 'Vicus (Hamlet)', densityPerHa: 85 },
      { maxPop: 1500, id: 'oppidum', label: 'Oppidum (Market Town)', densityPerHa: 120 },
      { maxPop: 6000, id: 'municipium', label: 'Municipium (Polis)', densityPerHa: 155 },
      { maxPop: 25000, id: 'civitas', label: 'Civitas (Regional City)', densityPerHa: 190 },
      { maxPop: 9999999, id: 'metropolis', label: 'Metropolis', densityPerHa: 230 }
    ],

    demographics: {
      avgHouseholdSize: 5.2,
      householdSizeVariance: 0.35,
      ageDistribution: {
        child: 0.34,
        adult: 0.57,
        elder: 0.09
      },
      laborParticipation: {
        child: 0.12,
        adult: 0.78,
        elder: 0.28
      },
      security: {
        watch: {
          title: 'Vigiles (Watch & Fire Brigade)',
          perCapita: 185,
          minPop: 150,
          minCount: 2,
          roleModifiers: { capital: 1.35, trade_hub: 1.15, port: 1.15, fortress: 1.1 }
        },
        garrison: {
          title: 'Urban Cohort / Garrison',
          perCapita: 320,
          minPop: 1600,
          minCount: 4,
          roleModifiers: { fortress: 4.0, capital: 1.8, port: 1.15, trade_hub: 1.0, agricultural: 0.35 },
          terrainModifiers: { mountains: 1.25, island: 1.2, seashore: 1.1 }
        }
      },
      socialClasses: [
        { id: 'patrician', label: 'Patricians & Decurions', share: 0.02 },
        { id: 'equestrian', label: 'Merchants & Magistrates', share: 0.08 },
        { id: 'artisan', label: 'Artisans & Shopkeepers', share: 0.24 },
        { id: 'plebeian', label: 'Free Laborers & Farmers', share: 0.44 },
        { id: 'servile', label: 'Freedmen & Servants', share: 0.22 }
      ],
      housing: {
        domusHouseholdCapacity: 1,
        tabernaHouseholdCapacity: 1,
        cottageHouseholdCapacity: 1,
        insulaMinPop: 2200,
        insulaHouseholdCapacity: 6,
        insulaShareAtLargePop: 0.42
      },
      // Male share (0.0 = all female, 1.0 = all male) by occupational domain; overridden per Culture and future Eras
      genderRoles: {
        military: 1.0,
        watch: 1.0,
        civic_leader: 0.98,
        heavy_labor: 0.97,
        craft_metal_wood: 0.96,
        craft_general: 0.78,
        craft_textile: 0.30,
        hospitality: 0.56,
        trade: 0.86,
        religious: 0.55,
        medical: 0.72,
        household_head: 0.84,
        underworld_enforcer: 0.96,
        underworld_rogue: 0.64
      }
    },

    fortifications: {
      tiers: [
        {
          id: 'unwalled',
          maxPop: 450,
          name: 'Unwalled (Boundary Stones & Watchpost)',
          wallType: 'none',
          baseGates: 0,
          towerSpacingMeters: 0,
          description: 'Marked by sacred boundary stones (pomerium) and perhaps a single timber watchtower on the approach road.'
        },
        {
          id: 'earthwork_palisade',
          maxPop: 1400,
          name: 'Earthwork Ditch & Timber Palisade',
          wallType: 'palisade',
          baseGates: 2,
          towerSpacingMeters: 95,
          description: 'Defensive fossa ditch and earthen rampart topped with a timber palisade and fortified wooden gates.'
        },
        {
          id: 'ashlar_curtain_wall',
          maxPop: 6500,
          name: 'Ashlar Stone Circuit Wall & Gatehouses',
          wallType: 'stone_wall',
          baseGates: 4,
          towerSpacingMeters: 65,
          description: 'Dressed limestone/granite perimeter wall with crenellated parapet, square flanking towers, and vaulted stone gatehouses.'
        },
        {
          id: 'citadel_and_circuit',
          maxPop: 28000,
          name: 'Stone Circuit Wall & Fortified Acropolis',
          wallType: 'stone_wall_citadel',
          baseGates: 5,
          towerSpacingMeters: 55,
          description: 'Full urban circuit wall enclosing the lower town, anchored by an elevated fortified acropolis or citadel.'
        },
        {
          id: 'monumental_double_wall',
          maxPop: 9999999,
          name: 'Monumental Double Walls, Citadel & Barracks',
          wallType: 'double_wall_citadel',
          baseGates: 7,
          towerSpacingMeters: 48,
          description: 'Inner and outer stone defensive rings (proteichisma), grand triumphal gatehouses, and a permanently garrisoned citadel.'
        }
      ],
      roleTierShift: {
        fortress: 1,
        capital: 1,
        agricultural: -1
      }
    },

    layoutStyle: {
      roadPattern: 'orthogonal_core_organic_outer',
      primaryAxes: ['Cardo Maximus', 'Decumanus Maximus'],
      mixedUseResidential: true,
      cemeteriesExtramural: true,
      hasAcropolisOnHighGround: true
    },

    categories: [
      { id: 'civic', label: 'Civic & Public' },
      { id: 'religious', label: 'Temples & Shrines' },
      { id: 'military', label: 'Military & Watch' },
      { id: 'infrastructure', label: 'Water & Infrastructure' },
      { id: 'food', label: 'Food & Provisions' },
      { id: 'craft', label: 'Workshops & Collegia' },
      { id: 'trade', label: 'Commerce & Finance' },
      { id: 'hospitality', label: 'Inns, Baths & Leisure' },
      { id: 'maritime', label: 'Harbor & Riverine' },
      { id: 'extractive', label: 'Extractive & Rural Supply' }
    ],

    buildings: [
      // --- CIVIC & PUBLIC ---
      {
        id: 'forum',
        name: 'Forum / Agora',
        classicalName: 'Forum',
        category: 'civic',
        scaling: 'singleton',
        minPop: 350,
        maxCount: 3,
        supportValue: 18000,
        workers: [4, 14],
        zones: ['forum'],
        roleModifiers: { capital: 1.6, trade_hub: 1.3 },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'curia',
        name: 'Council Hall',
        classicalName: 'Curia / Bouleuterion',
        category: 'civic',
        scaling: 'singleton',
        minPop: 900,
        maxCount: 2,
        supportValue: 35000,
        workers: [6, 18],
        zones: ['forum'],
        roleModifiers: { capital: 2.0 },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'basilica',
        name: 'Law Court & Exchange Hall',
        classicalName: 'Basilica',
        category: 'civic',
        scaling: 'supportValue',
        supportValue: 9500,
        minPop: 2200,
        maxCount: 4,
        workers: [8, 22],
        zones: ['forum'],
        roleModifiers: { capital: 1.8, trade_hub: 1.4 },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'macellum',
        name: 'Covered Provision Market',
        classicalName: 'Macellum',
        category: 'civic',
        scaling: 'supportValue',
        supportValue: 7500,
        minPop: 1800,
        maxCount: 5,
        workers: [10, 26],
        zones: ['forum', 'harbor'],
        roleModifiers: { trade_hub: 1.5, port: 1.3 },
        continuity: { endurance: 'medium', ruinPotential: true }
      },
      {
        id: 'school_rhetoric',
        name: 'Grammar & Rhetoric School',
        classicalName: 'Ludus / Gymnasium',
        category: 'civic',
        scaling: 'supportValue',
        supportValue: 3800,
        minPop: 1200,
        workers: [2, 6],
        zones: ['forum', 'patrician', 'residential'],
        roleModifiers: { capital: 1.5, religious: 1.2 },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'physician',
        name: 'Physician & Apothecary',
        classicalName: 'Medicus / Valetudinarium',
        category: 'civic',
        scaling: 'supportValue',
        supportValue: 2600,
        minPop: 700,
        workers: [2, 5],
        zones: ['forum', 'residential', 'patrician'],
        roleModifiers: { fortress: 1.3, capital: 1.3 },
        continuity: { endurance: 'low', ruinPotential: false }
      },

      // --- RELIGIOUS ---
      {
        id: 'major_temple',
        name: 'Major Temple',
        classicalName: 'Templum',
        category: 'religious',
        scaling: 'supportValue',
        supportValue: 4800,
        minPop: 700,
        maxCount: 8,
        workers: [6, 18],
        zones: ['acropolis', 'forum'],
        roleModifiers: { religious: 2.2, capital: 1.5 },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'neighborhood_shrine',
        name: 'Neighborhood Shrine',
        classicalName: 'Sacellum / Lararium',
        category: 'religious',
        scaling: 'supportValue',
        supportValue: 750,
        minPop: 120,
        workers: [1, 3],
        zones: ['residential', 'gate', 'harbor', 'artisan'],
        roleModifiers: { religious: 1.7 },
        continuity: { endurance: 'medium', ruinPotential: true }
      },
      {
        id: 'necropolis',
        name: 'Extramural Necropolis',
        classicalName: 'Necropolis',
        category: 'religious',
        scaling: 'singleton',
        minPop: 150,
        maxCount: 4,
        supportValue: 12000,
        workers: [2, 6],
        zones: ['extramural'],
        continuity: { endurance: 'high', ruinPotential: true }
      },

      // --- MILITARY & WATCH ---
      {
        id: 'watch_station',
        name: 'Vigiles Watch Station',
        classicalName: 'Statio Vigilum',
        category: 'military',
        scaling: 'supportValue',
        supportValue: 3200,
        minPop: 500,
        workers: [3, 8],
        zones: ['gate', 'forum', 'residential'],
        roleModifiers: { capital: 1.4, trade_hub: 1.2 },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'barracks',
        name: 'Garrison Barracks & Armory',
        classicalName: 'Castra',
        category: 'military',
        scaling: 'supportValue',
        supportValue: 11000,
        minPop: 1800,
        maxCount: 5,
        workers: [8, 20],
        zones: ['acropolis', 'gate'],
        roleModifiers: { fortress: 2.4, capital: 1.5 },
        terrainModifiers: { mountains: 1.2 },
        continuity: { endurance: 'high', ruinPotential: true }
      },

      // --- INFRASTRUCTURE ---
      {
        id: 'public_fountain',
        name: 'Public Well / Fountain',
        classicalName: 'Nymphaeum / Fons',
        category: 'infrastructure',
        scaling: 'supportValue',
        supportValue: 550,
        minPop: 100,
        workers: [0, 1],
        zones: ['forum', 'residential', 'artisan'],
        terrainModifiers: { desert: 1.6, hills: 1.15 },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'aqueduct_cistern',
        name: 'Aqueduct & Great Cistern',
        classicalName: 'Aqua / Castellum Aquae',
        category: 'infrastructure',
        scaling: 'singleton',
        minPop: 3000,
        maxCount: 3,
        supportValue: 22000,
        workers: [5, 16],
        zones: ['acropolis', 'extramural'],
        terrainModifiers: { desert: 2.2, hills: 1.3, mountains: 1.3, river: 0.8 },
        roleModifiers: { capital: 1.6 },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'granary',
        name: 'Public Granary & Storehouses',
        classicalName: 'Horrea',
        category: 'infrastructure',
        scaling: 'supportValue',
        supportValue: 3400,
        minPop: 600,
        workers: [5, 14],
        zones: ['harbor', 'gate', 'forum'],
        terrainModifiers: { seashore: 1.5, river: 1.35, plains: 1.25 },
        roleModifiers: { port: 1.7, trade_hub: 1.5, fortress: 1.4, agricultural: 1.3 },
        continuity: { endurance: 'high', ruinPotential: true }
      },

      // --- FOOD & PROVISIONS ---
      {
        id: 'bakery',
        name: 'Bakery & Mill',
        classicalName: 'Pistrinum',
        category: 'food',
        scaling: 'supportValue',
        supportValue: 620,
        minPop: 180,
        workers: [3, 7],
        zones: ['residential', 'artisan', 'forum'],
        terrainModifiers: { plains: 1.15, river: 1.1 },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'butcher',
        name: 'Butcher & Poulterer',
        classicalName: 'Laniena',
        category: 'food',
        scaling: 'supportValue',
        supportValue: 950,
        minPop: 350,
        workers: [2, 4],
        zones: ['forum', 'artisan', 'gate'],
        terrainModifiers: { plains: 1.2, hills: 1.15 },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'oil_wine_press',
        name: 'Olive & Wine Press / Merchant',
        classicalName: 'Torcularium / Vinarius',
        category: 'food',
        scaling: 'supportValue',
        supportValue: 850,
        minPop: 250,
        workers: [3, 6],
        zones: ['artisan', 'gate', 'extramural'],
        terrainModifiers: { hills: 1.4, plains: 1.2, desert: 0.45, mountains: 0.6 },
        roleModifiers: { agricultural: 1.5, trade_hub: 1.2 },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'fishmonger',
        name: 'Fishmonger & Garum Works',
        classicalName: 'Cetaria',
        category: 'food',
        scaling: 'supportValue',
        supportValue: 1100,
        minPop: 220,
        requiredTerrains: ['seashore', 'island', 'river', 'lake'],
        workers: [3, 8],
        zones: ['harbor', 'extramural'],
        terrainModifiers: { seashore: 2.0, island: 2.1, river: 1.1, lake: 1.1 },
        roleModifiers: { port: 1.6 },
        continuity: { endurance: 'low', ruinPotential: false }
      },

      // --- WORKSHOPS & COLLEGIA ---
      {
        id: 'shoemaker',
        name: 'Cobbler & Sandal Maker',
        classicalName: 'Sutor',
        category: 'craft',
        scaling: 'supportValue',
        supportValue: 320,
        minPop: 150,
        workers: [1, 3],
        zones: ['artisan', 'residential', 'forum'],
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'fuller_dyer',
        name: 'Fuller & Cloth Dyer',
        classicalName: 'Fullonica',
        category: 'craft',
        scaling: 'supportValue',
        supportValue: 900,
        minPop: 350,
        workers: [4, 9],
        zones: ['artisan', 'harbor', 'extramural'],
        terrainModifiers: { river: 1.35, lake: 1.15, desert: 0.65 },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'weaver_tailor',
        name: 'Weaver & Garment Workshop',
        classicalName: 'Textrina',
        category: 'craft',
        scaling: 'supportValue',
        supportValue: 550,
        minPop: 220,
        workers: [2, 6],
        zones: ['artisan', 'residential'],
        terrainModifiers: { hills: 1.2, plains: 1.1 },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'potter_kiln',
        name: 'Potter & Amphora Kiln',
        classicalName: 'Figlina',
        category: 'craft',
        scaling: 'supportValue',
        supportValue: 900,
        minPop: 250,
        workers: [3, 8],
        zones: ['extramural', 'artisan'],
        terrainModifiers: { river: 1.35, marsh: 1.2 },
        roleModifiers: { trade_hub: 1.35, port: 1.3, agricultural: 1.2 },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'blacksmith',
        name: 'Blacksmith & Bronze Foundry',
        classicalName: 'Faber Ferrarius',
        category: 'craft',
        scaling: 'supportValue',
        supportValue: 820,
        minPop: 200,
        workers: [2, 6],
        zones: ['artisan', 'gate'],
        terrainModifiers: { mountains: 1.45, hills: 1.25 },
        roleModifiers: { fortress: 1.5, mining: 1.6 },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'carpenter_mason',
        name: 'Carpenter & Stonemason Yard',
        classicalName: 'Faber Tignarius',
        category: 'craft',
        scaling: 'supportValue',
        supportValue: 720,
        minPop: 220,
        workers: [3, 8],
        zones: ['artisan', 'extramural', 'gate'],
        terrainModifiers: { forest: 1.45, mountains: 1.3, hills: 1.2, desert: 0.7 },
        roleModifiers: { capital: 1.3, fortress: 1.25 },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'tanner',
        name: 'Tannery & Leatherworks',
        classicalName: 'Coriarius',
        category: 'craft',
        scaling: 'supportValue',
        supportValue: 1650,
        minPop: 500,
        workers: [3, 7],
        zones: ['extramural', 'harbor'],
        terrainModifiers: { river: 1.35, plains: 1.2, desert: 0.7 },
        roleModifiers: { fortress: 1.25 },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'glass_jeweler',
        name: 'Glassblower & Goldsmith',
        classicalName: 'Vitrarius / Aurifex',
        category: 'craft',
        scaling: 'supportValue',
        supportValue: 3200,
        minPop: 1400,
        workers: [2, 5],
        zones: ['forum', 'patrician', 'artisan'],
        terrainModifiers: { seashore: 1.25, desert: 1.25 },
        roleModifiers: { capital: 1.7, trade_hub: 1.5, religious: 1.3 },
        continuity: { endurance: 'low', ruinPotential: false }
      },

      // --- COMMERCE & FINANCE ---
      {
        id: 'moneychanger',
        name: 'Banker & Moneychanger',
        classicalName: 'Argentarius',
        category: 'trade',
        scaling: 'supportValue',
        supportValue: 2600,
        minPop: 900,
        workers: [2, 5],
        zones: ['forum', 'harbor'],
        roleModifiers: { trade_hub: 1.9, port: 1.6, capital: 1.5 },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'merchant_house',
        name: 'Import-Export Merchant House',
        classicalName: 'Negotiator',
        category: 'trade',
        scaling: 'supportValue',
        supportValue: 1800,
        minPop: 650,
        workers: [4, 10],
        zones: ['forum', 'harbor', 'gate'],
        terrainModifiers: { seashore: 1.5, river: 1.3, desert: 1.35 },
        roleModifiers: { trade_hub: 2.0, port: 1.8, capital: 1.3 },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'caravanserai',
        name: 'Caravan Yard & Customs Post',
        classicalName: 'Mansio / Portorium',
        category: 'trade',
        scaling: 'supportValue',
        supportValue: 3200,
        minPop: 450,
        workers: [5, 12],
        zones: ['gate', 'extramural'],
        terrainModifiers: { desert: 2.5, mountains: 1.4, plains: 1.2 },
        roleModifiers: { trade_hub: 1.8 },
        continuity: { endurance: 'medium', ruinPotential: true }
      },

      // --- HOSPITALITY, BATHS & LEISURE ---
      {
        id: 'thermopolium',
        name: 'Cookshop & Wine Counter',
        classicalName: 'Thermopolium',
        category: 'hospitality',
        scaling: 'supportValue',
        supportValue: 380,
        minPop: 180,
        workers: [2, 4],
        zones: ['forum', 'residential', 'harbor', 'artisan'],
        roleModifiers: { port: 1.25, trade_hub: 1.2 },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'inn',
        name: 'Inn & Stables',
        classicalName: 'Caupona / Hospitium',
        category: 'hospitality',
        scaling: 'supportValue',
        supportValue: 1100,
        minPop: 250,
        workers: [4, 9],
        zones: ['gate', 'harbor', 'forum'],
        terrainModifiers: { desert: 1.4, river: 1.2 },
        roleModifiers: { trade_hub: 1.6, port: 1.5, religious: 1.3 },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'public_baths',
        name: 'Public Baths',
        classicalName: 'Thermae / Balneum',
        category: 'hospitality',
        scaling: 'supportValue',
        supportValue: 3800,
        minPop: 900,
        maxCount: 10,
        workers: [8, 24],
        zones: ['forum', 'residential', 'patrician'],
        terrainModifiers: { desert: 0.75, river: 1.15 },
        roleModifiers: { capital: 1.5, trade_hub: 1.2 },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'theatre',
        name: 'Stone Theatre / Odeon',
        classicalName: 'Theatrum',
        category: 'hospitality',
        scaling: 'singleton',
        minPop: 2400,
        maxCount: 2,
        supportValue: 26000,
        workers: [6, 18],
        zones: ['acropolis', 'forum', 'patrician'],
        roleModifiers: { capital: 1.6, religious: 1.4 },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'amphitheatre',
        name: 'Amphitheatre / Arena',
        classicalName: 'Amphitheatrum',
        category: 'hospitality',
        scaling: 'singleton',
        minPop: 6500,
        maxCount: 1,
        supportValue: 50000,
        workers: [12, 35],
        zones: ['extramural', 'gate'],
        roleModifiers: { capital: 1.5, fortress: 1.3 },
        continuity: { endurance: 'high', ruinPotential: true }
      },

      // --- MARITIME & RIVERINE ---
      {
        id: 'docks_wharf',
        name: 'Harbor Quays & River Wharves',
        classicalName: 'Portus / Navalia',
        category: 'maritime',
        scaling: 'supportValue',
        supportValue: 3200,
        minPop: 250,
        maxCount: 28,
        requiredTerrains: ['seashore', 'island', 'river', 'lake'],
        workers: [8, 22],
        zones: ['harbor'],
        terrainModifiers: { seashore: 1.6, island: 1.75, river: 1.2, lake: 1.0 },
        roleModifiers: { port: 1.5, trade_hub: 1.25 },
        continuity: { endurance: 'high', ruinPotential: true }
      },
      {
        id: 'shipwright',
        name: 'Shipyard, Sailmaker & Ropewalk',
        classicalName: 'Navalia / Fabri Navales',
        category: 'maritime',
        scaling: 'supportValue',
        supportValue: 4200,
        minPop: 700,
        requiredTerrains: ['seashore', 'island', 'river'],
        workers: [6, 18],
        zones: ['harbor', 'extramural'],
        terrainModifiers: { seashore: 1.8, island: 2.0, forest: 1.35, river: 0.9 },
        roleModifiers: { port: 1.9, fortress: 1.2 },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'lighthouse',
        name: 'Harbor Lighthouse / Beacon Tower',
        classicalName: 'Pharos',
        category: 'maritime',
        scaling: 'singleton',
        minPop: 1800,
        maxCount: 1,
        requiredTerrains: ['seashore', 'island'],
        workers: [3, 6],
        zones: ['harbor'],
        roleModifiers: { port: 2.0 },
        continuity: { endurance: 'high', ruinPotential: true }
      },

      // --- EXTRACTIVE & RURAL SUPPLY ---
      {
        id: 'quarry_mine',
        name: 'Quarry / Ore Smelting Yard',
        classicalName: 'Metalla / Lapicidinae',
        category: 'extractive',
        scaling: 'supportValue',
        supportValue: 3000,
        minPop: 300,
        requiredTerrains: ['mountains', 'hills'],
        workers: [10, 28],
        zones: ['extramural'],
        terrainModifiers: { mountains: 2.2, hills: 1.4 },
        roleModifiers: { mining: 2.4 },
        continuity: { endurance: 'medium', ruinPotential: true }
      },
      {
        id: 'timber_yard',
        name: 'Timber Yard & Charcoal Kilns',
        classicalName: 'Lignarius',
        category: 'extractive',
        scaling: 'supportValue',
        supportValue: 2600,
        minPop: 250,
        requiredTerrains: ['forest', 'mountains', 'hills'],
        workers: [5, 12],
        zones: ['extramural'],
        terrainModifiers: { forest: 2.2, mountains: 1.1, hills: 0.8 },
        roleModifiers: { port: 1.3, mining: 1.3 },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'salt_works',
        name: 'Salt Pans & Brine Works',
        classicalName: 'Salinae',
        category: 'extractive',
        scaling: 'supportValue',
        supportValue: 4500,
        minPop: 400,
        requiredTerrains: ['seashore', 'marsh', 'desert'],
        workers: [6, 16],
        zones: ['extramural', 'harbor'],
        terrainModifiers: { marsh: 1.8, seashore: 1.6, desert: 1.4 },
        roleModifiers: { trade_hub: 1.4, port: 1.3 },
        continuity: { endurance: 'medium', ruinPotential: false }
      }
    ]
  });
})(globalThis.CityGen = globalThis.CityGen || {});
