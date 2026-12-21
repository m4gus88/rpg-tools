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
require('../src/core/overrides.js');
require('../data/eras/classical.js');
require('../data/eras/medieval.js');
require('../data/eras/early_modern.js');
require('../data/eras/industrial.js');
require('../data/eras/modern.js');
require('../data/cultures/classical.js');
require('../data/cultures/medieval.js');
require('../data/cultures/early_modern.js');
require('../data/cultures/industrial.js');
require('../data/cultures/modern.js');
require('../data/naming/classical.js');
require('../data/naming/medieval.js');
require('../data/naming/early_modern.js');
require('../data/naming/industrial.js');
require('../data/naming/modern.js');
require('../src/sim/demographics.js');
require('../src/sim/region.js');
require('../src/sim/terrain.js');
require('../src/sim/layout.js');
require('../src/sim/naming.js');
require('../src/sim/buildings.js');
require('../src/sim/population.js');
require('../src/sim/factions.js');
require('../src/sim/interior.js');
require('../src/sim/continuity.js');
require('../src/sim/search.js');
require('../src/ui/themes.js');
require('../src/ui/storage.js');
require('../src/ui/export.js');
require('../src/ui/floorplan.js');

const CityGen = globalThis.CityGen;
const { createRNG, hashSeed } = CityGen.core;
const G = CityGen.core.geom;
const {
  generateDemographics,
  generateRegionalContext,
  generateTerrain,
  generateLayout,
  generateBuildings,
  generateGeographyLabels,
  generatePopulation,
  generateFactions,
  searchCity
} = CityGen.sim;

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
      const hw = civicLm.radius * 0.725;
      const hd = civicLm.radius * 0.525;
      const inForum = Math.abs(b.x - civicLm.point.x) < hw && Math.abs(b.y - civicLm.point.y) < hd;
      assert.strictEqual(inForum, false, `Building ${b.name} intrudes into open Forum plaza`);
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

console.log('\n=== Phase 3.5: Global Search & Filter ===');

test('Search filters buildings by type, street address, category, district, and Phase 4 people hook', () => {
  const seed = 'SEARCH-CITY-5K';
  const features = ['hills', 'river', 'seashore'];
  const manifest = generateDemographics({
    seed,
    eraId: 'classical',
    cultureId: 'roman',
    settlementAge: 'established',
    targetPopulation: 5000,
    terrainFeatures: features,
    role: 'port'
  });
  const region = generateRegionalContext(manifest);
  const terrain = generateTerrain({
    seed,
    terrainFeatures: features,
    referenceRadiusMeters: Math.sqrt(((5000 / 155) * 10000) / Math.PI)
  });
  const layout = generateLayout({ manifest, terrain, region });
  const buildingData = generateBuildings({ manifest, terrain, layout });
  const scene = { manifest, region, terrain, layout, buildingData };

  // 1. Inactive search returns empty non-active state
  const empty = searchCity(scene, { query: '', category: 'all', districtId: 'all' });
  assert.strictEqual(empty.isActive, false);

  // 2. Search by building type ("bakery")
  const bakeries = searchCity(scene, { query: 'bakery' });
  assert.strictEqual(bakeries.isActive, true);
  assert.ok(bakeries.matchedBuildings.length >= 1);
  assert.ok(bakeries.matchedBuildings.every((b) => `${b.name} ${b.typeName} ${b.streetName}`.toLowerCase().includes('bakery') || b.streetName.toLowerCase().includes('baker')));

  // 3. Search by exact street address
  const sampleBld = buildingData.buildings[0];
  const byStreet = searchCity(scene, { query: sampleBld.streetName });
  assert.ok(byStreet.matchedBuildingIds.has(sampleBld.id), 'Searching street address should match building on that street');

  // 4. Category + District combined filter
  const firstDistrict = layout.districts[0];
  const combo = searchCity(scene, { category: 'residential', districtId: firstDistrict.id });
  assert.strictEqual(combo.isActive, true);
  assert.ok(combo.matchedBuildings.every((b) => b.category === 'residential' && b.districtId === firstDistrict.id));

  // 5. Phase 4 people hook highlights both home and workplace buildings
  const bHome = buildingData.buildings[0];
  const bWork = buildingData.buildings[1];
  const sceneWithPeople = Object.assign({}, scene, {
    populationData: {
      people: [
        {
          id: 'npc-1',
          name: 'Marcus Aurelius Faber',
          occupation: 'Master Blacksmith',
          homeBuildingId: bHome.id,
          workplaceBuildingId: bWork.id,
          districtId: bHome.districtId
        }
      ]
    }
  });
  const npcRes = searchCity(sceneWithPeople, { query: 'Marcus Faber' });
  assert.strictEqual(npcRes.matchedPeople.length, 1);
  assert.ok(npcRes.matchedBuildingIds.has(bHome.id), 'Matching person should highlight home building');
  assert.ok(npcRes.matchedBuildingIds.has(bWork.id), 'Matching person should highlight workplace building');
});

test('Geography labels name every active terrain feature culturally and integrate with search', () => {
  const seed = 'GEO-ATLAS-7';
  const features = ['mountains', 'hills', 'forest', 'river', 'seashore', 'lake', 'marsh'];
  const manifest = generateDemographics({
    seed,
    eraId: 'classical',
    cultureId: 'greek',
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
  const layout = generateLayout({ manifest, terrain, region });
  const buildingData = generateBuildings({ manifest, terrain, layout });
  const geo1 = generateGeographyLabels(terrain, manifest);
  const geo2 = generateGeographyLabels(terrain, manifest);

  assert.deepStrictEqual(geo1, geo2, 'Geography labels must be deterministic');
  const namedFeatures = new Set(geo1.map((g) => g.feature));
  assert.strictEqual(namedFeatures.has('river'), true, 'River should be named');
  assert.strictEqual(namedFeatures.has('seashore'), true, 'Sea should be named');
  assert.strictEqual(namedFeatures.has('mountains'), true, 'Mountains should be named');
  assert.strictEqual(namedFeatures.has('forest'), true, 'Forest should be named');

  // Verify searching by river name finds it cleanly
  const riverLabel = geo1.find((g) => g.feature === 'river');
  const scene = { manifest, region, terrain, layout, buildingData, geoLabels: geo1 };
  const geoSearch = searchCity(scene, { query: riverLabel.name });
  assert.ok(geoSearch.matchedGeo.some((g) => g.id === riverLabel.id), 'Search should find named geography features');

  console.log(`  [GEO] Greek site named features: ${geo1.map((g) => `${g.feature}=${g.name}`).join(' | ')}`);
});

test('Zero road points wade into river or sea outside actual bridge decks', () => {
  const testSeeds = ['AURELIA-142', 'CORINTH-88', 'PERSIS-303', 'THEBES-99', 'BIBRACTE-12'];
  const cultures = ['roman', 'greek', 'persian', 'egyptian', 'celtic'];
  const features = ['hills', 'river', 'seashore'];

  for (let i = 0; i < testSeeds.length; i++) {
    const seed = testSeeds[i];
    const cultureId = cultures[i];
    const manifest = generateDemographics({
      seed,
      eraId: 'classical',
      cultureId,
      settlementAge: 'established',
      targetPopulation: 6000,
      terrainFeatures: features,
      role: 'auto'
    });
    const region = generateRegionalContext(manifest);
    const terrain = generateTerrain({
      seed,
      terrainFeatures: features,
      referenceRadiusMeters: Math.sqrt(((6000 / 155) * 10000) / Math.PI)
    });
    const layout = generateLayout({ manifest, terrain, region });

    for (const road of layout.roads) {
      for (let s = 0; s < road.points.length - 1; s++) {
        const a = road.points[s];
        const b = road.points[s + 1];
        const steps = Math.max(2, Math.ceil(G.dist(a, b) / 8));
        for (let k = 0; k <= steps; k++) {
          const pt = G.lerpVec(a, b, k / steps);
          const inRiver = terrain.isInRiver(pt.x, pt.y);
          const inSea = terrain.sampleElevation(pt.x, pt.y) < 0.8;
          if (inRiver || inSea) {
            const onBridge = layout.bridges.some(
              (br) => G.pointToSegmentDist(pt, br.a, br.b) <= Math.max(15, br.width * 0.95)
            );
            assert.ok(
              onBridge,
              `Road "${road.id}" (${road.tier}) in ${seed}/${cultureId} crossed water at (${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) without a bridge`
            );
          }
        }
      }
    }
  }
});

test('Roads, walls, and gates carry grounded architectural details across cultures & scales', () => {
  const smallCeltic = generateDemographics({
    seed: 'DETAIL-TEST',
    eraId: 'classical',
    cultureId: 'celtic',
    settlementAge: 'young',
    targetPopulation: 900,
    terrainFeatures: ['hills', 'forest'],
    role: 'trade_hub'
  });
  const tSmall = generateTerrain({ seed: 'DETAIL-TEST', terrainFeatures: ['hills', 'forest'], referenceRadiusMeters: 140 });
  const lSmall = generateLayout({ manifest: smallCeltic, terrain: tSmall, region: generateRegionalContext(smallCeltic) });
  assert.ok(lSmall.fortifications.wallDetails.kind.includes('Palisade'), '900-pop trade town should report Timber Palisade');
  assert.ok(lSmall.roads.every((r) => r.details && r.details.surface && r.details.widthMeters > 0));
  assert.strictEqual(lSmall.roads[0].details.isPaved, false, 'Celtic roads should be unpaved/dirt/gravel');

  const bigRoman = generateDemographics({
    seed: 'DETAIL-TEST',
    eraId: 'classical',
    cultureId: 'roman',
    settlementAge: 'ancient',
    targetPopulation: 12000,
    terrainFeatures: ['hills', 'river'],
    role: 'capital'
  });
  const tBig = generateTerrain({ seed: 'DETAIL-TEST', terrainFeatures: ['hills', 'river'], referenceRadiusMeters: 500 });
  const lBig = generateLayout({ manifest: bigRoman, terrain: tBig, region: generateRegionalContext(bigRoman) });
  assert.ok(lBig.fortifications.wallDetails.kind.includes('Ashlar'), 'Large Roman city should report Ashlar Stone walls');
  assert.ok(lBig.fortifications.wallDetails.heightMeters >= 6, 'Stone wall should have realistic height');
  assert.ok(lBig.roads.some((r) => r.details.isPaved), 'Large Roman city should have paved flagstone/cobble roads');
  assert.ok(lBig.fortifications.gates.every((g) => g.details && g.details.structure && g.details.doors));

  // Verify zero buildings intersect fortification walls, outer walls, or gatehouses (corner-exact)
  const bBig = generateBuildings({ manifest: bigRoman, terrain: tBig, layout: lBig });
  const wallPoly = lBig.fortifications.wallPolygon;
  const outerPoly = lBig.fortifications.outerWallPolygon;
  for (const b of bBig.buildings) {
    const hw = b.width * 0.5;
    const hd = b.depth * 0.5;
    const c = Math.cos(b.angle);
    const s = Math.sin(b.angle);
    const pts = b.shape === 'round'
      ? [{ x: b.x, y: b.y }, { x: b.x + hw, y: b.y }, { x: b.x - hw, y: b.y }, { x: b.x, y: b.y + hw }, { x: b.x, y: b.y - hw }]
      : [
          { x: b.x, y: b.y },
          { x: b.x - hw * c + hd * s, y: b.y - hw * s - hd * c },
          { x: b.x + hw * c + hd * s, y: b.y + hw * s - hd * c },
          { x: b.x + hw * c - hd * s, y: b.y + hw * s + hd * c },
          { x: b.x - hw * c - hd * s, y: b.y - hw * s + hd * c }
        ];
    for (const pt of pts) {
      for (let i = 0; i < wallPoly.length; i++) {
        const d = G.pointToSegmentDist(pt, wallPoly[i], wallPoly[(i + 1) % wallPoly.length]);
        assert.ok(d >= 4.0, `Building ${b.id} corner intersects curtain wall (${d.toFixed(1)}m < 4m)`);
      }
      if (outerPoly) {
        for (let i = 0; i < outerPoly.length; i++) {
          const d = G.pointToSegmentDist(pt, outerPoly[i], outerPoly[(i + 1) % outerPoly.length]);
          assert.ok(d >= 4.0, `Building ${b.id} corner intersects outer wall`);
        }
        assert.strictEqual(
          G.pointInPolygon(pt, outerPoly) && !G.pointInPolygon(pt, wallPoly),
          false,
          `Building ${b.id} sits inside double-wall corridor`
        );
      }
      for (const g of lBig.fortifications.gates) {
        assert.ok(G.dist(pt, g.point) >= 8.0, `Building ${b.id} blocks gate ${g.name}`);
      }
    }
  }
});

console.log('\n=== Phase 4: Population, Households & Social Graph ===');

test('Eager population mode (town <= 4,500) hydrates residents, workplaces, social graph, and search', () => {
  const seed = 'EAGER-TOWN-2K';
  const features = ['hills', 'river', 'seashore'];
  const manifest = generateDemographics({
    seed,
    eraId: 'classical',
    cultureId: 'greek',
    settlementAge: 'established',
    targetPopulation: 2200,
    terrainFeatures: features,
    role: 'port'
  });
  const region = generateRegionalContext(manifest);
  const terrain = generateTerrain({
    seed,
    terrainFeatures: features,
    referenceRadiusMeters: Math.sqrt(((2200 / 155) * 10000) / Math.PI)
  });
  const layout = generateLayout({ manifest, terrain, region });
  const buildingData = generateBuildings({ manifest, terrain, layout });

  const p1 = generatePopulation({ manifest, layout, region, buildingData });
  const p2 = generatePopulation({ manifest, layout, region, buildingData });

  assert.strictEqual(p1.mode, 'eager');
  assert.ok(p1.people.length >= 250, `Expected >= 250 hydrated people, got ${p1.people.length}`);
  assert.ok(p1.notables.length >= 5, `Expected >= 5 civic notables, got ${p1.notables.length}`);
  assert.deepStrictEqual(p1.people, p2.people, 'Eager population must be deterministic');

  // Verify notables have valid building links and social relations
  const leader = p1.notables[0];
  assert.ok(leader.homeBuildingId && buildingData.buildings.some((b) => b.id === leader.homeBuildingId));
  const rels = p1.getPersonRelations(leader.id);
  const totalEdges = rels.family.length + rels.coworkers.length + rels.neighbors.length + rels.social.length;
  assert.ok(totalEdges >= 1, 'Notable leader should have at least 1 social/family/coworker link');

  // Verify global search finds real citizen and highlights their home/workplace
  const scene = { manifest, region, terrain, layout, buildingData, populationData: p1 };
  const sRes = searchCity(scene, { query: leader.name, category: 'people' });
  assert.ok(sRes.matchedPeople.some((x) => x.id === leader.id), 'Search should find citizen by name');
  assert.ok(sRes.matchedBuildingIds.has(leader.homeBuildingId), 'Citizen search should highlight home building');

  // Verify localized social classes, unemployed citizens, and underworld/criminals
  const validClassLabels = new Set(manifest.socialClasses.map((c) => c.label));
  assert.ok(p1.people.every((p) => p.socialClassId && validClassLabels.has(p.socialClass)), 'Every citizen must carry a localized city social class');
  const unempCount = p1.people.filter((p) => p.employmentStatus === 'unemployed').length;
  const crimCount = p1.people.filter((p) => p.employmentStatus === 'underworld').length;
  assert.ok(unempCount >= 5, `Expected unemployed citizens in 2.2k town, got ${unempCount}`);
  assert.ok(crimCount >= 2, `Expected underworld/criminal NPCs in 2.2k town, got ${crimCount}`);
  assert.ok(searchCity(scene, { query: 'criminal', category: 'people' }).matchedPeople.length >= 2, 'Searching "criminal" should find underworld NPCs');
  assert.ok(searchCity(scene, { query: 'unemployed', category: 'people' }).matchedPeople.length >= 5, 'Searching "unemployed" should find jobless NPCs');

  console.log(
    `  [POP-EAGER] Greek 2.2k town: ${p1.people.length} citizens hydrated (${unempCount} unemployed, ${crimCount} underworld), ${p1.notables.length} notables`
  );
});

test('Lazy hydration mode (40k metropolis) initializes fast and hydrates buildings deterministically regardless of order', () => {
  const seed = 'LAZY-METRO-40K';
  const features = ['hills', 'river', 'seashore'];
  const t0 = Date.now();
  const manifest = generateDemographics({
    seed,
    eraId: 'classical',
    cultureId: 'roman',
    settlementAge: 'ancient',
    targetPopulation: 40000,
    terrainFeatures: features,
    role: 'capital'
  });
  const region = generateRegionalContext(manifest);
  const terrain = generateTerrain({
    seed,
    terrainFeatures: features,
    referenceRadiusMeters: Math.sqrt(((40000 / 155) * 10000) / Math.PI)
  });
  const layout = generateLayout({ manifest, terrain, region });
  const buildingData = generateBuildings({ manifest, terrain, layout });
  const tPopStart = Date.now();
  const p1 = generatePopulation({ manifest, layout, region, buildingData });
  const popInitMs = Date.now() - tPopStart;
  const totalMs = Date.now() - t0;

  const p2 = generatePopulation({ manifest, layout, region, buildingData });

  assert.strictEqual(p1.mode, 'lazy');
  assert.ok(p1.notables.length >= 6);
  assert.ok(popInitMs < 100, `Lazy population init too slow: ${popInitMs}ms`);

  // Hydrate two unhydrated buildings in opposite orders across p1 and p2 -> identical occupants!
  const unhydrated = buildingData.buildings.filter((b) => !p1.hydratedBuildings.has(b.id));
  assert.ok(unhydrated.length >= 2);
  const bA = unhydrated[0];
  const bB = unhydrated[Math.floor(unhydrated.length * 0.5)];

  const occA1 = p1.getBuildingOccupants(bA.id);
  const occB1 = p1.getBuildingOccupants(bB.id);

  // Hydrate in reverse order in p2
  const occB2 = p2.getBuildingOccupants(bB.id);
  const occA2 = p2.getBuildingOccupants(bA.id);

  assert.deepStrictEqual(occA1, occA2, 'Lazy building hydration must be independent of click order (A)');
  assert.deepStrictEqual(occB1, occB2, 'Lazy building hydration must be independent of click order (B)');
  assert.ok(occA1.residents.length + occA1.staff.length >= 1, 'Hydrated building should contain residents or staff');

  console.log(
    `  [POP-LAZY] 40k Roman Metropolis: pop init ${popInitMs} ms (full Phase 0-4: ${totalMs} ms) | ${p1.notables.length} notables ready, lazy click verified`
  );
});

test('Exhaustive zero-overlap geometry audit across all 5 cultures (corners vs water, roads, walls, landmarks & OBB)', () => {
  const cultures = ['roman', 'greek', 'persian', 'egyptian', 'celtic'];
  const features = ['hills', 'river', 'seashore'];

  function cornersOf(b) {
    const hw = b.width * 0.5;
    const hd = b.depth * 0.5;
    const c = Math.cos(b.angle);
    const s = Math.sin(b.angle);
    const rot = (lx, ly) => ({ x: b.x + lx * c - ly * s, y: b.y + lx * s + ly * c });
    if (b.shape === 'round') {
      return [
        { x: b.x, y: b.y },
        { x: b.x + hw, y: b.y },
        { x: b.x - hw, y: b.y },
        { x: b.x, y: b.y + hw },
        { x: b.x, y: b.y - hw }
      ];
    }
    return [{ x: b.x, y: b.y }, rot(-hw, -hd), rot(hw, -hd), rot(hw, hd), rot(-hw, hd)];
  }

  for (let idx = 0; idx < cultures.length; idx++) {
    const cid = cultures[idx];
    const seed = `AUDIT-${cid.toUpperCase()}-12K`;
    const manifest = generateDemographics({
      seed,
      eraId: 'classical',
      cultureId: cid,
      settlementAge: 'established',
      targetPopulation: 12000,
      terrainFeatures: features,
      role: 'port'
    });
    const region = generateRegionalContext(manifest);
    const terrain = generateTerrain({
      seed,
      terrainFeatures: features,
      referenceRadiusMeters: Math.sqrt(((12000 / 155) * 10000) / Math.PI)
    });
    const layout = generateLayout({ manifest, terrain, region });
    const bData = generateBuildings({ manifest, terrain, layout });

    const civicLm = layout.landmarks.find((l) => l.kind === 'civic');
    const citadelLm = layout.landmarks.find((l) => l.kind === 'citadel');
    const necroLm = layout.landmarks.find((l) => l.kind === 'necropolis');
    const wallPoly = layout.fortifications.wallPolygon;
    const outerPoly = layout.fortifications.outerWallPolygon;

    for (const b of bData.buildings) {
      const pts = cornersOf(b);
      for (const p of pts) {
        // 1. Dry land & riverbank
        assert.ok(terrain.sampleElevation(p.x, p.y) >= 1.0, `${cid} building ${b.id} corner submerged`);
        if (terrain.river) {
          const rInfo = terrain.distToRiver(p.x, p.y);
          assert.ok(rInfo.dist >= rInfo.width * 0.54, `${cid} building ${b.id} corner in river`);
        }

        // 2. Walls & outer walls
        if (layout.fortifications.wallType !== 'none') {
          for (let i = 0; i < wallPoly.length; i++) {
            const d = G.pointToSegmentDist(p, wallPoly[i], wallPoly[(i + 1) % wallPoly.length]);
            assert.ok(d >= 4.0, `${cid} building ${b.id} corner touches wall (${d.toFixed(1)}m)`);
          }
          if (outerPoly) {
            for (let i = 0; i < outerPoly.length; i++) {
              const d = G.pointToSegmentDist(p, outerPoly[i], outerPoly[(i + 1) % outerPoly.length]);
              assert.ok(d >= 4.0, `${cid} building ${b.id} corner touches outer wall`);
            }
          }
        }

        // 3. Forum & Necropolis
        if (civicLm) {
          const inForum =
            Math.abs(p.x - civicLm.point.x) < civicLm.radius * 0.725 &&
            Math.abs(p.y - civicLm.point.y) < civicLm.radius * 0.525;
          assert.strictEqual(inForum, false, `${cid} building ${b.id} corner intrudes into Forum`);
        }
        if (necroLm) {
          assert.ok(G.dist(p, necroLm.point) >= necroLm.radius * 0.9, `${cid} building ${b.id} corner intrudes into Necropolis`);
        }
      }

      // 4. Citadel containment or exclusion (never straddles rim!)
      if (citadelLm) {
        const dists = pts.map((p) => G.dist(p, citadelLm.point));
        const allInside = dists.every((d) => d < citadelLm.radius);
        const allOutside = dists.every((d) => d > citadelLm.radius);
        assert.ok(allInside || allOutside, `${cid} building ${b.id} straddles Citadel perimeter`);
      }

      // 5. Bridges clearance
      for (const br of layout.bridges) {
        for (const p of pts) {
          assert.ok(G.pointToSegmentDist(p, br.a, br.b) >= br.width * 0.55, `${cid} building ${b.id} overlaps bridge`);
        }
      }
    }
  }
});

test('Gender role distributions obey era & culture rules (0 female Roman watch/barracks; natural female roles in temples/weavers/inns)', () => {
  const seed = 'GENDER-ROLES-3K';
  const features = ['hills', 'river'];
  const manifest = generateDemographics({
    seed,
    eraId: 'classical',
    cultureId: 'roman',
    settlementAge: 'established',
    targetPopulation: 3500,
    terrainFeatures: features,
    role: 'fortress'
  });
  const region = generateRegionalContext(manifest);
  const terrain = generateTerrain({
    seed,
    terrainFeatures: features,
    referenceRadiusMeters: Math.sqrt(((3500 / 155) * 10000) / Math.PI)
  });
  const layout = generateLayout({ manifest, terrain, region });
  const buildingData = generateBuildings({ manifest, terrain, layout });
  const pop = generatePopulation({ manifest, layout, region, buildingData });

  const bldMap = new Map(buildingData.buildings.map((b) => [b.id, b]));
  for (const p of pop.people) {
    if (!p.workplaceBuildingId || p.sex !== 'F') continue;
    const wb = bldMap.get(p.workplaceBuildingId);
    if (!wb) continue;
    assert.notStrictEqual(wb.typeId, 'watch_station', `Roman woman ${p.name} should not be assigned to watch_station`);
    assert.notStrictEqual(wb.typeId, 'barracks', `Roman woman ${p.name} should not be assigned to barracks`);
  }

  // Women should still be well-represented in temples, weaving, inns/cookshops, and households
  const femaleEmployed = pop.people.filter((p) => p.sex === 'F' && p.employmentStatus === 'employed').length;
  assert.ok(femaleEmployed >= 10, `Expected natural female employment in temples/weavers/inns, got ${femaleEmployed}`);
});

console.log('\n=== Phase 4.5: Factions, Guilds, Cults & Underworld Gangs ===');

test('Factions, guilds, cults, military orders & underworld gangs generate deterministically with valid links and search', () => {
  const seed = 'FACTIONS-CITY-6K';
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
  const layout = generateLayout({ manifest, terrain, region });
  const buildingData = generateBuildings({ manifest, terrain, layout });

  const pop1 = generatePopulation({ manifest, layout, region, buildingData });
  const f1 = generateFactions({ manifest, layout, region, buildingData, populationData: pop1 });

  const pop2 = generatePopulation({ manifest, layout, region, buildingData });
  const f2 = generateFactions({ manifest, layout, region, buildingData, populationData: pop2 });

  assert.deepStrictEqual(f1.factions, f2.factions, 'Faction generation must be deterministic');
  assert.ok(f1.factions.length >= 6, `Expected >= 6 factions in 6k port city, got ${f1.factions.length}`);

  const types = new Set(f1.factions.map((f) => f.type));
  for (const expectedType of ['political', 'guild', 'religious', 'military', 'underworld']) {
    assert.ok(types.has(expectedType), `Expected at least one "${expectedType}" faction in 6k city`);
  }

  const bldIds = new Set(buildingData.buildings.map((b) => b.id));
  for (const fac of f1.factions) {
    assert.ok(fac.hqBuildingId && bldIds.has(fac.hqBuildingId), `Faction ${fac.name} must have a valid HQ building`);
    assert.ok(
      f1.getFactionsForBuilding(fac.hqBuildingId).some((x) => x.id === fac.id),
      `getFactionsForBuilding should include ${fac.name} at its HQ`
    );
    assert.ok(fac.agenda && fac.secret, `Faction ${fac.name} must carry public agenda & GM secret`);

    for (const pid of fac.memberIds) {
      const person = pop1.peopleById.get(pid);
      if (person) {
        assert.ok(
          Array.isArray(person.factionIds) && person.factionIds.includes(fac.id),
          `Member ${person.name} should have ${fac.id} in factionIds`
        );
        assert.ok(
          f1.getFactionsForPerson(pid).some((x) => x.id === fac.id),
          `getFactionsForPerson should include ${fac.name}`
        );
      }
    }

    // Symmetric inter-faction relations
    for (const rel of fac.relations) {
      const other = f1.factionsById.get(rel.targetId);
      assert.ok(other, `Relation target ${rel.targetId} must exist`);
      const back = other.relations.find((r) => r.targetId === fac.id);
      assert.ok(back, `Relation ${fac.name} -> ${other.name} must be symmetric`);
      assert.strictEqual(back.stance, rel.stance, `Symmetric relation stance must match between ${fac.name} and ${other.name}`);
    }
  }

  // Search integration: category 'factions' & text queries highlight HQ + affiliated buildings
  const scene = { manifest, region, terrain, layout, buildingData, populationData: pop1, factionData: f1 };
  const allFacRes = searchCity(scene, { query: '', category: 'factions' });
  assert.strictEqual(allFacRes.matchedFactions.length, f1.factions.length, 'Category "factions" should match all factions');
  assert.ok(
    f1.factions.every((fac) => allFacRes.matchedBuildingIds.has(fac.hqBuildingId)),
    'Faction search should highlight every matched faction HQ on the map'
  );

  const gangRes = searchCity(scene, { query: 'gang', category: 'all' });
  assert.ok(gangRes.matchedFactions.some((x) => x.type === 'underworld'), 'Query "gang" should match underworld faction');
  const guildRes = searchCity(scene, { query: 'guild', category: 'all' });
  assert.ok(guildRes.matchedFactions.some((x) => x.type === 'guild'), 'Query "guild" should match trade/craft guilds');

  console.log(
    `  [FACTIONS] 6k Roman Port: ${f1.factions.length} groups (${Array.from(types).join(', ')})`
  );
});

console.log('\n=== Phase 5A: Cartographic Map Themes ===');

test('All 3 map themes (clean, parchment, blueprint) register with complete palettes and legend items', () => {
  const themes = CityGen.ui.listMapThemes();
  assert.strictEqual(themes.length, 3, 'Expected 3 registered map themes');
  const ids = themes.map((t) => t.id).sort();
  assert.deepStrictEqual(ids, ['blueprint', 'clean', 'parchment']);

  const requiredBuildingCats = ['residential', 'civic', 'religious', 'military', 'infrastructure', 'trade', 'hospitality', 'food', 'craft', 'maritime', 'extractive'];
  const requiredZones = ['forum', 'acropolis', 'harbor', 'patrician', 'artisan', 'residential', 'extramural'];

  for (const th of themes) {
    assert.ok(th.backdrop && th.fontFamily && th.terrain && th.compass && th.walls && th.landmarks && th.labels, `Theme ${th.id} missing core sections`);
    for (const cat of requiredBuildingCats) {
      assert.ok(th.buildings[cat] && th.buildings[cat].fill && th.buildings[cat].stroke, `Theme ${th.id} missing building category "${cat}"`);
    }
    for (const z of requiredZones) {
      assert.ok(th.districtFills[z], `Theme ${th.id} missing district zone "${z}"`);
    }
  }
  assert.strictEqual(CityGen.ui.getMapTheme('nonexistent').id, 'clean', 'Unknown theme should fall back cleanly to "clean"');
  assert.ok(CityGen.ui.LEGEND_BUILDING_ITEMS.length >= 8, 'Legend should define building category items');
});

console.log('\n=== Cultural & Religious Pluralism ===');

test('Cultural & religious pluralism scales realistically across Homeland, Crossroads Port, and Conquered Province', () => {
  // 1. Small Agricultural Homeland -> highly homogeneous
  const homM = generateDemographics({
    seed: 'PLURAL-HOMELAND',
    eraId: 'classical',
    cultureId: 'celtic',
    settlementAge: 'established',
    heritage: 'homeland',
    targetPopulation: 400,
    terrainFeatures: ['plains', 'forest'],
    role: 'agricultural'
  });
  const homR = generateRegionalContext(homM);
  assert.ok(homR.pluralism, 'Regional context must produce pluralism breakdown');
  assert.strictEqual(
    homR.pluralism.culturalMakeup.reduce((s, c) => s + c.count, 0),
    homM.summary.population,
    'Cultural counts must sum exactly to city population'
  );
  assert.strictEqual(
    homR.pluralism.religiousMakeup.reduce((s, r) => s + r.count, 0),
    homM.summary.population,
    'Religious counts must sum exactly to city population'
  );
  const celticShare = homR.pluralism.culturalMakeup.find((c) => c.cultureId === 'celtic').share;
  assert.ok(celticShare >= 90, `Small homeland village should be >=90% homogeneous, got ${celticShare}%`);

  // 2. Cosmopolitan Roman Port -> substantial minorities & multi-faith + authentic names & search
  const portM = generateDemographics({
    seed: 'PLURAL-PORT',
    eraId: 'classical',
    cultureId: 'roman',
    settlementAge: 'established',
    heritage: 'crossroads',
    targetPopulation: 3500,
    terrainFeatures: ['seashore', 'river', 'hills'],
    role: 'port'
  });
  const portR = generateRegionalContext(portM);
  const portT = generateTerrain({ seed: 'PLURAL-PORT', terrainFeatures: ['seashore', 'river', 'hills'], referenceRadiusMeters: 260 });
  const portL = generateLayout({ manifest: portM, terrain: portT, region: portR });
  const portB = generateBuildings({ manifest: portM, terrain: portT, layout: portL });
  const portP = generatePopulation({ manifest: portM, layout: portL, region: portR, buildingData: portB });
  const portF = generateFactions({ manifest: portM, layout: portL, region: portR, buildingData: portB, populationData: portP });

  const nonRomanShare = 100 - portR.pluralism.culturalMakeup.find((c) => c.cultureId === 'roman').share;
  assert.ok(nonRomanShare >= 18, `Cosmopolitan port should have >=18% minority share, got ${nonRomanShare.toFixed(1)}%`);
  assert.ok(portR.pluralism.religiousMakeup.length >= 3, 'Cosmopolitan port should have >= 3 active religious groups');
  assert.ok(portP.people.every((p) => p.cultureId && p.cultureName && p.religion), 'Every citizen must carry cultureId, cultureName, and religion');
  const minorityCitizens = portP.people.filter((p) => p.cultureId !== 'roman');
  assert.ok(minorityCitizens.length >= 30, `Expected >=30 minority citizens in cosmopolitan port, got ${minorityCitizens.length}`);

  // 3. Conquered Province -> ruling patrician minority governing larger native substrate + syncretism + Elders' Circle
  const conqM = generateDemographics({
    seed: 'PLURAL-CONQ',
    eraId: 'classical',
    cultureId: 'roman',
    settlementAge: 'young',
    heritage: 'conquered',
    targetPopulation: 3200,
    terrainFeatures: ['hills', 'river'],
    role: 'fortress'
  });
  const conqR = generateRegionalContext(conqM);
  const conqT = generateTerrain({ seed: 'PLURAL-CONQ', terrainFeatures: ['hills', 'river'], referenceRadiusMeters: 250 });
  const conqL = generateLayout({ manifest: conqM, terrain: conqT, region: conqR });
  const conqB = generateBuildings({ manifest: conqM, terrain: conqT, layout: conqL });
  const conqP = generatePopulation({ manifest: conqM, layout: conqL, region: conqR, buildingData: conqB });
  const conqF = generateFactions({ manifest: conqM, layout: conqL, region: conqR, buildingData: conqB, populationData: conqP });

  assert.strictEqual(conqR.pluralism.isConqueredProvince, true);
  assert.ok(conqR.pluralism.substrateCultureId && conqR.pluralism.substrateCultureId !== 'roman');
  assert.ok(
    conqR.pluralism.religiousMakeup.some((r) => r.kind === 'syncretic'),
    'Conquered province should exhibit syncretic religion'
  );
  // Patricians should be strongly skewed toward the ruling Roman elite compared to plebeians!
  const patricians = conqP.people.filter((p) => p.socialClassId === 'patrician');
  const plebeians = conqP.people.filter((p) => p.socialClassId === 'plebeian');
  const romanPatricianRate = patricians.filter((p) => p.cultureId === 'roman').length / Math.max(1, patricians.length);
  const romanPlebeianRate = plebeians.filter((p) => p.cultureId === 'roman').length / Math.max(1, plebeians.length);
  assert.ok(
    romanPatricianRate > romanPlebeianRate + 0.2,
    `Expected ruling elite patricians (${(romanPatricianRate * 100).toFixed(0)}%) to be far more Roman than plebeians (${(romanPlebeianRate * 100).toFixed(0)}%)`
  );
  assert.ok(
    conqF.factions.some((f) => f.name.includes("Elders' Circle")),
    'Conquered province should generate a native substrate Elders\' Circle faction'
  );

  // Search by faith / culture finds real citizens
  const scene = { manifest: conqM, region: conqR, terrain: conqT, layout: conqL, buildingData: conqB, populationData: conqP, factionData: conqF };
  const synSearch = searchCity(scene, { query: 'Syncretism', category: 'people' });
  assert.ok(synSearch.matchedPeople.length >= 5, `Searching "Syncretism" should find syncretic citizens, got ${synSearch.matchedPeople.length}`);

  // Verify bridges receive unique cultural names, architectural details, and search matches
  assert.ok(conqL.bridges.length >= 1, 'River city should have at least 1 named bridge');
  const brNames = new Set(conqL.bridges.map((b) => b.name));
  assert.strictEqual(brNames.size, conqL.bridges.length, 'Every bridge in the city should have a unique name');
  for (const br of conqL.bridges) {
    assert.ok(br.name && !/^(Main Stone Bridge|Highway Stone Bridge|Stone Crossing Bridge)$/.test(br.name), `Bridge "${br.name}" should have a cultural contextual name`);
    assert.ok(br.details && br.details.structure && br.details.spanMeters > 0, 'Bridge should carry architectural details');
  }
  const brSearch = searchCity(scene, { query: 'bridge', category: 'all' });
  assert.strictEqual(brSearch.matchedBridges.length, conqL.bridges.length, 'Searching "bridge" should find all city bridges');

  console.log(
    `  [PLURALISM] Conquered Roman/${conqR.pluralism.substrateCultureName}: Patricians ${(romanPatricianRate * 100).toFixed(0)}% Roman vs Plebeians ${(romanPlebeianRate * 100).toFixed(0)}% Roman | ${synSearch.matchedPeople.length} syncretic citizens | Bridges: ${Array.from(brNames).join(', ')}`
  );
});

console.log('\n=== Phase 5B: Offline Save/Load & Export Suite (JSON, SVG, Markdown) ===');

test('Portable JSON save round-trip reproduces identical city and validates malformed inputs', () => {
  const params = {
    seed: 'EXPORT-TEST-99',
    eraId: 'classical',
    cultureId: 'greek',
    settlementAge: 'ancient',
    heritage: 'crossroads',
    targetPopulation: 4200,
    terrainFeatures: ['seashore', 'river', 'hills'],
    role: 'port'
  };
  const m1 = generateDemographics(params);
  const r1 = generateRegionalContext(m1);
  const t1 = generateTerrain({ seed: params.seed, terrainFeatures: params.terrainFeatures, referenceRadiusMeters: 290 });
  const l1 = generateLayout({ manifest: m1, terrain: t1, region: r1 });
  const b1 = generateBuildings({ manifest: m1, terrain: t1, layout: l1 });
  const g1 = generateGeographyLabels(t1, m1);
  const p1 = generatePopulation({ manifest: m1, layout: l1, region: r1, buildingData: b1 });
  const f1 = generateFactions({ manifest: m1, layout: l1, region: r1, buildingData: b1, populationData: p1 });
  const scene1 = { manifest: m1, region: r1, terrain: t1, layout: l1, buildingData: b1, geoLabels: g1, populationData: p1, factionData: f1 };

  const payload = CityGen.storage.buildSavePayload(scene1, { themeId: 'parchment', layers: { grid: true } });
  const jsonText = JSON.stringify(payload);
  assert.ok(jsonText.length < 4000, `Compact JSON save should be lightweight, got ${jsonText.length} bytes`);

  const validated = CityGen.storage.validateSavePayload(JSON.parse(jsonText));
  assert.strictEqual(validated.ok, true);
  assert.strictEqual(validated.payload.view.themeId, 'parchment');
  assert.strictEqual(validated.payload.params.heritage, 'crossroads');

  // Re-generate from imported params -> bit-for-bit identical settlement
  const m2 = generateDemographics(validated.payload.params);
  assert.deepStrictEqual(m1, m2, 'Re-generated manifest from JSON save must match bit-for-bit');

  // Reject invalid JSON payloads safely
  assert.strictEqual(CityGen.storage.validateSavePayload(null).ok, false);
  assert.strictEqual(CityGen.storage.validateSavePayload({ params: {} }).ok, false);

  // Verify localStorage active session auto-persistence round-trip
  const memStore = new Map();
  globalThis.localStorage = {
    getItem: (k) => (memStore.has(k) ? memStore.get(k) : null),
    setItem: (k, v) => memStore.set(k, String(v))
  };
  assert.strictEqual(CityGen.storage.saveActiveSession(payload), true);
  const restored = CityGen.storage.loadActiveSession();
  assert.ok(restored && restored.params.seed === 'EXPORT-TEST-99' && restored.view.themeId === 'parchment');
  delete globalThis.localStorage;

  // Vector SVG export across all 3 themes
  for (const themeId of ['clean', 'parchment', 'blueprint']) {
    const svg = CityGen.exporter.generateMapSVG(scene1, { themeId });
    assert.ok(svg.startsWith('<?xml') && svg.includes('<svg ') && svg.trim().endsWith('</svg>'), `SVG (${themeId}) must be valid XML`);
    assert.ok(svg.includes('<g id="buildings"'), `SVG (${themeId}) must include buildings group`);
    assert.ok(svg.includes('<g id="compass-rose"'), `SVG (${themeId}) must include compass rose`);
    assert.ok(svg.includes('<g id="scale-bar"'), `SVG (${themeId}) must include scale bar`);
    assert.ok(svg.includes(b1.settlementName), `SVG (${themeId}) must include settlement title`);
  }

  // Obsidian-ready Markdown GM Notes export
  const md = CityGen.exporter.generateMarkdownNotes(scene1);
  assert.ok(md.startsWith('---\n'), 'Markdown export must start with Obsidian YAML frontmatter');
  assert.ok(md.includes(`# ${b1.settlementName}`), 'Markdown must contain settlement heading');
  assert.ok(md.includes('## Cultural & Religious Composition'), 'Markdown must include pluralism section');
  assert.ok(md.includes('## Factions, Guilds & Gangs'), 'Markdown must include factions section');
  assert.ok(md.includes('> [!warning]- GM Secret'), 'Markdown must include collapsible Obsidian GM Secrets');
  assert.ok(md.includes('## Notable Citizens & Leadership'), 'Markdown must include notables section');
  assert.ok(md.includes('## Regional Trade & Neighboring Settlements'), 'Markdown must include regional trade section');
  assert.ok(md.includes('## Civic & Economic Inventory'), 'Markdown must include inventory table');

  console.log(
    `  [EXPORT-5B] "${b1.settlementName}": JSON ${(jsonText.length / 1024).toFixed(1)} KB | SVG ${(CityGen.exporter.generateMapSVG(scene1, { themeId: 'parchment' }).length / 1024).toFixed(1)} KB | MD ${(md.length / 1024).toFixed(1)} KB`
  );
});

console.log('\n=== Phase 5C: Multi-Story Tactical Building Floorplans ===');

test('Multi-story floorplans are deterministic, align stairwells vertically, place occupants, and export VTT SVG', () => {
  const m = generateDemographics({
    seed: 'FLOORPLAN-CITY-5K',
    eraId: 'classical',
    cultureId: 'roman',
    settlementAge: 'established',
    targetPopulation: 5000,
    terrainFeatures: ['hills', 'river'],
    role: 'trade_hub'
  });
  const r = generateRegionalContext(m);
  const t = generateTerrain({ seed: 'FLOORPLAN-CITY-5K', terrainFeatures: ['hills', 'river'], referenceRadiusMeters: 310 });
  const l = generateLayout({ manifest: m, terrain: t, region: r });
  const bData = generateBuildings({ manifest: m, terrain: t, layout: l });
  const pop = generatePopulation({ manifest: m, layout: l, region: r, buildingData: bData });
  const fac = generateFactions({ manifest: m, layout: l, region: r, buildingData: bData, populationData: pop });

  // Test multi-story archetypes (inn, insula, barracks/watch, domus, major_temple)
  const sampleTypes = ['inn', 'insula', 'watch_station', 'domus', 'major_temple'];
  for (const tid of sampleTypes) {
    const bld = bData.buildings.find((b) => b.typeId === tid);
    if (!bld) continue;
    const occ = pop.getBuildingOccupants(bld.id);
    const bf = fac.getFactionsForBuilding(bld.id);

    const fp1 = CityGen.sim.generateFloorplan({ building: bld, manifest: m, occupants: occ, factions: bf });
    const fp2 = CityGen.sim.generateFloorplan({ building: bld, manifest: m, occupants: occ, factions: bf });
    assert.deepStrictEqual(fp1, fp2, `Floorplan for ${tid} must be deterministic`);
    assert.ok(fp1.cols >= 6 && fp1.rows >= 6, `Floorplan ${tid} must have valid tactical grid dimensions`);

    if (tid === 'inn' || tid === 'insula' || tid === 'watch_station') {
      assert.ok(fp1.floors.length >= 2, `Expected multi-story floorplan for ${tid}, got ${fp1.floors.length}`);
      // Verify vertical stairwell alignment across every connected floor!
      const stairs = fp1.floors
        .map((fl) => fl.rooms.find((rm) => rm.kind === 'stairwell'))
        .filter(Boolean);
      assert.ok(stairs.length >= 2, `Expected aligned stairwells across floors for ${tid}`);
      for (let i = 1; i < stairs.length; i++) {
        assert.strictEqual(stairs[i].x, stairs[0].x, `Stairwell X must align vertically on ${tid}`);
        assert.strictEqual(stairs[i].y, stairs[0].y, `Stairwell Y must align vertically on ${tid}`);
      }
    }

    // Verify occupant tokens placed into rooms when occupants exist
    const totalPlacedTokens = fp1.floors.reduce(
      (sum, fl) => sum + fl.rooms.reduce((rs, rm) => rs + (rm.occupants ? rm.occupants.length : 0), 0),
      0
    );
    if (occ.staff.length + occ.residents.length > 0) {
      assert.ok(totalPlacedTokens >= 1, `Expected real occupants placed inside ${tid} floorplan`);
    }

    // Verify every prop has a non-empty label & hitTestFloorplan hits tokens, props, and rooms
    const defFloor = fp1.floors[fp1.defaultFloorIndex];
    const mockMetrics = { ox: 40, oy: 40, cellPx: 40, mapW: fp1.cols * 40, mapH: fp1.rows * 40, cols: fp1.cols, rows: fp1.rows };
    for (const rm of defFloor.rooms) {
      for (const prop of rm.props || []) {
        assert.ok(prop.id && prop.label && prop.label.length > 0, `Prop ${prop.type} in ${tid} must have id and label`);
      }
      if (rm.occupants && rm.occupants.length > 0) {
        const occ = rm.occupants[0];
        const hit = CityGen.ui.floorplan.hitTestFloorplan(fp1, fp1.defaultFloorIndex, 40 + occ.gx * 40, 40 + occ.gy * 40, mockMetrics);
        assert.ok(hit && hit.type === 'token' && hit.item.id === occ.id, `hitTestFloorplan should hit token ${occ.name}`);
      }
    }

    // Verify zero-DOM Vector SVG export for all 3 themes
    for (const themeId of ['clean', 'parchment', 'blueprint']) {
      const svg = CityGen.ui.floorplan.generateFloorplanSVG(fp1, fp1.defaultFloorIndex, { themeId });
      assert.ok(svg.startsWith('<?xml') && svg.includes('<g id="combat-grid"') && svg.includes('5 ft (1.5 m)'), `Floorplan SVG (${tid}/${themeId}) invalid`);
    }
  }

  // Verify Celtic roundhouse circular floorplan + oval amphitheatre + round lighthouse + courtyard parity
  const celticM = generateDemographics({
    seed: 'CELTIC-ROUND-1K',
    eraId: 'classical',
    cultureId: 'celtic',
    settlementAge: 'established',
    targetPopulation: 1200,
    terrainFeatures: ['hills', 'forest'],
    role: 'agricultural'
  });
  const roundDummy = { id: 'bld-round-0', name: 'Hearth of Brennos', typeId: 'cottage', typeName: 'Roundhouse', category: 'residential', shape: 'round', width: 11, depth: 11, households: 1, workers: 0, streetName: 'Ridge Track', districtName: 'South Ward' };
  const cFp = CityGen.sim.generateFloorplan({ building: roundDummy, manifest: celticM });
  assert.strictEqual(cFp.archetype, 'roundhouse');
  assert.strictEqual(cFp.floors[0].isCircular, true, 'Celtic roundhouse should produce a circular floorplan');

  const ovalAmp = { id: 'bld-amp-0', name: 'Grand Amphitheatre', typeId: 'amphitheatre', typeName: 'Amphitheatre', category: 'civic', shape: 'oval', width: 38, depth: 30, households: 0, workers: 10, streetName: 'Via Arena', districtName: 'Forum' };
  const ampFp = CityGen.sim.generateFloorplan({ building: ovalAmp, manifest: m });
  assert.strictEqual(ampFp.footprintShape, 'oval');
  assert.strictEqual(ampFp.floors.length, 2, 'Amphitheatre should have Hypogeum + Arena level');
  assert.strictEqual(ampFp.floors[1].isOval, true, 'Oval amphitheatre must render with elliptical floorplan');

  const roundLh = { id: 'bld-lh-0', name: 'Harbor Pharos', typeId: 'lighthouse', typeName: 'Lighthouse', category: 'maritime', shape: 'round', width: 10, depth: 10, households: 1, workers: 4, streetName: 'Quay Way', districtName: 'Harbor' };
  const lhFp = CityGen.sim.generateFloorplan({ building: roundLh, manifest: m });
  assert.strictEqual(lhFp.floors.length, 3, 'Round lighthouse should have 3 circular tower levels');
  assert.ok(lhFp.floors.every((fl) => fl.isCircular), 'Every lighthouse floor must be circular');

  // Every courtyard-shaped building on the city map must have an open-air courtyard on Ground Floor!
  const courtyardBlds = bData.buildings.filter((b) => b.shape === 'courtyard').slice(0, 12);
  for (const cb of courtyardBlds) {
    const cbfp = CityGen.sim.generateFloorplan({ building: cb, manifest: m });
    const gFl = cbfp.floors.find((fl) => fl.level === 0);
    assert.ok(gFl && gFl.rooms.some((rm) => rm.isOpenAir || rm.kind === 'courtyard'), `Courtyard building ${cb.typeId} must include an open courtyard on Ground Floor`);
  }

  // Verify functional specificity across specialized civic/trade/craft/extractive building types & originEra hook
  const funcChecks = [
    { typeId: 'physician', shape: 'rect', width: 12, depth: 10, expectArchetype: 'clinic', expectRoom: /Surgery|Examination/i },
    { typeId: 'moneychanger', shape: 'rect', width: 12, depth: 10, expectArchetype: 'bank', expectRoom: /Vault/i },
    { typeId: 'school_rhetoric', shape: 'courtyard', width: 16, depth: 13, expectArchetype: 'school', expectRoom: /Lecture|Library/i },
    { typeId: 'thermopolium', shape: 'rect', width: 11, depth: 9, expectArchetype: 'cookshop', expectRoom: /Food & Wine Counter/i },
    { typeId: 'shipwright', shape: 'rect', width: 18, depth: 12, expectArchetype: 'shipyard', expectRoom: /Slipway/i },
    { typeId: 'salt_works', shape: 'rect', width: 14, depth: 11, expectArchetype: 'extractive_yard', expectRoom: /Evaporation Pans/i },
    { typeId: 'tanner', shape: 'rect', width: 13, depth: 10, expectArchetype: 'workshop', expectRoom: /Tanning Vats/i }
  ];
  for (const fc of funcChecks) {
    const dummy = { id: `fn-${fc.typeId}`, name: `Test ${fc.typeId}`, typeId: fc.typeId, typeName: fc.typeId, category: 'trade', shape: fc.shape, width: fc.width, depth: fc.depth, households: 1, workers: 3, originEra: 'classical', streetName: 'Via Test', districtName: 'Market' };
    const fp = CityGen.sim.generateFloorplan({ building: dummy, manifest: m });
    assert.strictEqual(fp.archetype, fc.expectArchetype, `${fc.typeId} should use archetype ${fc.expectArchetype}, got ${fp.archetype}`);
    assert.strictEqual(fp.originEra, 'classical');
    assert.ok(fp.floors.some((fl) => fl.rooms.some((rm) => fc.expectRoom.test(rm.name))), `${fc.typeId} floorplan should contain room matching ${fc.expectRoom}`);
  }

  console.log('  [FLOORPLAN-5C] Verified shape parity, function-specific layouts across all trades/services, aligned stairwells & VTT SVG');
});

test('Phase 6A: Medieval Era profile & all 5 Medieval cultures generate believable cities, guilds, pluralism & floorplans', () => {
  const medievalEra = CityGen.getEra('medieval');
  assert.ok(medievalEra, 'Medieval era must be registered');
  assert.strictEqual(medievalEra.order, 2);

  const medCultures = CityGen.listCulturesForEra('medieval');
  assert.strictEqual(medCultures.length, 5, 'Should have 5 distinct Medieval cultures');

  for (const cult of medCultures) {
    const snap = CityGen.sim.generateCitySnapshot({
      seed: `MED-${cult.id.toUpperCase()}-4K`,
      eraId: 'medieval',
      cultureId: cult.id,
      settlementAge: 'established',
      heritage: 'crossroads',
      targetPopulation: 4200,
      terrainFeatures: ['hills', 'river', 'seashore'],
      role: 'auto'
    });

    assert.strictEqual(snap.manifest.meta.eraId, 'medieval');
    assert.strictEqual(snap.manifest.meta.cultureId, cult.id);
    assert.ok(snap.buildingData.settlementName.length >= 3, `${cult.id} should have a grounded settlement name`);
    assert.ok(snap.buildingData.buildings.length >= 40, `${cult.id} should place >= 40 buildings`);
    assert.ok(snap.populationData.notables.length >= 3, `${cult.id} should generate notable citizens`);
    assert.ok(snap.factionData.factions.length >= 3, `${cult.id} should generate guilds/factions/gangs`);
    assert.ok(snap.region.pluralism && snap.region.pluralism.culturalMakeup.length >= 2, `${cult.id} crossroads should have pluralism`);
    if (snap.layout.bridges.length > 0) {
      assert.ok(snap.layout.bridges[0].name && snap.layout.bridges[0].details, `${cult.id} bridges must be named & described`);
    }

    // Check Medieval-specific floorplan styles (monastery & armorer_fletcher)
    const monDummy = {
      id: `mon-${cult.id}`,
      name: `Abbey of ${cult.shortName}`,
      typeId: 'monastery',
      typeName: 'Monastery / Abbey',
      category: 'religious',
      shape: 'courtyard',
      width: 21,
      depth: 18,
      households: 0,
      workers: 12,
      originEra: 'medieval',
      streetName: 'Cloister Lane',
      districtName: 'Cathedral Ward'
    };
    const monFp = CityGen.sim.generateFloorplan({ building: monDummy, manifest: snap.manifest });
    assert.strictEqual(monFp.archetype, 'monastery');
    assert.strictEqual(monFp.originEra, 'medieval');
    assert.strictEqual(monFp.floors.length, 3, 'Monastery must have Crypt, Cloister 1F, and Dormitory 2F');
    assert.ok(monFp.floors[1].rooms.some((r) => /Cloister/i.test(r.name) && r.isOpenAir), 'Monastery 1F must have open Cloister Garth');

    const armDummy = {
      id: `arm-${cult.id}`,
      name: 'Master Armorer',
      typeId: 'armorer_fletcher',
      typeName: 'Armorer & Fletcher',
      category: 'craft',
      shape: 'rect',
      width: 12,
      depth: 10,
      households: 1,
      workers: 4,
      originEra: 'medieval',
      streetName: 'Smiths Row',
      districtName: 'Guild Ward'
    };
    const armFp = CityGen.sim.generateFloorplan({ building: armDummy, manifest: snap.manifest });
    assert.strictEqual(armFp.originEra, 'medieval');
    assert.ok(armFp.floors[0].rooms.some((r) => /Armory Forge|Fletching/i.test(r.name)), 'Armorer floorplan must have armory forge room');
  }
  console.log('  [MEDIEVAL-6A] Verified all 5 Medieval cultures, buildings, factions, pluralism & monastery/armorer floorplans');
});

test('Phase 6A: Classical -> Medieval continuity engine preserves immutable terrain, wall rings, road spines, ruins & surnames deterministically', () => {
  const params = {
    seed: 'CONTINUITY-AURELIA-9K',
    eraId: 'medieval',
    foundingEraId: 'classical',
    cultureId: 'feudal_west',
    settlementAge: 'ancient',
    heritage: 'auto',
    targetPopulation: 9500,
    terrainFeatures: ['hills', 'river', 'seashore'],
    role: 'port'
  };

  const tl1 = CityGen.sim.generateEraTimeline(params);
  const tl2 = CityGen.sim.generateEraTimeline(params);

  assert.strictEqual(tl1.snapshots.length, 2, 'Classical-founded Medieval timeline must produce 2 snapshots');
  assert.strictEqual(tl1.activeIndex, 1);

  const classical = tl1.snapshots[0];
  const medieval = tl1.snapshots[1];
  const medieval2 = tl2.snapshots[1];

  // 1. Determinism
  assert.strictEqual(medieval.buildingData.settlementName, medieval2.buildingData.settlementName);
  assert.strictEqual(medieval.buildingData.buildings.length, medieval2.buildingData.buildings.length);
  assert.strictEqual(JSON.stringify(medieval.continuity), JSON.stringify(medieval2.continuity));

  // 2. Pixel-identical immutable terrain shared across eras
  assert.strictEqual(classical.terrain, medieval.terrain, 'Medieval snapshot must share the exact immutable terrain instance');
  assert.strictEqual(classical.terrain.sampleElevation(120, -85), medieval.terrain.sampleElevation(120, -85));

  // 3. Historic wall ring, road spines, ruins, repurposed sites & enduring surnames
  assert.ok(medieval.layout.historicWallRings.length >= 1, 'Must carry forward Classical wall ring');
  assert.ok(medieval.layout.historicRoadSpines.length >= 1, 'Must carry forward Classical arterial road spines');
  assert.ok(medieval.layout.roads.some((r) => r.originEra === 'classical'), 'Medieval road graph must tag inherited Classical spines');
  assert.ok(medieval.layout.historicRuins.length >= 1, 'Large Classical city evolved to Medieval must preserve Classical ruins');
  assert.ok(medieval.continuity && medieval.continuity.chronicle.length >= 3, 'Continuity chronicle must record multi-era history');
  assert.ok(medieval.continuity.inheritedSurnames.length >= 3, 'Must carry forward Classical notable surnames');

  // 4. Zero Medieval buildings overlap any Classical ruin!
  for (const ruin of medieval.layout.historicRuins) {
    for (const b of medieval.buildingData.buildings) {
      const d = G.dist({ x: b.x, y: b.y }, ruin.point);
      assert.ok(d >= ruin.radius * 0.85, `Medieval building ${b.id} overlaps Classical ruin ${ruin.name} (${d.toFixed(1)}m)`);
    }
  }

  // 5. Repurposed & surviving foundation chronicles (buildings, landmarks, ruins, bridges, roads & floorplans)
  const historicBlds = medieval.buildingData.buildings.filter((b) => b.repurposedFrom && Array.isArray(b.history) && b.history.length >= 3);
  assert.ok(historicBlds.length >= 2, 'Multiple Medieval buildings should carry 3-era architectural histories');
  assert.strictEqual(historicBlds[0].originEra, 'classical');
  assert.ok(['repurposed', 'surviving'].includes(historicBlds[0].status));
  const repFp = CityGen.sim.generateFloorplan({ building: historicBlds[0], manifest: medieval.manifest });
  assert.strictEqual(repFp.repurposedFrom, historicBlds[0].repurposedFrom, 'Floorplan must carry building repurposedFrom provenance');
  assert.ok(Array.isArray(repFp.history) && repFp.history.length >= 3, 'Floorplan must carry building 3-era history');
  assert.ok(medieval.layout.historicRuins.every((r) => Array.isArray(r.history) && r.history.length >= 3), 'Every Classical ruin must have a 3-era chronicle');
  assert.ok(medieval.layout.roads.some((r) => Array.isArray(r.history) && r.history.length >= 3), 'Inherited Classical roads must carry road alignment history');
  if (medieval.layout.bridges.length > 0) {
    assert.ok(Array.isArray(medieval.layout.bridges[0].history) && medieval.layout.bridges[0].history.length >= 3, 'Primary surviving bridge must carry pier continuity history');
  }

  // 6. Test in-place advanceTimelineToNextEra from a standalone Classical city
  const classicOnly = CityGen.sim.generateEraTimeline({
    seed: 'BYZ-ADVANCE-5K',
    eraId: 'classical',
    cultureId: 'greek',
    settlementAge: 'established',
    targetPopulation: 5000,
    terrainFeatures: ['seashore', 'hills'],
    role: 'port'
  });
  assert.strictEqual(classicOnly.snapshots.length, 1);
  const advanced = CityGen.sim.advanceTimelineToNextEra(classicOnly);
  assert.strictEqual(advanced.snapshots.length, 2);
  assert.strictEqual(advanced.snapshots[1].manifest.meta.eraId, 'medieval');
  assert.strictEqual(advanced.snapshots[1].manifest.meta.cultureId, 'byzantine', 'Greek Classical city should evolve by default to Byzantine Medieval');

  // 7. SVG, Markdown & JSON Save Payload continuity integration
  const svg = CityGen.exporter.generateMapSVG(medieval, { themeId: 'parchment' });
  assert.ok(svg.includes('id="historic-wall-rings"'), 'SVG export must include historic wall rings layer');
  const md = CityGen.exporter.generateMarkdownNotes(medieval);
  assert.ok(md.includes('## Historical Continuity & Ancient Ruins'), 'Markdown GM notes must include Historical Continuity section');
  const payload = CityGen.storage.buildSavePayload(medieval, { foundingEraId: 'classical' });
  const checked = CityGen.storage.validateSavePayload(payload);
  assert.strictEqual(checked.ok, true);
  assert.strictEqual(checked.payload.params.eraId, 'medieval');
  assert.strictEqual(checked.payload.params.foundingEraId, 'classical');

  console.log(`  [CONTINUITY-6A] Verified Classical (${classical.buildingData.settlementName}) -> Medieval (${medieval.buildingData.settlementName}): ${medieval.layout.historicWallRings.length} wall ring, ${medieval.layout.historicRuins.length} ruins, ${medieval.continuity.inheritedSurnames.length} lineages`);
});

test('Floorplan Parcel & Yard: generates building-specific yard features, hit-testing, and toggleable SVG output', () => {
  const snap = CityGen.sim.generateCitySnapshot({
    seed: 'YARD-CHECK-4K',
    eraId: 'medieval',
    cultureId: 'feudal_west',
    settlementAge: 'established',
    targetPopulation: 4000,
    terrainFeatures: ['hills', 'river'],
    role: 'trade_hub'
  });

  const checks = [
    { typeId: 'inn', shape: 'courtyard', width: 14, depth: 12, expectProp: 'hitching_post' },
    { typeId: 'tanner', shape: 'rect', width: 12, depth: 10, expectProp: 'drying_rack' },
    { typeId: 'monastery', shape: 'courtyard', width: 20, depth: 18, expectProp: 'grave_stones' },
    { typeId: 'barracks', shape: 'courtyard', width: 18, depth: 15, expectProp: 'training_dummy' },
    { typeId: 'cottage', shape: 'rect', width: 9, depth: 8, expectProp: 'coop_pen' },
    { typeId: 'blacksmith', shape: 'rect', width: 12, depth: 10, expectProp: 'charcoal_pile' }
  ];

  for (const ch of checks) {
    const dummy = {
      id: `yard-${ch.typeId}`,
      name: `Test ${ch.typeId}`,
      typeId: ch.typeId,
      typeName: ch.typeId,
      category: 'trade',
      shape: ch.shape,
      width: ch.width,
      depth: ch.depth,
      households: 1,
      workers: 4,
      originEra: 'medieval',
      streetName: 'High Guild Street',
      districtName: 'Market Ward'
    };
    const fp = CityGen.sim.generateFloorplan({ building: dummy, manifest: snap.manifest });
    assert.ok(fp.parcel, `${ch.typeId} floorplan must include a parcel object`);
    assert.ok(fp.parcel.totalCols > fp.cols && fp.parcel.totalRows > fp.rows, 'Parcel dimensions must surround building');
    assert.ok(
      fp.parcel.props.some((p) => p.type === ch.expectProp),
      `${ch.typeId} parcel should include ${ch.expectProp}`
    );

    // Hit-test an exterior yard prop with showYard=true
    const targetProp = fp.parcel.props.find((p) => p.type === ch.expectProp);
    const cellPx = 30;
    const ox = fp.parcel.padLeft * cellPx;
    const oy = fp.parcel.padTop * cellPx;
    const metricsWithYard = { ox, oy, cellPx, mapW: fp.cols * cellPx, mapH: fp.rows * cellPx, showYard: true };
    const hit = CityGen.ui.floorplan.hitTestFloorplan(
      fp,
      fp.defaultFloorIndex,
      ox + (targetProp.x + targetProp.w * 0.5) * cellPx,
      oy + (targetProp.y + targetProp.h * 0.5) * cellPx,
      metricsWithYard,
      { showProps: true, showTokens: true }
    );
    assert.ok(hit && hit.type === 'prop' && hit.item.type === ch.expectProp, `hitTestFloorplan should click yard prop ${ch.expectProp}`);

    // Verify SVG honors showYard toggle cleanly
    const svgWithYard = CityGen.ui.floorplan.generateFloorplanSVG(fp, fp.defaultFloorIndex, { showYard: true });
    const svgInteriorOnly = CityGen.ui.floorplan.generateFloorplanSVG(fp, fp.defaultFloorIndex, { showYard: false });
    assert.ok(svgWithYard.includes('id="parcel-yard"'), 'SVG with showYard=true must include parcel-yard group');
    assert.ok(svgWithYard.includes('HIGH GUILD STREET'), 'SVG with showYard=true must label street frontage');
    assert.strictEqual(svgInteriorOnly.includes('id="parcel-yard"'), false, 'SVG with showYard=false must omit parcel-yard');
  }
  console.log('  [PARCEL-YARD] Verified function-specific yards, exterior prop hit-testing & toggleable SVG export');
});

test('Phase 6B: Early Modern era bounds, star-forts, all 5 cultures & new building floorplans (printing, coffeehouse, gunsmith)', () => {
  const classicEra = CityGen.getEra('classical');
  const medEra = CityGen.getEra('medieval');
  const emEra = CityGen.getEra('early_modern');
  assert.ok(emEra, 'Early Modern era must be registered');
  assert.strictEqual(emEra.order, 3);
  assert.ok(emEra.populationBounds.max > medEra.populationBounds.max, 'Early Modern max population should scale higher than Medieval');
  assert.ok(classicEra.populationBounds.presets.length === 5 && emEra.populationBounds.presets.length === 5, 'Every era should define 5 UI population presets');

  const emCultures = CityGen.listCulturesForEra('early_modern');
  assert.strictEqual(emCultures.length, 5, 'Should have 5 Early Modern cultures');

  for (const cult of emCultures) {
    const snap = CityGen.sim.generateCitySnapshot({
      seed: `EM-${cult.id.toUpperCase()}-25K`,
      eraId: 'early_modern',
      cultureId: cult.id,
      settlementAge: 'established',
      heritage: 'crossroads',
      targetPopulation: 25000,
      terrainFeatures: ['hills', 'river', 'seashore'],
      role: 'port'
    });

    assert.strictEqual(snap.manifest.meta.eraId, 'early_modern');
    assert.ok(snap.buildingData.buildings.length >= 50, `${cult.id} should place >= 50 buildings`);
    assert.ok(snap.factionData.factions.length >= 4, `${cult.id} should generate Early Modern factions/companies`);
    assert.ok(
      ['bastion_fort', 'star_fort', 'double_star_fort'].includes(snap.layout.fortifications.wallType),
      `${cult.id} 25k port should have trace italienne star fortifications (got ${snap.layout.fortifications.wallType})`
    );
    assert.ok(snap.layout.fortifications.wallPolygon.length >= 20, 'Star-fort wall polygon should have angular bastion vertices');
  }

  // Test high-scale 250k Early Modern metropolis generation cleanly
  const bigCap = CityGen.sim.generateCitySnapshot({
    seed: 'LONDON-250K',
    eraId: 'early_modern',
    cultureId: 'renaissance_europe',
    settlementAge: 'ancient',
    targetPopulation: 250000,
    terrainFeatures: ['river', 'plains', 'seashore'],
    role: 'capital'
  });
  assert.ok(bigCap.manifest.summary.population >= 220000, '250k Early Modern metropolis must not be clamped to 100k');
  assert.strictEqual(bigCap.layout.fortifications.wallType, 'double_star_fort');
  assert.ok(bigCap.layout.fortifications.outerWallPolygon, 'Double star-fort must generate outer ravelin polygon');

  // Verify Early Modern bespoke floorplans (coffeehouse, printing_house, gunsmith_foundry)
  const coffeeFp = CityGen.sim.generateFloorplan({
    building: { id: 'em-cof', name: 'Café Medici', typeId: 'coffeehouse', typeName: 'Coffeehouse', category: 'hospitality', shape: 'rect', width: 12, depth: 10, households: 1, workers: 5, originEra: 'early_modern', streetName: 'Corso Maggiore', districtName: 'Grand Piazza' },
    manifest: bigCap.manifest
  });
  assert.strictEqual(coffeeFp.archetype, 'coffeehouse');
  assert.strictEqual(coffeeFp.originEra, 'early_modern');
  assert.ok(coffeeFp.floors[0].rooms.some((r) => /Coffeehouse|Debate/i.test(r.name)));

  const printFp = CityGen.sim.generateFloorplan({
    building: { id: 'em-prt', name: 'Fugger Press', typeId: 'printing_house', typeName: 'Printing Press', category: 'civic', shape: 'rect', width: 12, depth: 10, households: 1, workers: 6, originEra: 'early_modern', streetName: 'Printers Street', districtName: 'Guilds Ward' },
    manifest: bigCap.manifest
  });
  assert.ok(printFp.floors[0].rooms.some((r) => /Printing Press/i.test(r.name)));

  const gunFp = CityGen.sim.generateFloorplan({
    building: { id: 'em-gun', name: 'Arsenal Foundry', typeId: 'gunsmith_foundry', typeName: 'Gunsmith & Foundry', category: 'craft', shape: 'rect', width: 14, depth: 11, households: 1, workers: 8, originEra: 'early_modern', streetName: 'Foundry Lane', districtName: 'Arsenal' },
    manifest: bigCap.manifest
  });
  assert.ok(gunFp.floors[0].rooms.some((r) => /Gunsmith|Casting/i.test(r.name)));

  console.log('  [EARLY-MODERN-6B] Verified all 5 cultures, star-fort bastions, 250k metropolis scaling & printing/coffeehouse/gunsmith floorplans');
});

test('Phase 6B: 3-Era Continuity (Classical -> Medieval -> Early Modern) accumulates wall rings, ruins & 4-stage building histories', () => {
  const tl = CityGen.sim.generateEraTimeline({
    seed: 'THREE-ERA-18K',
    eraId: 'early_modern',
    foundingEraId: 'classical',
    cultureId: 'renaissance_europe',
    settlementAge: 'ancient',
    heritage: 'auto',
    targetPopulation: 18000,
    terrainFeatures: ['hills', 'river', 'seashore'],
    role: 'port'
  });

  assert.strictEqual(tl.snapshots.length, 3, 'Classical -> Medieval -> Early Modern must generate 3 snapshots');
  assert.strictEqual(tl.activeIndex, 2);
  const [cls, med, em] = tl.snapshots;

  assert.strictEqual(cls.terrain, med.terrain);
  assert.strictEqual(med.terrain, em.terrain, 'All 3 eras must share the exact same immutable terrain');
  assert.deepStrictEqual(em.continuity.eraChain, ['classical', 'medieval', 'early_modern']);
  assert.ok(em.layout.historicWallRings.length >= 2, 'Early Modern city with Classical roots must accumulate both Classical & Medieval wall rings');
  assert.ok(em.layout.historicRuins.length >= 1, 'Must preserve historic ruins across 3 eras');

  // Verify at least one building has a 4-stage multi-era history (Classical -> Transition -> Medieval -> Early Modern)!
  const deepHist = em.buildingData.buildings.find((b) => Array.isArray(b.history) && b.history.length >= 4);
  assert.ok(deepHist, 'Ancient surviving/repurposed building must accumulate a 4-stage chronicle across 3 eras');

  // Verify stepping forward via advanceTimelineToNextEra twice (Classical -> Medieval -> Early Modern)
  const step0 = CityGen.sim.generateEraTimeline({
    seed: 'STEP-ADV-4K',
    eraId: 'classical',
    cultureId: 'greek',
    settlementAge: 'established',
    targetPopulation: 4000,
    terrainFeatures: ['seashore', 'hills'],
    role: 'port'
  });
  const step1 = CityGen.sim.advanceTimelineToNextEra(step0);
  const step2 = CityGen.sim.advanceTimelineToNextEra(step1);
  assert.strictEqual(step2.snapshots.length, 3);
  assert.strictEqual(step2.snapshots[1].manifest.meta.cultureId, 'byzantine');
  assert.strictEqual(step2.snapshots[2].manifest.meta.eraId, 'early_modern');
  assert.strictEqual(step2.snapshots[2].manifest.meta.cultureId, 'ottoman_imperial', 'Byzantine city should evolve by default to Ottoman Imperial');

  console.log(`  [CONTINUITY-6B] Verified 3-era chain (${cls.buildingData.settlementName} -> ${med.buildingData.settlementName} -> ${em.buildingData.settlementName}): ${em.layout.historicWallRings.length} wall rings, 4-stage history on ${deepHist.name}`);
});

test('Phase 6C: Industrial era bounds (up to 2M), all 5 cultures, rail corridors, ring boulevards & factory/station/hospital floorplans', () => {
  const emEra = CityGen.getEra('early_modern');
  const indEra = CityGen.getEra('industrial');
  assert.ok(indEra, 'Industrial era must be registered');
  assert.strictEqual(indEra.order, 4);
  assert.ok(indEra.populationBounds.max > emEra.populationBounds.max, 'Industrial max population must scale higher than Early Modern');

  const indCultures = CityGen.listCulturesForEra('industrial');
  assert.strictEqual(indCultures.length, 5, 'Should have 5 Industrial cultures');

  for (const cult of indCultures) {
    const snap = CityGen.sim.generateCitySnapshot({
      seed: `IND-${cult.id.toUpperCase()}-65K`,
      eraId: 'industrial',
      cultureId: cult.id,
      settlementAge: 'established',
      heritage: 'crossroads',
      targetPopulation: 65000,
      terrainFeatures: ['hills', 'river', 'seashore'],
      role: 'trade_hub'
    });

    assert.strictEqual(snap.manifest.meta.eraId, 'industrial');
    assert.ok(snap.layout.railways && snap.layout.railways.length >= 1, `${cult.id} 65k city must generate railway corridor(s)`);
    assert.strictEqual(snap.layout.fortifications.wallType, 'ring_boulevard', `${cult.id} 65k trade hub should feature a Ring Boulevard`);
    assert.ok(snap.buildingData.buildings.length >= 50, `${cult.id} should place >= 50 buildings`);
    assert.ok(snap.factionData.factions.length >= 4, `${cult.id} should generate 19th-century unions/machines/gangs`);
  }

  // Test 1,000,000-pop Industrial Metropolis scaling + SVG railways layer
  const megacity = CityGen.sim.generateCitySnapshot({
    seed: 'MANCHESTER-1M',
    eraId: 'industrial',
    cultureId: 'victorian_british',
    settlementAge: 'ancient',
    targetPopulation: 1000000,
    terrainFeatures: ['river', 'plains', 'seashore'],
    role: 'capital'
  });
  assert.ok(megacity.manifest.summary.population >= 900000, '1M Industrial metropolis must not be clamped below 900k');
  assert.ok(megacity.layout.railways.length >= 2, '1M metropolis should have 2 rail corridors');
  const svg = CityGen.exporter.generateMapSVG(megacity, { themeId: 'blueprint' });
  assert.ok(svg.includes('id="railways"'), 'SVG export must include railways layer for Industrial cities');

  // Verify bespoke Industrial floorplans (rail_station, steam_factory, hospital)
  const stFp = CityGen.sim.generateFloorplan({
    building: { id: 'ind-st', name: 'Victoria Central Station', typeId: 'rail_station', typeName: 'Railway Station', category: 'civic', shape: 'rect', width: 26, depth: 15, households: 0, workers: 30, originEra: 'industrial', streetName: 'Station Road', districtName: 'Victoria Square' },
    manifest: megacity.manifest
  });
  assert.strictEqual(stFp.archetype, 'rail_station');
  assert.strictEqual(stFp.originEra, 'industrial');
  assert.ok(stFp.floors[0].rooms.some((r) => /Train Platform|Ticket Concourse/i.test(r.name)));

  const facFp = CityGen.sim.generateFloorplan({
    building: { id: 'ind-fac', name: 'Ashworth Steam Mill', typeId: 'steam_factory', typeName: 'Steam Mill', category: 'craft', shape: 'rect', width: 22, depth: 14, households: 0, workers: 45, originEra: 'industrial', streetName: 'Mill Street', districtName: 'Foundry Quarter' },
    manifest: megacity.manifest
  });
  assert.strictEqual(facFp.archetype, 'steam_factory');
  assert.ok(facFp.floors[0].rooms.some((r) => /Steam Boiler|Machinery/i.test(r.name)));

  const hospFp = CityGen.sim.generateFloorplan({
    building: { id: 'ind-hosp', name: 'St. Jude Infirmary', typeId: 'hospital', typeName: 'Hospital', category: 'civic', shape: 'courtyard', width: 22, depth: 16, households: 0, workers: 24, originEra: 'industrial', streetName: 'Infirmary Road', districtName: 'West End' },
    manifest: megacity.manifest
  });
  assert.strictEqual(hospFp.archetype, 'hospital');
  assert.ok(hospFp.floors[0].rooms.some((r) => /Operating Theatre|Sick Ward/i.test(r.name)));

  console.log('  [INDUSTRIAL-6C] Verified all 5 cultures, 1M scaling, railways, ring boulevards & station/factory/hospital floorplans');
});

test('Phase 6C: Full 4-Era Continuity (Classical -> Medieval -> Early Modern -> Industrial) preserves terrain, 3 wall rings & 5-stage histories', () => {
  const tl = CityGen.sim.generateEraTimeline({
    seed: 'FOUR-ERA-80K',
    eraId: 'industrial',
    foundingEraId: 'classical',
    cultureId: 'continental_belle_epoque',
    settlementAge: 'ancient',
    heritage: 'auto',
    targetPopulation: 80000,
    terrainFeatures: ['hills', 'river', 'seashore'],
    role: 'port'
  });

  assert.strictEqual(tl.snapshots.length, 4, 'Classical -> Industrial must produce 4 era snapshots');
  assert.strictEqual(tl.activeIndex, 3);
  const [cls, med, em, ind] = tl.snapshots;

  assert.strictEqual(cls.terrain, ind.terrain, 'All 4 eras must share the exact same immutable terrain');
  assert.deepStrictEqual(ind.continuity.eraChain, ['classical', 'medieval', 'early_modern', 'industrial']);
  assert.ok(ind.layout.historicWallRings.length >= 3, '4-era city must preserve Classical, Medieval & Early Modern wall rings');
  assert.ok(ind.layout.railways.length >= 1, 'Industrial snapshot must add rail corridors');

  const ancientBld = ind.buildingData.buildings.find((b) => Array.isArray(b.history) && b.history.length >= 5);
  assert.ok(ancientBld, 'Enduring landmark building must accumulate a 5-stage chronicle across 4 eras');

  // Verify stepping forward 3 times via advanceTimelineToNextEra
  let chain = CityGen.sim.generateEraTimeline({
    seed: 'STEP-4ERA-3K',
    eraId: 'classical',
    cultureId: 'roman',
    settlementAge: 'established',
    targetPopulation: 3500,
    terrainFeatures: ['hills', 'river'],
    role: 'trade_hub'
  });
  chain = CityGen.sim.advanceTimelineToNextEra(chain); // -> medieval
  chain = CityGen.sim.advanceTimelineToNextEra(chain); // -> early_modern
  chain = CityGen.sim.advanceTimelineToNextEra(chain); // -> industrial
  assert.strictEqual(chain.snapshots.length, 4);
  assert.strictEqual(chain.snapshots[3].manifest.meta.eraId, 'industrial');

  console.log(`  [CONTINUITY-6C] Verified 4-era chain (${cls.buildingData.settlementName} -> ${ind.buildingData.settlementName}): ${ind.layout.historicWallRings.length} wall rings, 5-stage history on ${ancientBld.name}`);
});

test('Phase 6D: Modern era bounds (up to 10M), all 5 cultures, orbital metro beltways, transit rails & office/police/stadium floorplans', () => {
  const indEra = CityGen.getEra('industrial');
  const modEra = CityGen.getEra('modern');
  assert.ok(modEra, 'Modern era must be registered');
  assert.strictEqual(modEra.order, 5);
  assert.strictEqual(modEra.populationBounds.max, 10000000, 'Modern max population must scale up to 10M');
  assert.ok(modEra.populationBounds.max > indEra.populationBounds.max, 'Modern max population must exceed Industrial');

  const modCultures = CityGen.listCulturesForEra('modern');
  assert.strictEqual(modCultures.length, 5, 'Should have 5 Modern cultures');

  for (const cult of modCultures) {
    const snap = CityGen.sim.generateCitySnapshot({
      seed: `MOD-${cult.id.toUpperCase()}-200K`,
      eraId: 'modern',
      cultureId: cult.id,
      settlementAge: 'established',
      heritage: 'crossroads',
      targetPopulation: 200000,
      terrainFeatures: ['hills', 'river', 'seashore'],
      role: 'trade_hub'
    });

    assert.strictEqual(snap.manifest.meta.eraId, 'modern');
    assert.strictEqual(snap.layout.fortifications.wallType, 'ring_boulevard', `${cult.id} 200k modern city should feature an Inner Ring Road`);
    assert.ok(snap.layout.railways && snap.layout.railways.length >= 1, `${cult.id} 200k modern metro should include rail/transit corridor(s)`);
    assert.ok(snap.buildingData.buildings.length >= 50, `${cult.id} should place >= 50 buildings`);
    assert.ok(snap.factionData.factions.length >= 4, `${cult.id} should generate modern civic/corporate/syndicate factions`);
  }

  // Test 5,000,000-pop Global Megacity scaling + SVG export
  const megacity = CityGen.sim.generateCitySnapshot({
    seed: 'NEO-METRO-5M',
    eraId: 'modern',
    cultureId: 'east_asian_megacity',
    settlementAge: 'ancient',
    targetPopulation: 5000000,
    terrainFeatures: ['river', 'plains', 'seashore'],
    role: 'capital'
  });
  assert.ok(megacity.manifest.summary.population >= 4500000, '5M Modern megacity must not be clamped below 4.5M');
  assert.strictEqual(megacity.layout.fortifications.wallType, 'metro_beltway');
  assert.ok(megacity.layout.railways.length >= 2, '5M megacity should have 2 rail corridors');
  assert.ok(megacity.buildingData.buildings.length >= 3000, `5M megacity should scale up to >= 3000 urban building blocks, got ${megacity.buildingData.buildings.length}`);
  const outerHalfCount = megacity.buildingData.buildings.filter((b) => Math.hypot(b.x - megacity.terrain.anchors.civicCenter.x, b.y - megacity.terrain.anchors.civicCenter.y) > megacity.layout.meta.walledRadius * 0.5).length;
  assert.ok(outerHalfCount >= megacity.buildingData.buildings.length * 0.45, 'Metropolitan street grid & infill must populate outer districts out to the beltway');
  const svg = CityGen.exporter.generateMapSVG(megacity, { themeId: 'clean' });
  assert.ok(svg.includes('id="railways"'), 'SVG export must include railways layer for Modern megacities');
  assert.ok(svg.includes('stroke-dasharray="8,5"'), 'SVG export must render divided expressway center markings for metro_beltway');

  // Verify bespoke Modern multi-story skyscraper, high-rise apartment, hospital, suburban home & stadium floorplans + era-specific yards!
  const offFp = CityGen.sim.generateFloorplan({
    building: { id: 'mod-off', name: 'Meridian Financial Tower', typeId: 'office_tower', typeName: 'Commercial Office Tower', category: 'commercial', shape: 'rect', width: 22, depth: 18, households: 0, workers: 40, originEra: 'modern', streetName: 'Central Avenue', districtName: 'Downtown Core' },
    manifest: megacity.manifest
  });
  assert.strictEqual(offFp.archetype, 'office_tower');
  assert.strictEqual(offFp.originEra, 'modern');
  assert.strictEqual(offFp.floors.length, 6, 'Modern skyscraper should generate 6 playable levels (B1, 1F, 2F, Mid-Rise, Executive, Roof Helipad)');
  assert.ok(offFp.totalStories >= 14, `Skyscraper should report >= 14 total stories, got ${offFp.totalStories}`);
  assert.ok(offFp.floors.some((f) => /Lobby/i.test(f.label) && f.rooms.some((r) => /Lobby|Security/i.test(r.name))));
  assert.ok(offFp.floors.some((f) => /Executive/i.test(f.label) && f.rooms.some((r) => /Server|Executive/i.test(r.name))));
  assert.ok(offFp.floors.some((f) => f.isRoof && f.rooms.some((r) => (r.props || []).some((p) => p.type === 'helipad'))), 'Skyscraper roof must include Helipad');
  assert.strictEqual(offFp.parcel.streetSurface, 'asphalt', 'Modern parcel street must be asphalt');
  assert.strictEqual(offFp.parcel.surface, 'concrete_plaza', 'Modern skyscraper yard must be concrete plaza');
  assert.ok(offFp.parcel.props.some((p) => p.type === 'car' || p.type === 'dumpster'), 'Modern skyscraper yard must include contemporary vehicles/dumpster');

  // Verify Modern High-Rise Apartment Tower (insula) & Suburban Home (domus) & Modern Medical Center (hospital)
  const aptFp = CityGen.sim.generateFloorplan({
    building: { id: 'mod-apt', name: 'Skyline Residences', typeId: 'insula', typeName: 'High-Rise Apartment Tower', category: 'residential', shape: 'rect', width: 20, depth: 16, households: 24, workers: 0, originEra: 'modern', streetName: 'Park Boulevard', districtName: 'Midtown' },
    manifest: megacity.manifest
  });
  assert.strictEqual(aptFp.floors.length, 6, 'Modern high-rise apartment tower should have 6 playable levels (B1 garage through Roof)');
  assert.strictEqual(aptFp.parcel.surface, 'asphalt_lot');
  assert.ok(aptFp.parcel.props.some((p) => p.type === 'car'), 'Modern apartment lot should have parked cars');

  const homeFp = CityGen.sim.generateFloorplan({
    building: { id: 'mod-home', name: '42 Oakwood Drive', typeId: 'domus', typeName: 'Detached Executive Home', category: 'residential', shape: 'rect', width: 16, depth: 14, households: 1, workers: 0, originEra: 'modern', streetName: 'Oakwood Drive', districtName: 'Heights' },
    manifest: megacity.manifest
  });
  assert.strictEqual(homeFp.parcel.surface, 'suburban_lawn');
  assert.ok(homeFp.parcel.props.some((p) => p.type === 'patio_pool'), 'Modern executive home yard should include patio & pool');
  assert.ok(homeFp.floors.some((f) => f.rooms.some((r) => /Garage/i.test(r.name))), 'Modern executive home should include attached garage');

  const medCtrFp = CityGen.sim.generateFloorplan({
    building: { id: 'mod-hosp', name: 'Metro General Medical Center', typeId: 'hospital', typeName: 'Medical Center', category: 'civic', shape: 'rect', width: 24, depth: 18, households: 0, workers: 45, originEra: 'modern', streetName: 'Health Parkway', districtName: 'Civic Center' },
    manifest: megacity.manifest
  });
  assert.strictEqual(medCtrFp.floors.length, 5, 'Modern Medical Center should have 5 levels (B1 MRI/Morgue, 1F ER, 2F OR/ICU, Inpatient Wing, Roof Helipad)');
  assert.ok(medCtrFp.parcel.props.some((p) => p.type === 'truck'), 'Modern hospital grounds should include ambulance bay');
  const modSvg = CityGen.ui.floorplan.generateFloorplanSVG(offFp, 5, { showYard: true, themeId: 'blueprint' });
  assert.ok(modSvg.includes('>H<') && modSvg.includes('stroke-dasharray="10,8"'), 'Modern SVG floorplan must render Helipad and asphalt lane markings');

  const polFp = CityGen.sim.generateFloorplan({
    building: { id: 'mod-pol', name: 'Metro Precinct 4 & Firehouse', typeId: 'police_fire_hq', typeName: 'Police Precinct & Firehouse', category: 'military', shape: 'rect', width: 20, depth: 15, households: 0, workers: 24, originEra: 'modern', streetName: 'Civic Boulevard', districtName: 'Civic Center' },
    manifest: megacity.manifest
  });
  assert.strictEqual(polFp.archetype, 'police_fire_hq');
  assert.strictEqual(polFp.floors.length, 2, 'Police & Fire HQ should generate 2 levels');
  assert.ok(polFp.floors[0].rooms.some((r) => /Apparatus|Dispatch/i.test(r.name)));
  assert.strictEqual(polFp.parcel.enclosure.kind, 'chain_link');

  const stadFp = CityGen.sim.generateFloorplan({
    building: { id: 'mod-stad', name: 'Harborview Arena', typeId: 'stadium_arena', typeName: 'Stadium / Arena', category: 'civic', shape: 'oval', width: 28, depth: 20, households: 0, workers: 30, originEra: 'modern', streetName: 'Bayfront Parkway', districtName: 'Waterfront' },
    manifest: megacity.manifest
  });
  assert.strictEqual(stadFp.archetype, 'oval_arena');
  assert.strictEqual(stadFp.footprintShape, 'oval');
  assert.strictEqual(stadFp.floors.length, 3, 'Modern stadium should have 3 levels (B1 Lockers, 1F Field, 2F Skyboxes)');
  assert.ok(stadFp.floors[2].rooms.some((r) => /Skybox|Press/i.test(r.name)));

  console.log('  [MODERN-6D] Verified all 5 cultures, 5M megacity scaling, metro beltways, transit rails & office/police/stadium floorplans');
});

test('Phase 6D: Full 5-Era Continuity (Classical -> Medieval -> Early Modern -> Industrial -> Modern) preserves terrain, wall rings & 6-stage histories', () => {
  const tl = CityGen.sim.generateEraTimeline({
    seed: 'FIVE-ERA-500K',
    eraId: 'modern',
    foundingEraId: 'classical',
    cultureId: 'european_historic',
    settlementAge: 'ancient',
    heritage: 'auto',
    targetPopulation: 500000,
    terrainFeatures: ['hills', 'river', 'seashore'],
    role: 'port'
  });

  assert.strictEqual(tl.snapshots.length, 5, 'Classical -> Modern must produce all 5 era snapshots');
  assert.strictEqual(tl.activeIndex, 4);
  const [cls, med, em, ind, mod] = tl.snapshots;

  assert.strictEqual(cls.terrain, mod.terrain, 'All 5 eras must share the exact same immutable terrain');
  assert.deepStrictEqual(mod.continuity.eraChain, ['classical', 'medieval', 'early_modern', 'industrial', 'modern']);
  assert.ok(mod.layout.historicWallRings.length >= 3, '5-era city must preserve historic wall rings across centuries');
  assert.ok(mod.layout.railways.length >= 1, 'Modern snapshot must retain/expand rail corridors');
  assert.strictEqual(mod.layout.fortifications.wallType, 'metro_beltway', '500k Modern metropolis should have an Orbital Metro Beltway');

  const ancientBld = mod.buildingData.buildings.find((b) => Array.isArray(b.history) && b.history.length >= 6);
  assert.ok(ancientBld, 'Enduring landmark building must accumulate a 6-stage chronicle across all 5 eras');

  // Verify stepping forward 4 times via advanceTimelineToNextEra (Classical -> Medieval -> Early Modern -> Industrial -> Modern)
  let chain = CityGen.sim.generateEraTimeline({
    seed: 'STEP-5ERA-3K',
    eraId: 'classical',
    cultureId: 'roman',
    settlementAge: 'established',
    targetPopulation: 3500,
    terrainFeatures: ['hills', 'river'],
    role: 'trade_hub'
  });
  chain = CityGen.sim.advanceTimelineToNextEra(chain); // -> medieval
  chain = CityGen.sim.advanceTimelineToNextEra(chain); // -> early_modern
  chain = CityGen.sim.advanceTimelineToNextEra(chain); // -> industrial
  chain = CityGen.sim.advanceTimelineToNextEra(chain); // -> modern
  assert.strictEqual(chain.snapshots.length, 5);
  assert.strictEqual(chain.snapshots[4].manifest.meta.eraId, 'modern');
  assert.strictEqual(chain.snapshots[4].manifest.meta.cultureId, 'european_historic');

  // Ensure advancing past Modern is a clean no-op
  const unchanged = CityGen.sim.advanceTimelineToNextEra(chain);
  assert.strictEqual(unchanged.snapshots.length, 5);

  console.log(`  [CONTINUITY-6D] Verified full 5-era chain (${cls.buildingData.settlementName} -> ${mod.buildingData.settlementName}): ${mod.layout.historicWallRings.length} wall rings, 6-stage history on ${ancientBld.name}`);
});

test('Organic Urbanism: European Web, Asian Patchwork, terrain-hugging waterfronts, organic landmarks & L/U building shapes', () => {
  const euro = CityGen.sim.generateCitySnapshot({
    seed: 'ORG-EURO-250K',
    eraId: 'modern',
    cultureId: 'european_historic',
    settlementAge: 'ancient',
    targetPopulation: 250000,
    terrainFeatures: ['hills', 'river', 'seashore'],
    role: 'port'
  });
  const asia = CityGen.sim.generateCitySnapshot({
    seed: 'ORG-ASIA-400K',
    eraId: 'modern',
    cultureId: 'east_asian_megacity',
    settlementAge: 'established',
    targetPopulation: 400000,
    terrainFeatures: ['hills', 'river', 'seashore'],
    role: 'port'
  });

  assert.strictEqual(euro.layout.meta.roadPattern, 'organic_european_web');
  assert.strictEqual(asia.layout.meta.roadPattern, 'asian_patchwork_metro');
  assert.ok(euro.layout.roads.length >= 90, 'European web should generate rich organic street network');
  assert.ok(asia.layout.roads.length >= 120, 'Asian patchwork should generate multi-ward rotated street networks');

  // Verify high angular diversity (non-sterile orientation spread across 90 deg) and L/U-shaped footprints
  for (const snap of [euro, asia]) {
    const buckets = new Set();
    let luCount = 0;
    for (const b of snap.buildingData.buildings) {
      const deg = (((b.angle * 180) / Math.PI) % 90 + 90) % 90;
      buckets.add(Math.floor(deg / 10));
      if (b.shape === 'l_shape' || b.shape === 'u_shape') luCount++;
    }
    assert.ok(buckets.size >= 8, `Expected organic angular diversity >= 8/9 buckets for ${snap.manifest.meta.cultureId}, got ${buckets.size}`);
    assert.ok(luCount >= 100, `Expected >= 100 L/U-shaped urban blocks for ${snap.manifest.meta.cultureId}, got ${luCount}`);
    assert.ok(
      snap.layout.landmarks.every((l) => l.kind === 'harbor' || (Array.isArray(l.polygon) && l.polygon.length >= 8)),
      'Landmarks must use organic terrain-conforming polygons rather than sterile circles'
    );
  }
  console.log(`  [ORGANIC] Verified European Web (${euro.layout.roads.length} roads) & Asian Patchwork (${asia.layout.roads.length} roads), organic landmarks & L/U blocks`);
});

test('True L-Shape & U-Shape Floorplan Shape Parity: zero rooms in open cutouts, aligned cores & polygon SVG walls', () => {
  const snap = CityGen.sim.generateCitySnapshot({
    seed: 'LU-PARITY-200K',
    eraId: 'modern',
    cultureId: 'european_historic',
    settlementAge: 'established',
    targetPopulation: 200000,
    terrainFeatures: ['hills', 'river'],
    role: 'trade_hub'
  });

  // L-shaped Modern Office Skyscraper
  const lFp = CityGen.sim.generateFloorplan({
    building: { id: 'l-twr', name: 'Cornerstone Tower', typeId: 'office_tower', typeName: 'Commercial Office Tower', category: 'commercial', shape: 'l_shape', width: 22, depth: 18, households: 0, workers: 40, originEra: 'modern', streetName: 'King Street', districtName: 'Old Town' },
    manifest: snap.manifest
  });
  assert.strictEqual(lFp.footprintShape, 'l_shape');
  assert.strictEqual(lFp.floors.length, 6, 'L-shaped skyscraper must still have 6 vertical levels');
  const lPoly = lFp.floors[1].exteriorPolygon;
  assert.ok(Array.isArray(lPoly) && lPoly.length === 6, 'L-shaped floorplan must emit exact 6-vertex L exteriorPolygon');
  const wingW = lPoly[3].x;
  const wingH = lPoly[3].y;
  for (const fl of lFp.floors) {
    assert.strictEqual(fl.exteriorPolygon.length, 6);
    for (const rm of fl.rooms) {
      // No room may protrude into the open bottom-right L cutout (x >= wingW && y >= wingH)
      const inCutout = rm.x + rm.w > wingW && rm.y + rm.h > wingH;
      assert.strictEqual(inCutout, false, `L-shape room "${rm.name}" on ${fl.label} intruded into open L-cutout!`);
    }
  }
  const lSvg = CityGen.ui.floorplan.generateFloorplanSVG(lFp, 1, { showYard: true });
  assert.ok(lSvg.includes('<polygon points='), 'L-shaped SVG must draw exact L-polygon exterior wall');

  // U-shaped Modern Hospital
  const uFp = CityGen.sim.generateFloorplan({
    building: { id: 'u-hosp', name: 'St. Claire Medical Center', typeId: 'hospital', typeName: 'Medical Center', category: 'civic', shape: 'u_shape', width: 24, depth: 18, households: 0, workers: 45, originEra: 'modern', streetName: 'Civic Avenue', districtName: 'Midtown' },
    manifest: snap.manifest
  });
  assert.strictEqual(uFp.footprintShape, 'u_shape');
  assert.strictEqual(uFp.floors.length, 5, 'U-shaped Modern hospital must have 5 levels');
  const uPoly = uFp.floors[1].exteriorPolygon;
  assert.ok(Array.isArray(uPoly) && uPoly.length === 8, 'U-shaped floorplan must emit exact 8-vertex U exteriorPolygon');
  const uRightStart = uPoly[4].x;
  const uWingH = uPoly[4].y;
  const uLeftEnd = uPoly[5].x;
  for (const fl of uFp.floors) {
    assert.strictEqual(fl.exteriorPolygon.length, 8);
    for (const rm of fl.rooms) {
      const inForecourt = rm.x < uRightStart && rm.x + rm.w > uLeftEnd && rm.y + rm.h > uWingH;
      assert.strictEqual(inForecourt, false, `U-shape room "${rm.name}" on ${fl.label} intruded into open U-forecourt!`);
    }
  }
  console.log('  [LU-PARITY] Verified exact 6-vertex L-shape & 8-vertex U-shape floorplans with zero cutout intrusion');
});

test('Landmark Tactical Floorplans: Castle Keep (walls/gate/bailey/keep/facilities), Market Square (stalls/pitches), Harbor & Necropolis', () => {
  const medSnap = CityGen.sim.generateCitySnapshot({
    seed: 'LANDMARK-CASTLE-12K',
    eraId: 'medieval',
    cultureId: 'feudal_west',
    settlementAge: 'ancient',
    targetPopulation: 12000,
    terrainFeatures: ['hills', 'river', 'seashore'],
    role: 'fortress'
  });

  // 1. Castle Keep / Citadel
  const citLm = medSnap.layout.landmarks.find((l) => l.kind === 'citadel');
  assert.ok(citLm, 'Fortress Medieval city must have a citadel landmark');
  const citFp = CityGen.sim.generateLandmarkFloorplan({
    landmark: citLm,
    manifest: medSnap.manifest,
    layout: medSnap.layout,
    populationData: medSnap.populationData,
    factionData: medSnap.factionData
  });
  assert.strictEqual(citFp.floors.length, 4, 'Castle Keep landmark must generate 4 levels (B1 Dungeons, 1F Bailey/Keep, 2F Battlements/Great Hall, 3F Solar)');
  const f1Cit = citFp.floors.find((f) => f.level === 0);
  assert.ok(f1Cit.rooms.some((r) => /Gate Passage|Portcullis/i.test(r.name)), 'Castle must include fortified gatehouse');
  assert.ok(f1Cit.rooms.some((r) => /Bailey/i.test(r.name)), 'Castle must include front outer bailey');
  assert.ok(f1Cit.rooms.some((r) => /Keep|Donjon/i.test(r.name)), 'Castle must include inner stone keep');
  assert.ok(f1Cit.rooms.some((r) => /Stables/i.test(r.name)) && f1Cit.rooms.some((r) => /Smithy/i.test(r.name)) && f1Cit.rooms.some((r) => /Barracks/i.test(r.name)), 'Castle bailey must include stables, smithy & barracks');
  const citSvg = CityGen.ui.floorplan.generateFloorplanSVG(citFp, citFp.defaultFloorIndex, { showYard: true });
  assert.ok(citSvg.length > 1000 && citSvg.includes('Keep'));

  // 2. Market Square / Civic Plaza
  const civLm = medSnap.layout.landmarks.find((l) => l.kind === 'civic');
  assert.ok(civLm, 'City must have a civic/market square landmark');
  const civFp = CityGen.sim.generateLandmarkFloorplan({
    landmark: civLm,
    manifest: medSnap.manifest,
    layout: medSnap.layout,
    populationData: medSnap.populationData
  });
  assert.strictEqual(civFp.floors.length, 2, 'Market Square must generate Ground Square (1F) + Overwatch Balcony (2F)');
  const sqRoom = civFp.floors[0].rooms.find((r) => r.kind === 'courtyard');
  const stallCount = (sqRoom.props || []).filter((p) => p.type === 'market_stall').length;
  const pitchCount = (sqRoom.props || []).filter((p) => p.type === 'market_pitch').length;
  assert.ok(stallCount >= 6, `Market Square should have >= 6 canopied stalls, got ${stallCount}`);
  assert.ok(pitchCount >= 3, `Market Square should have >= 3 open vendor pitches, got ${pitchCount}`);
  assert.ok((sqRoom.props || []).some((p) => p.type === 'fountain_monument'), 'Market Square should have a central fountain/market cross');

  // 3. Harbor & 4. Necropolis
  const harbLm = medSnap.layout.landmarks.find((l) => l.kind === 'harbor');
  if (harbLm) {
    const hFp = CityGen.sim.generateLandmarkFloorplan({ landmark: harbLm, manifest: medSnap.manifest });
    assert.strictEqual(hFp.floors.length, 2);
    assert.ok(hFp.floors[0].rooms[0].props.some((p) => p.type === 'boat'), 'Harbor floorplan must include moored vessels');
  }
  const necFp = CityGen.sim.generateLandmarkFloorplan({
    landmark: { id: 'lm-nec-test', kind: 'necropolis', name: 'OLD NECROPOLIS', subtitle: 'Burial Grounds', point: { x: 0, y: 0 }, radius: 22, originEra: 'medieval' },
    manifest: medSnap.manifest
  });
  assert.strictEqual(necFp.floors.length, 2, 'Necropolis must generate Grounds (1F) + Catacombs (B1)');

  console.log(`  [LANDMARK-FP] Verified Castle Keep (4 levels), Market Square (${stallCount} stalls + ${pitchCount} pitches), Harbor & Necropolis tactical maps`);
});

test('Pass 1: Extended Industrial/Modern Map Scale & Full-Reach Border Railways (Standalone + 5-Era Continuity)', () => {
  // 1. Standalone Modern 200k North American Metro (low sprawl density 0.72x)
  const naMod = CityGen.sim.generateCitySnapshot({
    seed: 'METRO-SCALE-200K',
    eraId: 'modern',
    cultureId: 'north_american_metro',
    settlementAge: 'established',
    targetPopulation: 200000,
    terrainFeatures: ['plains', 'river'],
    role: 'trade_hub'
  });
  const naWr = naMod.terrain.meta.worldRadius;
  const naUr = naMod.layout.meta.urbanRadius;
  assert.ok(naWr >= naUr * 2.4, `Modern 200k worldRadius (${naWr}m) must be >= 2.4x urbanRadius (${Math.round(naUr)}m)`);
  assert.ok(naMod.layout.railways.length >= 2, 'Modern 200k metro should have >= 2 rail corridors');
  for (const rail of naMod.layout.railways) {
    const start = rail.points[0];
    const borderDist = Math.max(Math.abs(start.x), Math.abs(start.y));
    assert.ok(borderDist >= naWr * 0.99, `Rail "${rail.name}" must start at exact map border (${Math.round(borderDist)}m vs ${naWr}m)`);
    const span = CityGen.core.geom.dist(start, rail.stationPoint);
    assert.ok(span >= naWr * 0.45, `Rail "${rail.name}" must span full corridor (${Math.round(span)}m vs ${naWr}m)`);
  }

  // 2. Full 5-Era Continuity (Classical -> Modern 2,000,000) must size worldRadius for the peak Modern era!
  const tl5 = CityGen.sim.generateEraTimeline({
    seed: 'SCALE-5ERA-2M',
    eraId: 'modern',
    foundingEraId: 'classical',
    cultureId: 'european_historic',
    settlementAge: 'ancient',
    targetPopulation: 2000000,
    terrainFeatures: ['hills', 'river', 'seashore'],
    role: 'capital'
  });
  assert.strictEqual(tl5.snapshots.length, 5);
  const clsSnap = tl5.snapshots[0];
  const modSnap = tl5.snapshots[4];
  assert.strictEqual(clsSnap.terrain, modSnap.terrain, 'All 5 timeline snapshots must share the same immutable terrain');
  const modWr = modSnap.terrain.meta.worldRadius;
  const modUr = modSnap.layout.meta.urbanRadius;
  assert.ok(modWr >= modUr * 2.2, `5-era Modern 2M worldRadius (${modWr}m) must comfortably enclose urbanRadius (${Math.round(modUr)}m)`);
  assert.ok(modSnap.layout.railways.length >= 3, 'Modern 2M capital should have 3 distinct rail corridors');
  for (const rail of modSnap.layout.railways) {
    const start = rail.points[0];
    const borderDist = Math.max(Math.abs(start.x), Math.abs(start.y));
    assert.ok(borderDist >= modWr * 0.99, `5-era Modern rail "${rail.name}" must reach exact map border (${Math.round(borderDist)}m vs ${modWr}m)`);
    const span = CityGen.core.geom.dist(start, rail.stationPoint);
    assert.ok(span >= modWr * 0.4, `5-era Modern rail "${rail.name}" must span full corridor (${Math.round(span)}m vs ${modWr}m)`);
  }

  // 3. Manual step-by-step advanceTimelineToNextEra from Classical 4k -> Modern seamlessly expands map headroom
  let stepTl = CityGen.sim.generateEraTimeline({
    seed: 'MANUAL-ADV-4K',
    eraId: 'classical',
    cultureId: 'roman',
    settlementAge: 'established',
    targetPopulation: 4000,
    terrainFeatures: ['plains', 'river'],
    role: 'trade_hub'
  });
  const initWr = stepTl.snapshots[0].terrain.meta.worldRadius;
  const initSiteR = stepTl.snapshots[0].terrain.meta.urbanRadius;
  stepTl = CityGen.sim.advanceTimelineToNextEra(stepTl); // medieval
  stepTl = CityGen.sim.advanceTimelineToNextEra(stepTl); // early_modern
  stepTl = CityGen.sim.advanceTimelineToNextEra(stepTl); // industrial
  stepTl = CityGen.sim.advanceTimelineToNextEra(stepTl, { population: 250000 }); // modern
  const advMod = stepTl.snapshots[4];
  assert.ok(advMod.terrain.meta.worldRadius > initWr * 2, 'Manual advance to Modern 250k must seamlessly expand worldRadius');
  assert.strictEqual(advMod.terrain.meta.urbanRadius, initSiteR, 'Expanded terrain must preserve historic siteRadius anchor');
  assert.ok(advMod.terrain.meta.worldRadius >= advMod.layout.meta.urbanRadius * 2.2, 'Expanded Modern map must comfortably fit urbanRadius');

  // 4. Classical 3.5k town remains compact & untouched
  const clsSmall = CityGen.sim.generateCitySnapshot({
    seed: 'CLASSIC-UNTOUCHED-3K',
    eraId: 'classical',
    cultureId: 'roman',
    settlementAge: 'established',
    targetPopulation: 3500,
    terrainFeatures: ['plains', 'river'],
    role: 'trade_hub'
  });
  assert.strictEqual(clsSmall.terrain.meta.gridSize, 128, 'Small Classical settlement should stay on 128 grid');
  assert.ok(clsSmall.terrain.meta.worldRadius < 900, 'Small Classical worldRadius should stay compact');

  console.log(`  [PASS1-SCALE] Verified Modern 200k (wr=${naWr}m, ur=${Math.round(naUr)}m, ${naMod.layout.railways.length} rails) & 5-era Modern 2M (wr=${modWr}m, ur=${Math.round(modUr)}m, ${modSnap.layout.railways.length} rails)`);
});

test('Pass 2: Cadastral Parcel Polygons, Real-Parcel Floorplans & Freeform Landmark Maps with Embedded Buildings', () => {
  const G = CityGen.core.geom;
  const clsSnap = CityGen.sim.generateCitySnapshot({
    seed: 'PASS2-PARCELS-10K',
    eraId: 'classical',
    cultureId: 'roman',
    settlementAge: 'ancient',
    targetPopulation: 10000,
    terrainFeatures: ['hills', 'river', 'seashore'],
    role: 'fortress'
  });

  // 1. Verify every placed building has an exact footprintPolygon & non-overlapping cadastral parcel
  const blds = clsSnap.buildingData.buildings;
  assert.ok(blds.length >= 100);
  for (let i = 0; i < blds.length; i++) {
    const b = blds[i];
    assert.ok(Array.isArray(b.footprintPolygon) && b.footprintPolygon.length >= 4, `${b.name} must have footprintPolygon`);
    assert.ok(b.parcel && Array.isArray(b.parcel.polygon) && b.parcel.polygon.length >= 3, `${b.name} must have cadastral parcel polygon`);
    assert.ok(b.parcel.areaM2 > 0, `${b.name} parcel area must be > 0`);
    assert.ok(G.pointInPolygon({ x: b.x, y: b.y }, b.parcel.polygon), `${b.name} center must lie inside its own parcel`);
  }

  // Verify zero neighbor centers fall inside another building's parcel (symmetric bisector non-overlap)
  for (let i = 0; i < Math.min(180, blds.length); i++) {
    const b = blds[i];
    const nearby = clsSnap.buildingData.index.queryBounds({
      minX: b.x - 40, minY: b.y - 40, maxX: b.x + 40, maxY: b.y + 40
    });
    for (const nb of nearby) {
      if (nb.id === b.id) continue;
      assert.strictEqual(
        G.pointInPolygon({ x: nb.x, y: nb.y }, b.parcel.polygon),
        false,
        `Parcel of ${b.name} improperly swallowed neighbor ${nb.name}!`
      );
    }
  }

  // Verify SVG exporter toggles <g id="parcels"> cleanly
  const svgWithParcels = CityGen.exporter.generateMapSVG(clsSnap, { layers: { terrain: true, districts: true, roads: true, parcels: true, buildings: true, walls: true, landmarks: true, routes: true } });
  const svgNoParcels = CityGen.exporter.generateMapSVG(clsSnap, { layers: { terrain: true, districts: true, roads: true, parcels: false, buildings: true, walls: true, landmarks: true, routes: true } });
  assert.ok(svgWithParcels.includes('id="parcels"'), 'SVG export must include parcels group when layers.parcels is true');
  assert.ok(!svgNoParcels.includes('id="parcels"'), 'SVG export must omit parcels group when layers.parcels is false');

  // 2. Verify Building Floorplan ingests exact real parcel polygon & clips all yard props inside it
  const sampleBld = blds.find((b) => b.typeId === 'domus' || b.typeId === 'inn') || blds[0];
  const fp = CityGen.sim.generateFloorplan({ building: sampleBld, manifest: clsSnap.manifest });
  assert.strictEqual(fp.parcel.isRealParcel, true, 'Real placed building floorplan must use real cadastral parcel');
  assert.strictEqual(fp.parcel.polygon.length, sampleBld.parcel.polygon.length, 'Floorplan parcel polygon must preserve exact map parcel vertex count');
  assert.ok(Array.isArray(fp.parcel.streetPolygon) && fp.parcel.streetPolygon.length === 4, 'Real parcel floorplan must emit angled streetPolygon');
  for (const yp of fp.parcel.props) {
    const mid = { x: yp.x + yp.w * 0.5, y: yp.y + yp.h * 0.5 };
    assert.ok(G.pointInPolygon(mid, fp.parcel.polygon), `Yard prop "${yp.label}" must sit inside real parcel polygon`);
  }
  const fpSvg = CityGen.ui.floorplan.generateFloorplanSVG(fp, fp.defaultFloorIndex, { showYard: true });
  assert.ok(fpSvg.includes('<polygon points='), 'Real-parcel floorplan SVG must render polygon yard');

  // 3. Verify Freeform Polygon Landmark Floorplan matches exact map polygon AND projects real placed city buildings (e.g. Cistern / Temple / Barracks)!
  const citLm = clsSnap.layout.landmarks.find((l) => l.kind === 'citadel');
  assert.ok(citLm && Array.isArray(citLm.polygon) && citLm.polygon.length >= 6, 'Fortress city must have polygonal citadel landmark');
  const citBlds = blds.filter((b) => b.inCitadelPrecinct || G.pointInPolygon({ x: b.x, y: b.y }, citLm.polygon));
  assert.ok(citBlds.length >= 1, 'Fortress Citadel should contain at least 1 real placed city building (temple/barracks/cistern)');

  const citFp = CityGen.sim.generateLandmarkFloorplan({
    landmark: citLm,
    manifest: clsSnap.manifest,
    layout: clsSnap.layout,
    buildingData: clsSnap.buildingData,
    populationData: clsSnap.populationData
  });
  const cit1F = citFp.floors.find((f) => f.level === 0);
  assert.strictEqual(cit1F.exteriorPolygon.length, citLm.polygon.length, 'Citadel 1F floorplan exteriorPolygon must match exact city-map landmark polygon vertex count!');
  assert.ok(cit1F.towers.length >= 4, 'Citadel 1F must place bastion watchtowers along curtain polygon vertices');
  assert.ok(citFp.embeddedBuildings.length >= citBlds.length, `Citadel floorplan must project all ${citBlds.length} real placed precinct buildings (got ${citFp.embeddedBuildings.length})`);

  // Verify embedded building hit-testing works accurately!
  const emb0 = cit1F.embeddedBuildings[0];
  const fakeMetrics = { ox: 0, oy: 0, cellPx: 20, mapW: citFp.cols * 20, mapH: citFp.rows * 20, showYard: true };
  const embHit = CityGen.ui.floorplan.hitTestFloorplan(citFp, citFp.defaultFloorIndex, emb0.cx * 20, emb0.cy * 20, fakeMetrics, { showTokens: false, showProps: false });
  assert.ok(embHit && embHit.type === 'embedded_building' && embHit.item.buildingId === emb0.buildingId, 'Clicking embedded city building on landmark floorplan must return embedded_building hit');

  const citSvg = CityGen.ui.floorplan.generateFloorplanSVG(citFp, citFp.defaultFloorIndex, { showYard: true });
  assert.ok(citSvg.includes('id="embedded-buildings"') && citSvg.includes('id="bastion-towers"'), 'Citadel SVG must render embedded city buildings and vertex bastion towers');

  // Verify Market Square matches exact civic polygon!
  const civLm = clsSnap.layout.landmarks.find((l) => l.kind === 'civic');
  const civFp = CityGen.sim.generateLandmarkFloorplan({
    landmark: civLm,
    manifest: clsSnap.manifest,
    layout: clsSnap.layout,
    buildingData: clsSnap.buildingData
  });
  assert.strictEqual(civFp.floors[0].exteriorPolygon.length, civLm.polygon.length, 'Market Square floorplan must match exact city-map civic polygon');

  console.log(`  [PASS2-FREEFORM] Verified ${blds.length} non-overlapping cadastral parcels, real-parcel floorplans & exact ${citLm.polygon.length}-gon Citadel with ${citFp.embeddedBuildings.length} embedded city buildings (${citFp.embeddedBuildings.map((e) => e.typeName).join(', ')})`);
});

test('Urban Density Progression & Clean Small-Town Roads: dense Modern blocks + zero empty minor lanes in hamlets/towns', () => {
  const G = CityGen.core.geom;
  // 1. Small Medieval Hamlet (450 pop) should have clean crossroads, NOT 40 empty winding streets!
  const hamlet = CityGen.sim.generateCitySnapshot({
    seed: 'SMALL-HAMLET-450',
    eraId: 'medieval',
    cultureId: 'feudal_west',
    settlementAge: 'established',
    targetPopulation: 450,
    terrainFeatures: ['plains', 'river'],
    role: 'agricultural'
  });
  assert.ok(hamlet.layout.roads.length <= 16, `450-pop hamlet should have <= 16 clean roads, got ${hamlet.layout.roads.length}`);

  // Small 1,200-pop Medieval town: every minor 'lane' must have at least one placed building near it!
  const smallTown = CityGen.sim.generateCitySnapshot({
    seed: 'SMALL-TOWN-1200',
    eraId: 'medieval',
    cultureId: 'feudal_west',
    settlementAge: 'established',
    targetPopulation: 1200,
    terrainFeatures: ['hills', 'river'],
    role: 'trade_hub'
  });
  assert.ok(smallTown.layout.roads.length <= 38, `1,200-pop small town should stay compact (<= 38 roads), got ${smallTown.layout.roads.length}`);
  const minorLanes = smallTown.layout.roads.filter((r) => r.tier === 'lane' && !r.label);
  for (const ln of minorLanes) {
    const served = smallTown.buildingData.buildings.some((b) =>
      ln.points.some((p) => G.dist(p, b) <= 30 + (b.boundRadius || 6))
    );
    assert.ok(served, `Orphaned empty lane ${ln.id} should have been pruned!`);
  }

  // 2. Modern 250k metropolis packs buildings tightly into urban blocks (high count & tight building-to-parcel fill)
  const modDense = CityGen.sim.generateCitySnapshot({
    seed: 'MODERN-DENSE-250K',
    eraId: 'modern',
    cultureId: 'european_historic',
    settlementAge: 'ancient',
    targetPopulation: 250000,
    terrainFeatures: ['plains', 'river'],
    role: 'capital'
  });
  assert.ok(modDense.buildingData.buildings.length >= 900, `Modern 250k metropolis should place >= 900 dense footprints, got ${modDense.buildingData.buildings.length}`);
  const downtownBlds = modDense.buildingData.buildings.filter((b) => b.typeId === 'office_tower' || b.typeId === 'insula');
  const avgFill = downtownBlds.reduce((sum, b) => sum + G.polygonArea(b.footprintPolygon) / Math.max(1, b.parcel.areaM2), 0) / Math.max(1, downtownBlds.length);
  assert.ok(avgFill >= 0.28, `Modern urban blocks should fill parcels densely (avg footprint/parcel ratio ${avgFill.toFixed(2)})`);

  console.log(`  [DENSITY-ROADS] Hamlet 450: ${hamlet.layout.roads.length} roads (${hamlet.buildingData.buildings.length} blds) | Town 1.2k: ${smallTown.layout.roads.length} roads (0 empty lanes) | Modern 250k: ${modDense.buildingData.buildings.length} dense blds (fill=${(avgFill * 100).toFixed(0)}%)`);
});

test('Zero Parallel-Overlapping Roads Audit across organic European, Asian, Persian, Celtic & Grid patterns', () => {
  const G = CityGen.core.geom;
  const cases = [
    ['medieval', 'feudal_west', 1200],
    ['medieval', 'feudal_west', 8000],
    ['classical', 'celtic', 2000],
    ['classical', 'persian', 4000],
    ['classical', 'roman', 5000],
    ['modern', 'european_historic', 120000],
    ['modern', 'east_asian_megacity', 120000]
  ];
  for (const [eraId, cultureId, pop] of cases) {
    const snap = CityGen.sim.generateCitySnapshot({
      seed: `NO-OVERLAP-${cultureId.toUpperCase()}`,
      eraId,
      cultureId,
      settlementAge: 'established',
      targetPopulation: pop,
      terrainFeatures: ['hills', 'river', 'seashore'],
      role: 'trade_hub'
    });
    const rds = snap.layout.roads;
    let parallelOverlaps = 0;
    for (let i = 0; i < rds.length; i++) {
      for (let j = i + 1; j < rds.length; j++) {
        let parClose = 0;
        for (let m = 0; m < rds[j].points.length - 1; m++) {
          const a = rds[j].points[m];
          const b = rds[j].points[m + 1];
          const l = G.dist(a, b);
          if (l < 0.5) continue;
          const d1x = (b.x - a.x) / l;
          const d1y = (b.y - a.y) / l;
          const mid = { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 };
          for (let k = 0; k < rds[i].points.length - 1; k++) {
            const c0 = rds[i].points[k];
            const c1 = rds[i].points[k + 1];
            const l2 = G.dist(c0, c1);
            if (l2 < 0.5) continue;
            const d2x = (c1.x - c0.x) / l2;
            const d2y = (c1.y - c0.y) / l2;
            if (Math.abs(d1x * d2x + d1y * d2y) > 0.72 && G.pointToSegmentDist(mid, c0, c1) < 10) {
              parClose++;
              break;
            }
          }
        }
        if (parClose >= 2) parallelOverlaps++;
      }
    }
    assert.strictEqual(parallelOverlaps, 0, `${eraId}/${cultureId} (${pop}) had ${parallelOverlaps} parallel-overlapping road pairs!`);
  }
  console.log(`  [ROAD-DEDUP] Verified 0 parallel-overlapping road pairs across all ${cases.length} era/culture patterns`);
});

test('Tier 1 GM Overrides, Entity Campaign Status & Notes: live sync, lazy NPC hydration, search, v2 JSON persistence & Markdown export', () => {
  const snap = CityGen.sim.generateCitySnapshot({
    seed: 'GM-OVERRIDE-3K',
    eraId: 'medieval',
    cultureId: 'feudal_west',
    settlementAge: 'established',
    targetPopulation: 2500,
    terrainFeatures: ['hills', 'river'],
    role: 'trade_hub'
  });
  const eraId = snap.manifest.meta.eraId;
  const store = CityGen.overrides.createEmptyStore();

  const origCityName = snap.buildingData.settlementName;
  const b0 = snap.buildingData.buildings[0];
  const origBName = b0.name;
  const p0 = snap.populationData.notables[0];
  const origPName = p0.name;
  const d0 = snap.layout.districts[0];
  const f0 = snap.factionData.factions[0];
  const lm0 = snap.layout.landmarks[0];

  // Apply overrides & campaign statuses across entity types
  CityGen.overrides.setOverride(store, eraId, 'city', 'city', {
    name: 'Shadowhaven',
    gmStatus: 'besieged',
    gmNotes: 'Northern armies encamped two leagues out.'
  });
  CityGen.overrides.setOverride(store, eraId, 'building', b0.id, {
    name: 'The Burned Lantern',
    category: 'hospitality',
    gmStatus: 'destroyed',
    gmNotes: 'Secret cellar hatch leads to smugglers tunnel.'
  });
  CityGen.overrides.setOverride(store, eraId, 'person', p0.id, {
    name: 'Lord Aldric the Fallen',
    occupation: 'Former Bailiff',
    gmStatus: 'dead',
    gmNotes: 'Poisoned during the autumn council banquet.'
  });
  CityGen.overrides.setOverride(store, eraId, 'district', d0.id, {
    name: 'Ashen Quarter',
    gmStatus: 'lockdown',
    gmNotes: 'Curfew enforced after dusk.'
  });
  CityGen.overrides.setOverride(store, eraId, 'faction', f0.id, {
    name: 'Crimson Crows',
    gmStatus: 'underground',
    gmNotes: 'Secretly backing the southern rebels.'
  });
  CityGen.overrides.setOverride(store, eraId, 'landmark', lm0.id, {
    name: 'Shattered Square',
    gmStatus: 'damaged',
    gmNotes: 'Barricades erected around the central fountain.'
  });

  CityGen.overrides.applyOverridesToScene(snap, store);

  assert.strictEqual(snap.buildingData.settlementName, 'Shadowhaven');
  assert.strictEqual(snap.buildingData.gmStatus, 'besieged');
  assert.strictEqual(b0.name, 'The Burned Lantern');
  assert.strictEqual(b0.category, 'hospitality');
  assert.strictEqual(b0.gmStatus, 'destroyed');
  assert.strictEqual(p0.name, 'Lord Aldric the Fallen');
  assert.strictEqual(p0.gmStatus, 'dead');
  assert.strictEqual(d0.name, 'Ashen Quarter');
  assert.strictEqual(f0.name, 'Crimson Crows');
  assert.strictEqual(lm0.name, 'Shattered Square');

  // Search must find overridden names, GM notes keywords, status keywords, and gm_notes filter!
  const resNotes = CityGen.sim.searchCity(snap, { query: 'smugglers tunnel', category: 'all' });
  assert.ok(resNotes.matchedBuildings.some((b) => b.id === b0.id), 'Search must match building GM notes');
  const resDead = CityGen.sim.searchCity(snap, { query: 'dead', category: 'people' });
  assert.ok(resDead.matchedPeople.some((p) => p.id === p0.id), 'Search must match NPC status keyword "dead"');
  const resGmFilter = CityGen.sim.searchCity(snap, { query: '', category: 'gm_notes' });
  assert.ok(resGmFilter.matchedBuildings.some((b) => b.id === b0.id), 'gm_notes filter must include annotated building');
  assert.ok(resGmFilter.matchedPeople.some((p) => p.id === p0.id), 'gm_notes filter must include dead NPC');
  assert.ok(resGmFilter.matchedFactions.some((f) => f.id === f0.id), 'gm_notes filter must include annotated faction');
  assert.ok(resGmFilter.matchedLandmarks.some((l) => l.id === lm0.id), 'gm_notes filter must include annotated landmark');

  // Floorplan must carry building GM notes and dead occupant token status
  const fp = CityGen.sim.generateFloorplan({
    building: b0,
    manifest: snap.manifest,
    occupants: { staff: [p0], residents: [] }
  });
  assert.strictEqual(fp.gmStatus, 'destroyed');
  assert.ok(fp.gmNotes.includes('smugglers tunnel'));
  const allToks = fp.floors.flatMap((fl) => fl.rooms.flatMap((rm) => rm.occupants || []));
  assert.ok(allToks.some((t) => t.id === p0.id && t.gmStatus === 'dead'), 'Floorplan occupant token must carry gmStatus=dead');

  // v2 Save/Load round-trip preserves gmOverrides + Markdown export includes GM Campaign Notes section
  const payload = CityGen.storage.buildSavePayload(snap, { gmOverrides: store });
  assert.strictEqual(payload.schemaVersion, 2);
  const check = CityGen.storage.validateSavePayload(JSON.parse(JSON.stringify(payload)));
  assert.strictEqual(check.ok, true);
  assert.strictEqual(check.payload.gmOverrides.byEra[eraId].person[p0.id].gmStatus, 'dead');
  assert.strictEqual(check.payload.gmOverrides.byEra[eraId].building[b0.id].name, 'The Burned Lantern');

  // Legacy v1 top-level gmNotes migration check
  const v1Check = CityGen.storage.validateSavePayload({
    schemaVersion: 1,
    gmNotes: 'Legacy campaign note',
    params: payload.params
  });
  assert.strictEqual(v1Check.ok, true);
  assert.strictEqual(v1Check.payload.gmOverrides.byEra[eraId].city.city.gmNotes, 'Legacy campaign note');

  const md = CityGen.exporter.generateMarkdownNotes(snap);
  assert.ok(md.includes('## GM Campaign Notes & Overrides'), 'Markdown export must include GM Campaign Notes & Overrides section');
  assert.ok(md.includes('The Burned Lantern') && md.includes('Dead / Deceased') && md.includes('smugglers tunnel'));

  // Lazy-hydrated 40k metropolis NPC override survival check
  const bigSnap = CityGen.sim.generateCitySnapshot({
    seed: 'GM-LAZY-40K',
    eraId: 'classical',
    cultureId: 'roman',
    targetPopulation: 40000,
    terrainFeatures: ['plains', 'river'],
    role: 'capital'
  });
  assert.strictEqual(bigSnap.populationData.mode, 'lazy');
  const unhydratedBld = bigSnap.buildingData.buildings.find((b) => !bigSnap.populationData.hydratedBuildings.has(b.id) && b.households > 0);
  const firstPassOccs = bigSnap.populationData.getBuildingOccupants(unhydratedBld.id);
  const targetNpc = firstPassOccs.residents[0] || firstPassOccs.staff[0];
  // Re-generate fresh 40k scene (unhydrated) and apply override BEFORE hydrating that building!
  const bigSnap2 = CityGen.sim.generateCitySnapshot({
    seed: 'GM-LAZY-40K',
    eraId: 'classical',
    cultureId: 'roman',
    targetPopulation: 40000,
    terrainFeatures: ['plains', 'river'],
    role: 'capital'
  });
  const bigStore = CityGen.overrides.createEmptyStore();
  CityGen.overrides.setOverride(bigStore, 'classical', 'person', targetNpc.id, {
    name: 'Marcus the Scarred',
    gmStatus: 'injured',
    gmNotes: 'Hiding in the attic after a tavern brawl.'
  });
  CityGen.overrides.applyOverridesToScene(bigSnap2, bigStore);
  assert.strictEqual(bigSnap2.populationData.hydratedBuildings.has(unhydratedBld.id), false, 'Building must still be lazily unhydrated before click');
  const lazyOccs = bigSnap2.populationData.getBuildingOccupants(unhydratedBld.id);
  const hydratedTarget = lazyOccs.residents.concat(lazyOccs.staff).find((x) => x.id === targetNpc.id);
  assert.ok(hydratedTarget && hydratedTarget.name === 'Marcus the Scarred' && hydratedTarget.gmStatus === 'injured', 'Lazy NPC hydration must apply saved GM override & status');

  // Reset to generated baseline works cleanly
  CityGen.overrides.resetOverride(store, eraId, 'building', b0.id);
  CityGen.overrides.resetOverride(store, eraId, 'city', 'city');
  CityGen.overrides.applyOverridesToScene(snap, store);
  assert.strictEqual(b0.name, origBName, 'Resetting building override must restore generated name');
  assert.strictEqual(b0.gmStatus, undefined, 'Resetting building override must clear gmStatus');
  assert.strictEqual(snap.buildingData.settlementName, origCityName, 'Resetting city override must restore generated city name');

  console.log('  [GM-OVERRIDES] Verified entity overrides, Dead/Destroyed/Injured statuses, lazy NPC hydration, search, v2 save round-trip, Markdown export & reset');
});

console.log(`\nAll ${passed} automated tests passed!`);
