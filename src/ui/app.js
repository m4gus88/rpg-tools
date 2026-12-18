/**
 * Browser Application Controller.
 * Orchestrates Phase 0–3 pipeline:
 * Demographics -> Regional Context -> Immutable Terrain -> Cultural Layout ->
 * Parcels, Buildings & Contextual Naming -> Viewport & Interactive Inspector.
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

    // 3. Full Phase 1–3 deterministic reproduction
    const params = {
      seed: 'EPHESOS-205',
      eraId: 'classical',
      cultureId: 'greek',
      settlementAge: 'ancient',
      targetPopulation: 5000,
      terrainFeatures: ['seashore', 'river', 'hills'],
      role: 'port'
    };
    const m1 = CityGen.sim.generateDemographics(params);
    const m2 = CityGen.sim.generateDemographics(params);
    const r1 = CityGen.sim.generateRegionalContext(m1);
    const r2 = CityGen.sim.generateRegionalContext(m2);
    const refR = Math.max(70, Math.sqrt(((params.targetPopulation / 155) * 10000) / Math.PI));
    const t1 = CityGen.sim.generateTerrain({ seed: params.seed, terrainFeatures: params.terrainFeatures, referenceRadiusMeters: refR });
    const t2 = CityGen.sim.generateTerrain({ seed: params.seed, terrainFeatures: params.terrainFeatures, referenceRadiusMeters: refR });
    const l1 = CityGen.sim.generateLayout({ manifest: m1, terrain: t1, region: r1 });
    const l2 = CityGen.sim.generateLayout({ manifest: m2, terrain: t2, region: r2 });
    const b1 = CityGen.sim.generateBuildings({ manifest: m1, terrain: t1, layout: l1 });
    const b2 = CityGen.sim.generateBuildings({ manifest: m2, terrain: t2, layout: l2 });
    const p1 = CityGen.sim.generatePopulation({ manifest: m1, layout: l1, region: r1, buildingData: b1 });
    const p2 = CityGen.sim.generatePopulation({ manifest: m2, layout: l2, region: r2, buildingData: b2 });

    checks.push({
      name: 'Census + Region + Terrain determinism',
      pass:
        JSON.stringify(m1) === JSON.stringify(m2) &&
        JSON.stringify(r1) === JSON.stringify(r2) &&
        t1.sampleElevation(0, 0) === t2.sampleElevation(0, 0)
    });
    checks.push({
      name: 'Layout + Buildings + Population determinism',
      pass:
        b1.settlementName === b2.settlementName &&
        b1.buildings.length > 40 &&
        p1.notables.length >= 3 &&
        JSON.stringify(p1.notables) === JSON.stringify(p2.notables)
    });

    return checks;
  }

  function initApp() {
    const form = document.getElementById('generator-form');
    const seedInput = document.getElementById('seed-input');
    const randomSeedBtn = document.getElementById('randomize-seed-btn');
    const eraSelect = document.getElementById('era-select');
    const cultureSelect = document.getElementById('culture-select');
    const ageSelect = document.getElementById('age-select');
    const heritageSelect = document.getElementById('heritage-select');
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

    const searchInput = document.getElementById('search-input');
    const searchClearBtn = document.getElementById('search-clear-btn');
    const filterCategorySelect = document.getElementById('filter-category-select');
    const filterDistrictSelect = document.getElementById('filter-district-select');
    const searchStatusBar = document.getElementById('search-status-bar');
    const searchMatchCount = document.getElementById('search-match-count');
    const modeDimBtn = document.getElementById('mode-dim-btn');
    const modeHideBtn = document.getElementById('mode-hide-btn');
    const searchFitBtn = document.getElementById('search-fit-btn');

    let currentState = null;
    let currentSearch = null;
    let hideNonMatches = false;

    // Populate eras
    const eras = CityGen.listEras();
    eraSelect.innerHTML = eras
      .map((era) => `<option value="${era.id}">${era.name} (${era.periodLabel})</option>`)
      .join('');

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

    ageSelect.innerHTML = CityGen.sim.AGE_CATALOG
      .map((age) => `<option value="${age.id}"${age.id === 'established' ? ' selected' : ''}>${age.label}</option>`)
      .join('');

    if (heritageSelect && CityGen.sim.HERITAGE_CATALOG) {
      heritageSelect.innerHTML = CityGen.sim.HERITAGE_CATALOG
        .map((h) => `<option value="${h.id}">${h.label}</option>`)
        .join('');
    }

    roleSelect.innerHTML = CityGen.sim.ROLE_CATALOG
      .map((role) => `<option value="${role.id}">${role.label}</option>`)
      .join('');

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

    function syncFilterDropdowns() {
      const era = CityGen.getEra(eraSelect.value);
      const prevCat = filterCategorySelect.value || 'all';
      const cats = [
        { id: 'all', label: 'All Categories' },
        { id: 'people', label: 'Citizens (People)' },
        { id: 'factions', label: 'Factions, Guilds & Gangs' }
      ];
      if (era && Array.isArray(era.categories)) {
        era.categories.forEach((c) => cats.push({ id: c.id, label: c.label }));
      }
      cats.push({ id: 'residential', label: 'Residential Homes' });
      filterCategorySelect.innerHTML = cats
        .map((c) => `<option value="${c.id}">${c.label}</option>`)
        .join('');
      if (cats.some((c) => c.id === prevCat)) {
        filterCategorySelect.value = prevCat;
      }

      const districts = (currentState && currentState.layout && currentState.layout.districts) || [];
      filterDistrictSelect.innerHTML =
        '<option value="all">All Districts</option>' +
        districts.map((d) => `<option value="${d.id}">${d.name}</option>`).join('');
      filterDistrictSelect.value = 'all';
    }

    function navigateById(type, id) {
      if (!currentState) return;
      if (type === 'building') {
        const b = currentState.buildingData.buildings.find((x) => x.id === id);
        if (b) openSelection('building', b, true);
      } else if (type === 'district') {
        const d = currentState.layout.districts.find((x) => x.id === id);
        if (d) openSelection('district', d, true);
      } else if (type === 'landmark') {
        const lm = currentState.layout.landmarks.find((x) => x.id === id);
        if (lm) openSelection('landmark', lm, true);
      } else if (type === 'gate') {
        const g = currentState.layout.fortifications.gates.find((x) => x.id === id);
        if (g) openSelection('gate', g, true);
      } else if (type === 'bridge') {
        const br = (currentState.layout.bridges || []).find((x) => x.id === id);
        if (br) openSelection('bridge', br, true);
      } else if (type === 'street') {
        const r = currentState.layout.roads.find((x) => x.id === id);
        if (r) openSelection('road', r, true);
      } else if (type === 'person') {
        const p = currentState.populationData && currentState.populationData.peopleById.get(id);
        if (p) openSelection('person', p, true);
      } else if (type === 'faction') {
        const f = currentState.factionData && currentState.factionData.factionsById.get(id);
        if (f) openSelection('faction', f, true);
      } else if (type === 'geo') {
        const g = (currentState.geoLabels || []).find((x) => x.id === id);
        if (g) {
          viewport.selectAndFocus('geo', { x: g.x, y: g.y });
        }
      }
    }

    function applySearchFilter(showResultsInInspector) {
      if (!currentState) return;
      const result = CityGen.sim.searchCity(currentState, {
        query: searchInput.value,
        category: filterCategorySelect.value,
        districtId: filterDistrictSelect.value,
        hideNonMatches
      });
      currentSearch = result;
      viewport.setFilterState(result);

      searchClearBtn.hidden = !result.isActive;
      searchStatusBar.hidden = !result.isActive;
      if (result.isActive) {
        const label = result.totalMatches === 1 ? '1 match' : `${result.totalMatches.toLocaleString('en-US')} matches`;
        searchMatchCount.textContent = label;
        if (showResultsInInspector !== false) {
          CityGen.ui.renderSearchResults(inspectorContent, result, {
            onNavigate: navigateById,
            onClear: clearSearchFilter
          });
        }
      } else if (showResultsInInspector !== false) {
        showCityOverview();
      }
    }

    function clearSearchFilter() {
      searchInput.value = '';
      filterCategorySelect.value = 'all';
      filterDistrictSelect.value = 'all';
      applySearchFilter(true);
    }

    function openSelection(type, item, shouldFocus) {
      if (!currentState) return;
      if (!item) {
        if (currentSearch && currentSearch.isActive) {
          applySearchFilter(true);
        } else {
          showCityOverview();
        }
        return;
      }
      if (type === 'faction') {
        const blds = currentState.buildingData.buildings;
        const hqBld = item.hqBuildingId ? blds.find((b) => b.id === item.hqBuildingId) : null;
        const affSet = new Set(item.affiliatedBuildingIds || []);
        const affBlds = blds.filter((b) => affSet.has(b.id));
        viewport.clearSelection();
        viewport.setFocusedFaction(item, hqBld, affBlds);
      } else if (type === 'person') {
        const blds = currentState.buildingData.buildings;
        const homeBld = item.homeBuildingId ? blds.find((b) => b.id === item.homeBuildingId) : null;
        const workBld = item.workplaceBuildingId ? blds.find((b) => b.id === item.workplaceBuildingId) : null;
        viewport.clearSelection();
        viewport.setFocusedPerson(homeBld, workBld);
      } else {
        viewport.setFocusedPerson(null, null);
        viewport.setFocusedFaction(null, null, null);
        if (shouldFocus) {
          viewport.selectAndFocus(type, item);
        }
      }
      const hasActiveSearch = Boolean(currentSearch && currentSearch.isActive);
      CityGen.ui.renderSelectionInspector(
        inspectorContent,
        inspectorSubtitle,
        inspectorBadge,
        { type, item },
        currentState.manifest,
        currentState.terrain,
        currentState.layout,
        currentState.region,
        currentState.buildingData,
        {
          backLabel: hasActiveSearch ? '← Back to Search Results' : '← Back to City Overview',
          onBack: () => {
            viewport.clearSelection();
            if (currentSearch && currentSearch.isActive) {
              applySearchFilter(true);
            } else {
              showCityOverview();
            }
          },
          onNavigate: (navType, navItem) => openSelection(navType, navItem, true)
        },
        currentState.populationData,
        currentState.factionData
      );
    }

    function showCityOverview() {
      if (!currentState) return;
      viewport.clearSelection();
      CityGen.ui.renderInspector(
        inspectorContent,
        inspectorSubtitle,
        inspectorBadge,
        currentState.manifest,
        currentState.region,
        currentState.layout,
        currentState.buildingData,
        {
          onNavigate: (navType, navItem) => {
            if (navType === 'geo') {
              viewport.selectAndFocus('geo', navItem);
            } else {
              openSelection(navType, navItem, true);
            }
          }
        },
        currentState.geoLabels,
        currentState.populationData,
        currentState.factionData
      );
    }

    const viewport = new CityGen.ui.MapViewport(
      document.getElementById('map-canvas'),
      {
        coordReadout: document.getElementById('coord-readout'),
        zoomReadout: document.getElementById('zoom-readout'),
        scaleBarLine: document.getElementById('scale-bar-line'),
        scaleBarMid: document.getElementById('scale-bar-mid'),
        scaleBarLabel: document.getElementById('scale-bar-label'),
        hoverReadout: document.getElementById('hover-readout')
      },
      {
        onSelect(selection) {
          if (!currentState) return;
          if (!selection) {
            showCityOverview();
            return;
          }
          openSelection(selection.type, selection.item, false);
        }
      }
    );

    const viewportPane = document.querySelector('.viewport-pane');
    const legendEl = document.getElementById('map-legend');
    const legendTitleEl = document.getElementById('map-legend-title');
    const legendBodyEl = document.getElementById('map-legend-body');
    const legendToggleBtn = document.getElementById('legend-toggle-btn');
    const legendCloseBtn = document.getElementById('legend-close-btn');

    function renderMapLegend(theme) {
      if (!legendBodyEl || !theme) return;
      if (legendTitleEl) {
        legendTitleEl.textContent = `Legend · ${theme.fullName}`;
      }
      const buildingRows = (CityGen.ui.LEGEND_BUILDING_ITEMS || [])
        .map((item) => {
          const pal = theme.buildings[item.id] || theme.buildings.residential;
          return `
            <div class="legend-item">
              <span class="legend-swatch" style="background:${pal.fill};border-color:${pal.stroke}"></span>
              <span>${item.label}</span>
            </div>
          `;
        })
        .join('');

      legendBodyEl.innerHTML = `
        <div>
          <div class="legend-section-label">Structures</div>
          <div class="legend-grid">${buildingRows}</div>
        </div>
        <div>
          <div class="legend-section-label">Defenses &amp; Ways</div>
          <div class="legend-grid">
            <div class="legend-item">
              <span class="legend-line-swatch" style="border-top-color:${theme.walls.stone}"></span>
              <span>Curtain Wall &amp; Towers</span>
            </div>
            <div class="legend-item">
              <span class="legend-swatch" style="background:${theme.walls.gateFill};border-color:${theme.walls.gateStroke}"></span>
              <span>Fortified Gatehouse</span>
            </div>
            <div class="legend-item">
              <span class="legend-line-swatch" style="border-top-color:${theme.roads.arterial.casingColor}"></span>
              <span>Arterial / Highway</span>
            </div>
            <div class="legend-item">
              <span class="legend-line-swatch is-dashed" style="border-top-color:${theme.seaLane}"></span>
              <span>Maritime Sea Lane</span>
            </div>
          </div>
        </div>
        <div>
          <div class="legend-section-label">Civic Landmarks</div>
          <div class="legend-grid">
            <div class="legend-item">
              <span class="legend-swatch" style="background:${theme.landmarks.civicFill};border-color:${theme.landmarks.civicStroke}"></span>
              <span>Forum / Agora Plaza</span>
            </div>
            <div class="legend-item">
              <span class="legend-swatch" style="background:${theme.landmarks.citadelFill};border-color:${theme.landmarks.citadelStroke}"></span>
              <span>Citadel / Acropolis</span>
            </div>
            <div class="legend-item">
              <span class="legend-swatch" style="background:${theme.landmarks.necropolisFill};border-color:${theme.landmarks.necropolisStroke}"></span>
              <span>Necropolis / Cemetery</span>
            </div>
          </div>
        </div>
      `;
    }

    function applyMapTheme(themeId) {
      const theme = viewport.setTheme(themeId);
      if (viewportPane) {
        viewportPane.classList.remove('theme-clean', 'theme-parchment', 'theme-blueprint');
        viewportPane.classList.add(`theme-${theme.id}`);
      }
      document.querySelectorAll('.theme-switcher [data-theme]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.getAttribute('data-theme') === theme.id);
      });
      renderMapLegend(theme);
      try {
        localStorage.setItem('citygen_map_theme', theme.id);
      } catch (_) {
        // ignore storage restrictions on file://
      }
    }

    document.querySelectorAll('.theme-switcher [data-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyMapTheme(btn.getAttribute('data-theme'));
      });
    });

    function setLegendOpen(isOpen) {
      if (!legendEl) return;
      legendEl.hidden = !isOpen;
      if (legendToggleBtn) legendToggleBtn.classList.toggle('is-active', isOpen);
    }

    if (legendToggleBtn) {
      legendToggleBtn.addEventListener('click', () => {
        setLegendOpen(Boolean(legendEl && legendEl.hidden));
      });
    }
    if (legendCloseBtn) {
      legendCloseBtn.addEventListener('click', () => setLegendOpen(false));
    }

    // Restore saved map theme if available (defaults to 'clean')
    let initialTheme = 'clean';
    try {
      const saved = localStorage.getItem('citygen_map_theme');
      if (saved && CityGen.ui.MAP_THEMES && CityGen.ui.MAP_THEMES[saved]) {
        initialTheme = saved;
      }
    } catch (_) {
      // ignore
    }
    applyMapTheme(initialTheme);

    document.getElementById('zoom-in-btn').addEventListener('click', () => viewport.zoomBy(1.3));
    document.getElementById('zoom-out-btn').addEventListener('click', () => viewport.zoomBy(1 / 1.3));
    document.getElementById('reset-view-btn').addEventListener('click', () => viewport.fitToSettlement());

    document.querySelectorAll('.viewport-layers [data-layer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const layer = btn.getAttribute('data-layer');
        const active = viewport.toggleLayer(layer);
        btn.classList.toggle('is-active', active);
      });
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

      const seed = seedInput.value.trim() || 'AURELIA-142';
      const terrainFeatures = getSelectedTerrains();

      const manifest = CityGen.sim.generateDemographics({
        seed,
        eraId: eraSelect.value,
        cultureId: cultureSelect.value,
        settlementAge: ageSelect.value,
        heritage: heritageSelect ? heritageSelect.value : 'auto',
        targetPopulation: pop,
        terrainFeatures,
        role: roleSelect.value
      });

      const region = CityGen.sim.generateRegionalContext(manifest);

      const referenceRadiusMeters = Math.max(70, Math.sqrt(((pop / 155) * 10000) / Math.PI));
      const terrain = CityGen.sim.generateTerrain({
        seed,
        terrainFeatures,
        referenceRadiusMeters
      });

      const layout = CityGen.sim.generateLayout({
        manifest,
        terrain,
        region
      });

      const buildingData = CityGen.sim.generateBuildings({
        manifest,
        terrain,
        layout
      });

      const geoLabels = CityGen.sim.generateGeographyLabels(terrain, manifest);

      const populationData = CityGen.sim.generatePopulation({
        manifest,
        layout,
        region,
        buildingData
      });

      const factionData = CityGen.sim.generateFactions({
        manifest,
        layout,
        region,
        buildingData,
        populationData
      });

      currentState = { manifest, region, terrain, layout, buildingData, geoLabels, populationData, factionData };
      CityGen.currentState = currentState;
      viewport.setScene(currentState);
      syncFilterDropdowns();
      showCityOverview();
      // Re-apply active text/category filter across the freshly generated city if any
      if (searchInput.value.trim() || filterCategorySelect.value !== 'all') {
        applySearchFilter(true);
      } else {
        currentSearch = null;
        viewport.setFilterState(null);
        searchClearBtn.hidden = true;
        searchStatusBar.hidden = true;
      }
    }

    // Wire Search & Filter bar events
    searchInput.addEventListener('input', () => applySearchFilter(true));
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') clearSearchFilter();
    });
    filterCategorySelect.addEventListener('change', () => applySearchFilter(true));
    filterDistrictSelect.addEventListener('change', () => applySearchFilter(true));
    searchClearBtn.addEventListener('click', clearSearchFilter);
    searchFitBtn.addEventListener('click', () => viewport.fitMatches());

    modeDimBtn.addEventListener('click', () => {
      hideNonMatches = false;
      modeDimBtn.classList.add('is-active');
      modeHideBtn.classList.remove('is-active');
      applySearchFilter(false);
    });
    modeHideBtn.addEventListener('click', () => {
      hideNonMatches = true;
      modeHideBtn.classList.add('is-active');
      modeDimBtn.classList.remove('is-active');
      applySearchFilter(false);
    });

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
    if (heritageSelect) heritageSelect.addEventListener('change', generateAndRender);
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
