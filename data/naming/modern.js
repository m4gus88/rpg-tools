/**
 * Modern / Contemporary Cultural Naming Corpora (5 Distinct Traditions).
 * Registered onto CityGen.data.naming['modern_<cultureId>'].
 */
(function (CityGen) {
  'use strict';

  // 1. CONTEMPORARY EUROPEAN METRO
  CityGen.registerNaming('modern_european_historic', {
    settlementPrefixes: [
      'Neu', 'Saint-', 'Val', 'Mont', 'Nord', 'Süd', 'Bel', 'Grand',
      'Rhein', 'Alba', 'Kron', 'Port', 'Ville', 'Linden', 'Berg', 'San'
    ],
    settlementSuffixes: [
      'bourg', 'stadt', 'ville', 'haven', 'berg', 'bruck', 'feld', 'heim',
      'pont', 'mont', 'mar', 'dorf', 'gard', 'port', 'holm', 'lund'
    ],
    streetTypes: {
      arterial: ['Boulevard', 'Avenue', 'Ring', 'Allee'],
      secondary: ['Rue', 'Straße', 'Via', 'Street'],
      lane: ['Passage', 'Gasse', 'Walk', 'Lane']
    },
    deities: {
      civic: ['St. Stephen', 'Notre-Dame', 'St. Michael', 'St. Nicholas', 'Holy Trinity', 'St. Martin'],
      water: ['St. Nicholas', 'Harbor Chapel', 'Santa Maria', 'St. Peter'],
      craft: ['St. Joseph', 'St. Luke', 'St. Paul', 'All Saints'],
      war: ['St. George', 'Memorial Chapel', 'St. Maurice', 'Peace Chapel']
    },
    surnames: [
      'Moreau', 'Lefevre', 'Richter', 'Weber', 'Schneider', 'Conti',
      'Lombardi', 'Fontaine', 'Berger', 'Lindqvist', 'van Dijk', 'Bakker',
      'Navarro', 'Alvarez', 'Keller', 'Bauer', 'Mercier', 'Duval',
      'Kowalski', 'Novak', 'Rossi', 'Bianchi', 'Jensen', 'Sorensen'
    ],
    maleNames: [
      'Lucas', 'Matteo', 'Lukas', 'Thomas', 'Julien', 'Hugo',
      'Jonas', 'Felix', 'Marco', 'Daniel', 'David', 'Nicolas',
      'Stefan', 'Martin', 'Oliver', 'Liam', 'Henrik', 'Soren',
      'Adrian', 'Paul', 'Max', 'Filip', 'Gabriel', 'Viktor'
    ],
    femaleNames: [
      'Sofia', 'Emma', 'Clara', 'Hannah', 'Camille', 'Chloe',
      'Elena', 'Mia', 'Anna', 'Laura', 'Giulia', 'Lea',
      'Sophie', 'Marie', 'Freja', 'Astrid', 'Nina', 'Maja',
      'Lucia', 'Julia', 'Sarah', 'Eva', 'Nora', 'Amelie'
    ],
    innAdjectives: [
      'Grand', 'Central', 'Metro', 'Park', 'Royal', 'Continental',
      'Old Town', 'Harbor', 'Boutique', 'Belvedere', 'Ring', 'Plaza'
    ],
    innNouns: [
      'Hotel', 'Suites', 'Bistro', 'Brasserie', 'Lounge', 'Palace',
      'Inn', 'Residence', 'House', 'Terrace', 'Café', 'Club'
    ],
    tradeStreets: {
      office_tower: 'Financial',
      rail_station: 'Station',
      museum_library: 'Museum',
      hospital: 'Medical',
      university: 'University',
      department_arcade: 'Galleria',
      stadium_arena: 'Stadium',
      tech_industrial_park: 'Innovation'
    },
    geo: {
      river: ['River Rhine', 'River Danube', 'River Loire', 'River Elbe', 'River Arno'],
      seashore: ['North Sea', 'Mediterranean Bay', 'Baltic Sound', 'Atlantic Coast'],
      lake: ['Lake Geneva', 'Lake Como', 'Lake Zurich', 'Silver Lake'],
      mountains: ['Alpine Range', 'Pyrenean Crest', 'Carpathian Peaks'],
      hills: ['Belvedere Hills', 'Greenbelt Downs', 'Vineyard Ridge'],
      forest: ['Municipal Forest', 'Blackwood Reserve', 'Pine Park'],
      desert: ['Arid Steppe', 'Chalk Uplands', 'Dry Plateau'],
      marsh: ['Estuary Wetlands', 'Nature Reserve Marsh', 'Coastal Lagoon'],
      plains: ['Central Valley', 'River Plains', 'Greenbelt Fields']
    }
  });

  // 2. NORTH AMERICAN METRO
  CityGen.registerNaming('modern_north_american_metro', {
    settlementPrefixes: [
      'New', 'Port', 'Lake', 'Oak', 'Cedar', 'Silver', 'West', 'North',
      'Bay', 'River', 'Pine', 'Grand', 'Spring', 'Red', 'Clear', 'Harbor'
    ],
    settlementSuffixes: [
      'view', 'port', 'field', 'ton', 'ville', 'falls', 'crest', 'wood',
      'brook', 'ridge', 'point', 'haven', 'city', 'bay', 'park', 'dale'
    ],
    streetTypes: {
      arterial: ['Boulevard', 'Parkway', 'Avenue', 'Expressway'],
      secondary: ['Street', 'Drive', 'Road', 'Way'],
      lane: ['Lane', 'Court', 'Place', 'Alley']
    },
    deities: {
      civic: ['Trinity', 'Grace Community', 'First United', 'St. Patrick', 'Calvary', 'Central Fellowship'],
      water: ['Harbor Light', 'Bayview Chapel', 'St. Peter', 'Mariners\' Church'],
      craft: ['Hope Community', 'St. Joseph', 'Cornerstone', 'City Chapel'],
      war: ['Memorial Chapel', 'All Souls', 'St. Michael', 'Veterans\' Chapel']
    },
    surnames: [
      'Miller', 'Davis', 'Garcia', 'Rodriguez', 'Wilson', 'Martinez',
      'Anderson', 'Taylor', 'Thomas', 'Hernandez', 'Moore', 'Martin',
      'Jackson', 'Thompson', 'White', 'Lopez', 'Lee', 'Walker',
      'Kim', 'Patel', 'Chen', 'O\'Brien', 'Kowalski', 'Brooks'
    ],
    maleNames: [
      'James', 'Michael', 'David', 'Daniel', 'Matthew', 'Christopher',
      'Andrew', 'Joshua', 'Ryan', 'Brandon', 'Justin', 'Tyler',
      'Nathan', 'Samuel', 'Noah', 'Ethan', 'Liam', 'Marcus',
      'Carlos', 'Diego', 'Kevin', 'Eric', 'Jason', 'Jordan'
    ],
    femaleNames: [
      'Emily', 'Sarah', 'Jessica', 'Ashley', 'Hannah', 'Madison',
      'Olivia', 'Sophia', 'Maya', 'Chloe', 'Rachel', 'Lauren',
      'Megan', 'Grace', 'Natalie', 'Samantha', 'Elena', 'Maria',
      'Jasmine', 'Claire', 'Victoria', 'Taylor', 'Morgan', 'Avery'
    ],
    innAdjectives: [
      'Grand', 'Metro', 'Skyline', 'Harbor', 'Crown', 'Parkview',
      'Downtown', 'Central', 'Civic', 'Summit', 'Bayfront', 'Union'
    ],
    innNouns: [
      'Hotel', 'Suites', 'Plaza', 'Tower', 'Lounge', 'Grill',
      'Bistro', 'Roasters', 'Inn', 'Taproom', 'Commons', 'Club'
    ],
    tradeStreets: {
      office_tower: 'Commerce',
      rail_station: 'Transit',
      museum_library: 'Civic',
      hospital: 'Medical Center',
      university: 'Campus',
      department_arcade: 'Market',
      stadium_arena: 'Arena',
      tech_industrial_park: 'Tech Parkway'
    },
    geo: {
      river: ['Columbia River', 'Hudson River', 'Potomac River', 'Willamette River', 'Charles River'],
      seashore: ['Pacific Bay', 'Atlantic Sound', 'Chesapeake Bay', 'Harbor Narrows'],
      lake: ['Lake Washington', 'Silver Lake', 'Mirror Lake', 'Pine Lake'],
      mountains: ['Cascade Peaks', 'Blue Ridge', 'Sierra Crest', 'Rocky Foothills'],
      hills: ['Beacon Heights', 'Cedar Hills', 'Signal Bluff', 'Oak Ridge'],
      forest: ['Redwood Reserve', 'State Forest', 'Pine Woods', 'Greenbelt Park'],
      desert: ['Red Mesa', 'Mojave Flats', 'High Desert Scrub'],
      marsh: ['Tidal Wetlands', 'Bayou Preserve', 'Estuary Marsh'],
      plains: ['Heartland Valley', 'Central Plains', 'River Basin']
    }
  });

  // 3. EAST ASIAN MEGACITY
  CityGen.registerNaming('modern_east_asian_megacity', {
    settlementPrefixes: [
      'Shin', 'Minato', 'Taka', 'Naga', 'Matsu', 'Yoko', 'Hiro', 'Fuku',
      'Kana', 'Saka', 'Hako', 'Kobe', 'Shizu', 'Mori', 'Oda', 'Kawa'
    ],
    settlementSuffixes: [
      'hama', 'saki', 'bashi', 'machi', 'tsu', 'kawa', 'oka', 'shima',
      'gata', 'zawa', 'moto', 'yama', 'guchi', 'ura', 'minato', 'dai'
    ],
    streetTypes: {
      arterial: ['Dori', 'Odori', 'Expressway'],
      secondary: ['Machi', 'Cho', 'Street'],
      lane: ['Yokocho', 'Roji', 'Walk']
    },
    deities: {
      civic: ['Meiji Shrine', 'Hachiman', 'Kannon Temple', 'Tenjin', 'Inari Shrine', 'Senso-ji'],
      water: ['Sumiyoshi', 'Benzaiten', 'Minato Shrine', 'Bay Temple'],
      craft: ['Kanda Myojin', 'Inari', 'Ebisu Shrine', 'Daikoku'],
      war: ['Atago Shrine', 'Hachiman', 'Peace Memorial', 'Hill Temple']
    },
    surnames: [
      'Sato', 'Suzuki', 'Takahashi', 'Tanaka', 'Watanabe', 'Ito',
      'Yamamoto', 'Nakamura', 'Kobayashi', 'Kato', 'Yoshida', 'Yamada',
      'Kim', 'Park', 'Lee', 'Choi', 'Chen', 'Lin',
      'Wang', 'Zhang', 'Sasaki', 'Inoue', 'Hayashi', 'Mori'
    ],
    maleNames: [
      'Haruto', 'Ren', 'Yuto', 'Sota', 'Kaito', 'Kenji',
      'Daiki', 'Takumi', 'Riku', 'Shota', 'Min-jun', 'Seo-jun',
      'Ji-hoon', 'Wei', 'Jun', 'Hao', 'Akira', 'Taro',
      'Koji', 'Naoki', 'Yuki', 'Ryota', 'Shin', 'Tatsuya'
    ],
    femaleNames: [
      'Yui', 'Aoi', 'Hina', 'Sakura', 'Mei', 'Rin',
      'Hana', 'Mio', 'Yuna', 'Saki', 'Seo-yeon', 'Ji-woo',
      'Ha-eun', 'Mei-ling', 'Lin', 'Jing', 'Natsuki', 'Haruka',
      'Kana', 'Ayaka', 'Emi', 'Mika', 'Rina', 'Akane'
    ],
    innAdjectives: [
      'Grand', 'Metro', 'Sky', 'Harbor', 'Central', 'Sakura',
      'Imperial', 'Bayview', 'Ginza', 'Neon', 'Tower', 'Station'
    ],
    innNouns: [
      'Hotel', 'Tower', 'Plaza', 'Café', 'Izakaya', 'Lounge',
      'Arcade', 'Suites', 'Hall', 'Terrace', 'Bistro', 'Club'
    ],
    tradeStreets: {
      office_tower: 'Marunouchi',
      rail_station: 'Ekimae',
      museum_library: 'Bunka-dori',
      hospital: 'Iryo-dori',
      university: 'Daigaku-dori',
      department_arcade: 'Ginza',
      stadium_arena: 'Dome-dori',
      tech_industrial_park: 'Techno-Park'
    },
    geo: {
      river: ['Sumida River', 'Han River', 'Yodo River', 'Tama River', 'Tamsui River'],
      seashore: ['Tokyo Bay', 'Inland Sea', 'Korea Strait', 'Pacific Bay'],
      lake: ['Lake Biwa', 'Lake Ashi', 'Sun Moon Lake', 'Blue Lake'],
      mountains: ['Mount Fuji Ridge', 'Namsan Peaks', 'Alps Range', 'Mount Rokko'],
      hills: ['Yamanote Heights', 'Harbor Bluff', 'Pine Terrace'],
      forest: ['Cedar Reserve', 'Bamboo Park', 'Highland Woods'],
      desert: ['Volcanic Flats', 'Coastal Dunes', 'Gravel Steppe'],
      marsh: ['Bay Wetlands', 'Estuary Park', 'Delta Reeds'],
      plains: ['Kanto Plain', 'River Basin', 'Coastal Flats']
    }
  });

  // 4. MIDDLE EASTERN / GULF HUB
  CityGen.registerNaming('modern_middle_eastern_gulf', {
    settlementPrefixes: [
      'Al-', 'Madinat ', 'Port ', 'Ras ', 'Dar ', 'Qasr ', 'Bahr ', 'Noor ',
      'Shams ', 'Zayd ', 'Jabal ', 'Wadi ', 'Mina ', 'Safa ', 'Riyad ', 'Diyar '
    ],
    settlementSuffixes: [
      'Bahr', 'Noor', 'Salam', 'Hamra', 'Khor', 'Mina', 'Sharq', 'Gharb',
      'Bay', 'Oasis', 'Manar', 'Majd', 'Qamar', 'Waha', 'Fajr', 'Safa'
    ],
    streetTypes: {
      arterial: ['Corniche', 'Boulevard', 'Highway', 'Avenue'],
      secondary: ['Street', 'Road', 'Way'],
      lane: ['Lane', 'Souq Walk', 'Passage']
    },
    deities: {
      civic: ['Al-Noor', 'Al-Salam', 'Grand State', 'Al-Fatah', 'Al-Rahma', 'Al-Azhar'],
      water: ['Corniche', 'Al-Bahr', 'Marina', 'Mina'],
      craft: ['Old Souq', 'Al-Razzaq', 'Al-Hikma', 'Al-Quds'],
      war: ['Al-Fajr', 'Martyrs\'', 'Al-Nasr', 'National']
    },
    surnames: [
      'Al-Mansoor', 'Al-Hashimi', 'Al-Harbi', 'Al-Ghamdi', 'Al-Qahtani', 'Al-Zahrani',
      'Haddad', 'Khoury', 'Nassar', 'Farouk', 'Saleh', 'Ibrahim',
      'Hassan', 'Mansour', 'Karim', 'Darwish', 'Qureshi', 'Rahman',
      'Al-Nuaimi', 'Al-Suwaidi', 'Al-Kuwari', 'Bishara', 'El-Sayed', 'Tawfik'
    ],
    maleNames: [
      'Omar', 'Tariq', 'Khalid', 'Yusuf', 'Zayd', 'Karim',
      'Sami', 'Rami', 'Faisal', 'Nasser', 'Hassan', 'Ali',
      'Ibrahim', 'Ahmad', 'Mustafa', 'Bilal', 'Adam', 'Rashid',
      'Majid', 'Hamza', 'Walid', 'Samir', 'Nabil', 'Tarek'
    ],
    femaleNames: [
      'Layla', 'Nadia', 'Amina', 'Yasmin', 'Sara', 'Mariam',
      'Farah', 'Huda', 'Salma', 'Zainab', 'Rania', 'Dina',
      'Lina', 'Noor', 'Maya', 'Samira', 'Fatima', 'Hana',
      'Aisha', 'Reem', 'Mona', 'Soraya', 'Jana', 'Amira'
    ],
    innAdjectives: [
      'Grand', 'Royal', 'Corniche', 'Pearl', 'Oasis', 'Mirage',
      'Emerald', 'Marina', 'Golden', 'Palm', 'Skyline', 'Crescent'
    ],
    innNouns: [
      'Palace Hotel', 'Towers', 'Resort', 'Lounge', 'Majlis Café', 'Suites',
      'Plaza', 'Bistro', 'Residences', 'Terrace', 'Club', 'Marina'
    ],
    tradeStreets: {
      office_tower: 'Financial',
      rail_station: 'Metro',
      museum_library: 'Heritage',
      hospital: 'Medical City',
      university: 'Education',
      department_arcade: 'Mall',
      stadium_arena: 'Sports City',
      docks_wharf: 'Port'
    },
    geo: {
      river: ['Wadi Al-Bahr', 'Euphrates Reach', 'Nile Channel', 'Orontes River'],
      seashore: ['Arabian Gulf', 'Red Sea Coast', 'Levantine Bay', 'Emerald Corniche'],
      lake: ['Oasis Lake', 'Wadi Reservoir', 'Salt Lagoon'],
      mountains: ['Hajar Peaks', 'Atlas Ridge', 'Mount Lebanon', 'Hijaz Escarpment'],
      hills: ['Citadel Heights', 'Sandstone Ridge', 'Desert Bluff'],
      forest: ['Date-Palm Oasis', 'Cedar Reserve', 'Highland Pines'],
      desert: ['Red Sands', 'Great Erg', 'Sunlit Steppe', 'Al-Nafud Sands'],
      marsh: ['Coastal Mangroves', 'Salt Flats', 'Delta Reeds'],
      plains: ['Coastal Plain', 'Oasis Valley', 'Steppe Flats']
    }
  });

  // 5. LATIN AMERICAN METROPOLIS
  CityGen.registerNaming('modern_latin_american_metro', {
    settlementPrefixes: [
      'San ', 'Santa ', 'Puerto ', 'Villa ', 'Ciudad ', 'Monte ', 'Valle ', 'Río ',
      'Nueva ', 'Costa ', 'Campo ', 'Vista ', 'Mar ', 'Punta ', 'Cerro ', 'Bella '
    ],
    settlementSuffixes: [
      'Clara', 'Cruz', 'Real', 'Mar', 'Verde', 'Sol', 'Alegre', 'Rica',
      'Alta', 'Vista', 'Paz', 'Esperanza', 'Blanca', 'Dorado', 'Sur', 'Norte'
    ],
    streetTypes: {
      arterial: ['Avenida', 'Paseo', 'Bulevar', 'Calzada'],
      secondary: ['Calle', 'Carrera', 'Jirón'],
      lane: ['Pasaje', 'Callejón', 'Andador']
    },
    deities: {
      civic: ['Nuestra Señora', 'San Marcos', 'Santa Rosa', 'San José', 'La Merced', 'Catedral Metropolitana'],
      water: ['Virgen del Carmen', 'San Pedro', 'Estrella del Mar', 'San Nicolás'],
      craft: ['San Isidro', 'San Francisco', 'Santo Domingo', 'San Judas'],
      war: ['San Miguel', 'San Jorge', 'Capilla de la Paz', 'San Sebastián']
    },
    surnames: [
      'Hernández', 'García', 'Martínez', 'López', 'González', 'Rodríguez',
      'Pérez', 'Sánchez', 'Ramírez', 'Torres', 'Flores', 'Rivera',
      'Gómez', 'Díaz', 'Reyes', 'Morales', 'Cruz', 'Ortiz',
      'Silva', 'Santos', 'Oliveira', 'Costa', 'Mendoza', 'Castillo'
    ],
    maleNames: [
      'Mateo', 'Santiago', 'Sebastián', 'Alejandro', 'Diego', 'Daniel',
      'Lucas', 'Gabriel', 'Nicolás', 'Martín', 'Andrés', 'Carlos',
      'Javier', 'Miguel', 'Rafael', 'Fernando', 'Luis', 'Eduardo',
      'Ricardo', 'Emilio', 'Joaquín', 'Tomás', 'Thiago', 'Bruno'
    ],
    femaleNames: [
      'Sofía', 'Valentina', 'Isabella', 'Camila', 'Valeria', 'Lucía',
      'Mariana', 'Gabriela', 'Elena', 'Paula', 'Daniela', 'Natalia',
      'Andrea', 'Carmen', 'Beatriz', 'Clara', 'Fernanda', 'Julieta',
      'Carolina', 'Victoria', 'Alejandra', 'Regina', 'Renata', 'Ana'
    ],
    innAdjectives: [
      'Gran', 'Real', 'Mirador', 'Plaza', 'Sol', 'Mar',
      'Central', 'Reforma', 'Dorado', 'Pacífico', 'Colonial', 'Metropolitano'
    ],
    innNouns: [
      'Hotel', 'Suites', 'Café', 'Bistró', 'Cantina', 'Terraza',
      'Palacio', 'Plaza', 'Club', 'Lounge', 'Parador', 'Residencia'
    ],
    tradeStreets: {
      office_tower: 'Reforma',
      rail_station: 'Estación',
      museum_library: 'Cultura',
      hospital: 'Salud',
      university: 'Universidad',
      department_arcade: 'Galerías',
      stadium_arena: 'Estadio',
      docks_wharf: 'Malecón'
    },
    geo: {
      river: ['Río Grande', 'Río de la Plata', 'Río Magdalena', 'Río Paraná', 'Río Bravo'],
      seashore: ['Bahía Azul', 'Costa Dorada', 'Golfo del Sol', 'Mar Caribe'],
      lake: ['Lago Esmeralda', 'Laguna Verde', 'Lago de Plata', 'Lago Chapala'],
      mountains: ['Sierra Madre', 'Cordillera Alta', 'Cumbre Blanca', 'Andes Crest'],
      hills: ['Cerro Mirador', 'Loma Verde', 'Monte Alegre'],
      forest: ['Bosque Nacional', 'Selva Alta', 'Pinar Verde'],
      desert: ['Desierto Rojo', 'Altiplano Seco', 'Llanos Áridos'],
      marsh: ['Humedales del Delta', 'Manglares del Sur', 'Estero Verde'],
      plains: ['Pampa Central', 'Valle Fértil', 'Llanos del Río']
    }
  });
})(globalThis.CityGen = globalThis.CityGen || {});
