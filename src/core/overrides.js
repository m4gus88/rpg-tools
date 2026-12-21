/**
 * Headless GM Overrides, Entity Campaign Status & Notes Engine (Zero DOM).
 *
 * Uses a lightweight Delta-Patch Overlay keyed by eraId -> entityType -> entityId so:
 *   - Procedural generation stays 100% deterministic and compact in .city.json saves.
 *   - Every generated entity (City, Buildings, NPCs, Districts, Factions, Landmarks,
 *     Roads, Gates, Bridges, Walls, Ruins) can be renamed, edited, status-tagged,
 *     annotated with GM notes, and cleanly reset to its generated baseline.
 *   - Works seamlessly with lazy NPC hydration on large metropolises (> 4,500 pop).
 */
(function (CityGen) {
  'use strict';

  const ENTITY_TYPES = [
    'city',
    'building',
    'person',
    'district',
    'faction',
    'landmark',
    'road',
    'gate',
    'bridge',
    'wall',
    'ruin'
  ];

  const STATUS_CATALOG = {
    city: [
      { id: 'active', label: 'Normal / Active', tone: 'ok' },
      { id: 'prospering', label: 'Booming / Prospering', tone: 'info' },
      { id: 'tense', label: 'Unrest / Political Crisis', tone: 'warn' },
      { id: 'besieged', label: 'Under Siege / Martial Law', tone: 'danger' },
      { id: 'plague', label: 'Plague / Quarantine', tone: 'danger' },
      { id: 'ruined', label: 'Sacked / Ruined', tone: 'danger' }
    ],
    person: [
      { id: 'active', label: 'Alive / Active', tone: 'ok' },
      { id: 'injured', label: 'Injured / Wounded', tone: 'warn' },
      { id: 'imprisoned', label: 'Imprisoned / Captured', tone: 'warn' },
      { id: 'missing', label: 'Missing / Fled', tone: 'muted' },
      { id: 'dead', label: 'Dead / Deceased', tone: 'danger' }
    ],
    building: [
      { id: 'active', label: 'Intact / Active', tone: 'ok' },
      { id: 'damaged', label: 'Damaged', tone: 'warn' },
      { id: 'abandoned', label: 'Abandoned / Boarded', tone: 'muted' },
      { id: 'destroyed', label: 'Destroyed / Burned', tone: 'danger' },
      { id: 'repurposed', label: 'Repurposed', tone: 'info' },
      { id: 'construction', label: 'Under Construction', tone: 'info' }
    ],
    district: [
      { id: 'active', label: 'Normal / Peaceful', tone: 'ok' },
      { id: 'tense', label: 'Restless / Tense', tone: 'warn' },
      { id: 'lockdown', label: 'Lockdown / Martial Law', tone: 'warn' },
      { id: 'quarantine', label: 'Plague / Quarantine', tone: 'danger' },
      { id: 'damaged', label: 'Damaged / War-Torn', tone: 'danger' }
    ],
    faction: [
      { id: 'active', label: 'Active', tone: 'ok' },
      { id: 'ascendant', label: 'Growing / Ascendant', tone: 'info' },
      { id: 'weakened', label: 'Weakened', tone: 'warn' },
      { id: 'underground', label: 'Underground / In Hiding', tone: 'muted' },
      { id: 'disbanded', label: 'Disbanded / Destroyed', tone: 'danger' }
    ],
    landmark: [
      { id: 'active', label: 'Intact / Active', tone: 'ok' },
      { id: 'damaged', label: 'Damaged', tone: 'warn' },
      { id: 'closed', label: 'Closed / Restricted', tone: 'warn' },
      { id: 'besieged', label: 'Contested / Under Siege', tone: 'danger' },
      { id: 'destroyed', label: 'Destroyed / Collapsed', tone: 'danger' }
    ],
    road: [
      { id: 'active', label: 'Open / Passable', tone: 'ok' },
      { id: 'damaged', label: 'Damaged / Muddy', tone: 'warn' },
      { id: 'closed', label: 'Barricaded / Closed', tone: 'warn' },
      { id: 'destroyed', label: 'Destroyed / Impassable', tone: 'danger' }
    ],
    gate: [
      { id: 'active', label: 'Open / Guarded', tone: 'ok' },
      { id: 'closed', label: 'Closed / Sealed', tone: 'warn' },
      { id: 'damaged', label: 'Damaged', tone: 'warn' },
      { id: 'besieged', label: 'Under Attack / Breached', tone: 'danger' },
      { id: 'destroyed', label: 'Destroyed', tone: 'danger' }
    ],
    bridge: [
      { id: 'active', label: 'Intact / Open', tone: 'ok' },
      { id: 'closed', label: 'Barricaded / Toll Closed', tone: 'warn' },
      { id: 'damaged', label: 'Damaged / Unsafe', tone: 'warn' },
      { id: 'destroyed', label: 'Collapsed / Destroyed', tone: 'danger' }
    ],
    wall: [
      { id: 'active', label: 'Intact / Manned', tone: 'ok' },
      { id: 'damaged', label: 'Damaged / Weakened', tone: 'warn' },
      { id: 'besieged', label: 'Breached / Under Siege', tone: 'danger' },
      { id: 'destroyed', label: 'Dismantled / Ruined', tone: 'muted' }
    ],
    ruin: [
      { id: 'active', label: 'Weathered Ruin', tone: 'muted' },
      { id: 'excavated', label: 'Excavated / Explored', tone: 'info' },
      { id: 'occupied', label: 'Occupied / Lair', tone: 'warn' },
      { id: 'sealed', label: 'Sealed / Cursed', tone: 'danger' },
      { id: 'destroyed', label: 'Cleared / Demolished', tone: 'danger' }
    ]
  };

  function listStatuses(entityType) {
    return STATUS_CATALOG[entityType] || STATUS_CATALOG.landmark;
  }

  function getStatusMeta(entityType, statusId) {
    const list = listStatuses(entityType);
    return list.find((s) => s.id === statusId) || list[0];
  }

  function createEmptyBucket() {
    const bucket = {};
    for (const t of ENTITY_TYPES) bucket[t] = {};
    return bucket;
  }

  function createEmptyStore() {
    return { byEra: {} };
  }

  function cleanPatch(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const out = {};
    let hasAny = false;
    for (const key of Object.keys(raw)) {
      const val = raw[key];
      if (val === undefined || val === null) continue;
      if (typeof val === 'string') {
        const trimmed = key === 'gmNotes' ? val.trimEnd() : val.trim();
        if (trimmed === '' || (key === 'gmStatus' && trimmed === 'active')) continue;
        out[key] = trimmed;
        hasAny = true;
      } else if (typeof val === 'number' && Number.isFinite(val)) {
        out[key] = val;
        hasAny = true;
      } else if (typeof val === 'boolean') {
        out[key] = val;
        hasAny = true;
      }
    }
    return hasAny ? out : null;
  }

  function normalizeStore(raw) {
    const store = createEmptyStore();
    if (!raw || typeof raw !== 'object') return store;
    const srcByEra = raw.byEra && typeof raw.byEra === 'object' ? raw.byEra : {};
    for (const eraId of Object.keys(srcByEra)) {
      const eraSrc = srcByEra[eraId];
      if (!eraSrc || typeof eraSrc !== 'object') continue;
      const bucket = createEmptyBucket();
      let bucketHasData = false;
      for (const t of ENTITY_TYPES) {
        const map = eraSrc[t];
        if (!map || typeof map !== 'object') continue;
        for (const id of Object.keys(map)) {
          const cleaned = cleanPatch(map[id]);
          if (cleaned) {
            bucket[t][id] = cleaned;
            bucketHasData = true;
          }
        }
      }
      if (bucketHasData) {
        store.byEra[eraId] = bucket;
      }
    }
    return store;
  }

  function getEraBucket(store, eraId, createIfMissing) {
    if (!store || !eraId) return null;
    if (!store.byEra) store.byEra = {};
    if (!store.byEra[eraId] && createIfMissing) {
      store.byEra[eraId] = createEmptyBucket();
    }
    return store.byEra[eraId] || null;
  }

  function getOverride(store, eraId, entityType, entityId) {
    const bucket = getEraBucket(store, eraId, false);
    if (!bucket || !bucket[entityType]) return null;
    return bucket[entityType][entityId] || null;
  }

  function setOverride(store, eraId, entityType, entityId, patch) {
    if (!store || !eraId || !entityType || !entityId) return null;
    const cleaned = cleanPatch(patch);
    const bucket = getEraBucket(store, eraId, Boolean(cleaned));
    if (!bucket) return null;
    if (!bucket[entityType]) bucket[entityType] = {};
    if (cleaned) {
      bucket[entityType][entityId] = cleaned;
      return cleaned;
    }
    delete bucket[entityType][entityId];
    return null;
  }

  function resetOverride(store, eraId, entityType, entityId) {
    const bucket = getEraBucket(store, eraId, false);
    if (bucket && bucket[entityType]) {
      delete bucket[entityType][entityId];
    }
  }

  function clearEraOverrides(store, eraId) {
    if (store && store.byEra && eraId) {
      delete store.byEra[eraId];
    }
  }

  function countOverrides(store, eraId) {
    const bucket = getEraBucket(store, eraId, false);
    let total = 0;
    let notesCount = 0;
    let statusCount = 0;
    if (!bucket) return { total, notesCount, statusCount };
    for (const t of ENTITY_TYPES) {
      const map = bucket[t] || {};
      for (const id of Object.keys(map)) {
        const p = map[id];
        if (!p) continue;
        total++;
        if (p.gmNotes && p.gmNotes.trim()) notesCount++;
        if (p.gmStatus && p.gmStatus !== 'active') statusCount++;
      }
    }
    return { total, notesCount, statusCount };
  }

  // --- Baseline Capture & Restore Helpers ---
  function captureBase(obj, keys) {
    if (!obj) return;
    if (!obj._gmBase) {
      const snap = {};
      for (const k of keys) {
        snap[k] = obj[k];
      }
      obj._gmBase = snap;
    }
  }

  function restoreFromBase(obj) {
    if (!obj || !obj._gmBase) return;
    for (const k of Object.keys(obj._gmBase)) {
      obj[k] = obj._gmBase[k];
    }
    delete obj.gmNotes;
    delete obj.gmStatus;
    delete obj.gmOverridden;
  }

  function applyPersonPatch(person, patch) {
    if (!person) return;
    captureBase(person, [
      'name',
      'occupation',
      'age',
      'socialClass',
      'cultureName',
      'religion',
      'employmentStatus',
      'hook'
    ]);
    restoreFromBase(person);
    if (!patch) return;
    if (patch.name) person.name = patch.name;
    if (patch.occupation) person.occupation = patch.occupation;
    if (Number.isFinite(patch.age)) person.age = Math.max(0, Math.min(150, Math.round(patch.age)));
    if (patch.socialClass) person.socialClass = patch.socialClass;
    if (patch.cultureName) person.cultureName = patch.cultureName;
    if (patch.religion) person.religion = patch.religion;
    if (patch.employmentStatus) person.employmentStatus = patch.employmentStatus;
    if (patch.hook) person.hook = patch.hook;
    if (patch.gmStatus) person.gmStatus = patch.gmStatus;
    if (patch.gmNotes) person.gmNotes = patch.gmNotes;
    person.gmOverridden = true;
  }

  function applyDetailsPatch(detailsObj, patch) {
    if (!detailsObj) return;
    captureBase(detailsObj, ['surface', 'material', 'condition', 'widthMeters']);
    for (const k of Object.keys(detailsObj._gmBase)) {
      detailsObj[k] = detailsObj._gmBase[k];
    }
    if (!patch) return;
    if (patch.surface) detailsObj.surface = patch.surface;
    if (patch.material) detailsObj.material = patch.material;
    if (patch.condition) detailsObj.condition = patch.condition;
  }

  /**
   * Apply all GM overrides for the scene's era cleanly onto the live scene graph
   * (preserving `_gmBase` for clean Undo / Reset and wiring lazy NPC overrides!).
   */
  function applyOverridesToScene(scene, store) {
    if (!scene || !scene.manifest) return scene;
    const eraId = scene.manifest.meta.eraId;
    const bucket = getEraBucket(store, eraId, false) || createEmptyBucket();

    // 1. City-level override
    if (scene.buildingData) {
      captureBase(scene.buildingData, ['settlementName']);
      scene.buildingData.settlementName = scene.buildingData._gmBase.settlementName;
      delete scene.buildingData.gmNotes;
      delete scene.buildingData.gmStatus;
      delete scene.buildingData.gmOverridden;

      const cityPatch = bucket.city && bucket.city.city;
      if (cityPatch) {
        if (cityPatch.name) scene.buildingData.settlementName = cityPatch.name;
        if (cityPatch.gmStatus) scene.buildingData.gmStatus = cityPatch.gmStatus;
        if (cityPatch.gmNotes) scene.buildingData.gmNotes = cityPatch.gmNotes;
        scene.buildingData.gmOverridden = true;
      }
    }

    // 2. Districts
    const distNameById = new Map();
    if (scene.layout && Array.isArray(scene.layout.districts)) {
      for (const d of scene.layout.districts) {
        captureBase(d, ['name', 'wealthTier', 'summary']);
        restoreFromBase(d);
        const patch = bucket.district && bucket.district[d.id];
        if (patch) {
          if (patch.name) d.name = patch.name;
          if (patch.wealthTier) d.wealthTier = patch.wealthTier;
          if (patch.summary) d.summary = patch.summary;
          if (patch.gmStatus) d.gmStatus = patch.gmStatus;
          if (patch.gmNotes) d.gmNotes = patch.gmNotes;
          d.gmOverridden = true;
        }
        distNameById.set(d.id, d.name);
      }
    }

    // 3. Roads
    const roadNameById = new Map();
    if (scene.layout && Array.isArray(scene.layout.roads)) {
      for (const r of scene.layout.roads) {
        captureBase(r, ['name', 'label']);
        restoreFromBase(r);
        const patch = bucket.road && bucket.road[r.id];
        applyDetailsPatch(r.details, patch);
        if (patch) {
          if (patch.name) {
            r.name = patch.name;
            if (r.label) r.label = patch.name;
          }
          if (patch.gmStatus) r.gmStatus = patch.gmStatus;
          if (patch.gmNotes) r.gmNotes = patch.gmNotes;
          r.gmOverridden = true;
        }
        if (r.name) roadNameById.set(r.id, r.name);
      }
    }

    // 4. Gates, Bridges, Wall, Landmarks, Ruins
    if (scene.layout && scene.layout.fortifications) {
      const fort = scene.layout.fortifications;
      for (const g of fort.gates || []) {
        captureBase(g, ['name']);
        restoreFromBase(g);
        const patch = bucket.gate && bucket.gate[g.id];
        applyDetailsPatch(g.details, patch);
        if (patch) {
          if (patch.name) g.name = patch.name;
          if (patch.gmStatus) g.gmStatus = patch.gmStatus;
          if (patch.gmNotes) g.gmNotes = patch.gmNotes;
          g.gmOverridden = true;
        }
      }
      const wallPatch = bucket.wall && bucket.wall['city-wall'];
      captureBase(fort, ['gmNotes', 'gmStatus', 'gmOverridden']);
      delete fort.gmNotes;
      delete fort.gmStatus;
      delete fort.gmOverridden;
      applyDetailsPatch(fort.wallDetails, wallPatch);
      if (wallPatch) {
        if (wallPatch.gmStatus) fort.gmStatus = wallPatch.gmStatus;
        if (wallPatch.gmNotes) fort.gmNotes = wallPatch.gmNotes;
        fort.gmOverridden = true;
      }
    }

    if (scene.layout && Array.isArray(scene.layout.bridges)) {
      for (const br of scene.layout.bridges) {
        captureBase(br, ['name']);
        restoreFromBase(br);
        const patch = bucket.bridge && bucket.bridge[br.id];
        applyDetailsPatch(br.details, patch);
        if (patch) {
          if (patch.name) br.name = patch.name;
          if (patch.gmStatus) br.gmStatus = patch.gmStatus;
          if (patch.gmNotes) br.gmNotes = patch.gmNotes;
          br.gmOverridden = true;
        }
      }
    }

    if (scene.layout && Array.isArray(scene.layout.landmarks)) {
      for (const lm of scene.layout.landmarks) {
        captureBase(lm, ['name', 'subtitle']);
        restoreFromBase(lm);
        const patch = bucket.landmark && bucket.landmark[lm.id];
        if (patch) {
          if (patch.name) lm.name = patch.name;
          if (patch.subtitle) lm.subtitle = patch.subtitle;
          if (patch.gmStatus) lm.gmStatus = patch.gmStatus;
          if (patch.gmNotes) lm.gmNotes = patch.gmNotes;
          lm.gmOverridden = true;
        }
      }
    }

    if (scene.layout && Array.isArray(scene.layout.historicRuins)) {
      for (const rn of scene.layout.historicRuins) {
        captureBase(rn, ['name', 'note']);
        restoreFromBase(rn);
        const patch = bucket.ruin && bucket.ruin[rn.id];
        if (patch) {
          if (patch.name) rn.name = patch.name;
          if (patch.note) rn.note = patch.note;
          if (patch.gmStatus) rn.gmStatus = patch.gmStatus;
          if (patch.gmNotes) rn.gmNotes = patch.gmNotes;
          rn.gmOverridden = true;
        }
      }
    }

    // 5. Buildings (sync renamed district & street names too!)
    const bldNameById = new Map();
    if (scene.buildingData && Array.isArray(scene.buildingData.buildings)) {
      for (const b of scene.buildingData.buildings) {
        captureBase(b, ['name', 'typeName', 'category', 'workers', 'households', 'status', 'districtName', 'streetName', 'historicalNote']);
        restoreFromBase(b);
        if (b.districtId && distNameById.has(b.districtId)) {
          b.districtName = distNameById.get(b.districtId);
        }
        if (b.streetId && roadNameById.has(b.streetId)) {
          b.streetName = roadNameById.get(b.streetId);
        }
        const patch = bucket.building && bucket.building[b.id];
        if (patch) {
          if (patch.name) b.name = patch.name;
          if (patch.typeName) b.typeName = patch.typeName;
          if (patch.category) b.category = patch.category;
          if (Number.isFinite(patch.workers)) b.workers = Math.max(0, Math.round(patch.workers));
          if (Number.isFinite(patch.households)) b.households = Math.max(0, Math.round(patch.households));
          if (patch.historicalNote) b.historicalNote = patch.historicalNote;
          if (patch.gmStatus) b.gmStatus = patch.gmStatus;
          if (patch.gmNotes) b.gmNotes = patch.gmNotes;
          b.gmOverridden = true;
        }
        bldNameById.set(b.id, b.name);
      }
    }

    // 6. Citizens / People (apply to all currently hydrated NPCs AND attach hook for future lazy hydration!)
    const personNameById = new Map();
    if (scene.populationData) {
      const applyToPerson = (p) => {
        if (!p) return;
        const patch = bucket.person && bucket.person[p.id];
        applyPersonPatch(p, patch);
        // Sync renamed buildings/districts onto citizen records
        if (p.homeBuildingId && bldNameById.has(p.homeBuildingId)) {
          p.homeName = bldNameById.get(p.homeBuildingId);
        }
        if (p.workplaceBuildingId && bldNameById.has(p.workplaceBuildingId)) {
          p.workplaceName = bldNameById.get(p.workplaceBuildingId);
        }
        if (p.districtId && distNameById.has(p.districtId)) {
          p.districtName = distNameById.get(p.districtId);
        }
        personNameById.set(p.id, p.name);
      };

      scene.populationData._applyPersonOverride = applyToPerson;
      for (const p of scene.populationData.people || []) {
        applyToPerson(p);
      }
    }

    // 7. Factions (sync renamed HQ, Turf District, and Leader!)
    if (scene.factionData && Array.isArray(scene.factionData.factions)) {
      for (const f of scene.factionData.factions) {
        captureBase(f, ['name', 'typeLabel', 'influence', 'agenda', 'secret', 'hqBuildingName', 'turfDistrictName', 'leaderName']);
        restoreFromBase(f);
        if (f.hqBuildingId && bldNameById.has(f.hqBuildingId)) {
          f.hqBuildingName = bldNameById.get(f.hqBuildingId);
        }
        if (f.turfDistrictId && distNameById.has(f.turfDistrictId)) {
          f.turfDistrictName = distNameById.get(f.turfDistrictId);
        }
        if (f.leaderId && personNameById.has(f.leaderId)) {
          f.leaderName = personNameById.get(f.leaderId);
        }
        const patch = bucket.faction && bucket.faction[f.id];
        if (patch) {
          if (patch.name) f.name = patch.name;
          if (patch.typeLabel) f.typeLabel = patch.typeLabel;
          if (patch.influence) f.influence = patch.influence;
          if (patch.agenda) f.agenda = patch.agenda;
          if (patch.secret) f.secret = patch.secret;
          if (patch.gmStatus) f.gmStatus = patch.gmStatus;
          if (patch.gmNotes) f.gmNotes = patch.gmNotes;
          f.gmOverridden = true;
        }
      }
    }

    scene.gmOverrides = store;
    return scene;
  }

  /**
   * Gather all overridden / noted / status-flagged entities in the active scene for
   * the City Overview GM Campaign Log and Markdown GM Notes exporter.
   */
  function collectAnnotatedEntries(scene, store) {
    if (!scene || !scene.manifest) return [];
    const eraId = scene.manifest.meta.eraId;
    const bucket = getEraBucket(store, eraId, false);
    if (!bucket) return [];

    const out = [];
    const pushIf = (type, id, item, displayName, subtitle) => {
      const patch = bucket[type] && bucket[type][id];
      if (!patch) return;
      out.push({
        type,
        id,
        item,
        name: displayName || patch.name || id,
        subtitle: subtitle || '',
        gmStatus: patch.gmStatus || 'active',
        statusMeta: getStatusMeta(type, patch.gmStatus || 'active'),
        gmNotes: patch.gmNotes || '',
        patch
      });
    };

    if (bucket.city && bucket.city.city) {
      pushIf('city', 'city', scene.buildingData, (scene.buildingData && scene.buildingData.settlementName) || scene.manifest.meta.seed, 'Settlement Overview');
    }
    for (const b of (scene.buildingData && scene.buildingData.buildings) || []) {
      if (bucket.building && bucket.building[b.id]) pushIf('building', b.id, b, b.name, `${b.typeName} · ${b.districtName}`);
    }
    for (const p of (scene.populationData && scene.populationData.people) || []) {
      if (bucket.person && bucket.person[p.id]) pushIf('person', p.id, p, p.name, p.occupation);
    }
    // Include lazily-unhydrated NPC overrides too so they're never invisible!
    if (bucket.person) {
      const seenP = new Set(out.filter((e) => e.type === 'person').map((e) => e.id));
      for (const pid of Object.keys(bucket.person)) {
        if (seenP.has(pid)) continue;
        const patch = bucket.person[pid];
        pushIf('person', pid, null, patch.name || pid, patch.occupation || 'Citizen (click building to hydrate)');
      }
    }
    for (const d of (scene.layout && scene.layout.districts) || []) {
      if (bucket.district && bucket.district[d.id]) pushIf('district', d.id, d, d.name, 'District');
    }
    for (const f of (scene.factionData && scene.factionData.factions) || []) {
      if (bucket.faction && bucket.faction[f.id]) pushIf('faction', f.id, f, f.name, f.typeLabel || 'Faction');
    }
    for (const lm of (scene.layout && scene.layout.landmarks) || []) {
      if (bucket.landmark && bucket.landmark[lm.id]) pushIf('landmark', lm.id, lm, lm.name, 'Landmark');
    }
    for (const r of (scene.layout && scene.layout.roads) || []) {
      if (bucket.road && bucket.road[r.id]) pushIf('road', r.id, r, r.name || r.id, 'Street / Road');
    }
    for (const g of (scene.layout && scene.layout.fortifications && scene.layout.fortifications.gates) || []) {
      if (bucket.gate && bucket.gate[g.id]) pushIf('gate', g.id, g, g.name, 'City Gate');
    }
    for (const br of (scene.layout && scene.layout.bridges) || []) {
      if (bucket.bridge && bucket.bridge[br.id]) pushIf('bridge', br.id, br, br.name, 'Bridge');
    }
    if (bucket.wall && bucket.wall['city-wall'] && scene.layout && scene.layout.fortifications) {
      pushIf('wall', 'city-wall', Object.assign({ id: 'city-wall' }, scene.layout.fortifications), scene.manifest.fortifications.name || 'City Walls', 'Fortifications');
    }
    for (const rn of (scene.layout && scene.layout.historicRuins) || []) {
      if (bucket.ruin && bucket.ruin[rn.id]) pushIf('ruin', rn.id, rn, rn.name, 'Historic Ruin');
    }
    return out;
  }

  CityGen.overrides = {
    ENTITY_TYPES,
    STATUS_CATALOG,
    listStatuses,
    getStatusMeta,
    createEmptyStore,
    normalizeStore,
    getEraBucket,
    getOverride,
    setOverride,
    resetOverride,
    clearEraOverrides,
    countOverrides,
    applyOverridesToScene,
    collectAnnotatedEntries
  };
})(globalThis.CityGen = globalThis.CityGen || {});
