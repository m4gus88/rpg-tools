/**
 * Industrial / 19th Century Culture Overlays (5 Distinct Historical Traditions).
 * Registered onto CityGen.data.cultures with eras: ['industrial'].
 */
(function (CityGen) {
  'use strict';

  // 1. VICTORIAN BRITISH & IMPERIAL
  CityGen.registerCulture({
    id: 'victorian_british',
    name: 'Victorian British & Imperial',
    shortName: 'Victorian',
    order: 1,
    eras: ['industrial'],
    description:
      'Soot-stained red-brick cotton mills and foundries, vaulted iron-and-glass railway termini, terraced workers\' rowhouses, gaslit gin palaces, metropolitan police precincts, and sprawling wet docks.',
    densityMultiplier: 1.08,
    layoutStyle: {
      roadPattern: 'hippodamian_grid',
      centerLabel: 'VICTORIA SQUARE',
      citadelLabel: 'GARRISON BARRACKS',
      axes: ['HIGH STREET', 'STATION ROAD'],
      wallShape: 'contour_polygon'
    },
    tierLabels: {
      vicus: 'Mill Village',
      oppidum: 'Market & Rail Town',
      municipium: 'Industrial Borough',
      civitas: 'Manufacturing City',
      metropolis: 'Imperial Metropolis'
    },
    securityTitles: {
      watch: 'Metropolitan Police & Constables',
      garrison: 'Royal Infantry & Artillery Garrison'
    },
    socialClassLabels: {
      patrician: 'Peerage, Mill Owners & Magnates',
      equestrian: 'Solicitors, Engineers, Bankers & Clerks',
      artisan: 'Machinists, Foremen & Shopkeepers',
      plebeian: 'Mill Hands, Navvies & Dockers',
      servile: 'Domestic Servants & Casual Poor'
    },
    housingLabels: {
      elite: 'Georgian & Victorian Terraced Townhouses',
      dense: 'Back-to-Back Brick Tenement Rows',
      modest: 'Slate-Roofed Brick Workers\' Cottages',
      mixedUse: 'High Street Shop-Front Flats'
    },
    genderRoles: {
      military: 1.0,
      watch: 0.98,
      civic_leader: 0.92,
      craft_textile: 0.25,
      hospitality: 0.42,
      trade: 0.65,
      medical: 0.45,
      religious: 0.72,
      household_head: 0.78
    },
    religion: {
      stateFaith: 'Established Anglican Parish Church',
      folkFaith: 'Methodist & Nonconformist Chapels',
      militaryCult: 'Regimental Mess & Freemasonic Lodges',
      syncreticPrefix: 'Imperial',
      diasporaFaiths: ['Irish Catholic Parish', 'East-End Jewish Synagogue', 'Colonial Lascar & Seamen\'s Mission'],
      conqueredSubstrates: ['continental_belle_epoque', 'american_gilded']
    },
    buildingModifiers: {
      steam_factory: 1.55,
      rail_station: 1.4,
      docks_wharf: 1.5,
      gasworks_power: 1.4,
      thermopolium: 1.45,
      printing_house: 1.35
    },
    buildingOverrides: {
      thermopolium: { name: 'Victorian Gin Palace & Public House', classicalName: 'Public House' },
      department_arcade: { name: 'Glass-Vaulted Shopping Arcade', classicalName: 'Arcade' }
    },
    disabledBuildings: [],
    regionalNames: [
      'Manchester', 'Liverpool', 'Birmingham', 'Glasgow', 'Bristol', 'Leeds',
      'Sheffield', 'Newcastle', 'Edinburgh', 'Belfast', 'Cardiff', 'Dublin',
      'York', 'Plymouth', 'Portsmouth', 'Hull'
    ],
    signatureExports: ['Woven Cotton & Woolens', 'Steam Locomotives & Engines', 'Coal & Bessemer Steel', 'Shipping & Marine Insurance']
  });

  // 2. CONTINENTAL EUROPE (HAUSSMANN / BELLE EPOQUE)
  CityGen.registerCulture({
    id: 'continental_belle_epoque',
    name: 'Continental Belle Époque (Ringstraße)',
    shortName: 'Belle Époque',
    order: 2,
    eras: ['industrial'],
    description:
      'Grand Haussmann-style tree-lined boulevards and Ringstraße promenades replacing demolished ramparts, mansard stone apartment blocks, opulent opera houses, grand cafés, polytechnics, and glass-roofed department stores.',
    densityMultiplier: 1.15,
    layoutStyle: {
      roadPattern: 'citadel_bazaar_radial',
      centerLabel: 'PLACE DE LA BOURSE',
      citadelLabel: 'CITADEL PARK',
      axes: ['GRAND BOULEVARD', 'AVENUE DE LA GARE'],
      wallShape: 'circular_or_octagonal'
    },
    tierLabels: {
      vicus: 'Rail Commune',
      oppidum: 'Sous-Préfecture Town',
      municipium: 'Provincial City',
      civitas: 'Grand Boulevard City',
      metropolis: 'Continental Capital'
    },
    securityTitles: {
      watch: 'Gendarmerie & Municipal Police',
      garrison: 'Line Infantry & Fortress Artillery'
    },
    socialClassLabels: {
      patrician: 'Old Nobility, Industrial Barons & Ministers',
      equestrian: 'Haute Bourgeoisie, Professors & Bankers',
      artisan: 'Master Craftsmen, Printers & Restaurateurs',
      plebeian: 'Factory Workers, Clerks & Railmen',
      servile: 'Concierges, Servants & Day-Laborers'
    },
    housingLabels: {
      elite: 'Limestone Hôtels Particuliers & Villas',
      dense: 'Six-Story Mansard Apartment Blocks',
      modest: 'Suburban Faubourg Walk-Ups',
      mixedUse: 'Boulevard Café & Atelier Blocks'
    },
    genderRoles: {
      military: 1.0,
      watch: 0.98,
      civic_leader: 0.92,
      craft_textile: 0.28,
      hospitality: 0.44,
      trade: 0.64,
      medical: 0.50,
      household_head: 0.78
    },
    religion: {
      stateFaith: 'Catholic / Lutheran Civic Parishes',
      folkFaith: 'Secular Republican & Civic Clubs',
      militaryCult: 'Officer Corps & Veteran Associations',
      syncreticPrefix: 'Continental',
      diasporaFaiths: ['Great Municipal Synagogue', 'Protestant / Reformed Temple', 'Bohemian & Free-Thinker Salon'],
      conqueredSubstrates: ['victorian_british', 'imperial_eastern']
    },
    buildingModifiers: {
      coffeehouse: 1.75,
      theatre: 1.65,
      department_arcade: 1.7,
      university: 1.5,
      printing_house: 1.5,
      steam_factory: 1.25
    },
    buildingOverrides: {
      coffeehouse: { name: 'Grand Boulevard Café & Brasserie', classicalName: 'Grand Café' },
      department_arcade: { name: 'Grand Magasin & Passage Couvert', classicalName: 'Galeries' },
      rail_station: { name: 'Grand Gare & Iron Train-Shed', classicalName: 'Gare' }
    },
    disabledBuildings: [],
    regionalNames: [
      'Lyon', 'Marseille', 'Vienna', 'Munich', 'Hamburg', 'Brussels',
      'Milan', 'Turin', 'Leipzig', 'Frankfurt', 'Prague', 'Budapest',
      'Bordeaux', 'Lille', 'Zurich', 'Dresden'
    ],
    signatureExports: ['Precision Machinery & Optics', 'Fine Chemicals & Dyes', 'Printed Books & Fashion', 'Rail Steel & Wines']
  });

  // 3. NORTH AMERICAN GILDED AGE
  CityGen.registerCulture({
    id: 'american_gilded',
    name: 'North American Gilded Age',
    shortName: 'Gilded Age',
    order: 3,
    eras: ['industrial'],
    description:
      'Expansive rectilinear street grids booming around union railway depots, steel mills, grain elevators, brick saloons, telegraph exchanges, immigrant tenement wards, and gilded robber-baron avenues.',
    densityMultiplier: 0.94,
    layoutStyle: {
      roadPattern: 'roman_castrum_grid',
      centerLabel: 'UNION SQUARE',
      citadelLabel: 'STATE ARMORY',
      axes: ['BROADWAY', 'RAILROAD AVENUE'],
      wallShape: 'rectilinear_enclosure'
    },
    tierLabels: {
      vicus: 'Railroad Depot Town',
      oppidum: 'County Seat',
      municipium: 'Booming Rail City',
      civitas: 'Industrial Hub',
      metropolis: 'Gilded Metropolis'
    },
    securityTitles: {
      watch: 'City Police Force & Detectives',
      garrison: 'State National Guard & Armory'
    },
    socialClassLabels: {
      patrician: 'Railroad Tycoons & Steel Magnates',
      equestrian: 'Brokers, Attorneys, Editors & Engineers',
      artisan: 'Machinists, Foremen & Merchants',
      plebeian: 'Immigrant Mill Workers, Railmen & Teamsters',
      servile: 'Domestic Staff & Casual Laborers'
    },
    housingLabels: {
      elite: 'Brownstone Mansions & Gilded Villas',
      dense: 'Brick Dumbbell Tenement Blocks',
      modest: 'Clapboard Frame Houses & Bungalows',
      mixedUse: 'Cast-Iron Front Emporiums & Lofts'
    },
    genderRoles: {
      military: 1.0,
      watch: 0.96,
      civic_leader: 0.90,
      craft_textile: 0.30,
      hospitality: 0.45,
      trade: 0.65,
      medical: 0.48,
      household_head: 0.76
    },
    religion: {
      stateFaith: 'Mainline Protestant Denominations',
      folkFaith: 'Revival Tabernacles & Fraternal Halls',
      militaryCult: 'Veterans\' Post & Civic Militia',
      syncreticPrefix: 'American',
      diasporaFaiths: ['Immigrant Catholic Parish', 'Reform & Orthodox Synagogue', 'Chinatown / Benevolent Association'],
      conqueredSubstrates: ['victorian_british', 'continental_belle_epoque']
    },
    buildingModifiers: {
      rail_station: 1.75,
      steam_factory: 1.5,
      gunsmith_foundry: 1.5,
      telegraph_post: 1.6,
      printing_house: 1.6,
      granary: 1.55
    },
    buildingOverrides: {
      rail_station: { name: 'Union Depot & Freight Yards', classicalName: 'Union Station' },
      thermopolium: { name: 'Brick Corner Saloon & Billiard Hall', classicalName: 'Saloon' },
      barracks: { name: 'Brick National Guard Armory', classicalName: 'Armory' }
    },
    disabledBuildings: [],
    regionalNames: [
      'Chicago', 'Pittsburgh', 'Boston', 'Philadelphia', 'Baltimore', 'St. Louis',
      'Cincinnati', 'Cleveland', 'Detroit', 'Buffalo', 'New Orleans', 'San Francisco',
      'Toronto', 'Montreal', 'Kansas City', 'Milwaukee'
    ],
    signatureExports: ['Bessemer Steel & Rails', 'Locomotives & Farm Machinery', 'Milled Grain & Timber', 'Refined Coal Oil & Textiles']
  });

  // 4. IMPERIAL EASTERN (CENTRAL / RUSSIAN EMPIRE)
  CityGen.registerCulture({
    id: 'imperial_eastern',
    name: 'Eastern Imperial (Prospekt & Rail)',
    shortName: 'Imperial',
    order: 4,
    eras: ['industrial'],
    description:
      'Sweeping imperial prospekts radiating from grand railway stations and gilded cathedrals, brick textile manufactories, military cadet academies, tea salons, and dense courtyard apartment blocks.',
    densityMultiplier: 1.02,
    layoutStyle: {
      roadPattern: 'citadel_bazaar_radial',
      centerLabel: 'IMPERIAL PROSPEKT',
      citadelLabel: 'FORTRESS CITADEL',
      axes: ['NEVSKY PROSPEKT', 'STATION PROSPEKT'],
      wallShape: 'contour_polygon'
    },
    tierLabels: {
      vicus: 'Railway Station Settlement',
      oppidum: 'District Town (Uyezd)',
      municipium: 'Provincial City (Guberniya)',
      civitas: 'Imperial Industrial Center',
      metropolis: 'Imperial Capital'
    },
    securityTitles: {
      watch: 'Gorodovoy Police & Gendarmes',
      garrison: 'Imperial Guards & Artillery Brigade'
    },
    socialClassLabels: {
      patrician: 'Titled Nobility & State Counselors',
      equestrian: 'Guild Merchants, Intelligentsia & Officials',
      artisan: 'Skilled Metalworkers, Printers & Tailors',
      plebeian: 'Factory Operatives, Cabmen & Rail Hands',
      servile: 'Domestic Staff & Seasonal Peasant Migrants'
    },
    housingLabels: {
      elite: 'Neoclassical Noble Palaces & Mansions',
      dense: 'Courtyard Brick Dokhodny Apartments',
      modest: 'Timber-and-Brick Workers\' Barracks',
      mixedUse: 'Arcade Shops & Tea-House Blocks'
    },
    genderRoles: {
      military: 1.0,
      watch: 0.98,
      civic_leader: 0.94,
      craft_textile: 0.26,
      hospitality: 0.42,
      medical: 0.48,
      household_head: 0.80
    },
    religion: {
      stateFaith: 'Imperial Orthodox Cathedral Rite',
      folkFaith: 'Old Believer & Parish Devotions',
      militaryCult: 'Imperial Guards & Officer Assemblies',
      syncreticPrefix: 'Imperial',
      diasporaFaiths: ['Choral Synagogue Quarter', 'Lutheran / German Artisans\' Kirk', 'Tatar Mosque & Tea Quarter'],
      conqueredSubstrates: ['continental_belle_epoque', 'meiji_modernizing']
    },
    buildingModifiers: {
      barracks: 1.55,
      major_temple: 1.4,
      rail_station: 1.4,
      steam_factory: 1.35,
      coffeehouse: 1.35
    },
    buildingOverrides: {
      coffeehouse: { name: 'Samovar Tea Salon & Literary Club', classicalName: 'Traktir' },
      rail_station: { name: 'Imperial Railway Vokzal', classicalName: 'Vokzal' }
    },
    disabledBuildings: [],
    regionalNames: [
      'Warsaw', 'Odessa', 'Kharkiv', 'Riga', 'Kazan', 'Nizhny Novgorod',
      'Yekaterinburg', 'Kiev', 'Lviv', 'Krakow', 'Vilnius', 'Tallinn',
      'Helsinki', 'Tbilisi', 'Saratov', 'Samara'
    ],
    signatureExports: ['Grain & Beet Sugar', 'Heavy Metallurgy & Rails', 'Textiles & Flax Linen', 'Timber & Industrial Oils']
  });

  // 5. MEIJI / MODERNIZING EAST ASIA
  CityGen.registerCulture({
    id: 'meiji_modernizing',
    name: 'Meiji / Modernizing East Asia',
    shortName: 'Meiji',
    order: 5,
    eras: ['industrial'],
    description:
      'Red-brick Westernized railway termini, brick silk filatures, telegraph bureaus, and iron bridges rising beside traditional tiled machiya merchant quarters, tea houses, shrines, and steamship treaty ports.',
    densityMultiplier: 1.18,
    layoutStyle: {
      roadPattern: 'hippodamian_grid',
      centerLabel: 'GINZA BRICK QUARTER',
      citadelLabel: 'IMPERIAL GARRISON',
      axes: ['GINZA AVENUE', 'STATION DORI'],
      wallShape: 'contour_polygon'
    },
    tierLabels: {
      vicus: 'Rail Stop Village',
      oppidum: 'Silk & Rail Town',
      municipium: 'Prefectural City',
      civitas: 'Treaty Port & Industrial Hub',
      metropolis: 'Imperial Metropolis'
    },
    securityTitles: {
      watch: 'Modern Police Box (Koban) & Constables',
      garrison: 'Imperial Army Division & Naval Yard'
    },
    socialClassLabels: {
      patrician: 'Zaibatsu Industrialists & Peers (Kazoku)',
      equestrian: 'Officials, Engineers, Bankers & Professors',
      artisan: 'Machinists, Printers & Traditional Craftsmen',
      plebeian: 'Silk-Mill Workers, Rickshawmen & Sailors',
      servile: 'Apprentices & Casual Wharf Laborers'
    },
    housingLabels: {
      elite: 'Western-Style Brick & Garden Villas',
      dense: 'Tiled Machiya & Brick Commercial Blocks',
      modest: 'Wooden Nagaya Rowhouses',
      mixedUse: 'Gaslit Brick-Town Shopfronts'
    },
    genderRoles: {
      military: 1.0,
      watch: 1.0,
      civic_leader: 0.96,
      craft_textile: 0.18,
      hospitality: 0.36,
      trade: 0.70,
      medical: 0.56,
      household_head: 0.84
    },
    religion: {
      stateFaith: 'Civic Shinto Shrines & Buddhist Temples',
      folkFaith: 'Neighborhood Kami & Festival Guilds',
      militaryCult: 'Garrison & Naval Memorial Shrines',
      syncreticPrefix: 'Modern',
      diasporaFaiths: ['Foreign Treaty-Port Chapel', 'Chinese Merchant Association Hall', 'Christian University Mission'],
      conqueredSubstrates: ['victorian_british', 'american_gilded']
    },
    buildingModifiers: {
      rail_station: 1.55,
      steam_factory: 1.6,
      docks_wharf: 1.6,
      telegraph_post: 1.5,
      printing_house: 1.55,
      university: 1.4
    },
    buildingOverrides: {
      watch_station: { name: 'Metropolitan Police Station & Koban', classicalName: 'Keisatsusho' },
      steam_factory: { name: 'Red-Brick Steam Silk Filature & Mill', classicalName: 'Seishijo' },
      coffeehouse: { name: 'Milk Hall, Tea House & Western Café', classicalName: 'Kissaten' }
    },
    disabledBuildings: [],
    regionalNames: [
      'Yokohama', 'Kobe', 'Osaka', 'Nagoya', 'Kyoto', 'Nagasaki',
      'Sapporo', 'Fukuoka', 'Sendai', 'Hiroshima', 'Hakodate', 'Niigata',
      'Shimonoseki', 'Kanazawa', 'Shizuoka', 'Kagoshima'
    ],
    signatureExports: ['Reeled Silk & Textiles', 'Porcelain & Green Tea', 'Steamships & Coal', 'Copper & Printed Press']
  });
})(globalThis.CityGen = globalThis.CityGen || {});
