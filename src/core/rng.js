/**
 * Deterministic Seeded PRNG (xmur3 string hash + Mulberry32).
 * Zero DOM dependencies. Never uses Math.random().
 */
(function (CityGen) {
  'use strict';

  /**
   * Deterministic 32-bit unsigned hash (xmur3 finalizer) for any string or number.
   * @param {string|number} seedInput
   * @returns {number} uint32
   */
  function hashSeed(seedInput) {
    const str = String(seedInput ?? 'default-seed');
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return h >>> 0;
  }

  /**
   * Seeded pseudo-random number generator with scoped deterministic forking.
   */
  class RNG {
    /**
     * @param {string|number} seed
     */
    constructor(seed) {
      this.seed = String(seed ?? 'default-seed');
      this.seedHash = hashSeed(this.seed);
      this._state = this.seedHash;
    }

    /**
     * Mulberry32 step returning a float in [0, 1).
     * @returns {number}
     */
    next() {
      let t = (this._state = (this._state + 0x6d2b79f5) >>> 0);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    /**
     * Float in [min, max).
     */
    float(min = 0, max = 1) {
      return min + this.next() * (max - min);
    }

    /**
     * Inclusive integer in [min, max].
     */
    int(min, max) {
      const lo = Math.ceil(Math.min(min, max));
      const hi = Math.floor(Math.max(min, max));
      return lo + Math.floor(this.next() * (hi - lo + 1));
    }

    /**
     * Returns true with given probability in [0, 1].
     */
    chance(probability) {
      if (probability <= 0) return false;
      if (probability >= 1) return true;
      return this.next() < probability;
    }

    /**
     * Pick a single element uniformly from a non-empty array.
     */
    pick(array) {
      if (!array || array.length === 0) return undefined;
      return array[Math.floor(this.next() * array.length)];
    }

    /**
     * Pick an item weighted by weightFn(item) (defaults to item.weight).
     */
    weightedPick(items, weightFn) {
      if (!items || items.length === 0) return undefined;
      const getWeight = weightFn || ((item) => (typeof item.weight === 'number' ? item.weight : 1));
      let total = 0;
      for (let i = 0; i < items.length; i++) {
        const w = Math.max(0, getWeight(items[i]));
        total += w;
      }
      if (total <= 0) return items[0];
      let roll = this.next() * total;
      for (let i = 0; i < items.length; i++) {
        const w = Math.max(0, getWeight(items[i]));
        roll -= w;
        if (roll <= 0) return items[i];
      }
      return items[items.length - 1];
    }

    /**
     * Return a new deterministically shuffled copy of an array (Fisher-Yates).
     */
    shuffle(array) {
      const copy = array.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(this.next() * (i + 1));
        const tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
      }
      return copy;
    }

    /**
     * Approximate Gaussian normal sample via Box-Muller transform.
     */
    normal(mean = 0, stdDev = 1) {
      let u1 = this.next();
      const u2 = this.next();
      if (u1 < 1e-12) u1 = 1e-12;
      const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
      return mean + z0 * stdDev;
    }

    /**
     * Clamped normal sample useful for bounded demographic variance.
     */
    clampNormal(mean, stdDev, min, max) {
      const val = this.normal(mean, stdDev);
      return Math.max(min, Math.min(max, val));
    }

    /**
     * Sample a non-negative integer from a Poisson distribution with mean lambda.
     * Uses Knuth's exact method for small lambda and clamped normal approximation for large lambda.
     */
    poisson(lambda) {
      if (lambda <= 0) return 0;
      if (lambda > 30) {
        return Math.max(0, Math.round(this.normal(lambda, Math.sqrt(lambda))));
      }
      const L = Math.exp(-lambda);
      let k = 0;
      let p = 1;
      do {
        k++;
        p *= this.next();
      } while (p > L);
      return k - 1;
    }

    /**
     * Create an independent child RNG scoped by a stable label.
     * Note: forking depends only on this RNG's base seed and the label,
     * NOT on how many draws were already taken from the parent.
     * This guarantees subsystems and lazy-hydrated blocks never drift.
     * @param {string|number} label
     * @returns {RNG}
     */
    fork(label) {
      return new RNG(`${this.seed}::${String(label)}`);
    }
  }

  function createRNG(seed) {
    return new RNG(seed);
  }

  /**
   * Produce a readable human-friendly seed string from a timestamp + counter
   * (only used when the user explicitly clicks "Randomize Seed" in the UI).
   */
  function generateReadableSeed(entropyNumber) {
    const prefixes = [
      'AURELIA', 'OSTIA', 'CORINTH', 'DELOS', 'TARENTUM', 'CYRENE',
      'EPHESUS', 'MASSALIA', 'SYRACUSE', 'VERONA', 'ANTIOCH', 'MILETUS',
      'CAPUA', 'SALONA', 'RHODES', 'SMYRNA', 'NEAPOLIS', 'PERGAMON'
    ];
    const r = createRNG(`seedgen-${entropyNumber}`);
    const prefix = r.pick(prefixes);
    const num = r.int(100, 999);
    return `${prefix}-${num}`;
  }

  CityGen.core = CityGen.core || {};
  CityGen.core.hashSeed = hashSeed;
  CityGen.core.RNG = RNG;
  CityGen.core.createRNG = createRNG;
  CityGen.core.generateReadableSeed = generateReadableSeed;
})(globalThis.CityGen = globalThis.CityGen || {});
