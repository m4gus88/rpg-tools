/**
 * Early Modern / Renaissance Culture Overlays (5 Distinct Historical Traditions).
 * Registered onto CityGen.data.cultures with eras: ['early_modern'].
 */
(function (CityGen) {
  'use strict';

  // 1. WESTERN & RENAISSANCE EUROPE (Baroque / Star-Fortified City)
  CityGen.registerCulture({
    id: 'renaissance_europe',
    name: 'Renaissance & Baroque Europe',
    shortName: 'Renaissance',
    order: 1,
    eras: ['early_modern'],
    description:
      'Star-fortified trace italienne bastions, grand Baroque piazzas, noble palazzi, chartered printing houses, coffeehouse salons, opera theatres, universities, and standing musketeer garrisons.',
    densityMultiplier: 1.05,
    layoutStyle: {
      roadPattern: 'organic_european_web',
      centerLabel: 'GRAND PIAZZA',
      citadelLabel: 'STAR CITADEL',
      axes: ['CORSO MAGGIORE', 'GRAND BOULEVARD'],
      wallShape: 'star_bastion'
    },
    tierLabels: {
      vicus: 'Parish Village',
      oppidum: 'Market Town',
      municipium: 'Chartered City',
      civitas: 'Ducal / Free City',
      metropolis: 'Royal Metropolis'
    },
    securityTitles: {
      watch: 'Civic Watch & Night Constables',
      garrison: 'Standing Musketeers & Artillery'
    },
    socialClassLabels: {
      patrician: 'Aristocracy, Court Nobles & Prelates',
      equestrian: 'Merchant Bankers, Jurists & Scholars',
      artisan: 'Guild Masters, Printers & Clockmakers',
      plebeian: 'Journeymen, Clerks & Wage Laborers',
      servile: 'Domestic Servants & Indigent Poor'
    },
    housingLabels: {
      elite: 'Stone Palazzi & Townhouses',
      dense: 'Multi-Story Brick & Timber Mansards',
      modest: 'Plastered Rowhouses & Cottages',
      mixedUse: 'Arcaded Shop-Front Townhouses'
    },
    genderRoles: {
      military: 1.0,
      watch: 1.0,
      civic_leader: 0.94,
      craft_textile: 0.36,
      hospitality: 0.44,
      trade: 0.72,
      religious: 0.65,
      household_head: 0.80
    },
    religion: {
      stateFaith: 'Catholic / Reformed Christendom',
      folkFaith: 'Parish Confraternities & Civic Processions',
      militaryCult: 'Chivalric & Officer Lodges',
      syncreticPrefix: 'European',
      diasporaFaiths: ['Sephardic & Ashkenazi Synagogue', 'Huguenot / Dissenting Chapel', 'Freemasonic Philosophical Lodge'],
      conqueredSubstrates: ['ottoman_imperial', 'maritime_republic', 'colonial_frontier']
    },
    buildingModifiers: {
      printing_house: 1.5,
      coffeehouse: 1.45,
      university: 1.5,
      theatre: 1.6,
      gunsmith_foundry: 1.3,
      public_baths: 0.5
    },
    buildingOverrides: {},
    disabledBuildings: [],
    regionalNames: [
      'Florence', 'Venice', 'Milan', 'Lyon', 'Antwerp', 'Vienna',
      'Prague', 'Madrid', 'Seville', 'Bordeaux', 'Naples', 'Genoa',
      'Munich', 'Dresden', 'Turin', 'Lisbon'
    ],
    signatureExports: ['Printed Books & Broadsheets', 'Fine Silks & Lace', 'Clockwork & Lenses', 'Bronze Artillery & Muskets']
  });

  // 2. OTTOMAN & LEVANTINE EMPIRE
  CityGen.registerCulture({
    id: 'ottoman_imperial',
    name: 'Ottoman & Levantine Empire',
    shortName: 'Ottoman',
    order: 2,
    eras: ['early_modern'],
    description:
      'Domed imperial Külliye mosque complexes, vaulted Grand Bazaars, bustling coffeehouses (kahvehane), caravanserai hans, steam hammams, and Janissary garrison citadels.',
    densityMultiplier: 1.12,
    layoutStyle: {
      roadPattern: 'citadel_bazaar_radial',
      centerLabel: 'GRAND BAZAAR',
      citadelLabel: 'HISAR CITADEL',
      axes: ['DIVAN ROAD', 'BAZAAR SPINE'],
      wallShape: 'star_bastion'
    },
    tierLabels: {
      vicus: 'Koy (Village)',
      oppidum: 'Kasaba (Market Town)',
      municipium: 'Sancak Seat (City)',
      civitas: 'Vilayet Capital',
      metropolis: 'Imperial Metropolis'
    },
    securityTitles: {
      watch: 'Subasi & Night Watchmen (Bekci)',
      garrison: 'Janissary Orta & Topcu Artillery'
    },
    socialClassLabels: {
      patrician: 'Pashas, Beys & High Ulama',
      equestrian: 'Dragomans, Silk Merchants & Bankers',
      artisan: 'Esnaf Guild Masters & Armourers',
      plebeian: 'Townsfolk, Porters & Sailors',
      servile: 'Household Servants & Dependents'
    },
    housingLabels: {
      elite: 'Timber Konak Mansions & Gardens',
      dense: 'Overhanging Mahalle Timber Houses',
      modest: 'Courtyard Plastered Dwellings',
      mixedUse: 'Vaulted Bazaar Han & Shops'
    },
    genderRoles: {
      military: 1.0,
      watch: 1.0,
      civic_leader: 0.98,
      trade: 0.88,
      hospitality: 0.78,
      craft_textile: 0.32,
      religious: 0.94,
      household_head: 0.88
    },
    religion: {
      stateFaith: 'Sunni Ottoman Islam',
      folkFaith: 'Sufi Tekke & Bektashi Lodges',
      militaryCult: 'Janissary Bektashi Brotherhood',
      syncreticPrefix: 'Levantine',
      diasporaFaiths: ['Rum Orthodox Millet Parish', 'Armenian Apostolic Church', 'Sephardic Jewish Community'],
      conqueredSubstrates: ['renaissance_europe', 'maritime_republic']
    },
    buildingModifiers: {
      coffeehouse: 1.9,
      public_baths: 2.0,
      caravanserai: 1.8,
      gunsmith_foundry: 1.4,
      printing_house: 0.45,
      theatre: 0.4
    },
    buildingOverrides: {
      curia: { name: 'Pasha\'s Divan & Kadi Court', classicalName: 'Konak' },
      major_temple: { name: 'Imperial Külliye & Grand Mosque', classicalName: 'Cami' },
      neighborhood_shrine: { name: 'Mahalle Mosque & Tekke', classicalName: 'Mescit' },
      coffeehouse: { name: 'Kahvehane & Storyteller\'s Salon', classicalName: 'Kahvehane' },
      public_baths: { name: 'Domed Marble Hammam', classicalName: 'Hammam' },
      caravanserai: { name: 'Vaulted Merchant Han', classicalName: 'Kervansaray' },
      barracks: { name: 'Janissary Barracks & Tophane Foundry', classicalName: 'Kisla' }
    },
    disabledBuildings: [],
    regionalNames: [
      'Salonika', 'Izmir', 'Bursa', 'Edirne', 'Aleppo', 'Damascus',
      'Trabzon', 'Cairo', 'Tunis', 'Algiers', 'Belgrade', 'Sarajevo',
      'Konya', 'Plovdiv', 'Skopje', 'Rhodes'
    ],
    signatureExports: ['Anatolian Carpets & Silk', 'Roasted Coffee & Spices', 'Damascene Firearms & Steel', 'Mohair & Dyed Leather']
  });

  // 3. MARITIME REPUBLIC (Dutch / Hanseatic / Atlantic Trade Hub)
  CityGen.registerCulture({
    id: 'maritime_republic',
    name: 'Dutch & Atlantic Maritime Republic',
    shortName: 'Maritime',
    order: 3,
    eras: ['early_modern'],
    description:
      'Gabled brick canal-front townhouses, chartered East-India company warehouses, stock bourses, admiralty dockyards, printing presses, weigh houses, and star-fortified waterlines.',
    densityMultiplier: 1.18,
    layoutStyle: {
      roadPattern: 'roman_castrum_grid',
      centerLabel: 'BOURSE SQUARE',
      citadelLabel: 'ADMIRALTY FORT',
      axes: ['HEERENGRACHT', 'HARBOR QUAY'],
      wallShape: 'star_bastion'
    },
    tierLabels: {
      vicus: 'Polder Hamlet',
      oppidum: 'Canal Market Town',
      municipium: 'Chartered Port City',
      civitas: 'Admiralty Trade City',
      metropolis: 'Global Entrepôt'
    },
    securityTitles: {
      watch: 'Schutterij Civic Guard & Night Watch',
      garrison: 'Admiralty Marines & States Garrison'
    },
    socialClassLabels: {
      patrician: 'Regent Burghers & Company Directors',
      equestrian: 'Shipowners, Brokers & Insurers',
      artisan: 'Shipwrights, Printers & Diamond Cutters',
      plebeian: 'Sailors, Dockers & Canal Boatmen',
      servile: 'Servants & Casual Wharf Hands'
    },
    housingLabels: {
      elite: 'Gabled Canal-Front Patrician Houses',
      dense: 'Narrow Step-Gabled Brick Tenements',
      modest: 'Timber & Brick Workers\' Cottages',
      mixedUse: 'Merchant Warehouse-Loft Houses'
    },
    genderRoles: {
      military: 1.0,
      watch: 1.0,
      civic_leader: 0.90,
      trade: 0.62,
      hospitality: 0.42,
      craft_textile: 0.38,
      religious: 0.72,
      household_head: 0.76
    },
    religion: {
      stateFaith: 'Reformed Protestant Kirk',
      folkFaith: 'Civic Charity & Burgher Piety',
      militaryCult: 'Schutterij Civic Militia Guilds',
      syncreticPrefix: 'Maritime',
      diasporaFaiths: ['Sephardic Portuguese Synagogue', 'Clandestine Catholic Schuilkerk', 'Mennonite & Remonstrant Meetinghouse'],
      conqueredSubstrates: ['renaissance_europe', 'colonial_frontier']
    },
    buildingModifiers: {
      customs_bourse: 1.85,
      docks_wharf: 1.75,
      shipwright: 1.75,
      printing_house: 1.8,
      moneychanger: 1.7,
      merchant_house: 1.65,
      monastery: 0.35
    },
    buildingOverrides: {
      curia: { name: 'Stadhuis & Regents\' Council', classicalName: 'Stadhuis' },
      macellum: { name: 'Weigh House & Provision Hall', classicalName: 'Waag' },
      customs_bourse: { name: 'Stock Bourse & East-India Exchange', classicalName: 'Beurs' },
      merchant_house: { name: 'Chartered Company Warehouse', classicalName: 'Pakhuis' }
    },
    disabledBuildings: [],
    regionalNames: [
      'Rotterdam', 'Delft', 'Leiden', 'Haarlem', 'Middelburg', 'Utrecht',
      'Hamburg', 'Bremen', 'Danzig', 'Bristol', 'Liverpool', 'Antwerp',
      'Groningen', 'Hoorn', 'Enkhuizen', 'Brugge'
    ],
    signatureExports: ['Spices & Colonial Sugar', 'Printed Atlases & Books', 'Salted Herring & Gin', 'Oceanic Vessels & Canvas']
  });

  // 4. ATLANTIC COLONIAL PORT & PRESIDIO
  CityGen.registerCulture({
    id: 'colonial_frontier',
    name: 'Atlantic Colonial Port & Presidio',
    shortName: 'Colonial',
    order: 4,
    eras: ['early_modern'],
    description:
      'Strict rectilinear Plaza Mayor street grids, coastal stone Presidio star-forts, governor\'s palaces, royal customhouses, bustling rum taverns, frontier gunsmiths, and cosmopolitan shipping wharves.',
    densityMultiplier: 0.92,
    layoutStyle: {
      roadPattern: 'roman_castrum_grid',
      centerLabel: 'PLAZA MAYOR',
      citadelLabel: 'PRESIDIO FORT',
      axes: ['CALLE REAL', 'HARBOR PARADE'],
      wallShape: 'star_bastion'
    },
    tierLabels: {
      vicus: 'Frontier Settlement',
      oppidum: 'Chartered Port Town',
      municipium: 'Presidio & Trade Port',
      civitas: 'Viceroyal Port City',
      metropolis: 'Colonial Capital'
    },
    securityTitles: {
      watch: 'Alguacil & Harbor Watch',
      garrison: 'Presidio Regulars & Colonial Militia'
    },
    socialClassLabels: {
      patrician: 'Royal Governors, Planters & Officials',
      equestrian: 'Ship Captains, Factors & Lawyers',
      artisan: 'Coopers, Shipwrights & Gunsmiths',
      plebeian: 'Sailors, Drovers & Dockworkers',
      servile: 'Indentured & Bonded Laborers'
    },
    housingLabels: {
      elite: 'Balconied Governor & Planter Mansions',
      dense: 'Timber-and-Stucco Boarding Blocks',
      modest: 'Clapboard & Whitewashed Cottages',
      mixedUse: 'Porticoed Counting Houses & Shops'
    },
    genderRoles: {
      military: 1.0,
      watch: 1.0,
      civic_leader: 0.94,
      trade: 0.72,
      hospitality: 0.42,
      craft_textile: 0.35,
      religious: 0.72,
      household_head: 0.78
    },
    religion: {
      stateFaith: 'Established Colonial Church',
      folkFaith: 'Frontier Revival & Syncretic Devotions',
      militaryCult: 'Presidio Officers\' & Mariners\' Guild',
      syncreticPrefix: 'Creole',
      diasporaFaiths: ['Dissenting Quaker / Nonconformist Chapel', 'Indigenous & Syncretic Shrine', 'Sephardic Merchant Synagogue'],
      conqueredSubstrates: ['renaissance_europe', 'maritime_republic']
    },
    buildingModifiers: {
      docks_wharf: 1.65,
      customs_bourse: 1.5,
      inn: 1.5,
      gunsmith_foundry: 1.45,
      timber_yard: 1.5,
      university: 0.6
    },
    buildingOverrides: {
      curia: { name: 'Governor\'s Palace & Assembly House', classicalName: 'Cabildo' },
      barracks: { name: 'Stone Presidio & Sea Battery', classicalName: 'Presidio' },
      customs_bourse: { name: 'Royal Customhouse & Assay Office', classicalName: 'Aduana' },
      oil_wine_press: { name: 'Rum Distillery & Sugar House', classicalName: 'Destilería' }
    },
    disabledBuildings: [],
    regionalNames: [
      'Cartagena', 'Havana', 'Veracruz', 'Port Royal', 'Charleston', 'Boston',
      'New Amsterdam', 'Quebec', 'Salvador', 'Santo Domingo', 'Halifax', 'Kingston',
      'St. Augustine', 'Bridgetown', 'Recife', 'Philadelphia'
    ],
    signatureExports: ['Sugar, Rum & Molasses', 'Tobacco & Indigo', 'Silver Bullion & Furs', 'Naval Timber & Tar']
  });

  // 5. EDO / EAST ASIAN CASTLE TOWN (Jokamachi)
  CityGen.registerCulture({
    id: 'edo_east',
    name: 'Edo / East Asian Castle Town (Jōkamachi)',
    shortName: 'Edo',
    order: 5,
    eras: ['early_modern'],
    description:
      'Towering stone-base Tenshu castle keep ringed by moats and samurai compounds, bustling chonin merchant wards, woodblock print shops, kabuki playhouses, tea houses, and rice exchanges.',
    densityMultiplier: 1.15,
    layoutStyle: {
      roadPattern: 'asian_patchwork_metro',
      centerLabel: 'NIHONBASHI MARKET',
      citadelLabel: 'TENSHU CASTLE',
      axes: ['TOKAIDO HIGHWAY', 'CASTLE CAUSEWAY'],
      wallShape: 'contour_polygon'
    },
    tierLabels: {
      vicus: 'Mura (Farming Village)',
      oppidum: 'Shukuba (Post Town)',
      municipium: 'Jokamachi (Castle Town)',
      civitas: 'Domain Capital',
      metropolis: 'Shogunal Metropolis'
    },
    securityTitles: {
      watch: 'Machikata Constables & Fire Watch',
      garrison: 'Daimyo Samurai Retainers & Ashigaru'
    },
    socialClassLabels: {
      patrician: 'Daimyo Lords & Senior Samurai',
      equestrian: 'Chonin Rice Brokers & Master Merchants',
      artisan: 'Swordsmiths, Lacquerers & Printmakers',
      plebeian: 'Townsfolk, Rickshawmen & Farmers',
      servile: 'Apprentices & Outcaste Laborers'
    },
    housingLabels: {
      elite: 'Walled Samurai Yashiki Compounds',
      dense: 'Rowhouse Machiya & Nagaya Tenements',
      modest: 'Cedar-Shingle Timber Cottages',
      mixedUse: 'Merchant Machiya Shop-Houses'
    },
    genderRoles: {
      military: 0.98,
      watch: 1.0,
      civic_leader: 0.96,
      trade: 0.72,
      hospitality: 0.36,
      craft_textile: 0.28,
      religious: 0.72,
      household_head: 0.84
    },
    religion: {
      stateFaith: 'Buddhist Temple & Shinto Shrine Network',
      folkFaith: 'Inari Commerce & Household Kami',
      militaryCult: 'Zen Martial & Hachiman Devotion',
      syncreticPrefix: 'Shinbutsu',
      diasporaFaiths: ['Pure Land Lay Confraternity', 'Dutch / Nanban Trading Enclave', 'Mountain Yamabushi Ascetics'],
      conqueredSubstrates: ['maritime_republic', 'colonial_frontier']
    },
    buildingModifiers: {
      coffeehouse: 1.65,
      theatre: 1.65,
      public_baths: 1.85,
      printing_house: 1.6,
      granary: 1.6,
      customs_bourse: 1.4
    },
    buildingOverrides: {
      curia: { name: 'Magistrate\'s Bugyosho & Council', classicalName: 'Bugyōsho' },
      major_temple: { name: 'Grand Buddhist Temple Complex', classicalName: 'Honji' },
      neighborhood_shrine: { name: 'Neighborhood Shinto Shrine', classicalName: 'Jinja' },
      coffeehouse: { name: 'Tea House & Poetry Salon', classicalName: 'Chaya' },
      printing_house: { name: 'Woodblock Ukiyo-e Print Shop', classicalName: 'Hanmoto' },
      public_baths: { name: 'Public Bathhouse (Sento)', classicalName: 'Sentō' },
      theatre: { name: 'Kabuki & Puppet Playhouse', classicalName: 'Shibai-goya' },
      customs_bourse: { name: 'Rice Exchange & Domain Warehouse', classicalName: 'Kura-yashiki' },
      barracks: { name: 'Samurai Keep & Guardhouse', classicalName: 'Tenshu-kaku' },
      gunsmith_foundry: { name: 'Swordsmith & Matchlock Forge', classicalName: 'Kajiya' }
    },
    disabledBuildings: [],
    regionalNames: [
      'Osaka', 'Kyoto', 'Nagasaki', 'Kanazawa', 'Sendai', 'Nagoya',
      'Sakai', 'Hakata', 'Himeji', 'Matsumoto', 'Odawara', 'Kumamoto',
      'Okayama', 'Hiroshima', 'Kagoshima', 'Nikko'
    ],
    signatureExports: ['Fine Silk & Brocade', 'Porcelain & Lacquerware', 'Woodblock Prints & Paper', 'Green Tea & Sake']
  });
})(globalThis.CityGen = globalThis.CityGen || {});
