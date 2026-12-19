/**
 * Industrial / 19th Century Cultural Naming Corpora (5 Distinct Traditions).
 * Registered onto CityGen.data.naming['industrial_<cultureId>'].
 */
(function (CityGen) {
  'use strict';

  // 1. VICTORIAN BRITISH
  CityGen.registerNaming('industrial_victorian_british', {
    settlementPrefixes: [
      'Black', 'Iron', 'Mill', 'Coal', 'Port', 'New', 'King\'s', 'Queen\'s',
      'Ash', 'Red', 'Brad', 'Shef', 'Brim', 'Alder', 'Whit', 'Crom'
    ],
    settlementSuffixes: [
      'burn', 'pool', 'chester', 'field', 'borough', 'ford', 'haven', 'ton',
      'bridge', 'ham', 'mouth', 'stead', 'wick', 'gate', 'well', 'ley'
    ],
    streetTypes: {
      arterial: ['Road', 'High Street', 'Embankment', 'Boulevard'],
      secondary: ['Street', 'Terrace', 'Row', 'Crescent'],
      lane: ['Lane', 'Mews', 'Court', 'Alley']
    },
    deities: {
      civic: ['St. Paul', 'St. George', 'Christ Church', 'All Saints', 'St. Jude', 'Trinity'],
      water: ['St. Nicholas', 'Mariners\'', 'St. Clement', 'Harbor Mission'],
      craft: ['St. Luke', 'Wesley Chapel', 'St. Thomas', 'St. Giles'],
      war: ['St. Martin', 'St. Michael', 'Garrison Chapel', 'St. Alban']
    },
    surnames: [
      'Ashworth', 'Bramwell', 'Hargreaves', 'Whitaker', 'Thornton', 'Pemberton',
      'Cromwell', 'Aldridge', 'Blackwood', 'Fletcher', 'Baines', 'Kensington',
      'Lowe', 'Chadwick', 'Bates', 'Cartwright', 'Hawthorne', 'Langley',
      'Sinclair', 'Wainwright', 'Huxley', 'Sterling', 'Vickers', 'Galloway'
    ],
    maleNames: [
      'Arthur', 'Albert', 'Edward', 'Henry', 'Charles', 'William',
      'George', 'Frederick', 'Thomas', 'James', 'Ernest', 'Walter',
      'Herbert', 'Alfred', 'Samuel', 'Edwin', 'Horace', 'Percival',
      'Reginald', 'Cecil', 'Harold', 'Frank', 'Joseph', 'Richard'
    ],
    femaleNames: [
      'Victoria', 'Eleanor', 'Florence', 'Beatrice', 'Alice', 'Clara',
      'Margaret', 'Edith', 'Mabel', 'Ethel', 'Harriet', 'Charlotte',
      'Ada', 'Emily', 'Louisa', 'Agnes', 'Matilda', 'Constance',
      'Evelyn', 'Lillian', 'Sarah', 'Catherine', 'Mary', 'Winifred'
    ],
    innAdjectives: [
      'Crown &', 'Royal', 'Railway', 'Iron', 'Coach &', 'Golden',
      'Red', 'Victoria', 'Steam', 'Brass', 'Black', 'King\'s'
    ],
    innNouns: [
      'Anchor', 'Locomotive', 'Arms', 'Lion', 'Horses', 'Lantern',
      'Crown', 'Foundry', 'Packet', 'Bell', 'Swan', 'Garter'
    ],
    tradeStreets: {
      rail_station: 'Station',
      steam_factory: 'Mill',
      gasworks_power: 'Gasworks',
      telegraph_post: 'Telegraph',
      hospital: 'Infirmary',
      department_arcade: 'Regent',
      printing_house: 'Fleet',
      customs_bourse: 'Exchange',
      docks_wharf: 'Dock',
      gunsmith_foundry: 'Foundry'
    },
    geo: {
      river: ['River Irwell', 'River Tyne', 'River Severn', 'River Mersey', 'River Clyde'],
      seashore: ['Bristol Channel', 'North Sea', 'Irish Sound', 'Solent Roads'],
      lake: ['Windermere', 'Ullswater', 'Derwent Water', 'Blackmere'],
      mountains: ['Pennine Crags', 'Cumbrian Fells', 'Cambrian Peaks'],
      hills: ['Yorkshire Moors', 'Chiltern Downs', 'Cotswold Ridge'],
      forest: ['Sherwood', 'New Forest', 'Epping Woods', 'Dean Timber'],
      desert: ['Bleak Heath', 'Shale Barrens', 'Salt Flats'],
      marsh: ['Fenland Marshes', 'Thames Marshes', 'Tidal Flats'],
      plains: ['Midland Shires', 'Vale of York', 'Green Meadows']
    }
  });

  // 2. CONTINENTAL BELLE EPOQUE
  CityGen.registerNaming('industrial_continental_belle_epoque', {
    settlementPrefixes: [
      'Neu', 'Saint-', 'Bourg', 'Val', 'Mont', 'Kaiser', 'Krons', 'Bel',
      'Grand', 'Stahl', 'Eisen', 'Ville', 'Linden', 'Berg', 'Rhein', 'Nord'
    ],
    settlementSuffixes: [
      'bourg', 'stadt', 'ville', 'haven', 'berg', 'bruck', 'feld', 'heim',
      'pont', 'mont', 'sur-Mer', 'werk', 'thal', 'dorf', 'platz', 'garde'
    ],
    streetTypes: {
      arterial: ['Boulevard', 'Avenue', 'Ringstraße', 'Allee'],
      secondary: ['Rue', 'Straße', 'Corso', 'Quai'],
      lane: ['Passage', 'Gasse', 'Impasse', 'Hof']
    },
    deities: {
      civic: ['Notre-Dame', 'St. Stephan', 'St. Nikolaikirche', 'Sacré-Cœur', 'St. Martin', 'St. Michael'],
      water: ['St. Nicolas', 'Quai Chapel', 'Ste. Marie', 'St. Pierre'],
      craft: ['St. Joseph', 'St. Eloi', 'St. Lukas', 'St. Jakob'],
      war: ['St. Maurice', 'St. Georg', 'Invalides', 'St. Denis']
    },
    surnames: [
      'Delacroix', 'Beaumont', 'Moreau', 'Lefevre', 'Richter', 'Vogel',
      'Krupp', 'Bauer', 'Kessler', 'Lindner', 'Mercier', 'Duval',
      'Weber', 'Schneider', 'Hoffmann', 'Laurent', 'Fontaine', 'Rousseau',
      'Berger', 'Ziegler', 'Mayer', 'Bouchard', 'Chevalier', 'Wagner'
    ],
    maleNames: [
      'Henri', 'Louis', 'Gustave', 'Emile', 'Jules', 'Marcel',
      'Friedrich', 'Otto', 'Karl', 'Wilhelm', 'Franz', 'Heinrich',
      'Georges', 'Leon', 'Paul', 'Jean', 'Auguste', 'Max',
      'Rudolf', 'Ernst', 'Viktor', 'Hermann', 'Albert', 'Maurice'
    ],
    femaleNames: [
      'Camille', 'Claire', 'Marguerite', 'Helene', 'Colette', 'Marie',
      'Klara', 'Frieda', 'Greta', 'Johanna', 'Elsa', 'Luise',
      'Sophie', 'Jeanne', 'Madeleine', 'Celeste', 'Anna', 'Bertha',
      'Mathilde', 'Adele', 'Lina', 'Pauline', 'Therese', 'Amelie'
    ],
    innAdjectives: [
      'Grand', 'Belle', 'Golden', 'Imperial', 'Central', 'Continental',
      'Gilded', 'Star', 'Silver', 'Crystal', 'Royal', 'Linden'
    ],
    innNouns: [
      'Terminus', 'Étoile', 'Brasserie', 'Crown', 'Opera', 'Boulevard',
      'Eagle', 'Palace', 'Clock', 'Post', 'Swan', 'Bourse'
    ],
    tradeStreets: {
      rail_station: 'de la Gare',
      steam_factory: 'des Usines',
      gasworks_power: 'Gazomètre',
      telegraph_post: 'des Postes',
      hospital: 'de l\'Hôpital',
      department_arcade: 'des Galeries',
      printing_house: 'de la Presse',
      customs_bourse: 'de la Bourse',
      coffeehouse: 'des Cafés'
    },
    geo: {
      river: ['River Seine', 'River Rhine', 'River Danube', 'River Elbe', 'River Rhone'],
      seashore: ['English Channel', 'Mediterranean Gulf', 'North Sea Coast'],
      lake: ['Lake Geneva', 'Lake Constance', 'Lake Zurich', 'Alpine Mere'],
      mountains: ['High Alps', 'Vosges Crest', 'Harz Peaks', 'Carpathian Ridge'],
      hills: ['Montmartre Heights', 'Vienna Woods', 'Vineyard Hills'],
      forest: ['Black Forest', 'Ardennes Woods', 'Fontainebleau'],
      desert: ['Gravel Steppe', 'Arid Plains', 'Chalk Barrens'],
      marsh: ['Camargue Marsh', 'River Fens', 'Coastal Lagoon'],
      plains: ['Beauce Plains', 'Danube Flats', 'Rhine Valley']
    }
  });

  // 3. AMERICAN GILDED AGE
  CityGen.registerNaming('industrial_american_gilded', {
    settlementPrefixes: [
      'New', 'Port', 'Fort', 'Iron', 'Steel', 'Grand', 'Cedar', 'Oak',
      'Silver', 'Union', 'Spring', 'Mill', 'Rock', 'River', 'Pine', 'West'
    ],
    settlementSuffixes: [
      'burg', 'ville', 'port', 'field', 'ton', 'city', 'falls', 'ford',
      'haven', 'crest', 'brook', 'dale', 'ridge', 'point', 'wood', 'junction'
    ],
    streetTypes: {
      arterial: ['Avenue', 'Broadway', 'Boulevard', 'Parkway'],
      secondary: ['Street', 'Way', 'Row', 'Place'],
      lane: ['Alley', 'Court', 'Slip', 'Walk']
    },
    deities: {
      civic: ['Trinity', 'First Presbyterian', 'Grace Church', 'St. Patrick', 'Calvary', 'Central Methodist'],
      water: ['Mariners\' Bethel', 'Seamen\'s Chapel', 'Harbor Tabernacle', 'St. Peter'],
      craft: ['St. Joseph', 'Foundry Mission', 'Olivet', 'First Baptist'],
      war: ['Memorial Chapel', 'St. George', 'Union Tabernacle', 'All Souls']
    },
    surnames: [
      'Vanderbilt', 'Carnegie', 'Mercer', 'Caldwell', 'Sterling', 'Whitaker',
      'Hargreaves', 'Sinclair', 'Langley', 'Pemberton', 'Donovan', 'Kowalski',
      'Moretti', 'Goldstein', 'O\'Connor', 'Schultz', 'Sullivan', 'Callahan',
      'Bradford', 'Kensington', 'Fletcher', 'Bramwell', 'Roosevelt', 'Galloway'
    ],
    maleNames: [
      'William', 'John', 'James', 'George', 'Charles', 'Frank',
      'Joseph', 'Henry', 'Robert', 'Thomas', 'Edward', 'Harry',
      'Walter', 'Arthur', 'Fred', 'Albert', 'Samuel', 'Clarence',
      'Patrick', 'Michael', 'Abraham', 'Theodore', 'Daniel', 'Eugene'
    ],
    femaleNames: [
      'Mary', 'Anna', 'Emma', 'Elizabeth', 'Margaret', 'Minnie',
      'Ida', 'Bertha', 'Clara', 'Alice', 'Annie', 'Florence',
      'Bessie', 'Grace', 'Ethel', 'Sarah', 'Ella', 'Martha',
      'Nellie', 'Mabel', 'Rose', 'Catherine', 'Helen', 'Lillian'
    ],
    innAdjectives: [
      'Union', 'Grand', 'Railroad', 'Gilded', 'Pacific', 'Empire',
      'Iron', 'Continental', 'Liberty', 'Eagle', 'Metropolitan', 'Star'
    ],
    innNouns: [
      'Depot', 'Palace', 'Saloon', 'House', 'Hotel', 'Exchange',
      'Eagle', 'Express', 'Foundry', 'Clipper', 'Anchor', 'Hall'
    ],
    tradeStreets: {
      rail_station: 'Railroad',
      steam_factory: 'Factory',
      gasworks_power: 'Gasworks',
      telegraph_post: 'Telegraph',
      hospital: 'Mercy',
      department_arcade: 'Emporium',
      printing_house: 'Press',
      customs_bourse: 'Wall',
      docks_wharf: 'Waterfront'
    },
    geo: {
      river: ['Hudson River', 'Ohio River', 'Allegheny River', 'Delaware River', 'Mississippi'],
      seashore: ['Atlantic Sound', 'Chesapeake Bay', 'Harbor Narrows', 'Pacific Cove'],
      lake: ['Lake Erie', 'Lake Michigan', 'Champlain Lake', 'Silver Lake'],
      mountains: ['Appalachian Ridge', 'Catskill Peaks', 'Blue Ridge', 'Iron Range'],
      hills: ['Beacon Hill', 'Bunker Heights', 'Cedar Bluff', 'Nob Hill'],
      forest: ['Adirondack Woods', 'Pine Barrens', 'Hemlock Timber'],
      desert: ['Red Mesa', 'Alkali Flats', 'Dusty Scrub'],
      marsh: ['Meadowlands', 'Tidewater Marsh', 'River Flats'],
      plains: ['Great Prairie', 'Heartland Flats', 'River Valley']
    }
  });

  // 4. IMPERIAL EASTERN
  CityGen.registerNaming('industrial_imperial_eastern', {
    settlementPrefixes: [
      'Novo', 'Staro', 'Aleksandro', 'Nikolai', 'Yekaterino', 'Zhelezo', 'Volgo', 'Severo',
      'Krasno', 'Belo', 'Dnepro', 'Kamen', 'Tver', 'Vosto', 'Serebro', 'Zoloto'
    ],
    settlementSuffixes: [
      'grad', 'burg', 'pol', 'sk', 'vsk', 'gor', 'most', 'port',
      'zavod', 'sloboda', 'stan', 'gorod', 'dar', 'mir', 'yar', 'ov'
    ],
    streetTypes: {
      arterial: ['Prospekt', 'Bulvar', 'Naberezhnaya'],
      secondary: ['Ulitsa', 'Linia', 'Ploshchad'],
      lane: ['Pereulok', 'Proyezd', 'Dvor']
    },
    deities: {
      civic: ['St. Isaac', 'Kazan', 'St. Nicholas', 'Trinity', 'Savior', 'St. Alexander'],
      water: ['Naval Cathedral', 'St. Andrew', 'St. Nicholas', 'River Chapel'],
      craft: ['St. Sergius', 'St. George', 'Holy Protection', 'St. Michael'],
      war: ['St. Alexander Nevsky', 'St. George', 'Garrison Cathedral', 'St. Vladimir']
    },
    surnames: [
      'Volkov', 'Morozov', 'Sokolov', 'Kuznetsov', 'Petrov', 'Ivanov',
      'Orlov', 'Smirnov', 'Popov', 'Lebedev', 'Kozlov', 'Novikov',
      'Kowalski', 'Nowak', 'Wisniewski', 'Berezovsky', 'Gorbachev', 'Karpov',
      'Demidov', 'Stroganov', 'Tretyakov', 'Gagarin', 'Shuvalov', 'Vasiliev'
    ],
    maleNames: [
      'Nikolai', 'Aleksandr', 'Sergei', 'Dmitri', 'Ivan', 'Mikhail',
      'Pyotr', 'Andrei', 'Aleksei', 'Vladimir', 'Pavel', 'Viktor',
      'Konstantin', 'Boris', 'Fyodor', 'Yuri', 'Vasili', 'Grigori',
      'Stanislaw', 'Jan', 'Stefan', 'Maksim', 'Leonid', 'Anton'
    ],
    femaleNames: [
      'Anna', 'Ekaterina', 'Maria', 'Olga', 'Tatiana', 'Natalia',
      'Elena', 'Anastasia', 'Sofia', 'Vera', 'Nadezhda', 'Lyubov',
      'Daria', 'Varvara', 'Elizaveta', 'Irina', 'Ksenia', 'Zinaida',
      'Zofia', 'Helena', 'Lidia', 'Praskovya', 'Evgenia', 'Alexandra'
    ],
    innAdjectives: [
      'Imperial', 'Grand', 'Nevsky', 'Golden', 'Moscow', 'Northern',
      'Samovar', 'Winter', 'Crown', 'Bronze', 'Railway', 'White'
    ],
    innNouns: [
      'Vokzal', 'Eagle', 'Bear', 'Samovar', 'Troika', 'Star',
      'Palace', 'Birch', 'Bell', 'Anchor', 'Club', 'Metropol'
    ],
    tradeStreets: {
      rail_station: 'Vokzalny',
      steam_factory: 'Zavodskaya',
      gasworks_power: 'Gazovaya',
      telegraph_post: 'Pochtovaya',
      hospital: 'Bolnichnaya',
      department_arcade: 'Passazh',
      customs_bourse: 'Birzhevaya',
      docks_wharf: 'Pristan'
    },
    geo: {
      river: ['Volga River', 'Neva River', 'Dnieper River', 'Vistula River', 'Don River'],
      seashore: ['Baltic Gulf', 'Black Sea Roads', 'Finnish Bay'],
      lake: ['Lake Ladoga', 'Lake Onega', 'Lake Peipus', 'White Lake'],
      mountains: ['Ural Ridge', 'Carpathian Crags', 'Caucasus Peaks'],
      hills: ['Sparrow Hills', 'Valdai Heights', 'Birch Downs'],
      forest: ['Taiga Woods', 'Birch Forest', 'Imperial Pine'],
      desert: ['Caspian Steppe', 'Salt Flats', 'Dry Steppe'],
      marsh: ['Pripyat Marshes', 'Neva Delta', 'Peat Fens'],
      plains: ['Black-Earth Steppe', 'Volga Plains', 'Meadow Flats']
    }
  });

  // 5. MEIJI / MODERNIZING EAST ASIA
  CityGen.registerNaming('industrial_meiji_modernizing', {
    settlementPrefixes: [
      'Yoko', 'Kobe', 'Shin', 'Taka', 'Naga', 'Matsu', 'Hiro', 'Fuku',
      'Saka', 'Oda', 'Hako', 'Kana', 'Shizu', 'Kago', 'Mori', 'Nii'
    ],
    settlementSuffixes: [
      'hama', 'saki', 'bashi', 'machi', 'tsu', 'kawa', 'oka', 'shima',
      'gata', 'date', 'zawa', 'moto', 'yama', 'guchi', 'ura', 'minato'
    ],
    streetTypes: {
      arterial: ['Dori', 'Odori', 'Kaido'],
      secondary: ['Machi', 'Cho', 'Suji'],
      lane: ['Yokocho', 'Roji', 'Lane']
    },
    deities: {
      civic: ['Meiji Shrine', 'Hachiman', 'Kannon', 'Tenjin', 'Inari', 'Senso-ji'],
      water: ['Sumiyoshi', 'Benzaiten', 'Suijin', 'Minato Shrine'],
      craft: ['Inari', 'Ebisu', 'Daikoku', 'Kanda Myojin'],
      war: ['Yasukuni', 'Hachiman', 'Atago', 'Garrison Shrine']
    },
    surnames: [
      'Ito', 'Yamagata', 'Okubo', 'Matsukata', 'Shibusawa', 'Iwasaki',
      'Mitsui', 'Sumitomo', 'Takahashi', 'Sato', 'Suzuki', 'Tanaka',
      'Watanabe', 'Nakamura', 'Kobayashi', 'Yamamoto', 'Kato', 'Yoshida',
      'Sasaki', 'Yamaguchi', 'Inoue', 'Kimura', 'Hayashi', 'Mori'
    ],
    maleNames: [
      'Hirobumi', 'Eiichi', 'Yataro', 'Taro', 'Kenji', 'Ichiro',
      'Saburo', 'Masaru', 'Haruki', 'Takeshi', 'Koji', 'Noboru',
      'Shinji', 'Tadashi', 'Yoshiro', 'Kazuo', 'Hideo', 'Akira',
      'Shigeru', 'Fumio', 'Katsuo', 'Minoru', 'Ryoichi', 'Goro'
    ],
    femaleNames: [
      'Umeko', 'Hana', 'Yuki', 'Sakura', 'Aoi', 'Kiku',
      'Chiyo', 'Fumi', 'Haru', 'Kayo', 'Matsu', 'Natsu',
      'Saki', 'Tama', 'Yae', 'Koto', 'Miyo', 'Shizu',
      'Tomi', 'Aki', 'Kiyo', 'Sada', 'Sumiko', 'Fumiko'
    ],
    innAdjectives: [
      'Imperial', 'Ginza', 'Red-Brick', 'Rising', 'Golden', 'Steam',
      'Harbor', 'Pine', 'Crane', 'Silver', 'Grand', 'Gaslight'
    ],
    innNouns: [
      'Hotel', 'Station', 'Teahouse', 'Lantern', 'Crane', 'Pavilion',
      'Bridge', 'Steamship', 'Clock', 'Hall', 'Blossom', 'Club'
    ],
    tradeStreets: {
      rail_station: 'Ekimae',
      steam_factory: 'Kojo-dori',
      gasworks_power: 'Gasu-cho',
      telegraph_post: 'Yubin-dori',
      hospital: 'Byoin-dori',
      department_arcade: 'Ginza',
      printing_house: 'Shinbun-cho',
      customs_bourse: 'Shoken-dori',
      docks_wharf: 'Hatoba'
    },
    geo: {
      river: ['Sumida River', 'Yodo River', 'Tama River', 'Tone River', 'Shinano River'],
      seashore: ['Tokyo Bay', 'Inland Sea', 'Sagami Gulf', 'Tsugaru Strait'],
      lake: ['Lake Biwa', 'Lake Ashi', 'Lake Suwa', 'Lake Toya'],
      mountains: ['Mount Fuji Ridge', 'Hakone Peaks', 'Japan Alps', 'Mount Rokko'],
      hills: ['Yamanote Bluff', 'Ueno Heights', 'Harbor Bluff'],
      forest: ['Cedar Highlands', 'Pine Woods', 'Kiso Timber'],
      desert: ['Ash Flats', 'Volcanic Gravel', 'Coastal Dunes'],
      marsh: ['Bay Reeds', 'Estuary Flats', 'Delta Marshes'],
      plains: ['Kanto Plain', 'Nobi Plain', 'Ishikari Flats']
    }
  });
})(globalThis.CityGen = globalThis.CityGen || {});
