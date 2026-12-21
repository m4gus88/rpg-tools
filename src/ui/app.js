/**
 * Browser Application Controller.
 * Orchestrates Phase 0–3 pipeline:
 * Demographics -> Regional Context -> Immutable Terrain -> Cultural Layout ->
 * Parcels, Buildings & Contextual Naming -> Viewport & Interactive Inspector.
 */
(function (CityGen) {
  'use strict';

  const DEFAULT_POP_BOUNDS = {
    min: 50,
    max: 100000,
    defaultPop: 3500,
    presets: [
      { value: 300, label: '300' },
      { value: 1500, label: '1.5k' },
      { value: 5000, label: '5k' },
      { value: 18000, label: '18k' },
      { value: 50000, label: '50k' }
    ]
  };

  function getEraPopBounds(eraId) {
    const era = CityGen.getEra && CityGen.getEra(eraId);
    return (era && era.populationBounds) || DEFAULT_POP_BOUNDS;
  }

  function sliderToPop(sliderVal, bounds) {
    const b = bounds || DEFAULT_POP_BOUNDS;
    const minP = b.min || 50;
    const maxP = b.max || 100000;
    const t = Math.max(0, Math.min(1, sliderVal / 1000));
    const raw = minP * Math.pow(maxP / minP, t);
    if (raw < 500) return Math.round(raw / 10) * 10;
    if (raw < 5000) return Math.round(raw / 50) * 50;
    if (raw < 20000) return Math.round(raw / 250) * 250;
    if (raw < 100000) return Math.round(raw / 1000) * 1000;
    if (raw < 500000) return Math.round(raw / 5000) * 5000;
    if (raw < 2000000) return Math.round(raw / 50000) * 50000;
    return Math.round(raw / 250000) * 250000;
  }

  function popToSlider(pop, bounds) {
    const b = bounds || DEFAULT_POP_BOUNDS;
    const minP = b.min || 50;
    const maxP = b.max || 100000;
    const clamped = Math.max(minP, Math.min(maxP, Number(pop) || b.defaultPop || 3500));
    const t = Math.log(clamped / minP) / Math.log(maxP / minP);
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
    const foundingEraGroup = document.getElementById('founding-era-group');
    const foundingEraSelect = document.getElementById('founding-era-select');
    const eraTimelineBar = document.getElementById('era-timeline-bar');
    const cultureSelect = document.getElementById('culture-select');
    const ageSelect = document.getElementById('age-select');
    const heritageSelect = document.getElementById('heritage-select');
    const popInput = document.getElementById('population-input');
    const popSlider = document.getElementById('population-slider');
    const popHint = document.getElementById('population-tier-hint');
    const popPresetRow = document.getElementById('population-preset-row') || document.querySelector('.preset-row');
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

    let currentTimeline = null;
    let currentState = null;
    let currentSearch = null;
    let hideNonMatches = false;
    let activeSelection = null;
    let currentOverrides = CityGen.overrides ? CityGen.overrides.createEmptyStore() : { byEra: {} };

    function persistActiveSession() {
      if (!currentState || !CityGen.storage || typeof CityGen.storage.saveActiveSession !== 'function') return;
      CityGen.storage.saveActiveSession(
        CityGen.storage.buildSavePayload(currentState, {
          themeId: viewport.themeId,
          layers: viewport.layers,
          foundingEraId: currentTimeline && currentTimeline.foundingEraId,
          gmOverrides: currentOverrides
        })
      );
    }

    function applyGmOverrideAndRefresh(entityType, entityId, patch, isReset) {
      if (!currentState || !CityGen.overrides) return;
      const eraId = currentState.manifest.meta.eraId;
      if (isReset) {
        CityGen.overrides.resetOverride(currentOverrides, eraId, entityType, entityId);
      } else {
        CityGen.overrides.setOverride(currentOverrides, eraId, entityType, entityId, patch);
      }
      CityGen.overrides.applyOverridesToScene(currentState, currentOverrides);
      viewport.render();
      const prevCat = filterCategorySelect.value;
      const prevDist = filterDistrictSelect.value;
      syncFilterDropdowns();
      filterCategorySelect.value = prevCat;
      if (Array.from(filterDistrictSelect.options).some((o) => o.value === prevDist)) {
        filterDistrictSelect.value = prevDist;
      }
      if (entityType === 'city' || !activeSelection) {
        showCityOverview();
      } else {
        openSelection(activeSelection.type, activeSelection.item, false);
      }
      persistActiveSession();
      showIoStatus(isReset ? 'Restored generated baseline.' : 'GM override & notes saved.');
    }

    // Populate eras
    const eras = CityGen.listEras();
    eraSelect.innerHTML = eras
      .map((era) => `<option value="${era.id}">${era.name} (${era.periodLabel})</option>`)
      .join('');

    function syncFoundingEraVisibility() {
      if (!foundingEraGroup || !foundingEraSelect) return;
      const eraId = eraSelect.value;
      const prev = foundingEraSelect.value;
      if (eraId === 'classical') {
        foundingEraGroup.hidden = true;
        foundingEraSelect.innerHTML = '<option value="same" selected>Same as Current Era</option>';
        foundingEraSelect.value = 'same';
        return;
      }
      foundingEraGroup.hidden = false;
      const opts = [{ value: 'same', label: 'Same as Current Era' }];
      if (eraId === 'medieval') {
        opts.push({ value: 'classical', label: 'Classical Antiquity (Evolve Forward)' });
      } else if (eraId === 'early_modern') {
        opts.push({ value: 'medieval', label: 'Medieval Era (Evolve Forward)' });
        opts.push({ value: 'classical', label: 'Classical Antiquity (3-Era Continuity)' });
      } else if (eraId === 'industrial') {
        opts.push({ value: 'early_modern', label: 'Early Modern Era (Evolve Forward)' });
        opts.push({ value: 'medieval', label: 'Medieval Era (3-Era Continuity)' });
        opts.push({ value: 'classical', label: 'Classical Antiquity (4-Era Continuity)' });
      } else if (eraId === 'modern') {
        opts.push({ value: 'industrial', label: 'Industrial / 19th Century (Evolve Forward)' });
        opts.push({ value: 'early_modern', label: 'Early Modern / Renaissance (3-Era)' });
        opts.push({ value: 'medieval', label: 'Medieval Era (4-Era Continuity)' });
        opts.push({ value: 'classical', label: 'Classical Antiquity (Full 5-Era Continuity)' });
      }
      foundingEraSelect.innerHTML = opts.map((o) => `<option value="${o.value}">${o.label}</option>`).join('');
      foundingEraSelect.value = opts.some((o) => o.value === prev) ? prev : 'same';
    }

    function syncPopulationControlsForEra(opts) {
      const options = opts || {};
      const bounds = getEraPopBounds(eraSelect.value);
      popInput.min = String(bounds.min);
      popInput.max = String(bounds.max);
      popInput.step = bounds.max >= 300000 ? '100' : '50';

      if (options.scaleWithSlider) {
        const scaledPop = sliderToPop(Number(popSlider.value), bounds);
        popInput.value = String(scaledPop);
      } else {
        const cur = Math.max(bounds.min, Math.min(bounds.max, Math.round(Number(popInput.value) || bounds.defaultPop)));
        popInput.value = String(cur);
        popSlider.value = String(popToSlider(cur, bounds));
      }

      if (popPresetRow && Array.isArray(bounds.presets)) {
        popPresetRow.innerHTML = bounds.presets
          .map((p) => `<button type="button" class="chip-btn" data-pop="${p.value}">${p.label}</button>`)
          .join('');
        popPresetRow.querySelectorAll('.chip-btn[data-pop]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const b = getEraPopBounds(eraSelect.value);
            const pop = Number(btn.getAttribute('data-pop'));
            popInput.value = String(pop);
            popSlider.value = String(popToSlider(pop, b));
            generateAndRender();
          });
        });
      }
      updatePopHint(Number(popInput.value));
    }

    function syncCulturesForEra() {
      const cultures = CityGen.listCulturesForEra(eraSelect.value);
      const prev = cultureSelect.value;
      cultureSelect.innerHTML = cultures
        .map((c) => `<option value="${c.id}">${c.name}</option>`)
        .join('');
      if (cultures.some((c) => c.id === prev)) {
        cultureSelect.value = prev;
      }
      syncFoundingEraVisibility();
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
        { id: 'gm_notes', label: '★ GM Notes & Overrides' },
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
      } else if (type === 'ruin') {
        const ru = (currentState.layout.historicRuins || []).find((x) => x.id === id);
        if (ru) openSelection('ruin', ru, true);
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
        activeSelection = null;
        if (currentSearch && currentSearch.isActive) {
          applySearchFilter(true);
        } else {
          showCityOverview();
        }
        return;
      }
      activeSelection = { type, item };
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
          gmOverrides: currentOverrides,
          onSaveOverride: (et, eid, patch) => applyGmOverrideAndRefresh(et, eid, patch, false),
          onResetOverride: (et, eid) => applyGmOverrideAndRefresh(et, eid, null, true),
          onBack: () => {
            activeSelection = null;
            viewport.clearSelection();
            if (currentSearch && currentSearch.isActive) {
              applySearchFilter(true);
            } else {
              showCityOverview();
            }
          },
          onNavigate: (navType, navItem) => openSelection(navType, navItem, true),
          onOpenFloorplan: (bld) => openBuildingFloorplan(bld),
          onOpenLandmarkFloorplan: (lm) => openLandmarkFloorplan(lm)
        },
        currentState.populationData,
        currentState.factionData
      );
    }

    function showCityOverview() {
      if (!currentState) return;
      activeSelection = null;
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
          gmOverrides: currentOverrides,
          onSaveOverride: (et, eid, patch) => applyGmOverrideAndRefresh(et, eid, patch, false),
          onResetOverride: (et, eid) => applyGmOverrideAndRefresh(et, eid, null, true),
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
        currentState.factionData,
        currentState.continuity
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
      persistActiveSession();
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
        if (currentState && CityGen.storage && typeof CityGen.storage.saveActiveSession === 'function') {
          CityGen.storage.saveActiveSession(
            CityGen.storage.buildSavePayload(currentState, {
              themeId: viewport.themeId,
              layers: viewport.layers
            })
          );
        }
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

    function renderEraTimelineBar() {
      if (!eraTimelineBar) return;
      if (!currentTimeline || !Array.isArray(currentTimeline.snapshots) || currentTimeline.snapshots.length === 0) {
        eraTimelineBar.hidden = true;
        return;
      }
      const snaps = currentTimeline.snapshots;
      const activeIdx = currentTimeline.activeIndex || 0;
      const parts = [];
      snaps.forEach((snap, idx) => {
        if (idx > 0) parts.push('<span class="era-timeline-arrow" aria-hidden="true">→</span>');
        const eid = snap.manifest.meta.eraId;
        const eraObj = CityGen.getEra && CityGen.getEra(eid);
        const eraLabel = (eraObj && eraObj.shortName) || snap.manifest.meta.eraName;
        const cLabel = snap.manifest.meta.cultureShortName || '';
        const popShort = Number(snap.manifest.summary.population).toLocaleString('en-US');
        parts.push(
          `<button type="button" class="era-tab-btn${idx === activeIdx ? ' is-active' : ''}" data-era-idx="${idx}" title="Switch to ${eraLabel} snapshot (${cLabel}, Pop. ${popShort})">${eraLabel} (${cLabel})</button>`
        );
      });

      const lastSnap = snaps[snaps.length - 1];
      const nextEraId = lastSnap && CityGen.sim.getNextEraId ? CityGen.sim.getNextEraId(lastSnap.manifest.meta.eraId) : null;
      const nextEraObj = nextEraId && CityGen.getEra ? CityGen.getEra(nextEraId) : null;
      if (nextEraObj && CityGen.sim.advanceTimelineToNextEra) {
        parts.push(
          `<button type="button" class="era-advance-btn" id="era-advance-btn" title="Evolve this settlement into the ${nextEraObj.name} era on the same terrain">Advance to ${nextEraObj.shortName} →</button>`
        );
      }

      eraTimelineBar.innerHTML = parts.join('');
      eraTimelineBar.hidden = false;

      eraTimelineBar.querySelectorAll('[data-era-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-era-idx'));
          if (!Number.isNaN(idx) && snaps[idx]) {
            activateTimelineSnapshot(idx, true);
          }
        });
      });

      const advBtn = document.getElementById('era-advance-btn');
      if (advBtn && nextEraObj) {
        advBtn.addEventListener('click', () => {
          if (!currentTimeline || !CityGen.sim.advanceTimelineToNextEra) return;
          currentTimeline = CityGen.sim.advanceTimelineToNextEra(currentTimeline);
          activateTimelineSnapshot(currentTimeline.activeIndex, false);
          showIoStatus(`Evolved settlement into the ${nextEraObj.name} era!`);
        });
      }
    }

    function activateTimelineSnapshot(index, preserveCamera) {
      if (!currentTimeline || !currentTimeline.snapshots[index]) return;
      const prevCam = preserveCamera ? Object.assign({}, viewport.camera) : null;
      currentTimeline.activeIndex = index;
      currentState = currentTimeline.snapshots[index];
      if (CityGen.overrides) {
        CityGen.overrides.applyOverridesToScene(currentState, currentOverrides);
      }
      CityGen.currentState = currentState;
      CityGen.currentTimeline = currentTimeline;

      viewport.setScene(currentState);
      if (prevCam) {
        viewport.camera.x = prevCam.x;
        viewport.camera.y = prevCam.y;
        viewport.camera.zoom = prevCam.zoom;
        viewport.render();
      }
      syncFilterDropdowns();
      showCityOverview();
      renderEraTimelineBar();

      if (searchInput.value.trim() || filterCategorySelect.value !== 'all') {
        applySearchFilter(true);
      } else {
        currentSearch = null;
        viewport.setFilterState(null);
        searchClearBtn.hidden = true;
        searchStatusBar.hidden = true;
      }

      persistActiveSession();
    }

    function generateAndRender(genOpts) {
      if ((!genOpts || !genOpts.keepOverrides) && CityGen.overrides) {
        currentOverrides = CityGen.overrides.createEmptyStore();
      }
      const eraId = eraSelect.value;
      const bounds = getEraPopBounds(eraId);
      const pop = Math.max(bounds.min, Math.min(bounds.max, Math.round(Number(popInput.value) || bounds.defaultPop)));
      popInput.value = String(pop);
      updatePopHint(pop);

      const seed = seedInput.value.trim() || 'AURELIA-142';
      const terrainFeatures = getSelectedTerrains();
      const fVal = foundingEraSelect ? foundingEraSelect.value : 'same';
      const foundingEraId = fVal && fVal !== 'same' ? fVal : eraId;

      if (CityGen.sim.generateEraTimeline) {
        currentTimeline = CityGen.sim.generateEraTimeline({
          seed,
          eraId,
          foundingEraId,
          cultureId: cultureSelect.value,
          settlementAge: ageSelect.value,
          heritage: heritageSelect ? heritageSelect.value : 'auto',
          targetPopulation: pop,
          terrainFeatures,
          role: roleSelect.value
        });
        activateTimelineSnapshot(currentTimeline.activeIndex, false);
        return;
      }

      const manifest = CityGen.sim.generateDemographics({
        seed,
        eraId,
        cultureId: cultureSelect.value,
        settlementAge: ageSelect.value,
        heritage: heritageSelect ? heritageSelect.value : 'auto',
        targetPopulation: pop,
        terrainFeatures,
        role: roleSelect.value
      });

      const region = CityGen.sim.generateRegionalContext(manifest);

      const referenceRadiusMeters = CityGen.sim.computeEraReferenceRadius
        ? CityGen.sim.computeEraReferenceRadius(eraId, pop)
        : Math.max(70, Math.sqrt(((pop / 155) * 10000) / Math.PI));
      const terrain = CityGen.sim.generateTerrain({
        seed,
        terrainFeatures,
        referenceRadiusMeters,
        peakUrbanRadiusMeters: referenceRadiusMeters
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
      currentTimeline = { foundingEraId: eraId, activeIndex: 0, snapshots: [currentState] };
      activateTimelineSnapshot(0, false);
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

    syncPopulationControlsForEra({ scaleWithSlider: false });
    popSlider.addEventListener('input', () => {
      const bounds = getEraPopBounds(eraSelect.value);
      const pop = sliderToPop(Number(popSlider.value), bounds);
      popInput.value = String(pop);
      updatePopHint(pop);
    });
    popSlider.addEventListener('change', generateAndRender);

    popInput.addEventListener('change', () => {
      const bounds = getEraPopBounds(eraSelect.value);
      popSlider.value = String(popToSlider(popInput.value, bounds));
      generateAndRender();
    });

    eraSelect.addEventListener('change', () => {
      syncCulturesForEra();
      syncPopulationControlsForEra({ scaleWithSlider: true });
      generateAndRender();
    });
    if (foundingEraSelect) foundingEraSelect.addEventListener('change', generateAndRender);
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

    // --- Phase 5B: Offline Save, Local Library, JSON Import & PNG/SVG/MD/JSON Export ---
    const saveCityBtn = document.getElementById('save-city-btn');
    const openLibraryBtn = document.getElementById('open-library-btn');
    const importJsonBtn = document.getElementById('import-json-btn');
    const importJsonInput = document.getElementById('import-json-input');
    const exportPngBtn = document.getElementById('export-png-btn');
    const exportSvgBtn = document.getElementById('export-svg-btn');
    const exportMdBtn = document.getElementById('export-md-btn');
    const exportJsonBtn = document.getElementById('export-json-btn');
    const ioStatusMsg = document.getElementById('io-status-msg');

    const libraryModal = document.getElementById('library-modal');
    const libraryCloseBtn = document.getElementById('library-close-btn');
    const librarySaveCurrentBtn = document.getElementById('library-save-current-btn');
    const libraryImportBtn = document.getElementById('library-import-btn');
    const libraryListEl = document.getElementById('library-list');

    let ioStatusTimer = null;
    function showIoStatus(msg, isError) {
      if (!ioStatusMsg) return;
      ioStatusMsg.hidden = false;
      ioStatusMsg.classList.toggle('is-error', Boolean(isError));
      ioStatusMsg.textContent = msg;
      if (ioStatusTimer) clearTimeout(ioStatusTimer);
      ioStatusTimer = setTimeout(() => {
        ioStatusMsg.hidden = true;
      }, 4200);
    }

    function escapeHtmlLocal(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    async function refreshLibraryCount() {
      if (!openLibraryBtn || !CityGen.storage) return;
      try {
        const list = await CityGen.storage.listSavedCities();
        openLibraryBtn.textContent = list.length > 0 ? `Library (${list.length})` : 'Library';
      } catch (_) {
        openLibraryBtn.textContent = 'Library';
      }
    }

    function applyLoadedPayload(payload, opts) {
      const p = payload.params;
      seedInput.value = p.seed;
      if (CityGen.getEra(p.eraId)) {
        eraSelect.value = p.eraId;
        syncCulturesForEra();
      }
      if (foundingEraSelect) {
        const want = p.foundingEraId && p.foundingEraId !== p.eraId ? p.foundingEraId : 'same';
        foundingEraSelect.value = Array.from(foundingEraSelect.options).some((o) => o.value === want) ? want : 'same';
      }
      if (Array.from(cultureSelect.options).some((o) => o.value === p.cultureId)) {
        cultureSelect.value = p.cultureId;
      }
      if (Array.from(ageSelect.options).some((o) => o.value === p.settlementAge)) {
        ageSelect.value = p.settlementAge;
      }
      if (heritageSelect && Array.from(heritageSelect.options).some((o) => o.value === p.heritage)) {
        heritageSelect.value = p.heritage;
      }
      popInput.value = String(p.targetPopulation);
      syncPopulationControlsForEra({ scaleWithSlider: false });

      const featSet = new Set(p.terrainFeatures || []);
      terrainGrid.querySelectorAll('input[name="terrain"]').forEach((cb) => {
        cb.checked = featSet.has(cb.value);
        const chip = cb.closest('.terrain-chip');
        if (chip) chip.classList.toggle('is-checked', cb.checked);
      });

      if (Array.from(roleSelect.options).some((o) => o.value === p.role)) {
        roleSelect.value = p.role;
      }

      if (payload.view) {
        if (payload.view.themeId) {
          applyMapTheme(payload.view.themeId);
        }
        if (payload.view.layers && typeof payload.view.layers === 'object') {
          Object.keys(payload.view.layers).forEach((k) => {
            if (viewport.layers[k] !== undefined) {
              viewport.layers[k] = Boolean(payload.view.layers[k]);
            }
          });
          document.querySelectorAll('.viewport-layers [data-layer]').forEach((btn) => {
            const k = btn.getAttribute('data-layer');
            if (viewport.layers[k] !== undefined) {
              btn.classList.toggle('is-active', viewport.layers[k]);
            }
          });
        }
      }

      if (CityGen.overrides) {
        currentOverrides = CityGen.overrides.normalizeStore(payload.gmOverrides);
      }
      generateAndRender({ keepOverrides: true });
      if (!opts || !opts.silent) {
        showIoStatus(`Loaded "${payload.name}" (${p.seed}).`);
      }
    }

    async function renderLibraryModal() {
      if (!libraryListEl || !CityGen.storage) return;
      const list = await CityGen.storage.listSavedCities();
      if (list.length === 0) {
        libraryListEl.innerHTML =
          '<p class="empty-state">No saved settlements yet. Click "Save Current City" or import a .json file.</p>';
        return;
      }
      libraryListEl.innerHTML = list
        .map((entry) => {
          const sum = entry.summary || {};
          const p = entry.params || {};
          const popTxt = sum.population ? Number(sum.population).toLocaleString('en-US') : Number(p.targetPopulation || 0).toLocaleString('en-US');
          const dateTxt = entry.savedAt ? new Date(entry.savedAt).toLocaleDateString() : '';
          return `
            <div class="library-item">
              <div class="library-item-info">
                <div class="library-item-title">${escapeHtmlLocal(entry.name || p.seed)}</div>
                <div class="library-item-meta">
                  ${escapeHtmlLocal(sum.cultureShortName || p.cultureId || '')} · Pop. ${popTxt} · Seed <span class="mono">${escapeHtmlLocal(p.seed || '')}</span>${dateTxt ? ` · Saved ${escapeHtmlLocal(dateTxt)}` : ''}
                </div>
              </div>
              <div class="library-item-actions">
                <button type="button" class="btn btn-primary btn-xs" style="width:auto" data-lib-load="${escapeHtmlLocal(entry.id)}">Load</button>
                <button type="button" class="btn btn-secondary btn-xs" data-lib-json="${escapeHtmlLocal(entry.id)}" title="Download portable .json">JSON</button>
                <button type="button" class="btn btn-danger-ghost btn-xs" data-lib-del="${escapeHtmlLocal(entry.id)}" title="Delete from browser library">Del</button>
              </div>
            </div>
          `;
        })
        .join('');

      const byId = new Map(list.map((e) => [e.id, e]));
      libraryListEl.querySelectorAll('[data-lib-load]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = byId.get(btn.getAttribute('data-lib-load'));
          if (item) {
            applyLoadedPayload(item);
            if (libraryModal) libraryModal.hidden = true;
          }
        });
      });
      libraryListEl.querySelectorAll('[data-lib-json]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = byId.get(btn.getAttribute('data-lib-json'));
          if (item && CityGen.exporter) {
            const fname = `${CityGen.exporter.slugify(item.name)}.city.json`;
            CityGen.exporter.triggerDownload(fname, JSON.stringify(item, null, 2), 'application/json');
            showIoStatus(`Downloaded ${fname}`);
          }
        });
      });
      libraryListEl.querySelectorAll('[data-lib-del]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          await CityGen.storage.deleteCityFromLibrary(btn.getAttribute('data-lib-del'));
          await refreshLibraryCount();
          await renderLibraryModal();
        });
      });
    }

    async function handleSaveCurrent() {
      if (!currentState || !CityGen.storage) return;
      try {
        const payload = CityGen.storage.buildSavePayload(currentState, {
          themeId: viewport.themeId,
          layers: viewport.layers,
          foundingEraId: currentTimeline && currentTimeline.foundingEraId,
          gmOverrides: currentOverrides
        });
        await CityGen.storage.saveCityToLibrary(payload);
        await refreshLibraryCount();
        if (libraryModal && !libraryModal.hidden) {
          await renderLibraryModal();
        }
        showIoStatus(`Saved "${payload.name}" to offline library.`);
      } catch (err) {
        showIoStatus(`Save failed: ${err.message}`, true);
      }
    }

    if (saveCityBtn) saveCityBtn.addEventListener('click', handleSaveCurrent);
    if (librarySaveCurrentBtn) librarySaveCurrentBtn.addEventListener('click', handleSaveCurrent);

    if (openLibraryBtn) {
      openLibraryBtn.addEventListener('click', async () => {
        if (!libraryModal) return;
        libraryModal.hidden = false;
        await renderLibraryModal();
      });
    }
    if (libraryCloseBtn) {
      libraryCloseBtn.addEventListener('click', () => {
        if (libraryModal) libraryModal.hidden = true;
      });
    }
    if (libraryModal) {
      libraryModal.addEventListener('click', (e) => {
        if (e.target === libraryModal) libraryModal.hidden = true;
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !libraryModal.hidden) libraryModal.hidden = true;
      });
    }

    function triggerImportPicker() {
      if (importJsonInput) {
        importJsonInput.value = '';
        importJsonInput.click();
      }
    }
    if (importJsonBtn) importJsonBtn.addEventListener('click', triggerImportPicker);
    if (libraryImportBtn) libraryImportBtn.addEventListener('click', triggerImportPicker);

    if (importJsonInput) {
      importJsonInput.addEventListener('change', () => {
        const file = importJsonInput.files && importJsonInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const parsed = JSON.parse(String(reader.result || ''));
            const check = CityGen.storage.validateSavePayload(parsed);
            if (!check.ok) {
              showIoStatus(check.error, true);
              return;
            }
            applyLoadedPayload(check.payload);
            await CityGen.storage.saveCityToLibrary(check.payload);
            await refreshLibraryCount();
            if (libraryModal && !libraryModal.hidden) {
              libraryModal.hidden = true;
            }
          } catch (err) {
            showIoStatus(`Invalid JSON file: ${err.message}`, true);
          }
        };
        reader.readAsText(file);
      });
    }

    if (exportPngBtn) {
      exportPngBtn.addEventListener('click', () => {
        if (!currentState || !CityGen.exporter) return;
        const fname = CityGen.exporter.exportMapPNG(viewport, currentState, { width: 2400, height: 1800 });
        showIoStatus(`Exported High-DPI PNG (${fname}).`);
      });
    }

    if (exportSvgBtn) {
      exportSvgBtn.addEventListener('click', () => {
        if (!currentState || !CityGen.exporter) return;
        const svg = CityGen.exporter.generateMapSVG(currentState, {
          themeId: viewport.themeId,
          layers: viewport.layers
        });
        const cityName = (currentState.buildingData && currentState.buildingData.settlementName) || currentState.manifest.meta.seed;
        const fname = `${CityGen.exporter.slugify(cityName)}-${viewport.themeId}.svg`;
        CityGen.exporter.triggerDownload(fname, svg, 'image/svg+xml;charset=utf-8');
        showIoStatus(`Exported Vector SVG (${fname}).`);
      });
    }

    if (exportMdBtn) {
      exportMdBtn.addEventListener('click', () => {
        if (!currentState || !CityGen.exporter) return;
        const md = CityGen.exporter.generateMarkdownNotes(currentState);
        const cityName = (currentState.buildingData && currentState.buildingData.settlementName) || currentState.manifest.meta.seed;
        const fname = `${CityGen.exporter.slugify(cityName)}-gm-notes.md`;
        CityGen.exporter.triggerDownload(fname, md, 'text/markdown;charset=utf-8');
        showIoStatus(`Exported Obsidian Markdown (${fname}).`);
      });
    }

    if (exportJsonBtn) {
      exportJsonBtn.addEventListener('click', () => {
        if (!currentState || !CityGen.storage || !CityGen.exporter) return;
        const payload = CityGen.storage.buildSavePayload(currentState, {
          themeId: viewport.themeId,
          layers: viewport.layers,
          foundingEraId: currentTimeline && currentTimeline.foundingEraId,
          gmOverrides: currentOverrides
        });
        const fname = `${CityGen.exporter.slugify(payload.name)}.city.json`;
        CityGen.exporter.triggerDownload(fname, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
        showIoStatus(`Exported portable save (${fname}).`);
      });
    }

    // --- Phase 5C: Multi-Story Tactical Building Floorplan Modal ---
    const fpModal = document.getElementById('floorplan-modal');
    const fpTitle = document.getElementById('floorplan-title');
    const fpSubtitle = document.getElementById('floorplan-subtitle');
    const fpCloseBtn = document.getElementById('floorplan-close-btn');
    const fpTabs = document.getElementById('floorplan-tabs');
    const fpCanvas = document.getElementById('floorplan-canvas');
    const fpHoverPill = document.getElementById('fp-hover-pill');
    const fpSidebar = document.getElementById('floorplan-sidebar');
    const fpToggleGrid = document.getElementById('fp-toggle-grid');
    const fpToggleYard = document.getElementById('fp-toggle-yard');
    const fpToggleProps = document.getElementById('fp-toggle-props');
    const fpToggleLabels = document.getElementById('fp-toggle-labels');
    const fpToggleTokens = document.getElementById('fp-toggle-tokens');
    const fpExportPng = document.getElementById('fp-export-png');
    const fpExportSvg = document.getElementById('fp-export-svg');

    let activeFloorplan = null;
    let activeFloorIndex = 0;
    let activeFpFactions = [];
    let activeFpMetrics = null;
    let fpSelected = null;
    let fpHovered = null;
    const fpOpts = { showGrid: true, showYard: true, showProps: true, showLabels: true, showTokens: true };

    function formatFpHitLabel(hit) {
      if (!hit || !hit.item) return '';
      if (hit.type === 'token') {
        return `${hit.item.name} (${hit.item.initials}) · ${hit.item.occupation}`;
      }
      if (hit.type === 'prop') {
        const info = CityGen.ui.floorplan.describeProp(hit.item);
        return `${info.label} · ${info.kind}`;
      }
      if (hit.type === 'door') {
        const info = CityGen.ui.floorplan.describeDoor(hit.item);
        return info.label;
      }
      if (hit.type === 'embedded_building') {
        return `${hit.item.name} (${hit.item.typeName}) · Click to inspect / open interior`;
      }
      if (hit.type === 'tower') {
        return `${hit.item.name} · Curtain Wall Bastion`;
      }
      if (hit.type === 'room') {
        return `${hit.item.name} (${Math.round(hit.item.w * activeFloorplan.cellFeet)} × ${Math.round(hit.item.h * activeFloorplan.cellFeet)} ft)`;
      }
      if (hit.type === 'yard') {
        return `${hit.item.name} · Exterior Parcel`;
      }
      return '';
    }

    function renderFpSelectionCard() {
      if (!fpSelected || !fpSelected.item || !activeFloorplan) return '';
      const { type, item, room } = fpSelected;

      if (type === 'token') {
        return `
          <div class="fp-selected-card">
            <div class="io-section-label">Selected Citizen (${escapeHtmlLocal(item.initials)})</div>
            <div class="fp-room-name">${escapeHtmlLocal(item.name)}</div>
            <div class="fp-room-meta">${escapeHtmlLocal(item.occupation)}${item.socialClass ? ` · ${escapeHtmlLocal(item.socialClass)}` : ''}</div>
            ${item.cultureName || item.religion ? `<div class="fp-room-meta">${escapeHtmlLocal(item.cultureName || '')}${item.religion ? ` · ${escapeHtmlLocal(item.religion)}` : ''}</div>` : ''}
            ${room ? `<div class="fp-room-meta">Location: <strong>${escapeHtmlLocal(room.name)}</strong></div>` : ''}
            ${item.hook ? `<div class="fp-room-meta" style="margin-top:4px;font-style:italic">${escapeHtmlLocal(item.hook)}</div>` : ''}
            <button type="button" class="btn btn-primary btn-xs" style="margin-top:7px" data-fp-inspect-person="${escapeHtmlLocal(item.id)}">Inspect Citizen Profile →</button>
          </div>
        `;
      }

      if (type === 'prop') {
        const info = CityGen.ui.floorplan.describeProp(item);
        const wFt = Number((item.w * activeFloorplan.cellFeet).toFixed(1));
        const hFt = Number((item.h * activeFloorplan.cellFeet).toFixed(1));
        let stairBtn = '';
        if (item.type === 'elevator' && activeFloorplan.floors.length > 1) {
          stairBtn = `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:7px">${activeFloorplan.floors
            .map((fl, idx) =>
              idx === activeFloorIndex
                ? ''
                : `<button type="button" class="btn btn-secondary btn-xs" data-fp-jump-floor="${idx}">${escapeHtmlLocal(fl.label)}</button>`
            )
            .join('')}</div>`;
        } else if (item.type === 'stairs_up' && activeFloorIndex < activeFloorplan.floors.length - 1) {
          const nextFl = activeFloorplan.floors[activeFloorIndex + 1];
          stairBtn = `<button type="button" class="btn btn-primary btn-xs" style="margin-top:7px" data-fp-jump-floor="${activeFloorIndex + 1}">Go Up to ${escapeHtmlLocal(nextFl.label)} ▲</button>`;
        } else if (item.type === 'stairs_down' && activeFloorIndex > 0) {
          const prevFl = activeFloorplan.floors[activeFloorIndex - 1];
          stairBtn = `<button type="button" class="btn btn-primary btn-xs" style="margin-top:7px" data-fp-jump-floor="${activeFloorIndex - 1}">Go Down to ${escapeHtmlLocal(prevFl.label)} ▼</button>`;
        }
        return `
          <div class="fp-selected-card">
            <div class="io-section-label">${escapeHtmlLocal(info.kind)}</div>
            <div class="fp-room-name">${escapeHtmlLocal(info.label)}</div>
            <div class="fp-room-meta">${wFt} × ${hFt} ft${room ? ` · in ${escapeHtmlLocal(room.name)}` : ''}</div>
            <div class="fp-room-meta" style="margin-top:4px;color:var(--ink-primary)">${escapeHtmlLocal(info.note)}</div>
            ${stairBtn}
          </div>
        `;
      }

      if (type === 'door') {
        const info = CityGen.ui.floorplan.describeDoor(item);
        return `
          <div class="fp-selected-card">
            <div class="io-section-label">Doorway / Portal</div>
            <div class="fp-room-name">${escapeHtmlLocal(info.label)}</div>
            <div class="fp-room-meta" style="margin-top:4px;color:var(--ink-primary)">${escapeHtmlLocal(info.note)}</div>
          </div>
        `;
      }

      if (type === 'embedded_building') {
        return `
          <div class="fp-selected-card">
            <div class="io-section-label">Placed City Structure Inside Landmark</div>
            <div class="fp-room-name">${escapeHtmlLocal(item.name)}</div>
            <div class="fp-room-meta">${escapeHtmlLocal(item.typeName)} · ${escapeHtmlLocal(item.category || 'civic')} · Shape: ${escapeHtmlLocal(item.shape || 'rect')}</div>
            <div class="fp-room-meta" style="margin-top:4px;color:var(--ink-primary)">Real map structure projected at its exact relative position and orientation inside ${escapeHtmlLocal(activeFloorplan.buildingName)}.</div>
            <button type="button" class="btn btn-primary btn-xs" style="margin-top:7px" data-fp-open-embedded="${escapeHtmlLocal(item.buildingId)}">Open Building Interior Floorplan →</button>
          </div>
        `;
      }

      if (type === 'tower') {
        return `
          <div class="fp-selected-card">
            <div class="io-section-label">Curtain Wall Bastion Tower</div>
            <div class="fp-room-name">${escapeHtmlLocal(item.name)}</div>
            <div class="fp-room-meta" style="margin-top:4px;color:var(--ink-primary)">Stone watchtower anchored directly on the hilltop curtain wall vertex with flanking sightlines along adjacent ramparts.</div>
          </div>
        `;
      }

      if (type === 'room') {
        const wFt = item.w * activeFloorplan.cellFeet;
        const hFt = item.h * activeFloorplan.cellFeet;
        const propsTxt = (item.props || []).map((p) => p.label).filter(Boolean).join(', ') || 'Open floor space';
        return `
          <div class="fp-selected-card">
            <div class="io-section-label">Selected Room</div>
            <div class="fp-room-name">${escapeHtmlLocal(item.name)}</div>
            <div class="fp-room-meta">${wFt} × ${hFt} ft (${item.w}×${item.h} squares)</div>
            <div class="fp-room-meta" style="margin-top:4px"><strong>Features:</strong> ${escapeHtmlLocal(propsTxt)}</div>
          </div>
        `;
      }

      if (type === 'yard') {
        const parcel = activeFloorplan.parcel;
        const wFt = item.w * activeFloorplan.cellFeet;
        const hFt = item.h * activeFloorplan.cellFeet;
        const encLabel = parcel && parcel.enclosure ? parcel.enclosure.label : 'Open boundary';
        return `
          <div class="fp-selected-card">
            <div class="io-section-label">Exterior Parcel Zone</div>
            <div class="fp-room-name">${escapeHtmlLocal(item.name)}</div>
            <div class="fp-room-meta">${wFt} × ${hFt} ft (${item.w}×${item.h} squares)</div>
            <div class="fp-room-meta" style="margin-top:4px"><strong>Boundary:</strong> ${escapeHtmlLocal(encLabel)}</div>
          </div>
        `;
      }

      return '';
    }

    function renderActiveFloorplan() {
      if (!activeFloorplan || !fpCanvas || !CityGen.ui.floorplan) return;
      const floor = activeFloorplan.floors[activeFloorIndex] || activeFloorplan.floors[0];
      activeFpMetrics = CityGen.ui.floorplan.renderFloorplanCanvas(fpCanvas, activeFloorplan, activeFloorIndex, {
        themeId: viewport.themeId,
        showGrid: fpOpts.showGrid,
        showYard: fpOpts.showYard,
        showProps: fpOpts.showProps,
        showLabels: fpOpts.showLabels,
        showTokens: fpOpts.showTokens,
        selected: fpSelected,
        hovered: fpHovered
      });

      if (fpTabs) {
        fpTabs.innerHTML = activeFloorplan.floors
          .map(
            (fl, idx) =>
              `<button type="button" class="tool-btn${idx === activeFloorIndex ? ' is-active' : ''}" data-fp-floor="${idx}">${escapeHtmlLocal(fl.label)}</button>`
          )
          .join('');
        fpTabs.querySelectorAll('[data-fp-floor]').forEach((btn) => {
          btn.addEventListener('click', () => {
            activeFloorIndex = Number(btn.getAttribute('data-fp-floor')) || 0;
            fpSelected = null;
            fpHovered = null;
            if (fpHoverPill) fpHoverPill.hidden = true;
            renderActiveFloorplan();
          });
        });
      }

      if (fpSidebar && floor) {
        const selCardHtml = renderFpSelectionCard();
        const facNotes = activeFpFactions
          .map(
            (f) =>
              `<div class="note-box"><strong>${escapeHtmlLocal(f.name)}</strong>${f.hqBuildingId === activeFloorplan.buildingId ? ' (HQ)' : ''}: ${escapeHtmlLocal(f.secret || f.agenda)}</div>`
          )
          .join('');
        const roomCards = floor.rooms
          .map((rm) => {
            const wFt = rm.w * activeFloorplan.cellFeet;
            const hFt = rm.h * activeFloorplan.cellFeet;
            const isRmSel = fpSelected && fpSelected.type === 'room' && fpSelected.item && fpSelected.item.id === rm.id;
            const occHtml = (rm.occupants || [])
              .map((o) => {
                const isTokSel = fpSelected && fpSelected.type === 'token' && fpSelected.item && fpSelected.item.id === o.id;
                return `<button type="button" class="fp-occ-pill${isTokSel ? ' is-selected' : ''}" data-fp-select-token="${escapeHtmlLocal(o.id)}" title="${escapeHtmlLocal(o.occupation)}"><strong>${escapeHtmlLocal(o.initials)}</strong> ${escapeHtmlLocal(o.name)}</button>`;
              })
              .join('');
            const propNames = Array.from(new Set((rm.props || []).map((p) => p.label).filter(Boolean))).join(', ');
            return `
              <div class="fp-room-card${isRmSel ? ' is-selected' : ''}">
                <div class="fp-room-name">${escapeHtmlLocal(rm.name)}</div>
                <div class="fp-room-meta">${wFt} × ${hFt} ft (${rm.w}×${rm.h} sq)${propNames ? ` · ${escapeHtmlLocal(propNames)}` : ''}</div>
                ${occHtml ? `<div>${occHtml}</div>` : ''}
              </div>
            `;
          })
          .join('');

        const yardCardHtml =
          fpOpts.showYard && activeFloorplan.parcel
            ? (() => {
                const prc = activeFloorplan.parcel;
                const yProps = (prc.props || []).map((p) => p.label).filter(Boolean);
                return `
                  <div class="fp-room-card">
                    <div class="fp-room-name">Parcel &amp; Yard (${prc.totalWidthFeet} × ${prc.totalDepthFeet} ft total)</div>
                    <div class="fp-room-meta">${escapeHtmlLocal(prc.enclosure ? prc.enclosure.label : 'Open Lot')} · Street: ${escapeHtmlLocal(activeFloorplan.streetName || 'City Street')}</div>
                    ${yProps.length ? `<div class="fp-room-meta" style="margin-top:3px"><strong>Yard Features:</strong> ${escapeHtmlLocal(yProps.join(', '))}</div>` : ''}
                  </div>
                `;
              })()
            : '';

        const histNoteHtml =
          activeFloorplan.history && activeFloorplan.history.length > 0
            ? `
              <div class="fp-room-card">
                <div class="io-section-label">Architectural History (${escapeHtmlLocal(activeFloorplan.status === 'surviving' ? 'Surviving' : 'Repurposed')})</div>
                ${activeFloorplan.repurposedFrom ? `<div class="fp-room-name">Formerly ${escapeHtmlLocal(activeFloorplan.repurposedFrom)}</div>` : ''}
                ${activeFloorplan.history
                  .map(
                    (h) =>
                      `<div class="fp-room-meta" style="margin-top:3px"><strong>${escapeHtmlLocal(h.era)}:</strong> ${escapeHtmlLocal(h.event)}</div>`
                  )
                  .join('')}
              </div>
            `
            : '';

        const embeddedCards =
          Array.isArray(floor.embeddedBuildings) && floor.embeddedBuildings.length > 0
            ? `
              <div class="io-section-label" style="margin-top:6px">Placed City Buildings Inside Landmark (${floor.embeddedBuildings.length})</div>
              ${floor.embeddedBuildings
                .map(
                  (eb) => `
                  <div class="fp-room-card">
                    <div class="fp-room-name">${escapeHtmlLocal(eb.name)}</div>
                    <div class="fp-room-meta">${escapeHtmlLocal(eb.typeName)} · Shape: ${escapeHtmlLocal(eb.shape)}</div>
                    <button type="button" class="btn btn-secondary btn-xs" style="margin-top:5px" data-fp-open-embedded="${escapeHtmlLocal(eb.buildingId)}">Open Interior Floorplan →</button>
                  </div>
                `
                )
                .join('')}
            `
            : '';

        const gmNoteFpHtml = activeFloorplan.gmNotes
          ? `<div class="gm-notes-preview"><strong>GM Notes:</strong> ${escapeHtmlLocal(activeFloorplan.gmNotes).replace(/\n/g, '<br>')}</div>`
          : '';

        fpSidebar.innerHTML = `
          ${selCardHtml}
          <div class="io-section-label">${escapeHtmlLocal(floor.label)} · ${escapeHtmlLocal(floor.subtitle || '')}</div>
          ${gmNoteFpHtml}
          ${histNoteHtml}
          ${facNotes}
          ${embeddedCards}
          ${roomCards}
          ${yardCardHtml}
        `;

        fpSidebar.querySelectorAll('[data-fp-open-embedded]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const bid = btn.getAttribute('data-fp-open-embedded');
            const targetBld =
              currentState &&
              currentState.buildingData &&
              currentState.buildingData.buildings.find((b) => b.id === bid);
            if (targetBld) {
              openBuildingFloorplan(targetBld);
            }
          });
        });

        fpSidebar.querySelectorAll('[data-fp-select-token]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const pid = btn.getAttribute('data-fp-select-token');
            for (const rm of floor.rooms) {
              const found = (rm.occupants || []).find((o) => o.id === pid);
              if (found) {
                fpSelected = { type: 'token', item: found, room: rm };
                renderActiveFloorplan();
                break;
              }
            }
          });
        });

        fpSidebar.querySelectorAll('[data-fp-inspect-person]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const pid = btn.getAttribute('data-fp-inspect-person');
            const p = currentState && currentState.populationData && currentState.populationData.peopleById.get(pid);
            if (p) {
              if (fpModal) fpModal.hidden = true;
              openSelection('person', p, true);
            }
          });
        });

        fpSidebar.querySelectorAll('[data-fp-jump-floor]').forEach((btn) => {
          btn.addEventListener('click', () => {
            activeFloorIndex = Number(btn.getAttribute('data-fp-jump-floor')) || 0;
            fpSelected = null;
            fpHovered = null;
            renderActiveFloorplan();
          });
        });
      }
    }

    if (fpCanvas) {
      fpCanvas.addEventListener('pointermove', (e) => {
        if (!activeFloorplan || !activeFpMetrics || !CityGen.ui.floorplan) return;
        const rect = fpCanvas.getBoundingClientRect();
        const hit = CityGen.ui.floorplan.hitTestFloorplan(
          activeFloorplan,
          activeFloorIndex,
          e.clientX - rect.left,
          e.clientY - rect.top,
          activeFpMetrics,
          fpOpts
        );
        const hitKey = (h) => (h && h.item ? `${h.type}:${h.item.id || `${h.item.type}:${h.item.x}:${h.item.y}`}` : '');
        const prevKey = hitKey(fpHovered);
        const nextKey = hitKey(hit);
        if (prevKey !== nextKey) {
          fpHovered = hit;
          fpCanvas.style.cursor = hit ? 'pointer' : 'default';
          if (fpHoverPill) {
            if (hit) {
              fpHoverPill.hidden = false;
              fpHoverPill.textContent = formatFpHitLabel(hit);
            } else {
              fpHoverPill.hidden = true;
            }
          }
          // Re-render canvas only on hover change (keep sidebar scroll untouched)
          activeFpMetrics = CityGen.ui.floorplan.renderFloorplanCanvas(fpCanvas, activeFloorplan, activeFloorIndex, {
            themeId: viewport.themeId,
            showGrid: fpOpts.showGrid,
            showYard: fpOpts.showYard,
            showProps: fpOpts.showProps,
            showLabels: fpOpts.showLabels,
            showTokens: fpOpts.showTokens,
            selected: fpSelected,
            hovered: fpHovered
          });
        }
      });

      fpCanvas.addEventListener('pointerleave', () => {
        if (fpHovered) {
          fpHovered = null;
          if (fpHoverPill) fpHoverPill.hidden = true;
          if (activeFloorplan) {
            activeFpMetrics = CityGen.ui.floorplan.renderFloorplanCanvas(fpCanvas, activeFloorplan, activeFloorIndex, {
              themeId: viewport.themeId,
              showGrid: fpOpts.showGrid,
              showYard: fpOpts.showYard,
              showProps: fpOpts.showProps,
              showLabels: fpOpts.showLabels,
              showTokens: fpOpts.showTokens,
              selected: fpSelected,
              hovered: null
            });
          }
        }
      });

      fpCanvas.addEventListener('click', (e) => {
        if (!activeFloorplan || !activeFpMetrics || !CityGen.ui.floorplan) return;
        const rect = fpCanvas.getBoundingClientRect();
        const hit = CityGen.ui.floorplan.hitTestFloorplan(
          activeFloorplan,
          activeFloorIndex,
          e.clientX - rect.left,
          e.clientY - rect.top,
          activeFpMetrics,
          fpOpts
        );
        fpSelected = hit;
        renderActiveFloorplan();
      });
    }

    function openBuildingFloorplan(building) {
      if (!currentState || !building || !CityGen.sim.generateFloorplan || !fpModal) return;
      const occupants = currentState.populationData
        ? currentState.populationData.getBuildingOccupants(building.id)
        : { staff: [], residents: [] };
      activeFpFactions = currentState.factionData
        ? currentState.factionData.getFactionsForBuilding(building.id)
        : [];
      activeFloorplan = CityGen.sim.generateFloorplan({
        building,
        manifest: currentState.manifest,
        occupants,
        factions: activeFpFactions
      });
      activeFloorIndex = activeFloorplan.defaultFloorIndex || 0;
      fpSelected = null;
      fpHovered = null;
      if (fpHoverPill) fpHoverPill.hidden = true;

      if (fpTitle) fpTitle.textContent = `${building.name} — Tactical Floorplan`;
      if (fpSubtitle) {
        const storyTag =
          activeFloorplan.totalStories && activeFloorplan.totalStories > activeFloorplan.floors.length
            ? `${activeFloorplan.totalStories}-story (${activeFloorplan.floors.length} playable levels)`
            : `${activeFloorplan.floors.length} ${activeFloorplan.floors.length === 1 ? 'level' : 'levels'}`;
        fpSubtitle.textContent = `${building.typeName} · ${activeFloorplan.cols}×${activeFloorplan.rows} sq (${activeFloorplan.widthFeet}×${activeFloorplan.depthFeet} ft) · ${storyTag} · Shape: ${activeFloorplan.footprintShape} · Era: ${activeFloorplan.originEra}`;
      }

      fpModal.hidden = false;
      requestAnimationFrame(() => renderActiveFloorplan());
    }

    function openLandmarkFloorplan(landmark) {
      if (!currentState || !landmark || !CityGen.sim.generateLandmarkFloorplan || !fpModal) return;
      activeFpFactions = [];
      activeFloorplan = CityGen.sim.generateLandmarkFloorplan({
        landmark,
        manifest: currentState.manifest,
        layout: currentState.layout,
        buildingData: currentState.buildingData,
        populationData: currentState.populationData,
        factionData: currentState.factionData
      });
      activeFloorIndex = activeFloorplan.defaultFloorIndex || 0;
      fpSelected = null;
      fpHovered = null;
      if (fpHoverPill) fpHoverPill.hidden = true;

      if (fpTitle) fpTitle.textContent = `${landmark.name} — Tactical Landmark Map`;
      if (fpSubtitle) {
        fpSubtitle.textContent = `${activeFloorplan.typeName} · ${activeFloorplan.cols}×${activeFloorplan.rows} sq (${activeFloorplan.widthFeet}×${activeFloorplan.depthFeet} ft) · ${activeFloorplan.floors.length} ${activeFloorplan.floors.length === 1 ? 'level' : 'levels'} · Era: ${activeFloorplan.originEra}`;
      }

      fpModal.hidden = false;
      requestAnimationFrame(() => renderActiveFloorplan());
    }

    if (fpCloseBtn) {
      fpCloseBtn.addEventListener('click', () => {
        if (fpModal) fpModal.hidden = true;
      });
    }
    if (fpModal) {
      fpModal.addEventListener('click', (e) => {
        if (e.target === fpModal) fpModal.hidden = true;
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !fpModal.hidden) fpModal.hidden = true;
      });
    }
    window.addEventListener('resize', () => {
      if (fpModal && !fpModal.hidden && activeFloorplan) renderActiveFloorplan();
    });

    function bindFpToggle(btn, key) {
      if (!btn) return;
      btn.addEventListener('click', () => {
        fpOpts[key] = !fpOpts[key];
        btn.classList.toggle('is-active', fpOpts[key]);
        renderActiveFloorplan();
      });
    }
    bindFpToggle(fpToggleGrid, 'showGrid');
    bindFpToggle(fpToggleYard, 'showYard');
    bindFpToggle(fpToggleProps, 'showProps');
    bindFpToggle(fpToggleLabels, 'showLabels');
    bindFpToggle(fpToggleTokens, 'showTokens');

    if (fpExportPng) {
      fpExportPng.addEventListener('click', () => {
        if (!activeFloorplan || !CityGen.ui.floorplan) return;
        const fname = CityGen.ui.floorplan.exportFloorplanPNG(activeFloorplan, activeFloorIndex, {
          themeId: viewport.themeId,
          showGrid: fpOpts.showGrid,
          showYard: fpOpts.showYard,
          showProps: fpOpts.showProps,
          showLabels: fpOpts.showLabels,
          showTokens: fpOpts.showTokens,
          pxPerSquare: 140
        });
        showIoStatus(`Exported VTT PNG (${fname}).`);
      });
    }

    if (fpExportSvg) {
      fpExportSvg.addEventListener('click', () => {
        if (!activeFloorplan || !CityGen.ui.floorplan || !CityGen.exporter) return;
        const floor = activeFloorplan.floors[activeFloorIndex] || activeFloorplan.floors[0];
        const svg = CityGen.ui.floorplan.generateFloorplanSVG(activeFloorplan, activeFloorIndex, {
          themeId: viewport.themeId,
          showGrid: fpOpts.showGrid,
          showYard: fpOpts.showYard,
          showProps: fpOpts.showProps,
          showLabels: fpOpts.showLabels
        });
        const fname = `${CityGen.exporter.slugify(`${activeFloorplan.buildingName}-${floor.label}`)}.svg`;
        CityGen.exporter.triggerDownload(fname, svg, 'image/svg+xml;charset=utf-8');
        showIoStatus(`Exported Floorplan SVG (${fname}).`);
      });
    }

    refreshLibraryCount();

    selfTestBtn.addEventListener('click', () => {
      const results = runBrowserSelfTest();
      const allPassed = results.every((r) => r.pass);
      selfTestOut.hidden = false;
      selfTestOut.classList.toggle('is-fail', !allPassed);
      selfTestOut.textContent = results
        .map((r) => `${r.pass ? 'PASS' : 'FAIL'} · ${r.name}`)
        .join('\n');
    });

    const restoredSession = CityGen.storage && CityGen.storage.loadActiveSession();
    if (restoredSession) {
      applyLoadedPayload(restoredSession, { silent: true });
    } else {
      generateAndRender();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})(globalThis.CityGen = globalThis.CityGen || {});
