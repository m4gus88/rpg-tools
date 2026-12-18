/**
 * Classical Antiquity Culture Overlays.
 * Each culture is a lean delta applied on top of data/eras/classical.js,
 * controlling architectural terminology, layout geometry, density, social classes,
 * building weight modifiers/overrides, and regional place-name flavor.
 */
(function (CityGen) {
  'use strict';

  // 1. ROMAN (Imperial / Republican Civitas & Colonia)
  CityGen.registerCulture({
    id: 'roman',
    name: 'Roman (Civitas / Colonia)',
    shortName: 'Roman',
    order: 1,
    eras: ['classical'],
    description:
      'Planned castrum-derived orthogonal street grid anchored by a Forum, Basilica, public Thermae, aqueducts, and multi-story Insulae.',
    densityMultiplier: 1.08,
    layoutStyle: {
      roadPattern: 'roman_castrum_grid',
      centerLabel: 'FORUM',
      citadelLabel: 'CAPITOLIUM',
      axes: ['CARDO MAXIMUS (N–S)', 'DECUMANUS MAXIMUS (E–W)'],
      wallShape: 'rectilinear_chamfered'
    },
    tierLabels: {
      vicus: 'Vicus (Hamlet)',
      oppidum: 'Oppidum (Market Town)',
      municipium: 'Municipium (Colonia)',
      civitas: 'Civitas (Provincial City)',
      metropolis: 'Urbs (Metropolis)'
    },
    securityTitles: {
      watch: 'Vigiles (Night Watch & Fire Brigade)',
      garrison: 'Urban Cohort / Legionary Detachment'
    },
    socialClassLabels: {
      patrician: 'Patricians & Decurions',
      equestrian: 'Equites & Magistrates',
      artisan: 'Collegia Artisans & Shopkeepers',
      plebeian: 'Plebeian Laborers & Farmers',
      servile: 'Freedmen & Enslaved Workers'
    },
    housingLabels: {
      elite: 'Domus (Atrium Townhouses)',
      dense: 'Insulae (Multi-Story Tenements)',
      modest: 'Modest Cottages & Suburbana',
      mixedUse: 'Tabernae (Shop-Front Dwellings)'
    },
    genderRoles: {
      military: 1.0,
      watch: 1.0,
      civic_leader: 1.0,
      household_head: 0.86,
      religious: 0.54
    },
    religion: {
      stateFaith: 'Roman Civic Cult',
      folkFaith: 'Household Lares & Folk Rites',
      militaryCult: 'Mithraic Mysteries',
      syncreticPrefix: 'Romano',
      diasporaFaiths: ['Cult of Isis & Serapis', 'Judean Synagogue Community', 'Bacchic Mysteries'],
      conqueredSubstrates: ['celtic', 'greek', 'egyptian']
    },
    buildingModifiers: {
      public_baths: 1.35,
      aqueduct_cistern: 1.35,
      basilica: 1.3,
      amphitheatre: 1.35,
      barracks: 1.15
    },
    buildingOverrides: {},
    disabledBuildings: [],
    regionalNames: [
      'Ostia', 'Capua', 'Verona', 'Aquileia', 'Mediolanum', 'Tarraco',
      'Narbo', 'Lugdunum', 'Brundisium', 'Puteoli', 'Ravenna', 'Ariminum',
      'Sirmium', 'Salona', 'Arelate', 'Emerita'
    ],
    signatureExports: ['Glassware', 'Red-Slip Pottery', 'Olive Oil', 'Wine']
  });

  // 2. GREEK / HELLENISTIC (Polis)
  CityGen.registerCulture({
    id: 'greek',
    name: 'Greek / Hellenistic (Polis)',
    shortName: 'Greek',
    order: 2,
    eras: ['classical'],
    description:
      'Hippodamian street blocks adapting to coastal ridges, crowned by a fortified Acropolis, open Agora with colonnaded Stoas, Gymnasium, and stone Theatre.',
    densityMultiplier: 0.96,
    layoutStyle: {
      roadPattern: 'hippodamian_grid',
      centerLabel: 'AGORA',
      citadelLabel: 'ACROPOLIS',
      axes: ['SACRED WAY (N–S)', 'AGORA AVENUE (E–W)'],
      wallShape: 'contour_polygon'
    },
    tierLabels: {
      vicus: 'Kome (Village)',
      oppidum: 'Polichne (Small Town)',
      municipium: 'Polis (City-State)',
      civitas: 'Megale Polis (Regional City)',
      metropolis: 'Metropolis (Hellenistic Capital)'
    },
    securityTitles: {
      watch: 'Astynomoi & City Watch',
      garrison: 'Hoplite / Phalanx Garrison'
    },
    socialClassLabels: {
      patrician: 'Aristoi & Landed Citizens',
      equestrian: 'Shipowners & Metic Merchants',
      artisan: 'Craftsmen & Workshop Masters',
      plebeian: 'Smallholders, Sailors & Laborers',
      servile: 'Freedmen & Household Servants'
    },
    housingLabels: {
      elite: 'Peristyle Courtyard Houses (Oikoi)',
      dense: 'Multi-Family Urban Tenements',
      modest: 'Courtyard Cottages & Farmsteads',
      mixedUse: 'Ergasteria (Workshop-Dwellings)'
    },
    genderRoles: {
      military: 1.0,
      watch: 1.0,
      civic_leader: 1.0,
      trade: 0.92,
      household_head: 0.88,
      religious: 0.52
    },
    religion: {
      stateFaith: 'Hellenic Olympian Cult',
      folkFaith: 'Local Hero & Nymph Rites',
      militaryCult: 'Cult of Ares & Athena',
      syncreticPrefix: 'Hellenistic',
      diasporaFaiths: ['Cult of Isis & Serapis', 'Judean Synagogue Community', 'Eleusinian & Orphic Mysteries'],
      conqueredSubstrates: ['egyptian', 'persian', 'celtic']
    },
    buildingModifiers: {
      theatre: 1.6,
      school_rhetoric: 1.65,
      major_temple: 1.35,
      docks_wharf: 1.25,
      shipwright: 1.25,
      potter_kiln: 1.3,
      public_baths: 0.65
    },
    buildingOverrides: {
      forum: { name: 'Agora & Colonnaded Stoa', classicalName: 'Agora / Stoa' },
      curia: { name: 'Council House', classicalName: 'Bouleuterion' },
      basilica: { name: 'Law Court & Prytaneion', classicalName: 'Dikasterion / Prytaneion' },
      school_rhetoric: { name: 'Gymnasium & Palaestra', classicalName: 'Gymnasion' },
      public_baths: { name: 'Bathhouse & Palaestra', classicalName: 'Balaneion' },
      thermopolium: { name: 'Wine Shop & Cookstall', classicalName: 'Kapeleion' },
      inn: { name: 'Travelers Hostel', classicalName: 'Pandocheion' },
      watch_station: { name: 'Magistrate Guardhouse', classicalName: 'Archeion' },
      barracks: { name: 'Garrison Armory & Hoplite Hall', classicalName: 'Phrourion' }
    },
    disabledBuildings: ['amphitheatre'],
    regionalNames: [
      'Korinthos', 'Miletos', 'Ephesos', 'Syrakousai', 'Rhodos', 'Massalia',
      'Delos', 'Thessalonike', 'Smyrna', 'Pergamon', 'Kyrene', 'Korkyra',
      'Halikarnassos', 'Sinope', 'Chalkis', 'Taras'
    ],
    signatureExports: ['Painted Amphorae', 'Olive Oil', 'Wine', 'Worked Marble']
  });

  // 3. PERSIAN (Achaemenid / Parthian Satrapal City)
  CityGen.registerCulture({
    id: 'persian',
    name: 'Persian (Satrapal / Parthian)',
    shortName: 'Persian',
    order: 3,
    eras: ['classical'],
    description:
      'Fortified mudbrick-and-stone citadel and walled royal gardens overlooking bustling covered bazaars, caravanserais, qanat water conduits, and fire temples.',
    densityMultiplier: 0.94,
    layoutStyle: {
      roadPattern: 'citadel_bazaar_radial',
      centerLabel: 'BAZAAR',
      citadelLabel: 'ARG (CITADEL)',
      axes: ['ROYAL ROAD (N–S)', 'CARAVAN AXIS (E–W)'],
      wallShape: 'circular_or_octagonal'
    },
    tierLabels: {
      vicus: 'Deh (Oasis / Farming Village)',
      oppidum: 'Qaleh (Walled Town)',
      municipium: 'Shahr (District City)',
      civitas: 'Satrapal Seat (Regional City)',
      metropolis: 'Royal Metropolis'
    },
    securityTitles: {
      watch: 'Bazaar & Gate Watchmen',
      garrison: 'Satrapal Guard & Cavalry Garrison'
    },
    socialClassLabels: {
      patrician: 'Azatan Nobility & Satrapal Court',
      equestrian: 'Caravan Masters & Scribes',
      artisan: 'Bazaar Artisans & Carpet Weavers',
      plebeian: 'Peasants, Herders & Carters',
      servile: 'Retainers & Bonded Laborers'
    },
    housingLabels: {
      elite: 'Walled Garden Compounds (Pairidaeza)',
      dense: 'Clustered Courtyard Mudbrick Blocks',
      modest: 'Courtyard Mudbrick Dwellings',
      mixedUse: 'Bazaar Stalls & Living Lofts'
    },
    genderRoles: {
      military: 1.0,
      watch: 1.0,
      civic_leader: 0.97,
      craft_textile: 0.25,
      trade: 0.82,
      religious: 0.90,
      household_head: 0.84
    },
    religion: {
      stateFaith: 'Zoroastrian Mazdaism',
      folkFaith: 'Anahita & Sacred Flame Devotion',
      militaryCult: 'Mithraic Brotherhood',
      syncreticPrefix: 'Perso',
      diasporaFaiths: ['Mesopotamian & Levantine Cults', 'Judean Exile Community', 'Hellenic Olympian Cult'],
      conqueredSubstrates: ['egyptian', 'greek']
    },
    buildingModifiers: {
      caravanserai: 2.0,
      merchant_house: 1.5,
      weaver_tailor: 1.5,
      aqueduct_cistern: 1.45,
      public_fountain: 1.25,
      glass_jeweler: 1.4,
      inn: 1.35,
      oil_wine_press: 0.7
    },
    buildingOverrides: {
      forum: { name: 'Grand Covered Bazaar & Meydan', classicalName: 'Wazar / Meydan' },
      curia: { name: 'Satrapal Audience Hall', classicalName: 'Apadana' },
      basilica: { name: 'Chancery & Royal Treasury', classicalName: 'Ganza' },
      major_temple: { name: 'Sacred Fire Temple', classicalName: 'Atashkadeh' },
      neighborhood_shrine: { name: 'Altar Shrine', classicalName: 'Ayadana' },
      aqueduct_cistern: { name: 'Qanat Underground Canal & Cistern', classicalName: 'Kariz / Qanat' },
      public_baths: { name: 'Public Bathhouse', classicalName: 'Garmabeh' },
      caravanserai: { name: 'Fortified Caravanserai', classicalName: 'Karwansara' },
      macellum: { name: 'Spice & Textile Market', classicalName: 'Bazaar' },
      barracks: { name: 'Citadel Garrison & Stables', classicalName: 'Diz' }
    },
    disabledBuildings: ['amphitheatre', 'theatre'],
    regionalNames: [
      'Susa', 'Ecbatana', 'Pasargadae', 'Ctesiphon', 'Hecatompylos', 'Rhagae',
      'Bactra', 'Merv', 'Nisa', 'Gordium', 'Sardis', 'Arbela',
      'Zadracarta', 'Isfahan', 'Gundeshapur', 'Harmozia'
    ],
    signatureExports: ['Woven Carpets', 'Spices & Incense', 'Dyed Silk & Wool', 'Glazed Tiles']
  });

  // 4. EGYPTIAN (Late Period / Ptolemaic Nome City)
  CityGen.registerCulture({
    id: 'egyptian',
    name: 'Egyptian (Nome Capital / Ptolemaic)',
    shortName: 'Egyptian',
    order: 4,
    eras: ['classical'],
    description:
      'Monumental stone temple precincts and towering granaries linked by ceremonial processional avenues along riverbanks, surrounded by dense mudbrick quarters.',
    densityMultiplier: 1.05,
    layoutStyle: {
      roadPattern: 'river_processional_axis',
      centerLabel: 'TEMPLE PRECINCT',
      citadelLabel: 'NOMARCH PALACE',
      axes: ['PROCESSIONAL WAY (N–S)', 'RIVER QUAY AXIS (E–W)'],
      wallShape: 'rectilinear_enclosure'
    },
    tierLabels: {
      vicus: 'Dmi (River Hamlet)',
      oppidum: 'Nwt (Market Town)',
      municipium: 'Nome Town (District Center)',
      civitas: 'Nome Capital',
      metropolis: 'Royal Metropolis'
    },
    securityTitles: {
      watch: 'Medjay (Civic Police & River Patrol)',
      garrison: 'Royal Garrison & Border Archers'
    },
    socialClassLabels: {
      patrician: 'Nomarchs, High Priests & Royal Scribes',
      equestrian: 'Temple Stewards & River Merchants',
      artisan: 'Sculptors, Linen Weavers & Smiths',
      plebeian: 'Fellahin Farmers, Boatmen & Quarrymen',
      servile: 'Temple Dependents & Household Servants'
    },
    housingLabels: {
      elite: 'Walled Villa Compounds & Gardens',
      dense: 'Multi-Story Mudbrick Townhouses',
      modest: 'Flat-Roofed Mudbrick Homes',
      mixedUse: 'Workshop Courtyards'
    },
    genderRoles: {
      military: 1.0,
      watch: 1.0,
      civic_leader: 0.86,
      trade: 0.66,
      craft_textile: 0.26,
      religious: 0.45,
      household_head: 0.68
    },
    religion: {
      stateFaith: 'Egyptian State Pantheon',
      folkFaith: 'Nile & Household Bes Rites',
      militaryCult: 'Cult of Montu & Horus',
      syncreticPrefix: 'Ptolemaic',
      diasporaFaiths: ['Hellenic Olympian Cult', 'Judean Synagogue Community', 'Cult of Serapis'],
      conqueredSubstrates: ['greek', 'persian']
    },
    buildingModifiers: {
      major_temple: 1.75,
      granary: 1.8,
      necropolis: 1.6,
      weaver_tailor: 1.45,
      docks_wharf: 1.35,
      glass_jeweler: 1.35,
      public_baths: 0.55,
      oil_wine_press: 0.7
    },
    buildingOverrides: {
      forum: { name: 'Temple Forecourt & River Market', classicalName: 'Dromos / Market' },
      curia: { name: 'Nomarch Hall & Scribal Registry', classicalName: 'Per-Medjat' },
      basilica: { name: 'Royal Tax & Grain Registry', classicalName: 'Per-Hedj' },
      school_rhetoric: { name: 'House of Life (Scribal School)', classicalName: 'Per-Ankh' },
      major_temple: { name: 'Monumental Temple Complex', classicalName: 'Hut-Netjer' },
      granary: { name: 'Royal & Temple Granary Complex', classicalName: 'Shenut' },
      weaver_tailor: { name: 'Fine Linen & Papyrus Workshop', classicalName: 'Sesh-Shet' },
      watch_station: { name: 'Medjay Patrol Post', classicalName: 'Medjay Post' },
      necropolis: { name: 'West-Bank Necropolis & Embalmers', classicalName: 'Kher-Netjer' }
    },
    disabledBuildings: ['amphitheatre'],
    regionalNames: [
      'Memphis', 'Thebes', 'Alexandria', 'Heliopolis', 'Sais', 'Pelusium',
      'Syene', 'Abydos', 'Hermopolis', 'Oxyrhynchus', 'Berenike', 'Naukratis',
      'Tanis', 'Coptos', 'Edfu', 'Faiyum'
    ],
    signatureExports: ['Grain Surplus', 'Fine Linen', 'Papyrus Scrolls', 'Natron & Faience']
  });

  // 5. CELTIC / GALLIC (Iron Age / Classical Oppidum)
  CityGen.registerCulture({
    id: 'celtic',
    name: 'Celtic / Gallic (Oppidum)',
    shortName: 'Celtic',
    order: 5,
    eras: ['classical'],
    description:
      'Organic contour-hugging earth-and-timber ramparts (Murus Gallicus) enclosing spacious artisan compounds, ironworking smithies, timber halls, and sacred groves.',
    densityMultiplier: 0.62,
    layoutStyle: {
      roadPattern: 'organic_contour_oppidum',
      centerLabel: 'ASSEMBLY',
      citadelLabel: 'CHIEFTAIN HALL',
      axes: ['RIDGE TRACK (N–S)', 'GATEWAY ROAD (E–W)'],
      wallShape: 'organic_hillfort'
    },
    tierLabels: {
      vicus: 'Treb (Kinship Hamlet)',
      oppidum: 'Dunon (Hillfort Village)',
      municipium: 'Oppidum (Tribal Town)',
      civitas: 'Great Oppidum (Tribal Capital)',
      metropolis: 'Confederate Stronghold'
    },
    securityTitles: {
      watch: 'Gate Wardens & Hearth Guards',
      garrison: 'Warband Retainers & Chariot Guard'
    },
    socialClassLabels: {
      patrician: 'Chieftains, Nobles & Druids',
      equestrian: 'Traders, Bards & Master Smiths',
      artisan: 'Metalworkers, Wheelwrights & Potters',
      plebeian: 'Free Farmers, Herders & Woodsmen',
      servile: 'Clients & Thralls'
    },
    housingLabels: {
      elite: 'Timber Great Halls & Walled Enclosures',
      dense: 'Clustered Timber Longhouses',
      modest: 'Wattle-and-Daub Roundhouses',
      mixedUse: 'Artisan Yard Compounds'
    },
    genderRoles: {
      military: 0.85,
      watch: 0.88,
      civic_leader: 0.72,
      trade: 0.65,
      religious: 0.48,
      household_head: 0.66
    },
    religion: {
      stateFaith: 'Celtic Druidic Tradition',
      folkFaith: 'Sacred Spring & Ancestor Rites',
      militaryCult: 'Cult of Toutatis & Taranis',
      syncreticPrefix: 'Gallo',
      diasporaFaiths: ['Mediterranean Traders\' Shrines', 'Hellenic Olympian Cult'],
      conqueredSubstrates: ['roman', 'greek']
    },
    fortificationOverrides: {
      ashlar_curtain_wall: {
        name: 'Murus Gallicus (Timber-Laced Stone Rampart)',
        description: 'Timber-framed drystone wall nailed with iron spikes, backed by a broad earthen bank and deep ditch.'
      },
      citadel_and_circuit: {
        name: 'Double Earth-and-Stone Ramparts & Hilltop Dun',
        description: 'Concentric Murus Gallicus ramparts following the hilltop contours around an elevated chieftain stronghold.'
      }
    },
    buildingModifiers: {
      blacksmith: 1.75,
      carpenter_mason: 1.4,
      tanner: 1.35,
      potter_kiln: 1.25,
      timber_yard: 1.5,
      butcher: 1.3,
      oil_wine_press: 0.45,
      moneychanger: 0.55
    },
    buildingOverrides: {
      forum: { name: 'Tribal Assembly & Livestock Market', classicalName: 'Oenach / Market' },
      curia: { name: 'Chieftain Great Hall', classicalName: 'Righ-Tech' },
      major_temple: { name: 'Sacred Grove & Timber Sanctuary', classicalName: 'Nemeton' },
      neighborhood_shrine: { name: 'Spring or Ancestor Shrine', classicalName: 'Nemeton' },
      blacksmith: { name: 'Master Ironworks & Enamel Smithy', classicalName: 'Gobannion' },
      carpenter_mason: { name: 'Wheelwright, Chariot & Timber Yard', classicalName: 'Saer Yard' },
      inn: { name: 'Mead Hall & Traveler Lodge', classicalName: 'Bruiden' },
      thermopolium: { name: 'Alehouse & Roast Stall', classicalName: 'Cuirm-Tech' },
      granary: { name: 'Raised Timber Granaries & Storage Pits', classicalName: 'Saball' },
      watch_station: { name: 'Gatehouse Watchpost', classicalName: 'Dun Gate' },
      barracks: { name: 'Warrior Hall & Stables', classicalName: 'Fianna Hall' }
    },
    disabledBuildings: ['amphitheatre', 'theatre', 'public_baths', 'aqueduct_cistern', 'basilica', 'school_rhetoric'],
    regionalNames: [
      'Bibracte', 'Alesia', 'Gergovia', 'Avaricum', 'Camulodunum', 'Manching',
      'Noreia', 'Heuneburg', 'Cenabum', 'Lutetia', 'Vesontio', 'Durocortorum',
      'Numantia', 'Entremont', 'Mediolanon', 'Eboracon'
    ],
    signatureExports: ['Wrought Iron & Weapons', 'Woolen Cloaks', 'Salted Pork', 'Chariots & Barrels']
  });
})(globalThis.CityGen = globalThis.CityGen || {});
