/**
 * Core namespace and registry for the offline TTRPG City Generator.
 * Uses a classic-script-compatible global namespace so the app runs directly
 * via file:// in any browser (zero server, zero build step) as well as in Node tests.
 */
(function (root) {
  'use strict';

  const CityGen = (root.CityGen = root.CityGen || {});

  CityGen.version = '0.1.5';
  CityGen.core = CityGen.core || {};
  CityGen.sim = CityGen.sim || {};
  CityGen.ui = CityGen.ui || {};
  CityGen.data = CityGen.data || {
    eras: Object.create(null),
    cultures: Object.create(null),
    naming: Object.create(null)
  };

  /**
   * Register an Era Profile data module.
   * @param {object} profile
   */
  CityGen.registerEra = function registerEra(profile) {
    if (!profile || typeof profile.id !== 'string' || !profile.id.trim()) {
      throw new Error('Era profile must have a non-empty string id.');
    }
    const required = ['name', 'order', 'demographics', 'fortifications', 'buildings'];
    for (const key of required) {
      if (profile[key] === undefined) {
        throw new Error(`Era profile "${profile.id}" is missing required field "${key}".`);
      }
    }
    CityGen.data.eras[profile.id] = profile;
    return profile;
  };

  /**
   * Retrieve an Era Profile by id.
   * @param {string} id
   */
  CityGen.getEra = function getEra(id) {
    return CityGen.data.eras[id] || null;
  };

  /**
   * List all registered Era Profiles in chronological order.
   */
  CityGen.listEras = function listEras() {
    return Object.values(CityGen.data.eras).sort((a, b) => a.order - b.order);
  };

  /**
   * Register a Culture Overlay scoped to one or more eras.
   * @param {object} culture
   */
  CityGen.registerCulture = function registerCulture(culture) {
    if (!culture || typeof culture.id !== 'string' || !culture.id.trim()) {
      throw new Error('Culture profile must have a non-empty string id.');
    }
    if (!Array.isArray(culture.eras) || culture.eras.length === 0) {
      throw new Error(`Culture "${culture.id}" must declare at least one supported era in eras[].`);
    }
    CityGen.data.cultures[culture.id] = culture;
    return culture;
  };

  /**
   * Retrieve a Culture Overlay by id.
   * @param {string} id
   */
  CityGen.getCulture = function getCulture(id) {
    return CityGen.data.cultures[id] || null;
  };

  /**
   * List all registered Culture Overlays valid for a given eraId.
   * @param {string} eraId
   */
  CityGen.listCulturesForEra = function listCulturesForEra(eraId) {
    return Object.values(CityGen.data.cultures)
      .filter((c) => c.eras.includes(eraId))
      .sort((a, b) => (a.order || 99) - (b.order || 99));
  };

  /**
   * Register a naming corpus pack.
   * @param {string} id
   * @param {object} pack
   */
  CityGen.registerNaming = function registerNaming(id, pack) {
    if (!id || typeof id !== 'string') {
      throw new Error('Naming pack requires a string id.');
    }
    CityGen.data.naming[id] = pack;
    return pack;
  };
})(globalThis);
