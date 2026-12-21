/**
 * Offline Save/Load & Local City Library (Phase 5B).
 * - Compact deterministic JSON save format (schemaVersion 1) portable across computers.
 * - Offline Local City Library backed by IndexedDB with automatic localStorage fallback
 *   so it works seamlessly on file:// in every browser.
 * - Serialization & validation helpers have zero DOM dependencies for Node verification.
 */
(function (CityGen) {
  'use strict';

  const SCHEMA_VERSION = 2;
  const DB_NAME = 'CityGenLibraryDB';
  const DB_VERSION = 1;
  const STORE_NAME = 'cities';
  const FALLBACK_KEY = 'citygen_saved_cities_v1';
  const SESSION_KEY = 'citygen_active_session_v1';

  /**
   * Build a compact, portable JSON save payload from the current city state & view preferences.
   */
  function buildSavePayload(state, viewOpts) {
    if (!state || !state.manifest) {
      throw new Error('Cannot save: no active city manifest.');
    }
    const m = state.manifest;
    const settlementName = (state.buildingData && state.buildingData.settlementName) || m.meta.seed;
    const opts = viewOpts || {};
    const foundingEraId =
      opts.foundingEraId || (state.continuity && state.continuity.foundingEraId) || m.meta.foundingEraId || m.meta.eraId;
    const id =
      opts.id ||
      `city-${m.meta.seedHash || '0'}-${m.meta.eraId}-${foundingEraId}-${m.meta.cultureId}-${m.meta.settlementAge}-${m.meta.heritageId || 'auto'}-${m.meta.requestedPopulation}`;

    const rawOverrides = opts.gmOverrides || state.gmOverrides || null;
    const gmOverrides = CityGen.overrides
      ? CityGen.overrides.normalizeStore(rawOverrides)
      : rawOverrides || { byEra: {} };
    const cityNotes =
      typeof opts.gmNotes === 'string' && opts.gmNotes.trim()
        ? opts.gmNotes
        : (state.buildingData && state.buildingData.gmNotes) || '';

    return {
      schemaVersion: SCHEMA_VERSION,
      appVersion: '0.7a',
      id,
      name: opts.name || settlementName,
      savedAt: opts.savedAt || new Date().toISOString(),
      gmNotes: cityNotes,
      gmOverrides,
      params: {
        seed: m.meta.seed,
        eraId: m.meta.eraId,
        cultureId: m.meta.cultureId,
        settlementAge: m.meta.settlementAge,
        heritage: m.meta.heritageId || 'auto',
        foundingEraId,
        targetPopulation: m.meta.requestedPopulation,
        terrainFeatures: (m.meta.terrainFeatures || []).slice(),
        role: m.meta.requestedRole || 'auto'
      },
      view: {
        themeId: opts.themeId || 'clean',
        layers: opts.layers ? Object.assign({}, opts.layers) : null
      },
      summary: {
        population: m.summary.population,
        tierLabel: m.summary.tierLabel,
        cultureShortName: m.meta.cultureShortName,
        eraName: m.meta.eraName,
        effectiveRole: m.meta.effectiveRole,
        urbanAreaHa: m.fortifications.urbanAreaHa
      }
    };
  }

  /**
   * Validate and normalize an imported JSON object (returns { ok, payload?, error? }).
   */
  function validateSavePayload(raw) {
    if (!raw || typeof raw !== 'object') {
      return { ok: false, error: 'File does not contain a valid JSON object.' };
    }
    const p = raw.params;
    if (!p || typeof p !== 'object') {
      return { ok: false, error: 'Missing "params" section in city save file.' };
    }
    if (!p.seed || typeof p.seed !== 'string') {
      return { ok: false, error: 'Missing valid "params.seed" string.' };
    }
    const eraId = typeof p.eraId === 'string' && CityGen.getEra(p.eraId) ? p.eraId : 'classical';
    const eraObj = CityGen.getEra(eraId);
    const maxPop = Math.max(10000000, (eraObj && eraObj.populationBounds && eraObj.populationBounds.max) || 10000000);
    const pop = Math.max(50, Math.min(maxPop, Math.round(Number(p.targetPopulation) || 3500)));
    const terrainFeatures = Array.isArray(p.terrainFeatures)
      ? p.terrainFeatures.filter((t) => typeof t === 'string')
      : ['hills', 'river'];

    const gmOverrides = CityGen.overrides
      ? CityGen.overrides.normalizeStore(raw.gmOverrides)
      : raw.gmOverrides && typeof raw.gmOverrides === 'object'
        ? raw.gmOverrides
        : { byEra: {} };
    // Migrate legacy v1 top-level gmNotes cleanly into city override bucket if present
    if (typeof raw.gmNotes === 'string' && raw.gmNotes.trim() && CityGen.overrides) {
      const existingCity = CityGen.overrides.getOverride(gmOverrides, eraId, 'city', 'city');
      if (!existingCity || !existingCity.gmNotes) {
        CityGen.overrides.setOverride(
          gmOverrides,
          eraId,
          'city',
          'city',
          Object.assign({}, existingCity || {}, { gmNotes: raw.gmNotes.trim() })
        );
      }
    }

    const normalized = {
      schemaVersion: Number(raw.schemaVersion) || SCHEMA_VERSION,
      appVersion: String(raw.appVersion || '0.5b'),
      id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `city-import-${Date.now()}`,
      name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : p.seed,
      savedAt: typeof raw.savedAt === 'string' ? raw.savedAt : new Date().toISOString(),
      gmNotes: typeof raw.gmNotes === 'string' ? raw.gmNotes : '',
      gmOverrides,
      params: {
        seed: p.seed.trim(),
        eraId,
        cultureId: typeof p.cultureId === 'string' ? p.cultureId : 'roman',
        settlementAge: typeof p.settlementAge === 'string' ? p.settlementAge : 'established',
        heritage: typeof p.heritage === 'string' ? p.heritage : 'auto',
        foundingEraId: typeof p.foundingEraId === 'string' ? p.foundingEraId : eraId,
        targetPopulation: pop,
        terrainFeatures,
        role: typeof p.role === 'string' ? p.role : 'auto'
      },
      view: {
        themeId: raw.view && typeof raw.view.themeId === 'string' ? raw.view.themeId : 'clean',
        layers: raw.view && raw.view.layers && typeof raw.view.layers === 'object' ? Object.assign({}, raw.view.layers) : null
      },
      summary: raw.summary && typeof raw.summary === 'object' ? Object.assign({}, raw.summary) : null
    };

    return { ok: true, payload: normalized };
  }

  // --- LocalStorage Fallback Helpers ---
  function readFallbackList() {
    try {
      const txt = globalThis.localStorage && globalThis.localStorage.getItem(FALLBACK_KEY);
      if (!txt) return [];
      const arr = JSON.parse(txt);
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function writeFallbackList(list) {
    try {
      if (globalThis.localStorage) {
        globalThis.localStorage.setItem(FALLBACK_KEY, JSON.stringify(list));
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  // --- IndexedDB Helpers (gracefully falls back to localStorage on file:// restrictions) ---
  function openLibraryDB() {
    return new Promise((resolve, reject) => {
      if (typeof globalThis.indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      try {
        const req = globalThis.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          }
        };
        req.onsuccess = (e) => resolve(e.target.result);
        req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
      } catch (err) {
        reject(err);
      }
    });
  }

  async function listSavedCities() {
    try {
      const db = await openLibraryDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => {
          const rows = Array.isArray(req.result) ? req.result : [];
          rows.sort((a, b) => String(b.savedAt || '').localeCompare(String(a.savedAt || '')));
          resolve(rows);
        };
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      const rows = readFallbackList();
      rows.sort((a, b) => String(b.savedAt || '').localeCompare(String(a.savedAt || '')));
      return rows;
    }
  }

  async function saveCityToLibrary(payload) {
    const check = validateSavePayload(payload);
    if (!check.ok) throw new Error(check.error);
    const entry = check.payload;
    entry.savedAt = new Date().toISOString();

    try {
      const db = await openLibraryDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(entry);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      return { storage: 'indexeddb', entry };
    } catch (_) {
      const list = readFallbackList().filter((item) => item.id !== entry.id);
      list.unshift(entry);
      writeFallbackList(list);
      return { storage: 'localStorage', entry };
    }
  }

  async function deleteCityFromLibrary(id) {
    try {
      const db = await openLibraryDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      return true;
    } catch (_) {
      const list = readFallbackList().filter((item) => item.id !== id);
      writeFallbackList(list);
      return true;
    }
  }

  function saveActiveSession(payload) {
    try {
      if (!globalThis.localStorage || !payload) return false;
      globalThis.localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
      return true;
    } catch (_) {
      return false;
    }
  }

  function loadActiveSession() {
    try {
      if (!globalThis.localStorage) return null;
      const raw = globalThis.localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const check = validateSavePayload(parsed);
      return check.ok ? check.payload : null;
    } catch (_) {
      return null;
    }
  }

  CityGen.storage = {
    SCHEMA_VERSION,
    buildSavePayload,
    validateSavePayload,
    saveActiveSession,
    loadActiveSession,
    listSavedCities,
    saveCityToLibrary,
    deleteCityFromLibrary
  };
})(globalThis.CityGen = globalThis.CityGen || {});
