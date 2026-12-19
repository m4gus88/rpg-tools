/**
 * Headless Layer 4.5 Simulation: Factions, Guilds, Cults, Political Blocs & Underworld Gangs.
 * Zero DOM dependencies. Deterministic via CityGen.core.createRNG.
 *
 * Generates era- and culture-appropriate organizations scaled to settlement size,
 * anchored to real Headquarters buildings, led by real Notable Citizens, populated
 * with real member NPCs, and woven together with inter-faction alliances & rivalries.
 */
(function (CityGen) {
  'use strict';

  const TYPE_LABELS = {
    political: 'Political Bloc',
    guild: 'Trade / Craft Guild',
    religious: 'Religious Order / Cult',
    military: 'Watch / Military Order',
    underworld: 'Underworld Gang'
  };

  function getCulturalPoliticalSpecs(cultureId) {
    const map = {
      roman: [
        { name: 'Decurion Traditionalists', agenda: 'Preserve patrician Senate privileges, ancient rites, and strict tax farming.', secret: 'Quietly buying up indebted plebeian tenements along the outer wall.' },
        { name: 'Equites & Trade Reformers', agenda: 'Expand harbor warehousing, lower customs tolls, and widen magistrate eligibility.', secret: 'Funding populist pamphlets blaming the Traditionalists for rising bread prices.' }
      ],
      greek: [
        { name: 'Aristoi Landholders', agenda: 'Defend landed citizen voting rights and curb foreign metic influence in the Agora.', secret: 'Maintaining back-channel correspondence with an oligarchic rival polis.' },
        { name: 'Maritime Assembly Bloc', agenda: 'Fund the fleet, court overseas emporoi, and open civic offices to wealthy shipowners.', secret: 'Skimming a quiet percentage from public theatre and shipyard contracts.' }
      ],
      persian: [
        { name: 'Satrapal Court Circle', agenda: 'Enforce royal road tolls, palace tribute quotas, and citadel garrisons.', secret: 'Hiding an embarrassing tax shortfall from imperial inspectors.' },
        { name: 'Grand Bazaar Factors', agenda: 'Protect caravan monopolies, qanat water rights, and guild autonomy.', secret: 'Bribing royal couriers for advance notice of tariff changes.' }
      ],
      egyptian: [
        { name: 'Nomarch\'s Scribal Court', agenda: 'Centralize royal grain registries, river tolls, and tax assessments.', secret: 'Altering flood-level survey records to conceal grain diversion.' },
        { name: 'Temple Stewards\' Bloc', agenda: 'Defend sacred land exemptions, temple granaries, and traditional priesthood authority.', secret: 'Using temple barges to move untaxed luxury linen downriver.' }
      ],
      celtic: [
        { name: 'Chieftain\'s Hearth-Council', agenda: 'Hold tribal oaths, maintain the Murus Gallicus ramparts, and levy warband tribute.', secret: 'Split internally over whether to trade with or raid southern neighbors.' },
        { name: 'Young Nobles & Traders', agenda: 'Expand amber, iron, and wine trade routes and challenge elder monopolies.', secret: 'Hosting foreign envoys in secret outside the main oppidum ramparts.' }
      ],
      feudal_west: [
        { name: 'Castellan\'s Baronial Court', agenda: 'Enforce feudal tolls, knight-service levies, and noble jurisdiction over the borough.', secret: 'Quietly plotting to revoke the city\'s royal charter rights next tax season.' },
        { name: 'Burghers\' Guild Council', agenda: 'Defend free-city charter privileges, lower bridge pontage, and curb noble interference.', secret: 'Pooling silver in a secret chest to buy a direct charter renewal from the Crown.' }
      ],
      byzantine: [
        { name: 'Dynatoi Landed Houses', agenda: 'Preserve noble estates, thematic command appointments, and imperial court patronage.', secret: 'Quietly absorbing smallholders\' vineyards in violation of imperial land law.' },
        { name: 'Guilds of the Eparch', agenda: 'Protect silk-weaving monopolies, maritime customs privileges, and regulated market prices.', secret: 'Leaking customs ledgers to rival foreign merchants in exchange for gold hyperpyra.' }
      ],
      islamic_caliphate: [
        { name: 'Qasbah Court & Jurists', agenda: 'Uphold Sharia courts, waqf charitable endowments, and caliphal customs revenues.', secret: 'Concealing a succession dispute inside the Emir\'s inner household.' },
        { name: 'Grand Suq Merchant Syndics', agenda: 'Expand overland caravan routes, credit letters (suftaja), and artisan guild self-rule.', secret: 'Operating an unlicensed silver-exchange syndicate behind the spice caravanserai.' }
      ],
      norse_north: [
        { name: 'Jarl\'s Hird & Thing-Elders', agenda: 'Uphold Thing law, levy ship-duty (leidang), and guard fjord tollways.', secret: 'Quietly settling a blood-feud payout to avoid an open clash at the next Thing.' },
        { name: 'Kaupang Sea-Merchants', agenda: 'Open northern amber, fur, and silver voyages and expand winter dockyards.', secret: 'Trading prohibited iron blades to coastal raiders in unmarked casks.' }
      ],
      eastern_frontier: [
        { name: 'Boyar Duma & Prince\'s Druzhina', agenda: 'Hold Kremlin walls, tribute fur quotas, and river-port tolls.', secret: 'Quietly negotiating with rival steppe envoys to secure border trade.' },
        { name: 'Veche Merchants\' Hundred', agenda: 'Defend popular assembly rights, wax-and-fur trade contracts, and river freedoms.', secret: 'Stockpiling grain and silver in monastery cellars ahead of a feared winter siege.' }
      ],
      renaissance_europe: [
        { name: 'Court Royalists & Patrician Senate', agenda: 'Maintain ducal charters, star-fort taxes, and noble patronage over the city.', secret: 'Secretly censoring seditious coffeehouse pamphlets before they reach print.' },
        { name: 'Bourse Financiers & Reformist Salon', agenda: 'Expand chartered trade monopolies, press freedom, and burgher council votes.', secret: 'Financing clandestine broadsheet presses operating behind a respectable bookshop.' }
      ],
      ottoman_imperial: [
        { name: 'Pasha\'s Divan & Janissary Aghas', agenda: 'Enforce imperial tax farms, garrison stipends, and bazaar price edicts.', secret: 'Quietly skimming customs dues from foreign merchant galleons at the quay.' },
        { name: 'Grand Bazaar Esnaf & Dragomans', agenda: 'Protect guild autonomy, silk-trade privileges, and Levantine diplomatic concessions.', secret: 'Passing coded commercial intelligence to rival Mediterranean maritime powers.' }
      ],
      maritime_republic: [
        { name: 'Regent Oligarchs & Company Directors', agenda: 'Guard overseas spice monopolies, admiralty convoys, and sound municipal credit.', secret: 'Quietly manipulating marine-insurance rates at the Bourse before convoy arrivals.' },
        { name: 'Orangist Militia & Independent Skippers', agenda: 'Break East-India company cartels and open colonial ports to free merchant captains.', secret: 'Funding privateer charters sailing under letters of marque.' }
      ],
      colonial_frontier: [
        { name: 'Crown Governor\'s Council & Presidio', agenda: 'Enforce Navigation Acts, royal customs duties, and coastal anti-smuggling patrols.', secret: 'Turning a blind eye to a well-connected planter\'s untaxed sugar sloops.' },
        { name: 'Free Merchants & Wharf Assembly', agenda: 'Resist crown excise stamps, expand inter-colonial trade, and elect local magistrates.', secret: 'Running a nighttime contraband cove and clandestine broadsheet press.' }
      ],
      edo_east: [
        { name: 'Castle Karo & Senior Samurai Faction', agenda: 'Preserve domain stipends, strict sumptuary decrees, and castle gate inspections.', secret: 'Deeply indebted to chonin rice brokers while publicly condemning merchant luxury.' },
        { name: 'Chonin Rice-Exchange Syndicate', agenda: 'Stabilize domain rice futures, shipping guilds, and theatre/print patronage.', secret: 'Cornering seasonal timber and rice reserves ahead of the autumn storms.' }
      ],
      victorian_british: [
        { name: 'Mill Owners & Conservative Chamber', agenda: 'Expand rail freight franchises, oppose factory-hour limits, and protect industrial tariffs.', secret: 'Quietly bribing municipal inspectors to overlook unsafe steam boilers.' },
        { name: 'Amalgamated Trade Union & Reformers', agenda: 'Win a ten-hour workday, safer mill conditions, and expanded municipal voting rights.', secret: 'Coordinating a city-wide railway and dockworkers\' sympathy strike.' }
      ],
      continental_belle_epoque: [
        { name: 'Boulevard Financiers & Ministerial Party', agenda: 'Fund grand Ringstraße developments, railway bonds, and imperial exhibitions.', secret: 'Using insider boulevard-demolition maps to buy up tenement blocks cheap.' },
        { name: 'Radical Journalists & Workers\' Syndicate', agenda: 'Abolish press censorship, expand public schools, and organize factory cooperatives.', secret: 'Printing clandestine revolutionary broadsheets in a back-street basement.' }
      ],
      american_gilded: [
        { name: 'City Hall Political Machine', agenda: 'Control municipal streetcar franchises, dock patronage, and precinct ward bosses.', secret: 'Skimming millions from inflated municipal bridge and gasworks contracts.' },
        { name: 'Reform League & Labor Knights', agenda: 'Break railroad rate monopolies, clean up ward graft, and unionize steel mills.', secret: 'Leaking stolen city-ledger copies to a crusading daily newspaper editor.' }
      ],
      imperial_eastern: [
        { name: 'Imperial Governor\'s Bureaucracy', agenda: 'Maintain garrison discipline, railway logistics, and loyalist civic order.', secret: 'Running undercover police informants inside university reading circles.' },
        { name: 'Rail Industrialists & Zemstvo Reformers', agenda: 'Modernize municipal hospitals, gas lighting, and provincial trade assemblies.', secret: 'Quietly shielding banned reformist pamphlets inside railway freight cars.' }
      ],
      meiji_modernizing: [
        { name: 'Zaibatsu & Ministry Modernizers', agenda: 'Accelerate rail lines, brick silk filatures, telegraph links, and treaty-port exports.', secret: 'Quietly buying out traditional merchant houses to consolidate steam shipping.' },
        { name: 'Freedom & People\'s Rights Movement', agenda: 'Demand constitutional assemblies, fair mill wages, and local press freedoms.', secret: 'Holding secret political debates upstairs in a popular Ginza milk hall.' }
      ],
      european_historic: [
        { name: 'Municipal Heritage & Transit Coalition', agenda: 'Expand pedestrian Old Town zones, greenbelt rail, and cultural museum funding.', secret: 'Quietly locked in a fierce rezoning fight over an ancient archaeological dig beneath a new metro stop.' },
        { name: 'Chamber of Commerce & Developers', agenda: 'Fast-track commercial towers, outer tech parks, and airport expansion.', secret: 'Lobbying behind closed doors to waive historic sightline height restrictions.' }
      ],
      north_american_metro: [
        { name: 'City Hall Pro-Growth Coalition', agenda: 'Attract corporate headquarters, stadium subsidies, and beltway expressway expansion.', secret: 'Concealing a major municipal pension shortfall while pitching a new downtown tower.' },
        { name: 'Neighborhood & Transit Advocates', agenda: 'Defend affordable housing, expand metro rail, and audit police & zoning boards.', secret: 'Coordinating investigative leaks with reporters at the city newsroom.' }
      ],
      east_asian_megacity: [
        { name: 'Metropolitan Development Consortium', agenda: 'Link bullet-rail super-hubs, high-rise residential towers, and robotics campuses.', secret: 'Quietly negotiating underground land swaps beneath an old neighborhood shrine.' },
        { name: 'Civic Preservation & Labor Union', agenda: 'Protect neighborhood machiya alleys, worker hours, and seismic safety inspections.', secret: 'Whistleblowing falsified concrete-stress reports on a waterfront tower.' }
      ],
      middle_eastern_gulf: [
        { name: 'Vision Development Authority', agenda: 'Build iconic skyline towers, free-trade port zones, and global aviation links.', secret: 'Racing to cover a liquidity crunch on an ambitious coastal reclamation project.' },
        { name: 'Old Souq & Heritage Council', agenda: 'Preserve traditional markets, local merchant leases, and maritime heritage.', secret: 'Holding quiet negotiations with rival regional shipping funds.' }
      ],
      latin_american_metro: [
        { name: 'Metropolitan Modernization Bloc', agenda: 'Expand metro transit, airport logistics, and international investment zones.', secret: 'Quietly steering highway construction bids toward connected family conglomerates.' },
        { name: 'University & Neighborhood Assembly', agenda: 'Champion public hospitals, university funding, and Centro Histórico preservation.', secret: 'Organizing a massive city-wide civic march ahead of municipal elections.' }
      ]
    };
    return map[cultureId] || map.roman;
  }

  function getCulturalGuildPrefix(cultureId) {
    const map = {
      roman: 'Collegium of',
      greek: 'Synodos of',
      persian: 'Bazaar Guild of',
      egyptian: 'House of',
      celtic: 'Brotherhood of',
      feudal_west: 'Worshipful Guild of',
      byzantine: 'Systema of',
      islamic_caliphate: 'Suq Guild of',
      norse_north: 'Fellowship of',
      eastern_frontier: 'Artel of',
      renaissance_europe: 'Chartered Company of',
      ottoman_imperial: 'Esnaf Guild of',
      maritime_republic: 'Gilde of',
      colonial_frontier: 'Company of',
      edo_east: 'Kabunakama Guild of',
      victorian_british: 'Amalgamated Union of',
      continental_belle_epoque: 'Syndicat of',
      american_gilded: 'Brotherhood of',
      imperial_eastern: 'Society of',
      meiji_modernizing: 'Association of',
      european_historic: 'Federation of',
      north_american_metro: 'Metro Union of',
      east_asian_megacity: 'Association of',
      middle_eastern_gulf: 'Chamber of',
      latin_american_metro: 'Sindicato of'
    };
    return map[cultureId] || 'Guild of';
  }

  function getCulturalMysteryCults(cultureId) {
    const map = {
      roman: ['Mysteries of Isis', 'Mithraic Circle of the Vault', 'Bacchic Thiasos'],
      greek: ['Eleusinian Devotees', 'Orphic Circle', 'Mysteries of Samothrace'],
      persian: ['Keepers of the Hidden Flame', 'Anahita Water-Bearers', 'Mithraic Initiates'],
      egyptian: ['Seekers of Thoth\'s Scroll', 'Serapis Confraternity', 'Night-Watchers of Anubis'],
      celtic: ['Circle of the Black Oak', 'Whisperers of the Spring', 'Antlered Kin'],
      feudal_west: ['Flagellant Confraternity', 'Alchemical Hermetic Circle', 'Waldensian Lay Brotherhood'],
      byzantine: ['Hesychast Hermit Circle', 'Bogomil Whisperers', 'Keepers of the Hidden Icon'],
      islamic_caliphate: ['Whirling Dervish Tariqa', 'Brethren of Purity Circle', 'Night-Watchers of the Ribat'],
      norse_north: ['Keepers of the Old Blot', 'Seidr-Weavers Circle', 'Odin\'s Raven-Kin'],
      eastern_frontier: ['Forest Old-Faith Keepers', 'Strigolniki Dissidents', 'Silent Monks of the Catacomb'],
      renaissance_europe: ['Rosicrucian Philosophical Lodge', 'Hermetic Alchemists\' Circle', 'Clandestine Libertine Salon'],
      ottoman_imperial: ['Bektashi Dervish Tekke', 'Mevlevi Whirling Circle', 'Hurufi Letter-Mystics'],
      maritime_republic: ['Collegiant Free-Thinkers', 'Spinozist Reading Circle', 'Clandestine Anabaptist Cell'],
      colonial_frontier: ['Sons of the Compass Lodge', 'Midnight Revivalists', 'Covenant of the Lantern'],
      edo_east: ['Hidden Christian (Kakure) Cell', 'Yamabushi Mountain Brotherhood', 'Floating-World Poets\' Circle'],
      victorian_british: ['Hermetic Order of the Gaslight Dawn', 'Spiritualist Séance Circle', 'Theosophical Salon'],
      continental_belle_epoque: ['Occult Martinist Lodge', 'Bohemian Absinthe Circle', 'Symbolist Esoteric Society'],
      american_gilded: ['Spiritualist Mediums\' Parlor', 'Secret Fraternal Order of the Rail', 'Midnight Revivalist Circle'],
      imperial_eastern: ['Mystic Salon of the White Dove', 'Underground Narodnik Circle', 'Esoteric Hermetic Club'],
      meiji_modernizing: ['Secret Kokkuri Spiritualists', 'Modernist Literary Circle', 'Shugendo Mountain Society'],
      european_historic: ['Old-Town Urban Explorers & Catacomb Society', 'Esoteric Heritage Lodge', 'Underground Hackerspace Collective'],
      north_american_metro: ['New-Age Esoteric Fellowship', 'Underground Hacker Collective', 'Midnight Urban-Exploration Crew'],
      east_asian_megacity: ['Hidden Shrine Preservation Society', 'Back-Alley Cyber Collective', 'Occult Urban-Legend Circle'],
      middle_eastern_gulf: ['Heritage Antiquities Circle', 'Private Desert-Star Society', 'Underground Tech Collective'],
      latin_american_metro: ['Centro Histórico Mystery Circle', 'Underground Radio Collective', 'Esoteric Folk-Saint Society']
    };
    return map[cultureId] || map.roman;
  }

  function getCulturalGangNames(cultureId, hasWater) {
    if (hasWater) {
      const coastal = {
        roman: ['The Portus River-Rats', 'Black-Amphora Smugglers', 'Subura Knives'],
        greek: ['The Harbor-Chain Crew', 'Wine-Dark Smugglers', 'Dockside Cutpurses'],
        persian: ['The Night-Caravan Ring', 'Quay-Shadow Syndicate', 'Red-Lantern Touts'],
        egyptian: ['The Reed-Marsh Smugglers', 'West-Bank Tomb-Runners', 'Nile-Barge Bandits'],
        celtic: ['The Weir-Runners', 'Iron-Knife Kin', 'Fog-Bank Raiders'],
        feudal_west: ['The Quayside Cutpurses', 'Black-Barge Smugglers', 'Shambles Knives'],
        byzantine: ['The Chain-Tower Smugglers', 'Harbor-Ditch Crew', 'Golden-Horn Cutpurses'],
        islamic_caliphate: ['The Arsenal Wharf-Rats', 'Night-Dhow Smugglers', 'Alleyway Ayyarun'],
        norse_north: ['The Fog-Fjord Smugglers', 'Bryggja Bilge-Rats', 'Red-Oar Raiders'],
        eastern_frontier: ['The River-Ushkuiniki', 'Fur-Barge Smugglers', 'Wharfside Knives'],
        renaissance_europe: ['The Canal Bravoes', 'Velvet-Mask Smugglers', 'Admiralty Wharf-Rats'],
        ottoman_imperial: ['The Galata Night-Corsairs', 'Black-Coffee Smugglers', 'Arsenal Knives'],
        maritime_republic: ['The Polder Contraband Ring', 'Canal-Lock Cutpurses', 'East-India Pilferers'],
        colonial_frontier: ['The Rum-Cove Smugglers', 'Brethren of the Quay', 'Press-Gang Dodgers'],
        edo_east: ['The River-Barge Bakuto', 'Sumida Smugglers', 'Night-Lantern Ronin'],
        victorian_british: ['The Thames River-Pirates', 'Fog-Dock Scuttlers', 'East-End Razor Boys'],
        continental_belle_epoque: ['Les Apaches du Quai', 'Canal-Lock Burglars', 'Red-Lantern Smugglers'],
        american_gilded: ['The Waterfront Plug-Uglies', 'Pier-Side Syndicate', 'River-Barge Runners'],
        imperial_eastern: ['The Odessa Port-Wolves', 'Pristan Smugglers', 'Fog-Quay Crew'],
        meiji_modernizing: ['The Treaty-Port Smugglers', 'Hatoba Yakuza', 'Steam-Dock Gamblers'],
        european_historic: ['The Container-Port Syndicate', 'Marina Smuggling Ring', 'Old-Dock Crew'],
        north_american_metro: ['The Pier-14 Syndicate', 'Waterfront Boosters', 'Bayfront Contraband Crew'],
        east_asian_megacity: ['The Bayshore Syndicate', 'Container-Yard Yakuza', 'Neon-Harbor Crew'],
        middle_eastern_gulf: ['The Free-Zone Smugglers', 'Marina Shadow Syndicate', 'Port-Gate Brokers'],
        latin_american_metro: ['The Malecón Cartel', 'Container-Dock Syndicate', 'Bay-Shadow Crew']
      };
      return coastal[cultureId] || coastal.roman;
    }
    const inland = {
      roman: ['The Subura Cutpurses', 'Cistern-Way Forgers', 'Gate-Toll Runners'],
      greek: ['The Alley Dice-Sharks', 'Outer-Wall Burglars', 'Kerameikos Knives'],
      persian: ['The Back-Bazaar Syndicate', 'Caravan-Gate Touts', 'Saffron-Alley Cutpurses'],
      egyptian: ['The Mudbrick Shadows', 'Necropolis Plunderers', 'Granary-Wall Thieves'],
      celtic: ['The Ditch-Runners', 'Raven-Cloak Thieves', 'Hearth-Shadow Crew'],
      feudal_west: ['The Shambles Cutpurses', 'Barbican Gate-Runners', 'Crooked-Lantern Crew'],
      byzantine: ['The Cistern-Vault Thieves', 'Mese Pickpockets', 'Old-Wall Smugglers'],
      islamic_caliphate: ['The Back-Suq Ayyarun', 'Caravan-Gate Runners', 'Saffron-Alley Thieves'],
      norse_north: ['The Timber-Yard Thieves', 'Night-Mead Crew', 'Ditch-Walkers'],
      eastern_frontier: ['The Posad Cutpurses', 'Zarechye Night-Crew', 'Cellar-Runners'],
      renaissance_europe: ['The Glacis Highwaymen', 'Black-Ink Counterfeiters', 'Court-of-Miracles Crew'],
      ottoman_imperial: ['The Back-Han Cutpurses', 'Bazaar-Roof Thieves', 'Night-Subasi Runners'],
      maritime_republic: ['The Alley Coin-Clippers', 'Weigh-House Burglars', 'Back-Canal Pickpockets'],
      colonial_frontier: ['The Turnpike Highwaymen', 'Excise-Evaders\' Crew', 'Dock-Alley Cutpurses'],
      edo_east: ['The Yokocho Gamblers (Bakuto)', 'Back-Alley Tekiya', 'Midnight Kabukimono'],
      victorian_british: ['The Soot-Lane Peaky Boys', 'Rail-Yard Burglars', 'Gaslight Pickpockets'],
      continental_belle_epoque: ['Les Apaches des Faubourgs', 'Boulevard Safe-Crackers', 'Black-Cap Crew'],
      american_gilded: ['The Five-Points Gang', 'Railroad Boxcar Crew', 'Saloon-Alley Syndicate'],
      imperial_eastern: ['The Vokzal Pickpockets', 'Khitovka Night-Crew', 'Coal-Yard Thieves'],
      meiji_modernizing: ['The Shitamachi Bakuto', 'Rail-Yard Tekiya', 'Back-Roji Syndicate'],
      european_historic: ['The Ring-Road Crew', 'Metro Heist Syndicate', 'Night-Club Fixers'],
      north_american_metro: ['The Beltway Chop-Shop Ring', 'Downtown Cyber-Fixers', 'Eastside Syndicate'],
      east_asian_megacity: ['The Shinjuku Shadow-Syndicate', 'Back-Arcade Crew', 'Neon-District Fixers'],
      middle_eastern_gulf: ['The Highway Contraband Ring', 'Back-Souq Brokers', 'Night-Logistics Crew'],
      latin_american_metro: ['The Autopista Syndicate', 'Barrio Alto Crew', 'Downtown Fixers']
    };
    return inland[cultureId] || inland.roman;
  }

  /**
   * Generate Factions, Guilds, Cults, Political Blocs, and Underworld Gangs.
   */
  function generateFactions(params) {
    const manifest = params.manifest;
    const layout = params.layout;
    const region = params.region;
    const buildingData = params.buildingData;
    const populationData = params.populationData;

    const eraId = manifest.meta.eraId;
    const cultureId = manifest.meta.cultureId || 'roman';
    const pop = manifest.summary.population;
    const tSet = new Set(manifest.meta.terrainFeatures || []);
    const hasWater = tSet.has('seashore') || tSet.has('island') || tSet.has('river');

    const rng = CityGen.core
      .createRNG(manifest.meta.seed)
      .fork(`factions:${eraId}:${cultureId}:${manifest.meta.settlementAge}`);

    const buildings = (buildingData && buildingData.buildings) || [];
    const notables = (populationData && populationData.notables) || [];
    const people = (populationData && populationData.people) || [];

    const neighborName =
      region && region.neighbors && region.neighbors.length > 0
        ? region.neighbors[0].name
        : 'neighboring settlements';
    const topExport =
      region && region.exports && region.exports.length > 0
        ? region.exports[0].good
        : 'local wares';

    const factions = [];
    const factionsById = new Map();
    const factionIdsByBuilding = new Map();
    const factionIdsByPerson = new Map();

    // Ensure every hydrated person has a factionIds array ready
    for (const p of people) {
      if (!Array.isArray(p.factionIds)) p.factionIds = [];
    }

    function registerFaction(spec) {
      const f = Object.assign(
        {
          id: `fac-${factions.length}`,
          typeLabel: TYPE_LABELS[spec.type] || spec.type,
          memberIds: [],
          affiliatedBuildingIds: [],
          relations: [],
          originEra: eraId,
          status: 'active'
        },
        spec
      );

      // Deduplicate building and member links & back-annotate buildings + people
      if (f.hqBuildingId) f.affiliatedBuildingIds.unshift(f.hqBuildingId);
      if (f.leaderId) f.memberIds.unshift(f.leaderId);
      f.affiliatedBuildingIds = Array.from(new Set(f.affiliatedBuildingIds.filter(Boolean)));
      f.memberIds = Array.from(new Set(f.memberIds.filter(Boolean)));

      for (const bid of f.affiliatedBuildingIds) {
        if (!factionIdsByBuilding.has(bid)) factionIdsByBuilding.set(bid, []);
        factionIdsByBuilding.get(bid).push(f.id);
      }
      for (const pid of f.memberIds) {
        if (!factionIdsByPerson.has(pid)) factionIdsByPerson.set(pid, []);
        factionIdsByPerson.get(pid).push(f.id);
        const person = populationData && populationData.peopleById.get(pid);
        if (person) {
          if (!Array.isArray(person.factionIds)) person.factionIds = [];
          if (!person.factionIds.includes(f.id)) person.factionIds.push(f.id);
        }
      }

      factions.push(f);
      factionsById.set(f.id, f);
      return f;
    }

    function collectMembersFromBuildings(blds, maxCount, excludeId) {
      const ids = [];
      for (const b of blds) {
        if (ids.length >= maxCount) break;
        const occ = populationData ? populationData.getBuildingOccupants(b.id) : { staff: [], residents: [] };
        for (const p of occ.staff.concat(occ.residents)) {
          if (ids.length >= maxCount) break;
          if (p.id !== excludeId && p.lifeStage !== 'Child' && !ids.includes(p.id)) {
            ids.push(p.id);
          }
        }
      }
      return ids;
    }

    // 1. POLITICAL BLOCS (1 for towns >= 600, 2 rival blocs for cities >= 2,500)
    const polSpecs = getCulturalPoliticalSpecs(cultureId);
    const civicBlds = buildings.filter((b) => ['curia', 'basilica', 'domus'].includes(b.typeId));
    if (pop >= 600 && civicBlds.length > 0) {
      const hq1 = civicBlds[0];
      const civicLeader =
        notables.find((n) => n.workplaceBuildingId === hq1.id) ||
        notables.find((n) => n.socialClassId === 'patrician') ||
        notables[0];
      const members1 = civicLeader ? [civicLeader.id] : [];
      members1.push(...collectMembersFromBuildings(civicBlds.slice(0, 4), 6, civicLeader && civicLeader.id));

      registerFaction({
        name: polSpecs[0].name,
        type: 'political',
        influence: pop >= 4000 ? 'Dominant' : 'Strong',
        hqBuildingId: hq1.id,
        hqBuildingName: hq1.name,
        turfDistrictId: hq1.districtId,
        turfDistrictName: hq1.districtName,
        leaderId: civicLeader ? civicLeader.id : null,
        leaderName: civicLeader ? civicLeader.name : 'Council Elders',
        memberIds: members1,
        affiliatedBuildingIds: civicBlds.slice(0, 4).map((b) => b.id),
        agenda: polSpecs[0].agenda,
        secret: polSpecs[0].secret
      });

      if (pop >= 2500 && polSpecs[1]) {
        const tradeBlds = buildings.filter((b) => ['merchant_house', 'moneychanger', 'macellum', 'basilica'].includes(b.typeId));
        const hq2 = tradeBlds[0] || civicBlds[Math.min(1, civicBlds.length - 1)];
        const leader2 =
          notables.find((n) => n.id !== (civicLeader && civicLeader.id) && (n.socialClassId === 'equestrian' || n.socialClassId === 'patrician')) ||
          notables[Math.min(1, notables.length - 1)];
        const members2 = leader2 ? [leader2.id] : [];
        members2.push(...collectMembersFromBuildings(tradeBlds.slice(0, 4), 6, leader2 && leader2.id));

        registerFaction({
          name: polSpecs[1].name,
          type: 'political',
          influence: 'Strong',
          hqBuildingId: hq2.id,
          hqBuildingName: hq2.name,
          turfDistrictId: hq2.districtId,
          turfDistrictName: hq2.districtName,
          leaderId: leader2 ? leader2.id : null,
          leaderName: leader2 ? leader2.name : 'Leading Factors',
          memberIds: members2,
          affiliatedBuildingIds: [hq2.id].concat(tradeBlds.slice(0, 4).map((b) => b.id)),
          agenda: polSpecs[1].agenda,
          secret: polSpecs[1].secret
        });
      }
    }

    // 2. CRAFT & TRADE GUILDS (1–3 based on actual city industries!)
    const guildPrefix = getCulturalGuildPrefix(cultureId);
    const guildCandidates = [
      {
        title: `${guildPrefix} Shipwrights & Mariners`,
        typeIds: ['docks_wharf', 'shipwright', 'fishmonger', 'lighthouse'],
        agenda: `Secure harbor berths, dredge quays, and protect ${topExport} shipping lanes toward ${neighborName}.`,
        secret: 'Quietly enforcing an unofficial dockworker boycott against rival foreign vessels.'
      },
      {
        title: `${guildPrefix} Engineers, Tech Workers & Manufacturers`,
        typeIds: ['blacksmith', 'armorer_fletcher', 'gunsmith_foundry', 'steam_factory', 'tech_industrial_park', 'gasworks_power', 'carpenter_mason', 'quarry_mine', 'timber_yard'],
        agenda: 'Guarantee steady infrastructure, power grid, industrial wages, and public-works contracts.',
        secret: 'Withholding critical supply-chain components ahead of a heated municipal contract vote.'
      },
      {
        title: `${guildPrefix} Transit, Media, Telecom & Civic Workers`,
        typeIds: ['rail_station', 'airport_heliport', 'printing_house', 'telegraph_post', 'museum_library', 'university', 'school_rhetoric', 'coffeehouse'],
        agenda: 'Protect press independence, transit schedules, public institutions, and urban reform.',
        secret: 'Leaking sensitive municipal transit and redevelopment documents to investigative journalists.'
      },
      {
        title: `${guildPrefix} Weavers, Fullers & Potters`,
        typeIds: ['weaver_tailor', 'fuller_dyer', 'potter_kiln', 'tanner'],
        agenda: 'Control guild apprenticeships, dye imports, and river-water access for workshops.',
        secret: 'Dumping harsh fuller vats upstream of rival workshops under cover of darkness.'
      },
      {
        title: `${guildPrefix} Bakers, Vintners & Caravans`,
        typeIds: ['bakery', 'oil_wine_press', 'granary', 'caravanserai', 'inn'],
        agenda: `Stabilize grain prices, tavern licenses, and overland trade links with ${neighborName}.`,
        secret: 'Mixing cheaper imported grain into public loaves while pocketing the difference.'
      }
    ];

    const maxGuilds = pop < 900 ? 1 : pop < 4500 ? 2 : 3;
    const scoredGuilds = guildCandidates
      .map((gc) => {
        const blds = buildings.filter((b) => gc.typeIds.includes(b.typeId));
        return { gc, blds, count: blds.length };
      })
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count);

    for (let i = 0; i < Math.min(maxGuilds, scoredGuilds.length); i++) {
      const { gc, blds } = scoredGuilds[i];
      const hq = blds[0];
      const leader =
        notables.find((n) => blds.some((b) => b.id === n.workplaceBuildingId)) ||
        (populationData ? populationData.getBuildingOccupants(hq.id).staff[0] : null);
      const members = leader ? [leader.id] : [];
      members.push(...collectMembersFromBuildings(blds.slice(0, 6), 7, leader && leader.id));

      registerFaction({
        name: gc.title,
        type: 'guild',
        influence: i === 0 ? 'Strong' : 'Moderate',
        hqBuildingId: hq.id,
        hqBuildingName: hq.name,
        turfDistrictId: hq.districtId,
        turfDistrictName: hq.districtName,
        leaderId: leader ? leader.id : null,
        leaderName: leader ? leader.name : 'Guild Master',
        memberIds: members,
        affiliatedBuildingIds: blds.slice(0, 10).map((b) => b.id),
        agenda: gc.agenda,
        secret: gc.secret
      });
    }

    // 3. RELIGIOUS PRIESTHOOD / DIOCESE / ORDER & OPTIONAL MYSTERY CULT
    const temples = buildings.filter((b) => b.typeId === 'major_temple' || b.typeId === 'monastery' || b.typeId === 'neighborhood_shrine');
    if (temples.length > 0) {
      const mainTemple = temples.find((b) => b.typeId === 'major_temple') || temples.find((b) => b.typeId === 'monastery') || temples[0];
      const deityPart = mainTemple.name.replace(/^(Temple|Fire Temple|Sacred Grove|Shrine|Cathedral|Basilica|Great Mosque|Great Stave Church|Chapel|Mosque|Abbey|Monastery|Sufi Ribat|Cloister) of /i, '');
      const orderName =
        cultureId === 'celtic'
          ? `Druidic Circle of ${deityPart}`
          : cultureId === 'persian'
            ? `Magi of ${deityPart}`
            : cultureId === 'feudal_west' || cultureId === 'norse_north'
              ? `Chapter & Diocese of ${deityPart}`
              : cultureId === 'byzantine' || cultureId === 'eastern_frontier'
                ? `Metropolis & Clergy of ${deityPart}`
                : cultureId === 'islamic_caliphate'
                  ? `Ulama & Mosque Council of ${deityPart}`
                  : `Priesthood of ${deityPart}`;
      const highPriest =
        notables.find((n) => n.workplaceBuildingId === mainTemple.id) ||
        (populationData ? populationData.getBuildingOccupants(mainTemple.id).staff[0] : null);
      const members = highPriest ? [highPriest.id] : [];
      members.push(...collectMembersFromBuildings(temples.slice(0, 4), 6, highPriest && highPriest.id));

      registerFaction({
        name: orderName,
        type: 'religious',
        influence: manifest.meta.effectiveRole === 'religious' || pop >= 6000 ? 'Dominant' : 'Strong',
        hqBuildingId: mainTemple.id,
        hqBuildingName: mainTemple.name,
        turfDistrictId: mainTemple.districtId,
        turfDistrictName: mainTemple.districtName,
        leaderId: highPriest ? highPriest.id : null,
        leaderName: highPriest ? highPriest.name : 'Senior Clergy',
        memberIds: members,
        affiliatedBuildingIds: temples.slice(0, 6).map((b) => b.id),
        agenda: 'Maintain public sacrifices, seasonal festivals, temple granaries, and sacred sanctuary law.',
        secret: 'Guarding an older buried shrine or contested oracle prophecy beneath the sanctuary floor.'
      });

      // Mystery / Fringe Cult for medium/large cities
      if (pop >= 3000 && temples.length >= 2) {
        const cultName = rng.pick(getCulturalMysteryCults(cultureId));
        const cultHq = temples.find((b) => b.id !== mainTemple.id) || buildings[Math.min(buildings.length - 1, 5)];
        const cultMembers = collectMembersFromBuildings([cultHq], 5, null);
        const cultLeader = cultMembers.length > 0 ? populationData.peopleById.get(cultMembers[0]) : null;

        registerFaction({
          name: cultName,
          type: 'religious',
          influence: 'Fringe',
          hqBuildingId: cultHq.id,
          hqBuildingName: cultHq.name,
          turfDistrictId: cultHq.districtId,
          turfDistrictName: cultHq.districtName,
          leaderId: cultLeader ? cultLeader.id : null,
          leaderName: cultLeader ? cultLeader.name : 'Initiates of the Veil',
          memberIds: cultMembers,
          affiliatedBuildingIds: [cultHq.id],
          agenda: 'Offer secret initiation rites, mutual aid, and mystical healing to merchants, soldiers, and outsiders.',
          secret: 'Several prominent patricians attend midnight meetings in disguise.'
        });
      }
    }

    // 4. CIVIC WATCH / MILITARY ORDER
    const milBlds = buildings.filter((b) => b.typeId === 'watch_station' || b.typeId === 'barracks');
    if (milBlds.length > 0 && manifest.security.totalSecurityPersonnel >= 6) {
      const hq = milBlds.find((b) => b.typeId === 'barracks') || milBlds[0];
      const cmdr =
        notables.find((n) => milBlds.some((b) => b.id === n.workplaceBuildingId)) ||
        (populationData ? populationData.getBuildingOccupants(hq.id).staff[0] : null);
      const members = cmdr ? [cmdr.id] : [];
      members.push(...collectMembersFromBuildings(milBlds.slice(0, 5), 7, cmdr && cmdr.id));

      registerFaction({
        name: manifest.security.garrisonCount > 0 ? manifest.security.garrisonTitle : manifest.security.watchTitle,
        type: 'military',
        influence: manifest.meta.effectiveRole === 'fortress' ? 'Dominant' : 'Strong',
        hqBuildingId: hq.id,
        hqBuildingName: hq.name,
        turfDistrictId: hq.districtId,
        turfDistrictName: hq.districtName,
        leaderId: cmdr ? cmdr.id : null,
        leaderName: cmdr ? cmdr.name : 'Watch Captain',
        memberIds: members,
        affiliatedBuildingIds: milBlds.slice(0, 8).map((b) => b.id),
        agenda: 'Patrol walls and gates, suppress night fires and riots, and enforce curfew.',
        secret: 'Underfunded barracks pay has left two gate squads vulnerable to quiet smuggler bribes.'
      });
    }

    // 5. UNDERWORLD GANGS & SMUGGLER RINGS (towns >= 1,200)
    if (pop >= 1200) {
      const gangNames = rng.shuffle(getCulturalGangNames(cultureId, hasWater));
      const gangCount = pop >= 8000 ? 2 : 1;
      const underworldPeople = people.filter((p) => p.employmentStatus === 'underworld');
      const bossNotable = notables.find((n) => n.employmentStatus === 'underworld');
      const inns = buildings.filter((b) => ['inn', 'thermopolium', 'caravanserai', 'docks_wharf'].includes(b.typeId));

      for (let g = 0; g < gangCount; g++) {
        const leader = g === 0 ? (bossNotable || underworldPeople[0]) : underworldPeople.find((p) => !bossNotable || p.id !== bossNotable.id);
        const hqId = (leader && (leader.workplaceBuildingId || leader.homeBuildingId)) || (inns[g] && inns[g].id) || (buildings[0] && buildings[0].id);
        const hq = buildings.find((b) => b.id === hqId) || buildings[0];
        if (!hq) continue;

        const members = leader ? [leader.id] : [];
        for (const up of underworldPeople) {
          if (members.length >= 7) break;
          if (!members.includes(up.id) && (g === 0 || rng.chance(0.5))) {
            members.push(up.id);
          }
        }
        const gangBuildings = [hq.id];
        for (const mid of members) {
          const mp = populationData && populationData.peopleById.get(mid);
          if (mp && mp.homeBuildingId) gangBuildings.push(mp.homeBuildingId);
          if (mp && mp.workplaceBuildingId) gangBuildings.push(mp.workplaceBuildingId);
        }

        registerFaction({
          name: gangNames[g] || 'Alley Syndicate',
          type: 'underworld',
          influence: pop >= 10000 && g === 0 ? 'Moderate' : 'Fringe',
          hqBuildingId: hq.id,
          hqBuildingName: hq.name,
          turfDistrictId: hq.districtId,
          turfDistrictName: hq.districtName,
          leaderId: leader ? leader.id : null,
          leaderName: leader ? leader.name : 'Unknown Boss',
          memberIds: members,
          affiliatedBuildingIds: gangBuildings.slice(0, 8),
          agenda: hasWater
            ? `Smuggle untaxed goods past the harbor quays and run protection rackets near ${hq.districtName}.`
            : `Control back-alley gambling, fencing, and gate-bribe runners around ${hq.districtName}.`,
          secret: `Secretly laundering coin through a respectable merchant house trading with ${neighborName}.`
        });
      }
    }

    // 5.5 CULTURAL / MINORITY ENCLAVE OR CONQUERED SUBSTRATE COUNCIL
    const pluralism = region && region.pluralism;
    if (pluralism && Array.isArray(pluralism.culturalMakeup)) {
      const topMinority = pluralism.culturalMakeup.find((c) => c.cultureId !== cultureId && c.share >= 10);
      if (topMinority) {
        const isSub = topMinority.status === 'substrate';
        const minPeople = people.filter((p) => p.cultureId === topMinority.cultureId && p.lifeStage !== 'Child');
        const zoneBlds = buildings.filter(
          (b) =>
            !b.isResidential &&
            (b.zone === pluralism.foreignQuarterZone || ['neighborhood_shrine', 'inn', 'merchant_house', 'caravanserai'].includes(b.typeId))
        );
        const hq = zoneBlds[0] || buildings[0];
        if (hq) {
          const leader = minPeople.find((p) => p.isNotable) || minPeople[0] || null;
          const members = leader ? [leader.id] : [];
          for (const mp of minPeople) {
            if (members.length >= 7) break;
            if (!members.includes(mp.id)) members.push(mp.id);
          }
          const affIds = [hq.id];
          for (const mid of members) {
            const mp = populationData && populationData.peopleById.get(mid);
            if (mp && mp.workplaceBuildingId) affIds.push(mp.workplaceBuildingId);
            if (mp && mp.homeBuildingId) affIds.push(mp.homeBuildingId);
          }

          const enclaveFac = registerFaction({
            name: isSub
              ? `${topMinority.label} Elders' Circle`
              : `${topMinority.label} Quarter Association`,
            type: isSub ? 'political' : 'guild',
            influence: topMinority.share >= 35 ? 'Strong' : 'Moderate',
            hqBuildingId: hq.id,
            hqBuildingName: hq.name,
            turfDistrictId: hq.districtId,
            turfDistrictName: hq.districtName,
            leaderId: leader ? leader.id : null,
            leaderName: leader ? leader.name : `${topMinority.label} Spokesperson`,
            memberIds: members,
            affiliatedBuildingIds: affIds.slice(0, 8),
            agenda: isSub
              ? `Preserve native ${topMinority.label} customs, ancestral shrines, and fair tax assessments under ${manifest.meta.cultureShortName} rule.`
              : `Protect ${topMinority.label} resident merchants, mediate contract disputes, and maintain their quarter's shrine near ${hq.districtName}.`,
            secret: isSub
              ? `Quietly sheltering dissidents and funding banned traditional rites outside the walls.`
              : `Passing early commercial intelligence on local tariff hikes back to homeland factors.`
          });
          enclaveFac._isEnclave = true;
          enclaveFac._isSubstrate = isSub;
        }
      }
    }

    // 6. WEAVE SYMMETRIC INTER-FACTION RELATIONS (Alliances, Rivalries, Hostilities)
    function linkFactions(fA, fB, stance, reason) {
      if (!fA || !fB || fA.id === fB.id) return;
      if (fA.relations.some((r) => r.targetId === fB.id)) return;
      fA.relations.push({ targetId: fB.id, targetName: fB.name, stance, reason });
      fB.relations.push({ targetId: fA.id, targetName: fA.name, stance, reason });
    }

    const byType = (t) => factions.filter((f) => f.type === t && !f._isEnclave);
    const pols = byType('political');
    const guilds = byType('guild');
    const rels = byType('religious');
    const mils = byType('military');
    const gangs = byType('underworld');
    const enclave = factions.find((f) => f._isEnclave);

    if (pols.length >= 2) {
      linkFactions(pols[0], pols[1], 'rival', 'Fierce debate over tax policy, civic offices, and trade privileges.');
    }
    if (pols[0] && rels[0]) {
      linkFactions(pols[0], rels[0], 'allied', 'Jointly sponsor civic festivals and uphold ancestral law.');
    }
    if (pols[1] && guilds[0]) {
      linkFactions(pols[1], guilds[0], 'allied', 'Shared push to expand markets and lower trade tariffs.');
    }
    if (guilds.length >= 2) {
      linkFactions(guilds[0], guilds[1], 'rival', 'Compete for prime warehouse space, apprentices, and municipal contracts.');
    }
    if (mils[0] && gangs[0]) {
      linkFactions(mils[0], gangs[0], 'hostile', 'Ongoing cat-and-mouse crackdown on smuggling and night thefts.');
    }
    if (gangs.length >= 2) {
      linkFactions(gangs[0], gangs[1], 'hostile', 'Bloody turf dispute over tavern extortion and smuggling routes.');
    }
    if (rels.length >= 2) {
      linkFactions(rels[0], rels[1], 'tense', 'Orthodox priests view the mystery cult\'s private rites with suspicion.');
    }
    if (guilds[0] && gangs[0]) {
      linkFactions(
        guilds[0],
        gangs[0],
        rng.chance(0.35) ? 'tense' : 'rival',
        'Frequent cargo thefts — though a few guild factors quietly hire smugglers to dodge tariffs.'
      );
    }
    if (enclave && pols[0]) {
      linkFactions(
        enclave,
        pols[0],
        enclave._isSubstrate ? 'tense' : 'neutral',
        enclave._isSubstrate
          ? 'Friction over tribute quotas, native legal autonomy, and garrison quartering.'
          : 'Negotiates resident-alien charters, dock dues, and shrine permissions.'
      );
    }
    if (enclave && guilds[0]) {
      linkFactions(
        enclave,
        guilds[0],
        enclave._isSubstrate ? 'allied' : 'rival',
        enclave._isSubstrate
          ? 'Shared artisan workshops and day-to-day neighborhood solidarity.'
          : 'Compete for lucrative import monopolies and prime waterfront warehouses.'
      );
    }
    if (enclave) {
      delete enclave._isEnclave;
      delete enclave._isSubstrate;
    }

    function getFactionsForPerson(personId) {
      const ids = factionIdsByPerson.get(personId) || [];
      return ids.map((id) => factionsById.get(id)).filter(Boolean);
    }

    function getFactionsForBuilding(buildingId) {
      const ids = factionIdsByBuilding.get(buildingId) || [];
      return ids.map((id) => factionsById.get(id)).filter(Boolean);
    }

    return {
      factions,
      factionsById,
      getFactionsForPerson,
      getFactionsForBuilding
    };
  }

  CityGen.sim = CityGen.sim || {};
  CityGen.sim.generateFactions = generateFactions;
})(globalThis.CityGen = globalThis.CityGen || {});
