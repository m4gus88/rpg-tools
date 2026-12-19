/**
 * Early Modern / Renaissance Cultural Naming Corpora (5 Distinct Traditions).
 * Registered onto CityGen.data.naming['early_modern_<cultureId>'].
 */
(function (CityGen) {
  'use strict';

  // 1. RENAISSANCE & BAROQUE EUROPE
  CityGen.registerNaming('early_modern_renaissance_europe', {
    settlementPrefixes: [
      'San', 'Santa', 'Villa', 'Monte', 'Castel', 'Val', 'Porto', 'Bourg',
      'Neu', 'Kron', 'Belle', 'Rocca', 'Fontaine', 'Mar', 'Grand', 'Alba'
    ],
    settlementSuffixes: [
      'real', 'monte', 'forte', 'bella', 'stadt', 'bourg', 'mar', 'campo',
      'franco', 'nova', 'porto', 'rocca', 'fiume', 'pont', 'berg', 'valle'
    ],
    streetTypes: {
      arterial: ['Corso', 'Rue', 'Strasse', 'Boulevard', 'Via'],
      secondary: ['Street', 'Gasse', 'Rue', 'Calle'],
      lane: ['Alley', 'Passage', 'Vicolo', 'Mews']
    },
    deities: {
      civic: ['St. Marco', 'St. Sebastian', 'Santa Maria', 'St. Michael', 'St. Francis', 'St. Catherine'],
      water: ['St. Nicholas', 'Santa Chiara', 'St. Julian', 'Our Lady of the Harbor'],
      craft: ['St. Luke', 'St. Eligius', 'St. Joseph', 'St. Crispin'],
      war: ['St. George', 'St. Maurice', 'St. Barbara', 'St. Martin']
    },
    surnames: [
      'Medici', 'Conti', 'Visconti', 'Moreau', 'Lefevre', 'Vogel',
      'Richter', 'Fugger', 'Delacroix', 'Valois', 'Castellano', 'Rinaldi',
      'Alvarez', 'Mendoza', 'Beaumont', 'Kessler', 'Bauer', 'Cavalcanti',
      'Fontana', 'Lombardi', 'Mercier', 'Duval', 'Lindner', 'Navarro'
    ],
    maleNames: [
      'Lorenzo', 'Matteo', 'Giulio', 'Sebastien', 'Henri', 'Philippe',
      'Friedrich', 'Johann', 'Kaspar', 'Diego', 'Mateo', 'Alfonso',
      'Niccolo', 'Carlo', 'Antoine', 'Louis', 'Martin', 'Wilhelm',
      'Rodrigo', 'Gabriel', 'Pietro', 'Etienne', 'Lukas', 'Rafael'
    ],
    femaleNames: [
      'Caterina', 'Lucrezia', 'Beatrice', 'Marguerite', 'Claire', 'Sophie',
      'Klara', 'Johanna', 'Dorothea', 'Isabel', 'Elena', 'Catalina',
      'Bianca', 'Chiara', 'Madeleine', 'Helene', 'Magdalena', 'Anna',
      'Lucia', 'Beatriz', 'Vittoria', 'Camille', 'Sabine', 'Teresa'
    ],
    innAdjectives: [
      'Gilded', 'Crown', 'Prancing', 'Silver', 'Golden', 'Royal',
      'Velvet', 'Crimson', 'Three', 'Brass', 'Stag\'s', 'Sunlit'
    ],
    innNouns: [
      'Crown', 'Fleur', 'Cannon', 'Swan', 'Galleon', 'Compass',
      'Lion', 'Falcon', 'Lute', 'Coach', 'Lantern', 'Griffin'
    ],
    tradeStreets: {
      printing_house: 'Printers\'',
      coffeehouse: 'Salon',
      gunsmith_foundry: 'Foundry',
      blacksmith: 'Ironmongers\'',
      bakery: 'Bakers\'',
      weaver_tailor: 'Silk-Drapers\'',
      glass_jeweler: 'Clockmakers\'',
      moneychanger: 'Lombard',
      customs_bourse: 'Exchange',
      docks_wharf: 'Admiralty Quay',
      tanner: 'Tanners\'',
      university: 'Scholars\''
    },
    geo: {
      river: ['River Arno', 'River Loire', 'River Elbe', 'River Adige', 'River Rhone', 'River Tagus'],
      seashore: ['Ligurian Gulf', 'Bay of Biscay', 'Adriatic Reach', 'Azure Coast', 'Crowned Sound'],
      lake: ['Lake Como', 'Lake Lucerne', 'Lake Garda', 'Silvermere', 'Valdoro Lake'],
      mountains: ['Alpine Ridge', 'Sierra Blanca', 'Monts d\'Or', 'Apennine Crest', 'Iron Peaks'],
      hills: ['Belvedere Heights', 'Vineyard Hills', 'Montclair Downs', 'Cypress Ridge'],
      forest: ['Royal Forest', 'Blackwood', 'Fontaine Woods', 'Stag\'s Chase'],
      desert: ['Red Badlands', 'Arid Meseta', 'Sun-Baked Steppe'],
      marsh: ['Salt Lagoon', 'Fenland Marshes', 'Estuary Flats'],
      plains: ['Lombard Plain', 'Golden Vale', 'Champagne Fields']
    }
  });

  // 2. OTTOMAN & LEVANTINE EMPIRE
  CityGen.registerNaming('early_modern_ottoman_imperial', {
    settlementPrefixes: [
      'Kara', 'Ak', 'Yeni', 'Eski', 'Guzel', 'Hisar', 'Pasa', 'Sultan',
      'Deniz', 'Demir', 'Altin', 'Ulu', 'Kizil', 'Sari', 'Boz', 'Tas'
    ],
    settlementSuffixes: [
      'hisar', 'sehir', 'kale', 'pazar', 'koy', 'liman', 'ova', 'dag',
      'suyu', 'kopru', 'saray', 'han', 'basi', 'eli', 'yurt', 'abad'
    ],
    streetTypes: {
      arterial: ['Caddesi', 'Yolu', 'Divan Way'],
      secondary: ['Sokak', 'Bazaar Lane', 'Mahalle Way'],
      lane: ['Cikmazi', 'Passage', 'Alley']
    },
    deities: {
      civic: ['Sultan Selim', 'Suleymaniye', 'Fatih', 'Valide', 'Yeni Cami', 'Ulu Cami'],
      water: ['Barbaros Quay', 'Hizir Reis', 'Bosphorus', 'Al-Bahr'],
      craft: ['Ahi Evran', 'Nuruosmaniye', 'Grand Esnaf', 'Al-Fattah'],
      war: ['Gazi Osman', 'Yavuz', 'Bayezid', 'Muradiye']
    },
    surnames: [
      'Koprulu', 'Sinanoglu', 'Karamanli', 'Demirci', 'Celebi', 'Bostanci',
      'Reis', 'Efendi', 'Pasaoglu', 'Toptani', 'Bayraktar', 'Sokollu',
      'Yazici', 'Kuyumcu', 'Cakici', 'Hekimoglu', 'Mimar', 'Sarraf',
      'Kadioglu', 'Altintas', 'Suleymanli', 'Barbaros', 'Nakkas', 'Tercuman'
    ],
    maleNames: [
      'Mehmed', 'Suleyman', 'Selim', 'Mustafa', 'Ibrahim', 'Osman',
      'Murad', 'Ahmed', 'Bayezid', 'Kemal', 'Sinan', 'Yusuf',
      'Halil', 'Hasan', 'Huseyin', 'Orhan', 'Ferhad', 'Dervish',
      'Ismail', 'Mahmud', 'Turgut', 'Piri', 'Evliya', 'Daud'
    ],
    femaleNames: [
      'Ayse', 'Fatma', 'Hatice', 'Hurrem', 'Mihrimah', 'Zeynep',
      'Safiye', 'Kosem', 'Nurbanu', 'Leyla', 'Emine', 'Esma',
      'Gulbahar', 'Melek', 'Saliha', 'Rukiye', 'Rabia', 'Hafsa',
      'Nilufer', 'Selma', 'Yasemin', 'Dilruba', 'Meryem', 'Nefise'
    ],
    innAdjectives: [
      'Golden', 'Tulip', 'Imperial', 'Cedar', 'Saffron', 'Emerald',
      'Silver', 'Crescent', 'Crimson', 'Silk', 'Amber', 'Pasha\'s'
    ],
    innNouns: [
      'Tulip', 'Crescent', 'Coffee-Pot', 'Falcon', 'Lantern', 'Pomegranate',
      'Caravan', 'Bazaar', 'Rose', 'Galley', 'Cedar', 'Fountain'
    ],
    tradeStreets: {
      coffeehouse: 'Kahvehane',
      gunsmith_foundry: 'Tophane',
      printing_house: 'Scribes\'',
      weaver_tailor: 'Silk-Bazaar',
      glass_jeweler: 'Goldsmiths\'',
      moneychanger: 'Sarraf',
      customs_bourse: 'Customs Quay',
      caravanserai: 'Caravan Han',
      tanner: 'Tanners\'',
      blacksmith: 'Coppersmiths\''
    },
    geo: {
      river: ['Kizilirmak', 'Sakarya River', 'Gediz River', 'Meric River', 'Orontes'],
      seashore: ['Aegean Gulf', 'Marmara Sea', 'Levantine Coast', 'Golden Horn'],
      lake: ['Lake Iznik', 'Lake Beysehir', 'Lake Van', 'Sapanca Lake'],
      mountains: ['Taurus Peaks', 'Pontic Ridge', 'Balkan Heights', 'Mount Uludag'],
      hills: ['Cypress Hills', 'Hisar Heights', 'Anatolian Downs'],
      forest: ['Belgrade Forest', 'Cedar Woods', 'Pine Highland'],
      desert: ['Syrian Steppe', 'Salt Desert', 'Sunlit Sands'],
      marsh: ['Delta Reeds', 'Coastal Salt-Flats', 'River Marsh'],
      plains: ['Thracian Plain', 'Cilician Vale', 'Konya Steppe']
    }
  });

  // 3. MARITIME REPUBLIC (DUTCH / ATLANTIC)
  CityGen.registerNaming('early_modern_maritime_republic', {
    settlementPrefixes: [
      'Nieuw', 'Oud', 'Noord', 'Zuid', 'Vrij', 'Hoog', 'Dijk', 'Sluis',
      'Haven', 'Kroon', 'West', 'Oost', 'Goud', 'Zilver', 'Vliet', 'Rijn'
    ],
    settlementSuffixes: [
      'dam', 'haven', 'burg', 'stad', 'sluis', 'dijk', 'recht', 'kerk',
      'meer', 'voort', 'beek', 'veld', 'mond', 'wijk', 'oord', 'dorp'
    ],
    streetTypes: {
      arterial: ['Gracht', 'Straat', 'Kade', 'Singel'],
      secondary: ['Straat', 'Steeg', 'Wal'],
      lane: ['Steeg', 'Gang', 'Hofje']
    },
    deities: {
      civic: ['Oude Kerk', 'Nieuwe Kerk', 'St. Bavo', 'St. Laurens', 'Westerkerk', 'Noorderkerk'],
      water: ['St. Nicholas', 'Zeehelden', 'Harbor Kirk', 'Zuiderkerk'],
      craft: ['St. Lucas', 'Gildekerk', 'St. Jacob', 'St. Pieters'],
      war: ['St. Joris', 'St. Maarten', 'Admiralty Chapel', 'Prinsenkerk']
    },
    surnames: [
      'van Dijk', 'de Vries', 'van der Berg', 'Bakker', 'Visser', 'Jansen',
      'de Groot', 'Vermeer', 'van Rijn', 'de Witt', 'Brouwer', 'Koster',
      'Hendriks', 'Meijer', 'Kuiper', 'Vos', 'Dekker', 'van Houten',
      'Tromp', 'de Ruyter', 'Bicker', 'Huygens', 'Pauw', 'Schouten'
    ],
    maleNames: [
      'Willem', 'Jan', 'Pieter', 'Cornelis', 'Hendrik', 'Dirk',
      'Jacob', 'Adriaen', 'Maarten', 'Michiel', 'Frans', 'Gerrit',
      'Joost', 'Arent', 'Claes', 'Barent', 'Simon', 'Christiaan',
      'Lucas', 'Nicolaes', 'Roelof', 'Floris', 'Matthijs', 'Andries'
    ],
    femaleNames: [
      'Anna', 'Maria', 'Cornelia', 'Johanna', 'Elisabeth', 'Catharina',
      'Grietje', 'Neeltje', 'Aeltje', 'Hendrikje', 'Geertruid', 'Clara',
      'Sara', 'Margaretha', 'Helena', 'Susanna', 'Willemina', 'Adriana',
      'Petronella', 'Machteld', 'Bregje', 'Liesbeth', 'Trijntje', 'Jannetje'
    ],
    innAdjectives: [
      'Golden', 'Three', 'Gilded', 'East-India', 'Red', 'White',
      'Flying', 'Crown', 'Herring', 'Brass', 'North-Sea', 'Dutch'
    ],
    innNouns: [
      'Galleon', 'Windmill', 'Herring', 'Anchor', 'Tulip', 'Compass',
      'Swan', 'Barrel', 'Astrolabe', 'Lion', 'Flute', 'Dolphin'
    ],
    tradeStreets: {
      customs_bourse: 'Beurs',
      printing_house: 'Boekdrukkers',
      coffeehouse: 'Koffiehuis',
      docks_wharf: 'Oost-Indie',
      shipwright: 'Scheepswerf',
      moneychanger: 'Wisselbank',
      weaver_tailor: 'Laken',
      glass_jeweler: 'Klokken',
      bakery: 'Bakkers',
      blacksmith: 'Smeden'
    },
    geo: {
      river: ['River Maas', 'River Amstel', 'River Scheldt', 'River Waal', 'River IJssel'],
      seashore: ['North Sea', 'Zuiderzee', 'Texel Roads', 'Wadden Sound'],
      lake: ['Haarlemmermeer', 'IJsselmeer', 'Vecht Mere', 'Alkmaar Lake'],
      mountains: ['Ardennes Crest', 'High Ridge', 'Iron Crags'],
      hills: ['Veluwe Hills', 'Gooi Downs', 'Sand Dunes'],
      forest: ['Haarlem Wood', 'Veluwe Forest', 'Royal Pinewood'],
      desert: ['Drift Sands', 'Heath Barrens', 'Dry Dunes'],
      marsh: ['Peat Polders', 'Biesbosch Marshes', 'Tidal Fens'],
      plains: ['Green Polders', 'Meadow Flats', 'Tulip Fields']
    }
  });

  // 4. ATLANTIC COLONIAL PORT & PRESIDIO
  CityGen.registerNaming('early_modern_colonial_frontier', {
    settlementPrefixes: [
      'Port', 'Fort', 'San', 'Santa', 'New', 'Cape', 'Saint', 'King\'s',
      'Queen\'s', 'Puerto', 'Villa', 'Bay', 'Point', 'Crown', 'Charles', 'Vera'
    ],
    settlementSuffixes: [
      'Royal', 'Haven', 'Cruz', 'Cristobal', 'Town', 'Harbor', 'Rico', 'Bello',
      'Hope', 'Providence', 'Landing', 'Mar', 'Guard', 'Point', 'Creek', 'Cove'
    ],
    streetTypes: {
      arterial: ['Street', 'Calle', 'Parade', 'Avenue'],
      secondary: ['Street', 'Lane', 'Way', 'Row'],
      lane: ['Alley', 'Walk', 'Wharf Lane']
    },
    deities: {
      civic: ['Trinity', 'St. Philip', 'San Felipe', 'St. Michael', 'Christ Church', 'Santa Clara'],
      water: ['St. Nicholas', 'Our Lady of the Sea', 'Mariners\'', 'San Pedro'],
      craft: ['St. Joseph', 'St. Paul', 'King\'s Chapel', 'All Saints'],
      war: ['St. George', 'San Juan', 'St. Barbara', 'Presidio']
    },
    surnames: [
      'Hawkins', 'Mercer', 'Caldwell', 'Vargas', 'Castillo', 'Delgado',
      'Sterling', 'Whitaker', 'Bouchard', 'Langley', 'Morales', 'Serrano',
      'Pemberton', 'Fletcher', 'Galloway', 'Reyes', 'Aldridge', 'Montoya',
      'Sinclair', 'Bramwell', 'Hargreaves', 'Cortez', 'Winthrop', 'Devereux'
    ],
    maleNames: [
      'Thomas', 'William', 'Edward', 'James', 'Charles', 'Samuel',
      'Nathaniel', 'Benjamin', 'Carlos', 'Diego', 'Mateo', 'Esteban',
      'Arthur', 'George', 'Henry', 'Richard', 'Francisco', 'Luis',
      'Jonathan', 'Daniel', 'Hector', 'Javier', 'Philip', 'Robert'
    ],
    femaleNames: [
      'Elizabeth', 'Mary', 'Sarah', 'Abigail', 'Hannah', 'Charlotte',
      'Eleanor', 'Margaret', 'Isabela', 'Carmen', 'Elena', 'Beatriz',
      'Clara', 'Martha', 'Anne', 'Catherine', 'Sofia', 'Lucia',
      'Rebecca', 'Susannah', 'Teresa', 'Ines', 'Lydia', 'Grace'
    ],
    innAdjectives: [
      'Admiral\'s', 'Privateer\'s', 'Golden', 'King\'s', 'Red', 'Blue',
      'Jolly', 'Crown', 'Rum', 'Brass', 'Clipper', 'Trade-Wind'
    ],
    innNouns: [
      'Anchor', 'Spyglass', 'Brigantine', 'Cannon', 'Barrel', 'Compass',
      'Galleon', 'Pelican', 'Crossed Cutlass', 'Flag', 'Lantern', 'Dolphin'
    ],
    tradeStreets: {
      customs_bourse: 'Customhouse',
      docks_wharf: 'King\'s Wharf',
      shipwright: 'Rope-Walk',
      printing_house: 'Gazette',
      coffeehouse: 'Exchange Coffee',
      gunsmith_foundry: 'Magazine',
      oil_wine_press: 'Distillery',
      inn: 'Mariners\'',
      merchant_house: 'Factors\''
    },
    geo: {
      river: ['James River', 'Rio Grande', 'St. Johns River', 'Ashley River', 'Rio Plata'],
      seashore: ['Spanish Main', 'Windward Sound', 'Emerald Bay', 'Governor\'s Roads'],
      lake: ['Lake Champlain', 'Laguna Verde', 'Silver Lagoon', 'Cypress Pond'],
      mountains: ['Blue Ridge', 'Sierra Madre', 'Cordillera Peaks', 'Iron Range'],
      hills: ['Signal Hill', 'Beacon Heights', 'Plantation Ridge', 'Red Bluff'],
      forest: ['Pine Barrens', 'Live-Oak Woods', 'Frontier Timber', 'Cedar Swamp'],
      desert: ['Red Mesa', 'Alkali Flats', 'Sun-Bleached Scrub'],
      marsh: ['Salt Bayou', 'Mangrove Shoals', 'Tidewater Marsh'],
      plains: ['Savannah Flats', 'Plantation Bottoms', 'River Meadows']
    }
  });

  // 5. EDO / EAST ASIAN CASTLE TOWN (JOKAMACHI)
  CityGen.registerNaming('early_modern_edo_east', {
    settlementPrefixes: [
      'Kana', 'Matsu', 'Hime', 'Oda', 'Naga', 'Taka', 'Kuma', 'Hiro',
      'Kago', 'Oka', 'Saka', 'Haka', 'Fuku', 'Yama', 'Kawa', 'Shiro'
    ],
    settlementSuffixes: [
      'zawa', 'moto', 'ji', 'wara', 'saki', 'yama', 'shima', 'tani',
      'oka', 'bashi', 'machi', 'hama', 'tsu', 'kawa', 'mori', 'guchi'
    ],
    streetTypes: {
      arterial: ['Dori', 'Kaido', 'Suji'],
      secondary: ['Machi', 'Cho', 'Dori'],
      lane: ['Roji', 'Yokocho', 'Alley']
    },
    deities: {
      civic: ['Kannon', 'Amida', 'Hachiman', 'Tenjin', 'Yakushi', 'Senso-ji'],
      water: ['Benzaiten', 'Sumiyoshi', 'Suijin', 'Ryujin'],
      craft: ['Inari', 'Ebisu', 'Daikokuten', 'Bishamonten'],
      war: ['Hachiman', 'Marishiten', 'Fudo Myoo', 'Atago']
    },
    surnames: [
      'Takahashi', 'Sato', 'Suzuki', 'Tanaka', 'Watanabe', 'Ito',
      'Nakamura', 'Kobayashi', 'Yamamoto', 'Kato', 'Yoshida', 'Yamada',
      'Sasaki', 'Yamaguchi', 'Matsumoto', 'Inoue', 'Kimura', 'Hayashi',
      'Shimizu', 'Mori', 'Ikeda', 'Hashimoto', 'Fujita', 'Okada'
    ],
    maleNames: [
      'Kenjiro', 'Taro', 'Jiro', 'Saburo', 'Goro', 'Hachiro',
      'Masaru', 'Haruki', 'Daichi', 'Ren', 'Takeshi', 'Koji',
      'Noboru', 'Shinji', 'Tadashi', 'Yoshiro', 'Kazuo', 'Hideo',
      'Akira', 'Ryo', 'Shigeru', 'Fumio', 'Katsuo', 'Minoru'
    ],
    femaleNames: [
      'Hana', 'Yuki', 'Sakura', 'Aoi', 'Kiku', 'Ume',
      'Chiyo', 'Fumi', 'Haru', 'Kayo', 'Matsu', 'Natsu',
      'Otsu', 'Riku', 'Saki', 'Tama', 'Yae', 'Koto',
      'Miyo', 'Shizu', 'Tomi', 'Aki', 'Kiyo', 'Sada'
    ],
    innAdjectives: [
      'Golden', 'Pine', 'Crane', 'Willow', 'Crimson', 'Moonlit',
      'Bamboo', 'Plum', 'Silver', 'Floating', 'Autumn', 'Wisteria'
    ],
    innNouns: [
      'Crane', 'Lantern', 'Maple', 'Teapot', 'Heron', 'Bridge',
      'Carp', 'Blossom', 'Fan', 'Sparrow', 'Pine', 'Moon'
    ],
    tradeStreets: {
      coffeehouse: 'Chaya-machi',
      printing_house: 'Honya-cho',
      gunsmith_foundry: 'Kajiya-machi',
      customs_bourse: 'Kura-dori',
      weaver_tailor: 'Gofuku-cho',
      theatre: 'Shibai-cho',
      fishmonger: 'Uo-machi',
      carpenter_mason: 'Daiku-cho',
      public_baths: 'Yu-machi',
      blacksmith: 'Teppo-cho'
    },
    geo: {
      river: ['Sumida River', 'Yodo River', 'Kamo River', 'Tone River', 'Shinano River'],
      seashore: ['Inland Sea', 'Sagami Bay', 'Ise Sound', 'Suruga Gulf'],
      lake: ['Lake Biwa', 'Lake Suwa', 'Lake Ashi', 'Kasumi Lagoon'],
      mountains: ['Mount Atago', 'Hakone Peaks', 'Kiso Range', 'Mount Hiei'],
      hills: ['Ueno Bluff', 'Arashiyama Hills', 'Pine Terrace'],
      forest: ['Cedar Grove', 'Bamboo Highlands', 'Kiso Forest'],
      desert: ['Volcanic Ash Flats', 'Gravel Barrens', 'Dry Dunes'],
      marsh: ['Reed Marshes', 'Estuary Flats', 'Lotus Fen'],
      plains: ['Kanto Plain', 'Nobi Rice Flats', 'Yamato Vale']
    }
  });
})(globalThis.CityGen = globalThis.CityGen || {});
