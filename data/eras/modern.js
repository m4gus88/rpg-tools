/**
 * Era Profile: Modern / Contemporary Era (c. 1960 – Present).
 * Pure structured data registered onto CityGen.data.eras['modern'].
 */
(function (CityGen) {
  'use strict';

  CityGen.registerEra({
    id: 'modern',
    name: 'Modern / Contemporary',
    shortName: 'Modern',
    periodLabel: 'c. 1960 – Present',
    order: 5,
    description:
      'Contemporary metropolitan cities featuring glass-and-steel commercial skylines, orbital expressway beltways, high-speed rail and transit hubs, regional hospitals, universities, museums, stadiums, and preserved historic old-town cores.',

    populationBounds: {
      min: 1000,
      max: 10000000,
      defaultPop: 150000,
      presets: [
        { value: 5000, label: '5k' },
        { value: 35000, label: '35k' },
        { value: 200000, label: '200k' },
        { value: 1000000, label: '1M' },
        { value: 5000000, label: '5M' }
      ]
    },

    settlementTiers: [
      { maxPop: 10000, id: 'vicus', label: 'Small Town / Suburb', densityPerHa: 35 },
      { maxPop: 60000, id: 'oppidum', label: 'Regional Town', densityPerHa: 55 },
      { maxPop: 350000, id: 'municipium', label: 'Mid-Size City', densityPerHa: 85 },
      { maxPop: 1800000, id: 'civitas', label: 'Major Metropolis', densityPerHa: 125 },
      { maxPop: 99999999, id: 'metropolis', label: 'Global Megacity', densityPerHa: 175 }
    ],

    demographics: {
      avgHouseholdSize: 2.6,
      householdSizeVariance: 0.3,
      ageDistribution: {
        child: 0.21,
        adult: 0.62,
        elder: 0.17
      },
      laborParticipation: {
        child: 0.02,
        adult: 0.80,
        elder: 0.18
      },
      security: {
        watch: {
          title: 'Municipal Police Department',
          perCapita: 360,
          minPop: 1000,
          minCount: 6,
          roleModifiers: { capital: 1.45, trade_hub: 1.2, port: 1.2, fortress: 1.1 }
        },
        garrison: {
          title: 'National Guard / Regional Defense Base',
          perCapita: 1100,
          minPop: 20000,
          minCount: 25,
          roleModifiers: { fortress: 5.0, capital: 2.2, port: 1.4, trade_hub: 0.7, agricultural: 0.3 },
          terrainModifiers: { island: 1.35 }
        }
      },
      socialClasses: [
        { id: 'patrician', label: 'Executives, Investors & Civic Elites', share: 0.04 },
        { id: 'equestrian', label: 'Professionals, Engineers & Academics', share: 0.28 },
        { id: 'artisan', label: 'Technicians, Small Business & Trades', share: 0.28 },
        { id: 'plebeian', label: 'Service, Retail, Logistics & Transit Staff', share: 0.33 },
        { id: 'servile', label: 'Precarious Gig & Unhoused / Indigent', share: 0.07 }
      ],
      housing: {
        domusHouseholdCapacity: 1,
        tabernaHouseholdCapacity: 1,
        cottageHouseholdCapacity: 1,
        insulaMinPop: 3500,
        insulaHouseholdCapacity: 24,
        insulaShareAtLargePop: 0.68
      },
      genderRoles: {
        military: 0.78,
        watch: 0.72,
        civic_leader: 0.54,
        heavy_labor: 0.78,
        craft_metal_wood: 0.76,
        craft_general: 0.54,
        craft_textile: 0.44,
        hospitality: 0.48,
        trade: 0.52,
        religious: 0.62,
        medical: 0.46,
        household_head: 0.52,
        underworld_enforcer: 0.80,
        underworld_rogue: 0.58
      }
    },

    fortifications: {
      tiers: [
        {
          id: 'unwalled',
          maxPop: 25000,
          name: 'Open Municipal Limits & Arterial Bypass',
          wallType: 'none',
          baseGates: 0,
          towerSpacingMeters: 0,
          description: 'Open contemporary town ringed by suburban avenues, highway exits, and greenbelt parks.'
        },
        {
          id: 'ring_boulevard',
          maxPop: 400000,
          name: 'Inner Ring Road & Transit Corridor',
          wallType: 'ring_boulevard',
          baseGates: 4,
          towerSpacingMeters: 0,
          description: 'Landscaped multi-lane orbital ring road and rapid-transit corridor encircling the downtown and historic core.'
        },
        {
          id: 'metro_beltway',
          maxPop: 99999999,
          name: 'Divided Orbital Expressway & Metro Beltway',
          wallType: 'metro_beltway',
          baseGates: 6,
          towerSpacingMeters: 0,
          description: 'Grade-separated multi-lane orbital expressway linking radial motorways, airport approaches, and outer business parks.'
        }
      ],
      roleTierShift: {
        fortress: 1,
        capital: 1,
        port: 0,
        trade_hub: 0,
        mining: 0,
        religious: 0,
        agricultural: -1
      }
    },

    categories: [
      { id: 'civic', label: 'Civic, Transit, Health & Culture' },
      { id: 'religious', label: 'Historic & Modern Faith Centers' },
      { id: 'military', label: 'Police, Fire & Defense' },
      { id: 'food', label: 'Supermarkets, Markets & Dining' },
      { id: 'craft', label: 'Tech Parks, Industry & Utilities' },
      { id: 'trade', label: 'Downtown Towers, Finance & Retail' },
      { id: 'hospitality', label: 'Hotels, Cafés, Arts & Stadiums' },
      { id: 'maritime', label: 'Container Ports & Aviation' },
      { id: 'extractive', label: 'Power Grid, Logistics & Quarries' }
    ],

    buildings: [
      // --- CIVIC, TRANSIT, HEALTH & CULTURE ---
      {
        id: 'forum',
        name: 'Civic Plaza & Pedestrian Square',
        classicalName: 'Civic Center',
        category: 'civic',
        minPop: 1000,
        maxCount: 2,
        perCapita: 180000,
        workersPerUnit: 8,
        placement: { zone: 'center', prefers: ['flat'] },
        continuity: { endurance: 'very_high', ruinPotential: false }
      },
      {
        id: 'rail_station',
        name: 'Central Rail & Metro Transit Hub',
        classicalName: 'Central Hub',
        category: 'civic',
        minPop: 4000,
        maxCount: 3,
        perCapita: 180000,
        workersPerUnit: 45,
        roleModifiers: { capital: 1.6, trade_hub: 1.5, port: 1.3 },
        placement: { zone: 'inner_or_gate', prefers: ['main_road', 'gates'] },
        continuity: { endurance: 'very_high', ruinPotential: false }
      },
      {
        id: 'curia',
        name: 'City Hall & Municipal Government',
        classicalName: 'City Hall',
        category: 'civic',
        minPop: 1500,
        maxCount: 1,
        perCapita: 120000,
        workersPerUnit: 40,
        placement: { zone: 'center', prefers: ['forum'] },
        continuity: { endurance: 'very_high', ruinPotential: false }
      },
      {
        id: 'basilica',
        name: 'Superior Courthouse & Civic Registry',
        classicalName: 'Courthouse',
        category: 'civic',
        minPop: 12000,
        maxCount: 2,
        perCapita: 160000,
        workersPerUnit: 32,
        roleModifiers: { capital: 1.8 },
        placement: { zone: 'center', prefers: ['forum'] },
        continuity: { endurance: 'very_high', ruinPotential: false }
      },
      {
        id: 'hospital',
        name: 'Regional Medical Center & ER',
        classicalName: 'Medical Center',
        category: 'civic',
        minPop: 5000,
        maxCount: 4,
        perCapita: 95000,
        workersPerUnit: 55,
        placement: { zone: 'inner', prefers: ['main_road', 'high_ground'] },
        continuity: { endurance: 'very_high', ruinPotential: false }
      },
      {
        id: 'museum_library',
        name: 'Central Library & Heritage Museum',
        classicalName: 'Civic Museum',
        category: 'civic',
        minPop: 3500,
        maxCount: 3,
        perCapita: 110000,
        workersPerUnit: 20,
        roleModifiers: { capital: 1.7, religious: 1.3 },
        placement: { zone: 'center', prefers: ['forum', 'quiet'] },
        continuity: { endurance: 'very_high', ruinPotential: false }
      },
      {
        id: 'university',
        name: 'Research University & Campus',
        classicalName: 'University',
        category: 'civic',
        minPop: 22000,
        maxCount: 2,
        perCapita: 220000,
        workersPerUnit: 65,
        roleModifiers: { capital: 1.7, trade_hub: 1.3 },
        placement: { zone: 'inner', prefers: ['quiet', 'high_ground'] },
        continuity: { endurance: 'very_high', ruinPotential: false }
      },
      {
        id: 'school_rhetoric',
        name: 'Public High School & Academy',
        classicalName: 'High School',
        category: 'civic',
        minPop: 1500,
        perCapita: 18000,
        workersPerUnit: 18,
        placement: { zone: 'any', prefers: ['residential_rich'] },
        continuity: { endurance: 'high', ruinPotential: false }
      },
      {
        id: 'printing_house',
        name: 'Newsroom & Broadcast Media Studio',
        classicalName: 'Media Hub',
        category: 'civic',
        minPop: 8000,
        perCapita: 55000,
        workersPerUnit: 24,
        roleModifiers: { capital: 1.8, trade_hub: 1.4 },
        placement: { zone: 'center', prefers: ['forum', 'main_road'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'telegraph_post',
        name: 'Central Post Office & Telecom Exchange',
        classicalName: 'Post & Telecom',
        category: 'civic',
        minPop: 2000,
        maxCount: 4,
        perCapita: 45000,
        workersPerUnit: 16,
        placement: { zone: 'inner', prefers: ['main_road'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'physician',
        name: 'Outpatient Clinic & Pharmacy',
        classicalName: 'Clinic',
        category: 'civic',
        minPop: 1000,
        perCapita: 9500,
        workersPerUnit: 8,
        placement: { zone: 'any', prefers: ['main_road'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'necropolis',
        name: 'Memorial Park & Municipal Cemetery',
        classicalName: 'Memorial Park',
        category: 'civic',
        minPop: 1000,
        maxCount: 3,
        perCapita: 120000,
        workersPerUnit: 5,
        placement: { zone: 'extramural', prefers: ['main_road_outside_gate'] },
        continuity: { endurance: 'very_high', ruinPotential: false }
      },

      // --- RELIGIOUS ---
      {
        id: 'major_temple',
        name: 'Historic Cathedral / Grand Sanctuary',
        classicalName: 'Heritage Sanctuary',
        category: 'religious',
        minPop: 4000,
        maxCount: 3,
        perCapita: 140000,
        workersPerUnit: 12,
        roleModifiers: { religious: 2.0 },
        placement: { zone: 'center', prefers: ['high_ground', 'forum'] },
        continuity: { endurance: 'very_high', ruinPotential: false }
      },
      {
        id: 'neighborhood_shrine',
        name: 'Neighborhood Church, Mosque or Temple',
        classicalName: 'Community Faith Center',
        category: 'religious',
        minPop: 1000,
        perCapita: 14000,
        workersPerUnit: 4,
        placement: { zone: 'any', prefers: ['crossroads'] },
        continuity: { endurance: 'high', ruinPotential: false }
      },

      // --- POLICE, FIRE & DEFENSE ---
      {
        id: 'watch_station',
        name: 'Police Precinct & Detective Bureau',
        classicalName: 'Police Precinct',
        category: 'military',
        minPop: 1200,
        perCapita: 28000,
        workersPerUnit: 24,
        roleModifiers: { capital: 1.4, port: 1.2 },
        placement: { zone: 'gate_or_center', prefers: ['main_road'] },
        continuity: { endurance: 'high', ruinPotential: false }
      },
      {
        id: 'police_fire_hq',
        name: 'Fire Station & EMS Rescue Depot',
        classicalName: 'Firehouse',
        category: 'military',
        minPop: 1500,
        perCapita: 32000,
        workersPerUnit: 18,
        placement: { zone: 'any', prefers: ['main_road', 'gates'] },
        continuity: { endurance: 'high', ruinPotential: false }
      },
      {
        id: 'barracks',
        name: 'National Guard Base & Command Center',
        classicalName: 'Defense Base',
        category: 'military',
        minPop: 20000,
        maxCount: 3,
        perCapita: 180000,
        workersPerUnit: 45,
        roleModifiers: { fortress: 3.0, capital: 1.7, port: 1.3 },
        placement: { zone: 'citadel_or_wall', prefers: ['high_ground', 'extramural'] },
        continuity: { endurance: 'high', ruinPotential: false }
      },

      // --- FOOD & DINING ---
      {
        id: 'macellum',
        name: 'Supermarket & Fresh Food Hall',
        classicalName: 'Supermarket',
        category: 'food',
        minPop: 1500,
        perCapita: 16000,
        workersPerUnit: 22,
        placement: { zone: 'any', prefers: ['main_road'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'bakery',
        name: 'Artisan Bakery & Delicatessen',
        classicalName: 'Bakery',
        category: 'food',
        minPop: 1000,
        perCapita: 8500,
        workersPerUnit: 6,
        placement: { zone: 'any', prefers: ['main_road'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'thermopolium',
        name: 'Neighborhood Restaurant, Pub & Diner',
        classicalName: 'Restaurant',
        category: 'food',
        minPop: 1000,
        perCapita: 5200,
        workersPerUnit: 9,
        placement: { zone: 'any', prefers: ['main_road'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },

      // --- TECH PARKS, INDUSTRY & UTILITIES ---
      {
        id: 'tech_industrial_park',
        name: 'Tech Campus & Clean Manufacturing Park',
        classicalName: 'Tech Park',
        category: 'craft',
        minPop: 4000,
        perCapita: 26000,
        workersPerUnit: 55,
        roleModifiers: { trade_hub: 1.5, capital: 1.4, mining: 1.3 },
        placement: { zone: 'extramural', prefers: ['extramural', 'gates'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'steam_factory',
        name: 'Heavy Manufacturing & Assembly Plant',
        classicalName: 'Industrial Plant',
        category: 'craft',
        minPop: 3500,
        perCapita: 32000,
        workersPerUnit: 60,
        roleModifiers: { mining: 1.7, port: 1.4, agricultural: 0.6 },
        placement: { zone: 'industrial_water', prefers: ['river', 'extramural'] },
        continuity: { endurance: 'medium', ruinPotential: true }
      },
      {
        id: 'blacksmith',
        name: 'Auto Repair Garage & Service Station',
        classicalName: 'Service Garage',
        category: 'craft',
        minPop: 1000,
        perCapita: 9500,
        workersPerUnit: 8,
        placement: { zone: 'artisan_or_gate', prefers: ['gates', 'main_road'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'carpenter_mason',
        name: 'Construction Depot & Hardware Supply',
        classicalName: 'Contractors\' Yard',
        category: 'craft',
        minPop: 1500,
        perCapita: 18000,
        workersPerUnit: 14,
        placement: { zone: 'outer', prefers: ['gates', 'extramural'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },

      // --- DOWNTOWN TOWERS, FINANCE & RETAIL ---
      {
        id: 'office_tower',
        name: 'Commercial High-Rise & Office Tower',
        classicalName: 'Corporate Tower',
        category: 'trade',
        minPop: 15000,
        perCapita: 24000,
        workersPerUnit: 75,
        roleModifiers: { capital: 1.8, trade_hub: 1.9, port: 1.4 },
        placement: { zone: 'center', prefers: ['forum', 'main_road'] },
        continuity: { endurance: 'high', ruinPotential: false }
      },
      {
        id: 'customs_bourse',
        name: 'Financial Exchange & Central Bank Tower',
        classicalName: 'Financial Exchange',
        category: 'trade',
        minPop: 25000,
        maxCount: 2,
        perCapita: 180000,
        workersPerUnit: 55,
        roleModifiers: { capital: 1.8, trade_hub: 2.0, port: 1.4 },
        placement: { zone: 'center', prefers: ['forum'] },
        continuity: { endurance: 'very_high', ruinPotential: false }
      },
      {
        id: 'department_arcade',
        name: 'Shopping Mall & Retail Galleria',
        classicalName: 'Shopping Center',
        category: 'trade',
        minPop: 8000,
        maxCount: 4,
        perCapita: 48000,
        workersPerUnit: 42,
        placement: { zone: 'inner_or_gate', prefers: ['main_road', 'gates'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'moneychanger',
        name: 'Retail Bank Branch & Credit Union',
        classicalName: 'Bank Branch',
        category: 'trade',
        minPop: 2000,
        perCapita: 22000,
        workersPerUnit: 12,
        placement: { zone: 'center', prefers: ['forum', 'main_road'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'merchant_house',
        name: 'Logistics Warehouse & Distribution Hub',
        classicalName: 'Distribution Center',
        category: 'trade',
        minPop: 3500,
        perCapita: 28000,
        workersPerUnit: 28,
        placement: { zone: 'outer_or_harbor', prefers: ['harbor', 'gates', 'extramural'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      },

      // --- HOSPITALITY, CAFES, ARTS & STADIUMS ---
      {
        id: 'coffeehouse',
        name: 'Espresso Café, Bistro & Co-Working Lounge',
        classicalName: 'Café & Lounge',
        category: 'hospitality',
        minPop: 1500,
        perCapita: 8500,
        workersPerUnit: 8,
        placement: { zone: 'inner', prefers: ['forum', 'main_road'] },
        continuity: { endurance: 'low', ruinPotential: false }
      },
      {
        id: 'inn',
        name: 'Downtown Business Hotel & Suites',
        classicalName: 'Metro Hotel',
        category: 'hospitality',
        minPop: 3000,
        perCapita: 24000,
        workersPerUnit: 28,
        placement: { zone: 'center', prefers: ['forum', 'gates', 'harbor'] },
        continuity: { endurance: 'medium', ruinPotential: false }
      },
      {
        id: 'theatre',
        name: 'Performing Arts Center & Cinema Multiplex',
        classicalName: 'Arts Center',
        category: 'hospitality',
        minPop: 10000,
        maxCount: 3,
        perCapita: 75000,
        workersPerUnit: 26,
        placement: { zone: 'inner', prefers: ['forum', 'main_road'] },
        continuity: { endurance: 'high', ruinPotential: false }
      },
      {
        id: 'stadium_arena',
        name: 'Municipal Sports Stadium & Concert Arena',
        classicalName: 'Metro Stadium',
        category: 'hospitality',
        minPop: 25000,
        maxCount: 2,
        perCapita: 240000,
        workersPerUnit: 45,
        roleModifiers: { capital: 1.6, trade_hub: 1.3 },
        placement: { zone: 'outer', prefers: ['extramural', 'main_road'] },
        continuity: { endurance: 'very_high', ruinPotential: false }
      },

      // --- CONTAINER PORTS & AVIATION ---
      {
        id: 'docks_wharf',
        name: 'Container Port & Deepwater Terminal',
        classicalName: 'Container Terminal',
        category: 'maritime',
        minPop: 3000,
        perCapita: 45000,
        workersPerUnit: 52,
        requiresAnyTerrain: ['seashore', 'river', 'lake', 'island'],
        roleModifiers: { port: 2.4, trade_hub: 1.4 },
        placement: { zone: 'waterfront', prefers: ['harbor', 'river'] },
        continuity: { endurance: 'very_high', ruinPotential: false }
      },
      {
        id: 'airport_heliport',
        name: 'Regional Airport Terminal / Heliport',
        classicalName: 'Air Terminal',
        category: 'maritime',
        minPop: 35000,
        maxCount: 1,
        perCapita: 350000,
        workersPerUnit: 65,
        roleModifiers: { capital: 1.8, trade_hub: 1.6, port: 1.4 },
        placement: { zone: 'extramural', prefers: ['extramural', 'flat'] },
        continuity: { endurance: 'very_high', ruinPotential: false }
      },

      // --- POWER GRID & EXTRACTIVE ---
      {
        id: 'gasworks_power',
        name: 'Electrical Substation & Power Plant',
        classicalName: 'Power Station',
        category: 'extractive',
        minPop: 5000,
        maxCount: 3,
        perCapita: 85000,
        workersPerUnit: 24,
        placement: { zone: 'industrial_water', prefers: ['river', 'extramural'] },
        continuity: { endurance: 'high', ruinPotential: false }
      },
      {
        id: 'aqueduct_cistern',
        name: 'Municipal Water Treatment & Reservoir',
        classicalName: 'Water Plant',
        category: 'extractive',
        minPop: 6000,
        maxCount: 2,
        perCapita: 110000,
        workersPerUnit: 16,
        placement: { zone: 'high_ground', prefers: ['hills', 'river'] },
        continuity: { endurance: 'high', ruinPotential: false }
      }
    ]
  });
})(globalThis.CityGen = globalThis.CityGen || {});
