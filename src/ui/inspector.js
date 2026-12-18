/**
 * Right-pane Inspector renderer for City Census, Culture/Age Profile,
 * Regional Trade (Exports/Imports), and Inter-Settlement Relationships.
 */
(function (CityGen) {
  'use strict';

  function fmt(num) {
    return Number(num || 0).toLocaleString('en-US');
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function titleCaseRole(roleId) {
    const entry = (CityGen.sim.ROLE_CATALOG || []).find((r) => r.id === roleId);
    return entry ? entry.label : roleId;
  }

  const WORKFORCE_COLORS = [
    '#9a3412',
    '#0f766e',
    '#b45309',
    '#475569',
    '#3730a3',
    '#0369a1',
    '#65a30d'
  ];

  function renderTradeList(items) {
    if (!items || items.length === 0) {
      return '<p class="empty-state">None</p>';
    }
    return `
      <div class="trade-list">
        ${items
          .map((item) => {
            const pillCls = item.strength === 'Major' ? 'strength-major' : 'strength-moderate';
            return `
              <div class="trade-item">
                <div class="trade-item-top">
                  <span>${escapeHtml(item.good)}</span>
                  <span class="strength-pill ${pillCls}">${escapeHtml(item.strength)}</span>
                </div>
                <div class="trade-reason">${escapeHtml(item.reason)}</div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function renderNeighbors(neighbors) {
    if (!neighbors || neighbors.length === 0) {
      return '<p class="empty-state">No regional ties generated.</p>';
    }
    return `
      <div class="neighbor-list">
        ${neighbors
          .map((nb) => {
            const stanceCls = `stance-${nb.stance || 'neutral'}`;
            const cultureTag = nb.isForeign
              ? `${escapeHtml(nb.cultureShortName)} (Foreign)`
              : escapeHtml(nb.cultureShortName);
            return `
              <div class="neighbor-card">
                <div class="neighbor-head">
                  <span class="neighbor-name">${escapeHtml(nb.name)}</span>
                  <span class="stance-pill ${stanceCls}">${escapeHtml(nb.relationship)}</span>
                </div>
                <div class="neighbor-meta">
                  <span><strong>${escapeHtml(nb.compass)}</strong> · ${nb.distanceDays}d via ${escapeHtml(nb.routeLabel)}</span>
                  <span>· ${escapeHtml(nb.neighborType)}</span>
                  <span>· ${cultureTag}</span>
                </div>
                <div class="neighbor-trade">
                  <span>Imports ← <strong>${escapeHtml(nb.sends)}</strong></span>
                  &nbsp;|&nbsp;
                  <span>Exports → <strong>${escapeHtml(nb.receives)}</strong></span>
                </div>
                <div class="neighbor-hook">${escapeHtml(nb.hook)}</div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function renderInspector(container, subtitleEl, badgeEl, manifest, region) {
    if (!manifest) {
      container.innerHTML = '<p class="empty-state">No settlement generated yet.</p>';
      return;
    }

    const {
      meta,
      summary,
      fortifications,
      security,
      housing,
      socialClasses,
      workforceBreakdown,
      buildingsByCategory,
      modifierLog,
      notes
    } = manifest;

    if (subtitleEl) {
      subtitleEl.textContent = `${summary.tierLabel} · ~${fmt(meta.ageYears)} yrs old · ${meta.seed}`;
    }
    if (badgeEl) {
      badgeEl.textContent = `${meta.cultureShortName} · ${meta.eraName.split(' ')[0]}`;
    }

    const terrainTags = meta.terrainFeatures.length
      ? meta.terrainFeatures.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')
      : '<span class="tag">none selected</span>';

    const roleNote =
      meta.requestedRole === 'auto'
        ? `${titleCaseRole(meta.effectiveRole)} (inferred)`
        : titleCaseRole(meta.effectiveRole);

    const childPct = ((summary.ageGroups.children / summary.population) * 100).toFixed(1);
    const adultPct = ((summary.ageGroups.adults / summary.population) * 100).toFixed(1);
    const elderPct = ((summary.ageGroups.elders / summary.population) * 100).toFixed(1);

    const wfTotal = Math.max(1, summary.workforceTotalReconciled);
    const wfBarHtml = workforceBreakdown
      .filter((s) => s.workers > 0)
      .map((s, idx) => {
        const pct = (s.workers / wfTotal) * 100;
        const color = WORKFORCE_COLORS[idx % WORKFORCE_COLORS.length];
        return `<div class="bar-seg" style="width:${pct.toFixed(2)}%;background:${color}" title="${escapeHtml(s.label)}: ${fmt(s.workers)} (${pct.toFixed(1)}%)"></div>`;
      })
      .join('');

    const wfRowsHtml = workforceBreakdown
      .map((s, idx) => {
        const pct = ((s.workers / wfTotal) * 100).toFixed(1);
        const color = WORKFORCE_COLORS[idx % WORKFORCE_COLORS.length];
        return `
          <div class="stat-row">
            <span class="stat-key"><span class="legend-dot" style="background:${color}"></span>${escapeHtml(s.label)}</span>
            <span class="stat-val">${fmt(s.workers)} <span style="color:#64748b;font-weight:400">(${pct}%)</span></span>
          </div>
        `;
      })
      .join('');

    const classRowsHtml = socialClasses
      .map(
        (sc) => `
        <div class="stat-row">
          <span class="stat-key">${escapeHtml(sc.label)}</span>
          <span class="stat-val">${fmt(sc.count)} <span style="color:#64748b;font-weight:400">(${sc.share}%)</span></span>
        </div>
      `
      )
      .join('');

    const categoriesHtml = buildingsByCategory
      .map((cat, idx) => {
        const openAttr = idx < 2 ? ' open' : '';
        const rows = cat.items
          .map((b) => {
            let modBadge = '';
            if (b.modifierFactor !== 1) {
              const cls = b.modifierFactor < 1 ? 'mod-pill is-down' : 'mod-pill';
              modBadge = `<span class="${cls}" title="${escapeHtml(b.modifierReasons.join(', '))}">×${b.modifierFactor}</span>`;
            }
            const latin = b.classicalName
              ? `<span class="latin-sub">${escapeHtml(b.classicalName)}</span>`
              : '';
            return `
              <tr>
                <td>${escapeHtml(b.name)}${modBadge}${latin}</td>
                <td class="num">${fmt(b.count)}</td>
                <td class="num">${fmt(b.workers)}</td>
              </tr>
            `;
          })
          .join('');

        return `
          <details class="category-group"${openAttr}>
            <summary class="category-summary">
              <span>${escapeHtml(cat.label)}</span>
              <span class="category-counts">${fmt(cat.buildingCount)} bld · ${fmt(cat.workerCount)} staff</span>
            </summary>
            <table class="building-table">
              <thead>
                <tr>
                  <th>Structure / Trade</th>
                  <th class="num">Qty</th>
                  <th class="num">Staff</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          </details>
        `;
      })
      .join('');

    const notesHtml = notes.length
      ? `<div class="note-box">${notes.map((n) => `<div>${escapeHtml(n)}</div>`).join('')}</div>`
      : '';

    const regionTradeHtml = region
      ? `
        <section class="section-card">
          <h3 class="section-title">Regional Trade Balance</h3>
          <div class="trade-columns">
            <div>
              <h4 class="trade-subheading">Primary Exports</h4>
              ${renderTradeList(region.exports)}
            </div>
            <div>
              <h4 class="trade-subheading">Primary Imports</h4>
              ${renderTradeList(region.imports)}
            </div>
          </div>
        </section>

        <section class="section-card">
          <h3 class="section-title">
            <span>Regional Neighbors &amp; Routes</span>
            <span class="mono" style="font-weight:500">${region.neighbors.length} links</span>
          </h3>
          ${renderNeighbors(region.neighbors)}
        </section>
      `
      : '';

    const modifiersHtml = modifierLog.length
      ? `
        <section class="section-card">
          <h3 class="section-title">Active Modifiers (Terrain, Role, Culture, Age)</h3>
          <div class="stat-list">
            ${modifierLog
              .map((line) => `<div class="stat-row"><span class="stat-key">${escapeHtml(line)}</span></div>`)
              .join('')}
          </div>
        </section>
      `
      : '';

    const hLabels = housing.labels || {
      elite: 'Elite Townhouses',
      dense: 'Multi-family Tenements',
      modest: 'Modest Cottages',
      mixedUse: 'Mixed-use Shop Households'
    };

    container.innerHTML = `
      <section class="section-card">
        <div class="meta-tags" style="margin-bottom:6px">
          <span class="tag tag-accent">${escapeHtml(meta.cultureShortName)}</span>
          <span class="tag tag-accent">${escapeHtml(roleNote)}</span>
          <span class="tag">${escapeHtml(meta.settlementAgeLabel)} (~${fmt(meta.ageYears)} yrs)</span>
          ${terrainTags}
        </div>
        <p class="section-desc" style="margin-bottom:0">${escapeHtml(meta.ageSummary)}</p>
      </section>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Population</div>
          <div class="kpi-value">${fmt(summary.population)}</div>
          <div class="kpi-sub">Target ${fmt(meta.requestedPopulation)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Households</div>
          <div class="kpi-value">${fmt(summary.households)}</div>
          <div class="kpi-sub">Avg ${summary.avgHouseholdSize} / home</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Security Force</div>
          <div class="kpi-value">${fmt(security.totalSecurityPersonnel)}</div>
          <div class="kpi-sub">${security.securityRatio ? `1 per ${fmt(security.securityRatio)} pop` : 'Unpoliced hamlet'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Urban Footprint</div>
          <div class="kpi-value">${fortifications.urbanAreaHa} ha</div>
          <div class="kpi-sub">${fmt(summary.totalStructures)} total structures</div>
        </div>
      </div>

      ${notesHtml}

      ${regionTradeHtml}

      <section class="section-card">
        <h3 class="section-title">Fortifications &amp; Security</h3>
        <p class="section-desc"><strong>${escapeHtml(fortifications.name)}</strong> — ${escapeHtml(fortifications.description)}</p>
        <div class="stat-list">
          <div class="stat-row">
            <span class="stat-key">Wall Perimeter</span>
            <span class="stat-val">${fortifications.wallPerimeterMeters > 0 ? `${fmt(fortifications.wallPerimeterMeters)} m` : 'None'}</span>
          </div>
          <div class="stat-row">
            <span class="stat-key">Gates &amp; Watchtowers</span>
            <span class="stat-val">${fortifications.gates} gates · ${fortifications.towers} towers</span>
          </div>
          <div class="stat-row">
            <span class="stat-key">Elevated Citadel / Acropolis</span>
            <span class="stat-val">${fortifications.hasAcropolis ? 'Yes' : 'No'}</span>
          </div>
          <div class="stat-row">
            <span class="stat-key">${escapeHtml(security.watchTitle)}</span>
            <span class="stat-val">${fmt(security.watchCount)}</span>
          </div>
          <div class="stat-row">
            <span class="stat-key">${escapeHtml(security.garrisonTitle)}</span>
            <span class="stat-val">${fmt(security.garrisonCount)}</span>
          </div>
        </div>
      </section>

      <section class="section-card">
        <h3 class="section-title">
          <span>Civic &amp; Economic Inventory</span>
          <span class="mono" style="font-weight:500">${fmt(summary.totalSpecializedBuildings)} sites</span>
        </h3>
        ${categoriesHtml}
      </section>

      <section class="section-card">
        <h3 class="section-title">Housing Stock</h3>
        <div class="stat-list">
          <div class="stat-row">
            <span class="stat-key">${escapeHtml(hLabels.elite)}</span>
            <span class="stat-val">${fmt(housing.domusCount)}</span>
          </div>
          <div class="stat-row">
            <span class="stat-key">${escapeHtml(hLabels.dense)}</span>
            <span class="stat-val">${fmt(housing.insulaeCount)}${housing.insulaeCount > 0 ? ` (${fmt(housing.householdsInInsulae)} hh)` : ''}</span>
          </div>
          <div class="stat-row">
            <span class="stat-key">${escapeHtml(hLabels.modest)}</span>
            <span class="stat-val">${fmt(housing.cottageCount)}</span>
          </div>
          <div class="stat-row">
            <span class="stat-key">${escapeHtml(hLabels.mixedUse)}</span>
            <span class="stat-val">${fmt(housing.mixedUseTabernaeHouseholds)}</span>
          </div>
        </div>
      </section>

      <section class="section-card">
        <h3 class="section-title">
          <span>Workforce Reconciliation</span>
          <span class="mono" style="font-weight:500">${fmt(summary.workforceTotalReconciled)} active</span>
        </h3>
        <div class="bar-track">${wfBarHtml}</div>
        <div class="stat-list">${wfRowsHtml}</div>
      </section>

      <section class="section-card">
        <h3 class="section-title">Age Pyramid &amp; Social Classes</h3>
        <div class="bar-track">
          <div class="bar-seg" style="width:${childPct}%;background:#0f766e" title="Children: ${childPct}%"></div>
          <div class="bar-seg" style="width:${adultPct}%;background:#9a3412" title="Adults: ${adultPct}%"></div>
          <div class="bar-seg" style="width:${elderPct}%;background:#64748b" title="Elders: ${elderPct}%"></div>
        </div>
        <div class="legend-inline" style="margin-bottom:8px">
          <span><span class="legend-dot" style="background:#0f766e"></span>Children ${fmt(summary.ageGroups.children)} (${childPct}%)</span>
          <span><span class="legend-dot" style="background:#9a3412"></span>Adults ${fmt(summary.ageGroups.adults)} (${adultPct}%)</span>
          <span><span class="legend-dot" style="background:#64748b"></span>Elders ${fmt(summary.ageGroups.elders)} (${elderPct}%)</span>
        </div>
        <div class="stat-list">${classRowsHtml}</div>
      </section>

      ${modifiersHtml}
    `;
  }

  CityGen.ui = CityGen.ui || {};
  CityGen.ui.renderInspector = renderInspector;
})(globalThis.CityGen = globalThis.CityGen || {});
