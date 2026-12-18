/**
 * Classical Antiquity Cultural Naming Corpora (Roman, Greek, Persian, Egyptian, Celtic).
 * Registered onto CityGen.data.naming['classical_<cultureId>'].
 * Reused in Phase 3 (settlements, streets, buildings) and Phase 4 (households & NPCs).
 */
(function (CityGen) {
  'use strict';

  CityGen.registerNaming('classical_roman', {
    settlementPrefixes: ['Aurelia', 'Valeria', 'Flavia', 'Claudia', 'Julia', 'Tiberis', 'Ostia', 'Castra', 'Aquae', 'Forum', 'Colonia', 'Portus'],
    settlementSuffixes: ['Nova', 'Vetus', 'Fluvia', 'Maritima', 'Montana', 'Augusta', 'Magna', 'Minor', 'Prima'],
    streetTypes: {
      arterial: ['Via', 'Via'],
      secondary: ['Vicus', 'Via'],
      lane: ['Vicus', 'Clivus', 'Semita']
    },
    deities: {
      water: ['Neptune', 'Tiberinus', 'Portunus'],
      craft: ['Vulcan', 'Minerva', 'Mercury'],
      war: ['Mars', 'Bellona', 'Victoria'],
      civic: ['Jupiter Optimus', 'Juno', 'Vesta', 'Apollo', 'Ceres', 'Fortuna']
    },
    surnames: [
      'Cornelius', 'Valerius', 'Aurelius', 'Fabius', 'Claudius', 'Julius',
      'Flavius', 'Aemilius', 'Cassius', 'Domitius', 'Licinius', 'Marcius',
      'Octavius', 'Pompeius', 'Rufus', 'Sabinus', 'Severus', 'Tullius',
      'Antonius', 'Caecilius', 'Lucius', 'Petronius', 'Sextius', 'Vibius'
    ],
    maleNames: [
      'Marcus', 'Gaius', 'Lucius', 'Quintus', 'Titus', 'Publius', 'Decimus', 'Sextus',
      'Gnaeus', 'Aulus', 'Spurius', 'Tiberius', 'Servius', 'Appius', 'Manius', 'Numerius',
      'Cassian', 'Flavian', 'Valerian', 'Aurelian', 'Julius', 'Claudius', 'Drusus', 'Nero'
    ],
    femaleNames: [
      'Julia', 'Cornelia', 'Livia', 'Aurelia', 'Octavia', 'Claudia', 'Valeria', 'Flavia',
      'Antonia', 'Tullia', 'Aemilia', 'Fabia', 'Marcia', 'Licinia', 'Domitia', 'Caecilia',
      'Sabina', 'Rufina', 'Secunda', 'Tertia', 'Porcia', 'Servilia', 'Vibia', 'Petronia'
    ],
    innAdjectives: ['Golden', 'Red', 'Bronze', 'Silver', 'Two', 'Three', 'Imperial', 'Weary', 'Lucky', 'Wandering'],
    innNouns: ['Amphora', 'Dolphin', 'Eagle', 'Boar', 'Laurel', 'Chariot', 'Wolf', 'Olive', 'Anchor', 'Stag'],
    tradeStreets: {
      bakery: 'Pistores (Bakers)',
      blacksmith: 'Fabri (Smiths)',
      potter_kiln: 'Figuli (Potters)',
      fuller_dyer: 'Fullones (Fullers)',
      tanner: 'Coriarii (Tanners)',
      shoemaker: 'Sutores (Cobblers)',
      weaver_tailor: 'Textores (Weavers)',
      fishmonger: 'Piscarii (Fishmongers)',
      oil_wine_press: 'Vinarii (Vintners)',
      merchant_house: 'Negotiatores (Merchants)'
    },
    geo: {
      river: ['Flumen Aurelius', 'Flumen Tiberis', 'Flumen Arnus', 'Flumen Rubico', 'Flumen Volturnus', 'Flumen Aufidus'],
      seashore: ['Mare Internum', 'Sinus Ostiensis', 'Mare Tyrrhenum', 'Sinus Baianus', 'Mare Hadriaticum'],
      island: ['Mare Internum', 'Mare Tyrrhenum', 'Sinus Insulae'],
      lake: ['Lacus Albanus', 'Lacus Trasimenus', 'Lacus Nemorensis', 'Lacus Bolsena', 'Lacus Fucinus'],
      mountains: ['Montes Apennini', 'Montes Ferri', 'Montes Sabini', 'Montes Albani', 'Montes Aurunci'],
      hills: ['Colles Tusculi', 'Colles Sabini', 'Colles Falerni', 'Colles Latini', 'Colles Etrusci'],
      forest: ['Silva Ciminia', 'Silva Litana', 'Silva Sila', 'Silva Gallinaria', 'Lucus Feroniae'],
      desert: ['Deserta Syrtis', 'Harenae Rubrae', 'Solitudo Austri', 'Campi Aridi'],
      marsh: ['Paludes Pontinae', 'Palus Ostiensis', 'Paludes Laurentinae', 'Vada Volaterrana'],
      plains: ['Ager Falernus', 'Campus Latinus', 'Campus Stellatis', 'Ager Campanus', 'Campus Aurelius']
    }
  });

  CityGen.registerNaming('classical_greek', {
    settlementPrefixes: ['Nea', 'Palaio', 'Kalli', 'Mega', 'Chryso', 'Thalasso', 'Helio', 'Argyra', 'Epi', 'Amphi', 'Koro', 'Phoka'],
    settlementSuffixes: ['polis', 'limen', 'kome', 'thos', 'sia', 'dorus', 'teichos', 'na'],
    streetTypes: {
      arterial: ['Hodos', 'Way of'],
      secondary: ['Hodos', 'Street of'],
      lane: ['Stenopos', 'Lane of']
    },
    deities: {
      water: ['Poseidon', 'Amphitrite', 'Nereus'],
      craft: ['Hephaestus', 'Athena Ergane', 'Hermes'],
      war: ['Ares', 'Athena Promachos', 'Nike'],
      civic: ['Zeus', 'Athena Polias', 'Apollo', 'Artemis', 'Demeter', 'Dionysus']
    },
    surnames: [
      'Nikias', 'Kallias', 'Demetrios', 'Alexandros', 'Theodoros', 'Ptolemaios',
      'Sostratos', 'Menandros', 'Aristides', 'Philon', 'Kleon', 'Straton',
      'Lysander', 'Herakleides', 'Diogenes', 'Xenophon', 'Timon', 'Eukles',
      'Pausanias', 'Antigonos', 'Chares', 'Diodoros', 'Milon', 'Zeno'
    ],
    maleNames: [
      'Alexandros', 'Nikias', 'Demetrios', 'Leonidas', 'Philippos', 'Theodoros', 'Kallias', 'Sostratos',
      'Aristides', 'Philon', 'Kleon', 'Straton', 'Lysander', 'Diogenes', 'Xenophon', 'Timon',
      'Herakleides', 'Eukles', 'Diodoros', 'Milon', 'Zeno', 'Thales', 'Hektor', 'Pausanias'
    ],
    femaleNames: [
      'Helena', 'Sophia', 'Aspasia', 'Chloe', 'Daphne', 'Iris', 'Kassandra', 'Penelope',
      'Xanthe', 'Kleio', 'Thalia', 'Phoebe', 'Ariadne', 'Korinna', 'Melitta', 'Nikarete',
      'Berenike', 'Arsinoe', 'Eirene', 'Kallisto', 'Lydia', 'Myrrine', 'Nausikaa', 'Zoe'
    ],
    innAdjectives: ['Bronze', 'Silver', 'Wine-Dark', 'Crowned', 'Painted', 'Wandering', 'Bright', 'Twin', 'Singing', 'Ivory'],
    innNouns: ['Owl', 'Dolphin', 'Krater', 'Olive Wreath', 'Trireme', 'Lyre', 'Pegasus', 'Gorgon', 'Grapevine', 'Hound'],
    tradeStreets: {
      bakery: 'Artokopoi (Bakers)',
      blacksmith: 'Chalkeis (Bronzesmiths)',
      potter_kiln: 'Kerameis (Potters)',
      fuller_dyer: 'Bapheis (Dyers)',
      tanner: 'Byrsodepsai (Tanners)',
      shoemaker: 'Skytotomoi (Cobblers)',
      weaver_tailor: 'Hyphantai (Weavers)',
      fishmonger: 'Ichthyopolai (Fishmongers)',
      oil_wine_press: 'Oinopolai (Vintners)',
      merchant_house: 'Emporoi (Merchants)'
    },
    geo: {
      river: ['Potamos Alpheios', 'Potamos Maiandros', 'Potamos Eurotas', 'Potamos Strymon', 'Potamos Kephisos', 'Potamos Axios'],
      seashore: ['Aigaion Pelagos', 'Thalassa Ionia', 'Kolpos Korinthios', 'Kolpos Thermaios', 'Thalassa Myrtoa'],
      island: ['Aigaion Pelagos', 'Thalassa Kykladon', 'Kolpos Delios'],
      lake: ['Limne Kopais', 'Limne Trichonis', 'Limne Boibeis', 'Limne Stymphalia', 'Limne Kastoria'],
      mountains: ['Oros Parnassos', 'Oros Taygetos', 'Oros Pindos', 'Oros Pelion', 'Oros Olympos'],
      hills: ['Lophoi Arkadias', 'Akrai Attikai', 'Lophoi Boiotias', 'Koryphai Ionias'],
      forest: ['Alsos Artemidos', 'Drymos Nemeas', 'Hyle Arkadias', 'Alsos Dodonas'],
      desert: ['Eremos Libyes', 'Ammos Kyrenes', 'Eremos Notia', 'Xera Pedia'],
      marsh: ['Helos Lernes', 'Helos Kopaidon', 'Limnothalassa', 'Helos Marathonos'],
      plains: ['Pedion Thessalias', 'Pedion Messenias', 'Pedion Eleusinos', 'Chora Ionias', 'Pedion Argolid']
    }
  });

  CityGen.registerNaming('classical_persian', {
    settlementPrefixes: ['Arda', 'Daraya', 'Khasha', 'Mithra', 'Shahr', 'Bagha', 'Zara', 'Vahishta', 'Khorshid', 'Spenta', 'Pari', 'Gund'],
    settlementSuffixes: ['bad', 'gard', 'shahr', 'kand', 'stan', 'pur', 'diz', 'qaleh'],
    streetTypes: {
      arterial: ['Royal Way', 'Avenue'],
      secondary: ['Bazaar', 'Way'],
      lane: ['Kucheh', 'Alley']
    },
    deities: {
      water: ['Anahita', 'Apam Napat'],
      craft: ['Atar', 'Kshathra'],
      war: ['Verethragna', 'Mithra'],
      civic: ['Ahura Mazda', 'Atar (Sacred Fire)', 'Mithra', 'Anahita', 'Spenta Armaiti']
    },
    surnames: [
      'Darius', 'Artabanus', 'Bagoas', 'Cyrus', 'Farnabaz', 'Gobryas',
      'Hydarnes', 'Mazaeus', 'Mithridates', 'Orontes', 'Phraates', 'Rostam',
      'Shapur', 'Suren', 'Tigran', 'Vologases', 'Xerxes', 'Bahram',
      'Kavad', 'Narseh', 'Hormizd', 'Ardashir', 'Sasan', 'Zariadres'
    ],
    maleNames: [
      'Darius', 'Cyrus', 'Artabanus', 'Rostam', 'Bahram', 'Shapur', 'Mithridates', 'Xerxes',
      'Kavad', 'Narseh', 'Hormizd', 'Ardashir', 'Phraates', 'Orontes', 'Suren', 'Tigran',
      'Bagoas', 'Farnabaz', 'Gobryas', 'Mazaeus', 'Vologases', 'Sasan', 'Khosrow', 'Farhad'
    ],
    femaleNames: [
      'Roxana', 'Atossa', 'Parysatis', 'Shirin', 'Anahita', 'Mandana', 'Statira', 'Cassandane',
      'Azadeh', 'Parisa', 'Golnar', 'Mahasti', 'Nazanin', 'Roshanak', 'Soraya', 'Tahmineh',
      'Amestris', 'Apama', 'Artystone', 'Barsine', 'Drypetis', 'Phaedyma', 'Rodogune', 'Zarin'
    ],
    innAdjectives: ['Saffron', 'Turquoise', 'Pomegranate', 'Crimson', 'Gilded', 'Cedar', 'Amber', 'Moonlit', 'Royal', 'Silk'],
    innNouns: ['Simurgh', 'Lion', 'Peacock', 'Cypress', 'Caravan', 'Pomegranate', 'Crescent', 'Gazelle', 'Lantern', 'Falcon'],
    tradeStreets: {
      bakery: 'Bakers Bazaar',
      blacksmith: 'Coppersmiths Row',
      potter_kiln: 'Tilemakers Lane',
      fuller_dyer: 'Indigo Dyers Alley',
      tanner: 'Saddlers Quarter',
      shoemaker: 'Slipper Makers Row',
      weaver_tailor: 'Carpet Weavers Arcade',
      fishmonger: 'Fish Stalls',
      oil_wine_press: 'Orchard Presses',
      merchant_house: 'Silk & Spice Arcade'
    },
    geo: {
      river: ['Rud-e Karun', 'Rud-e Tigra', 'Rud-e Oxus', 'Rud-e Kurush', 'Rud-e Zayandeh', 'Rud-e Aras'],
      seashore: ['Darya-ye Pars', 'Khalij-e Hormoz', 'Darya-ye Makran', 'Darya-ye Mazandaran'],
      island: ['Darya-ye Pars', 'Khalij-e Hormoz', 'Darya-ye Jonub'],
      lake: ['Daryacheh Zareh', 'Daryacheh Urmia', 'Daryacheh Bakhtegan', 'Daryacheh Hamun'],
      mountains: ['Kuh-e Zagros', 'Kuh-e Alborz', 'Kuh-e Alvand', 'Kuh-e Damavand', 'Kuh-e Bisotun'],
      hills: ['Tapeh-ye Mithra', 'Tapeh-ye Susa', 'Tappeh-ha-ye Pars', 'Foothills of Ecbatana'],
      forest: ['Cedar Woods of Spenta', 'Hyrcanian Woods', 'Oak Groves of Zagros', 'Cypress Forest of Anahita'],
      desert: ['Dasht-e Kavir', 'Dasht-e Lut', 'Salt Wastes of Pars', 'Red Sands of Karman'],
      marsh: ['Reed Marshes of Susiana', 'Hawr-e Tigra', 'Shatt Fens', 'Salt Marshes of Zareh'],
      plains: ['Plain of Nisa', 'Dasht-e Marvdasht', 'Plain of Arbela', 'Steppe of Parthia', 'Meadows of Media']
    }
  });

  CityGen.registerNaming('classical_egyptian', {
    settlementPrefixes: ['Per', 'Hut', 'Men', 'Djedu', 'Khem', 'Senu', 'Behdet', 'Iunu', 'Nekhen', 'Koptos', 'Tjaru', 'Waset'],
    settlementSuffixes: ['Amun', 'Ra', 'Ptah', 'Hapi', 'Isis', 'Hor', 'Thoth', 'Nefer', 'Kheper'],
    streetTypes: {
      arterial: ['Causeway', 'Dromos'],
      secondary: ['Way', 'Street'],
      lane: ['Lane', 'Walk']
    },
    deities: {
      water: ['Hapi', 'Sobek', 'Khnum'],
      craft: ['Ptah', 'Thoth', 'Neith'],
      war: ['Montu', 'Sekhmet', 'Horus'],
      civic: ['Amun-Ra', 'Isis', 'Osiris', 'Horus', 'Hathor', 'Thoth']
    },
    surnames: [
      'Amenhotep', 'Ptolemy', 'Khaemwaset', 'Imhotep', 'Djehuty', 'Horemheb',
      'Nectanebo', 'Psamtik', 'Senenmut', 'Taharqa', 'Ahmose', 'Bakenkhonsu',
      'Herihor', 'Meryra', 'Nakht', 'Padiamenope', 'Ramose', 'Setnakhte',
      'Usermontu', 'Wenamun', 'Khonsu', 'Ankhmakis', 'Petosiris', 'Siamun'
    ],
    maleNames: [
      'Amenhotep', 'Ramose', 'Imhotep', 'Ahmose', 'Horemheb', 'Siamun', 'Khonsu', 'Djehuty',
      'Khaemwaset', 'Nectanebo', 'Psamtik', 'Senenmut', 'Taharqa', 'Nakht', 'Wenamun', 'Petosiris',
      'Meryra', 'Bakenkhonsu', 'Herihor', 'Setnakhte', 'Usermontu', 'Ptolemy', 'Ankhmakis', 'Padi'
    ],
    femaleNames: [
      'Nefertari', 'Isisnofret', 'Meritaten', 'Tiye', 'Khensa', 'Cleopatra', 'Tuya', 'Hatshepsut',
      'Ahmose-Nefert', 'Berenike', 'Mutnedjmet', 'Neferure', 'Sitra', 'Takhat', 'Tauseret', 'Henuttawy',
      'Iset', 'Kiya', 'Maatkare', 'Nebet', 'Renpet', 'Sitamun', 'Tadukhipa', 'Weret'
    ],
    innAdjectives: ['Blue', 'Golden', 'Reed', 'Painted', 'Lapis', 'Sunlit', 'Quiet', 'Twin', 'Emerald', 'Saffron'],
    innNouns: ['Lotus', 'Ibis', 'Scarab', 'Barque', 'Palm', 'Papyrus', 'Falcon', 'Crocodile', 'Oar', 'Sistrum'],
    tradeStreets: {
      bakery: 'Brewers & Bakers Row',
      blacksmith: 'Copper-Beaters Lane',
      potter_kiln: 'Nile Kilns Walk',
      fuller_dyer: 'Bleachers Alley',
      tanner: 'Hide-Curers Yard',
      shoemaker: 'Sandal-Makers Lane',
      weaver_tailor: 'Fine Linen Way',
      fishmonger: 'Net-Menders Quay',
      oil_wine_press: 'Date & Wine Row',
      merchant_house: 'Stewards Walk'
    },
    geo: {
      river: ['Iteru (Great River)', 'Branch of Hapi', 'Pelusiac Channel', 'Canopic Nile', 'Canal of Sesostris'],
      seashore: ['Wadj-Ur (Great Green Sea)', 'Bay of Canopus', 'Red Sea Gulf', 'Gulf of Berenike'],
      island: ['Wadj-Ur (Great Green)', 'Delta Waters', 'Bay of Pharos'],
      lake: ['Lake Moeris', 'Lake Mareotis', 'Birket Qarun', 'Sacred Pool of Amun', 'Lake Menzaleh'],
      mountains: ['Gebel Qoseir', 'Red-Land Crags', 'Eastern Wadi Peaks', 'Gebel Barkal', 'Porphyry Range'],
      hills: ['Limestone Escarpment', 'West-Bank Cliffs', 'Sandstone Bluffs', 'Ridges of Thebes'],
      forest: ['Acacia Groves of Hathor', 'Sycamore Woods', 'Date-Palm Groves', 'Tamarisk Thickets'],
      desert: ['Deshret (The Red Land)', 'Western Sands', 'Libyan Wastes', 'Eastern Wadi Desert'],
      marsh: ['Papyrus Fens of Chemmis', 'Delta Reed Marshes', 'Floodplain Swamps', 'Sobek Marshes'],
      plains: ['Kemet (Black Land)', 'Alluvial Flats', 'Faiyum Basin', 'Barley Floodplain']
    }
  });

  CityGen.registerNaming('classical_celtic', {
    settlementPrefixes: ['Duro', 'Camulo', 'Vindo', 'Novi', 'Sego', 'Rato', 'Lugo', 'Briga', 'Bodu', 'Catu', 'Ver', 'Med'],
    settlementSuffixes: ['dunon', 'briva', 'magos', 'lanon', 'corium', 'rates', 'bria', 'duron'],
    streetTypes: {
      arterial: ['Track', 'Way'],
      secondary: ['Lane', 'Way'],
      lane: ['Path', 'Yard']
    },
    deities: {
      water: ['Sequana', 'Sul', 'Nodens'],
      craft: ['Gobannos', 'Lugus', 'Brigantia'],
      war: ['Teutates', 'Camulos', 'Taranis'],
      civic: ['Lugus', 'Cernunnos', 'Epona', 'Brigantia', 'Belenus', 'Rosmerta']
    },
    surnames: [
      'Brennus', 'Ambiorix', 'Cativolcus', 'Diviciacus', 'Dumnorix', 'Orgetorix',
      'Vercingetorix', 'Caratacus', 'Boudica', 'Cunobelin', 'Commius', 'Eporedorix',
      'Galba', 'Indutiomarus', 'Lucterius', 'Mandubracius', 'Tasgetius', 'Viridomarus',
      'Boduognatus', 'Correus', 'Critognatus', 'Litaviccus', 'Sedullos', 'Teutomatus'
    ],
    maleNames: [
      'Brennus', 'Caratacus', 'Ambiorix', 'Cunobelin', 'Diviciacus', 'Dumnorix', 'Orgetorix', 'Vercingetorix',
      'Commius', 'Eporedorix', 'Galba', 'Indutiomarus', 'Lucterius', 'Mandubracius', 'Tasgetius', 'Viridomarus',
      'Correus', 'Litaviccus', 'Sedullos', 'Teutomatus', 'Taran', 'Artos', 'Lugos', 'Bran'
    ],
    femaleNames: [
      'Boudica', 'Cartimandua', 'Brigid', 'Rhiannon', 'Aife', 'Etain', 'Maeve', 'Deirdre',
      'Sirona', 'Eponina', 'Chiomara', 'Onomaris', 'Camma', 'Velleda', 'Ganna', 'Boadicea',
      'Niamh', 'Fionnuala', 'Grainne', 'Macha', 'Morrigan', 'Orla', 'Sadb', 'Taliessin'
    ],
    innAdjectives: ['Iron', 'Red', 'Oaken', 'Silver', 'Boar-Crest', 'Smoky', 'Green', 'Antlered', 'Copper', 'Wild'],
    innNouns: ['Stag', 'Boar', 'Cauldron', 'Torc', 'Raven', 'Oak', 'Hound', 'Shield', 'Salmon', 'Wheel'],
    tradeStreets: {
      bakery: 'Ovens & Malt Track',
      blacksmith: 'Iron-Smelters Row',
      potter_kiln: 'Clay-Pit Lane',
      fuller_dyer: 'Woad-Dyers Path',
      tanner: 'Hide-Scrapers Yard',
      shoemaker: 'Leather-Stitchers Lane',
      weaver_tailor: 'Cloak-Weavers Way',
      fishmonger: 'Weir & Net Path',
      oil_wine_press: 'Mead & Cask Lane',
      merchant_house: 'Amber & Tin Row'
    },
    geo: {
      river: ['Afon Sequana', 'Afon Dubris', 'River Rhenos', 'River Liger', 'Afon Tamesis', 'River Rhodanos'],
      seashore: ['Mor Glas (Green Sea)', 'Bay of Lugus', 'Mare Britannicum', 'Western Firth'],
      island: ['Mor Glas', 'Firth of Nodens', 'Western Sea'],
      lake: ['Llyn Camulos', 'Loch Belenos', 'Llyn Taranis', 'Loch Epona', 'Mirror Tarn'],
      mountains: ['Slieve Taranis', 'Iron Crags', 'Cevenna Peaks', 'High Pennines', 'Boar-Back Ridge'],
      hills: ['Green Tors', 'Dun Ridges', 'Barrow Downs', 'Chalk Uplands', 'Cairn Heights'],
      forest: ['Coed Cernunnos', 'Hercynian Oakwood', 'Arduenna Forest', 'Great Birchwood', 'Sacred Ashwood'],
      desert: ['Stony Barrens', 'Sun-Baked Heath', 'Dry Chalk Wastes', 'Wind-Scoured Moor'],
      marsh: ['Mire of Nodens', 'Peat Fens', 'Alder Bog', 'Sunken Carr', 'Reed Fen'],
      plains: ['Magos Belenos', 'Epona Pastures', 'Green Valley', 'Clover Meadowlands', 'High Downs']
    }
  });
})(globalThis.CityGen = globalThis.CityGen || {});
