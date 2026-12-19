/**
 * Headless Phase 5C Simulation: Deterministic Multi-Story Tactical Building Floorplans.
 * Zero DOM dependencies. Deterministic via CityGen.core.createRNG.
 *
 * Grid Standard:
 *  - 1 grid cell = 1.5 m × 1.5 m (5 ft × 5 ft) — standard TTRPG / VTT tactical scale.
 *  - Multi-story buildings share aligned stairwells (same grid x,y across floors).
 *  - Rooms are guaranteed connected via explicit doors, populated with contextual
 *    furniture/cover props, and linked to real Phase 4 building occupants.
 */
(function (CityGen) {
  'use strict';

  const CELL_METERS = 1.5;
  const CELL_FEET = 5;

  // Era-driven interior architectural style registry (ready for Phase 6 Medieval / Early Modern / Industrial / Modern!)
  const INTERIOR_ERA_STYLES = {
    classical: {
      id: 'classical',
      label: 'Classical Antiquity Masonry & Timber',
      storageContainers: 'Amphorae & Casks',
      scrollOrBook: 'Scroll Shelves',
      cookCounter: 'Masonry Dolia Counter',
      vaultDoor: 'bars',
      roofNote: 'Terracotta tile or flat mudbrick roof'
    },
    medieval: {
      id: 'medieval',
      label: 'Medieval Timber-Frame & Cut Stone',
      storageContainers: 'Oak Barrels & Grain Sacks',
      scrollOrBook: 'Chained Manuscript Shelves',
      cookCounter: 'Timber Ale & Pie Counter',
      vaultDoor: 'bars',
      roofNote: 'Steep slate, thatch, or wooden shingle roof with jettied eaves'
    },
    early_modern: {
      id: 'early_modern',
      label: 'Early Modern Brick, Cut Stone & Timber',
      storageContainers: 'Banded Casks, Tea Chests & Crates',
      scrollOrBook: 'Printed Folio & Broadsheet Shelves',
      cookCounter: 'Polished Oak Coffee & Tavern Bar',
      vaultDoor: 'bars',
      roofNote: 'Mansard slate or clay-pantile roof with brick chimneys'
    },
    industrial: {
      id: 'industrial',
      label: 'Industrial Red-Brick, Cast-Iron & Slate',
      storageContainers: 'Iron-Hoop Barrels, Bales & Rail Crates',
      scrollOrBook: 'Oak Ledger Cabinets & Filing Racks',
      cookCounter: 'Mahogany & Brass Bar Counter',
      vaultDoor: 'bars',
      roofNote: 'Cast-iron trussed slate or glass skylight roof'
    },
    modern: {
      id: 'modern',
      label: 'Modern Reinforced Concrete, Glass & Steel',
      storageContainers: 'Palletized Steel Shelving & Shipping Crates',
      scrollOrBook: 'Glass Archive Cases & Server Racks',
      cookCounter: 'Stainless Espresso & Service Counter',
      vaultDoor: 'bars',
      roofNote: 'Flat concrete roof with HVAC units & access hatch'
    }
  };

  function registerInteriorEraStyle(eraId, style) {
    INTERIOR_ERA_STYLES[eraId] = Object.assign({ id: eraId }, INTERIOR_ERA_STYLES.classical, style || {});
  }

  function getInteriorEraStyle(eraId) {
    return INTERIOR_ERA_STYLES[eraId] || INTERIOR_ERA_STYLES.classical;
  }

  function resolveArchetype(building) {
    const tid = building.typeId;
    const shape = building.shape || 'rect';
    if (shape === 'oval' || tid === 'amphitheatre' || tid === 'theatre' || tid === 'stadium_arena') return 'oval_arena';
    if (shape === 'round') {
      if (tid === 'lighthouse') return 'round_lighthouse';
      if (tid === 'aqueduct_cistern' || tid === 'public_fountain' || tid === 'gasworks_power') return 'round_cistern';
      if (tid === 'major_temple' || tid === 'neighborhood_shrine') return 'round_sanctuary';
      if (tid === 'domus') return 'round_hall';
      return 'roundhouse';
    }
    if (tid === 'rail_station' || tid === 'airport_heliport') return 'rail_station';
    if (tid === 'steam_factory' || tid === 'tech_industrial_park') return 'steam_factory';
    if (tid === 'hospital') return 'hospital';
    if (tid === 'office_tower') return 'office_tower';
    if (tid === 'police_fire_hq') return 'police_fire_hq';
    if (tid === 'museum_library') return 'school';
    if (tid === 'telegraph_post') return 'bank';
    if (tid === 'department_arcade') return 'civic_hall';
    if (tid === 'domus') return 'domus';
    if (tid === 'insula') return 'insula';
    if (tid === 'cottage') return 'cottage';
    if (tid === 'thermopolium') return 'cookshop';
    if (tid === 'inn' || tid === 'caravanserai') return 'tavern';
    if (tid === 'coffeehouse') return 'coffeehouse';
    if (tid === 'monastery') return 'monastery';
    if (tid === 'university') return 'school';
    if (tid === 'major_temple' || tid === 'neighborhood_shrine') return 'temple';
    if (tid === 'barracks' || tid === 'watch_station') return 'military';
    if (tid === 'school_rhetoric') return 'school';
    if (tid === 'physician') return 'clinic';
    if (tid === 'moneychanger') return 'bank';
    if (tid === 'curia' || tid === 'basilica' || tid === 'customs_bourse') return 'civic_hall';
    if (tid === 'public_baths') return 'baths';
    if (tid === 'shipwright') return 'shipyard';
    if (tid === 'quarry_mine' || tid === 'timber_yard' || tid === 'salt_works') return 'extractive_yard';
    if (tid === 'granary' || tid === 'docks_wharf' || tid === 'merchant_house' || tid === 'macellum') return 'warehouse';
    return 'workshop';
  }

  /**
   * Build a clean room record.
   */
  function makeRoom(id, name, kind, x, y, w, h, opts) {
    return Object.assign(
      {
        id,
        name,
        kind, // hall, courtyard, living, bedroom, kitchen, shop, workshop, sanctuary, storage, cell, stairwell, guard, office, bath
        x,
        y,
        w,
        h,
        isOpenAir: false,
        props: [],
        occupants: []
      },
      opts || {}
    );
  }

  function makeDoor(x, y, orientation, kind) {
    // orientation: 'h' (horizontal wall segment at y, spanning x..x+1) or 'v' (vertical wall at x, spanning y..y+1)
    return {
      x,
      y,
      orientation,
      kind: kind || 'wood' // 'main', 'wood', 'arch', 'bars', 'secret'
    };
  }

  const DEFAULT_PROP_LABELS = {
    table: 'Wooden Table',
    hearth: 'Hearth / Firepit',
    bed: 'Bed / Cot',
    altar: 'Sanctuary Altar',
    pillar: 'Stone Column',
    barrels: 'Casks & Amphorae',
    anvil: 'Iron Anvil',
    counter: 'Service Counter',
    desk: 'Writing Desk',
    crates: 'Stacked Crates',
    pool: 'Water Basin',
    stairs_up: 'Stairs Up',
    stairs_down: 'Stairs Down',
    dais: 'Raised Dais',
    bench: 'Wooden Bench',
    chest: 'Locked Chest',
    bookshelf: 'Scroll Shelves',
    weapon_rack: 'Weapon Rack',
    vat: 'Soaking / Dyeing Vat',
    loom: 'Standing Loom',
    press: 'Beam Oil/Wine Press',
    millstone: 'Rotary Grain Millstone',
    exam_table: 'Physician\'s Examination Table',
    slipway: 'Hull Timber Slipway',
    tree: 'Shade Tree',
    garden_bed: 'Kitchen & Herb Garden Bed',
    well: 'Stone Well / Cistern',
    wagon: 'Wooden Cart / Wagon',
    hitching_post: 'Horse Hitching Rail & Trough',
    woodpile: 'Stacked Firewood Cord',
    outhouse: 'Timber Privy / Outhouse',
    drying_rack: 'Hide / Cloth Drying Rack',
    charcoal_pile: 'Charcoal & Coal Heap',
    training_dummy: 'Combat Training Dummy & Target',
    stable_shed: 'Covered Timber Stable / Lean-to',
    grave_stones: 'Churchyard Tombstones & Shrine',
    crane: 'Timber Loading Crane / Capstan',
    bulkhead: 'Exterior Cellar Bulkhead Doors',
    coop_pen: 'Poultry Coop / Livestock Pen',
    sentry_box: 'Timber Guard Sentry Post',
    laundry_line: 'Communal Drying Lines',
    elevator: 'Elevator Shaft / Lift Bank',
    server_rack: 'Server Rack & Network Cabinet',
    cubicle: 'Computer Workstation Cluster',
    car: 'Parked Automobile',
    truck: 'Commercial Truck / Emergency Vehicle',
    dumpster: 'Steel Commercial Dumpster',
    hvac: 'HVAC Chiller & Backup Generator',
    helipad: 'Helipad Landing Circle (H)',
    smokestack: 'Brick Factory Smokestack Base',
    gas_lamp: 'Cast-Iron Gas / Electric Streetlamp',
    bike_rack: 'Bike Rack & Planter',
    patio_pool: 'Backyard Patio & Swimming Pool'
  };

  function makeProp(type, x, y, w, h, label) {
    return { type, x, y, w: w || 1, h: h || 1, label: label || DEFAULT_PROP_LABELS[type] || type };
  }

  /**
   * Populate contextual furniture / cover props inside a room without overflowing bounds.
   */
  function furnishRoom(room, building, cultureId, rng, originEra) {
    const { x, y, w, h, kind } = room;
    if (w < 1 || h < 1) return;
    const isModern = originEra === 'modern';
    const isIndustrial = originEra === 'industrial';
    const isEarlyModern = originEra === 'early_modern';
    const eraStyle = getInteriorEraStyle(originEra || 'classical');

    if (kind === 'stairwell') {
      return; // stairs/elevator props are added explicitly by floor linkage
    }

    if (kind === 'courtyard') {
      if (w >= 3 && h >= 3) {
        const pw = Math.max(1, Math.min(3, w - 2));
        const ph = Math.max(1, Math.min(3, h - 2));
        const px = x + Math.floor((w - pw) * 0.5);
        const py = y + Math.floor((h - ph) * 0.5);
        const basinLabel = isModern
          ? 'Landscaped Atrium Planter'
          : isIndustrial || isEarlyModern
            ? 'Courtyard Fountain Basin'
            : cultureId === 'roman'
              ? 'Impluvium'
              : 'Courtyard Basin';
        room.props.push(makeProp('pool', px, py, pw, ph, basinLabel));
      }
      if (w >= 4 && h >= 4) {
        room.props.push(makeProp('pillar', x + 0.35, y + 0.35, 0.3, 0.3));
        room.props.push(makeProp('pillar', x + w - 0.65, y + 0.35, 0.3, 0.3));
        room.props.push(makeProp('pillar', x + 0.35, y + h - 0.65, 0.3, 0.3));
        room.props.push(makeProp('pillar', x + w - 0.65, y + h - 0.65, 0.3, 0.3));
      }
      return;
    }

    if (kind === 'sanctuary') {
      const altarW = Math.min(2, Math.max(1, w - 2));
      room.props.push(
        makeProp(
          'altar',
          x + (w - altarW) * 0.5,
          y + 0.6,
          altarW,
          1,
          isModern
            ? 'Sanctuary Altar / Pulpit'
            : cultureId === 'persian'
              ? 'Sacred Fire Altar'
              : 'Cult Statue & Altar'
        )
      );
      if (w >= 5 && h >= 4) {
        for (let py = y + 1.5; py <= y + h - 1.5; py += 2) {
          room.props.push(makeProp('pillar', x + 0.6, py, 0.38, 0.38));
          room.props.push(makeProp('pillar', x + w - 0.98, py, 0.38, 0.38));
        }
      }
      return;
    }

    if (kind === 'hall') {
      if (building.typeId === 'inn' || building.typeId === 'thermopolium' || building.typeId === 'caravanserai') {
        if (w >= 4) {
          room.props.push(makeProp('counter', x + 0.4, y + 0.4, Math.min(3, w - 2), 0.7, isModern ? 'Hotel Bar & Reception Counter' : 'Taproom Counter'));
        }
        if (!isModern) {
          room.props.push(makeProp('hearth', x + w - 1.3, y + 0.3, 1.0, 0.7, isIndustrial ? 'Coal Fireplace' : 'Hearth'));
        }
        const cols = Math.max(1, Math.floor((w - 1) / 3));
        const rows = Math.max(1, Math.floor((h - 2) / 2.2));
        for (let r = 0; r < Math.min(2, rows); r++) {
          for (let c = 0; c < Math.min(3, cols); c++) {
            const tx = x + 0.8 + c * 2.8;
            const ty = y + 1.9 + r * 2.1;
            if (tx + 1.5 < x + w && ty + 0.9 < y + h) {
              room.props.push(makeProp('table', tx, ty, 1.4, 0.8, isModern ? 'Lounge / Bistro Table' : 'Table'));
            }
          }
        }
      } else if (building.typeId === 'curia' || building.typeId === 'basilica' || building.typeId === 'school_rhetoric' || building.typeId === 'university' || building.typeId === 'museum_library') {
        const daisW = Math.min(3, Math.max(1.6, w - 2));
        room.props.push(makeProp('dais', x + (w - daisW) * 0.5, y + 0.4, daisW, 1.1, isModern ? 'Podium / Presentation Stage' : 'Magistrate Dais'));
        if (h >= 5) {
          for (let py = y + 2.1; py < y + h - 1.2; py += 1.5) {
            room.props.push(makeProp('bench', x + 0.8, py, Math.max(1.5, w * 0.32), 0.45, isModern ? 'Row Seating' : 'Wooden Bench'));
            room.props.push(makeProp('bench', x + w - Math.max(1.5, w * 0.32) - 0.8, py, Math.max(1.5, w * 0.32), 0.45, isModern ? 'Row Seating' : 'Wooden Bench'));
          }
        }
      } else {
        room.props.push(makeProp('table', x + w * 0.5 - 0.8, y + h * 0.5 - 0.45, 1.6, 0.9, isModern ? 'Conference / Lounge Table' : 'Hall Table'));
      }
      return;
    }

    if (kind === 'bath') {
      const pw = Math.max(1.5, w - 1.6);
      const ph = Math.max(1.5, h - 1.6);
      room.props.push(makeProp('pool', x + (w - pw) * 0.5, y + (h - ph) * 0.5, pw, ph, room.name));
      return;
    }

    if (kind === 'bedroom' || kind === 'living') {
      if (w >= 2 && h >= 2) {
        room.props.push(makeProp('bed', x + 0.35, y + 0.35, 1.2, 0.75, kind === 'living' && isModern ? 'Sectional Sofa' : 'Bed'));
      }
      if (kind === 'living' && w >= 4 && h >= 3) {
        if (!isModern) {
          room.props.push(makeProp('hearth', x + w - 1.2, y + 0.3, 0.9, 0.65, isIndustrial ? 'Coal Fireplace' : 'Hearth'));
        } else {
          room.props.push(makeProp('desk', x + w - 1.4, y + 0.35, 1.1, 0.6, 'Media Console & TV'));
        }
        room.props.push(makeProp('table', x + w * 0.5 - 0.6, y + h * 0.5 - 0.35, 1.2, 0.7, isModern ? 'Dining / Coffee Table' : 'Table'));
      } else if (w >= 3 && h >= 3) {
        room.props.push(makeProp('chest', x + w - 1.0, y + h - 0.9, 0.7, 0.5, isModern ? 'Wardrobe / Dresser' : 'Chest'));
      }
      if (kind === 'bedroom' && w >= 5 && h >= 4) {
        for (let bx = x + 0.5; bx + 1.2 < x + w - 0.3; bx += 2.1) {
          room.props.push(makeProp('bed', bx, y + h - 1.15, 1.2, 0.75, isModern ? 'Hospital / Crew Bed' : 'Cot'));
        }
      }
      return;
    }

    if (kind === 'kitchen') {
      if (isModern) {
        room.props.push(makeProp('counter', x + 0.35, y + 0.3, Math.min(2.2, Math.max(1.2, w - 0.8)), 0.75, 'Modern Gas/Electric Range & Sink'));
        if (w >= 3 && h >= 2) {
          room.props.push(makeProp('table', x + w - 1.5, y + h - 1.0, 1.1, 0.65, 'Stainless Prep Island & Fridge'));
        }
      } else {
        room.props.push(makeProp('hearth', x + 0.35, y + 0.3, 1.2, 0.75, isIndustrial ? 'Cast-Iron Coal Range' : 'Cooking Hearth'));
        if (w >= 3 && h >= 2) {
          room.props.push(makeProp('table', x + w - 1.5, y + h - 1.0, 1.1, 0.65, 'Prep Bench'));
        }
      }
      return;
    }

    if (kind === 'office' || kind === 'guard') {
      if (isModern) {
        if (w >= 5 && h >= 4 && kind === 'office') {
          const colsC = Math.max(1, Math.floor((w - 1.2) / 2.6));
          for (let c = 0; c < Math.min(3, colsC); c++) {
            room.props.push(makeProp('cubicle', x + 0.6 + c * 2.5, y + 0.6, 1.8, Math.min(1.8, h - 1.4), 'Computer Workstation Cluster'));
          }
        } else {
          room.props.push(makeProp('desk', x + Math.max(0.4, w * 0.5 - 0.7), y + 0.5, 1.4, 0.7, kind === 'guard' ? 'Security & CCTV Console' : 'Computer Desk'));
        }
        if (kind === 'guard' && w >= 3 && h >= 3) {
          room.props.push(makeProp('weapon_rack', x + 0.3, y + h - 0.9, Math.min(1.8, w - 1), 0.45, 'Tactical Gear & Armory Locker'));
        } else if (w >= 3 && h >= 3) {
          room.props.push(makeProp('server_rack', x + 0.3, y + h - 0.85, Math.min(1.6, w - 1), 0.55, 'Filing & Network Server Cabinet'));
        }
      } else {
        room.props.push(makeProp('desk', x + Math.max(0.4, w * 0.5 - 0.7), y + 0.5, 1.4, 0.7, kind === 'guard' ? 'Duty Desk' : 'Writing Desk'));
        if (kind === 'guard' && w >= 3 && h >= 3) {
          room.props.push(makeProp('weapon_rack', x + 0.3, y + h - 0.9, Math.min(1.8, w - 1), 0.45, 'Weapon Rack'));
        } else if (w >= 3 && h >= 3) {
          room.props.push(makeProp('bookshelf', x + 0.3, y + h - 0.8, Math.min(1.8, w - 1), 0.45, eraStyle.scrollOrBook));
        }
      }
      return;
    }

    if (kind === 'workshop') {
      const tid = building.typeId;
      if (tid === 'blacksmith' || tid === 'armorer_fletcher' || tid === 'gunsmith_foundry') {
        room.props.push(
          makeProp(
            'hearth',
            x + 0.4,
            y + 0.4,
            1.4,
            1.0,
            tid === 'gunsmith_foundry'
              ? 'Bronze Casting & Gunsmith Furnace'
              : tid === 'armorer_fletcher'
                ? 'Armorer\'s Coal Forge & Bellows'
                : 'Smithy Forge & Bellows'
          )
        );
        room.props.push(
          makeProp(
            'anvil',
            x + w * 0.5 - 0.35,
            y + h * 0.5 - 0.35,
            0.7,
            0.7,
            tid === 'gunsmith_foundry' ? 'Barrel-Boring & Lock Bench' : tid === 'armorer_fletcher' ? 'Armor-Shaping Stake & Anvil' : 'Wrought-Iron Anvil'
          )
        );
        if (w >= 4) {
          room.props.push(
            makeProp(
              tid === 'armorer_fletcher' || tid === 'gunsmith_foundry' ? 'weapon_rack' : 'pool',
              x + w - 1.3,
              y + h - 1.1,
              0.9,
              0.7,
              tid === 'gunsmith_foundry' ? 'Musket & Pistol Proof Rack' : tid === 'armorer_fletcher' ? 'Bowyer & Maille Rack' : 'Quenching Trough'
            )
          );
        }
      } else if (tid === 'printing_house') {
        room.props.push(makeProp('press', x + 0.4, y + 0.4, Math.min(2.2, w - 1), 1.1, 'Screw-Driven Wooden Printing Press'));
        if (w >= 4) room.props.push(makeProp('desk', x + w - 1.9, y + 0.4, 1.5, 0.85, 'Lead-Type Composing Case'));
        if (h >= 3) room.props.push(makeProp('bookshelf', x + 0.5, y + h - 1.0, Math.min(2.4, w - 1.2), 0.55, 'Drying Broadsheet & Book Racks'));
      } else if (tid === 'bakery') {
        room.props.push(makeProp('hearth', x + 0.4, y + 0.4, 1.6, 1.2, 'Domed Brick Bread Oven'));
        room.props.push(makeProp('millstone', x + w - 1.5, y + 0.4, 1.1, 1.1, 'Rotary Grain Millstone'));
        if (h >= 3) room.props.push(makeProp('table', x + 0.5, y + h - 1.1, Math.min(2.2, w - 1), 0.7, 'Kneading Bench'));
      } else if (tid === 'potter_kiln') {
        room.props.push(makeProp('hearth', x + 0.4, y + 0.4, 1.5, 1.3, 'Domed Pottery Kiln'));
        room.props.push(makeProp('millstone', x + w - 1.5, y + 0.5, 1.0, 1.0, 'Potter\'s Kick-Wheel'));
        if (h >= 3) room.props.push(makeProp('table', x + 0.6, y + h - 1.0, Math.min(2.2, w - 1.2), 0.7, 'Drying Shelves'));
      } else if (tid === 'tanner' || tid === 'fuller_dyer') {
        const isTanner = tid === 'tanner';
        room.props.push(makeProp('vat', x + 0.4, y + 0.4, Math.min(1.5, w * 0.4), Math.min(1.4, h * 0.45), isTanner ? 'Lime & Oak-Bark Tanning Vat' : 'Fulling & Indigo Dye Vat'));
        if (w >= 4) {
          room.props.push(makeProp('vat', x + w - 1.8, y + 0.4, 1.4, Math.min(1.4, h * 0.45), isTanner ? 'Hide Soaking Pit' : 'Madder & Saffron Dye Vat'));
        }
        if (h >= 3) room.props.push(makeProp('table', x + 0.6, y + h - 1.0, Math.min(2.2, w - 1.2), 0.65, isTanner ? 'Fleshing & Scraping Beam' : 'Cloth Pressing Frame'));
      } else if (tid === 'weaver_tailor') {
        room.props.push(makeProp('loom', x + 0.4, y + 0.4, Math.min(1.8, w * 0.45), 0.85, 'Weighted Warp Loom'));
        if (w >= 4) room.props.push(makeProp('loom', x + w - 2.0, y + 0.4, 1.6, 0.85, 'Fine Linen Loom'));
        if (h >= 3) room.props.push(makeProp('table', x + 0.6, y + h - 1.1, Math.min(2.2, w - 1.2), 0.75, 'Cutting & Stitching Table'));
      } else if (tid === 'oil_wine_press') {
        room.props.push(makeProp('press', x + 0.5, y + 0.4, Math.min(2.4, w - 1), 1.1, 'Heavy Timber Beam Press'));
        if (h >= 3) room.props.push(makeProp('vat', x + 0.5, y + h - 1.4, 1.4, 1.0, 'Settling & Treading Vat'));
        if (w >= 4 && h >= 3) room.props.push(makeProp('barrels', x + w - 1.6, y + h - 1.3, 1.2, 1.0, 'Filled Amphorae'));
      } else if (tid === 'butcher') {
        room.props.push(makeProp('table', x + 0.5, y + 0.5, Math.min(2.0, w - 1), 0.9, 'Heavy Butcher\'s Chopping Block'));
        if (h >= 3) room.props.push(makeProp('vat', x + 0.5, y + h - 1.2, 1.2, 0.9, 'Brine & Salting Tub'));
      } else if (tid === 'fishmonger') {
        room.props.push(makeProp('table', x + 0.5, y + 0.5, Math.min(2.0, w - 1), 0.85, 'Gutting & Scaling Slab'));
        if (h >= 3) room.props.push(makeProp('vat', x + 0.5, y + h - 1.3, 1.4, 1.0, 'Garum Fermentation Vat'));
      } else if (tid === 'glass_jeweler') {
        room.props.push(makeProp('hearth', x + 0.4, y + 0.4, 1.3, 1.1, 'Glass / Crucible Furnace'));
        room.props.push(makeProp('desk', x + w - 1.8, y + h - 1.1, 1.4, 0.75, 'Goldsmith\'s Engraving Bench'));
      } else if (tid === 'shoemaker') {
        room.props.push(makeProp('table', x + 0.5, y + 0.5, Math.min(2.0, w - 1), 0.8, 'Cobbler\'s Lasts & Stitching Bench'));
        if (w >= 4) room.props.push(makeProp('crates', x + w - 1.4, y + 0.5, 1.0, 0.8, 'Cured Leather Rolls'));
      } else if (tid === 'carpenter_mason') {
        room.props.push(makeProp('table', x + 0.5, y + 0.5, Math.min(2.4, w - 1), 0.9, 'Sawhorse & Carving Bench'));
        if (w >= 4 && h >= 3) room.props.push(makeProp('crates', x + w - 1.5, y + h - 1.2, 1.2, 0.9, 'Cut Beams & Ashlar Blocks'));
      } else {
        room.props.push(makeProp('table', x + 0.6, y + 0.7, Math.min(2.2, Math.max(1.1, w - 1.5)), 0.8, 'Workbench'));
      }
      if (w >= 4 && h >= 3 && room.props.length < 3) {
        room.props.push(makeProp('crates', x + w - 1.3, y + 0.4, 0.9, 0.9, 'Supplies'));
      }
      return;
    }

    if (kind === 'shop') {
      room.props.push(makeProp('counter', x + 0.5, y + Math.max(0.5, h - 1.4), Math.min(2.6, Math.max(1.2, w - 1.2)), 0.65, 'Shop Counter'));
      if (w >= 3 && h >= 3) {
        room.props.push(makeProp('crates', x + 0.4, y + 0.4, 0.9, 0.8, 'Wares'));
      }
      return;
    }

    if (kind === 'storage') {
      if (isModern) {
        const propType = /server|data|vault/i.test(room.name) ? 'server_rack' : 'crates';
        room.props.push(
          makeProp(
            propType,
            x + 0.35,
            y + 0.35,
            Math.min(1.6, w - 0.6),
            Math.min(1.2, h - 0.6),
            propType === 'server_rack' ? 'Encrypted Server Racks' : eraStyle.storageContainers
          )
        );
        if (w >= 4 && h >= 3) {
          room.props.push(makeProp(propType, x + w - 1.6, y + h - 1.3, 1.2, 0.9, propType === 'server_rack' ? 'Backup UPS & Fibre Patch' : 'Palletized Stock'));
        }
      } else {
        const propType = rng.chance(0.5) ? 'barrels' : 'crates';
        room.props.push(makeProp(propType, x + 0.35, y + 0.35, Math.min(1.4, w - 0.6), Math.min(1.2, h - 0.6), propType === 'barrels' ? eraStyle.storageContainers : 'Crates & Sacks'));
        if (w >= 4 && h >= 3) {
          room.props.push(makeProp('crates', x + w - 1.5, y + h - 1.3, 1.1, 0.9, 'Cargo'));
        }
      }
      return;
    }

    if (kind === 'cell') {
      room.props.push(makeProp('bed', x + 0.3, y + 0.3, 1.0, 0.65, isModern ? 'Steel Cell Bunk & Bench' : 'Straw Pallet'));
    }
  }

  /**
   * Generate a grounded, building-function & era-specific surrounding parcel/yard
   * in the same 5-ft / 1.5 m building-grid coordinate space (so interior coords never shift!).
   */
  function generateBuildingParcel(building, archetype, cols, rows, floors, cultureId, originEra, rng) {
    const tid = building.typeId;
    const hasCellar = floors.some((f) => f.level < 0);
    const isArid =
      cultureId === 'persian' ||
      cultureId === 'egyptian' ||
      cultureId === 'islamic_caliphate' ||
      cultureId === 'middle_eastern_gulf';
    const isTimberCulture = cultureId === 'celtic' || cultureId === 'norse_north' || cultureId === 'eastern_frontier';
    const isMedieval = originEra === 'medieval';
    const isEarlyModern = originEra === 'early_modern';
    const isIndustrial = originEra === 'industrial';
    const isModern = originEra === 'modern';

    let padLeft = 2;
    let padRight = 2;
    let padTop = 3;
    const streetDepth = 2;
    const apronDepth = 1;
    let padBottom = apronDepth + streetDepth; // 3 squares (1 sq front apron + 2 sq street)

    let surface = isArid ? 'sand_gravel' : 'packed_earth';
    let streetSurface = isModern
      ? 'asphalt'
      : isIndustrial
        ? 'granite_setts'
        : isEarlyModern || isMedieval
          ? 'cobbles'
          : isArid
            ? 'packed_dirt'
            : cultureId === 'roman' || cultureId === 'greek'
              ? 'flagstones'
              : 'packed_dirt';
    let enclosure = {
      kind: isModern
        ? 'open'
        : isIndustrial
          ? 'iron_railings'
          : isTimberCulture
            ? 'timber_fence'
            : 'stone_wall',
      label: isModern
        ? 'Concrete Curb & Property Line'
        : isIndustrial
          ? 'Wrought-Iron Railings & Low Brick Wall'
          : isTimberCulture
            ? 'Heavy Timber Plank Fence'
            : 'Mortared Stone Yard Wall'
    };

    const props = [];
    const addYProp = (type, x, y, w, h, label) => {
      props.push(Object.assign(makeProp(type, Number(x.toFixed(2)), Number(y.toFixed(2)), w, h, label), { isYard: true }));
    };

    if (isModern) {
      // --- MODERN ERA PARCELS & YARDS (Asphalt Streets, Parking Lots, Concrete Plazas, Suburban Lawns) ---
      if (archetype === 'office_tower') {
        padLeft = 3;
        padRight = 3;
        padTop = 4;
        surface = 'concrete_plaza';
        enclosure = { kind: 'open', label: 'Concrete Civic Plaza & Security Bollards' };
        addYProp('tree', -2.4, rows - 1.2, 1.6, 1.6, 'Plaza Street Tree & Planter');
        addYProp('tree', cols + 0.8, rows - 1.2, 1.6, 1.6, 'Plaza Street Tree & Planter');
        addYProp('bike_rack', 0.4, rows + 0.15, 2.2, 0.7, 'Commuter Bike Rack & Bollards');
        addYProp('car', 0.6, -3.2, 2.4, 1.4, 'Executive Town Car');
        addYProp('car', Math.max(3.6, cols * 0.45), -3.2, 2.4, 1.4, 'Courier Delivery Van');
        addYProp('dumpster', cols - 2.2, -3.3, 1.8, 1.3, 'Commercial Trash & Recycling Compactor');
        addYProp('hvac', -2.4, -3.2, 1.8, 1.8, 'Exterior Transformer & Chiller Pad');
        addYProp('bench', cols + 0.7, Math.max(1.0, rows * 0.4), 1.6, 0.8, 'Concrete Plaza Bench');
      } else if (archetype === 'insula' || archetype === 'tavern') {
        padLeft = 2;
        padRight = 3;
        padTop = 4;
        surface = 'asphalt_lot';
        enclosure = { kind: 'low_hedge', label: 'Trimmed Hedge & Concrete Curbing' };
        addYProp('car', 0.5, -3.2, 2.3, 1.4, archetype === 'tavern' ? 'Hotel Guest Sedan' : 'Resident Sedan');
        addYProp('car', Math.max(3.4, cols * 0.42), -3.2, 2.3, 1.4, 'Parked Compact SUV');
        if (cols >= 9) addYProp('car', cols - 2.6, -3.2, 2.3, 1.4, 'Parked Sedan');
        addYProp('dumpster', cols + 0.5, -2.8, 1.9, 1.4, 'Enclosed Waste Dumpster');
        addYProp('tree', -padLeft + 0.3, -2.8, 1.5, 1.5, 'Landscaped Shade Tree');
        addYProp('bike_rack', 0.5, rows + 0.15, 2.0, 0.7, 'Sidewalk Bike Rack & Planter');
        addYProp('hvac', cols + 0.5, 1.0, 1.8, 1.6, 'Ground Utility & HVAC Pad');
      } else if (archetype === 'domus') {
        padLeft = 2;
        padRight = 3;
        padTop = 4;
        surface = 'suburban_lawn';
        enclosure = { kind: 'wood_privacy_fence', label: '6-ft Cedar Privacy Fence' };
        addYProp('patio_pool', 0.6, -3.4, Math.min(4.8, cols * 0.48), 2.4, 'Backyard Concrete Patio & Swimming Pool');
        addYProp('garden_bed', Math.max(5.8, cols - 3.6), -3.2, 3.0, 1.9, 'Landscaped Backyard Lawn & Flowerbeds');
        addYProp('car', -padLeft + 0.25, rows - 2.6, 1.5, 2.5, 'Driveway Parked SUV');
        addYProp('tree', cols + 0.7, -2.8, 1.8, 1.8, 'Mature Backyard Maple / Palm');
        addYProp('tree', cols + 0.7, Math.max(2.0, rows - 2.5), 1.7, 1.7, 'Front Yard Ornamental Tree');
        addYProp('table', Math.max(1.2, cols * 0.3), -1.0, 1.8, 0.9, 'Outdoor Patio Grill & Dining Set');
      } else if (archetype === 'cottage') {
        padLeft = 2;
        padRight = 2;
        padTop = 3;
        surface = 'suburban_lawn';
        enclosure = { kind: 'wood_privacy_fence', label: 'Suburban Timber Yard Fence' };
        addYProp('car', -padLeft + 0.25, rows - 2.5, 1.45, 2.4, 'Driveway Parked Car');
        addYProp('garden_bed', 0.5, -2.5, Math.min(3.4, cols * 0.48), 1.8, 'Backyard Lawn & Vegetable Planters');
        addYProp('table', Math.max(4.2, cols - 2.4), -2.3, 1.6, 1.0, 'Backyard Deck & Picnic Table');
        addYProp('tree', cols + 0.25, -2.4, 1.5, 1.5, 'Backyard Shade Tree');
        addYProp('hvac', cols + 0.3, Math.max(0.8, rows - 2.2), 1.2, 1.2, 'AC Condenser Unit');
      } else if (archetype === 'police_fire_hq' || archetype === 'military') {
        padLeft = 3;
        padRight = 3;
        padTop = 4;
        surface = 'asphalt_lot';
        enclosure = { kind: 'chain_link', label: '8-ft Chain-Link Security Fence & Automated Gate' };
        addYProp('truck', 0.6, -3.3, 3.4, 1.7, 'Emergency Rescue / SWAT Truck');
        addYProp('car', Math.max(4.6, cols * 0.48), -3.2, 2.4, 1.4, 'Marked Patrol Cruiser 1');
        addYProp('car', cols + 0.5, 0.8, 1.7, 2.7, 'Marked Patrol Cruiser 2');
        addYProp('sentry_box', 0.4, rows + 0.1, 1.3, 0.85, 'Automated Security Gate Booth');
        addYProp('hvac', -2.3, -3.0, 1.8, 1.8, 'Emergency Backup Generator & Radio Mast');
        addYProp('dumpster', -2.3, 1.2, 1.6, 1.8, 'Secure Evidence / Waste Container');
      } else if (archetype === 'hospital') {
        padLeft = 3;
        padRight = 3;
        padTop = 4;
        surface = 'asphalt_lot';
        enclosure = { kind: 'open', label: 'Hospital Grounds & Ambulance Drop-Off Loop' };
        addYProp('truck', 0.5, rows + 0.1, 3.2, 1.4, 'Emergency Ambulance Bay');
        addYProp('car', 0.8, -3.2, 2.4, 1.4, 'Staff Physician Parking');
        addYProp('car', Math.max(3.8, cols * 0.45), -3.2, 2.4, 1.4, 'Visitor Parking');
        addYProp('hvac', cols + 0.5, -2.8, 2.0, 2.0, 'Liquid Oxygen Tank & Backup Generator');
        addYProp('tree', -2.4, -2.6, 1.8, 1.8, 'Healing Garden Shade Tree');
        addYProp('dumpster', -2.4, 1.0, 1.7, 1.6, 'Biohazard & Medical Waste Enclosure');
      } else if (archetype === 'rail_station' || tid === 'airport_heliport') {
        padLeft = 3;
        padRight = 3;
        padTop = 4;
        surface = 'asphalt_lot';
        enclosure = { kind: 'chain_link', label: 'Security Perimeter Fence & Bollards' };
        if (tid === 'airport_heliport') {
          addYProp('helipad', 0.8, -3.6, 3.2, 3.2, 'Secondary Tarmac Helipad (H)');
          addYProp('truck', cols - 3.8, -3.2, 3.2, 1.6, 'Aviation Fuel & Baggage Tug');
        } else {
          addYProp('truck', 0.6, -3.2, 3.4, 1.6, 'City Transit Shuttle Bus');
          addYProp('car', Math.max(4.6, cols * 0.5), -3.2, 2.4, 1.4, 'Taxi & Rideshare Drop-Off');
        }
        addYProp('bike_rack', 0.5, rows + 0.15, 2.4, 0.7, 'Commuter Bike Dock & Shelter');
        addYProp('hvac', cols + 0.5, 0.8, 2.0, 1.8, 'Substation Transformer Pad');
      } else if (archetype === 'steam_factory' || archetype === 'warehouse' || archetype === 'extractive_yard') {
        padLeft = 3;
        padRight = 3;
        padTop = 4;
        surface = 'asphalt_lot';
        enclosure = { kind: 'chain_link', label: 'Industrial Chain-Link Security Fence' };
        addYProp('truck', 0.6, -3.3, 3.8, 1.7, 'Freight Semi / Delivery Box Truck');
        addYProp('crates', Math.max(5.0, cols - 3.2), -3.2, 2.8, 1.8, 'Intermodal Shipping Container');
        addYProp('dumpster', cols + 0.5, -2.8, 2.0, 1.5, 'Roll-Off Industrial Dumpster');
        addYProp('car', cols + 0.6, 1.0, 1.6, 2.6, 'Employee Parked Car');
        addYProp('hvac', -2.3, -2.8, 1.8, 1.8, 'High-Voltage Transformer & Chiller');
      } else {
        // Modern Civic Halls, Schools/Museums/Libraries, Banks, Stadiums, Cafés, Retail Shops, Temples
        padLeft = 2;
        padRight = 3;
        padTop = 4;
        surface = ['civic_hall', 'school', 'temple', 'oval_arena'].includes(archetype) ? 'concrete_plaza' : 'asphalt_lot';
        enclosure = {
          kind: ['civic_hall', 'school', 'temple', 'oval_arena'].includes(archetype) ? 'open' : 'low_hedge',
          label: ['civic_hall', 'school', 'temple', 'oval_arena'].includes(archetype) ? 'Public Concrete Plaza & Bollards' : 'Paved Parking & Landscaped Curb'
        };
        addYProp('car', 0.6, -3.1, 2.3, 1.4, 'Parked Customer / Visitor Car');
        if (cols >= 8) addYProp('car', Math.max(3.4, cols * 0.48), -3.1, 2.3, 1.4, 'Parked Vehicle');
        addYProp('tree', -padLeft + 0.3, -3.0, 1.5, 1.5, 'Street Tree & Planter');
        addYProp('tree', cols + 0.6, -3.0, 1.6, 1.6, 'Plaza Shade Tree');
        addYProp('bike_rack', 0.5, rows + 0.15, 2.0, 0.7, 'Sidewalk Bike Rack');
        addYProp('dumpster', cols + 0.6, 0.8, 1.8, 1.4, 'Service Alley Dumpster');
        addYProp('bench', Math.max(3.2, cols - 2.6), rows + 0.15, 1.8, 0.65, 'Concrete Street Bench');
      }
    } else if (isIndustrial && (archetype === 'steam_factory' || archetype === 'rail_station' || archetype === 'insula' || archetype === 'domus' || archetype === 'hospital')) {
      // --- INDUSTRIAL ERA SPECIALIZED PARCELS (Brick Walls, Iron Railings, Smokestacks, Coal Bunkers, Gas Lamps) ---
      if (archetype === 'steam_factory') {
        padLeft = 3;
        padRight = 3;
        padTop = 4;
        surface = 'cobbles';
        enclosure = { kind: 'stone_wall', label: 'High Red-Brick Factory Wall & Iron Gate' };
        addYProp('smokestack', -2.3, -3.2, 1.9, 1.9, 'Tall Brick Factory Smokestack Base');
        addYProp('charcoal_pile', 0.6, -3.2, 2.8, 1.8, 'Bituminous Coal Bunker & Shovels');
        addYProp('wagon', Math.max(4.0, cols - 3.4), -3.1, 2.8, 1.6, 'Heavy Iron-Wheeled Freight Dray');
        addYProp('crane', cols + 0.6, 0.8, 1.9, 1.9, 'Cast-Iron Steam Hoist & Loading Platform');
        addYProp('gas_lamp', 0.4, rows + 0.2, 0.7, 0.7, 'Cast-Iron Gas Streetlamp');
      } else if (archetype === 'rail_station') {
        padLeft = 3;
        padRight = 3;
        padTop = 3;
        surface = 'cobbles';
        enclosure = { kind: 'iron_railings', label: 'Cast-Iron Station Forecourt Railings' };
        addYProp('wagon', 0.6, rows + 0.1, 2.6, 1.3, 'Horse-Drawn Hackney Cab & Omnibus');
        addYProp('crates', cols + 0.5, 0.8, 2.0, 2.4, 'Rail Freight & Mail Sacks');
        addYProp('gas_lamp', cols - 1.2, rows + 0.2, 0.7, 0.7, 'Station Forecourt Gas Lamp');
        addYProp('gas_lamp', -2.0, rows + 0.2, 0.7, 0.7, 'Station Forecourt Gas Lamp');
      } else if (archetype === 'insula') {
        padLeft = 2;
        padRight = 2;
        padTop = 3;
        surface = 'cobbles';
        enclosure = { kind: 'stone_wall', label: 'Soot-Stained Brick Tenement Yard Wall' };
        addYProp('well', 0.7, -2.4, 1.3, 1.3, 'Cast-Iron Yard Water Standpipe');
        addYProp('laundry_line', Math.max(2.6, cols * 0.36), -2.3, Math.min(3.6, cols * 0.42), 1.0, 'Tenement Clotheslines');
        addYProp('outhouse', cols - 1.8, -2.5, 1.4, 1.3, 'Brick Communal Ash-Pit & Privy');
        addYProp('charcoal_pile', -padLeft + 0.3, 0.8, 1.3, 1.6, 'Coal Delivery Chute & Bin');
        addYProp('gas_lamp', 0.4, rows + 0.2, 0.7, 0.7, 'Street Gaslamp');
      } else if (archetype === 'domus') {
        padLeft = 2;
        padRight = 3;
        padTop = 4;
        surface = 'grass_garden';
        enclosure = { kind: 'iron_railings', label: 'Wrought-Iron Townhouse Railings & Brick Garden Wall' };
        addYProp('garden_bed', 0.6, -3.2, Math.min(3.8, cols * 0.44), 2.0, 'Manicured Victorian Conservatory Lawn');
        addYProp('stable_shed', cols + 0.4, 0.5, 2.2, Math.min(3.6, rows - 1.2), 'Brick Coach House & Mews');
        addYProp('wagon', Math.max(4.8, cols - 3.0), -3.0, 2.5, 1.4, 'Private Brougham Carriage');
        addYProp('tree', -padLeft + 0.3, -2.8, 1.6, 1.6, 'Ornamental Garden Elm');
        addYProp('gas_lamp', 0.4, rows + 0.2, 0.7, 0.7, 'Brass & Iron Entry Gaslamp');
      } else {
        // Industrial Hospital
        padLeft = 3;
        padRight = 3;
        padTop = 4;
        surface = 'grass_garden';
        enclosure = { kind: 'iron_railings', label: 'Wrought-Iron Hospital Grounds Railings' };
        addYProp('garden_bed', 0.6, -3.2, Math.min(4.2, cols * 0.48), 2.0, 'Convalescent Walk & Medicinal Beds');
        addYProp('wagon', cols + 0.5, 0.8, 2.0, 3.0, 'Horse-Drawn Municipal Ambulance');
        addYProp('tree', -2.3, -2.8, 1.7, 1.7, 'Hospital Courtyard Plane Tree');
        addYProp('gas_lamp', 0.5, rows + 0.2, 0.7, 0.7, 'Entrance Gaslamp');
      }
    } else if (archetype === 'tavern') {
      padRight = 3;
      padTop = 4;
      surface = isArid ? 'sand_gravel' : 'cobbles';
      enclosure = { kind: 'stone_wall', label: 'Walled Stable & Coaching Yard' };
      addYProp('hitching_post', 0.4, rows + 0.15, Math.min(2.4, Math.max(1.5, cols * 0.25)), 0.7, 'Horse Hitching Rail & Water Trough');
      addYProp('stable_shed', cols + 0.4, 0.4, 2.2, Math.min(4.2, Math.max(2.6, rows - 1)), 'Covered Timber Stables & Tack Shed');
      addYProp('wagon', 0.6, -2.6, 2.6, 1.5, 'Parked Merchant Wagon');
      addYProp('well', Math.max(3.6, cols * 0.55), -2.4, 1.3, 1.3, 'Courtyard Stone Well');
      addYProp('barrels', cols - 2.0, -3.5, 1.6, 1.2, isMedieval ? 'Empty Ale & Wine Casks' : 'Stacked Wine Amphorae');
      addYProp('outhouse', -padLeft + 0.35, -padTop + 0.35, 1.3, 1.2, 'Timber Privy / Outhouse');
    } else if (tid === 'blacksmith' || tid === 'armorer_fletcher') {
      padRight = 3;
      padTop = 3;
      surface = 'sand_gravel';
      enclosure = { kind: 'timber_fence', label: 'Stout Timber Yard Fence' };
      addYProp('charcoal_pile', 0.5, -2.4, 2.2, 1.6, 'Charcoal & Coal Heap');
      addYProp('crates', Math.max(3.2, cols * 0.55), -2.3, 1.8, 1.3, 'Scrap Iron & Ingot Bin');
      addYProp('stable_shed', cols + 0.4, 0.5, 2.2, Math.min(3.5, rows - 1.2), 'Open Forge Lean-to & Grindstone');
      addYProp('woodpile', -padLeft + 0.35, 0.6, 1.3, 2.2, 'Stacked Firewood Cord');
      addYProp('hitching_post', cols - 2.4, rows + 0.15, 2.0, 0.7, 'Shoeing Hitching Post');
    } else if (tid === 'tanner' || tid === 'fuller_dyer') {
      padRight = 3;
      padTop = 4;
      surface = 'packed_earth';
      enclosure = { kind: 'timber_fence', label: 'Board Fence (Odor Screen)' };
      const isTanner = tid === 'tanner';
      addYProp('drying_rack', 0.4, -3.3, Math.min(3.4, cols * 0.45), 1.1, isTanner ? 'Outdoor Hide-Stretching Racks' : 'Cloth Tentering & Drying Frames');
      addYProp('drying_rack', 0.4, -1.7, Math.min(3.4, cols * 0.45), 1.1, isTanner ? 'Curing Pelts Frame' : 'Dyed Wool Drying Line');
      addYProp('vat', cols + 0.45, 0.6, 2.0, 2.2, isTanner ? 'Outdoor Lime & Runoff Pit' : 'Rinsing & Waste Drainage Basin');
      addYProp('well', Math.max(4.2, cols - 2.0), -2.8, 1.4, 1.4, 'Workyard Water Cistern');
      addYProp('barrels', -padLeft + 0.35, 0.6, 1.3, 1.8, isTanner ? 'Oak-Bark Tanning Casks' : 'Alum & Dye Pigment Casks');
    } else if (archetype === 'temple' || archetype === 'monastery' || archetype === 'round_sanctuary') {
      padLeft = 3;
      padRight = 3;
      padTop = 4;
      surface = archetype === 'monastery' ? 'grass_garden' : 'flagstones';
      enclosure = { kind: 'stone_wall', label: isMedieval ? 'Low Dressed-Stone Precinct Wall & Iron Gate' : 'Sacred Temenos Stone Wall' };
      addYProp('garden_bed', 0.5, -3.3, Math.min(3.6, cols * 0.42), 2.1, archetype === 'monastery' ? 'Monastic Medicinal & Herb Garden' : 'Sacred Precinct Grove');
      addYProp('well', cols - 2.2, -2.8, 1.5, 1.5, isMedieval ? 'Cloister Fountain & Well' : 'Purification Basin');
      addYProp('tree', -2.3, -2.8, 1.8, 1.8, isArid ? 'Date Palm / Olive Tree' : 'Ancient Shade Yew / Cypress');
      addYProp('tree', cols + 0.7, -2.8, 1.8, 1.8, isArid ? 'Courtyard Cypress Tree' : 'Old Sanctuary Oak');
      if (isMedieval) {
        addYProp('grave_stones', cols + 0.5, 1.0, 2.1, Math.min(4.0, rows - 1.8), 'Churchyard Memorial Stones & Crypt Markers');
      } else {
        addYProp('altar', cols + 0.6, 1.2, 1.8, 1.6, 'Outdoor Votive Offering Altar');
      }
      addYProp('bench', -2.3, rows * 0.45, 1.6, 0.75, 'Pilgrims\' Stone Bench');
    } else if (archetype === 'military') {
      padLeft = 3;
      padRight = 3;
      padTop = 4;
      surface = 'sand_gravel';
      enclosure = { kind: 'palisade', label: 'Fortified Perimeter Wall & Gate' };
      addYProp('sentry_box', 0.5, rows + 0.1, 1.3, 0.85, 'Gatehouse Sentry Post');
      addYProp('training_dummy', 0.8, -3.2, 2.6, 1.6, 'Pell Posts & Archery Butt');
      addYProp('hitching_post', cols - 3.2, -3.1, 2.6, 1.0, 'Cavalry Hitching Rail & Trough');
      addYProp('wagon', cols + 0.5, 0.8, 2.1, 3.0, 'Garrison Supply & Prisoner Wagon');
      addYProp('well', -2.3, -2.6, 1.4, 1.4, 'Garrison Cistern Well');
      addYProp('woodpile', -2.3, 1.2, 1.5, 2.2, 'Stacked Brazier Fuelwood');
    } else if (archetype === 'domus' || archetype === 'round_hall') {
      padLeft = 2;
      padRight = 3;
      padTop = 4;
      surface = 'grass_garden';
      enclosure = { kind: isTimberCulture ? 'timber_fence' : 'stone_wall', label: 'Walled Private Garden Perimeter' };
      addYProp('garden_bed', 0.5, -3.3, Math.min(3.5, cols * 0.4), 2.1, 'Walled Kitchen & Herb Garden');
      addYProp('garden_bed', Math.max(4.4, cols * 0.52), -3.3, Math.min(3.4, cols * 0.36), 2.1, 'Ornamental Rose / Olive Beds');
      addYProp('well', cols + 0.6, 0.8, 1.4, 1.4, 'Private Stone Well');
      addYProp('tree', cols + 0.6, Math.max(3.0, rows - 2.6), 1.8, 1.8, 'Garden Shade Tree');
      addYProp('bench', -padLeft + 0.35, -2.5, 1.4, 0.75, 'Garden Stone Bench');
      addYProp('outhouse', -padLeft + 0.35, 0.6, 1.3, 1.3, 'Servants\' Privy & Wood Shed');
    } else if (archetype === 'cottage' || archetype === 'roundhouse') {
      padLeft = 2;
      padRight = 2;
      padTop = 3;
      surface = 'grass_garden';
      enclosure = { kind: 'wattle_fence', label: 'Woven Wattle & Stake Fence' };
      addYProp('garden_bed', 0.4, -2.5, Math.min(3.2, cols * 0.52), 1.7, 'Family Vegetable Patch');
      addYProp('coop_pen', Math.max(3.8, cols - 2.2), -2.4, 1.8, 1.5, 'Poultry Coop & Livestock Pen');
      addYProp('woodpile', -padLeft + 0.35, 0.5, 1.3, 2.0, 'Stacked Firewood Pile');
      addYProp('outhouse', cols + 0.35, -2.4, 1.3, 1.2, 'Timber Outhouse');
      addYProp('tree', cols + 0.3, Math.max(1.0, rows - 2.2), 1.5, 1.5, 'Yard Apple / Olive Tree');
    } else if (archetype === 'insula') {
      padLeft = 2;
      padRight = 2;
      padTop = 3;
      surface = 'cobbles';
      enclosure = { kind: 'stone_wall', label: 'Neighboring Tenement Wall' };
      addYProp('well', 0.8, -2.4, 1.4, 1.4, 'Communal Tenement Well');
      addYProp('laundry_line', Math.max(2.8, cols * 0.38), -2.3, Math.min(3.6, cols * 0.42), 1.0, 'Communal Laundry Drying Lines');
      addYProp('outhouse', cols - 1.8, -2.5, 1.4, 1.3, 'Shared Latrine & Waste Pit');
      addYProp('crates', -padLeft + 0.35, 0.8, 1.3, 2.0, 'Tenants\' Handcarts & Crates');
    } else if (archetype === 'shipyard' || archetype === 'extractive_yard' || archetype === 'round_lighthouse') {
      padLeft = 3;
      padRight = 3;
      padTop = 3;
      surface = 'sand_gravel';
      enclosure = { kind: 'open', label: 'Open Working Apron & Timber Posts' };
      addYProp('crane', cols + 0.6, 0.8, 1.8, 1.8, 'Heavy Timber Loading Crane / Capstan');
      addYProp('woodpile', 0.5, -2.5, Math.min(4.0, cols * 0.45), 1.6, tid === 'quarry_mine' ? 'Dressed Ashlar Stone Blocks' : 'Seasoned Keel & Beam Stacks');
      addYProp('wagon', Math.max(4.8, cols - 3.2), -2.4, 2.6, 1.5, 'Heavy Timber / Stone Haul Cart');
      addYProp('barrels', -2.3, 0.8, 1.6, 1.8, 'Pitch, Tar & Rope Barrels');
    } else if (archetype === 'warehouse' || tid === 'bakery' || tid === 'oil_wine_press') {
      padLeft = 2;
      padRight = 3;
      padTop = 3;
      surface = 'cobbles';
      enclosure = { kind: 'stone_wall', label: 'Stone Delivery Yard Wall' };
      addYProp('wagon', 0.6, -2.5, 2.8, 1.6, 'Loading Delivery Wagon');
      addYProp(tid === 'bakery' ? 'woodpile' : 'barrels', cols + 0.45, 0.6, 2.0, 2.4, tid === 'bakery' ? 'Oven Firewood Cord' : 'Stacked Trade Casks & Sacks');
      addYProp('well', Math.max(4.0, cols - 2.0), -2.4, 1.3, 1.3, 'Yard Water Well');
      addYProp('crates', -padLeft + 0.35, 0.8, 1.3, 2.0, 'Staging Crates & Bales');
    } else {
      // Civic halls, schools, clinics, banks, baths, arenas, cookshops, general workshops
      padLeft = 2;
      padRight = 2;
      padTop = 3;
      surface = ['civic_hall', 'school', 'bank', 'baths', 'oval_arena'].includes(archetype) ? 'flagstones' : 'packed_earth';
      enclosure = {
        kind: ['civic_hall', 'bank', 'baths', 'school'].includes(archetype) ? 'stone_wall' : isTimberCulture ? 'timber_fence' : 'stone_wall',
        label: ['civic_hall', 'bank', 'baths', 'school'].includes(archetype) ? 'Low Dressed-Stone Parapet' : 'Backyard Service Wall'
      };
      if (archetype === 'clinic') {
        addYProp('garden_bed', 0.5, -2.5, Math.min(3.6, cols * 0.5), 1.8, 'Apothecary Medicinal Herb Garden');
        addYProp('well', cols - 2.0, -2.4, 1.3, 1.3, 'Clean Spring Well');
      } else if (archetype === 'bank') {
        addYProp('sentry_box', 0.4, rows + 0.1, 1.3, 0.85, 'Hired Vault Guard Post');
        addYProp('wagon', 0.8, -2.5, 2.5, 1.5, 'Iron-Banded Bullion Cart');
      } else if (archetype === 'baths') {
        addYProp('woodpile', 0.5, -2.5, Math.min(3.8, cols * 0.48), 1.6, 'Hypocaust Furnace Fuelwood Yard');
        addYProp('well', cols - 2.2, -2.4, 1.4, 1.4, 'Water Supply Cistern');
      } else if (archetype === 'civic_hall' || archetype === 'school' || archetype === 'oval_arena') {
        addYProp('tree', -padLeft + 0.3, -2.5, 1.5, 1.5, 'Civic Shade Tree');
        addYProp('tree', cols + 0.25, -2.5, 1.5, 1.5, 'Civic Shade Tree');
        addYProp('bench', Math.max(1.0, cols * 0.35), -2.2, 2.2, 0.75, 'Public Stone Bench');
      } else {
        addYProp('well', 0.6, -2.3, 1.3, 1.3, 'Backyard Well');
        addYProp('woodpile', Math.max(2.6, cols - 2.4), -2.3, 1.8, 1.3, 'Fuelwood & Supplies Stack');
        addYProp('outhouse', -padLeft + 0.35, -2.5, 1.3, 1.2, 'Timber Privy');
      }
    }

    // Add exterior cellar bulkhead hatch in rear/side yard whenever the building has a cellar (historic eras)!
    if (hasCellar && !isModern && archetype !== 'oval_arena' && archetype !== 'temple' && archetype !== 'monastery') {
      addYProp('bulkhead', -padLeft + 0.35, Math.max(0.5, rows - 2.4), 1.35, 1.6, 'Sloped Cellar Bulkhead Doors');
    }

    const totalCols = cols + padLeft + padRight;
    const totalRows = rows + padTop + padBottom;
    const streetY = rows + apronDepth;
    const rearGateX = Math.max(1, Math.floor(cols * 0.5));

    const zones = [
      {
        id: 'yard-rear',
        name: isModern
          ? surface === 'suburban_lawn'
            ? 'Backyard & Patio'
            : surface === 'concrete_plaza'
              ? 'Rear Service Drive & Plaza'
              : 'Rear Parking Lot & Service Bay'
          : 'Rear Yard & Service Area',
        kind: 'yard',
        x: -padLeft,
        y: -padTop,
        w: totalCols,
        h: padTop
      },
      { id: 'yard-left', name: isModern ? 'West Driveway / Sidewalk' : 'West Side Alley', kind: 'alley', x: -padLeft, y: 0, w: padLeft, h: rows + apronDepth },
      { id: 'yard-right', name: isModern ? 'East Side Lot / Service Alley' : 'East Side Yard', kind: 'alley', x: cols, y: 0, w: padRight, h: rows + apronDepth },
      { id: 'yard-apron', name: isModern ? 'Concrete Sidewalk & Entry Plaza' : 'Front Entry Apron', kind: 'apron', x: 0, y: rows, w: cols, h: apronDepth },
      { id: 'yard-street', name: building.streetName || (isModern ? 'Paved City Avenue' : 'City Street'), kind: 'street', x: -padLeft, y: streetY, w: totalCols, h: streetDepth }
    ];

    return {
      padLeft,
      padRight,
      padTop,
      padBottom,
      apronDepth,
      streetDepth,
      streetY,
      totalCols,
      totalRows,
      totalWidthFeet: totalCols * CELL_FEET,
      totalDepthFeet: totalRows * CELL_FEET,
      surface,
      streetSurface,
      enclosure: Object.assign({ rearGateX }, enclosure),
      zones,
      props
    };
  }

  /**
   * Generate a multi-story deterministic floorplan for any placed city building.
   */
  function generateFloorplan(params) {
    const building = params.building;
    const manifest = params.manifest;
    const occupants = params.occupants || { staff: [], residents: [] };
    const factions = params.factions || [];

    if (!building || !manifest) {
      throw new Error('generateFloorplan requires { building, manifest }.');
    }

    const eraId = manifest.meta.eraId;
    const originEra = building.originEra || eraId;
    const eraStyle = getInteriorEraStyle(originEra);
    const cultureId = manifest.meta.cultureId || 'roman';
    const rng = CityGen.core
      .createRNG(manifest.meta.seed)
      .fork(`interior:${originEra}:${cultureId}:${building.id}`);

    const archetype = resolveArchetype(building);
    const footprintShape = building.shape || 'rect';
    const isRoundShape = footprintShape === 'round';
    const isOvalShape = footprintShape === 'oval';
    const isCourtyardShape = footprintShape === 'courtyard';

    // Determine tactical grid size strictly preserving the building's true city-map proportions (1 cell = 1.5 m = 5 ft)
    let cols = Math.round(building.width / CELL_METERS);
    let rows = Math.round(building.depth / CELL_METERS);

    if (isRoundShape) {
      const d = Math.max(6, Math.min(16, Math.round(Math.max(building.width, building.depth) / CELL_METERS)));
      cols = d;
      rows = d;
    } else if (isOvalShape) {
      cols = Math.max(12, Math.min(26, cols));
      rows = Math.max(10, Math.min(22, rows));
    } else if (isCourtyardShape) {
      cols = Math.max(9, Math.min(20, cols));
      rows = Math.max(8, Math.min(16, rows));
    } else {
      cols = Math.max(6, Math.min(22, cols));
      rows = Math.max(5, Math.min(18, rows));
    }

    const floors = [];
    const hasUnderworldLink =
      factions.some((f) => f.type === 'underworld') ||
      (occupants.staff || []).concat(occupants.residents || []).some((p) => p.employmentStatus === 'underworld');

    // Shared stairwell coordinates (aligned vertically across every connected floor!)
    const stairW = 2;
    const stairH = 2;
    const stairX = cols - stairW;
    const stairY = 0;

    function buildFloor(level, label, subtitle, rooms, doors, windows, isRoof, floorOpts) {
      let propSeq = 0;
      for (const rm of rooms) {
        if (!floorOpts || !floorOpts.skipAutoFurnish) {
          furnishRoom(rm, building, cultureId, rng, originEra);
        }
        for (const p of rm.props || []) {
          p.id = `fl${level}-p${propSeq++}`;
        }
      }
      doors.forEach((d, idx) => {
        d.id = `fl${level}-d${idx}`;
      });
      floors.push({
        level,
        label,
        subtitle,
        shape: isOvalShape ? 'oval' : isRoundShape ? 'round' : footprintShape,
        isRoof: Boolean(isRoof),
        isCircular: isRoundShape,
        isOval: isOvalShape,
        rooms,
        doors,
        windows: windows || []
      });
    }

    const isModernEra = originEra === 'modern';
    const isIndustrialEra = originEra === 'industrial';
    const isEarlyModernEra = originEra === 'early_modern';
    let totalStories = null;

    // --- ARCHETYPE BUILDERS ---
    if (archetype === 'oval_arena') {
      const isStadium = building.typeId === 'stadium_arena' || isModernEra;
      const isAmphitheatre = building.typeId === 'amphitheatre';
      const innerX = Math.max(3, Math.round(cols * 0.22));
      const innerY = Math.max(2, Math.round(rows * 0.22));
      const innerW = cols - innerX * 2;
      const innerH = rows - innerY * 2;

      if (isStadium) {
        totalStories = 3;
        const bRooms = [
          makeRoom('s-stair', 'Service Elevator & Tunnel', 'stairwell', cols - innerX - 1, Math.floor(rows * 0.5) - 1, 2, 2),
          makeRoom('s-tun', 'Players\' Tunnel & Staging Floor', 'hall', innerX, innerY, innerW, innerH),
          makeRoom('s-lock', 'Home & Away Locker Rooms', 'living', 1, Math.floor(rows * 0.5) - 2, Math.max(2, innerX - 1), 4),
          makeRoom('s-bcast', 'Broadcast Control & Security', 'office', innerX, 1, innerW, Math.max(1, innerY - 1))
        ];
        bRooms[0].props.push(makeProp('elevator', cols - innerX - 0.8, Math.floor(rows * 0.5) - 0.7, 1.6, 1.4, 'Service Elevator & Tunnel'));
        buildFloor(-1, 'Locker & Tunnel Level (B1)', 'Team Locker Rooms, Broadcast Control & Players\' Tunnel', bRooms, [
          makeDoor(innerX, Math.floor(rows * 0.5), 'v', 'wood'),
          makeDoor(Math.floor(cols * 0.5), innerY, 'h', 'wood')
        ], [], false);

        const fieldRm = makeRoom('s-field', 'Stadium Turf / Arena Court', 'courtyard', innerX, innerY, innerW, innerH, { isOpenAir: true });
        fieldRm.props.push(makeProp('dais', Math.floor(cols * 0.5) - 1.5, innerY - 1.1, 3.0, 0.9, 'VIP & Owners\' Box'));
        fieldRm.props.push(makeProp('elevator', cols - innerX - 0.8, Math.floor(rows * 0.5) - 0.7, 1.6, 1.4, 'Elevator Core'));
        const sN = makeRoom('s-seat-n', 'North Lower Bowl & Concourse', 'hall', innerX, 0, innerW, innerY);
        const sS = makeRoom('s-seat-s', 'South Concourse & Concessions', 'shop', innerX, innerY + innerH, innerW, rows - (innerY + innerH));
        const sW = makeRoom('s-seat-w', 'West Gate & Lower Tiers', 'hall', 0, innerY, innerX, innerH);
        const sE = makeRoom('s-seat-e', 'East Gate & Lower Tiers', 'hall', innerX + innerW, innerY, cols - (innerX + innerW), innerH);
        buildFloor(0, 'Field & Lower Bowl (1F)', 'Arena Turf, Concessions & Lower Seating Bowl', [fieldRm, sN, sS, sW, sE], [
          makeDoor(Math.floor(cols * 0.5), rows, 'h', 'main'),
          makeDoor(Math.floor(cols * 0.5), 0, 'h', 'main')
        ], [], false, { skipAutoFurnish: true });

        const uField = makeRoom('su-open', 'Open Bowl Overlook (Void)', 'courtyard', innerX, innerY, innerW, innerH, { isOpenAir: true });
        uField.props.push(makeProp('elevator', cols - innerX - 0.8, Math.floor(rows * 0.5) - 0.7, 1.6, 1.4, 'Elevator Core'));
        const uN = makeRoom('su-sky', 'Luxury Skyboxes & Press Box', 'office', innerX, 0, innerW, innerY);
        const uS = makeRoom('su-club', 'Upper Concourse & Club Lounge', 'hall', innerX, innerY + innerH, innerW, rows - (innerY + innerH));
        const uW = makeRoom('su-w', 'West Upper Deck', 'hall', 0, innerY, innerX, innerH);
        const uE = makeRoom('su-e', 'East Upper Deck', 'hall', innerX + innerW, innerY, cols - (innerX + innerW), innerH);
        buildFloor(1, 'Skyboxes & Upper Deck (2F)', 'Press Box, VIP Skyboxes & Upper Seating', [uField, uN, uS, uW, uE], [], [], false, { skipAutoFurnish: true });
      } else {
        if (isAmphitheatre) {
          const hRooms = [
            makeRoom('h-stair', 'Lift & Ramp Access', 'stairwell', cols - innerX - 1, Math.floor(rows * 0.5) - 1, 2, 2),
            makeRoom('h-pit', 'Hypogeum Central Machinery & Lift Pit', 'storage', innerX, innerY, innerW, innerH),
            makeRoom('h-cells', 'Gladiator Holding Cells', 'cell', 1, Math.floor(rows * 0.5) - 2, Math.max(2, innerX - 1), 4),
            makeRoom('h-beasts', 'Beast Pens & Armory', 'guard', innerX, 1, innerW, Math.max(1, innerY - 1))
          ];
          hRooms[0].props.push(makeProp('stairs_up', cols - innerX - 0.8, Math.floor(rows * 0.5) - 0.7, 1.6, 1.4, 'Ramp to Arena'));
          buildFloor(-1, 'Hypogeum (-1)', 'Subterranean Gladiator Pens & Arena Lifts', hRooms, [
            makeDoor(innerX, Math.floor(rows * 0.5), 'v', 'bars'),
            makeDoor(Math.floor(cols * 0.5), innerY, 'h', 'bars')
          ], [], false);
        }

        const arenaRoom = makeRoom(
          'o-arena',
          isAmphitheatre ? 'Sand Arena Floor' : 'Orchestra & Stage Pit',
          'courtyard',
          innerX,
          innerY,
          innerW,
          innerH,
          { isOpenAir: true }
        );
        if (isAmphitheatre) {
          arenaRoom.props.push(makeProp('dais', Math.floor(cols * 0.5) - 1.5, innerY - 1.1, 3.0, 0.9, 'Magistrate & Patron Box'));
          arenaRoom.props.push(makeProp('stairs_down', cols - innerX - 0.8, Math.floor(rows * 0.5) - 0.7, 1.6, 1.4, 'Hypogeum Trapdoor'));
        } else {
          arenaRoom.props.push(makeProp('dais', innerX + 0.5, innerY + innerH - 1.8, Math.max(3, innerW - 1), 1.5, 'Raised Stone Stage (Skene)'));
          arenaRoom.props.push(makeProp('altar', Math.floor(cols * 0.5) - 0.6, Math.floor(rows * 0.5) - 0.6, 1.2, 1.2, 'Thymele Altar'));
        }
        const seatingN = makeRoom('o-seat-n', 'North Tiered Cavea (Seating)', 'hall', innerX, 0, innerW, innerY);
        const seatingS = makeRoom('o-seat-s', isAmphitheatre ? 'South Tiered Cavea (Seating)' : 'Backstage & Dressing Wing', 'hall', innerX, innerY + innerH, innerW, rows - (innerY + innerH));
        const seatW = makeRoom('o-seat-w', 'West Vomitorium & Tiers', 'hall', 0, innerY, innerX, innerH);
        const seatE = makeRoom('o-seat-e', 'East Vomitorium & Tiers', 'hall', innerX + innerW, innerY, cols - (innerX + innerW), innerH);

        buildFloor(
          0,
          isAmphitheatre ? 'Arena & Cavea (1F)' : 'Theatre & Stage (1F)',
          isAmphitheatre ? 'Elliptical Amphitheatre & Tiered Seating' : 'Elliptical Classical Theatre & Skene',
          [arenaRoom, seatingN, seatingS, seatW, seatE],
          [
            makeDoor(Math.floor(cols * 0.5), rows, 'h', 'main'),
            makeDoor(Math.floor(cols * 0.5), 0, 'h', 'main')
          ],
          [],
          false,
          { skipAutoFurnish: true }
        );
      }
    } else if (archetype === 'round_lighthouse') {
      const cx = Math.floor(cols * 0.5);
      const cy = Math.floor(rows * 0.5);
      const gRm = makeRoom('lh-0', 'Tower Watchroom & Oil Store', 'guard', 1, 1, cols - 2, rows - 2);
      gRm.props.push(makeProp('barrels', 1.4, 1.6, 1.4, 1.2, 'Lamp Oil & Pitch Casks'));
      gRm.props.push(makeProp('desk', cx - 1.6, cy + 0.5, 1.4, 0.7, 'Signal Log Desk'));
      gRm.props.push(makeProp('stairs_up', cols - 3.0, cy - 0.8, 1.6, 1.5, 'Spiral Stairs Up'));
      buildFloor(0, 'Ground Floor (1F)', 'Circular Stone Tower Base & Oil Store', [gRm], [makeDoor(cx, rows, 'h', 'main')], [], false, { skipAutoFurnish: true });

      const f2Rm = makeRoom('lh-1', 'Keeper\'s Quarters & Winch Chamber', 'living', 1, 1, cols - 2, rows - 2);
      f2Rm.props.push(makeProp('bed', 1.6, cy - 0.8, 1.3, 0.8, 'Keeper\'s Bunk'));
      f2Rm.props.push(makeProp('crates', cx - 0.6, 1.4, 1.2, 0.9, 'Dry Firewood Hoist'));
      f2Rm.props.push(makeProp('stairs_down', cols - 3.0, cy - 1.6, 1.5, 1.2, 'Spiral Down'));
      f2Rm.props.push(makeProp('stairs_up', cols - 3.0, cy + 0.1, 1.5, 1.2, 'Spiral Up'));
      buildFloor(1, '2nd Floor (2F)', 'Pharos Keeper Quarters & Fuel Hoist', [f2Rm], [], [], false, { skipAutoFurnish: true });

      const f3Rm = makeRoom('lh-2', 'Beacon Brazier & Bronze Mirror Deck', 'sanctuary', 1, 1, cols - 2, rows - 2, { isOpenAir: true });
      f3Rm.props.push(makeProp('hearth', cx - 0.9, cy - 0.9, 1.8, 1.8, 'Signal Fire Brazier'));
      f3Rm.props.push(makeProp('stairs_down', cols - 3.0, cy - 0.8, 1.6, 1.5, 'Spiral Stairs Down'));
      buildFloor(2, 'Beacon Deck (3F)', 'Open Parapet & Great Signal Brazier', [f3Rm], [], [], true, { skipAutoFurnish: true });
    } else if (archetype === 'round_cistern') {
      const cRm = makeRoom('cis-0', building.typeId === 'public_fountain' ? 'Circular Fountain Pavilion' : 'Vaulted Aqueduct Cistern', 'bath', 1, 1, cols - 2, rows - 2, { isOpenAir: building.typeId === 'public_fountain' });
      const poolD = Math.max(2, cols - 4);
      cRm.props.push(makeProp('pool', (cols - poolD) * 0.5, (rows - poolD) * 0.5, poolD, poolD, building.typeId === 'public_fountain' ? 'Public Water Basin' : 'Deep Cistern Reservoir'));
      cRm.props.push(makeProp('pillar', 1.6, 1.6, 0.4, 0.4, 'Vault Pillar'));
      cRm.props.push(makeProp('pillar', cols - 2.0, 1.6, 0.4, 0.4, 'Vault Pillar'));
      cRm.props.push(makeProp('pillar', 1.6, rows - 2.0, 0.4, 0.4, 'Vault Pillar'));
      cRm.props.push(makeProp('pillar', cols - 2.0, rows - 2.0, 0.4, 0.4, 'Vault Pillar'));
      buildFloor(0, 'Basin Level', 'Circular Stone Reservoir & Colonnade', [cRm], [makeDoor(Math.floor(cols * 0.5), rows, 'h', 'arch')], [], false, { skipAutoFurnish: true });
    } else if (archetype === 'round_sanctuary' || archetype === 'round_hall' || archetype === 'roundhouse') {
      const isSanc = archetype === 'round_sanctuary';
      const isHall = archetype === 'round_hall';
      const rMain = makeRoom(
        'r0',
        isSanc ? 'Sacred Circular Sanctuary (Nemeton)' : isHall ? 'Chieftain\'s Timber Great Hall' : building.isResidential ? 'Central Hearth Hall' : `${building.typeName.split(' (')[0]} Floor`,
        isSanc ? 'sanctuary' : 'living',
        1,
        1,
        cols - 2,
        rows - 2
      );
      if (isSanc) {
        rMain.props.push(makeProp('altar', cols * 0.5 - 0.8, rows * 0.5 - 0.8, 1.6, 1.6, 'Sacred Altar & Offering Stone'));
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * Math.PI * 2;
          const pr = Math.min(cols, rows) * 0.32;
          rMain.props.push(makeProp('pillar', cols * 0.5 + Math.cos(ang) * pr - 0.22, rows * 0.5 + Math.sin(ang) * pr - 0.22, 0.44, 0.44, 'Carved Timber / Stone Pillar'));
        }
      } else {
        rMain.props.push(makeProp('hearth', cols * 0.5 - 0.65, rows * 0.5 - 0.65, 1.3, 1.3, 'Central Fire Pit'));
        if (isHall) {
          rMain.props.push(makeProp('dais', cols * 0.5 - 1.2, 1.4, 2.4, 1.0, 'Chieftain\'s High Seat'));
          rMain.props.push(makeProp('table', 1.6, rows * 0.5 - 1.2, 1.3, 2.2, 'Feast Bench & Table'));
          rMain.props.push(makeProp('table', cols - 2.9, rows * 0.5 - 1.2, 1.3, 2.2, 'Feast Bench & Table'));
        } else if (!building.isResidential) {
          rMain.props.push(makeProp('counter', cols * 0.5 - 1.1, rows - 2.4, 2.2, 0.7, 'Craft & Trade Counter'));
          rMain.props.push(makeProp('table', 1.7, 1.8, 1.4, 0.8, 'Workbench'));
          rMain.props.push(makeProp('barrels', cols - 2.9, 1.8, 1.1, 0.9, 'Supplies & Casks'));
        } else {
          rMain.props.push(makeProp('bed', 1.6, rows * 0.5 - 1.6, 1.3, 0.8, 'Sleeping Pallet'));
          rMain.props.push(makeProp('bed', cols - 2.9, rows * 0.5 - 1.6, 1.3, 0.8, 'Sleeping Pallet'));
          rMain.props.push(makeProp('table', cols * 0.5 - 0.7, 1.5, 1.4, 0.75, 'Loom & Bench'));
          rMain.props.push(makeProp('barrels', 1.8, rows - 2.7, 1.1, 0.9, 'Grain & Ale Casks'));
        }
      }
      buildFloor(
        0,
        'Ground Floor',
        isSanc ? 'Circular Sacred Enclosure' : isHall ? 'Circular Timber Great Hall' : 'Circular Wattle-and-Daub Roundhouse',
        [rMain],
        [makeDoor(Math.floor(cols * 0.5), rows, 'h', 'main')],
        [],
        false,
        { skipAutoFurnish: true }
      );
    } else if (archetype === 'cottage') {
      const splitX = Math.max(3, Math.floor(cols * 0.55));
      const splitY = Math.max(3, Math.floor(rows * 0.5));
      if (isModernEra) {
        const hasUpper = cols >= 8 && rows >= 7;
        const rooms = [
          makeRoom('r0', 'Open Living Room & Dining', 'living', 0, splitY, splitX, rows - splitY),
          makeRoom('r-kit', 'Modern Kitchen & Laundry', 'kitchen', 0, 0, splitX, splitY),
          makeRoom('r1', 'Primary Bedroom', 'bedroom', splitX, 0, cols - splitX - (hasUpper ? stairW : 0), splitY),
          makeRoom('r2', 'Full Bath & Utility Closet', 'bath', splitX, splitY, cols - splitX, rows - splitY)
        ];
        const doors = [
          makeDoor(Math.floor(splitX * 0.5), rows, 'h', 'main'),
          makeDoor(1, splitY, 'h', 'arch'),
          makeDoor(splitX, Math.floor(splitY * 0.5), 'v', 'wood'),
          makeDoor(splitX, splitY + Math.floor((rows - splitY) * 0.5), 'v', 'wood')
        ];
        if (hasUpper) {
          const st = makeRoom('r-stair', 'Stairwell', 'stairwell', stairX, stairY, stairW, splitY);
          st.props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.4, 'Up to 2F'));
          rooms.push(st);
          doors.push(makeDoor(stairX, splitY, 'h', 'wood'));
        }
        buildFloor(0, 'Ground Floor (1F)', 'Contemporary Family House / Townhouse', rooms, doors, [
          { x: 1, y: 0, orientation: 'h' },
          { x: cols - 2, y: rows, orientation: 'h' }
        ], false);
        if (hasUpper) {
          const uRooms = [
            makeRoom('u-stair', 'Upper Hall', 'stairwell', stairX, stairY, stairW, splitY),
            makeRoom('u-bed1', 'Master Bedroom', 'bedroom', 0, 0, splitX, rows),
            makeRoom('u-bed2', 'Second Bedroom / Home Office', 'office', splitX, splitY, cols - splitX, rows - splitY)
          ];
          uRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, 0.2, 1.6, 1.4, 'Down to 1F'));
          buildFloor(1, '2nd Floor (2F)', 'Upstairs Bedrooms & Home Office', uRooms, [
            makeDoor(stairX, splitY, 'h', 'wood'),
            makeDoor(splitX, Math.floor(rows * 0.5), 'v', 'wood')
          ], [{ x: 1, y: rows, orientation: 'h' }], false);
        }
      } else if (isIndustrialEra && cols >= 7) {
        const rooms = [
          makeRoom('r0', 'Front Parlor & Coal Hearth', 'living', 0, splitY, splitX, rows - splitY),
          makeRoom('r-kit', 'Back Scullery & Coal Range', 'kitchen', 0, 0, splitX, splitY),
          makeRoom('r-pantry', 'Coal Store & Pantry', 'storage', splitX, splitY, cols - splitX, rows - splitY),
          makeRoom('r-stair', 'Narrow Stair', 'stairwell', stairX, stairY, stairW, splitY)
        ];
        rooms[3].props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.4, 'Up to Bedrooms'));
        buildFloor(0, 'Ground Floor (1F)', 'Brick Worker\'s Rowhouse Parlor & Scullery', rooms, [
          makeDoor(Math.floor(splitX * 0.5), rows, 'h', 'main'),
          makeDoor(1, splitY, 'h', 'wood'),
          makeDoor(splitX, splitY + 1, 'v', 'wood'),
          makeDoor(stairX, splitY, 'h', 'wood')
        ], [{ x: 1, y: rows, orientation: 'h' }], false);
        const uRooms = [
          makeRoom('u-stair', 'Landing', 'stairwell', stairX, stairY, stairW, splitY),
          makeRoom('u-b1', 'Front Bedroom', 'bedroom', 0, splitY, cols, rows - splitY),
          makeRoom('u-b2', 'Back Bedroom', 'bedroom', 0, 0, cols - stairW, splitY)
        ];
        uRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, 0.2, 1.6, 1.4, 'Down to Parlor'));
        buildFloor(1, '2nd Floor (2F)', 'Rowhouse Sleeping Chambers', uRooms, [
          makeDoor(stairX, splitY, 'h', 'wood'),
          makeDoor(1, splitY, 'h', 'wood')
        ], [{ x: 1, y: rows, orientation: 'h' }], false);
      } else {
        const rooms = [
          makeRoom('r0', 'Main Hearth Room', 'living', 0, 0, splitX, rows),
          makeRoom('r1', 'Sleeping Chamber', 'bedroom', splitX, 0, cols - splitX, splitY),
          makeRoom('r2', 'Pantry & Tool Nook', 'storage', splitX, splitY, cols - splitX, rows - splitY)
        ];
        const doors = [
          makeDoor(Math.floor(splitX * 0.5), rows, 'h', 'main'),
          makeDoor(splitX, Math.floor(splitY * 0.5), 'v', 'wood'),
          makeDoor(splitX, splitY + Math.floor((rows - splitY) * 0.5), 'v', 'wood')
        ];
        const windows = [
          { x: 1, y: 0, orientation: 'h' },
          { x: cols - 2, y: 0, orientation: 'h' }
        ];
        buildFloor(0, 'Ground Floor', 'Modest Family Dwelling', rooms, doors, windows, false);

        // Egyptian/Persian flat roof terrace!
        if (cultureId === 'egyptian' || cultureId === 'persian') {
          const roofRooms = [
            makeRoom('rf0', 'Flat Mudbrick Roof Terrace', 'courtyard', 0, 0, cols, rows, { isOpenAir: true })
          ];
          roofRooms[0].props.push(makeProp('stairs_down', cols - 2, 0, 2, 1.5, 'Roof Ladder'));
          roofRooms[0].props.push(makeProp('crates', 0.6, 0.6, 1.2, 0.9, 'Drying Herbs & Mats'));
          floors.push({
            level: 1,
            label: 'Roof Terrace',
            subtitle: 'Open Mudbrick Sleeping & Drying Terrace',
            isRoof: true,
            isCircular: false,
            rooms: roofRooms,
            doors: [],
            windows: []
          });
          roofRooms[0].props.forEach((p, idx) => { p.id = `fl1-p${idx}`; });
        }
      }
    } else if (archetype === 'domus') {
      if (isModernEra) {
        const leftW = Math.max(4, Math.floor(cols * 0.34));
        const topH = Math.max(3, Math.floor(rows * 0.42));
        const hasBasement = rng.chance(0.6);
        if (hasBasement) {
          const bRooms = [
            makeRoom('b-stair', 'Basement Stairs', 'stairwell', stairX, stairY, stairW, topH),
            makeRoom('b-rec', 'Finished Rec Room & Home Theatre', 'living', 0, topH, cols, rows - topH),
            makeRoom('b-util', 'HVAC Furnace, Laundry & Safe', 'storage', 0, 0, cols - stairW, topH)
          ];
          bRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.4, 'Up to 1F'));
          bRooms[2].props.push(makeProp('hvac', 0.5, 0.5, 1.4, 1.2, 'Residential HVAC & Water Heater'));
          buildFloor(-1, 'Finished Basement (B1)', 'Rec Room, Mechanical & Safe', bRooms, [
            makeDoor(stairX, topH, 'h', 'wood'),
            makeDoor(2, topH, 'h', 'wood')
          ], [], false);
        }
        const gRooms = [
          makeRoom('g-garage', 'Attached Two-Car Garage', 'storage', 0, topH, leftW, rows - topH),
          makeRoom('g-living', 'Great Room & Open Living Area', 'living', leftW, topH, cols - leftW, rows - topH),
          makeRoom('g-kit', 'Chef\'s Kitchen & Dining Island', 'kitchen', 0, 0, leftW, topH),
          makeRoom('g-office', 'Private Home Office & Den', 'office', leftW, 0, cols - leftW - stairW, topH),
          makeRoom('g-stair', 'Foyer Stairwell', 'stairwell', stairX, stairY, stairW, topH)
        ];
        gRooms[0].props.push(makeProp('car', 0.6, topH + 0.8, Math.min(2.6, leftW - 1.2), Math.min(3.4, rows - topH - 1.4), 'Parked Family Sedan / SUV'));
        gRooms[4].props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.2, 'Up to 2F'));
        if (hasBasement) gRooms[4].props.push(makeProp('stairs_down', stairX + 0.2, topH - 1.3, 1.6, 1.1, 'Down to B1'));
        buildFloor(0, 'Ground Floor (1F)', 'Open Great Room, Chef\'s Kitchen, Office & Garage', gRooms, [
          makeDoor(leftW + Math.floor((cols - leftW) * 0.5), rows, 'h', 'main'),
          makeDoor(Math.floor(leftW * 0.5), rows, 'h', 'arch'),
          makeDoor(leftW, topH + 1, 'v', 'wood'),
          makeDoor(1, topH, 'h', 'arch'),
          makeDoor(leftW + 1, topH, 'h', 'wood'),
          makeDoor(stairX, topH, 'h', 'wood')
        ], [{ x: leftW + 1, y: rows, orientation: 'h' }, { x: cols - 2, y: 0, orientation: 'h' }], false);

        const uRooms = [
          makeRoom('u-stair', 'Upper Hallway', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('u-master', 'Master Bedroom Suite', 'bedroom', 0, 0, leftW, rows),
          makeRoom('u-b2', 'Family Bedroom 2', 'bedroom', leftW, topH, cols - leftW, rows - topH),
          makeRoom('u-bath', 'Full Master Bath & Closet', 'bath', leftW, 0, cols - leftW - stairW, topH)
        ];
        uRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, 0.2, 1.6, 1.4, 'Down to 1F'));
        buildFloor(1, '2nd Floor (2F)', 'Master Suite, Family Bedrooms & Full Bath', uRooms, [
          makeDoor(stairX, topH, 'h', 'wood'),
          makeDoor(leftW, topH + 1, 'v', 'wood'),
          makeDoor(leftW + 1, topH, 'h', 'wood')
        ], [{ x: 1, y: rows, orientation: 'h' }, { x: cols - 2, y: rows, orientation: 'h' }], false);
      } else if (isIndustrialEra || isEarlyModernEra) {
        const leftW = Math.max(3, Math.floor(cols * 0.34));
        const topH = Math.max(3, Math.floor(rows * 0.38));
        const cRooms = [
          makeRoom('c-stair', 'Cellar Stairs', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('c-coal', isIndustrialEra ? 'Coal Cellar, Boiler & Wine Vault' : 'Wine Cellar & Cold Larder', 'storage', 0, 0, cols - stairW, rows)
        ];
        cRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.4, 'Up to 1F'));
        buildFloor(-1, 'Cellar (-1)', isIndustrialEra ? 'Coal Vault, Boiler & Wine Cellar' : 'Wine & Provision Cellar', cRooms, [makeDoor(stairX, 1, 'v', 'wood')], [], false);

        const gRooms = [
          makeRoom('g-draw', 'Formal Drawing Room & Parlor', 'hall', leftW, topH, cols - leftW, rows - topH),
          makeRoom('g-din', 'Formal Dining Salon', 'hall', 0, topH, leftW, rows - topH),
          makeRoom('g-kit', 'Kitchen & Scullery', 'kitchen', 0, 0, leftW, topH),
          makeRoom('g-lib', 'Private Library & Study', 'office', leftW, 0, cols - leftW - stairW, topH),
          makeRoom('g-stair', 'Grand Staircase', 'stairwell', stairX, stairY, stairW, topH)
        ];
        gRooms[4].props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.2, 'Up to 2F'));
        gRooms[4].props.push(makeProp('stairs_down', stairX + 0.2, topH - 1.3, 1.6, 1.1, 'Down to Cellar'));
        buildFloor(0, 'Ground Floor (1F)', 'Drawing Room, Dining Salon, Study & Kitchen', gRooms, [
          makeDoor(leftW + Math.floor((cols - leftW) * 0.5), rows, 'h', 'main'),
          makeDoor(leftW, topH + 1, 'v', 'arch'),
          makeDoor(1, topH, 'h', 'wood'),
          makeDoor(leftW + 1, topH, 'h', 'wood'),
          makeDoor(stairX, topH, 'h', 'wood')
        ], [{ x: 1, y: rows, orientation: 'h' }, { x: cols - 2, y: rows, orientation: 'h' }], false);

        const hasAttic = isIndustrialEra && cols >= 10;
        const uRooms = [
          makeRoom('u-stair', 'Upper Landing', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('u-master', 'Master Bedchamber', 'bedroom', 0, 0, leftW, rows),
          makeRoom('u-guest', 'Guest & Family Chambers', 'bedroom', leftW, topH, cols - leftW, rows - topH),
          makeRoom('u-dress', 'Dressing Room & Study', 'office', leftW, 0, cols - leftW - stairW, topH)
        ];
        uRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, 0.2, 1.6, 1.2, 'Down to 1F'));
        if (hasAttic) uRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, topH - 1.3, 1.6, 1.1, 'Up to Attic'));
        buildFloor(1, '2nd Floor (2F)', 'Master Suite & Family Bedchambers', uRooms, [
          makeDoor(stairX, topH, 'h', 'wood'),
          makeDoor(leftW, topH + 1, 'v', 'wood'),
          makeDoor(leftW + 1, topH, 'h', 'wood')
        ], [{ x: 1, y: rows, orientation: 'h' }], false);

        if (hasAttic) {
          const aRooms = [
            makeRoom('a-stair', 'Attic Landing', 'stairwell', stairX, stairY, stairW, topH),
            makeRoom('a-serv', 'Servants\' Quarters & Nursery', 'bedroom', 0, topH, cols, rows - topH),
            makeRoom('a-trunk', 'Trunk & Linen Attic', 'storage', 0, 0, cols - stairW, topH)
          ];
          aRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, 0.2, 1.6, 1.4, 'Down to 2F'));
          buildFloor(2, '3rd Floor Attic (3F)', 'Servants\' Quarters, Nursery & Boxroom', aRooms, [
            makeDoor(stairX, topH, 'h', 'wood'),
            makeDoor(2, topH, 'h', 'wood')
          ], [], false);
        }
      } else {
        const hasUpper = cols >= 10 && rng.chance(0.8);
        const hasCellar = rng.chance(0.5);
        const leftW = Math.max(3, Math.floor(cols * 0.28));
        const rightW = Math.max(3, Math.floor(cols * 0.28));
        const midW = cols - leftW - rightW;
        const topH = Math.max(3, Math.floor(rows * 0.32));
        const botH = Math.max(2, Math.floor(rows * 0.24));
        const midH = rows - topH - botH;

        // Ground Floor (Classic Atrium/Peristyle Domus)
        const gRooms = [
          makeRoom('g-atrium', cultureId === 'roman' ? 'Atrium & Impluvium' : 'Peristyle Courtyard', 'courtyard', leftW, topH, midW, midH, { isOpenAir: true }),
          makeRoom('g-vest', 'Vestibulum (Entry)', 'hall', leftW, topH + midH, midW, botH),
          makeRoom('g-tab', cultureId === 'roman' ? 'Tablinum (Study)' : 'Master Study', 'office', leftW, 0, midW, topH),
          makeRoom('g-tric', cultureId === 'roman' ? 'Triclinium (Dining)' : 'Andron / Banquet Room', 'hall', 0, 0, leftW, topH + Math.floor(midH * 0.5)),
          makeRoom('g-cul', 'Culina (Kitchen)', 'kitchen', 0, topH + Math.floor(midH * 0.5), leftW, rows - (topH + Math.floor(midH * 0.5))),
          makeRoom('g-bed', 'Guest Cubiculum', 'bedroom', leftW + midW, topH, rightW, midH),
          makeRoom('g-store', 'Larder & Servant Nook', 'storage', leftW + midW, topH + midH, rightW, botH)
        ];
        if (hasUpper || hasCellar) {
          const stRoom = makeRoom('g-stair', 'Stairwell', 'stairwell', cols - stairW, 0, stairW, topH);
          if (hasUpper) stRoom.props.push(makeProp('stairs_up', cols - stairW + 0.2, 0.2, 1.6, 1.2, 'Stairs Up'));
          if (hasCellar) stRoom.props.push(makeProp('stairs_down', cols - stairW + 0.2, Math.max(1.4, topH - 1.3), 1.6, 1.1, 'Cellar Steps'));
          gRooms.push(stRoom);
          if (rightW > stairW) {
            gRooms.push(makeRoom('g-shrine', 'Household Shrine (Lararium)', 'sanctuary', leftW + midW, 0, rightW - stairW, topH));
          }
        } else {
          gRooms.push(makeRoom('g-shrine', 'Household Shrine', 'sanctuary', leftW + midW, 0, rightW, topH));
        }

        const gDoors = [
          makeDoor(leftW + Math.floor(midW * 0.5), rows, 'h', 'main'),
          makeDoor(leftW + Math.floor(midW * 0.5), topH + midH, 'h', 'arch'),
          makeDoor(leftW + Math.floor(midW * 0.5), topH, 'h', 'arch'),
          makeDoor(leftW, topH + 1, 'v', 'wood'),
          makeDoor(leftW, rows - 2, 'v', 'wood'),
          makeDoor(leftW + midW, topH + 1, 'v', 'wood'),
          makeDoor(leftW + midW, topH + midH + 1, 'v', 'wood'),
          makeDoor(cols - stairW, Math.min(topH - 1, 1), 'v', 'wood')
        ];
        const gWin = [
          { x: 1, y: rows, orientation: 'h' },
          { x: cols - 2, y: rows, orientation: 'h' }
        ];

        if (hasCellar) {
          const cRooms = [
            makeRoom('c-stair', 'Cellar Stairs', 'stairwell', cols - stairW, 0, stairW, topH),
            makeRoom('c-wine', 'Wine & Olive Oil Vault', 'storage', leftW, 0, cols - leftW - stairW, rows),
            makeRoom('c-strong', 'Family Strongroom & Cistern', 'storage', 0, 0, leftW, rows)
          ];
          cRooms[0].props.push(makeProp('stairs_up', cols - stairW + 0.2, 0.2, 1.6, 1.4, 'Up to Ground'));
          cRooms[2].props.push(makeProp('chest', 0.6, 0.6, 1.1, 0.7, 'Locked Coffer'));
          const cDoors = [
            makeDoor(cols - stairW, 1, 'v', 'wood'),
            makeDoor(leftW, Math.floor(rows * 0.5), 'v', 'bars')
          ];
          buildFloor(-1, 'Cellar (-1)', 'Subterranean Vaults & Wine Store', cRooms, cDoors, [], false);
        }

        buildFloor(0, 'Ground Floor (1F)', 'Atrium, Reception & Service Wing', gRooms, gDoors, gWin, false);

        if (hasUpper) {
          const uRooms = [
            makeRoom('u-stair', 'Upper Landing', 'stairwell', cols - stairW, 0, stairW, topH),
            makeRoom('u-gal', 'Upper Peristyle Gallery', 'hall', leftW, topH, midW, midH),
            makeRoom('u-master', 'Master Cubiculum', 'bedroom', leftW, 0, midW, topH),
            makeRoom('u-fam1', 'Family Bedroom', 'bedroom', 0, 0, leftW, Math.floor(rows * 0.5)),
            makeRoom('u-fam2', 'Children\'s & Tutor Room', 'bedroom', 0, Math.floor(rows * 0.5), leftW, rows - Math.floor(rows * 0.5)),
            makeRoom('u-linen', 'Linen & Wardrobe Chamber', 'bedroom', leftW + midW, topH, rightW, rows - topH)
          ];
          uRooms[0].props.push(makeProp('stairs_down', cols - stairW + 0.2, 0.2, 1.6, 1.4, 'Down to 1F'));
          if (rightW > stairW) {
            uRooms.push(makeRoom('u-bal', 'Study Nook', 'office', leftW + midW, 0, rightW - stairW, topH));
          }
          const uDoors = [
            makeDoor(cols - stairW, 1, 'v', 'wood'),
            makeDoor(leftW + Math.floor(midW * 0.5), topH, 'h', 'wood'),
            makeDoor(leftW, topH + 1, 'v', 'wood'),
            makeDoor(leftW, Math.min(rows - 2, topH + midH - 1), 'v', 'wood'),
            makeDoor(leftW + midW, topH + 1, 'v', 'wood')
          ];
          buildFloor(1, '2nd Floor (2F)', 'Private Family & Sleeping Quarters', uRooms, uDoors, [
            { x: 1, y: 0, orientation: 'h' },
            { x: leftW + 1, y: 0, orientation: 'h' }
          ], false);
        }
      }
    } else if (archetype === 'insula') {
      if (isModernEra) {
        // Modern High-Rise Apartment / Condominium Tower (8–24 stories, 6 key tactical levels!)
        const towerFloors = rng.int(10, 22);
        totalStories = towerFloors;
        const midF = Math.max(4, Math.floor(towerFloors * 0.5));
        const shopH = Math.max(3, Math.floor(rows * 0.42));
        const midX = Math.floor((cols - stairW) * 0.5);
        const corrY = Math.floor(rows * 0.45);
        const corrH = 2;
        const flatW = Math.floor((cols - stairW) * 0.5);

        // B1: Underground Parking Garage & Laundry/Mechanical
        const bRooms = [
          makeRoom('b-core', 'Elevator & Fire Stair', 'stairwell', stairX, stairY, stairW, corrY + corrH),
          makeRoom('b-park', 'Underground Resident Parking Garage', 'storage', 0, 0, cols - stairW, rows),
          makeRoom('b-mech', 'Boiler, Laundry & Utility', 'workshop', cols - stairW, corrY + corrH, stairW, rows - (corrY + corrH))
        ];
        bRooms[0].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.4, 'Elevator Bank'));
        bRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, Math.max(1.8, corrY), 1.6, 1.3, 'Fire Stair Up'));
        bRooms[1].props.push(makeProp('car', 0.8, 0.8, 2.2, 1.4, 'Parked Sedan'));
        if (cols - stairW >= 6) bRooms[1].props.push(makeProp('car', 0.8, rows - 2.4, 2.2, 1.4, 'Parked SUV'));
        bRooms[1].props.push(makeProp('hvac', Math.max(3.5, cols - stairW - 2.4), 0.7, 1.8, 1.4, 'Building Generator & Pump'));
        buildFloor(-1, 'Parking Garage (B1)', 'Subterranean Resident Parking, Laundry & Mechanical', bRooms, [
          makeDoor(stairX, corrY, 'v', 'wood'),
          makeDoor(Math.floor((cols - stairW) * 0.5), rows, 'h', 'arch')
        ], [], false);

        // 1F: Glass Lobby, Concierge, Mailroom & Street Retail
        const gRooms = [
          makeRoom('g-core', 'Elevator & Fire Stair', 'stairwell', stairX, stairY, stairW, rows - shopH),
          makeRoom('g-lobby', 'Glass Lobby, Concierge & Mailboxes', 'hall', 0, rows - shopH, midX, shopH),
          makeRoom('g-retail', 'Ground-Floor Café / Convenience Store', 'shop', midX, rows - shopH, cols - midX, shopH),
          makeRoom('g-gym', 'Resident Gym & Package Room', 'office', 0, 0, cols - stairW, rows - shopH)
        ];
        gRooms[0].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.3, 'Elevator Bank'));
        gRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, Math.max(1.6, rows - shopH - 1.5), 1.6, 1.2, 'Fire Stair'));
        buildFloor(0, 'Lobby & Retail (1F)', 'Concierge Lobby, Street Retail & Resident Gym', gRooms, [
          makeDoor(Math.floor(midX * 0.5), rows, 'h', 'main'),
          makeDoor(midX + Math.floor((cols - midX) * 0.5), rows, 'h', 'main'),
          makeDoor(stairX, 1, 'v', 'wood'),
          makeDoor(midX - 1, rows - shopH, 'h', 'wood')
        ], [{ x: 1, y: rows, orientation: 'h' }, { x: cols - 2, y: rows, orientation: 'h' }], false);

        const buildAptLevel = (lvl, floorNum, title, subtitle, isPenthouse) => {
          const fRooms = isPenthouse
            ? [
                makeRoom(`f${lvl}-core`, 'Elevator & Fire Stair', 'stairwell', stairX, stairY, stairW, corrY + corrH),
                makeRoom(`f${lvl}-corr`, 'Penthouse Foyer', 'hall', cols - stairW - 3, corrY, 3, corrH),
                makeRoom(`f${lvl}-a`, `Penthouse ${floorNum}A`, 'living', 0, 0, cols - stairW, corrY),
                makeRoom(`f${lvl}-b`, `Penthouse ${floorNum}B`, 'living', 0, corrY + corrH, cols, rows - (corrY + corrH)),
                makeRoom(`f${lvl}-study`, 'Private Terrace & Study', 'office', 0, corrY, Math.max(2, cols - stairW - 3), corrH)
              ]
            : [
                makeRoom(`f${lvl}-core`, 'Elevator & Fire Stair', 'stairwell', stairX, stairY, stairW, corrY + corrH),
                makeRoom(`f${lvl}-corr`, 'Apartment Corridor', 'hall', 0, corrY, cols - stairW, corrH),
                makeRoom(`f${lvl}-a`, `Apt ${floorNum}A`, 'living', 0, 0, flatW, corrY),
                makeRoom(`f${lvl}-b`, `Apt ${floorNum}B`, 'living', flatW, 0, cols - stairW - flatW, corrY),
                makeRoom(`f${lvl}-c`, `Apt ${floorNum}C`, 'living', 0, corrY + corrH, flatW, rows - (corrY + corrH)),
                makeRoom(`f${lvl}-d`, `Apt ${floorNum}D`, 'living', flatW, corrY + corrH, cols - flatW, rows - (corrY + corrH))
              ];
          fRooms[0].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.3, 'Elevator Bank'));
          fRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, corrY + 0.3, 1.6, 1.3, 'Fire Stair'));
          const fDoors = isPenthouse
            ? [
                makeDoor(stairX, corrY, 'v', 'wood'),
                makeDoor(Math.max(1, cols - stairW - 2), corrY, 'h', 'wood'),
                makeDoor(Math.max(1, cols - stairW - 2), corrY + corrH, 'h', 'wood')
              ]
            : [
                makeDoor(stairX, corrY, 'v', 'wood'),
                makeDoor(Math.max(1, Math.floor(flatW * 0.5)), corrY, 'h', 'wood'),
                makeDoor(flatW + 1, corrY, 'h', 'wood'),
                makeDoor(Math.max(1, Math.floor(flatW * 0.5)), corrY + corrH, 'h', 'wood'),
                makeDoor(flatW + 1, corrY + corrH, 'h', 'wood')
              ];
          buildFloor(lvl, title, subtitle, fRooms, fDoors, [
            { x: 1, y: rows, orientation: 'h' },
            { x: cols - 2, y: rows, orientation: 'h' }
          ], false);
        };

        buildAptLevel(1, 2, '2nd Floor (2F)', 'Lower Residential Apartments', false);
        buildAptLevel(2, midF, `Mid-Rise (${midF}F)`, `Typical High-Rise Residential Floor (${towerFloors}-Story Tower)`, false);
        buildAptLevel(3, towerFloors, `Penthouse (${towerFloors}F)`, 'Top-Floor Penthouse Condominiums', true);

        // Roof Terrace & Mechanical Penthouse
        const rRooms = [
          makeRoom('rf-core', 'Roof Bulkhead & Elevator Overrun', 'stairwell', stairX, stairY, stairW, corrY),
          makeRoom('rf-deck', 'Rooftop Resident Lounge & Mechanical Deck', 'courtyard', 0, 0, cols - stairW, rows, { isOpenAir: true }),
          makeRoom('rf-mech', 'Rooftop HVAC & Water Tank', 'storage', cols - stairW, corrY, stairW, rows - corrY, { isOpenAir: true })
        ];
        rRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, 0.2, 1.6, 1.3, 'Stairs Down'));
        rRooms[1].props.push(makeProp('bench', 1.0, rows - 2.0, 2.2, 0.8, 'Rooftop Lounge Seating'));
        rRooms[2].props.push(makeProp('hvac', cols - stairW + 0.2, corrY + 0.4, 1.5, 1.5, 'HVAC Chiller Unit'));
        buildFloor(4, 'Roof Deck', `Rooftop Terrace & HVAC (${towerFloors}F Roof)`, rRooms, [makeDoor(stairX, 1, 'v', 'wood')], [], true, { skipAutoFurnish: true });
      } else {
        // Classical / Medieval / Early Modern / Industrial Multi-Story Tenement
        const storyCount = isIndustrialEra
          ? Math.min(5, Math.max(4, Math.ceil((building.households || 4) / 2) + 1))
          : Math.min(4, Math.max(3, Math.ceil((building.households || 3) / 2) + 1));
        totalStories = storyCount;
        const shopH = Math.max(3, Math.floor(rows * 0.45));
        const midX = Math.floor((cols - stairW) * 0.5);

        if (isIndustrialEra) {
          const cRooms = [
            makeRoom('c-stair', 'Cellar Stairs', 'stairwell', stairX, stairY, stairW, rows - shopH),
            makeRoom('c-coal', 'Tenement Coal Cellar & Boiler', 'storage', 0, 0, cols - stairW, rows)
          ];
          cRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, 0.3, 1.6, 1.4, 'Up to 1F'));
          buildFloor(-1, 'Coal Cellar (-1)', 'Subterranean Coal Bins & Tenement Boiler', cRooms, [makeDoor(stairX, 1, 'v', 'wood')], [], false);
        }

        const gRooms = [
          makeRoom('g-stair', 'Tenement Stairwell', 'stairwell', stairX, stairY, stairW, rows - shopH),
          makeRoom('g-shop1', isIndustrialEra ? 'Corner Grocer / Public House' : 'Front Taberna (Shop)', 'shop', 0, rows - shopH, midX, shopH),
          makeRoom('g-shop2', isIndustrialEra ? 'Ground Workshop / Tailor' : 'Street Cookstall / Workshop', 'workshop', midX, rows - shopH, cols - midX, shopH),
          makeRoom('g-court', 'Interior Lightwell', 'courtyard', midX - 1, 0, cols - stairW - (midX - 1), rows - shopH, { isOpenAir: true }),
          makeRoom('g-store', isIndustrialEra ? 'Coal & Tenant Storage' : 'Tenant Storage & Cistern', 'storage', 0, 0, midX - 1, rows - shopH)
        ];
        gRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, 0.3, 1.6, 1.4, 'Stairs Up'));
        const gDoors = [
          makeDoor(Math.floor(midX * 0.5), rows, 'h', 'main'),
          makeDoor(midX + Math.floor((cols - midX) * 0.5), rows, 'h', 'main'),
          makeDoor(stairX, 1, 'v', 'wood'),
          makeDoor(midX - 1, 1, 'v', 'wood'),
          makeDoor(midX, rows - shopH, 'h', 'wood')
        ];
        buildFloor(0, 'Ground Floor (1F)', isIndustrialEra ? 'Street-Front Shops & Brick Entry Hall' : 'Street-Front Tabernae & Entry Stair', gRooms, gDoors, [], false);

        const corrY = Math.floor(rows * 0.45);
        const corrH = 2;
        for (let f = 1; f < storyCount; f++) {
          const hasUp = f < storyCount - 1;
          const flatW = Math.floor((cols - stairW) * 0.5);
          const fRooms = [
            makeRoom(`f${f}-stair`, 'Stair Landing', 'stairwell', stairX, stairY, stairW, corrY + corrH),
            makeRoom(`f${f}-corr`, 'Tenement Hallway', 'hall', 0, corrY, cols - stairW, corrH),
            makeRoom(`f${f}-a`, `Flat ${f}A`, 'living', 0, 0, flatW, corrY),
            makeRoom(`f${f}-b`, `Flat ${f}B`, 'living', flatW, 0, cols - stairW - flatW, corrY),
            makeRoom(`f${f}-c`, `Flat ${f}C`, 'living', 0, corrY + corrH, flatW, rows - (corrY + corrH)),
            makeRoom(`f${f}-d`, `Flat ${f}D`, 'living', flatW, corrY + corrH, cols - flatW, rows - (corrY + corrH))
          ];
          fRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, 0.2, 1.6, 1.3, 'Stairs Down'));
          if (hasUp) {
            fRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, corrY + 0.3, 1.6, 1.3, 'Stairs Up'));
          }
          const fDoors = [
            makeDoor(stairX, corrY, 'v', 'wood'),
            makeDoor(Math.max(1, Math.floor(flatW * 0.5)), corrY, 'h', 'wood'),
            makeDoor(flatW + 1, corrY, 'h', 'wood'),
            makeDoor(Math.max(1, Math.floor(flatW * 0.5)), corrY + corrH, 'h', 'wood'),
            makeDoor(flatW + 1, corrY + corrH, 'h', 'wood')
          ];
          buildFloor(f, `${f + 1}${f === 1 ? 'nd' : f === 2 ? 'rd' : 'th'} Floor (${f + 1}F)`, 'Multi-Family Tenement Flats', fRooms, fDoors, [
            { x: 1, y: rows, orientation: 'h' },
            { x: cols - 2, y: rows, orientation: 'h' }
          ], false);
        }
      }
    } else if (archetype === 'tavern') {
      if (isModernEra) {
        // Modern Multi-Story Hotel (6–12 stories: B1 Service, 1F Lobby/Bistro, 2F Guest Rooms, Top Suites, Roof Lounge)
        const hotelFloors = rng.int(6, 12);
        totalStories = hotelFloors;
        const kitW = Math.max(3, Math.floor(cols * 0.32));
        const topH = Math.max(3, Math.floor(rows * 0.36));
        const corrY = Math.max(3, Math.floor(rows * 0.42));
        const corrH = 2;

        const bRooms = [
          makeRoom('b-core', 'Service Elevator & Stair', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('b-laund', 'Commercial Laundry & Linen Store', 'storage', kitW, 0, cols - kitW - stairW, rows),
          makeRoom('b-mech', hasUnderworldLink ? 'Back-Alley VIP Drop & Boiler' : 'Mechanical & Cold Storage', 'storage', 0, 0, kitW, rows)
        ];
        bRooms[0].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.4, 'Service Elevator'));
        buildFloor(-1, 'Service Basement (B1)', 'Hotel Laundry, Cold Storage & Mechanical', bRooms, [
          makeDoor(stairX, 1, 'v', 'wood'),
          makeDoor(kitW, Math.floor(rows * 0.5), 'v', hasUnderworldLink ? 'secret' : 'wood')
        ], [], false);

        const gRooms = [
          makeRoom('g-core', 'Elevator & Fire Stair', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('g-lobby', 'Hotel Lobby, Check-In & Cocktail Bar', 'hall', kitW, topH, cols - kitW, rows - topH),
          makeRoom('g-office', 'Front Desk Office & Luggage Room', 'office', kitW, 0, cols - kitW - stairW, topH),
          makeRoom('g-kit', 'Hotel Bistro Commercial Kitchen', 'kitchen', 0, 0, kitW, Math.floor(rows * 0.55)),
          makeRoom('g-din', 'Hotel Bistro Dining Area', 'hall', 0, Math.floor(rows * 0.55), kitW, rows - Math.floor(rows * 0.55))
        ];
        gRooms[0].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.3, 'Guest Elevator'));
        buildFloor(0, 'Hotel Lobby (1F)', 'Check-In Desk, Bistro & Cocktail Bar', gRooms, [
          makeDoor(kitW + Math.floor((cols - kitW) * 0.5), rows, 'h', 'main'),
          makeDoor(kitW, topH + 1, 'v', 'arch'),
          makeDoor(1, Math.floor(rows * 0.55), 'h', 'wood'),
          makeDoor(kitW + 1, topH, 'h', 'wood'),
          makeDoor(stairX, topH, 'h', 'wood')
        ], [{ x: kitW + 1, y: rows, orientation: 'h' }, { x: cols - 2, y: rows, orientation: 'h' }], false);

        const buildGuestFloor = (lvl, fNum, title, subtitle) => {
          const rCount = Math.max(2, Math.floor((cols - stairW) / 3));
          const rW = Math.floor((cols - stairW) / rCount);
          const uRooms = [
            makeRoom(`h${lvl}-core`, 'Elevator & Fire Stair', 'stairwell', stairX, stairY, stairW, corrY + corrH),
            makeRoom(`h${lvl}-corr`, 'Guest Corridor', 'hall', 0, corrY, cols - stairW, corrH)
          ];
          uRooms[0].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.3, 'Guest Elevator'));
          uRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, corrY + 0.3, 1.6, 1.2, 'Fire Stair'));
          const uDoors = [makeDoor(stairX, corrY, 'v', 'wood')];
          for (let i = 0; i < rCount; i++) {
            const rx = i * rW;
            const rw = i === rCount - 1 ? cols - stairW - rx : rW;
            uRooms.push(makeRoom(`h${lvl}-g${i}`, `Room ${fNum}0${i + 1}`, 'bedroom', rx, 0, rw, corrY));
            uDoors.push(makeDoor(rx + Math.floor(rw * 0.5), corrY, 'h', 'wood'));
          }
          const botW = Math.floor(cols / 2);
          uRooms.push(makeRoom(`h${lvl}-s1`, `Suite ${fNum}10`, 'living', 0, corrY + corrH, botW, rows - (corrY + corrH)));
          uRooms.push(makeRoom(`h${lvl}-s2`, `Suite ${fNum}12`, 'bedroom', botW, corrY + corrH, cols - botW, rows - (corrY + corrH)));
          uDoors.push(makeDoor(Math.floor(botW * 0.5), corrY + corrH, 'h', 'wood'), makeDoor(botW + 1, corrY + corrH, 'h', 'wood'));
          buildFloor(lvl, title, subtitle, uRooms, uDoors, [{ x: 1, y: rows, orientation: 'h' }, { x: cols - 2, y: rows, orientation: 'h' }], false);
        };
        buildGuestFloor(1, 2, 'Guest Floor (2F)', 'Standard Hotel Guest Rooms');
        buildGuestFloor(2, hotelFloors, `Executive Floor (${hotelFloors}F)`, `Top-Floor Executive Suites (${hotelFloors}-Story Hotel)`);

        const rfRooms = [
          makeRoom('rf-core', 'Elevator Overrun', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('rf-bar', 'Rooftop Sky Lounge & Terrace', 'courtyard', 0, 0, cols - stairW, rows, { isOpenAir: true }),
          makeRoom('rf-hvac', 'HVAC & Chiller Pad', 'storage', cols - stairW, topH, stairW, rows - topH, { isOpenAir: true })
        ];
        rfRooms[0].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.4, 'Elevator Down'));
        rfRooms[1].props.push(makeProp('counter', 1.0, 1.0, 2.6, 0.8, 'Rooftop Cocktail Bar'));
        rfRooms[2].props.push(makeProp('hvac', cols - stairW + 0.2, topH + 0.4, 1.5, 1.5, 'Hotel HVAC Units'));
        buildFloor(3, 'Roof Lounge', 'Rooftop Sky Bar & Mechanical Deck', rfRooms, [makeDoor(stairX, 1, 'v', 'wood')], [], true, { skipAutoFurnish: true });
      } else {
        // Classical / Medieval / Early Modern / Industrial Tavern, Inn, Caravanserai or Grand Hotel
        const kitW = Math.max(3, Math.floor(cols * 0.32));
        const hallW = cols - kitW;
        const topH = Math.max(3, Math.floor(rows * 0.38));

        // Cellar (-1)
        const cRooms = [
          makeRoom('c-stair', 'Cellar Steps', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('c-ale', 'Wine & Ale Cellar', 'storage', kitW, 0, cols - kitW - stairW, rows),
          makeRoom('c-back', hasUnderworldLink ? 'Hidden Smuggler\'s Alcove' : 'Cold Larder & Root Vault', 'storage', 0, 0, kitW, rows)
        ];
        cRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.4, 'Up to Taproom'));
        const cDoors = [
          makeDoor(stairX, 1, 'v', 'wood'),
          makeDoor(kitW, Math.floor(rows * 0.5), 'v', hasUnderworldLink ? 'secret' : 'wood')
        ];
        buildFloor(-1, 'Cellar (-1)', hasUnderworldLink ? 'Wine Vaults & Smuggler Cache' : 'Wine Amphorae & Provision Cellar', cRooms, cDoors, [], false);

        // Ground Floor (1F) — honors central open courtyard when footprintShape === 'courtyard'!
        if (isCourtyardShape && cols >= 9 && rows >= 8) {
          const leftW = Math.max(3, Math.floor(cols * 0.28));
          const rightW = Math.max(3, Math.floor(cols * 0.28));
          const midW = cols - leftW - rightW;
          const botH = Math.max(2, Math.floor(rows * 0.26));
          const midH = rows - topH - botH;
          const gRooms = [
            makeRoom('g-stair', 'Stairwell', 'stairwell', stairX, stairY, stairW, topH),
            makeRoom('g-court', building.typeId === 'caravanserai' ? 'Caravan Courtyard' : 'Inn Courtyard', 'courtyard', leftW, topH, midW, midH, { isOpenAir: true }),
            makeRoom('g-tap', 'Common Taproom & Hearth', 'hall', leftW, topH + midH, cols - leftW, botH),
            makeRoom('g-booth', 'Private Back-Room Booth', 'office', leftW, 0, cols - leftW - stairW, topH),
            makeRoom('g-kit', 'Kitchen & Bake-Hearth', 'kitchen', 0, 0, leftW, topH + Math.floor(midH * 0.5)),
            makeRoom('g-pantry', building.typeId === 'caravanserai' ? 'Stables & Tack Wing' : 'Pantry & Washroom', 'storage', 0, topH + Math.floor(midH * 0.5), leftW, rows - (topH + Math.floor(midH * 0.5))),
            makeRoom('g-annex', 'Travelers\' Storage & Cloakroom', 'storage', leftW + midW, topH, rightW, midH)
          ];
          gRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.2, 'Up to Rooms'));
          gRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, topH - 1.3, 1.6, 1.1, 'Cellar Steps'));
          const gDoors = [
            makeDoor(leftW + Math.floor(midW * 0.5), rows, 'h', 'main'),
            makeDoor(leftW + Math.floor(midW * 0.5), topH + midH, 'h', 'arch'),
            makeDoor(leftW + Math.floor(midW * 0.5), topH, 'h', 'wood'),
            makeDoor(leftW, topH + 1, 'v', 'wood'),
            makeDoor(leftW, rows - 1, 'v', 'wood'),
            makeDoor(leftW + midW, topH + 1, 'v', 'wood'),
            makeDoor(stairX, topH, 'h', 'wood')
          ];
          buildFloor(0, 'Ground Floor (1F)', 'Courtyard, Taproom, Kitchen & Private Booth', gRooms, gDoors, [
            { x: leftW + 1, y: rows, orientation: 'h' },
            { x: cols - 2, y: rows, orientation: 'h' }
          ], false);
        } else {
          const gRooms = [
            makeRoom('g-stair', 'Stairwell', 'stairwell', stairX, stairY, stairW, topH),
            makeRoom('g-tap', building.typeId === 'caravanserai' ? 'Caravanserai Common Hall' : 'Common Taproom & Hearth', 'hall', kitW, topH, hallW, rows - topH),
            makeRoom('g-booth', 'Private Back-Room Booth', 'office', kitW, 0, hallW - stairW, topH),
            makeRoom('g-kit', 'Kitchen & Bake-Hearth', 'kitchen', 0, 0, kitW, Math.floor(rows * 0.55)),
            makeRoom('g-pantry', building.typeId === 'caravanserai' ? 'Tack & Stable Store' : 'Pantry & Washroom', 'storage', 0, Math.floor(rows * 0.55), kitW, rows - Math.floor(rows * 0.55))
          ];
          gRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.2, 'Up to Rooms'));
          gRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, topH - 1.3, 1.6, 1.1, 'Cellar Steps'));
          const gDoors = [
            makeDoor(kitW + Math.floor(hallW * 0.5), rows, 'h', 'main'),
            makeDoor(kitW, topH + 1, 'v', 'wood'),
            makeDoor(kitW, rows - 2, 'v', 'wood'),
            makeDoor(kitW + 1, topH, 'h', 'wood'),
            makeDoor(stairX, topH, 'h', 'wood')
          ];
          buildFloor(0, 'Ground Floor (1F)', 'Taproom, Kitchen & Private Booth', gRooms, gDoors, [
            { x: kitW + 1, y: rows, orientation: 'h' },
            { x: cols - 2, y: rows, orientation: 'h' }
          ], false);
        }

        // 2nd Floor (Guest Chambers)
        const corrY = Math.max(3, Math.floor(rows * 0.42));
        const corrH = 2;
        const roomCountTop = Math.max(2, Math.floor((cols - stairW) / 3));
        const roomWTop = Math.floor((cols - stairW) / roomCountTop);
        const uRooms = [
          makeRoom('u-stair', 'Upper Landing', 'stairwell', stairX, stairY, stairW, corrY + corrH),
          makeRoom('u-corr', 'Guest Gallery', 'hall', 0, corrY, cols - stairW, corrH)
        ];
        uRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, 0.2, 1.6, 1.4, 'Down to 1F'));
        const uDoors = [makeDoor(stairX, corrY, 'v', 'wood')];
        for (let i = 0; i < roomCountTop; i++) {
          const rx = i * roomWTop;
          const rw = i === roomCountTop - 1 ? cols - stairW - rx : roomWTop;
          uRooms.push(makeRoom(`u-g${i}`, `Guest Chamber ${i + 1}`, 'bedroom', rx, 0, rw, corrY));
          uDoors.push(makeDoor(rx + Math.floor(rw * 0.5), corrY, 'h', 'wood'));
        }
        const botRoomW = Math.floor(cols / 3);
        uRooms.push(makeRoom('u-keeper', 'Innkeeper\'s Suite', 'living', 0, corrY + corrH, botRoomW, rows - (corrY + corrH)));
        uRooms.push(makeRoom('u-gA', 'Double Guest Room', 'bedroom', botRoomW, corrY + corrH, botRoomW, rows - (corrY + corrH)));
        uRooms.push(makeRoom('u-gB', 'Common Bunk Loft', 'bedroom', botRoomW * 2, corrY + corrH, cols - botRoomW * 2, rows - (corrY + corrH)));
        uDoors.push(
          makeDoor(Math.floor(botRoomW * 0.5), corrY + corrH, 'h', 'wood'),
          makeDoor(botRoomW + Math.floor(botRoomW * 0.5), corrY + corrH, 'h', 'wood'),
          makeDoor(Math.min(cols - stairW - 1, botRoomW * 2 + 1), corrY + corrH, 'h', 'wood')
        );
        buildFloor(1, '2nd Floor (2F)', 'Guest Chambers & Innkeeper Suite', uRooms, uDoors, [
          { x: 1, y: 0, orientation: 'h' },
          { x: cols - 2, y: rows, orientation: 'h' }
        ], false);
      }
    } else if (archetype === 'coffeehouse') {
      // Early Modern Coffeehouse & Literary Salon (1F Coffee Bar, Long Reading/Debate Tables, Private Pamphleteer Booth + 2F Salon)
      const backH = Math.max(3, Math.floor(rows * 0.36));
      const frontH = rows - backH;
      const kitW = Math.max(3, Math.floor((cols - stairW) * 0.44));
      const gRooms = [
        makeRoom('g-salon', 'Coffeehouse Reading & Debate Room', 'hall', 0, backH, cols, frontH),
        makeRoom('g-roast', 'Coffee Roasting Hearth & Pantry', 'kitchen', 0, 0, kitW, backH),
        makeRoom('g-booth', hasUnderworldLink ? 'Clandestine Broadsheet Backroom' : 'Private Salon & Gaming Booth', 'office', kitW, 0, cols - kitW - stairW, backH),
        makeRoom('g-stair', 'Stairwell', 'stairwell', stairX, stairY, stairW, backH)
      ];
      gRooms[0].props.push(makeProp('counter', 0.5, backH + 0.4, Math.min(3.2, cols - 1.8), 0.75, 'Copper Coffee Urn & Pastry Bar'));
      gRooms[0].props.push(makeProp('bookshelf', cols - 2.2, backH + 0.35, 1.8, 0.5, 'Gazettes & Pamphlet Rack'));
      gRooms[3].props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.4, 'Up to Upper Salon'));
      buildFloor(0, 'Ground Floor (1F)', 'Coffee Bar, Gazette Tables & Private Booth', gRooms, [
        makeDoor(Math.floor(cols * 0.5), rows, 'h', 'main'),
        makeDoor(1, backH, 'h', 'wood'),
        makeDoor(kitW + 1, backH, 'h', hasUnderworldLink ? 'secret' : 'wood'),
        makeDoor(stairX, backH, 'h', 'wood')
      ], [{ x: 1, y: rows, orientation: 'h' }, { x: cols - 2, y: rows, orientation: 'h' }], false);

      const uRooms = [
        makeRoom('u-stair', 'Upper Landing', 'stairwell', stairX, stairY, stairW, backH),
        makeRoom('u-club', 'Upper Literary & Merchant Clubroom', 'hall', 0, backH, cols, frontH),
        makeRoom('u-flat', 'Proprietor\'s Quarters', 'living', 0, 0, cols - stairW, backH)
      ];
      uRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, 0.2, 1.6, 1.4, 'Down to Coffee Room'));
      buildFloor(1, '2nd Floor (2F)', 'Upper Salon Clubroom & Quarters', uRooms, [
        makeDoor(stairX, backH, 'h', 'wood'),
        makeDoor(Math.floor((cols - stairW) * 0.5), backH, 'h', 'wood')
      ], [{ x: 1, y: rows, orientation: 'h' }], false);
    } else if (archetype === 'rail_station') {
      const isAirport = building.typeId === 'airport_heliport';
      const platH = Math.max(3, Math.floor(rows * 0.44));
      const concH = rows - platH;
      const sideW = Math.max(3, Math.floor((cols - stairW) * 0.34));
      if (isAirport) {
        totalStories = 3;
        const gRooms = [
          makeRoom('g-tarm', 'Airside Boarding Gates & Apron Access', 'courtyard', 0, 0, cols, platH, { isOpenAir: true }),
          makeRoom('g-conc', 'Departure Concourse & Security Screening', 'hall', sideW, platH, cols - sideW - stairW, concH),
          makeRoom('g-bag', 'Check-In Counters & Baggage Handling', 'shop', 0, platH, sideW, concH),
          makeRoom('g-core', 'Elevator & Escalator Core', 'stairwell', stairX, platH, stairW, concH)
        ];
        gRooms[0].props.push(makeProp('helipad', Math.floor(cols * 0.5) - 1.5, 0.4, 3.0, Math.min(2.8, platH - 0.8), 'Active Helipad / Gate Apron'));
        gRooms[1].props.push(makeProp('counter', sideW + 0.5, platH + 0.5, Math.min(3.2, cols - sideW - stairW - 1), 0.75, 'TSA / Security X-Ray Checkpoints'));
        gRooms[3].props.push(makeProp('elevator', stairX + 0.2, platH + 0.2, 1.6, 1.4, 'Elevator & Escalators'));
        buildFloor(0, 'Terminal & Gates (1F)', 'Departure Concourse, Security Checkpoint & Boarding Gates', gRooms, [
          makeDoor(sideW + Math.floor((cols - sideW - stairW) * 0.5), rows, 'h', 'main'),
          makeDoor(sideW + Math.floor((cols - sideW - stairW) * 0.5), platH, 'h', 'arch'),
          makeDoor(sideW, platH + 1, 'v', 'wood'),
          makeDoor(stairX, platH + 1, 'v', 'wood')
        ], [{ x: 1, y: rows, orientation: 'h' }, { x: cols - 3, y: rows, orientation: 'h' }], false);

        const uRooms = [
          makeRoom('u-core', 'Elevator Core', 'stairwell', stairX, platH, stairW, concH),
          makeRoom('u-atc', 'Air Traffic Control & Radar Ops', 'office', 0, platH, sideW, concH),
          makeRoom('u-lounge', 'Airline VIP Lounge & Duty-Free Concourse', 'hall', sideW, platH, cols - sideW - stairW, concH)
        ];
        uRooms[0].props.push(makeProp('elevator', stairX + 0.2, platH + 0.2, 1.6, 1.4, 'Elevator Core'));
        buildFloor(1, 'ATC & Lounge (2F)', 'Flight Operations, Radar Control & Executive Lounge', uRooms, [
          makeDoor(stairX, platH + 1, 'v', 'wood'),
          makeDoor(sideW, platH + 1, 'v', 'wood')
        ], [], false);

        const rRooms = [
          makeRoom('rf-core', 'Tower Stair & Lift', 'stairwell', stairX, platH, stairW, concH),
          makeRoom('rf-obs', 'Radar Array, Beacon & Observation Deck', 'courtyard', 0, platH, cols - stairW, concH, { isOpenAir: true })
        ];
        rRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, platH + 0.2, 1.6, 1.4, 'Down to 2F'));
        rRooms[1].props.push(makeProp('hvac', 1.0, platH + 0.6, 2.0, 1.5, 'Radar Transponder & HVAC'));
        buildFloor(2, 'Control Roof Deck', 'Radar Array & Airfield Observation Parapet', rRooms, [makeDoor(stairX, platH + 1, 'v', 'wood')], [], true, { skipAutoFurnish: true });
      } else if (isModernEra) {
        totalStories = 3;
        const bRooms = [
          makeRoom('b-core', 'Escalator & Elevator Core', 'stairwell', stairX, platH, stairW, concH),
          makeRoom('b-metro', 'Underground Metro Subway Platforms & Tracks', 'hall', 0, 0, cols, platH),
          makeRoom('b-gate', 'Subway Fare Turnstiles & Security', 'guard', 0, platH, cols - stairW, concH)
        ];
        bRooms[0].props.push(makeProp('elevator', stairX + 0.2, platH + 0.2, 1.6, 1.4, 'Metro Elevator'));
        buildFloor(-1, 'Metro Subway (B1)', 'Underground Rapid-Transit Platforms & Turnstiles', bRooms, [
          makeDoor(Math.floor(cols * 0.5), platH, 'h', 'arch'),
          makeDoor(stairX, platH + 1, 'v', 'wood')
        ], [], false);

        const gRooms = [
          makeRoom('g-plat', 'High-Speed Rail Platforms & Overhead Catenary', 'courtyard', 0, 0, cols, platH, { isOpenAir: true }),
          makeRoom('g-conc', 'Central Transit Concourse & Retail Atrium', 'hall', sideW, platH, cols - sideW - stairW, concH),
          makeRoom('g-tick', 'Digital Ticketing, Security & Lost Property', 'office', 0, platH, sideW, concH),
          makeRoom('g-core', 'Elevator & Escalator Core', 'stairwell', stairX, platH, stairW, concH)
        ];
        gRooms[0].props.push(makeProp('bench', 1.2, platH - 1.1, Math.min(3.4, cols * 0.3), 0.7, 'Platform Benches & Departure Board'));
        gRooms[1].props.push(makeProp('counter', sideW + 0.5, platH + 0.5, Math.min(3.0, cols - sideW - stairW - 1), 0.75, 'Ticket Kiosks & Information Desk'));
        gRooms[3].props.push(makeProp('elevator', stairX + 0.2, platH + 0.2, 1.6, 1.4, 'Elevator & Escalators'));
        buildFloor(0, 'Main Concourse (1F)', 'High-Speed Rail Platforms, Concourse & Retail', gRooms, [
          makeDoor(sideW + Math.floor((cols - sideW - stairW) * 0.5), rows, 'h', 'main'),
          makeDoor(sideW + Math.floor((cols - sideW - stairW) * 0.5), platH, 'h', 'arch'),
          makeDoor(sideW, platH + 1, 'v', 'wood'),
          makeDoor(stairX, platH + 1, 'v', 'wood')
        ], [{ x: 1, y: rows, orientation: 'h' }, { x: cols - 3, y: rows, orientation: 'h' }], false);

        const uRooms = [
          makeRoom('u-core', 'Elevator Core', 'stairwell', stairX, platH, stairW, concH),
          makeRoom('u-ops', 'Transit Control Center & CCTV Room', 'office', 0, platH, sideW, concH),
          makeRoom('u-lounge', 'Commuter Food Court & Passenger Lounge', 'hall', sideW, platH, cols - sideW - stairW, concH)
        ];
        uRooms[0].props.push(makeProp('elevator', stairX + 0.2, platH + 0.2, 1.6, 1.4, 'Elevator Core'));
        buildFloor(1, 'Mezzanine & Ops (2F)', 'Transit Control Center & Commuter Lounge', uRooms, [
          makeDoor(stairX, platH + 1, 'v', 'wood'),
          makeDoor(sideW, platH + 1, 'v', 'wood')
        ], [], false);
      } else {
        // Industrial Railway Terminus: Iron-and-Glass Train Shed Platform, Ticket Concourse, Telegraph & Parcel Office + 2F Stationmaster
        const gRooms = [
          makeRoom('g-plat', 'Covered Iron-and-Glass Train Platform & Tracks', 'courtyard', 0, 0, cols, platH, { isOpenAir: true }),
          makeRoom('g-conc', 'Grand Ticket Concourse & Waiting Hall', 'hall', sideW, platH, cols - sideW - stairW, concH),
          makeRoom('g-tele', 'Telegraph, Ticket & Parcel Office', 'office', 0, platH, sideW, concH),
          makeRoom('g-stair', 'Stairwell', 'stairwell', stairX, platH, stairW, concH)
        ];
        gRooms[0].props.push(makeProp('bench', 1.2, platH - 1.1, Math.min(3.4, cols * 0.3), 0.7, 'Platform Waiting Benches'));
        gRooms[0].props.push(makeProp('crates', cols - 3.0, 0.6, 2.2, 1.2, 'Luggage & Mail Trolley'));
        gRooms[1].props.push(makeProp('counter', sideW + 0.5, platH + 0.5, Math.min(3.0, cols - sideW - stairW - 1), 0.75, 'Brass Ticket Windows'));
        gRooms[3].props.push(makeProp('stairs_up', stairX + 0.2, platH + 0.2, 1.6, 1.4, 'Up to Stationmaster'));
        buildFloor(0, 'Platform & Concourse (1F)', 'Train Platform, Ticket Concourse & Telegraph Bureau', gRooms, [
          makeDoor(sideW + Math.floor((cols - sideW - stairW) * 0.5), rows, 'h', 'main'),
          makeDoor(sideW + Math.floor((cols - sideW - stairW) * 0.5), platH, 'h', 'arch'),
          makeDoor(sideW, platH + 1, 'v', 'wood'),
          makeDoor(stairX, platH + 1, 'v', 'wood')
        ], [{ x: 1, y: rows, orientation: 'h' }, { x: cols - 3, y: rows, orientation: 'h' }], false);

        const uRooms = [
          makeRoom('u-stair', 'Upper Landing', 'stairwell', stairX, platH, stairW, concH),
          makeRoom('u-sm', 'Stationmaster\'s Office & Timetable Room', 'office', 0, platH, sideW, concH),
          makeRoom('u-sig', 'Signal & Dispatch Gallery (Overlooking Tracks)', 'hall', sideW, platH, cols - sideW - stairW, concH)
        ];
        uRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, platH + 0.2, 1.6, 1.4, 'Down to Concourse'));
        buildFloor(1, '2nd Floor (2F)', 'Stationmaster Offices & Signal Gallery', uRooms, [
          makeDoor(stairX, platH + 1, 'v', 'wood'),
          makeDoor(sideW, platH + 1, 'v', 'wood')
        ], [], false);
      }
    } else if (archetype === 'steam_factory') {
      const boilerW = Math.max(3, Math.floor(cols * 0.28));
      const topH = Math.max(3, Math.floor(rows * 0.34));
      if (building.typeId === 'tech_industrial_park' || isModernEra) {
        totalStories = 3;
        const gRooms = [
          makeRoom('g-dock', 'Automated Shipping & Loading Dock', 'storage', 0, 0, boilerW, rows),
          makeRoom('g-clean', 'Cleanroom Robotics & Assembly Floor', 'workshop', boilerW, topH, cols - boilerW, rows - topH),
          makeRoom('g-sec', 'Keycard Reception & Security Lobby', 'guard', boilerW, 0, cols - boilerW - stairW, topH),
          makeRoom('g-core', 'Freight Elevator & Stair', 'stairwell', stairX, stairY, stairW, topH)
        ];
        gRooms[1].props.push(makeProp('cubicle', boilerW + 0.8, topH + 0.8, Math.min(3.2, cols - boilerW - 2), 1.4, 'Automated Assembly & Testing Line'));
        gRooms[3].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.4, 'Freight Elevator'));
        buildFloor(0, 'Assembly & Dock (1F)', 'Cleanroom Robotics Bay, Loading Dock & Security Lobby', gRooms, [
          makeDoor(boilerW + Math.floor((cols - boilerW) * 0.5), rows, 'h', 'main'),
          makeDoor(boilerW, topH + 1, 'v', 'bars'),
          makeDoor(boilerW + 1, topH, 'h', 'wood'),
          makeDoor(stairX, topH, 'h', 'wood')
        ], [{ x: boilerW + 2, y: rows, orientation: 'h' }], false);

        const uRooms = [
          makeRoom('u-core', 'Elevator & Stair', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('u-rd', 'R&D Engineering Labs & Prototype Floor', 'office', 0, topH, cols, rows - topH),
          makeRoom('u-srv', 'Dedicated Server Room & Data Core', 'storage', 0, 0, cols - stairW, topH)
        ];
        uRooms[0].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.4, 'Elevator Core'));
        uRooms[2].props.push(makeProp('server_rack', 0.6, 0.5, 2.2, 1.2, 'High-Density Server Cluster'));
        buildFloor(1, 'R&D & Data Core (2F)', 'Engineering Laboratories & Dedicated Server Vault', uRooms, [
          makeDoor(stairX, topH, 'h', 'wood'),
          makeDoor(Math.floor((cols - stairW) * 0.5), topH, 'h', 'bars')
        ], [], false);

        const rfRooms = [
          makeRoom('rf-core', 'Roof Access Hatch', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('rf-solar', 'Rooftop Solar Array & HVAC Chillers', 'courtyard', 0, 0, cols - stairW, rows, { isOpenAir: true })
        ];
        rfRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, 0.2, 1.6, 1.4, 'Down to 2F'));
        rfRooms[1].props.push(makeProp('hvac', 1.0, 1.0, 2.4, 1.6, 'Industrial Cleanroom HVAC'));
        buildFloor(2, 'Roof Mechanical Deck', 'Solar Array & Cleanroom Filtration Units', rfRooms, [makeDoor(stairX, 1, 'v', 'wood')], [], true, { skipAutoFurnish: true });
      } else {
        // Industrial Steam Mill / Ironworks: Boiler House, Cast-Iron Machinery Floor, Foreman Office, Loading Bay + 2F Loft
        const gRooms = [
          makeRoom('g-boiler', 'Coal Steam Boiler & Engine Room', 'kitchen', 0, 0, boilerW, rows),
          makeRoom('g-floor', 'Main Cast-Iron Machinery & Loom Hall', 'workshop', boilerW, topH, cols - boilerW, rows - topH),
          makeRoom('g-fore', 'Foreman\'s Glass-Walled Office & Payroll Safe', 'office', boilerW, 0, cols - boilerW - stairW, topH),
          makeRoom('g-stair', 'Iron Factory Stair', 'stairwell', stairX, stairY, stairW, topH)
        ];
        gRooms[0].props.push(makeProp('hearth', 0.4, 0.6, Math.min(2.2, boilerW - 0.8), 1.6, 'High-Pressure Steam Boiler Furnace'));
        gRooms[1].props.push(makeProp('loom', boilerW + 0.8, topH + 0.6, Math.min(3.0, cols - boilerW - 2), 1.0, 'Belt-Driven Power Machinery Line'));
        if (rows - topH >= 5) {
          gRooms[1].props.push(makeProp('loom', boilerW + 0.8, rows - 2.0, Math.min(3.0, cols - boilerW - 2), 1.0, 'Secondary Steam Mill / Lathe Line'));
        }
        gRooms[2].props.push(makeProp('chest', boilerW + 0.5, 0.5, 1.2, 0.9, 'Iron Payroll Strongbox'));
        gRooms[3].props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.4, 'Up to Packing Floor'));
        buildFloor(0, 'Factory Floor (1F)', 'Steam Boiler, Main Machinery Hall & Foreman Office', gRooms, [
          makeDoor(boilerW + Math.floor((cols - boilerW) * 0.5), rows, 'h', 'main'),
          makeDoor(boilerW, topH + 1, 'v', 'bars'),
          makeDoor(boilerW + 1, topH, 'h', 'wood'),
          makeDoor(stairX, topH, 'h', 'wood')
        ], [{ x: boilerW + 2, y: rows, orientation: 'h' }], false);

        const uRooms = [
          makeRoom('u-stair', 'Upper Landing', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('u-pack', 'Upper Spinning, Finishing & Packing Floor', 'storage', 0, topH, cols, rows - topH),
          makeRoom('u-draft', 'Engineers\' Drafting & Pattern Loft', 'office', 0, 0, cols - stairW, topH)
        ];
        uRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, 0.2, 1.6, 1.4, 'Down to Factory Floor'));
        buildFloor(1, '2nd Floor (2F)', 'Finishing Loft & Engineering Drafting Room', uRooms, [
          makeDoor(stairX, topH, 'h', 'wood'),
          makeDoor(Math.floor((cols - stairW) * 0.5), topH, 'h', 'wood')
        ], [], false);
      }
    } else if (archetype === 'hospital') {
      const leftW = Math.max(3, Math.floor(cols * 0.30));
      const topH = Math.max(3, Math.floor(rows * 0.35));
      if (isModernEra) {
        totalStories = rng.int(5, 9);
        const bRooms = [
          makeRoom('b-core', 'Medical Elevator & Stair', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('b-mri', 'Radiology, MRI & CT Imaging Suite', 'office', leftW, topH, cols - leftW, rows - topH),
          makeRoom('b-morgue', 'Hospital Morgue & Pathology', 'storage', 0, 0, leftW, rows),
          makeRoom('b-pharm', 'Locked Central Pharmacy Vault', 'storage', leftW, 0, cols - leftW - stairW, topH)
        ];
        bRooms[0].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.4, 'Medical Elevator'));
        bRooms[1].props.push(makeProp('exam_table', leftW + 0.8, topH + 0.8, 2.2, 1.2, 'MRI / CT Scanner Bay'));
        buildFloor(-1, 'Imaging & Morgue (B1)', 'Radiology/MRI Suite, Pharmacy Vault & Morgue', bRooms, [
          makeDoor(stairX, topH, 'h', 'wood'),
          makeDoor(leftW, topH + 1, 'v', 'bars'),
          makeDoor(leftW + 1, topH, 'h', 'bars')
        ], [], false);

        const gRooms = [
          makeRoom('g-er', 'Emergency Room Trauma & Triage Bays', 'bedroom', leftW, topH, cols - leftW, rows - topH),
          makeRoom('g-admit', 'ER Reception, Waiting & Ambulance Entry', 'hall', 0, topH, leftW, rows - topH),
          makeRoom('g-trauma', 'Resuscitation & Shock Trauma Room', 'office', 0, 0, leftW, topH),
          makeRoom('g-nurs', 'Central ER Nurses\' Station & Dispatch', 'guard', leftW, 0, cols - leftW - stairW, topH),
          makeRoom('g-core', 'Medical Elevator & Fire Stair', 'stairwell', stairX, stairY, stairW, topH)
        ];
        gRooms[2].props.push(makeProp('exam_table', 0.6, 0.7, Math.min(2.0, leftW - 1), 0.9, 'Trauma Operating Bay'));
        gRooms[4].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.4, 'Medical Elevator'));
        buildFloor(0, 'Emergency & Triage (1F)', 'ER Trauma Bays, Ambulance Entrance & Nurses\' Station', gRooms, [
          makeDoor(Math.floor(leftW * 0.5), rows, 'h', 'main'),
          makeDoor(leftW, topH + 1, 'v', 'arch'),
          makeDoor(1, topH, 'h', 'wood'),
          makeDoor(leftW + 1, topH, 'h', 'wood'),
          makeDoor(stairX, topH, 'h', 'wood')
        ], [], false);

        const sRooms = [
          makeRoom('s-core', 'Medical Elevator & Stair', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('s-icu', 'Intensive Care Unit (ICU)', 'bedroom', leftW, topH, cols - leftW, rows - topH),
          makeRoom('s-or', 'Sterile Surgical Operating Rooms', 'office', 0, 0, leftW, rows),
          makeRoom('s-prep', 'Scrub Room & Anesthesia Store', 'storage', leftW, 0, cols - leftW - stairW, topH)
        ];
        sRooms[0].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.4, 'Medical Elevator'));
        sRooms[2].props.push(makeProp('exam_table', 0.6, 1.0, Math.min(2.0, leftW - 1), 1.0, 'Surgical OR Table & Lighting'));
        buildFloor(1, 'Surgery & ICU (2F)', 'Operating Rooms, Scrub Bay & Intensive Care Unit', sRooms, [
          makeDoor(stairX, topH, 'h', 'wood'),
          makeDoor(leftW, topH + 1, 'v', 'wood'),
          makeDoor(leftW + 1, topH, 'h', 'wood')
        ], [], false);

        const wRooms = [
          makeRoom('w-core', 'Medical Elevator & Stair', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('w-inpat', 'Inpatient Rooms & Recovery Wing', 'bedroom', leftW, topH, cols - leftW, rows - topH),
          makeRoom('w-admin', 'Chief of Medicine & Records Suite', 'office', 0, 0, leftW, rows),
          makeRoom('w-lab', 'Clinical Diagnostics Lab', 'office', leftW, 0, cols - leftW - stairW, topH)
        ];
        wRooms[0].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.4, 'Medical Elevator'));
        buildFloor(2, `Inpatient Wing (${totalStories}F)`, `Patient Wards, Diagnostics Lab & Chief Suite (${totalStories}-Story Center)`, wRooms, [
          makeDoor(stairX, topH, 'h', 'wood'),
          makeDoor(leftW, topH + 1, 'v', 'wood'),
          makeDoor(leftW + 1, topH, 'h', 'wood')
        ], [], false);

        const rfRooms = [
          makeRoom('rf-core', 'Trauma Elevator Overrun', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('rf-heli', 'Air-Ambulance Rooftop Helipad', 'courtyard', 0, 0, cols - stairW, rows, { isOpenAir: true }),
          makeRoom('rf-hvac', 'Medical HVAC & Oxygen Banks', 'storage', cols - stairW, topH, stairW, rows - topH, { isOpenAir: true })
        ];
        rfRooms[0].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.4, 'Trauma Elevator'));
        rfRooms[1].props.push(makeProp('helipad', Math.max(1, (cols - stairW) * 0.5 - 2.2), Math.max(1, rows * 0.5 - 2.2), 4.4, 4.4, 'Emergency Air-Ambulance Helipad (H)'));
        rfRooms[2].props.push(makeProp('hvac', cols - stairW + 0.2, topH + 0.4, 1.5, 1.5, 'Hospital HVAC Units'));
        buildFloor(3, 'Roof Helipad', 'Air-Ambulance Landing Pad & Mechanical Deck', rfRooms, [makeDoor(stairX, 1, 'v', 'wood')], [], true, { skipAutoFurnish: true });
      } else {
        // 19th-Century Municipal Hospital: Admissions, Open Sick Ward, Operating Theatre, Courtyard + 2F Private Wards
        const gRooms = [
          makeRoom('g-ward', 'Main Charity Sick Ward', 'bedroom', leftW, topH, cols - leftW, rows - topH),
          makeRoom('g-triage', 'Admissions Hall & Dispensary', 'shop', 0, topH, leftW, rows - topH),
          makeRoom('g-surg', 'Surgical Operating Theatre', 'office', 0, 0, leftW, topH),
          makeRoom('g-court', 'Fresh-Air Recovery Courtyard', 'courtyard', leftW, 0, cols - leftW - stairW, topH, { isOpenAir: true }),
          makeRoom('g-stair', 'Hospital Stair', 'stairwell', stairX, stairY, stairW, topH)
        ];
        gRooms[2].props.push(makeProp('exam_table', 0.6, 0.7, Math.min(2.0, leftW - 1), 0.9, 'Surgical Operating Table'));
        gRooms[4].props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.4, 'Up to Upper Wards'));
        buildFloor(0, 'Ground Floor (1F)', 'Admissions, Charity Sick Ward & Operating Theatre', gRooms, [
          makeDoor(Math.floor(leftW * 0.5), rows, 'h', 'main'),
          makeDoor(leftW, topH + 1, 'v', 'arch'),
          makeDoor(1, topH, 'h', 'wood'),
          makeDoor(leftW + 1, topH, 'h', 'wood'),
          makeDoor(stairX, topH, 'h', 'wood')
        ], [], false);

        const uRooms = [
          makeRoom('u-stair', 'Upper Landing', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('u-pward', 'Upper Convalescent Ward', 'bedroom', leftW, topH, cols - leftW, rows - topH),
          makeRoom('u-matron', 'Chief Surgeon & Matron\'s Suite', 'living', 0, 0, leftW, rows),
          makeRoom('u-lab', 'Pathology & Apothecary Archive', 'office', leftW, 0, cols - leftW - stairW, topH)
        ];
        uRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, 0.2, 1.6, 1.4, 'Down to 1F'));
        buildFloor(1, '2nd Floor (2F)', 'Convalescent Ward, Matron Suite & Pathology Lab', uRooms, [
          makeDoor(stairX, topH, 'h', 'wood'),
          makeDoor(leftW, topH + 1, 'v', 'wood'),
          makeDoor(leftW + 1, topH, 'h', 'wood')
        ], [], false);
      }
    } else if (archetype === 'office_tower') {
      // True Modern High-Rise Skyscraper (14–42 stories, 6 key playable vertical levels + Elevator Bank + Roof Helipad!)
      const towerHeight = rng.int(14, 42);
      totalStories = towerHeight;
      const midFloorNum = Math.max(6, Math.round(towerHeight * 0.5));
      const topH = Math.max(3, Math.floor(rows * 0.36));
      const leftW = Math.max(3, Math.floor(cols * 0.34));

      // B1: Sub-Basement Parking Garage & Backup Generator Vault
      const bRooms = [
        makeRoom('b-core', 'Elevator & Fire-Stair Core', 'stairwell', stairX, stairY, stairW, topH),
        makeRoom('b-park', 'Sub-Basement Executive Parking Garage', 'storage', 0, topH, cols, rows - topH),
        makeRoom('b-gen', 'Backup Diesel Generators & HVAC Plant', 'workshop', 0, 0, leftW, topH),
        makeRoom('b-fiber', 'Fibre-Optic Telecom & Security Hub', 'guard', leftW, 0, cols - leftW - stairW, topH)
      ];
      bRooms[0].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.3, 'Express Elevator Bank'));
      bRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, Math.max(1.5, topH - 1.3), 1.6, 1.1, 'Fire Stair Up'));
      bRooms[1].props.push(makeProp('car', 1.0, topH + 0.8, 2.4, 1.5, 'Executive Sedan'));
      if (cols >= 9) bRooms[1].props.push(makeProp('car', 4.2, topH + 0.8, 2.4, 1.5, 'Armored Courier Van'));
      bRooms[2].props.push(makeProp('hvac', 0.5, 0.5, 1.8, 1.5, 'Backup Diesel Generator'));
      buildFloor(-1, 'Parking & Mech (B1)', `Sub-Basement Garage, Generators & Fibre Hub (${towerHeight}-Story Tower)`, bRooms, [
        makeDoor(Math.floor(cols * 0.5), rows, 'h', 'arch'),
        makeDoor(1, topH, 'h', 'bars'),
        makeDoor(leftW + 1, topH, 'h', 'bars'),
        makeDoor(stairX, topH, 'h', 'wood')
      ], [], false);

      // 1F: Glass Atrium Lobby & Security Turnstiles
      const gRooms = [
        makeRoom('g-lobby', 'Glass Atrium Lobby & Security Turnstiles', 'hall', 0, topH, cols, rows - topH),
        makeRoom('g-sec', 'Building Security & Mailroom', 'guard', 0, 0, leftW, topH),
        makeRoom('g-cafe', 'Ground-Floor Espresso Bar & Lounge', 'shop', leftW, 0, cols - leftW - stairW, topH),
        makeRoom('g-core', 'Elevator & Fire-Stair Core', 'stairwell', stairX, stairY, stairW, topH)
      ];
      gRooms[0].props.push(makeProp('counter', 1.2, topH + 0.8, Math.min(3.4, cols * 0.35), 0.8, 'Reception & Keycard Security Desk'));
      gRooms[3].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.3, 'Express Elevator Bank'));
      gRooms[3].props.push(makeProp('stairs_up', stairX + 0.2, Math.max(1.5, topH - 1.3), 1.6, 1.1, 'Fire Stair'));
      buildFloor(0, 'Glass Lobby (1F)', `Atrium Lobby, Security Turnstiles & Express Elevators (${towerHeight}F Tower)`, gRooms, [
        makeDoor(Math.floor(cols * 0.5), rows, 'h', 'main'),
        makeDoor(1, topH, 'h', 'wood'),
        makeDoor(leftW + 1, topH, 'h', 'arch'),
        makeDoor(stairX, topH, 'h', 'wood')
      ], [{ x: 1, y: rows, orientation: 'h' }, { x: cols - 2, y: rows, orientation: 'h' }], false);

      // 2F: Lower Corporate Office Floor
      const mRooms = [
        makeRoom('m-core', 'Elevator & Fire-Stair Core', 'stairwell', stairX, stairY, stairW, topH),
        makeRoom('m-open', 'Open-Plan Corporate Office & Workstations', 'office', 0, topH, cols, rows - topH),
        makeRoom('m-conf', 'Glass Conference Room', 'hall', 0, 0, leftW, topH),
        makeRoom('m-break', 'Staff Breakroom & Copy Center', 'kitchen', leftW, 0, cols - leftW - stairW, topH)
      ];
      mRooms[0].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.3, 'Express Elevator Bank'));
      mRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, Math.max(1.5, topH - 1.3), 1.6, 1.1, 'Fire Stair'));
      buildFloor(1, 'Office Floor (2F)', 'Open-Plan Cubicles, Conference Room & Breakroom', mRooms, [
        makeDoor(stairX, topH, 'h', 'wood'),
        makeDoor(1, topH, 'h', 'wood'),
        makeDoor(leftW + 1, topH, 'h', 'wood')
      ], [{ x: 2, y: rows, orientation: 'h' }, { x: cols - 3, y: rows, orientation: 'h' }], false);

      // Mid-Rise High-Rise Corporate / Trading / Tech Floor
      const midRooms = [
        makeRoom('h-core', 'Elevator & Fire-Stair Core', 'stairwell', stairX, stairY, stairW, topH),
        makeRoom('h-trade', 'High-Rise Operations & Trading / Tech Floor', 'office', 0, topH, cols, rows - topH),
        makeRoom('h-war', 'Glass Strategy & Client War Room', 'hall', 0, 0, leftW, topH),
        makeRoom('h-noc', 'IT Network & Security Closet', 'storage', leftW, 0, cols - leftW - stairW, topH)
      ];
      midRooms[0].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.3, 'Express Elevator Bank'));
      midRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, Math.max(1.5, topH - 1.3), 1.6, 1.1, 'Fire Stair'));
      midRooms[3].props.push(makeProp('server_rack', leftW + 0.4, 0.5, 1.6, 1.2, 'Floor Network & Switch Racks'));
      buildFloor(2, `Mid-Rise (${midFloorNum}F)`, `Typical High-Rise Corporate & IT Floor (${midFloorNum} of ${towerHeight})`, midRooms, [
        makeDoor(stairX, topH, 'h', 'wood'),
        makeDoor(1, topH, 'h', 'wood'),
        makeDoor(leftW + 1, topH, 'h', 'bars')
      ], [{ x: 1, y: rows, orientation: 'h' }, { x: cols - 2, y: rows, orientation: 'h' }], false);

      // Top Executive Penthouse & Locked Server Vault
      const tRooms = [
        makeRoom('t-core', 'Express Elevator Core', 'stairwell', stairX, stairY, stairW, topH),
        makeRoom('t-exec', 'Executive Boardroom & Corner CEO Suite', 'office', 0, topH, cols, rows - topH),
        makeRoom('t-srv', 'Locked Server & Data Vault', 'storage', 0, 0, leftW, topH),
        makeRoom('t-arch', 'Corporate Legal Archives & Safe', 'office', leftW, 0, cols - leftW - stairW, topH)
      ];
      tRooms[0].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.3, 'Executive Keycard Elevator'));
      tRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, Math.max(1.5, topH - 1.3), 1.6, 1.1, 'Roof Access Stair'));
      tRooms[2].props.push(makeProp('server_rack', 0.5, 0.5, Math.min(2.2, leftW - 1), 1.4, 'Air-Gapped Corporate Mainframe Vault'));
      buildFloor(3, `Executive (${towerHeight}F)`, `Top-Floor Boardroom, CEO Suite & Locked Server Vault`, tRooms, [
        makeDoor(stairX, topH, 'h', 'wood'),
        makeDoor(1, topH, 'h', 'bars'),
        makeDoor(leftW + 1, topH, 'h', 'wood')
      ], [{ x: 1, y: rows, orientation: 'h' }, { x: cols - 2, y: rows, orientation: 'h' }], false);

      // Rooftop Helipad & HVAC Mechanical Penthouse
      const rfRooms = [
        makeRoom('rf-core', 'Roof Stair & Elevator Overrun', 'stairwell', stairX, stairY, stairW, topH),
        makeRoom('rf-heli', 'Skyscraper Rooftop Helipad & Parapet', 'courtyard', 0, topH, cols, rows - topH, { isOpenAir: true }),
        makeRoom('rf-hvac', 'HVAC Chillers & Antenna Array', 'storage', 0, 0, cols - stairW, topH, { isOpenAir: true })
      ];
      rfRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, 0.2, 1.6, 1.4, 'Down to Executive'));
      const heliSize = Math.min(4.6, Math.max(2.6, Math.min(cols - 2, rows - topH - 1)));
      rfRooms[1].props.push(makeProp('helipad', (cols - heliSize) * 0.5, topH + (rows - topH - heliSize) * 0.5, heliSize, heliSize, 'Executive Rooftop Helipad (H)'));
      rfRooms[2].props.push(makeProp('hvac', 0.8, 0.6, 2.2, 1.5, 'Tower HVAC Chiller Bank'));
      if (cols - stairW >= 6) rfRooms[2].props.push(makeProp('hvac', 3.6, 0.6, 2.0, 1.5, 'Telecom Relay & Cooling Unit'));
      buildFloor(4, 'Roof Helipad', `Skyscraper Roof Deck, Helipad & HVAC (${towerHeight}F+)`, rfRooms, [makeDoor(stairX, topH, 'h', 'wood')], [], true, { skipAutoFurnish: true });
    } else if (archetype === 'police_fire_hq') {
      // Modern Fire Station & Emergency Rescue Depot: Apparatus Garage Bay, Radio Dispatch, Gear Locker + 2F Crew Quarters
      const bayW = Math.max(4, Math.floor(cols * 0.56));
      const topH = Math.max(3, Math.floor(rows * 0.36));
      const gRooms = [
        makeRoom('g-bay', 'Fire Engine & Ambulance Apparatus Bay', 'workshop', 0, 0, bayW, rows),
        makeRoom('g-disp', 'Emergency Radio Dispatch & Watch Desk', 'guard', bayW, topH, cols - bayW, rows - topH),
        makeRoom('g-gear', 'Turnout Gear & Medical Supply Locker', 'storage', bayW, 0, cols - bayW - stairW, topH),
        makeRoom('g-stair', 'Stairwell & Fire Pole', 'stairwell', stairX, stairY, stairW, topH)
      ];
      gRooms[0].props.push(makeProp('truck', 0.8, Math.max(1, rows * 0.25), Math.min(3.4, bayW - 1.6), Math.min(2.6, rows * 0.5), 'Fire Engine / Rescue Apparatus'));
      gRooms[3].props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.4, 'Up to Crew Quarters'));
      buildFloor(0, 'Apparatus Bay (1F)', 'Engine Bay, Radio Dispatch & Supply Locker', gRooms, [
        makeDoor(Math.floor(bayW * 0.5), rows, 'h', 'arch'),
        makeDoor(bayW + 1, rows, 'h', 'main'),
        makeDoor(bayW, topH + 1, 'v', 'wood'),
        makeDoor(bayW + 1, topH, 'h', 'wood'),
        makeDoor(stairX, topH, 'h', 'wood')
      ], [], false);

      const uRooms = [
        makeRoom('u-stair', 'Upper Landing & Pole', 'stairwell', stairX, stairY, stairW, topH),
        makeRoom('u-bunk', 'Duty Crew Bunkroom', 'bedroom', 0, topH, bayW, rows - topH),
        makeRoom('u-mess', 'Crew Kitchen & Briefing Lounge', 'kitchen', 0, 0, bayW, topH),
        makeRoom('u-chief', 'Station Chief\'s Office', 'office', bayW, topH, cols - bayW, rows - topH),
        makeRoom('u-gym', 'Equipment & Fitness Room', 'hall', bayW, 0, cols - bayW - stairW, topH)
      ];
      uRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, 0.2, 1.6, 1.4, 'Down to Bay'));
      buildFloor(1, 'Crew Quarters (2F)', 'Bunkroom, Kitchen, Chief Office & Gym', uRooms, [
        makeDoor(stairX, topH, 'h', 'wood'),
        makeDoor(bayW, topH + 1, 'v', 'wood'),
        makeDoor(Math.floor(bayW * 0.5), topH, 'h', 'wood'),
        makeDoor(bayW + 1, topH, 'h', 'wood')
      ], [], false);
    } else if (archetype === 'temple') {
      const hasCrypt = building.typeId === 'major_temple';
      const porchH = 2;
      const rearH = Math.max(2, Math.floor(rows * 0.24));
      const cellaH = rows - porchH - rearH;
      const sideW = Math.max(2, Math.floor(cols * 0.22));
      const cellaW = cols - sideW * 2;

      if (hasCrypt) {
        const cRooms = [
          makeRoom('c-stair', 'Crypt Steps', 'stairwell', cols - stairW, 0, stairW, rearH),
          makeRoom('c-vault', 'Buried Reliquary & Oracle Chamber', 'sanctuary', 0, 0, cols - stairW, rows)
        ];
        cRooms[0].props.push(makeProp('stairs_up', cols - stairW + 0.2, 0.2, 1.6, 1.4, 'Up to Sanctuary'));
        buildFloor(-1, 'Under-Crypt (-1)', 'Ancient Foundations & Sacred Reliquary', cRooms, [makeDoor(cols - stairW, 1, 'v', 'bars')], [], false);
      }

      const gRooms = [
        makeRoom('g-portico', 'Pronaos (Columned Portico)', 'courtyard', 0, rows - porchH, cols, porchH, { isOpenAir: true }),
        makeRoom('g-cella', cultureId === 'persian' ? 'Sacred Fire Sanctuary' : 'Main Cella (Sanctuary)', 'sanctuary', sideW, rearH, cellaW, cellaH),
        makeRoom('g-vestry', 'Priests\' Vestry', 'office', 0, rearH, sideW, cellaH),
        makeRoom('g-offer', 'Votive Offerings Chamber', 'storage', sideW + cellaW, rearH, sideW, cellaH),
        makeRoom('g-treasury', 'Opisthodomos (Temple Treasury)', 'storage', 0, 0, hasCrypt ? cols - stairW : cols, rearH)
      ];
      gRooms[0].props = [];
      for (let px = 0.7; px < cols - 0.5; px += 2) {
        gRooms[0].props.push(makeProp('pillar', px, rows - 0.85, 0.45, 0.45));
      }
      if (hasCrypt) {
        const st = makeRoom('g-stair', 'Crypt Access', 'stairwell', cols - stairW, 0, stairW, rearH);
        st.props.push(makeProp('stairs_down', cols - stairW + 0.2, 0.2, 1.6, 1.4, 'Down to Crypt'));
        gRooms.push(st);
      }
      const gDoors = [
        makeDoor(Math.floor(cols * 0.5), rows - porchH, 'h', 'main'),
        makeDoor(sideW, rearH + Math.floor(cellaH * 0.5), 'v', 'wood'),
        makeDoor(sideW + cellaW, rearH + Math.floor(cellaH * 0.5), 'v', 'wood'),
        makeDoor(Math.floor(cols * 0.5), rearH, 'h', 'bars')
      ];
      if (hasCrypt) gDoors.push(makeDoor(cols - stairW, 1, 'v', 'wood'));
      buildFloor(0, 'Sanctuary Floor (1F)', 'Portico, Cella & Temple Treasury', gRooms, gDoors, [], false);
    } else if (archetype === 'monastery') {
      // Medieval Abbey / Priory / Sufi Ribat: Cloister Courtyard, Abbey Chapel, Scriptorium, Refectory + Upper Dormitory + Crypt
      const leftW = Math.max(3, Math.floor(cols * 0.28));
      const rightW = Math.max(3, Math.floor(cols * 0.28));
      const midW = Math.max(3, cols - leftW - rightW);
      const topH = Math.max(3, Math.floor(rows * 0.32));
      const botH = Math.max(2, Math.floor(rows * 0.24));
      const midH = Math.max(3, rows - topH - botH);

      // Under-Crypt / Reliquary (-1)
      const cRooms = [
        makeRoom('c-stair', 'Crypt Steps', 'stairwell', stairX, stairY, stairW, topH),
        makeRoom('c-crypt', 'Abbey Reliquary & Vaulted Crypt', 'sanctuary', 0, 0, cols - stairW, rows)
      ];
      cRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.4, 'Up to Cloister'));
      buildFloor(-1, 'Under-Crypt (-1)', 'Vaulted Reliquary & Founder Tombs', cRooms, [makeDoor(stairX, 1, 'v', 'bars')], [], false);

      // Ground Floor (1F): Cloister Courtyard, Chapel, Scriptorium, Refectory, Gatehouse
      const gRooms = [
        makeRoom('g-stair', 'Cloister Stair', 'stairwell', stairX, stairY, stairW, topH),
        makeRoom('g-cloister', 'Open Cloister Garth & Herb Garden', 'courtyard', leftW, topH, midW, midH, { isOpenAir: true }),
        makeRoom('g-chapel', cultureId === 'islamic_caliphate' ? 'Ribat Prayer Hall' : 'Abbey Chapel & Choir', 'sanctuary', leftW, 0, cols - leftW - stairW, topH),
        makeRoom('g-script', 'Scriptorium & Manuscript Library', 'office', 0, 0, leftW, topH + Math.floor(midH * 0.5)),
        makeRoom('g-refect', 'Monastic Refectory & Kitchen', 'kitchen', 0, topH + Math.floor(midH * 0.5), leftW, rows - (topH + Math.floor(midH * 0.5))),
        makeRoom('g-chapter', 'Chapter House & Almonry', 'hall', leftW, topH + midH, cols - leftW, botH),
        makeRoom('g-cellar', 'Brewery, Larder & Infirmary', 'storage', leftW + midW, topH, rightW, midH)
      ];
      gRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.2, 'Up to Dormitory'));
      gRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, topH - 1.3, 1.6, 1.1, 'Down to Crypt'));
      buildFloor(0, 'Cloister Floor (1F)', 'Cloister Garth, Abbey Chapel, Scriptorium & Refectory', gRooms, [
        makeDoor(leftW + Math.floor(midW * 0.5), rows, 'h', 'main'),
        makeDoor(leftW + Math.floor(midW * 0.5), topH + midH, 'h', 'arch'),
        makeDoor(leftW + Math.floor(midW * 0.5), topH, 'h', 'arch'),
        makeDoor(leftW, topH + 1, 'v', 'wood'),
        makeDoor(leftW, rows - 1, 'v', 'wood'),
        makeDoor(leftW + midW, topH + 1, 'v', 'wood'),
        makeDoor(stairX, topH, 'h', 'wood')
      ], [], false);

      // 2nd Floor (2F): Monks' / Nuns' Dormitory & Abbot's Study
      const uRooms = [
        makeRoom('u-stair', 'Upper Landing', 'stairwell', stairX, stairY, stairW, topH),
        makeRoom('u-abbot', 'Abbot / Prior\'s Chamber', 'office', 0, 0, cols - stairW, topH),
        makeRoom('u-dorm', 'Cloister Dormitory & Cells', 'bedroom', 0, topH, cols, rows - topH)
      ];
      uRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, 0.2, 1.6, 1.4, 'Down to Cloister'));
      buildFloor(1, '2nd Floor (2F)', 'Monastic Dormitory & Abbot\'s Study', uRooms, [
        makeDoor(stairX, topH, 'h', 'wood'),
        makeDoor(Math.floor((cols - stairW) * 0.5), topH, 'h', 'wood')
      ], [{ x: 1, y: rows, orientation: 'h' }, { x: cols - 2, y: rows, orientation: 'h' }], false);
    } else if (archetype === 'military') {
      const topH = Math.max(3, Math.floor(rows * 0.36));
      const leftW = Math.max(3, Math.floor(cols * 0.34));

      // Cellar Dungeon (-1)
      const cellW = Math.max(2, Math.floor((cols - stairW) / 3));
      const cRooms = [
        makeRoom('c-stair', 'Dungeon Steps', 'stairwell', stairX, stairY, stairW, topH),
        makeRoom('c-guard', 'Gaoler\'s Post & Corridor', 'guard', 0, topH, cols, rows - topH),
        makeRoom('c-c1', 'Holding Cell 1', 'cell', 0, 0, cellW, topH),
        makeRoom('c-c2', 'Holding Cell 2', 'cell', cellW, 0, cellW, topH),
        makeRoom('c-c3', 'Interrogation / Strong Cell', 'cell', cellW * 2, 0, cols - stairW - cellW * 2, topH)
      ];
      cRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.4, 'Up to Guardroom'));
      const cDoors = [
        makeDoor(stairX, topH, 'h', 'bars'),
        makeDoor(Math.floor(cellW * 0.5), topH, 'h', 'bars'),
        makeDoor(cellW + Math.floor(cellW * 0.5), topH, 'h', 'bars'),
        makeDoor(cellW * 2 + 1, topH, 'h', 'bars')
      ];
      buildFloor(-1, 'Cells (-1)', 'Holding Cells & Gaoler\'s Post', cRooms, cDoors, [], false);

      // Ground Floor (1F) — honors open drill courtyard for courtyard-shaped Barracks!
      if (isCourtyardShape && cols >= 10 && rows >= 8) {
        const rightW = Math.max(3, Math.floor(cols * 0.26));
        const midW = cols - leftW - rightW;
        const botH = Math.max(2, Math.floor(rows * 0.24));
        const midH = rows - topH - botH;
        const gRooms = [
          makeRoom('g-stair', 'Stairwell', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('g-court', 'Central Drill & Muster Courtyard', 'courtyard', leftW, topH, midW, midH, { isOpenAir: true }),
          makeRoom('g-duty', 'Gate Guardroom & Duty Desk', 'guard', leftW, topH + midH, cols - leftW, botH),
          makeRoom('g-cmd', 'Commander\'s Office', 'office', leftW, 0, cols - leftW - stairW, topH),
          makeRoom('g-armory', 'Armory & Weapons Rack', 'guard', 0, 0, leftW, topH),
          makeRoom('g-mess', 'Mess Hall & Provisions', 'kitchen', 0, topH, leftW, rows - topH),
          makeRoom('g-kit', 'Quartermaster Store', 'storage', leftW + midW, topH, rightW, midH)
        ];
        gRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.2, 'Up to Barracks'));
        gRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, topH - 1.3, 1.6, 1.1, 'Down to Cells'));
        const gDoors = [
          makeDoor(leftW + Math.floor(midW * 0.5), rows, 'h', 'main'),
          makeDoor(leftW + Math.floor(midW * 0.5), topH + midH, 'h', 'arch'),
          makeDoor(leftW + 1, topH, 'h', 'wood'),
          makeDoor(leftW, 1, 'v', 'bars'),
          makeDoor(leftW, topH + 1, 'v', 'wood'),
          makeDoor(leftW + midW, topH + 1, 'v', 'wood'),
          makeDoor(stairX, topH, 'h', 'wood')
        ];
        buildFloor(0, 'Ground Floor (1F)', 'Drill Courtyard, Guardroom, Armory & Mess', gRooms, gDoors, [], false);
      } else {
        const gRooms = [
          makeRoom('g-stair', 'Stairwell', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('g-duty', 'Guardroom & Duty Desk', 'guard', leftW, topH, cols - leftW, rows - topH),
          makeRoom('g-cmd', 'Commander\'s Office', 'office', leftW, 0, cols - leftW - stairW, topH),
          makeRoom('g-armory', 'Armory & Equipment Rack', 'guard', 0, 0, leftW, topH),
          makeRoom('g-mess', 'Mess Hall & Provisions', 'kitchen', 0, topH, leftW, rows - topH)
        ];
        gRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.2, 'Up to Barracks'));
        gRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, topH - 1.3, 1.6, 1.1, 'Down to Cells'));
        const gDoors = [
          makeDoor(leftW + Math.floor((cols - leftW) * 0.5), rows, 'h', 'main'),
          makeDoor(leftW, topH + 1, 'v', 'wood'),
          makeDoor(leftW, 1, 'v', 'bars'),
          makeDoor(leftW + 1, topH, 'h', 'wood'),
          makeDoor(stairX, topH, 'h', 'wood')
        ];
        buildFloor(0, 'Ground Floor (1F)', 'Guardroom, Armory & Commander\'s Office', gRooms, gDoors, [], false);
      }

      // 2nd Floor (Barracks Dormitory)
      const uRooms = [
        makeRoom('u-stair', 'Upper Landing', 'stairwell', stairX, stairY, stairW, topH),
        makeRoom('u-dorm', 'Soldiers\' Bunk Dormitory', 'bedroom', 0, topH, cols, rows - topH),
        makeRoom('u-off', 'Officers\' Quarters', 'bedroom', 0, 0, leftW, topH),
        makeRoom('u-kit', 'Rations & Gear Loft', 'storage', leftW, 0, cols - leftW - stairW, topH)
      ];
      uRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, 0.2, 1.6, 1.4, 'Down to 1F'));
      const uDoors = [
        makeDoor(stairX, topH, 'h', 'wood'),
        makeDoor(Math.floor(leftW * 0.5), topH, 'h', 'wood'),
        makeDoor(leftW + 1, topH, 'h', 'wood')
      ];
      buildFloor(1, '2nd Floor (2F)', 'Bunk Dormitory & Officers\' Quarters', uRooms, uDoors, [
        { x: 2, y: rows, orientation: 'h' },
        { x: cols - 3, y: rows, orientation: 'h' }
      ], false);
    } else if (archetype === 'civic_hall') {
      const sideW = Math.max(3, Math.floor(cols * 0.26));
      const topH = Math.max(3, Math.floor(rows * 0.34));
      if (isModernEra) {
        totalStories = building.typeId === 'department_arcade' ? 3 : 4;
        const isMall = building.typeId === 'department_arcade';
        const gRooms = [
          makeRoom('g-core', 'Elevator & Escalator Core', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('g-atrium', isMall ? 'Glass Shopping Atrium & Food Court' : 'Civic Center Public Atrium & Metal Detectors', 'hall', sideW, 0, cols - sideW - stairW, rows),
          makeRoom('g-left1', isMall ? 'Anchor Retail Boutique' : 'Public Records & Permit Counters', 'shop', 0, 0, sideW, Math.floor(rows * 0.5)),
          makeRoom('g-left2', isMall ? 'Electronics & Bookstore' : 'Civic Clerks & Security Desk', 'guard', 0, Math.floor(rows * 0.5), sideW, rows - Math.floor(rows * 0.5)),
          makeRoom('g-store', isMall ? 'Loading & Stockroom' : 'Civic Archives & Vault', 'storage', cols - stairW, topH, stairW, rows - topH)
        ];
        gRooms[0].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.4, 'Public Elevator Core'));
        buildFloor(0, 'Ground Atrium (1F)', isMall ? 'Shopping Concourse & Retail Stores' : 'Public Atrium, Permit Desk & Security', gRooms, [
          makeDoor(sideW + Math.floor((cols - sideW - stairW) * 0.5), rows, 'h', 'main'),
          makeDoor(sideW, 1, 'v', 'arch'),
          makeDoor(sideW, rows - 2, 'v', 'wood'),
          makeDoor(stairX, 1, 'v', 'wood'),
          makeDoor(cols - stairW, topH + 1, 'v', 'bars')
        ], [], false);

        const uRooms = [
          makeRoom('u-core', 'Elevator Core', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('u-main', isMall ? 'Upper Retail Gallery & Cinema Lobby' : 'City Council Chambers / Main Courtroom', 'hall', sideW, 0, cols - sideW - stairW, rows),
          makeRoom('u-off', isMall ? 'Mall Management & Security CCTV' : 'Judges\' & Councilors\' Chambers', 'office', 0, 0, sideW, rows),
          makeRoom('u-srv', isMall ? 'Server & Electrical Room' : 'Municipal Data & Evidence Vault', 'storage', cols - stairW, topH, stairW, rows - topH)
        ];
        uRooms[0].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.4, 'Public Elevator Core'));
        buildFloor(1, isMall ? 'Upper Gallery (2F)' : 'Chambers & Courts (2F)', isMall ? 'Upper Mall Stores & Management' : 'Council Chambers, Courtrooms & Data Vault', uRooms, [
          makeDoor(stairX, 1, 'v', 'wood'),
          makeDoor(sideW, Math.floor(rows * 0.5), 'v', 'wood'),
          makeDoor(cols - stairW, topH + 1, 'v', 'bars')
        ], [], false);

        const tRooms = [
          makeRoom('t-core', 'Elevator Core', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('t-exec', isMall ? 'Rooftop Dining Terrace & Cinema' : 'Mayor\'s Office & Municipal Planning Suite', 'office', sideW, 0, cols - sideW - stairW, rows),
          makeRoom('t-conf', isMall ? 'VIP Lounge' : 'Press Briefing & Crisis Room', 'hall', 0, 0, sideW, rows),
          makeRoom('t-mech', 'HVAC & Comms Room', 'storage', cols - stairW, topH, stairW, rows - topH)
        ];
        tRooms[0].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.4, 'Elevator Core'));
        buildFloor(2, isMall ? '3rd Level (3F)' : `Executive Suite (${totalStories}F)`, isMall ? 'Upper Entertainment & Terrace' : 'Mayor\'s Suite, Press Room & Municipal Planning', tRooms, [
          makeDoor(stairX, 1, 'v', 'wood'),
          makeDoor(sideW, Math.floor(rows * 0.5), 'v', 'wood')
        ], [], false);
      } else if (isCourtyardShape && cols >= 10 && rows >= 8) {
        const rightW = Math.max(3, Math.floor(cols * 0.24));
        const midW = cols - sideW - rightW;
        const botH = Math.max(2, Math.floor(rows * 0.24));
        const midH = rows - topH - botH;
        const gRooms = [
          makeRoom('g-stair', 'Stairwell', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('g-court', 'Colonnaded Peristyle Court', 'courtyard', sideW, topH, midW, midH, { isOpenAir: true }),
          makeRoom('g-hall', building.typeId === 'curia' ? 'Council Chamber' : 'Grand Assembly & Court Hall', 'hall', sideW, 0, cols - sideW - stairW, topH),
          makeRoom('g-vest', 'Entrance Portico & Lobby', 'hall', sideW, topH + midH, cols - sideW, botH),
          makeRoom('g-arch', 'Civic Archives & Registry', 'office', 0, 0, sideW, Math.floor(rows * 0.5)),
          makeRoom('g-wait', 'Clerks & Petitioners\' Wing', 'office', 0, Math.floor(rows * 0.5), sideW, rows - Math.floor(rows * 0.5)),
          makeRoom('g-treas', 'Civic Strongroom', 'storage', sideW + midW, topH, rightW, midH)
        ];
        gRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.4, 'Up to Gallery'));
        buildFloor(0, 'Ground Floor (1F)', 'Peristyle Courtyard, Assembly Hall & Archives', gRooms, [
          makeDoor(sideW + Math.floor(midW * 0.5), rows, 'h', 'main'),
          makeDoor(sideW + Math.floor(midW * 0.5), topH + midH, 'h', 'arch'),
          makeDoor(sideW + Math.floor(midW * 0.5), topH, 'h', 'arch'),
          makeDoor(sideW, 1, 'v', 'wood'),
          makeDoor(sideW, rows - 2, 'v', 'wood'),
          makeDoor(stairX, 1, 'v', 'wood'),
          makeDoor(sideW + midW, topH + 1, 'v', 'bars')
        ], [], false);
      } else {
        const gRooms = [
          makeRoom('g-stair', 'Stairwell', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('g-hall', building.typeId === 'curia' ? 'Council Chamber' : 'Grand Nave & Court Hall', 'hall', sideW, 0, cols - sideW - stairW, rows),
          makeRoom('g-arch', 'Civic Archives & Registry', 'office', 0, 0, sideW, Math.floor(rows * 0.5)),
          makeRoom('g-wait', 'Clerks & Petitioners\' Vestibule', 'office', 0, Math.floor(rows * 0.5), sideW, rows - Math.floor(rows * 0.5)),
          makeRoom('g-treas', 'Civic Strongroom', 'storage', cols - stairW, topH, stairW, rows - topH)
        ];
        gRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.4, 'Up to Gallery'));
        const gDoors = [
          makeDoor(sideW + Math.floor((cols - sideW - stairW) * 0.5), rows, 'h', 'main'),
          makeDoor(sideW, 1, 'v', 'wood'),
          makeDoor(sideW, rows - 2, 'v', 'wood'),
          makeDoor(stairX, 1, 'v', 'wood'),
          makeDoor(cols - stairW, topH + 1, 'v', 'bars')
        ];
        buildFloor(0, 'Ground Floor (1F)', 'Grand Assembly Hall & Civic Archives', gRooms, gDoors, [], false);
      }

      const uRooms = [
        makeRoom('u-stair', 'Upper Landing', 'stairwell', stairX, stairY, stairW, topH),
        makeRoom('u-gal', 'Upper Viewing Gallery', 'hall', sideW, 0, cols - sideW - stairW, rows),
        makeRoom('u-delib', 'Magistrates\' Deliberation Room', 'office', 0, 0, sideW, rows),
        makeRoom('u-vault', 'Charter & Seal Vault', 'storage', cols - stairW, topH, stairW, rows - topH)
      ];
      uRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, 0.2, 1.6, 1.4, 'Down to 1F'));
      buildFloor(1, '2nd Floor (2F)', 'Viewing Gallery & Private Chambers', uRooms, [
        makeDoor(stairX, 1, 'v', 'wood'),
        makeDoor(sideW, Math.floor(rows * 0.5), 'v', 'wood'),
        makeDoor(cols - stairW, topH + 1, 'v', 'bars')
      ], [], false);
    } else if (archetype === 'baths') {
      if (isCourtyardShape && cols >= 10 && rows >= 8) {
        const leftW = Math.max(3, Math.floor(cols * 0.3));
        const rightW = Math.max(3, Math.floor(cols * 0.3));
        const midW = cols - leftW - rightW;
        const topH = Math.max(3, Math.floor(rows * 0.3));
        const botH = Math.max(2, Math.floor(rows * 0.26));
        const midH = rows - topH - botH;
        const gRooms = [
          makeRoom('g-palae', 'Palaestra (Open Exercise Courtyard)', 'courtyard', leftW, topH, midW, midH, { isOpenAir: true }),
          makeRoom('g-apody', 'Apodyterium (Changing Hall)', 'hall', leftW, topH + midH, midW, botH),
          makeRoom('g-frig', 'Frigidarium (Cold Plunge)', 'bath', leftW + midW, topH, rightW, rows - topH),
          makeRoom('g-tepid', 'Tepidarium (Warm Room)', 'bath', 0, topH, leftW, rows - topH),
          makeRoom('g-cald', 'Caldarium (Hot Steam Bath)', 'bath', 0, 0, cols, topH)
        ];
        buildFloor(0, 'Bathhouse Floor', 'Palaestra Courtyard, Cold, Warm & Hot Baths', gRooms, [
          makeDoor(leftW + Math.floor(midW * 0.5), rows, 'h', 'main'),
          makeDoor(leftW + Math.floor(midW * 0.5), topH + midH, 'h', 'arch'),
          makeDoor(leftW + Math.floor(midW * 0.5), topH, 'h', 'arch'),
          makeDoor(leftW, topH + 1, 'v', 'arch'),
          makeDoor(leftW + midW, topH + 1, 'v', 'arch')
        ], [], false);
      } else {
        const splitX = Math.floor(cols * 0.5);
        const splitY = Math.floor(rows * 0.5);
        const gRooms = [
          makeRoom('g-apody', 'Apodyterium (Changing Hall)', 'hall', 0, splitY, splitX, rows - splitY),
          makeRoom('g-frig', 'Frigidarium (Cold Pool)', 'bath', splitX, splitY, cols - splitX, rows - splitY),
          makeRoom('g-tepid', 'Tepidarium (Warm Room)', 'bath', 0, 0, splitX, splitY),
          makeRoom('g-cald', 'Caldarium (Hot Steam Bath)', 'bath', splitX, 0, cols - splitX, splitY)
        ];
        const gDoors = [
          makeDoor(Math.floor(splitX * 0.5), rows, 'h', 'main'),
          makeDoor(splitX, splitY + 1, 'v', 'arch'),
          makeDoor(Math.floor(splitX * 0.5), splitY, 'h', 'arch'),
          makeDoor(splitX, Math.floor(splitY * 0.5), 'v', 'arch')
        ];
        buildFloor(0, 'Bathhouse Floor', 'Changing Hall, Cold, Warm & Hot Baths', gRooms, gDoors, [], false);
      }
    } else if (archetype === 'warehouse') {
      const offW = Math.max(3, Math.floor(cols * 0.3));
      const topH = Math.max(3, Math.floor(rows * 0.36));
      if (isCourtyardShape && cols >= 10 && rows >= 8) {
        const rightW = Math.max(3, Math.floor(cols * 0.26));
        const midW = cols - offW - rightW;
        const botH = Math.max(2, Math.floor(rows * 0.24));
        const midH = rows - topH - botH;
        const isMarket = building.typeId === 'macellum';
        const gRooms = [
          makeRoom('g-stair', 'Loft Stairs', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('g-court', isMarket ? 'Central Market Courtyard & Fountain' : 'Central Cargo & Wagon Courtyard', 'courtyard', offW, topH, midW, midH, { isOpenAir: true }),
          makeRoom('g-gate', isMarket ? 'Market Portico & Stalls' : 'Front Loading Gatehouse', 'shop', offW, topH + midH, cols - offW, botH),
          makeRoom('g-bay', isMarket ? 'North Covered Market Stalls' : 'Main Covered Cargo Wing', 'storage', offW, 0, cols - offW - stairW, topH),
          makeRoom('g-office', 'Factor\'s Counting House', 'office', 0, topH, offW, rows - topH),
          makeRoom('g-lock', 'Bonded High-Value Lockup', 'storage', 0, 0, offW, topH),
          makeRoom('g-annex', isMarket ? 'Meat & Fish Stalls' : 'East Goods Wing', 'shop', offW + midW, topH, rightW, midH)
        ];
        gRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.4, 'Up to Loft'));
        buildFloor(0, 'Ground Floor (1F)', isMarket ? 'Courtyard Market Stalls & Counting House' : 'Cargo Courtyard, Counting Office & Lockup', gRooms, [
          makeDoor(offW + Math.floor(midW * 0.5), rows, 'h', 'main'),
          makeDoor(offW + Math.floor(midW * 0.5), topH + midH, 'h', 'arch'),
          makeDoor(offW + Math.floor(midW * 0.5), topH, 'h', 'arch'),
          makeDoor(offW, topH + 1, 'v', 'wood'),
          makeDoor(offW, 1, 'v', 'bars'),
          makeDoor(offW + midW, topH + 1, 'v', 'wood'),
          makeDoor(stairX, topH, 'h', 'wood')
        ], [], false);
      } else {
        const gRooms = [
          makeRoom('g-stair', 'Loft Stairs', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('g-bay', 'Main Cargo & Grain Bay', 'storage', offW, 0, cols - offW - stairW, rows),
          makeRoom('g-office', 'Factor\'s Counting House', 'office', 0, rows - (rows - topH), offW, rows - topH),
          makeRoom('g-lock', 'Bonded High-Value Lockup', 'storage', 0, 0, offW, topH),
          makeRoom('g-dock', 'Loading Annex', 'storage', cols - stairW, topH, stairW, rows - topH)
        ];
        gRooms[0].props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.4, 'Up to Loft'));
        const gDoors = [
          makeDoor(offW + Math.floor((cols - offW - stairW) * 0.5), rows, 'h', 'main'),
          makeDoor(offW, rows - 2, 'v', 'wood'),
          makeDoor(offW, 1, 'v', 'bars'),
          makeDoor(stairX, 1, 'v', 'wood'),
          makeDoor(cols - stairW, topH + 1, 'v', 'wood')
        ];
        buildFloor(0, 'Ground Floor (1F)', 'Cargo Bay, Counting Office & Lockup', gRooms, gDoors, [], false);
      }

      const uRooms = [
        makeRoom('u-stair', 'Loft Landing', 'stairwell', stairX, stairY, stairW, topH),
        makeRoom('u-loft', 'Upper Dry-Goods & Grain Loft', 'storage', 0, 0, cols - stairW, rows),
        makeRoom('u-watch', 'Watchman\'s Bunk', 'bedroom', cols - stairW, topH, stairW, rows - topH)
      ];
      uRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, 0.2, 1.6, 1.4, 'Down to Bay'));
      buildFloor(1, 'Upper Loft (2F)', 'Dry Storage Loft & Watchman Bunk', uRooms, [
        makeDoor(stairX, 1, 'v', 'wood'),
        makeDoor(cols - stairW, topH + 1, 'v', 'wood')
      ], [], false);
    } else if (archetype === 'cookshop') {
      const frontH = Math.max(3, Math.floor(rows * 0.48));
      const backH = rows - frontH;
      const hasUpper = building.households > 0 || cols >= 7;
      const kitW = Math.max(3, cols - (hasUpper ? stairW : 0) - 2);
      const gRooms = [
        makeRoom('g-front', isModernEra ? 'Café / Diner Dining & Espresso Counter' : 'Street-Front Food & Wine Counter', 'shop', 0, backH, cols, frontH),
        makeRoom('g-kit', isModernEra ? 'Commercial Kitchen & Grill Line' : 'Cooking Hearth & Prep Kitchen', 'kitchen', 0, 0, kitW, backH),
        makeRoom('g-wine', isModernEra ? 'Walk-In Cooler & Dry Pantry' : 'Amphora & Dry Larder', 'storage', kitW, 0, cols - kitW - (hasUpper ? stairW : 0), backH)
      ];
      gRooms[0].props.push(makeProp('counter', 0.5, backH + frontH - 1.4, Math.min(3.4, cols - 1.5), 0.8, eraStyle.cookCounter));
      if (cols >= 7) gRooms[0].props.push(makeProp('table', cols - 2.3, backH + 0.5, 1.5, 0.8, isModernEra ? 'Café Booth Table' : 'Diners\' Table'));
      const gDoors = [
        makeDoor(Math.floor(cols * 0.5), rows, 'h', 'main'),
        makeDoor(1, backH, 'h', 'wood'),
        makeDoor(kitW, Math.max(1, Math.floor(backH * 0.5)), 'v', 'wood')
      ];
      if (hasUpper) {
        const st = makeRoom('g-stair', 'Stairwell', 'stairwell', stairX, stairY, stairW, backH);
        st.props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.4, isModernEra ? 'Up to 2F Apartment' : 'Up to Keeper\'s Flat'));
        gRooms.push(st);
        gDoors.push(makeDoor(stairX, backH, 'h', 'wood'));
      }
      buildFloor(0, 'Ground Floor (1F)', isModernEra ? 'Café Counter, Commercial Kitchen & Walk-In Cooler' : 'Hot-Food Dolia Counter, Kitchen & Wine Store', gRooms, gDoors, [], false);

      if (hasUpper) {
        const uRooms = [
          makeRoom('u-stair', 'Upper Landing', 'stairwell', stairX, stairY, stairW, backH),
          makeRoom('u-flat', isModernEra ? 'Upstairs Apartment & Office' : 'Cookshop Keeper\'s Living Quarters', 'living', 0, 0, cols - stairW, rows),
          makeRoom('u-loft', isModernEra ? 'Storage & Utility Room' : 'Dry Grain & Spice Loft', 'storage', cols - stairW, backH, stairW, frontH)
        ];
        uRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, 0.2, 1.6, 1.4, 'Down to Counter'));
        buildFloor(1, '2nd Floor (2F)', isModernEra ? 'Owner\'s Apartment & Office' : 'Keeper\'s Flat & Spice Loft', uRooms, [
          makeDoor(stairX, backH, 'h', 'wood'),
          makeDoor(cols - stairW, backH + 1, 'v', 'wood')
        ], [], false);
      }
    } else if (archetype === 'clinic') {
      const frontH = Math.max(3, Math.floor(rows * 0.42));
      const backH = rows - frontH;
      const leftW = Math.max(3, Math.floor((cols - stairW) * 0.5));
      const gRooms = [
        makeRoom('g-disp', isModernEra ? 'Outpatient Reception & Pharmacy' : 'Apothecary Dispensary & Waiting Room', 'shop', 0, backH, cols, frontH),
        makeRoom('g-surg', isModernEra ? 'Clinical Examination & Treatment Room' : 'Examination & Surgery Chamber', 'office', 0, 0, leftW, backH),
        makeRoom('g-herb', isModernEra ? 'Diagnostic Lab & Sample Room' : 'Herbal Decoction & Drying Lab', isModernEra ? 'office' : 'kitchen', leftW, 0, cols - leftW - stairW, backH),
        makeRoom('g-stair', 'Stairwell', 'stairwell', stairX, stairY, stairW, backH)
      ];
      gRooms[1].props.push(makeProp('exam_table', 0.6, 0.8, Math.min(1.9, leftW - 1), 0.9, isModernEra ? 'Medical Examination Chair & Monitors' : 'Physician\'s Examination Table'));
      gRooms[3].props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.4, 'Up to 2F'));
      buildFloor(0, 'Ground Floor (1F)', isModernEra ? 'Clinic Reception, Exam Room & Diagnostic Lab' : 'Apothecary Dispensary, Surgery & Herb Lab', gRooms, [
        makeDoor(Math.floor(cols * 0.5), rows, 'h', 'main'),
        makeDoor(Math.floor(leftW * 0.5), backH, 'h', 'wood'),
        makeDoor(leftW + 1, backH, 'h', 'wood'),
        makeDoor(stairX, backH, 'h', 'wood')
      ], [{ x: 1, y: rows, orientation: 'h' }], false);

      const uRooms = [
        makeRoom('u-stair', 'Upper Landing', 'stairwell', stairX, stairY, stairW, backH),
        makeRoom('u-study', isModernEra ? 'Physicians\' Offices & Medical Records' : 'Medical Treatise Library & Study', 'office', 0, 0, leftW, rows),
        makeRoom('u-bed', isModernEra ? 'Staff Lounge & Breakroom' : 'Physician\'s Quarters', 'living', leftW, 0, cols - leftW - stairW, backH),
        makeRoom('u-rec', isModernEra ? 'Outpatient Recovery Bay' : 'Recovery Bedchamber', 'bedroom', leftW, backH, cols - leftW, frontH)
      ];
      uRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, 0.2, 1.6, 1.4, 'Down to Clinic'));
      buildFloor(1, '2nd Floor (2F)', isModernEra ? 'Doctor Offices, Records & Recovery Bay' : 'Medical Library, Quarters & Recovery Room', uRooms, [
        makeDoor(stairX, backH, 'h', 'wood'),
        makeDoor(leftW, 1, 'v', 'wood'),
        makeDoor(leftW + 1, backH, 'h', 'wood')
      ], [], false);
    } else if (archetype === 'bank') {
      const frontH = Math.max(3, Math.floor(rows * 0.44));
      const backH = rows - frontH;
      const vaultW = Math.max(3, Math.floor((cols - stairW) * 0.48));
      const gRooms = [
        makeRoom('g-bank', isModernEra ? 'Bank Teller Lobby & ATM Vestibule' : isIndustrialEra ? 'Banking Hall & Telegraph Counter' : 'Moneychanger\'s Counting Hall & Scales', 'shop', 0, backH, cols, frontH),
        makeRoom('g-vault', isModernEra ? 'Reinforced Steel Time-Lock Vault & Safe-Deposit Boxes' : 'Iron-Barred Coin & Bullion Vault', 'storage', 0, 0, vaultW, backH),
        makeRoom('g-loan', isModernEra ? 'Loan Advisory & Account Offices' : 'Private Ledger & Contract Office', 'office', vaultW, 0, cols - vaultW - stairW, backH),
        makeRoom('g-stair', isModernEra ? 'Elevator & Stair' : 'Stairwell', 'stairwell', stairX, stairY, stairW, backH)
      ];
      gRooms[1].props.push(makeProp(isModernEra ? 'server_rack' : 'chest', 0.6, 0.6, 1.2, 0.8, isModernEra ? 'Safe-Deposit Wall & Cash Vault' : 'Iron-Bound Coin Strongbox'));
      gRooms[3].props.push(makeProp(isModernEra ? 'elevator' : 'stairs_up', stairX + 0.2, 0.2, 1.6, 1.4, isModernEra ? 'Elevator & Stairs' : 'Up to Living Quarters'));
      buildFloor(0, 'Ground Floor (1F)', isModernEra ? 'Teller Lobby, ATM Vestibule & Steel Time-Lock Vault' : 'Counting Hall, Loan Office & Iron-Barred Vault', gRooms, [
        makeDoor(Math.floor(cols * 0.5), rows, 'h', 'main'),
        makeDoor(vaultW, Math.max(1, Math.floor(backH * 0.5)), 'v', 'bars'),
        makeDoor(vaultW + 1, backH, 'h', 'wood'),
        makeDoor(stairX, backH, 'h', 'wood')
      ], [], false);

      const uRooms = [
        makeRoom('u-stair', 'Upper Landing', 'stairwell', stairX, stairY, stairW, backH),
        makeRoom('u-liv', isModernEra ? 'Branch Manager & Wealth Management Suite' : 'Banker\'s Residence', isModernEra ? 'office' : 'living', 0, 0, cols - stairW, rows),
        makeRoom('u-guard', isModernEra ? 'Security CCTV & Alarm Room' : 'Hired Guard Bunk', 'guard', cols - stairW, backH, stairW, frontH)
      ];
      uRooms[0].props.push(makeProp(isModernEra ? 'elevator' : 'stairs_down', stairX + 0.2, 0.2, 1.6, 1.4, 'Down to Lobby'));
      buildFloor(1, '2nd Floor (2F)', isModernEra ? 'Executive Branch Offices & CCTV Control' : 'Banker\'s Quarters & Guard Post', uRooms, [
        makeDoor(stairX, backH, 'h', 'wood'),
        makeDoor(cols - stairW, backH + 1, 'v', 'wood')
      ], [], false);
    } else if (archetype === 'school') {
      const sideW = Math.max(3, Math.floor(cols * 0.28));
      const topH = Math.max(3, Math.floor(rows * 0.34));
      if (isModernEra || building.typeId === 'museum_library') {
        totalStories = 3;
        const isMuseum = building.typeId === 'museum_library';
        const gRooms = [
          makeRoom('g-core', 'Elevator & Stair Core', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('g-main', isMuseum ? 'Grand Exhibition Rotunda & Main Stacks' : 'University Lecture Hall & Student Atrium', 'hall', sideW, 0, cols - sideW - stairW, rows),
          makeRoom('g-info', isMuseum ? 'Museum Ticket Desk, Coat Check & Gift Shop' : 'Registrar, Security & Campus Café', 'shop', 0, Math.floor(rows * 0.5), sideW, rows - Math.floor(rows * 0.5)),
          makeRoom('g-read', isMuseum ? 'Public Reading Room & Digital Catalog' : 'Computer Lab & Seminar Room', 'office', 0, 0, sideW, Math.floor(rows * 0.5)),
          makeRoom('g-store', isMuseum ? 'Climate-Controlled Artifact Vault' : 'AV & Equipment Room', 'storage', cols - stairW, topH, stairW, rows - topH)
        ];
        gRooms[0].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.4, 'Public Elevator'));
        buildFloor(0, 'Main Floor (1F)', isMuseum ? 'Exhibition Hall, Reading Room & Artifact Vault' : 'Lecture Hall, Computer Lab & Student Atrium', gRooms, [
          makeDoor(sideW + Math.floor((cols - sideW - stairW) * 0.5), rows, 'h', 'main'),
          makeDoor(sideW, 1, 'v', 'wood'),
          makeDoor(sideW, rows - 2, 'v', 'arch'),
          makeDoor(stairX, 1, 'v', 'wood'),
          makeDoor(cols - stairW, topH + 1, 'v', 'bars')
        ], [], false);

        const uRooms = [
          makeRoom('u-core', 'Elevator Core', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('u-gal', isMuseum ? 'Rare Manuscripts & Art Galleries' : 'Science Laboratories & Seminar Wing', 'office', sideW, 0, cols - sideW - stairW, rows),
          makeRoom('u-cur', isMuseum ? 'Curators\' Restoration Lab & Offices' : 'Faculty Offices & Department Library', 'office', 0, 0, sideW, rows),
          makeRoom('u-arch', isMuseum ? 'Locked Special Collections Vault' : 'Research Server Room', 'storage', cols - stairW, topH, stairW, rows - topH)
        ];
        uRooms[0].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.4, 'Public Elevator'));
        buildFloor(1, '2nd Floor (2F)', isMuseum ? 'Upper Galleries, Restoration Lab & Special Collections' : 'Science Labs, Faculty Offices & Research Servers', uRooms, [
          makeDoor(stairX, 1, 'v', 'wood'),
          makeDoor(sideW, Math.floor(rows * 0.5), 'v', 'wood'),
          makeDoor(cols - stairW, topH + 1, 'v', 'bars')
        ], [], false);

        const tRooms = [
          makeRoom('t-core', 'Elevator Core', 'stairwell', stairX, stairY, stairW, topH),
          makeRoom('t-aud', isMuseum ? 'Auditorium, Skylight Gallery & Café' : 'Dean\'s Suite & Graduate Research Center', 'hall', 0, 0, cols - stairW, rows),
          makeRoom('t-mech', 'Climate Control & HVAC', 'storage', cols - stairW, topH, stairW, rows - topH)
        ];
        tRooms[0].props.push(makeProp('elevator', stairX + 0.2, 0.2, 1.6, 1.4, 'Elevator Core'));
        buildFloor(2, '3rd Floor (3F)', isMuseum ? 'Top Auditorium & Climate Control' : 'Dean\'s Suite & Graduate Center', tRooms, [
          makeDoor(stairX, 1, 'v', 'wood')
        ], [], false);
      } else if (isCourtyardShape && cols >= 10 && rows >= 8) {
        const rightW = Math.max(3, Math.floor(cols * 0.26));
        const midW = cols - sideW - rightW;
        const botH = Math.max(2, Math.floor(rows * 0.24));
        const midH = rows - topH - botH;
        const gRooms = [
          makeRoom('g-palae', cultureId === 'greek' ? 'Palaestra Exercise Courtyard' : 'Colonnaded Cloister Court', 'courtyard', sideW, topH, midW, midH, { isOpenAir: true }),
          makeRoom('g-lect', 'Main Lecture & Rhetoric Hall', 'hall', sideW, 0, cols - sideW, topH),
          makeRoom('g-entry', 'Entrance Portico', 'hall', sideW, topH + midH, cols - sideW, botH),
          makeRoom('g-lib', 'Scroll Library & Wax-Tablet Archive', 'office', 0, 0, sideW, Math.floor(rows * 0.55)),
          makeRoom('g-study', 'Master Scholar\'s Chamber', 'office', 0, Math.floor(rows * 0.55), sideW, rows - Math.floor(rows * 0.55)),
          makeRoom('g-class', 'Grammar & Recitation Room', 'office', sideW + midW, topH, rightW, midH)
        ];
        gRooms[1].props.push(makeProp('dais', sideW + Math.floor((cols - sideW) * 0.5) - 1, 0.4, 2.0, 0.9, 'Rhetorician\'s Rostrum'));
        buildFloor(0, 'Academy Floor (1F)', 'Courtyard, Lecture Hall & Scroll Library', gRooms, [
          makeDoor(sideW + Math.floor(midW * 0.5), rows, 'h', 'main'),
          makeDoor(sideW + Math.floor(midW * 0.5), topH + midH, 'h', 'arch'),
          makeDoor(sideW + Math.floor(midW * 0.5), topH, 'h', 'arch'),
          makeDoor(sideW, 1, 'v', 'wood'),
          makeDoor(sideW, rows - 2, 'v', 'wood'),
          makeDoor(sideW + midW, topH + 1, 'v', 'wood')
        ], [], false);
      } else {
        const gRooms = [
          makeRoom('g-lect', 'Lecture & Rhetoric Hall', 'hall', sideW, 0, cols - sideW, rows),
          makeRoom('g-lib', 'Scroll Library & Archives', 'office', 0, 0, sideW, Math.floor(rows * 0.55)),
          makeRoom('g-study', 'Master Scholar\'s Office', 'office', 0, Math.floor(rows * 0.55), sideW, rows - Math.floor(rows * 0.55))
        ];
        buildFloor(0, 'School Floor (1F)', 'Lecture Hall, Scroll Library & Master\'s Study', gRooms, [
          makeDoor(sideW + Math.floor((cols - sideW) * 0.5), rows, 'h', 'main'),
          makeDoor(sideW, 1, 'v', 'wood'),
          makeDoor(sideW, rows - 2, 'v', 'wood')
        ], [], false);
      }
    } else if (archetype === 'shipyard') {
      // Shipwright, Sailmaker & Ropewalk
      const sideW = Math.max(3, Math.floor(cols * 0.3));
      const topH = Math.max(3, Math.floor(rows * 0.36));
      const gRooms = [
        makeRoom('g-slip', 'Covered Hull Slipway & Timber Cradle', 'courtyard', sideW, 0, cols - sideW - stairW, rows, { isOpenAir: true }),
        makeRoom('g-carp', 'Ship-Carpentry & Caulking Bench', 'workshop', 0, topH, sideW, rows - topH),
        makeRoom('g-pitch', 'Pitch, Tar & Oak-Beam Store', 'storage', 0, 0, sideW, topH),
        makeRoom('g-stair', 'Loft Stairs', 'stairwell', stairX, stairY, stairW, topH),
        makeRoom('g-rig', 'Anchor, Oar & Rigging Shed', 'storage', cols - stairW, topH, stairW, rows - topH)
      ];
      gRooms[0].props.push(makeProp('slipway', sideW + 0.8, 1.0, Math.max(2.5, cols - sideW - stairW - 1.6), Math.max(3.5, rows - 2.0), 'Keel Blocks & Hull Slipway'));
      gRooms[3].props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.4, 'Up to Sail Loft'));
      buildFloor(0, 'Slipway Floor (1F)', 'Hull Cradle, Ship-Carpentry & Pitch Store', gRooms, [
        makeDoor(sideW + Math.floor((cols - sideW - stairW) * 0.5), rows, 'h', 'arch'),
        makeDoor(sideW, topH + 1, 'v', 'wood'),
        makeDoor(sideW, 1, 'v', 'wood'),
        makeDoor(stairX, 1, 'v', 'wood'),
        makeDoor(cols - stairW, topH + 1, 'v', 'wood')
      ], [], false);

      const uRooms = [
        makeRoom('u-stair', 'Loft Landing', 'stairwell', stairX, stairY, stairW, topH),
        makeRoom('u-sail', 'Sailmaking & Ropewalk Loft', 'workshop', 0, 0, cols - stairW, rows),
        makeRoom('u-draft', 'Master Shipwright\'s Drafting Nook', 'office', cols - stairW, topH, stairW, rows - topH)
      ];
      uRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, 0.2, 1.6, 1.4, 'Down to Slipway'));
      buildFloor(1, 'Sail Loft (2F)', 'Sail-Cutting Floor, Ropewalk & Drafting Nook', uRooms, [
        makeDoor(stairX, 1, 'v', 'wood'),
        makeDoor(cols - stairW, topH + 1, 'v', 'wood')
      ], [], false);
    } else if (archetype === 'extractive_yard') {
      // Open-Air Extractive Working Yards (Quarry/Smelter, Timber/Charcoal Yard, Salt Pans)
      const shedW = Math.max(3, Math.floor(cols * 0.34));
      const topH = Math.max(3, Math.floor(rows * 0.5));
      const tid = building.typeId;
      if (tid === 'salt_works') {
        const gRooms = [
          makeRoom('g-pans', 'Open Brine Evaporation Pans', 'courtyard', shedW, 0, cols - shedW, rows, { isOpenAir: true }),
          makeRoom('g-rake', 'Raking & Packing Shed', 'workshop', 0, topH, shedW, rows - topH),
          makeRoom('g-salt', 'Dry Salt Sack Warehouse', 'storage', 0, 0, shedW, topH)
        ];
        gRooms[0].props.push(makeProp('pool', shedW + 0.6, 0.6, Math.max(2, cols - shedW - 1.2), Math.max(2, Math.floor(rows * 0.42)), 'Shallow Brine Evaporation Pan'));
        gRooms[0].props.push(makeProp('pool', shedW + 0.6, Math.floor(rows * 0.52), Math.max(2, cols - shedW - 1.2), Math.max(2, rows - Math.floor(rows * 0.52) - 0.6), 'Crystallizing Salt Pan'));
        buildFloor(0, 'Salt Works Yard', 'Open Evaporation Pans & Dry Packing Shed', gRooms, [
          makeDoor(shedW + Math.floor((cols - shedW) * 0.5), rows, 'h', 'arch'),
          makeDoor(shedW, topH + 1, 'v', 'wood'),
          makeDoor(shedW, 1, 'v', 'wood')
        ], [], false);
      } else if (tid === 'timber_yard') {
        const gRooms = [
          makeRoom('g-yard', 'Open Lumber Stacking & Sawpit Yard', 'courtyard', shedW, 0, cols - shedW, rows, { isOpenAir: true }),
          makeRoom('g-kiln', 'Charcoal Kiln & Sawyers\' Shed', 'workshop', 0, topH, shedW, rows - topH),
          makeRoom('g-off', 'Timber Factor\'s Hut & Tool Store', 'office', 0, 0, shedW, topH)
        ];
        gRooms[0].props.push(makeProp('crates', shedW + 0.8, 0.8, Math.max(2, cols - shedW - 1.6), 1.4, 'Seasoned Log Stacks'));
        gRooms[1].props.push(makeProp('hearth', 0.4, topH + 0.4, 1.5, 1.2, 'Charcoal Kiln Mound'));
        buildFloor(0, 'Timber Yard', 'Open Sawpit, Log Stacks & Charcoal Shed', gRooms, [
          makeDoor(shedW + Math.floor((cols - shedW) * 0.5), rows, 'h', 'arch'),
          makeDoor(shedW, topH + 1, 'v', 'wood'),
          makeDoor(shedW, 1, 'v', 'wood')
        ], [], false);
      } else {
        const gRooms = [
          makeRoom('g-quarry', 'Open Cut-Stone & Ore Sorting Yard', 'courtyard', shedW, 0, cols - shedW, rows, { isOpenAir: true }),
          makeRoom('g-smelt', 'Ore Smelting Furnace Shed', 'workshop', 0, topH, shedW, rows - topH),
          makeRoom('g-over', 'Quarry Overseer\'s Hut & Tool Lockup', 'guard', 0, 0, shedW, topH)
        ];
        gRooms[0].props.push(makeProp('crates', shedW + 0.8, 0.8, Math.max(2, cols - shedW - 1.6), 1.4, 'Dressed Ashlar & Ore Carts'));
        gRooms[1].props.push(makeProp('hearth', 0.4, topH + 0.4, 1.5, 1.3, 'Bloomery Smelting Furnace'));
        buildFloor(0, 'Quarry & Smelter Yard', 'Open Stone Yard, Smelting Shed & Overseer Hut', gRooms, [
          makeDoor(shedW + Math.floor((cols - shedW) * 0.5), rows, 'h', 'arch'),
          makeDoor(shedW, topH + 1, 'v', 'wood'),
          makeDoor(shedW, 1, 'v', 'bars')
        ], [], false);
      }
    } else {
      // Specialized Craft / Food Workshop + Street Shop + Upstairs Living Quarters
      const hasUpper = building.households > 0 || cols >= 8;
      const frontH = Math.max(3, Math.floor(rows * 0.42));
      const backH = rows - frontH;
      const storeW = Math.max(2, Math.floor((cols - (hasUpper ? stairW : 0)) * 0.34));
      const tid = building.typeId;

      const workRoomTitles = {
        blacksmith: 'Forge & Anvil Smithy Floor',
        armorer_fletcher: 'Armory Forge, Maille & Fletching Floor',
        gunsmith_foundry: 'Bronze Casting & Gunsmith Floor',
        printing_house: 'Printing Press & Typesetting Hall',
        bakery: 'Millstone & Brick Oven Floor',
        butcher: 'Slaughter & Salting Floor',
        oil_wine_press: 'Beam Press & Crushing Floor',
        fishmonger: 'Gutting & Garum Works Floor',
        tanner: 'Tanning Vats & Scraping Yard',
        fuller_dyer: 'Fulling & Dye Vat Floor',
        weaver_tailor: 'Standing Loom Workshop',
        shoemaker: 'Cobbler\'s Stitching Bench Floor',
        potter_kiln: 'Throwing Wheel & Kiln Floor',
        carpenter_mason: 'Sawhorse & Carving Floor',
        glass_jeweler: 'Glass Furnace & Goldsmith Bench'
      };
      const shopTitles = {
        armorer_fletcher: 'Arms, Helm & Bowyer Showroom',
        gunsmith_foundry: 'Flintlock, Pistol & Proof Showroom',
        printing_house: 'Bookshop, Maps & Gazette Counter',
        bakery: 'Warm Bread & Pastry Counter',
        butcher: 'Hanging-Rail Meat Counter',
        oil_wine_press: 'Wine & Olive Oil Tasting Counter',
        fishmonger: 'Fresh Catch & Garum Stall',
        weaver_tailor: 'Cloth & Garment Display Shop',
        shoemaker: 'Fitting Bench & Sandal Shop',
        glass_jeweler: 'Locked Gem & Glassware Counter'
      };
      const storeTitles = {
        blacksmith: 'Charcoal & Iron Ingot Store',
        armorer_fletcher: 'Steel Plate, Yew Staves & Arrow Store',
        gunsmith_foundry: 'Stone Powder Magazine & Brass Stock',
        printing_house: 'Rag-Paper, Ink & Lead Type Store',
        bakery: 'Flour Sack & Grain Store',
        tanner: 'Raw Hides & Lime Store',
        fuller_dyer: 'Dye Pigments & Alum Store',
        oil_wine_press: 'Amphora Aging Store',
        glass_jeweler: 'Iron-Barred Bullion Lockup'
      };

      const gRooms = [
        makeRoom('g-shop', shopTitles[tid] || 'Street-Front Shop & Counter', 'shop', 0, backH, cols, frontH),
        makeRoom('g-work', workRoomTitles[tid] || `${building.typeName.split(' (')[0]} Floor`, 'workshop', storeW, 0, cols - storeW - (hasUpper ? stairW : 0), backH),
        makeRoom('g-store', storeTitles[tid] || 'Raw Materials & Stockroom', 'storage', 0, 0, storeW, backH)
      ];
      const gDoors = [
        makeDoor(Math.floor(cols * 0.5), rows, 'h', 'main'),
        makeDoor(storeW + 1, backH, 'h', 'wood'),
        makeDoor(storeW, Math.max(1, Math.floor(backH * 0.5)), 'v', tid === 'glass_jeweler' ? 'bars' : 'wood')
      ];
      if (hasUpper) {
        const st = makeRoom('g-stair', 'Stairwell', 'stairwell', stairX, stairY, stairW, backH);
        st.props.push(makeProp('stairs_up', stairX + 0.2, 0.2, 1.6, 1.4, 'Up to Living Quarters'));
        gRooms.push(st);
        gDoors.push(makeDoor(stairX, backH, 'h', 'wood'));
      }
      buildFloor(0, 'Ground Floor (1F)', `${workRoomTitles[tid] || 'Workshop'}, Shopfront & Stockroom`, gRooms, gDoors, [
        { x: 1, y: rows, orientation: 'h' },
        { x: cols - 2, y: rows, orientation: 'h' }
      ], false);

      if (hasUpper) {
        const splitX = Math.max(3, Math.floor((cols - stairW) * 0.55));
        const uRooms = [
          makeRoom('u-stair', 'Upper Landing', 'stairwell', stairX, stairY, stairW, backH),
          makeRoom('u-liv', 'Master\'s Living Room & Hearth', 'living', 0, 0, splitX, rows),
          makeRoom('u-bed', 'Family Bedroom', 'bedroom', splitX, 0, cols - stairW - splitX, backH),
          makeRoom('u-app', 'Apprentice & Storage Loft', 'bedroom', splitX, backH, cols - splitX, rows - backH)
        ];
        uRooms[0].props.push(makeProp('stairs_down', stairX + 0.2, 0.2, 1.6, 1.4, 'Down to Shop'));
        const uDoors = [
          makeDoor(stairX, backH, 'h', 'wood'),
          makeDoor(splitX, Math.max(1, Math.floor(backH * 0.5)), 'v', 'wood'),
          makeDoor(splitX, backH + 1, 'v', 'wood')
        ];
        buildFloor(1, '2nd Floor (2F)', 'Family Quarters & Apprentice Loft', uRooms, uDoors, [
          { x: 1, y: rows, orientation: 'h' },
          { x: cols - 2, y: rows, orientation: 'h' }
        ], false);
      }
    }

    // Sort floors from lowest (-1 Cellar) to highest (Roof / Top floor)
    floors.sort((a, b) => a.level - b.level);

    // --- PLACE REAL PHASE 4 OCCUPANTS INTO APPROPRIATE ROOMS ---
    const allPeople = [];
    const seenPid = new Set();
    for (const p of (occupants.staff || []).concat(occupants.residents || [])) {
      if (p && !seenPid.has(p.id)) {
        seenPid.add(p.id);
        allPeople.push(p);
      }
    }

    const groundFloor = floors.find((f) => f.level === 0) || floors[0];
    const upperFloors = floors.filter((f) => f.level > 0 && !f.isRoof);
    const cellarFloor = floors.find((f) => f.level < 0);

    for (let i = 0; i < allPeople.length; i++) {
      const person = allPeople[i];
      const isWorkerHere = person.workplaceBuildingId === building.id;
      const isUnderworld = person.employmentStatus === 'underworld';
      let targetFloor = groundFloor;
      if (isUnderworld && cellarFloor && rng.chance(0.55)) {
        targetFloor = cellarFloor;
      } else if (!isWorkerHere && upperFloors.length > 0 && rng.chance(0.65)) {
        targetFloor = upperFloors[i % upperFloors.length];
      }
      const validRooms = targetFloor.rooms.filter((r) => r.kind !== 'stairwell');
      if (validRooms.length === 0) continue;

      let chosen = validRooms[i % validRooms.length];
      if (isWorkerHere) {
        const workPref = validRooms.find((r) => ['shop', 'workshop', 'hall', 'guard', 'office', 'sanctuary', 'kitchen'].includes(r.kind));
        if (workPref && i < 3) chosen = workPref;
      } else {
        const resPref = validRooms.find((r) => ['living', 'bedroom', 'courtyard', 'hall'].includes(r.kind));
        if (resPref) chosen = resPref;
      }

      const initials = person.name
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0] || '')
        .join('')
        .toUpperCase();

      chosen.occupants.push({
        id: person.id,
        name: person.name,
        initials,
        occupation: person.occupation,
        socialClass: person.socialClass || '',
        cultureName: person.cultureName || '',
        religion: person.religion || '',
        hook: person.hook || '',
        employmentStatus: person.employmentStatus,
        isNotable: Boolean(person.isNotable),
        gx: Number((chosen.x + 0.5 + ((chosen.occupants.length * 1.1) % Math.max(1, chosen.w - 1))).toFixed(2)),
        gy: Number((chosen.y + 0.5 + (Math.floor(chosen.occupants.length / 2) % Math.max(1, chosen.h - 1))).toFixed(2))
      });
    }

    // Disambiguate duplicate occupant initials on the same floor (e.g. MA -> MA1 / MA2)
    for (const fl of floors) {
      const floorOccs = [];
      for (const rm of fl.rooms) {
        for (const o of rm.occupants || []) floorOccs.push(o);
      }
      const counts = new Map();
      for (const o of floorOccs) counts.set(o.initials, (counts.get(o.initials) || 0) + 1);
      const seen = new Map();
      for (const o of floorOccs) {
        if ((counts.get(o.initials) || 0) > 1) {
          const n = (seen.get(o.initials) || 0) + 1;
          seen.set(o.initials, n);
          o.initials = `${o.initials}${n}`;
        }
      }
    }

    const parcelRng = rng.fork('parcel');
    const parcel = generateBuildingParcel(building, archetype, cols, rows, floors, cultureId, originEra, parcelRng);

    return {
      buildingId: building.id,
      buildingName: building.name,
      typeName: building.typeName,
      category: building.category,
      streetName: building.streetName,
      districtName: building.districtName,
      cultureId,
      originEra,
      status: building.status || 'active',
      repurposedFrom: building.repurposedFrom || null,
      historicalNote: building.historicalNote || null,
      history: Array.isArray(building.history) ? building.history : [],
      eraStyleLabel: eraStyle.label,
      footprintShape,
      buildingAngle: Number(building.angle || 0),
      archetype,
      cols,
      rows,
      cellMeters: CELL_METERS,
      cellFeet: CELL_FEET,
      widthMeters: Number((cols * CELL_METERS).toFixed(1)),
      depthMeters: Number((rows * CELL_METERS).toFixed(1)),
      widthFeet: cols * CELL_FEET,
      depthFeet: rows * CELL_FEET,
      parcel,
      totalStories: totalStories || floors.filter((f) => f.level >= 0 && !f.isRoof).length || 1,
      defaultFloorIndex: Math.max(0, floors.findIndex((f) => f.level === 0)),
      floors
    };
  }

  CityGen.sim = CityGen.sim || {};
  CityGen.sim.registerInteriorEraStyle = registerInteriorEraStyle;
  CityGen.sim.getInteriorEraStyle = getInteriorEraStyle;
  CityGen.sim.generateFloorplan = generateFloorplan;
})(globalThis.CityGen = globalThis.CityGen || {});
