/**
 * Medieval Era Culture Overlays (5 Distinct Historical Traditions).
 * Registered onto CityGen.data.cultures with eras: ['medieval'].
 */
(function (CityGen) {
  'use strict';

  // 1. WESTERN EUROPEAN (Feudal Borough / Free City)
  CityGen.registerCulture({
    id: 'feudal_west',
    name: 'Western European (Feudal Borough)',
    shortName: 'Feudal',
    order: 1,
    eras: ['medieval'],
    description:
      'Organic winding guild streets converging on a cobbled Market Square and stone Cathedral, guarded by a feudal Castle Keep, half-timbered townhouses, and crenellated curtain walls.',
    densityMultiplier: 1.0,
    layoutStyle: {
      roadPattern: 'organic_contour_oppidum',
      centerLabel: 'MARKET SQUARE',
      citadelLabel: 'CASTLE KEEP',
      axes: ['HIGH STREET', 'CHURCHGATE WAY'],
      wallShape: 'contour_polygon'
    },
    tierLabels: {
      vicus: 'Thorp (Hamlet)',
      oppidum: 'Market Village',
      municipium: 'Chartered Borough',
      civitas: 'Cathedral / Free City',
      metropolis: 'Royal Capital'
    },
    securityTitles: {
      watch: 'Town Watch & Bailiff\'s Sergeants',
      garrison: 'Castle Garrison & Men-at-Arms'
    },
    socialClassLabels: {
      patrician: 'Lords, Knights & High Clergy',
      equestrian: 'Burghers, Aldermen & Guildmasters',
      artisan: 'Guild Craftsmen & Journeymen',
      plebeian: 'Townsfolk, Carters & Yeomen',
      servile: 'Servants, Cottars & Villeins'
    },
    housingLabels: {
      elite: 'Stone Townhouses & Noble Manors',
      dense: 'Jettied Half-Timbered Tenements',
      modest: 'Wattle-and-Timber Cottages',
      mixedUse: 'Merchant Shop-Fronts & Lofts'
    },
    genderRoles: {
      military: 1.0,
      watch: 1.0,
      civic_leader: 0.94,
      craft_textile: 0.35,
      hospitality: 0.45,
      religious: 0.64,
      household_head: 0.82
    },
    religion: {
      stateFaith: 'Western Latin Christendom',
      folkFaith: 'Saints\' Shrines & Rural Folk Custom',
      militaryCult: 'Chivalric Military Orders',
      syncreticPrefix: 'Latin',
      diasporaFaiths: ['Jewish Quarter & Synagogue', 'Waldensian / Lay Piety Circle', 'Hospitaller Confraternity'],
      conqueredSubstrates: ['norse_north', 'islamic_caliphate', 'eastern_frontier']
    },
    buildingModifiers: {
      monastery: 1.35,
      major_temple: 1.25,
      curia: 1.3,
      armorer_fletcher: 1.3,
      inn: 1.25,
      public_baths: 0.55
    },
    buildingOverrides: {},
    disabledBuildings: [],
    regionalNames: [
      'Ghent', 'Bruges', 'Rouen', 'York', 'Nuremberg', 'Augsburg',
      'Lubeck', 'Bologna', 'Siena', 'Toledo', 'Orleans', 'Winchester',
      'Strasbourg', 'Cologne', 'Carcassonne', 'Basel'
    ],
    signatureExports: ['Broadcloth Wool', 'Forged Arms & Armor', 'Ale & Mead', 'Cut Timber']
  });

  // 2. BYZANTINE / EASTERN ROMAN (Kastron / Polis)
  CityGen.registerCulture({
    id: 'byzantine',
    name: 'Byzantine / Eastern Roman (Kastron)',
    shortName: 'Byzantine',
    order: 2,
    eras: ['medieval'],
    description:
      'Heir to Classical urbanism: colonnaded imperial avenues (Mese), domed basilicas, vaulted cisterns, fortified kastron citadels, silk workshops, and bustling maritime emporia.',
    densityMultiplier: 1.12,
    layoutStyle: {
      roadPattern: 'hippodamian_grid',
      centerLabel: 'FORUM / MESE',
      citadelLabel: 'KASTRON',
      axes: ['MESE AVENUE', 'HARBOR COLONNADE'],
      wallShape: 'rectilinear_chamfered'
    },
    tierLabels: {
      vicus: 'Chorion (Village)',
      oppidum: 'Komopolis (Market Town)',
      municipium: 'Kastron (Fortified Town)',
      civitas: 'Thema Capital (Polis)',
      metropolis: 'Imperial Metropolis'
    },
    securityTitles: {
      watch: 'Eparch\'s Watch & Vigla Patrol',
      garrison: 'Tagmata & Thematic Garrison'
    },
    socialClassLabels: {
      patrician: 'Dynatoi Aristocracy & Bishops',
      equestrian: 'Imperial Bureaucrat & Silk Merchants',
      artisan: 'Guild Artisans & Iconographers',
      plebeian: 'Citizens, Sailors & Farmers',
      servile: 'Dependent Tenants & Servants'
    },
    housingLabels: {
      elite: 'Courtyard Stone Mansions (Oikoi)',
      dense: 'Multi-Story Brick & Timber Blocks',
      modest: 'Plastered Stone Dwellings',
      mixedUse: 'Colonnaded Ergasteria Shops'
    },
    genderRoles: {
      military: 1.0,
      watch: 1.0,
      civic_leader: 0.92,
      trade: 0.78,
      religious: 0.65,
      household_head: 0.80
    },
    religion: {
      stateFaith: 'Eastern Orthodox Christendom',
      folkFaith: 'Icon Veneration & Local Shrines',
      militaryCult: 'Veneration of St. George & Demetrios',
      syncreticPrefix: 'Greco',
      diasporaFaiths: ['Armenian Apostolic Quarter', 'Romaniote Jewish Community', 'Latin Merchant Chapel'],
      conqueredSubstrates: ['eastern_frontier', 'islamic_caliphate', 'feudal_west']
    },
    buildingModifiers: {
      aqueduct_cistern: 1.65,
      major_temple: 1.45,
      public_baths: 1.35,
      glass_jeweler: 1.5,
      weaver_tailor: 1.45,
      docks_wharf: 1.25
    },
    buildingOverrides: {
      curia: { name: 'Praetorium & Eparch\'s Hall', classicalName: 'Praetorion' },
      basilica: { name: 'Imperial Law Court & Silk Exchange', classicalName: 'Basilike' },
      major_temple: { name: 'Domed Cathedral Basilica', classicalName: 'Katholikon' },
      neighborhood_shrine: { name: 'Domed Parish Chapel', classicalName: 'Parekklision' },
      barracks: { name: 'Kastron Citadel & Tagmata Barracks', classicalName: 'Kastron' },
      school_rhetoric: { name: 'Patriarchal Academy & Scriptorium', classicalName: 'Pandidakterion' }
    },
    disabledBuildings: [],
    regionalNames: [
      'Thessaloniki', 'Trebizond', 'Nicaea', 'Adrianople', 'Mystras', 'Smyrna',
      'Dyrrhachium', 'Cherson', 'Nicomedia', 'Attaleia', 'Bari', 'Syracuse',
      'Monemvasia', 'Philadelpheia', 'Sinope', 'Amaseia'
    ],
    signatureExports: ['Dyed Silk Brocade', 'Glass & Enamelware', 'Olive Oil & Wine', 'Painted Icons']
  });

  // 3. ISLAMIC CALIPHATE (Medina / Qasbah / Souq)
  CityGen.registerCulture({
    id: 'islamic_caliphate',
    name: 'Islamic Caliphate (Medina / Souq)',
    shortName: 'Caliphate',
    order: 3,
    eras: ['medieval'],
    description:
      'Fortified Qasbah citadel overlooking a vaulted Great Mosque (Jami), covered artisan Souqs, caravanserais (Khans), public Hammams, Madrasa colleges, and shaded courtyard neighborhoods.',
    densityMultiplier: 1.06,
    layoutStyle: {
      roadPattern: 'citadel_bazaar_radial',
      centerLabel: 'GRAND SOUQ',
      citadelLabel: 'QASBAH',
      axes: ['QASBAH ROAD', 'CARAVAN GATEWAY'],
      wallShape: 'circular_or_octagonal'
    },
    tierLabels: {
      vicus: 'Qarya (Oasis / Farming Village)',
      oppidum: 'Balda (Market Town)',
      municipium: 'Medina (Walled City)',
      civitas: 'Provincial Capital',
      metropolis: 'Caliphal Metropolis'
    },
    securityTitles: {
      watch: 'Shurta (City Watch & Market Inspector)',
      garrison: 'Qasbah Guard & Cavalry Garrison'
    },
    socialClassLabels: {
      patrician: 'Emirs, Qadis & High Scholars',
      equestrian: 'Caravan Merchants & Jurists',
      artisan: 'Souq Master Craftsmen & Scribes',
      plebeian: 'Laborers, Water-Carriers & Farmers',
      servile: 'Retainers & Household Servants'
    },
    housingLabels: {
      elite: 'Walled Courtyard Riads & Palaces',
      dense: 'Clustered Courtyard Townhouses',
      modest: 'Flat-Roofed Mudbrick & Stone Homes',
      mixedUse: 'Souq Stalls & Living Lofts'
    },
    genderRoles: {
      military: 1.0,
      watch: 1.0,
      civic_leader: 0.96,
      craft_textile: 0.30,
      trade: 0.85,
      religious: 0.95,
      household_head: 0.86
    },
    religion: {
      stateFaith: 'Sunni / Islamic Jurisprudence',
      folkFaith: 'Sufi Zawiya & Saint Shrines',
      militaryCult: 'Futuwwa Chivalric Brotherhood',
      syncreticPrefix: 'Andalusi',
      diasporaFaiths: ['Jewish Quarter & Synagogue', 'Eastern Christian Dhimmi Parish', 'Sufi Dervish Order'],
      conqueredSubstrates: ['byzantine', 'feudal_west']
    },
    buildingModifiers: {
      public_baths: 1.85,
      caravanserai: 2.0,
      school_rhetoric: 1.7,
      aqueduct_cistern: 1.55,
      weaver_tailor: 1.45,
      glass_jeweler: 1.45,
      oil_wine_press: 0.45
    },
    buildingOverrides: {
      forum: { name: 'Grand Covered Souq & Plaza', classicalName: 'Souq' },
      curia: { name: 'Diwan & Qadi\'s Court', classicalName: 'Diwan' },
      basilica: { name: 'Qaysariyya Silk & Spice Exchange', classicalName: 'Qaysariyya' },
      major_temple: { name: 'Great Friday Mosque', classicalName: 'Masjid al-Jami' },
      neighborhood_shrine: { name: 'Neighborhood Mosque & Minaret', classicalName: 'Masjid' },
      monastery: { name: 'Sufi Khanqah & Ribat', classicalName: 'Khanqah' },
      school_rhetoric: { name: 'Madrasa & House of Wisdom', classicalName: 'Madrasa' },
      public_baths: { name: 'Domed Public Hammam', classicalName: 'Hammam' },
      caravanserai: { name: 'Fortified Caravanserai (Khan)', classicalName: 'Khan / Wakala' },
      barracks: { name: 'Qasbah Citadel & Barracks', classicalName: 'Qasbah' },
      thermopolium: { name: 'Roast-Meat & Sherbet Stall', classicalName: 'Matbakh' },
      inn: { name: 'Travelers\' Funduq & Stables', classicalName: 'Funduq' }
    },
    disabledBuildings: [],
    regionalNames: [
      'Cordoba', 'Fez', 'Kairouan', 'Cairo', 'Damascus', 'Aleppo',
      'Baghdad', 'Basra', 'Samarkand', 'Bukhara', 'Nishapur', 'Shiraz',
      'Granada', 'Palermo', 'Alexandria', 'Mosul'
    ],
    signatureExports: ['Damascus Steel & Glass', 'Spices & Paper', 'Woven Carpets & Silk', 'Lusterware Pottery']
  });

  // 4. NORSE / NORTHERN MARITIME (Kaupang / Trading Burgh)
  CityGen.registerCulture({
    id: 'norse_north',
    name: 'Norse / Northern Trade (Kaupang)',
    shortName: 'Norse',
    order: 4,
    eras: ['medieval'],
    description:
      'Waterfront timber trade town lined with deep wooden jetties, shipyards, turf-and-oak longhouses, a Jarl\'s timber hall, stave churches, and earthen-timber ramparts.',
    densityMultiplier: 0.78,
    layoutStyle: {
      roadPattern: 'river_processional_axis',
      centerLabel: 'THINGSTEAD',
      citadelLabel: 'JARL\'S HALL',
      axes: ['QUAYSIDE WAY', 'THINGSTEAD ROAD'],
      wallShape: 'organic_hillfort'
    },
    tierLabels: {
      vicus: 'Byr (Farmstead Hamlet)',
      oppidum: 'Vik (Creek Market)',
      municipium: 'Kaupang (Trading Town)',
      civitas: 'Royal Burgh / Port',
      metropolis: 'Northern Emporium'
    },
    securityTitles: {
      watch: 'Harbor Wardens & Night Watch',
      garrison: 'Jarl\'s Huscarls & Hirdmen'
    },
    socialClassLabels: {
      patrician: 'Jarls, Hersirs & Priests',
      equestrian: 'Ship-Captains & Silver Merchants',
      artisan: 'Shipwrights, Smiths & Carvers',
      plebeian: 'Karls, Fishermen & Freeholders',
      servile: 'Housecarls, Cottars & Thralls'
    },
    housingLabels: {
      elite: 'Carved Timber Great Halls',
      dense: 'Timber-Framed Merchant Rowhouses',
      modest: 'Turf-and-Timber Longhouses',
      mixedUse: 'Quayside Booths & Lofts'
    },
    genderRoles: {
      military: 0.94,
      watch: 0.94,
      civic_leader: 0.80,
      trade: 0.68,
      hospitality: 0.42,
      religious: 0.65,
      household_head: 0.72
    },
    religion: {
      stateFaith: 'Northern Christendom (Stave Kirk)',
      folkFaith: 'Old Norse Ancestor & Hearth Rites',
      militaryCult: 'Oath-Sworn Huscarl Brotherhood',
      syncreticPrefix: 'Norse',
      diasporaFaiths: ['Old Norse Folk Traditionalists', 'Hanseatic Merchant Chapel'],
      conqueredSubstrates: ['feudal_west', 'eastern_frontier']
    },
    buildingModifiers: {
      shipwright: 1.9,
      docks_wharf: 1.65,
      timber_yard: 1.6,
      blacksmith: 1.45,
      fishmonger: 1.6,
      oil_wine_press: 0.7,
      public_baths: 0.6
    },
    buildingOverrides: {
      curia: { name: 'Thingstead & Jarl\'s Council Hall', classicalName: 'Thing-Hall' },
      major_temple: { name: 'Timber Stave Church / Minster', classicalName: 'Stavkirke' },
      neighborhood_shrine: { name: 'Wayside Cross & Chapel', classicalName: 'Kapell' },
      inn: { name: 'Mead-Hall & Sailors\' Lodge', classicalName: 'Skali' },
      barracks: { name: 'Huscarl Hall & Palisade Keep', classicalName: 'Borg' }
    },
    disabledBuildings: [],
    regionalNames: [
      'Birka', 'Hedeby', 'Bergen', 'Trondheim', 'Visby', 'Ribe',
      'Roskilde', 'Sigtuna', 'Jorvik', 'Dublin', 'Novgorod', 'Staraya Ladoga',
      'Kaupang', 'Aarhus', 'Oslo', 'Torshavn'
    ],
    signatureExports: ['Amber & Fine Furs', 'Dried Cod & Herring', 'Clinker-Built Ships', 'Wrought Iron & Walrus Ivory']
  });

  // 5. EASTERN SLAVIC / STEPPE FRONTIER (Grad / Kreml)
  CityGen.registerCulture({
    id: 'eastern_frontier',
    name: 'Eastern Slavic / Frontier (Grad)',
    shortName: 'Slavic',
    order: 5,
    eras: ['medieval'],
    description:
      'Elevated timber-and-stone Kreml citadel overlooking a sprawling riverine Posad craft suburb, onion-domed churches, bathhouses (banyas), fur markets, and defensive log-and-earth ramparts.',
    densityMultiplier: 0.86,
    layoutStyle: {
      roadPattern: 'citadel_bazaar_radial',
      centerLabel: 'TORG (MARKET)',
      citadelLabel: 'KREML',
      axes: ['RIVER GATEWAY', 'KREML CAUSEWAY'],
      wallShape: 'contour_polygon'
    },
    tierLabels: {
      vicus: 'Selo (River Village)',
      oppidum: 'Ostrog (Palisade Town)',
      municipium: 'Grad (Fortified Town)',
      civitas: 'Principality Seat',
      metropolis: 'Grand Princely Capital'
    },
    securityTitles: {
      watch: 'Posad Watch & Gate Wardens',
      garrison: 'Princely Druzhina & Horsemen'
    },
    socialClassLabels: {
      patrician: 'Boyars, Princes & Metropolitans',
      equestrian: 'Gosti Fur Merchants & Officials',
      artisan: 'Posad Smiths, Coopers & Potters',
      plebeian: 'Peasants, Boatmen & Woodsmen',
      servile: 'Bonded Laborers & Kholops'
    },
    housingLabels: {
      elite: 'Walled Boyar Timber Compounds (Terem)',
      dense: 'Clustered Log Townhouses',
      modest: 'Log Izba Cottages & Yards',
      mixedUse: 'Posad Craft Yards'
    },
    genderRoles: {
      military: 0.98,
      watch: 0.98,
      civic_leader: 0.90,
      craft_textile: 0.28,
      trade: 0.78,
      religious: 0.72,
      household_head: 0.80
    },
    religion: {
      stateFaith: 'Eastern Orthodox Rite',
      folkFaith: 'Old Slavic Hearth & Forest Custom',
      militaryCult: 'Druzhina Brotherhood of St. Michael',
      syncreticPrefix: 'Rus',
      diasporaFaiths: ['Steppe Nomad & Tengri Traders', 'Jewish Merchant Quarter', 'Hanseatic Factor Chapel'],
      conqueredSubstrates: ['norse_north', 'byzantine']
    },
    buildingModifiers: {
      timber_yard: 1.65,
      tanner: 1.5,
      public_baths: 1.45,
      blacksmith: 1.35,
      armorer_fletcher: 1.4,
      caravanserai: 1.35
    },
    buildingOverrides: {
      curia: { name: 'Veche Assembly & Boyar Hall', classicalName: 'Veche' },
      major_temple: { name: 'Cathedral of Holy Wisdom', classicalName: 'Sobor' },
      barracks: { name: 'Kreml Fortress & Druzhina Hall', classicalName: 'Kreml' },
      public_baths: { name: 'Steam Bathhouse (Banya)', classicalName: 'Banya' }
    },
    disabledBuildings: [],
    regionalNames: [
      'Kyiv', 'Novgorod', 'Vladimir', 'Pskov', 'Smolensk', 'Chernihiv',
      'Polotsk', 'Ryazan', 'Suzdal', 'Halych', 'Tver', 'Krakow',
      'Gdansk', 'Esztergom', 'Tarnovo', 'Belgrade'
    ],
    signatureExports: ['Sable & Beaver Furs', 'Beeswax & Honey', 'Timber & Pitch', 'Cured Leather']
  });
})(globalThis.CityGen = globalThis.CityGen || {});
