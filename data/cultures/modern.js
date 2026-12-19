/**
 * Modern / Contemporary Culture Overlays (5 Distinct Urban Traditions).
 * Registered onto CityGen.data.cultures with eras: ['modern'].
 */
(function (CityGen) {
  'use strict';

  // 1. CONTEMPORARY EUROPEAN METRO
  CityGen.registerCulture({
    id: 'european_historic',
    name: 'Contemporary European Metro',
    shortName: 'European',
    order: 1,
    eras: ['modern'],
    description:
      'Preserved pedestrian Old Town plazas, heritage cathedrals and museums, ring-boulevard trams and metro rail, mid-rise apartment avenues, outdoor café culture, and outer tech parks.',
    densityMultiplier: 1.15,
    layoutStyle: {
      roadPattern: 'citadel_bazaar_radial',
      centerLabel: 'OLD TOWN PLAZA',
      citadelLabel: 'HERITAGE HILL',
      axes: ['RING BOULEVARD', 'CENTRAL AVENUE'],
      wallShape: 'circular_or_octagonal'
    },
    tierLabels: {
      vicus: 'Commuter Town',
      oppidum: 'Regional Town',
      municipium: 'Mid-Size City',
      civitas: 'European Metro',
      metropolis: 'Capital Metropolis'
    },
    securityTitles: {
      watch: 'Municipal & National Police',
      garrison: 'Regional Defense Command'
    },
    socialClassLabels: {
      patrician: 'Executives, Diplomats & Wealthy Patrons',
      equestrian: 'Professionals, Academics & Civil Servants',
      artisan: 'Technicians, Small Business & Designers',
      plebeian: 'Service, Retail, Transit & Logistics Workers',
      servile: 'Precarious & Unhoused Residents'
    },
    housingLabels: {
      elite: 'Restored Townhouses & Penthouse Villas',
      dense: 'Mid-Rise Perimeter Apartment Blocks',
      modest: 'Suburban Terraces & Social Housing',
      mixedUse: 'Ground-Retail Pedestrian Flats'
    },
    genderRoles: {
      military: 0.78,
      watch: 0.70,
      civic_leader: 0.52,
      trade: 0.50,
      hospitality: 0.48,
      medical: 0.44,
      household_head: 0.50
    },
    religion: {
      stateFaith: 'Secular Civic & Historic Christian Parishes',
      folkFaith: 'Cultural Festivals & Secular Community Clubs',
      militaryCult: 'Civic Veterans & Emergency Services',
      syncreticPrefix: 'Euro',
      diasporaFaiths: ['Urban Mosque & Cultural Center', 'Historic & Reform Synagogue', 'Buddhist & Interfaith Center'],
      conqueredSubstrates: ['north_american_metro', 'middle_eastern_gulf']
    },
    buildingModifiers: {
      museum_library: 1.65,
      rail_station: 1.5,
      coffeehouse: 1.55,
      university: 1.45,
      office_tower: 0.85
    },
    buildingOverrides: {},
    disabledBuildings: [],
    regionalNames: [
      'Lyon', 'Milan', 'Munich', 'Amsterdam', 'Barcelona', 'Vienna',
      'Prague', 'Zurich', 'Brussels', 'Lisbon', 'Copenhagen', 'Dublin',
      'Hamburg', 'Edinburgh', 'Florence', 'Bologna'
    ],
    signatureExports: ['Precision Engineering & Pharma', 'Design, Fashion & Tourism', 'Financial & Legal Services', 'Clean Tech & Rail Systems']
  });

  // 2. NORTH AMERICAN METRO
  CityGen.registerCulture({
    id: 'north_american_metro',
    name: 'North American Metro',
    shortName: 'N. American',
    order: 2,
    eras: ['modern'],
    description:
      'Rectilinear downtown grid crowned by glass-and-steel office skyscrapers, orbital beltway expressways, sprawling single-family suburbs, sports arenas, shopping malls, and municipal police/fire precincts.',
    densityMultiplier: 0.72,
    layoutStyle: {
      roadPattern: 'roman_castrum_grid',
      centerLabel: 'DOWNTOWN PLAZA',
      citadelLabel: 'CIVIC OVERLOOK',
      axes: ['MAIN STREET', 'METRO PARKWAY'],
      wallShape: 'rectilinear_enclosure'
    },
    tierLabels: {
      vicus: 'Suburban Town',
      oppidum: 'County Seat',
      municipium: 'Regional City',
      civitas: 'Major Metro Area',
      metropolis: 'Global Metropolis'
    },
    securityTitles: {
      watch: 'City Police Dept. (PD) & SWAT',
      garrison: 'National Guard & Reserve Base'
    },
    socialClassLabels: {
      patrician: 'Tech Founders, Executives & Investors',
      equestrian: 'Engineers, Physicians, Attorneys & Managers',
      artisan: 'Skilled Trades, Contractors & Owners',
      plebeian: 'Service, Retail, Logistics & Delivery Staff',
      servile: 'Precarious & Unhoused Residents'
    },
    housingLabels: {
      elite: 'Gated Estates & Skyline Condos',
      dense: 'High-Rise Apartments & Mid-Rise Condos',
      modest: 'Detached Suburban Homes & Duplexes',
      mixedUse: 'Downtown Loft & Retail Towers'
    },
    genderRoles: {
      military: 0.78,
      watch: 0.74,
      civic_leader: 0.54,
      trade: 0.52,
      hospitality: 0.48,
      medical: 0.44,
      household_head: 0.50
    },
    religion: {
      stateFaith: 'Pluralistic Christian & Secular Civic Life',
      folkFaith: 'Nondenominational & Community Churches',
      militaryCult: 'First Responders & Veterans Posts',
      syncreticPrefix: 'American',
      diasporaFaiths: ['Catholic & Latino Parish Network', 'Reform & Conservative Synagogue', 'Islamic Center, Hindu & Buddhist Temples'],
      conqueredSubstrates: ['european_historic', 'latin_american_metro']
    },
    buildingModifiers: {
      office_tower: 1.75,
      stadium_arena: 1.55,
      department_arcade: 1.5,
      airport_heliport: 1.4,
      rail_station: 0.85
    },
    buildingOverrides: {
      department_arcade: { name: 'Regional Shopping Mall & Retail Plaza', classicalName: 'Mall' },
      watch_station: { name: 'Metro Police Precinct', classicalName: 'Precinct' }
    },
    disabledBuildings: [],
    regionalNames: [
      'Chicago', 'Seattle', 'Boston', 'Toronto', 'Austin', 'Denver',
      'Atlanta', 'Philadelphia', 'Portland', 'Vancouver', 'Minneapolis', 'Miami',
      'San Diego', 'Montreal', 'Pittsburgh', 'Charlotte'
    ],
    signatureExports: ['Software & Cloud Services', 'Aerospace & Medical Tech', 'Media, Finance & Logistics', 'Advanced Manufacturing']
  });

  // 3. EAST ASIAN HIGH-DENSITY MEGACITY
  CityGen.registerCulture({
    id: 'east_asian_megacity',
    name: 'East Asian High-Density Megacity',
    shortName: 'East Asian',
    order: 3,
    eras: ['modern'],
    description:
      'Ultra-dense transit-oriented skyline centered on bullet-rail and subway super-hubs, glowing commercial arcades, corporate skyscrapers, robotics and electronics campuses, and quiet historic shrines tucked between towers.',
    densityMultiplier: 1.55,
    layoutStyle: {
      roadPattern: 'hippodamian_grid',
      centerLabel: 'STATION SQUARE',
      citadelLabel: 'HERITAGE CASTLE PARK',
      axes: ['CHUO DORI', 'BAYSHORE EXPRESSWAY'],
      wallShape: 'contour_polygon'
    },
    tierLabels: {
      vicus: 'Commuter Station Town',
      oppidum: 'Prefectural Town',
      municipium: 'Regional Core City',
      civitas: 'Ordinance Metropolis',
      metropolis: 'Global Megacity'
    },
    securityTitles: {
      watch: 'Metropolitan Police & Koban Boxes',
      garrison: 'Self-Defense / Regional Garrison'
    },
    socialClassLabels: {
      patrician: 'Conglomerate Executives & Senior Officials',
      equestrian: 'Engineers, Corporate Salarymen & Researchers',
      artisan: 'Specialists, Restaurateurs & Tech Craft',
      plebeian: 'Retail, Transit, Logistics & Service Staff',
      servile: 'Part-Time & Precarious Workers'
    },
    housingLabels: {
      elite: 'Luxury Tower Mansions & Garden Villas',
      dense: 'High-Rise Residential Mansion Towers',
      modest: 'Compact Urban Houses & Walk-Up Flats',
      mixedUse: 'Multi-Story Neon Arcade & Office Blocks'
    },
    genderRoles: {
      military: 0.85,
      watch: 0.82,
      civic_leader: 0.68,
      trade: 0.56,
      hospitality: 0.45,
      medical: 0.48,
      household_head: 0.62
    },
    religion: {
      stateFaith: 'Secular Civic Life, Shinto & Buddhist Heritage',
      folkFaith: 'Neighborhood Shrines & Seasonal Festivals',
      militaryCult: 'Disaster-Preparedness & Civic Corps',
      syncreticPrefix: 'East Asian',
      diasporaFaiths: ['Korean / Chinese Cultural District', 'Christian Community Church', 'International Expat & Interfaith Center'],
      conqueredSubstrates: ['north_american_metro', 'european_historic']
    },
    buildingModifiers: {
      rail_station: 1.9,
      office_tower: 1.65,
      tech_industrial_park: 1.65,
      department_arcade: 1.6,
      docks_wharf: 1.5
    },
    buildingOverrides: {
      rail_station: { name: 'High-Speed Rail & Metro Super-Hub', classicalName: 'Central Station' },
      watch_station: { name: 'Metropolitan Police HQ & Koban', classicalName: 'Koban' }
    },
    disabledBuildings: [],
    regionalNames: [
      'Osaka', 'Yokohama', 'Busan', 'Taipei', 'Nagoya', 'Fukuoka',
      'Sapporo', 'Incheon', 'Kobe', 'Kyoto', 'Kaohsiung', 'Sendai',
      'Shenzhen', 'Singapore', 'Hiroshima', 'Daegu'
    ],
    signatureExports: ['Semiconductors & Robotics', 'Automobiles & High-Speed Rail', 'Precision Optics & Electronics', 'Maritime Container Logistics']
  });

  // 4. CONTEMPORARY MIDDLE EASTERN / GULF HUB
  CityGen.registerCulture({
    id: 'middle_eastern_gulf',
    name: 'Middle Eastern / Gulf Hub',
    shortName: 'Gulf / MENA',
    order: 4,
    eras: ['modern'],
    description:
      'Gleaming glass financial towers and coastal corniche boulevards rising beside restored historic stone souqs, monumental mosques, luxury shopping malls, deepwater container ports, and aviation hubs.',
    densityMultiplier: 1.05,
    layoutStyle: {
      roadPattern: 'citadel_bazaar_radial',
      centerLabel: 'CORNICHE & SOUQ',
      citadelLabel: 'HERITAGE FORT',
      axes: ['CORNICHE BOULEVARD', 'FINANCIAL AVENUE'],
      wallShape: 'contour_polygon'
    },
    tierLabels: {
      vicus: 'Oasis & Highway Town',
      oppidum: 'Provincial Hub',
      municipium: 'Regional Trade City',
      civitas: 'Maritime & Energy Metropolis',
      metropolis: 'Global Crossroads Hub'
    },
    securityTitles: {
      watch: 'Municipal Police & Traffic Directorate',
      garrison: 'National Defense & Coast Guard'
    },
    socialClassLabels: {
      patrician: 'Ruling Families, Ministers & Magnates',
      equestrian: 'Bankers, Engineers, Physicians & Expat Leads',
      artisan: 'Merchants, Contractors & Tech Specialists',
      plebeian: 'Hospitality, Port & Construction Workforce',
      servile: 'Migrant Domestic & Day Labor'
    },
    housingLabels: {
      elite: 'Walled Marble Villas & Marina Penthouses',
      dense: 'Air-Conditioned Residential High-Rises',
      modest: 'Courtyard Townhouses & Worker Flats',
      mixedUse: 'Modern Boulevard & Historic Souq Blocks'
    },
    genderRoles: {
      military: 0.90,
      watch: 0.86,
      civic_leader: 0.72,
      trade: 0.68,
      hospitality: 0.62,
      medical: 0.50,
      household_head: 0.76
    },
    religion: {
      stateFaith: 'Contemporary Islam & Grand Mosques',
      folkFaith: 'Neighborhood Majlis & Heritage Traditions',
      militaryCult: 'National Guard & Heritage Corps',
      syncreticPrefix: 'Levantine',
      diasporaFaiths: ['South Asian Expat Community Center', 'Eastern Christian & Expat Parish', 'International Diplomatic Quarter'],
      conqueredSubstrates: ['european_historic', 'east_asian_megacity']
    },
    buildingModifiers: {
      office_tower: 1.75,
      department_arcade: 1.7,
      docks_wharf: 1.65,
      airport_heliport: 1.7,
      inn: 1.6,
      major_temple: 1.4
    },
    buildingOverrides: {
      major_temple: { name: 'Grand National Mosque', classicalName: 'Grand Mosque' },
      department_arcade: { name: 'Grand Mall & Restored Souq', classicalName: 'Grand Mall' }
    },
    disabledBuildings: [],
    regionalNames: [
      'Doha', 'Muscat', 'Amman', 'Alexandria', 'Izmir', 'Casablanca',
      'Beirut', 'Jeddah', 'Manama', 'Kuwait City', 'Tunis', 'Abu Dhabi',
      'Sharjah', 'Aqaba', 'Rabat', 'Antalya'
    ],
    signatureExports: ['Energy, Petrochemicals & Metals', 'Global Aviation & Transshipment', 'Islamic Finance & Real Estate', 'Tourism & Luxury Trade']
  });

  // 5. CONTEMPORARY LATIN AMERICAN METROPOLIS
  CityGen.registerCulture({
    id: 'latin_american_metro',
    name: 'Latin American Metropolis',
    shortName: 'Latin Am.',
    order: 5,
    eras: ['modern'],
    description:
      'Historic Centro Histórico Plaza Mayor framed by colonial cathedrals and modern financial avenues, vast university campuses, roaring football stadiums, open-air markets, and vibrant hillside neighborhoods.',
    densityMultiplier: 1.18,
    layoutStyle: {
      roadPattern: 'roman_castrum_grid',
      centerLabel: 'PLAZA DE ARMAS',
      citadelLabel: 'MIRADOR HILL',
      axes: ['AVENIDA CENTRAL', 'PASEO REFORMA'],
      wallShape: 'contour_polygon'
    },
    tierLabels: {
      vicus: 'Pueblo & Highway Town',
      oppidum: 'Provincial Town',
      municipium: 'Regional City',
      civitas: 'State Capital Metro',
      metropolis: 'Continental Megacity'
    },
    securityTitles: {
      watch: 'Metropolitan Police & Civil Guard',
      garrison: 'Regional Army & Federal Garrison'
    },
    socialClassLabels: {
      patrician: 'Industrialists, Landowners & Elites',
      equestrian: 'Professionals, Academics & Bankers',
      artisan: 'Merchants, Technicians & Shop Owners',
      plebeian: 'Factory, Transit, Market & Service Workers',
      servile: 'Informal Economy & Hillside Residents'
    },
    housingLabels: {
      elite: 'Walled Garden Mansions & High-Rise Condos',
      dense: 'Concrete Mid-Rise & Tower Apartments',
      modest: 'Brick & Stucco Hillside Neighborhood Homes',
      mixedUse: 'Centro Histórico Shop-Front Blocks'
    },
    genderRoles: {
      military: 0.84,
      watch: 0.78,
      civic_leader: 0.56,
      trade: 0.52,
      hospitality: 0.48,
      medical: 0.44,
      household_head: 0.58
    },
    religion: {
      stateFaith: 'Catholic Parishes & Historic Cathedrals',
      folkFaith: 'Evangelical Churches & Patron-Saint Fiestas',
      militaryCult: 'Civic Ceremonial & National Guard',
      syncreticPrefix: 'Mestizo',
      diasporaFaiths: ['Indigenous Heritage & Syncretic Shrines', 'Evangelical Community Temple', 'Jewish & Levantine Merchant Quarter'],
      conqueredSubstrates: ['north_american_metro', 'european_historic']
    },
    buildingModifiers: {
      stadium_arena: 1.85,
      university: 1.55,
      macellum: 1.5,
      office_tower: 1.35,
      major_temple: 1.35
    },
    buildingOverrides: {
      stadium_arena: { name: 'Estadio Municipal & Sports Arena', classicalName: 'Estadio' },
      curia: { name: 'Palacio Municipal & Civic Hall', classicalName: 'Palacio Municipal' }
    },
    disabledBuildings: [],
    regionalNames: [
      'Guadalajara', 'Monterrey', 'Medellín', 'Valparaíso', 'Montevideo', 'Córdoba',
      'Curitiba', 'Recife', 'Quito', 'Cartagena', 'Rosario', 'Puebla',
      'San José', 'Panama City', 'Arequipa', 'Salvador'
    ],
    signatureExports: ['Automotive & Aerospace Parts', 'Coffee, Agribusiness & Wine', 'Minerals & Manufactured Goods', 'Regional Finance & Culture']
  });
})(globalThis.CityGen = globalThis.CityGen || {});
