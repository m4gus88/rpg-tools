/**
 * Medieval Era Cultural Naming Corpora (5 Cultures: Feudal West, Byzantine, Islamic Caliphate, Norse, Eastern Slavic).
 * Registered onto CityGen.data.naming['medieval_<cultureId>'].
 */
(function (CityGen) {
  'use strict';

  CityGen.registerNaming('medieval_feudal_west', {
    settlementPrefixes: ['Alder', 'Black', 'Raven', 'Oak', 'Stone', 'King\'s', 'High', 'Fair', 'West', 'North', 'Silver', 'Iron'],
    settlementSuffixes: ['ford', 'burg', 'haven', 'stead', 'bridge', 'wick', 'minster', 'vale', 'mere', 'gate'],
    streetTypes: {
      arterial: ['High Street', 'Way', 'Gate'],
      secondary: ['Street', 'Row', 'Gate'],
      lane: ['Lane', 'Alley', 'Close', 'Wynd']
    },
    deities: {
      water: ['St. Nicholas', 'St. Jude', 'Our Lady of the Harbor'],
      craft: ['St. Eligius', 'St. Crispin', 'St. Joseph'],
      war: ['St. George', 'St. Michael', 'St. Martin'],
      civic: ['St. Peter', 'St. Mary', 'St. Giles', 'All Saints', 'Holy Trinity', 'St. Stephen']
    },
    surnames: [
      'Ashford', 'Blackwood', 'Alderman', 'Fletcher', 'Thatcher', 'Mercer',
      'Beaumont', 'Delacroix', 'Vandenberg', 'Harrow', 'Whitmore', 'Bramwell',
      'Voss', 'Langley', 'Corbin', 'Stirling', 'Goddard', 'Merton',
      'Hawthorne', 'Pemberton', 'Redmond', 'Kestrel', 'Wainwright', 'Dunstan'
    ],
    maleNames: [
      'William', 'Henry', 'Richard', 'Thomas', 'Edward', 'Geoffrey', 'Hugh', 'Robert',
      'Walter', 'Simon', 'Nicholas', 'Peter', 'Martin', 'Giles', 'Roger', 'Alan',
      'Stephen', 'Roland', 'Conrad', 'Lukas', 'Aldric', 'Godfrey', 'Oswald', 'Bram'
    ],
    femaleNames: [
      'Eleanor', 'Matilda', 'Alice', 'Agnes', 'Margaret', 'Joan', 'Beatrice', 'Isobel',
      'Margery', 'Emma', 'Cecily', 'Edith', 'Hilda', 'Aveline', 'Clara', 'Juliana',
      'Rosamund', 'Philippa', 'Catherine', 'Blanche', 'Sibyl', 'Maud', 'Beatrix', 'Sabine'
    ],
    innAdjectives: ['Prancing', 'Golden', 'Red', 'Black', 'Gilded', 'Weary', 'Crowned', 'White', 'Three', 'Old'],
    innNouns: ['Boar', 'Stag', 'Swan', 'Griffin', 'Bell', 'Barrel', 'Crown', 'Hart', 'Anchor', 'Dragon'],
    tradeStreets: {
      bakery: 'Bakers\'',
      blacksmith: 'Ironmongers\'',
      armorer_fletcher: 'Armorers\'',
      potter_kiln: 'Potters\'',
      fuller_dyer: 'Fullers\'',
      tanner: 'Tanners\'',
      shoemaker: 'Cordwainers\'',
      weaver_tailor: 'Drapers\'',
      fishmonger: 'Fishmongers\'',
      butcher: 'Shambles',
      merchant_house: 'Mercers\''
    },
    geo: {
      river: ['River Ouse', 'River Avon', 'River Severn', 'River Trent', 'River Rhine', 'River Marne'],
      seashore: ['The Narrow Sea', 'North Bay', 'Merchant\'s Firth', 'Silver Sound', 'Channel Reach'],
      island: ['The Narrow Sea', 'Storm Firth', 'Abbey Sound'],
      lake: ['Aldermere', 'Blackwater Mere', 'St. Giles Lough', 'Heron Tarn'],
      mountains: ['Ironspine Crags', 'Greybeard Peaks', 'High March Mountains', 'Whitecap Ridge'],
      hills: ['Greenwold Downs', 'Warden Hills', 'Barrow Downs', 'Chalkridge'],
      forest: ['King\'s Weald', 'Thornwood Forest', 'Sherwood Chase', 'Deepwood'],
      desert: ['Redstone Wastes', 'Dry March Barrens', 'Sunbleached Heath'],
      marsh: ['Great Fen', 'Reedmire Marshes', 'Blackwater Fens', 'Sedgewick Bog'],
      plains: ['King\'s Vale', 'Wheatshire Flats', 'Broadmeadow', 'Greenvale']
    }
  });

  CityGen.registerNaming('medieval_byzantine', {
    settlementPrefixes: ['Nea', 'Kastro', 'Basilio', 'Chryso', 'Theodo', 'Palaio', 'Stavro', 'Meso', 'Philo', 'Argyro'],
    settlementSuffixes: ['polis', 'kastron', 'limen', 'chorion', 'polichne', 'gradon', 'teichos'],
    streetTypes: {
      arterial: ['Mese of', 'Leophoros'],
      secondary: ['Hodos', 'Embolos'],
      lane: ['Stenopos', 'Alley of']
    },
    deities: {
      water: ['St. Nicholas', 'St. Phokas', 'Theotokos of the Harbor'],
      craft: ['St. John the Baptist', 'St. Cosmas', 'Archangel Gabriel'],
      war: ['St. George', 'St. Demetrios', 'St. Theodore'],
      civic: ['Hagia Sophia', 'Hagia Eirene', 'Holy Apostles', 'Christ Pantokrator', 'St. Basil']
    },
    surnames: [
      'Komnenos', 'Doukas', 'Palaiologos', 'Phokas', 'Skleros', 'Kantakouzenos',
      'Laskaris', 'Angelos', 'Bryennios', 'Tornikes', 'Psellos', 'Choniates',
      'Melissenos', 'Vranas', 'Synadenos', 'Metochites', 'Kabasilas', 'Argyros',
      'Dalassenos', 'Botaneiates', 'Kontostephanos', 'Vatatzes', 'Tzimiskes', 'Apokaukos'
    ],
    maleNames: [
      'Alexios', 'Ioannes', 'Basileios', 'Konstantinos', 'Manuel', 'Nikephoros', 'Theodoros', 'Michael',
      'Andronikos', 'Georgios', 'Demetrios', 'Leon', 'Romanos', 'Niketas', 'Gregorios', 'Stephanos',
      'Eustathios', 'Christophoros', 'Isaakios', 'Photios', 'Bardas', 'Kyriakos', 'Petros', 'Lukas'
    ],
    femaleNames: [
      'Anna', 'Theodora', 'Eirene', 'Zoe', 'Maria', 'Eudokia', 'Helena', 'Sophia',
      'Kassia', 'Theophano', 'Euphrosyne', 'Agatha', 'Martha', 'Aikaterine', 'Xene', 'Anastasia',
      'Pulcheria', 'Evdokia', 'Kyranna', 'Thomais', 'Lydia', 'Dafni', 'Pelagia', 'Thekla'
    ],
    innAdjectives: ['Golden', 'Imperial', 'Purple', 'Two-Headed', 'Marble', 'Silver', 'Painted', 'Wandering', 'Bright'],
    innNouns: ['Eagle', 'Griffin', 'Dromon', 'Amphora', 'Peacock', 'Lantern', 'Cypress', 'Anchor', 'Chalice'],
    tradeStreets: {
      bakery: 'Artokopoi',
      blacksmith: 'Chalkoprateia',
      weaver_tailor: 'Metaxoprateia (Silk)',
      glass_jeweler: 'Argyroprateia',
      tanner: 'Byrsodepsai',
      fishmonger: 'Ichthyopolai',
      merchant_house: 'Emporoi'
    },
    geo: {
      river: ['Potamos Axios', 'Potamos Strymon', 'Potamos Sangarios', 'Potamos Maiandros'],
      seashore: ['Pelagos Aigaion', 'Propontis Gulf', 'Euxine Sea', 'Ionian Reach'],
      island: ['Aigaion Sea', 'Archipelago Reach'],
      lake: ['Limne Nikaia', 'Limne Volvi', 'Limne Prespa'],
      mountains: ['Oros Olympos', 'Tauros Range', 'Haimos Mountains', 'Pindos Heights'],
      hills: ['Thracian Ridges', 'Bithynian Hills', 'Anatolian Heights'],
      forest: ['Strymon Woods', 'Bithynian Pines', 'Haimos Forest'],
      desert: ['Anatolian Salt Steppe', 'Phrygian Barrens'],
      marsh: ['Axios Delta Marsh', 'Strymon Fens'],
      plains: ['Thessalian Plain', 'Thracian Steppe', 'Maeander Valley']
    }
  });

  CityGen.registerNaming('medieval_islamic_caliphate', {
    settlementPrefixes: ['Al-', 'Madinat ', 'Qalat ', 'Dar ', 'Bab ', 'Bani ', 'Ribat '],
    settlementSuffixes: ['Mansura', 'Zahra', 'Qadim', 'Sharif', 'Salam', 'Rashid', 'Kamil', 'Noor', 'Hamra', 'Mina'],
    streetTypes: {
      arterial: ['Shari\'a', 'Tariq'],
      secondary: ['Souq', 'Zuqaq'],
      lane: ['Darb', 'Alley of']
    },
    deities: {
      water: ['Al-Mina', 'Al-Bahr', 'Al-Furat'],
      craft: ['Al-Sana\'a', 'Al-Noor', 'Al-Fath'],
      war: ['Al-Nasr', 'Al-Fatah', 'Al-Mansur'],
      civic: ['Al-Jami', 'Al-Azhar', 'Al-Qarawiyyin', 'Al-Nuri', 'Al-Rahma', 'Al-Hikma']
    },
    surnames: [
      'al-Mansur', 'ibn Rushd', 'al-Kindi', 'al-Idrisi', 'al-Haddad', 'al-Attar',
      'al-Baghdadi', 'al-Qurtubi', 'al-Dimashqi', 'al-Masri', 'al-Farabi', 'al-Tusi',
      'al-Jazari', 'al-Saffar', 'al-Najjar', 'al-Qadi', 'al-Hariri', 'al-Sabbagh',
      'ibn Khaldun', 'al-Razi', 'al-Balkhi', 'al-Shirazi', 'al-Tahir', 'al-Zahrani'
    ],
    maleNames: [
      'Ahmad', 'Muhammad', 'Ali', 'Hasan', 'Husayn', 'Umar', 'Yusuf', 'Ibrahim',
      'Tariq', 'Khalid', 'Salim', 'Rashid', 'Karim', 'Farid', 'Zayd', 'Nasir',
      'Malik', 'Hakim', 'Jafar', 'Ismail', 'Harun', 'Mansur', 'Idris', 'Samir'
    ],
    femaleNames: [
      'Fatima', 'Aisha', 'Khadija', 'Zaynab', 'Maryam', 'Layla', 'Amina', 'Salma',
      'Nadia', 'Yasmin', 'Hafsa', 'Lubna', 'Safiya', 'Rabi\'a', 'Zahra', 'Nura',
      'Samira', 'Huda', 'Soraya', 'Asma', 'Jamila', 'Ruqayya', 'Kanza', 'Qamar'
    ],
    innAdjectives: ['Saffron', 'Blue', 'Golden', 'Crescent', 'Silver', 'Cedar', 'Caravan', 'Amber', 'Emerald'],
    innNouns: ['Lantern', 'Falcon', 'Pomegranate', 'Gazelle', 'Palm', 'Astrolabe', 'Star', 'Dhow', 'Fountain'],
    tradeStreets: {
      bakery: 'Khabbazin (Bakers)',
      blacksmith: 'Haddadin (Smiths)',
      weaver_tailor: 'Haririn (Silk)',
      fuller_dyer: 'Sabbaghin (Dyers)',
      tanner: 'Dabbaghin (Tanners)',
      glass_jeweler: 'Saghah (Goldsmiths)',
      physician: 'Attarin (Spices & Perfumes)',
      merchant_house: 'Tujjar (Merchants)'
    },
    geo: {
      river: ['Nahr al-Kabir', 'Wadi al-Noor', 'Nahr al-Furat', 'Nahr al-Salam'],
      seashore: ['Bahr al-Rum', 'Gulf of Al-Mina', 'Bahr al-Sharq', 'Green Sea'],
      island: ['Bahr al-Rum', 'Jazira Strait'],
      lake: ['Buhayra al-Zarka', 'Lake Qadim', 'Buhayra al-Malah'],
      mountains: ['Jabal al-Noor', 'Atlas Ridge', 'Jabal al-Hadid', 'Zagros Heights'],
      hills: ['Tall al-Zaytun', 'Red Sandstone Hills', 'Jabal al-Qasr'],
      forest: ['Cedar Grove of Qadim', 'Ghabat al-Arz', 'Olive Wood'],
      desert: ['Sahara al-Hamra', 'Great Erg Sands', 'Rub\' al-Sharq', 'Stony Hamada'],
      marsh: ['Ahwar Reed Marshes', 'Shatt Wetlands'],
      plains: ['Sahl al-Akhdar', 'Fertile Crescent Flats', 'Wadi Meadows']
    }
  });

  CityGen.registerNaming('medieval_norse_north', {
    settlementPrefixes: ['Skal', 'Bjorn', 'Ulf', 'Ravn', 'Hrafn', 'Kald', 'Nord', 'Ska', 'Fjord', 'Jarl', 'Eik', 'Stein'],
    settlementSuffixes: ['vik', 'byr', 'borg', 'fjord', 'havn', 'stad', 'ness', 'holm', 'lund'],
    streetTypes: {
      arterial: ['Gata', 'Strati'],
      secondary: ['Gata', 'Way'],
      lane: ['Smug', 'Alley']
    },
    deities: {
      water: ['St. Olaf', 'St. Nicholas', 'Njord\'s Crossing'],
      craft: ['St. Halvard', 'St. Clement', 'Wayland\'s Shrine'],
      war: ['St. Olaf', 'St. Michael', 'Tyr\'s Stone'],
      civic: ['St. Olaf', 'Holy Cross', 'St. Mary', 'St. Magnus', 'St. Knut']
    },
    surnames: [
      'Bjornsson', 'Eiriksson', 'Haraldsson', 'Olafsson', 'Sigmundsson', 'Ulfsson',
      'Halvorsen', 'Lindqvist', 'Skoglund', 'Vestergaard', 'Knutsson', 'Torvaldsson',
      'Hakonsson', 'Ivarsson', 'Magnusson', 'Gunnarsson', 'Ragnarsson', 'Svensson',
      'Sturluson', 'Ketilsson', 'Asgrimsson', 'Thorkellsson', 'Bramsson', 'Einarsson'
    ],
    maleNames: [
      'Erik', 'Harald', 'Olaf', 'Bjorn', 'Sven', 'Magnus', 'Hakon', 'Ivar',
      'Leif', 'Sigurd', 'Torsten', 'Gunnar', 'Ragnar', 'Knut', 'Halvor', 'Einar',
      'Ulf', 'Arne', 'Torvald', 'Ketil', 'Stig', 'Vidar', 'Asbjorn', 'Rolf'
    ],
    femaleNames: [
      'Astrid', 'Freydis', 'Ingrid', 'Sigrid', 'Helga', 'Thyra', 'Solveig', 'Ragnhild',
      'Gudrun', 'Bodil', 'Yrsa', 'Signe', 'Liv', 'Kirsten', 'Tove', 'Hilda',
      'Gyda', 'Ingeborg', 'Sunniva', 'Ragna', 'Asta', 'Maren', 'Alfhild', 'Jorunn'
    ],
    innAdjectives: ['Salt', 'Iron', 'Red', 'Amber', 'Frost', 'Drifting', 'Crowned', 'Silver', 'Golden'],
    innNouns: ['Longship', 'Raven', 'Bear', 'Herring', 'Wolf', 'Mead-Horn', 'Oar', 'Stag', 'Walrus'],
    tradeStreets: {
      shipwright: 'Skipasmidr (Shipwrights)',
      blacksmith: 'Smidr (Smiths)',
      fishmonger: 'Fiskigatan',
      tanner: 'Skinnar (Furriers)',
      weaver_tailor: 'Vadmal (Weavers)',
      carpenter_mason: 'Timmer (Timber)'
    },
    geo: {
      river: ['Kald-Elv', 'Bjorn-Elv', 'Solv-Aa', 'Hrafn River'],
      seashore: ['North Fjord', 'Skagerrak Sound', 'Cold Sea', 'Amber Firth'],
      island: ['Holm Sound', 'North Fjord'],
      lake: ['Malar Vatn', 'Svart-Sjo', 'Is-Vatn'],
      mountains: ['Jotun Crags', 'Kjol Mountains', 'Frostfell Peaks'],
      hills: ['Cairn Fells', 'Heathery Tor', 'Barrow Ridge'],
      forest: ['Mirkwood Pines', 'Birchholt', 'Wolfskog'],
      desert: ['Ashen Barrens', 'Stony Wasteland'],
      marsh: ['Peat-Myr Bog', 'Sedge Mire'],
      plains: ['Greenmark Flats', 'Thingstead Meadow']
    }
  });

  CityGen.registerNaming('medieval_eastern_frontier', {
    settlementPrefixes: ['Novo', 'Staro', 'Belo', 'Cherno', 'Zoloto', 'Krasno', 'Vysoko', 'Yaro', 'Vladi', 'Sveto'],
    settlementSuffixes: ['grad', 'gorod', 'pol', 'slavl', 'ostrog', 'sk', 'burg', 'mir'],
    streetTypes: {
      arterial: ['Ulitsa', 'Prospekt'],
      secondary: ['Ulitsa', 'Ryad'],
      lane: ['Pereulok', 'Lane']
    },
    deities: {
      water: ['St. Nicholas', 'St. Clement', 'Savior on the River'],
      craft: ['Sts. Florus & Laurus', 'St. Kuzma', 'St. Boris'],
      war: ['St. George', 'Archangel Michael', 'St. Alexander'],
      civic: ['Holy Wisdom (Sofia)', 'Assumption', 'Transfiguration', 'Holy Trinity', 'St. Basil']
    },
    surnames: [
      'Volkov', 'Morozov', 'Sokolov', 'Kuznetsov', 'Orlov', 'Novikov',
      'Medvedev', 'Lebedev', 'Kozlov', 'Stepanov', 'Yakovlev', 'Vasiliev',
      'Bogatyr', 'Rurikovich', 'Ostrovsky', 'Zaleski', 'Kowalski', 'Varga',
      'Petrov', 'Gromov', 'Chernov', 'Belov', 'Tarasov', 'Voronov'
    ],
    maleNames: [
      'Vladimir', 'Yaroslav', 'Ivan', 'Dmitri', 'Mstislav', 'Oleg', 'Igor', 'Boris',
      'Gleb', 'Vsevolod', 'Svyatoslav', 'Alexei', 'Andrei', 'Mikhail', 'Vasili', 'Pyotr',
      'Fyodor', 'Grigori', 'Nikolai', 'Yuri', 'Bogdan', 'Stanislav', 'Marek', 'Laszlo'
    ],
    femaleNames: [
      'Olga', 'Anna', 'Yelena', 'Sophia', 'Anastasia', 'Maria', 'Daria', 'Irina',
      'Katerina', 'Svetlana', 'Lyudmila', 'Nadezhda', 'Vera', 'Tatiana', 'Xenia', 'Yulia',
      'Milena', 'Zoya', 'Miroslava', 'Varvara', 'Pelagia', 'Agafia', 'Marfa', 'Rada'
    ],
    innAdjectives: ['Golden', 'Red', 'White', 'Silver', 'Painted', 'Warm', 'Forest', 'Steppe', 'Sable'],
    innNouns: ['Bear', 'Falcon', 'Troika', 'Samovar', 'Birch', 'Wolf', 'Sturgeon', 'Bell', 'Firebird'],
    tradeStreets: {
      blacksmith: 'Kuznetskaya (Smiths)',
      tanner: 'Kozhevniki (Tanners)',
      potter_kiln: 'Goncharnaya (Potters)',
      carpenter_mason: 'Plotniki (Carpenters)',
      bakery: 'Khlebnaya (Bakers)',
      merchant_house: 'Gostiny (Merchants)'
    },
    geo: {
      river: ['Reka Volkhov', 'Reka Dnieper', 'Reka Oka', 'Reka Desna', 'Reka Vistula'],
      seashore: ['Varangian Sea', 'Black Bay', 'Amber Coast'],
      island: ['Varangian Reach', 'River Isle Sound'],
      lake: ['Ozero Ilmen', 'Ozero Peipus', 'Belo-Ozero'],
      mountains: ['Carpathian Crags', 'Iron Ridge', 'Stone Belt Mountains'],
      hills: ['Valdai Hills', 'Kreml Heights', 'Birch Ridges'],
      forest: ['Great Taiga', 'Bialowieza Woods', 'Sable Pinewood'],
      desert: ['Wild Dry Steppe', 'Salt Flats'],
      marsh: ['Pripyat Marshes', 'Alder Fens', 'Mire Flats'],
      plains: ['Wild Steppe', 'Black-Earth Plains', 'Dnieper Meadow']
    }
  });
})(globalThis.CityGen = globalThis.CityGen || {});
