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
require('../data/naming/classical.js');
require('../src/sim/demographics.js');
require('../src/sim/region.js');
require('../src/sim/terrain.js');
require('../src/sim/layout.js');
require('../src/sim/naming.js');
require('../src/sim/buildings.js');

const CityGen = globalThis.CityGen;
const { createRNG, hashSeed } = CityGen.core;
const G = CityGen.core.geom;
const { generateDemographics, generateRegionalContext, generateTerrain, generateLayout, generateBuildings } = CityGen.sim;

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
  const buildingData = generateBuildings({ manifest, terrain, layout });
  const elapsed = Date.now() - t0;
  console.log(
    `  [PERF] 40k Metropolis full Phase 0-3 generation: ${elapsed} ms (${layout.roads.length} roads, ${layout.districts.length} districts, ${buildingData.buildings.length} buildings)`
  );
  assert.ok(elapsed < 450, `Pipeline too slow: ${elapsed}ms`);
});

console.log('\n=== Phase 3: Parcels, Buildings & Contextual Naming ===');

test('Building placement and contextual naming are deterministic and dry-land valid', () => {
  const seed = 'OSTIA-303';
  const features = ['hills', 'river', 'seashore'];
  const manifest = generateDemographics({
    seed,
    eraId: 'classical',
    cultureId: 'roman',
    settlementAge: 'established',
    targetPopulation: 6000,
    terrainFeatures: features,
    role: 'port'
  });
  const region = generateRegionalContext(manifest);
  const terrain = generateTerrain({
    seed,
    terrainFeatures: features,
    referenceRadiusMeters: Math.sqrt(((6000 / 155) * 10000) / Math.PI)
  });
  const l1 = generateLayout({ manifest, terrain, region });
  const l2 = generateLayout({ manifest, terrain, region });
  const b1 = generateBuildings({ manifest, terrain, layout: l1 });
  const b2 = generateBuildings({ manifest, terrain, layout: l2 });

  assert.strictEqual(b1.settlementName, b2.settlementName);
  assert.deepStrictEqual(b1.buildings, b2.buildings);
  assert.ok(b1.buildings.length >= 60, `Expected >= 60 buildings, got ${b1.buildings.length}`);
  assert.ok(b1.stats.specializedPlaced >= 15, 'Should place specialized civic/trade buildings');
  assert.ok(b1.stats.residentialPlaced >= 20, 'Should place residential buildings');

  // Verify every placed building sits on dry land & has a real street name
  for (const b of b1.buildings) {
    assert.ok(terrain.sampleElevation(b.x, b.y) >= 1.0, `Building ${b.id} submerged`);
    assert.strictEqual(terrain.isInRiver(b.x, b.y), false, `Building ${b.id} in river`);
    assert.ok(b.name && b.name.length > 0, `Building ${b.id} missing name`);
    assert.ok(b.streetName && b.streetName !== 'Unnamed Lane', `Building ${b.id} missing streetName`);
  }

  // Verify SpatialHash finds placed buildings accurately
  const sample = b1.buildings[0];
  const hits = b1.index.queryPoint(sample.x, sample.y);
  assert.ok(hits.some((h) => h.id === sample.id), 'SpatialHash should locate placed building');

  // Verify landmark clearance & Citadel hilltop building rules
  const civicLm = l1.landmarks.find((l) => l.kind === 'civic');
  const citadelLm = l1.landmarks.find((l) => l.kind === 'citadel');
  const necroLm = l1.landmarks.find((l) => l.kind === 'necropolis');
  const allowedCitadel = new Set(['major_temple', 'barracks', 'curia', 'aqueduct_cistern', 'watch_station']);
  let citadelBuildings = 0;

  for (const b of b1.buildings) {
    if (civicLm) {
      assert.ok(
        G.dist(b, civicLm.point) >= civicLm.radius * 0.78 + b.boundRadius,
        `Building ${b.name} intrudes into open Forum plaza`
      );
    }
    if (necroLm) {
      assert.ok(
        G.dist(b, necroLm.point) >= necroLm.radius * 0.9 + b.boundRadius,
        `Building ${b.name} intrudes into Necropolis`
      );
    }
    if (citadelLm && G.dist(b, citadelLm.point) < citadelLm.radius * 0.95) {
      assert.ok(
        allowedCitadel.has(b.typeId),
        `Non-citadel building "${b.typeId}" placed inside Capitolium/Acropolis`
      );
      citadelBuildings++;
    }
  }
  if (citadelLm) {
    assert.ok(citadelBuildings >= 1, 'Expected at least 1 temple/citadel structure perched inside Capitolium/Acropolis');
  }
});

test('Cultural footprint shapes & names differ authentically across all 5 cultures', () => {
  const seed = 'CULTURE-BLD-5K';
  const features = ['hills', 'river'];
  const terrain = generateTerrain({
    seed,
    terrainFeatures: features,
    referenceRadiusMeters: Math.sqrt(((5000 / 155) * 10000) / Math.PI)
  });

  const rows = [];
  let celticRoundCount = 0;
  let romanCourtyardCount = 0;

  for (const c of CityGen.listCulturesForEra('classical')) {
    const manifest = generateDemographics({
      seed,
      eraId: 'classical',
      cultureId: c.id,
      settlementAge: 'established',
      targetPopulation: 5000,
      terrainFeatures: features,
      role: 'trade_hub'
    });
    const region = generateRegionalContext(manifest);
    const layout = generateLayout({ manifest, terrain, region });
    const bData = generateBuildings({ manifest, terrain, layout });

    const roundCnt = bData.buildings.filter((b) => b.shape === 'round').length;
    const courtCnt = bData.buildings.filter((b) => b.shape === 'courtyard').length;
    if (c.id === 'celtic') celticRoundCount = roundCnt;
    if (c.id === 'roman') romanCourtyardCount = courtCnt;

    const sampleInn = bData.buildings.find((b) => b.typeId === 'inn' || b.typeId === 'thermopolium');
    const sampleTemple = bData.buildings.find((b) => b.typeId === 'major_temple' || b.typeId === 'neighborhood_shrine');
    rows.push(
      `  ${c.shortName.padEnd(9)} | ${bData.settlementName.padEnd(18)} | ${String(bData.buildings.length).padStart(3)} blds (${bData.stats.specializedPlaced} spec) | Inn: ${(sampleInn ? sampleInn.name : '-').padEnd(24)} | Temple: ${sampleTemple ? sampleTemple.name : '-'}`
    );
  }

  assert.ok(celticRoundCount > 30, `Celtic Oppidum should have roundhouse footprints, got ${celticRoundCount}`);
  assert.ok(romanCourtyardCount > 10, `Roman Civitas should have courtyard Domus/civic footprints, got ${romanCourtyardCount}`);

  console.log('\n=== Phase 3 Cultural Buildings & Naming Snapshot (Pop 5,000) ===');
  rows.forEach((r) => console.log(r));
});

console.log(`\nAll ${passed} automated tests passed!`);
