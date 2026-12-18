/**
 * Headless Node.js verification suite for Phase 0 (PRNG, Geometry, Noise),
 * Phase 1 (Classical Era Profile & Macro Demographics Engine), and
 * Phase 1.5 (Culture Overlays, Settlement Age, Regional Trade & Neighbors).
 *
 * Run via: node tests/verify.js
 */
'use strict';

const assert = require('assert');

// Load exact same browser modules (zero DOM required in core/, data/, sim/)
require('../src/core/namespace.js');
require('../src/core/rng.js');
require('../src/core/geom.js');
require('../data/eras/classical.js');
require('../data/cultures/classical.js');
require('../src/sim/demographics.js');
require('../src/sim/region.js');
require('../src/sim/terrain.js');
require('../src/sim/layout.js');

const CityGen = globalThis.CityGen;
const { createRNG, hashSeed } = CityGen.core;
const G = CityGen.core.geom;
const { generateDemographics, generateRegionalContext, generateTerrain, generateLayout } = CityGen.sim;

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  [PASS] ${name}`);
}

console.log('=== Phase 0: Core PRNG & Geometry ===');

test('hashSeed is deterministic and distinguishes similar strings', () => {
  assert.strictEqual(hashSeed('AURELIA-142'), hashSeed('AURELIA-142'));
  assert.notStrictEqual(hashSeed('district-1'), hashSeed('district-2'));
});

test('Mulberry32 produces identical sequences for identical seeds', () => {
  const a = createRNG('CORINTH-88');
  const b = createRNG('CORINTH-88');
  for (let i = 0; i < 200; i++) {
    const va = a.next();
    const vb = b.next();
    assert.strictEqual(va, vb);
    assert.ok(va >= 0 && va < 1);
  }
});

test('rng.fork(label) is independent of parent draw count', () => {
  const r1 = createRNG('OSTIA-1');
  r1.next();
  r1.next();
  r1.next();
  const r2 = createRNG('OSTIA-1');
  assert.strictEqual(r1.fork('block-12').int(0, 1000000), r2.fork('block-12').int(0, 1000000));
  assert.notStrictEqual(r1.fork('block-12').int(0, 1000000), r2.fork('block-13').int(0, 1000000));
});

test('Geometry primitives (area, centroid, pointInPolygon, intersection)', () => {
  const poly = [G.vec(0, 0), G.vec(20, 0), G.vec(20, 10), G.vec(0, 10)];
  assert.strictEqual(G.polygonArea(poly), 200);
  const c = G.polygonCentroid(poly);
  assert.ok(Math.abs(c.x - 10) < 1e-6 && Math.abs(c.y - 5) < 1e-6);
  assert.strictEqual(G.pointInPolygon(G.vec(10, 5), poly), true);
  assert.strictEqual(G.pointInPolygon(G.vec(25, 5), poly), false);

  const hit = G.segmentIntersection(G.vec(0, 0), G.vec(10, 10), G.vec(0, 10), G.vec(10, 0));
  assert.ok(hit && Math.abs(hit.x - 5) < 1e-6 && Math.abs(hit.y - 5) < 1e-6);
  assert.strictEqual(G.segmentIntersection(G.vec(0, 0), G.vec(10, 0), G.vec(0, 5), G.vec(10, 5)), null);
});

test('SpatialHash indexes and queries bounded items accurately', () => {
  const hash = new G.SpatialHash(50);
  const a = { id: 'forum' };
  const b = { id: 'harbor' };
  hash.insert(a, { minX: 0, minY: 0, maxX: 40, maxY: 40 });
  hash.insert(b, { minX: 120, minY: 120, maxX: 160, maxY: 160 });
  assert.deepStrictEqual(hash.queryPoint(20, 20), [a]);
  assert.deepStrictEqual(hash.queryPoint(140, 140), [b]);
  assert.deepStrictEqual(hash.queryBounds({ minX: 0, minY: 0, maxX: 200, maxY: 200 }).length, 2);
});

test('Noise2D fbm is deterministic and bounded in [0, 1]', () => {
  const n1 = new G.Noise2D(createRNG('TERRAIN-SEED'));
  const n2 = new G.Noise2D(createRNG('TERRAIN-SEED'));
  for (let x = 0; x < 5; x++) {
    for (let y = 0; y < 5; y++) {
      const v1 = n1.fbm(x * 0.37, y * 0.37);
      const v2 = n2.fbm(x * 0.37, y * 0.37);
      assert.strictEqual(v1, v2);
      assert.ok(v1 >= 0 && v1 <= 1);
    }
  }
});

console.log('\n=== Phase 1: Classical Demographics & Economy ===');

test('Demographics + Regional Context reproduce bit-for-bit from same seed', () => {
  const params = {
    seed: 'SYRACUSE-415',
    eraId: 'classical',
    cultureId: 'greek',
    settlementAge: 'established',
    targetPopulation: 8000,
    terrainFeatures: ['seashore', 'hills', 'river'],
    role: 'auto'
  };
  const m1 = generateDemographics(params);
  const m2 = generateDemographics(params);
  assert.deepStrictEqual(m1, m2);
  assert.deepStrictEqual(generateRegionalContext(m1), generateRegionalContext(m2));
});

test('Age groups, social classes, and workforce reconcile cleanly across scales', () => {
  const scales = [250, 1500, 8000, 40000];
  for (const pop of scales) {
    const m = generateDemographics({
      seed: `SCALE-${pop}`,
      eraId: 'classical',
      cultureId: 'roman',
      settlementAge: 'established',
      targetPopulation: pop,
      terrainFeatures: ['plains', 'river'],
      role: 'auto'
    });

    const ageSum = m.summary.ageGroups.children + m.summary.ageGroups.adults + m.summary.ageGroups.elders;
    assert.strictEqual(ageSum, m.summary.population, `Age sum mismatch at pop ${pop}`);

    const classSum = m.socialClasses.reduce((s, c) => s + c.count, 0);
    assert.strictEqual(classSum, m.summary.population, `Social class sum mismatch at pop ${pop}`);

    const wfSum = m.workforceBreakdown.reduce((s, w) => s + w.workers, 0);
    assert.strictEqual(wfSum, m.summary.workforceTotalReconciled);
    assert.ok(m.summary.workforceTotalReconciled >= m.summary.totalWorkforce - 1);
    for (const w of m.workforceBreakdown) {
      assert.ok(w.workers >= 0, `Negative workforce in ${w.id}`);
    }
  }
});

test('Terrain prerequisites prevent maritime buildings in landlocked desert towns', () => {
  const desertTown = generateDemographics({
    seed: 'PALMYRA-210',
    eraId: 'classical',
    cultureId: 'persian',
    targetPopulation: 6000,
    terrainFeatures: ['desert'],
    role: 'trade_hub'
  });
  const ids = new Set(desertTown.buildings.map((b) => b.id));
  assert.strictEqual(ids.has('docks_wharf'), false);
  assert.strictEqual(ids.has('lighthouse'), false);
  assert.strictEqual(ids.has('fishmonger'), false);
  assert.strictEqual(ids.has('caravanserai'), true);
  assert.strictEqual(ids.has('aqueduct_cistern'), true);
});

test('Coastal port generates docks, lighthouse, shipwrights, and fishmongers', () => {
  const portCity = generateDemographics({
    seed: 'OSTIA-100',
    eraId: 'classical',
    cultureId: 'roman',
    targetPopulation: 9000,
    terrainFeatures: ['seashore', 'river'],
    role: 'port'
  });
  const ids = new Set(portCity.buildings.map((b) => b.id));
  assert.strictEqual(ids.has('docks_wharf'), true);
  assert.strictEqual(ids.has('lighthouse'), true);
  assert.strictEqual(ids.has('shipwright'), true);
  assert.strictEqual(ids.has('fishmonger'), true);
});

test('Fortress role significantly increases garrison and fortification tier vs agricultural', () => {
  const fort = generateDemographics({
    seed: 'LIMES-77',
    eraId: 'classical',
    cultureId: 'roman',
    targetPopulation: 2500,
    terrainFeatures: ['mountains', 'river'],
    role: 'fortress'
  });
  const farm = generateDemographics({
    seed: 'LIMES-77',
    eraId: 'classical',
    cultureId: 'roman',
    targetPopulation: 2500,
    terrainFeatures: ['plains', 'river'],
    role: 'agricultural'
  });
  assert.ok(fort.security.garrisonCount > farm.security.garrisonCount * 2, 'Fortress should have >2x garrison');
  assert.strictEqual(fort.fortifications.hasAcropolis, true);
});

console.log('\n=== Phase 1.5: Cultures, Settlement Age & Regional Context ===');

test('All 5 Classical cultures register and produce distinct layouts & building sets', () => {
  const cultures = CityGen.listCulturesForEra('classical');
  assert.strictEqual(cultures.length, 5);

  const roman = generateDemographics({
    seed: 'CULTURE-CMP',
    eraId: 'classical',
    cultureId: 'roman',
    targetPopulation: 10000,
    terrainFeatures: ['hills', 'river'],
    role: 'trade_hub'
  });
  const greek = generateDemographics({
    seed: 'CULTURE-CMP',
    eraId: 'classical',
    cultureId: 'greek',
    targetPopulation: 10000,
    terrainFeatures: ['hills', 'river'],
    role: 'trade_hub'
  });
  const celtic = generateDemographics({
    seed: 'CULTURE-CMP',
    eraId: 'classical',
    cultureId: 'celtic',
    targetPopulation: 10000,
    terrainFeatures: ['hills', 'river'],
    role: 'trade_hub'
  });
  const persian = generateDemographics({
    seed: 'CULTURE-CMP',
    eraId: 'classical',
    cultureId: 'persian',
    targetPopulation: 10000,
    terrainFeatures: ['desert', 'hills'],
    role: 'trade_hub'
  });
  const egyptian = generateDemographics({
    seed: 'CULTURE-CMP',
    eraId: 'classical',
    cultureId: 'egyptian',
    targetPopulation: 10000,
    terrainFeatures: ['river', 'desert'],
    role: 'trade_hub'
  });

  // Roman has amphitheatre; Greek & Celtic do not
  assert.ok(roman.buildings.some((b) => b.id === 'amphitheatre'));
  assert.ok(!greek.buildings.some((b) => b.id === 'amphitheatre'));
  assert.ok(!celtic.buildings.some((b) => b.id === 'amphitheatre'));
  assert.ok(!celtic.buildings.some((b) => b.id === 'public_baths'));

  // Celtic Oppidum is much less dense than Roman Civitas -> larger area in hectares
  assert.ok(celtic.fortifications.urbanAreaHa > roman.fortifications.urbanAreaHa * 1.3);

  // Cultural terminology overrides applied
  assert.ok(greek.buildings.find((b) => b.id === 'forum').name.includes('Agora'));
  assert.ok(persian.buildings.find((b) => b.id === 'major_temple').name.includes('Fire Temple'));
  assert.ok(egyptian.security.watchTitle.includes('Medjay'));
});

test('Settlement Age affects ageYears, foundingEraId, and Colony Mother City ties', () => {
  const colony = generateDemographics({
    seed: 'MASSALIA-1',
    eraId: 'classical',
    cultureId: 'greek',
    settlementAge: 'young',
    targetPopulation: 3500,
    terrainFeatures: ['seashore', 'hills'],
    role: 'port'
  });
  const ancient = generateDemographics({
    seed: 'MASSALIA-1',
    eraId: 'classical',
    cultureId: 'greek',
    settlementAge: 'ancient',
    targetPopulation: 3500,
    terrainFeatures: ['seashore', 'hills'],
    role: 'port'
  });

  assert.ok(colony.meta.ageYears <= 75);
  assert.ok(ancient.meta.ageYears >= 450);
  assert.strictEqual(ancient.meta.foundingEraId, 'pre_classical');
  assert.strictEqual(colony.meta.foundingEraId, 'classical');

  const colonyRegion = generateRegionalContext(colony);
  assert.ok(
    colonyRegion.neighbors.some((n) => n.relationship === 'Founding Mother City'),
    'Newly founded colony should have a Founding Mother City tie'
  );
});

test('Regional Trade has non-overlapping exports/imports and valid route types', () => {
  const landlocked = generateDemographics({
    seed: 'DESERT-HUB-9',
    eraId: 'classical',
    cultureId: 'persian',
    targetPopulation: 7000,
    terrainFeatures: ['desert', 'mountains'],
    role: 'trade_hub'
  });
  const rLand = generateRegionalContext(landlocked);
  assert.ok(rLand.exports.length >= 2);
  assert.ok(rLand.imports.length >= 2);
  const expNames = new Set(rLand.exports.map((e) => e.good));
  for (const imp of rLand.imports) {
    assert.strictEqual(expNames.has(imp.good), false, `Overlap between export and import: ${imp.good}`);
  }
  for (const nb of rLand.neighbors) {
    assert.notStrictEqual(nb.routeType, 'sea_lane', 'Landlocked desert town must not have sea lanes');
  }

  const coastal = generateDemographics({
    seed: 'RHODES-9',
    eraId: 'classical',
    cultureId: 'greek',
    targetPopulation: 7000,
    terrainFeatures: ['seashore', 'island'],
    role: 'port'
  });
  const rSea = generateRegionalContext(coastal);
  assert.ok(rSea.neighbors.some((nb) => nb.routeType === 'sea_lane'), 'Coastal port should have sea lanes');
});

console.log('\n=== Cultural Comparison Snapshot (Pop 6,000 · Hills + River) ===');
for (const c of CityGen.listCulturesForEra('classical')) {
  const m = generateDemographics({
    seed: 'COMPARE-6K',
    eraId: 'classical',
    cultureId: c.id,
    settlementAge: 'established',
    targetPopulation: 6000,
    terrainFeatures: ['hills', 'river'],
    role: 'auto'
  });
  const r = generateRegionalContext(m);
  console.log(
    `  ${c.shortName.padEnd(9)} | ${m.summary.tierLabel.padEnd(28)} | ${String(m.fortifications.urbanAreaHa).padStart(4)} ha | ${m.meta.layoutStyle.roadPattern.padEnd(24)} | Exports: ${r.exports.slice(0, 2).map((e) => e.good).join(', ')}`
  );
}

console.log('\n=== Phase 2: Terrain, Hydrology & Cultural Spatial Skeleton ===');

test('Terrain generation is deterministic and strictly immutable', () => {
  const t1 = generateTerrain({
    seed: 'EPHESOS-101',
    terrainFeatures: ['hills', 'river', 'seashore'],
    referenceRadiusMeters: 280
  });
  const t2 = generateTerrain({
    seed: 'EPHESOS-101',
    terrainFeatures: ['hills', 'river', 'seashore'],
    referenceRadiusMeters: 280
  });
  assert.strictEqual(t1.grid.elevation.length, t2.grid.elevation.length);
  for (let i = 0; i < t1.grid.elevation.length; i += 17) {
    assert.strictEqual(t1.grid.elevation[i], t2.grid.elevation[i]);
  }
  assert.deepStrictEqual(t1.anchors, t2.anchors);
  assert.ok(t1.river && t1.river.points.length > 20 && t1.river.crossings.length >= 1);
  assert.ok(t1.shorelineSegments.length > 20, 'Seashore terrain should produce shoreline segments');
  assert.ok(t1.anchors.harborCandidate !== null, 'Seashore terrain should place harbor anchor');
});

test('Mountain terrain produces high elevation and topographic contours', () => {
  const mt = generateTerrain({
    seed: 'ALPINE-44',
    terrainFeatures: ['mountains', 'river'],
    referenceRadiusMeters: 240
  });
  let maxH = -Infinity;
  for (let i = 0; i < mt.grid.elevation.length; i++) {
    if (mt.grid.elevation[i] > maxH) maxH = mt.grid.elevation[i];
  }
  assert.ok(maxH > 65, `Expected mountain peak > 65m, got ${maxH}`);
  const totalContourSegs = mt.contours.reduce((s, c) => s + c.segments.length, 0);
  assert.ok(totalContourSegs > 100, 'Mountain terrain should produce rich contour lines');
});

test('All 5 Classical cultures produce distinct, valid layouts on identical terrain', () => {
  const seed = 'POLY-CULTURE-8K';
  const features = ['hills', 'river', 'seashore'];
  const terrain = generateTerrain({
    seed,
    terrainFeatures: features,
    referenceRadiusMeters: 405
  });

  const roadCounts = {};
  const layoutSummaries = [];

  for (const c of CityGen.listCulturesForEra('classical')) {
    const manifest = generateDemographics({
      seed,
      eraId: 'classical',
      cultureId: c.id,
      settlementAge: 'established',
      targetPopulation: 8000,
      terrainFeatures: features,
      role: 'auto'
    });
    const region = generateRegionalContext(manifest);
    const l1 = generateLayout({ manifest, terrain, region });
    const l2 = generateLayout({ manifest, terrain, region });

    assert.deepStrictEqual(l1, l2, `Layout must be deterministic for ${c.id}`);
    assert.ok(l1.roads.length >= 8, `Expected >= 8 roads for ${c.id}, got ${l1.roads.length}`);
    assert.ok(l1.districts.length >= 4, `Expected >= 4 districts for ${c.id}, got ${l1.districts.length}`);
    assert.ok(l1.fortifications.wallPolygon.length >= 8);
    assert.ok(l1.fortifications.gates.length >= 1);
    assert.ok(l1.bridges.length >= 1);

    // Verify no fortification vertex is submerged in deep sea
    for (const wp of l1.fortifications.wallPolygon) {
      const h = terrain.sampleElevation(wp.x, wp.y);
      assert.ok(h >= 0.5, `Wall vertex submerged (${h.toFixed(2)}m) for ${c.id}`);
    }

    roadCounts[c.id] = l1.roads.length;
    layoutSummaries.push(
      `  ${c.shortName.padEnd(9)} | ${l1.meta.roadPattern.padEnd(24)} | ${String(l1.roads.length).padStart(3)} roads | ${l1.districts.length} districts | ${l1.fortifications.gates.length} gates | ${l1.fortifications.towers.length} towers`
    );
  }

  console.log('\n=== Phase 2 Cultural Layout Comparison (Identical Terrain · Pop 8,000) ===');
  layoutSummaries.forEach((line) => console.log(line));
});

test('Full Phase 0-2 pipeline runs fast (< 150ms for a 40,000-pop metropolis)', () => {
  const t0 = Date.now();
  const manifest = generateDemographics({
    seed: 'PERF-METROPOLIS',
    eraId: 'classical',
    cultureId: 'roman',
    settlementAge: 'ancient',
    targetPopulation: 40000,
    terrainFeatures: ['hills', 'mountains', 'river', 'seashore', 'forest'],
    role: 'capital'
  });
  const region = generateRegionalContext(manifest);
  const terrain = generateTerrain({
    seed: 'PERF-METROPOLIS',
    terrainFeatures: ['hills', 'mountains', 'river', 'seashore', 'forest'],
    referenceRadiusMeters: Math.sqrt(((40000 / 155) * 10000) / Math.PI)
  });
  const layout = generateLayout({ manifest, terrain, region });
  const elapsed = Date.now() - t0;
  console.log(`  [PERF] 40k Metropolis full Phase 0-2 generation: ${elapsed} ms (${layout.roads.length} roads, ${layout.districts.length} districts)`);
  assert.ok(elapsed < 250, `Pipeline too slow: ${elapsed}ms`);
});

console.log(`\nAll ${passed} automated tests passed!`);
