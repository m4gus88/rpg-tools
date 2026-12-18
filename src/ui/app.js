/**
 * Browser Application Controller.
 * Wires Era, Culture, Settlement Age, Population, Terrain, Role controls,
 * interactive Canvas viewport, Census & Region Inspector, and in-browser self-test.
 */
(function (CityGen) {
  'use strict';

  const MIN_POP = 50;
  const MAX_POP = 100000;

  function sliderToPop(sliderVal) {
    const t = sliderVal / 1000;
    const raw = MIN_POP * Math.pow(MAX_POP / MIN_POP, t);
    if (raw < 500) return Math.round(raw / 10) * 10;
    if (raw < 5000) return Math.round(raw / 50) * 50;
    if (raw < 20000) return Math.round(raw / 250) * 250;
    return Math.round(raw / 1000) * 1000;
  }

  function popToSlider(pop) {
    const clamped = Math.max(MIN_POP, Math.min(MAX_POP, Number(pop) || 3500));
    const t = Math.log(clamped / MIN_POP) / Math.log(MAX_POP / MIN_POP);
    return Math.round(t * 1000);
  }

  function runBrowserSelfTest() {
    const checks = [];

    // 1. Seeded PRNG identical reproduction
    const a = CityGen.core.createRNG('TEST-SEED-42');
    const b = CityGen.core.createRNG('TEST-SEED-42');
    let rngMatch = true;
    for (let i = 0; i < 50; i++) {
      if (a.next() !== b.next()) rngMatch = false;
    }
    checks.push({ name: 'PRNG reproducibility (50 draws)', pass: rngMatch });

    // 2. Scoped fork independence
    const f1 = CityGen.core.createRNG('FORK-TEST');
    f1.next();
    f1.next();
    const f2 = CityGen.core.createRNG('FORK-TEST');
    const forkMatch = f1.fork('district-3').int(1, 100000) === f2.fork('district-3').int(1, 100000);
    checks.push({ name: 'Scoped RNG fork independence', pass: forkMatch });

    // 3. Geometry primitives
    const G = CityGen.core.geom;
    const square = [G.vec(0, 0), G.vec(10, 0), G.vec(10, 10), G.vec(0, 10)];
    const geomOk =
      Math.abs(G.polygonArea(square) - 100) < 1e-6 &&
      G.pointInPolygon(G.vec(5, 5), square) === true &&
      G.pointInPolygon(G.vec(15, 5), square) === false &&
      G.segmentIntersection(G.vec(0, 0), G.vec(10, 10), G.vec(0, 10), G.vec(10, 0)) !== null;
    checks.push({ name: 'Geometry & intersection math', pass: geomOk });

    // 4. Culture + Age + Regional Trade determinism
    const params = {
      seed: 'EPHESOS-205',
      eraId: 'classical',
      cultureId: 'greek',
      settlementAge: 'ancient',
      targetPopulation: 6000,
      terrainFeatures: ['seashore', 'river', 'hills'],
      role: 'port'
    };
    const m1 = CityGen.sim.generateDemographics(params);
    const m2 = CityGen.sim.generateDemographics(params);
    const r1 = CityGen.sim.generateRegionalContext(m1);
    const r2 = CityGen.sim.generateRegionalContext(m2);
    const demoMatch = JSON.stringify(m1) === JSON.stringify(m2) && JSON.stringify(r1) === JSON.stringify(r2);
    checks.push({ name: 'Census + Culture + Region determinism', pass: demoMatch });

    return checks;
  }

  function initApp() {
    const form = document.getElementById('generator-form');
    const seedInput = document.getElementById('seed-input');
    const randomSeedBtn = document.getElementById('randomize-seed-btn');
    const eraSelect = document.getElementById('era-select');
    const cultureSelect = document.getElementById('culture-select');
    const ageSelect = document.getElementById('age-select');
    const popInput = document.getElementById('population-input');
    const popSlider = document.getElementById('population-slider');
    const popHint = document.getElementById('population-tier-hint');
    const terrainGrid = document.getElementById('terrain-grid');
    const roleSelect = document.getElementById('role-select');

    const inspectorContent = document.getElementById('inspector-content');
    const inspectorSubtitle = document.getElementById('inspector-subtitle');
    const inspectorBadge = document.getElementById('inspector-era-badge');

    const selfTestBtn = document.getElementById('self-test-btn');
    const selfTestOut = document.getElementById('self-test-output');

    // Populate eras
    const eras = CityGen.listEras();
    eraSelect.innerHTML = eras
      .map((era) => `<option value="${era.id}">${era.name} (${era.periodLabel})</option>`)
      .join('');

    // Populate era-appropriate cultures
    function syncCulturesForEra() {
      const cultures = CityGen.listCulturesForEra(eraSelect.value);
      const prev = cultureSelect.value;
      cultureSelect.innerHTML = cultures
        .map((c) => `<option value="${c.id}">${c.name}</option>`)
        .join('');
      if (cultures.some((c) => c.id === prev)) {
        cultureSelect.value = prev;
      }
    }
    syncCulturesForEra();

    // Populate settlement ages (default: established)
    ageSelect.innerHTML = CityGen.sim.AGE_CATALOG
      .map((age) => `<option value="${age.id}"${age.id === 'established' ? ' selected' : ''}>${age.label}</option>`)
      .join('');

    // Populate roles
    roleSelect.innerHTML = CityGen.sim.ROLE_CATALOG
      .map((role) => `<option value="${role.id}">${role.label}</option>`)
      .join('');

    // Populate terrain feature chips
    const defaultTerrains = new Set(['hills', 'river', 'seashore']);
    terrainGrid.innerHTML = CityGen.sim.TERRAIN_CATALOG
      .map((t) => {
        const checked = defaultTerrains.has(t.id);
        return `
          <label class="terrain-chip${checked ? ' is-checked' : ''}">
            <input type="checkbox" name="terrain" value="${t.id}"${checked ? ' checked' : ''} />
            <span>${t.label}</span>
          </label>
        `;
      })
      .join('');

    terrainGrid.addEventListener('change', (e) => {
      if (e.target.matches('input[type="checkbox"]')) {
        e.target.closest('.terrain-chip').classList.toggle('is-checked', e.target.checked);
        generateAndRender();
      }
    });

    // Initialize Canvas Viewport
    const viewport = new CityGen.ui.MapViewport(document.getElementById('map-canvas'), {
      coordReadout: document.getElementById('coord-readout'),
      zoomReadout: document.getElementById('zoom-readout'),
      scaleBarLine: document.getElementById('scale-bar-line'),
      scaleBarLabel: document.getElementById('scale-bar-label')
    });

    document.getElementById('zoom-in-btn').addEventListener('click', () => viewport.zoomBy(1.3));
    document.getElementById('zoom-out-btn').addEventListener('click', () => viewport.zoomBy(1 / 1.3));
    document.getElementById('reset-view-btn').addEventListener('click', () => viewport.fitToSettlement());
    const gridBtn = document.getElementById('toggle-grid-btn');
    gridBtn.addEventListener('click', () => {
      const active = viewport.toggleGrid();
      gridBtn.classList.toggle('is-active', active);
    });

    function updatePopHint(pop) {
      const era = CityGen.getEra(eraSelect.value);
      const culture = CityGen.getCulture(cultureSelect.value);
      if (!era) return;
      const tier = era.settlementTiers.find((t) => pop <= t.maxPop) || era.settlementTiers[era.settlementTiers.length - 1];
      const label = (culture && culture.tierLabels && culture.tierLabels[tier.id]) || tier.label;
      popHint.textContent = label.split(' (')[0];
    }

    function getSelectedTerrains() {
      return Array.from(terrainGrid.querySelectorAll('input[name="terrain"]:checked')).map((el) => el.value);
    }

    function generateAndRender() {
      const pop = Math.max(50, Math.min(250000, Math.round(Number(popInput.value) || 3500)));
      updatePopHint(pop);

      const manifest = CityGen.sim.generateDemographics({
        seed: seedInput.value.trim() || 'AURELIA-142',
        eraId: eraSelect.value,
        cultureId: cultureSelect.value,
        settlementAge: ageSelect.value,
        targetPopulation: pop,
        terrainFeatures: getSelectedTerrains(),
        role: roleSelect.value
      });

      const region = CityGen.sim.generateRegionalContext(manifest);

      CityGen.currentManifest = manifest;
      CityGen.currentRegion = region;
      viewport.setData(manifest, region);
      CityGen.ui.renderInspector(inspectorContent, inspectorSubtitle, inspectorBadge, manifest, region);
    }

    // Sync slider and numeric input
    popSlider.value = String(popToSlider(popInput.value));
    popSlider.addEventListener('input', () => {
      const pop = sliderToPop(Number(popSlider.value));
      popInput.value = String(pop);
      updatePopHint(pop);
    });
    popSlider.addEventListener('change', generateAndRender);

    popInput.addEventListener('change', () => {
      popSlider.value = String(popToSlider(popInput.value));
      generateAndRender();
    });

    document.querySelectorAll('.chip-btn[data-pop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pop = Number(btn.getAttribute('data-pop'));
        popInput.value = String(pop);
        popSlider.value = String(popToSlider(pop));
        generateAndRender();
      });
    });

    eraSelect.addEventListener('change', () => {
      syncCulturesForEra();
      generateAndRender();
    });
    cultureSelect.addEventListener('change', generateAndRender);
    ageSelect.addEventListener('change', generateAndRender);
    roleSelect.addEventListener('change', generateAndRender);

    let seedClickCounter = 0;
    randomSeedBtn.addEventListener('click', () => {
      seedClickCounter++;
      seedInput.value = CityGen.core.generateReadableSeed(Date.now() + seedClickCounter * 7919);
      generateAndRender();
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      generateAndRender();
    });

    selfTestBtn.addEventListener('click', () => {
      const results = runBrowserSelfTest();
      const allPassed = results.every((r) => r.pass);
      selfTestOut.hidden = false;
      selfTestOut.classList.toggle('is-fail', !allPassed);
      selfTestOut.textContent = results
        .map((r) => `${r.pass ? 'PASS' : 'FAIL'} · ${r.name}`)
        .join('\n');
    });

    generateAndRender();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})(globalThis.CityGen = globalThis.CityGen || {});
