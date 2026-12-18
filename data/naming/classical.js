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
    }
  });
})(globalThis.CityGen = globalThis.CityGen || {});
