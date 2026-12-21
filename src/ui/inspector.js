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

  function renderHistoryPanel(item, opts) {
    const hist = Array.isArray(item && item.history) ? item.history : [];
    const options = opts || {};
    const statusLabel =
      item && item.status === 'repurposed'
        ? 'Repurposed'
        : item && item.status === 'surviving'
          ? 'Surviving'
          : item && item.status === 'ruin'
            ? 'Ruined'
            : (item && item.status) || 'Active';
    const originEraObj = item && item.originEra && CityGen.getEra ? CityGen.getEra(item.originEra) : null;
    const originLabel = (originEraObj && originEraObj.name) || (item && item.eraName) || (item && item.originEra) || 'Current Era';

    if (hist.length === 0 && !item.repurposedFrom && !options.alwaysShow) {
      return '';
    }

    const chronRows = hist
      .map(
        (h) => `
          <div class="stat-row" style="align-items:flex-start;gap:8px">
            <span class="stat-key" style="min-width:96px;font-weight:600">${escapeHtml(h.era)}</span>
            <span class="stat-val" style="text-align:right;font-weight:400">${escapeHtml(h.event)}</span>
          </div>
        `
      )
      .join('');

    return `
      <section class="section-card">
        <h3 class="section-title">
          <span>${escapeHtml(options.title || 'Architectural History & Continuity')}</span>
          <span class="mod-pill">${escapeHtml(statusLabel)}</span>
        </h3>
        <div class="meta-tags" style="margin-bottom:8px">
          <span class="tag tag-accent">Origin: ${escapeHtml(originLabel)}</span>
          ${item.repurposedFrom || item.originalName ? `<span class="tag">Formerly: ${escapeHtml(item.repurposedFrom || item.originalName)}</span>` : ''}
        </div>
        ${item.historicalNote && hist.length === 0 ? `<p class="section-desc">${escapeHtml(item.historicalNote)}</p>` : ''}
        ${chronRows ? `<div class="stat-list" style="margin-bottom:${options.extraRows ? '8px' : '0'}">${chronRows}</div>` : ''}
        ${options.extraRows ? `<div class="stat-list">${options.extraRows}</div>` : ''}
      </section>
    `;
  }

  function renderStatusBadge(entityType, gmStatus) {
    if (!gmStatus || gmStatus === 'active' || !CityGen.overrides) return '';
    const meta = CityGen.overrides.getStatusMeta(entityType, gmStatus);
    if (!meta || meta.id === 'active') return '';
    return `<span class="gm-status-pill is-${escapeHtml(meta.tone || 'warn')}">${escapeHtml(meta.label)}</span>`;
  }

  function renderNoteBadge(gmNotes) {
    if (!gmNotes || !String(gmNotes).trim()) return '';
    return `<span class="gm-note-pill" title="Has GM Notes">Note</span>`;
  }

  /**
   * Render the universal GM Status, Override & Notes card for any generated entity.
   * Supports instant 1-click Status switching, always-visible GM Notes preview,
   * expandable field overrides, and 1-click Reset to Generated baseline.
   */
  function renderGmEditorCard(entityType, entityId, item, currentPatch, opts) {
    if (!CityGen.overrides || !entityType || !entityId) return '';
    const options = opts || {};
    const statuses = CityGen.overrides.listStatuses(entityType);
    const activeStatus = (currentPatch && currentPatch.gmStatus) || (item && item.gmStatus) || 'active';
    const activeNotes = (currentPatch && currentPatch.gmNotes) || (item && item.gmNotes) || '';
    const isOverridden = Boolean(currentPatch);
    const base = (item && item._gmBase) || item || {};

    const statusOpts = statuses
      .map(
        (s) =>
          `<option value="${escapeHtml(s.id)}"${s.id === activeStatus ? ' selected' : ''}>${escapeHtml(s.label)}</option>`
      )
      .join('');

    const inputRow = (name, label, value, placeholder, inputType) => `
      <label class="gm-field">
        <span class="gm-field-label">${escapeHtml(label)}</span>
        <input type="${inputType || 'text'}" class="gm-input" data-gm-field="${escapeHtml(name)}" value="${escapeHtml(value === undefined || value === null ? '' : String(value))}" placeholder="${escapeHtml(placeholder || '')}" />
      </label>
    `;

    const selectRow = (name, label, value, pairs) => `
      <label class="gm-field">
        <span class="gm-field-label">${escapeHtml(label)}</span>
        <select class="gm-input" data-gm-field="${escapeHtml(name)}">
          ${pairs.map(([v, lbl]) => `<option value="${escapeHtml(v)}"${v === value ? ' selected' : ''}>${escapeHtml(lbl)}</option>`).join('')}
        </select>
      </label>
    `;

    const areaRow = (name, label, value, placeholder, rows) => `
      <label class="gm-field gm-field-full">
        <span class="gm-field-label">${escapeHtml(label)}</span>
        <textarea class="gm-textarea" data-gm-field="${escapeHtml(name)}" rows="${rows || 3}" placeholder="${escapeHtml(placeholder || '')}">${escapeHtml(value || '')}</textarea>
      </label>
    `;

    let fieldsHtml = '';
    if (entityType === 'city') {
      const curName = (item && item.settlementName) || '';
      fieldsHtml = inputRow('name', 'Settlement Name', curName, base.settlementName || 'Settlement Name');
    } else if (entityType === 'building') {
      const cats = [
        ['residential', 'Residential'], ['civic', 'Civic'], ['religious', 'Religious'],
        ['trade', 'Trade / Commerce'], ['craft', 'Craft / Industry'], ['food', 'Food / Provisions'],
        ['hospitality', 'Hospitality'], ['military', 'Military / Watch'], ['maritime', 'Maritime'], ['extractive', 'Extractive']
      ];
      fieldsHtml =
        inputRow('name', 'Building Name', item.name, base.name) +
        inputRow('typeName', 'Type / Label', item.typeName, base.typeName) +
        selectRow('category', 'Map Category (Color)', item.category || 'residential', cats) +
        inputRow('workers', 'Staff / Workers', item.workers, String(base.workers || 0), 'number') +
        inputRow('households', 'Households', item.households, String(base.households || 0), 'number') +
        areaRow('historicalNote', 'Description / History Note', item.historicalNote || '', 'Optional public architectural description...', 2);
    } else if (entityType === 'person') {
      const emps = [
        ['employed', 'Employed'], ['dependent', 'Dependent'], ['unemployed', 'Unemployed'], ['underworld', 'Underworld / Criminal']
      ];
      fieldsHtml =
        inputRow('name', 'Full Name', item.name, base.name) +
        inputRow('occupation', 'Occupation / Role', item.occupation, base.occupation) +
        inputRow('age', 'Age', item.age, String(base.age || 30), 'number') +
        inputRow('socialClass', 'Social Class', item.socialClass || '', base.socialClass || '') +
        inputRow('cultureName', 'Cultural Background', item.cultureName || '', base.cultureName || '') +
        inputRow('religion', 'Religion / Faith', item.religion || '', base.religion || '') +
        selectRow('employmentStatus', 'Employment', item.employmentStatus || 'employed', emps) +
        areaRow('hook', 'Story Hook / Personality', item.hook || '', 'Plot hook, rumor, or motivation...', 2);
    } else if (entityType === 'district') {
      const tiers = [['high', 'High Wealth'], ['middle', 'Middle'], ['working', 'Working'], ['poor', 'Poor'], ['rural', 'Rural']];
      fieldsHtml =
        inputRow('name', 'District Name', item.name, base.name) +
        selectRow('wealthTier', 'Wealth Tier', item.wealthTier || 'working', tiers) +
        areaRow('summary', 'District Summary', item.summary || '', 'Atmosphere, landmarks, local character...', 2);
    } else if (entityType === 'faction') {
      const infs = [['Dominant', 'Dominant'], ['Strong', 'Strong'], ['Moderate', 'Moderate'], ['Minor', 'Minor']];
      fieldsHtml =
        inputRow('name', 'Faction Name', item.name, base.name) +
        inputRow('typeLabel', 'Organization Type', item.typeLabel || '', base.typeLabel || '') +
        selectRow('influence', 'Influence Level', item.influence || 'Moderate', infs) +
        areaRow('agenda', 'Public Agenda', item.agenda || '', 'Stated goals...', 2) +
        areaRow('secret', 'Secret / GM Hook', item.secret || '', 'Hidden motive or conspiracy...', 2);
    } else if (entityType === 'landmark') {
      fieldsHtml =
        inputRow('name', 'Landmark Name', item.name, base.name) +
        inputRow('subtitle', 'Subtitle / Function', item.subtitle || '', base.subtitle || '');
    } else if (entityType === 'road') {
      const rd = item.details || {};
      fieldsHtml =
        inputRow('name', 'Street / Road Name', item.name || item.label || '', base.name || '') +
        inputRow('surface', 'Surface Material', rd.surface || '', 'Cobblestones, asphalt, packed dirt...') +
        inputRow('condition', 'Condition', rd.condition || '', 'Well-kept, rutted, flooded...');
    } else if (entityType === 'gate' || entityType === 'bridge') {
      const det = item.details || {};
      fieldsHtml =
        inputRow('name', entityType === 'gate' ? 'Gate Name' : 'Bridge Name', item.name || '', base.name || '') +
        inputRow('condition', 'Condition / Watch Note', det.condition || '', 'Heavily guarded, toll raised, cracked piers...');
    } else if (entityType === 'wall') {
      const wd = item.wallDetails || {};
      fieldsHtml =
        inputRow('material', 'Construction Material', wd.material || '', 'Cut ashlar stone, timber palisade...') +
        inputRow('condition', 'Condition', wd.condition || '', 'Well-maintained, breached on north face...');
    } else if (entityType === 'ruin') {
      fieldsHtml =
        inputRow('name', 'Ruin Name', item.name || '', base.name || '') +
        areaRow('note', 'Ruin Description', item.note || '', 'Current state & legends...', 2);
    }

    const notesDisplayHtml = activeNotes
      ? `<div class="gm-notes-preview"><strong>GM Notes:</strong> ${escapeHtml(activeNotes).replace(/\n/g, '<br>')}</div>`
      : '';

    return `
      <section class="section-card gm-override-card${isOverridden ? ' is-overridden' : ''}" data-gm-editor-root="${escapeHtml(entityType)}" data-gm-entity-id="${escapeHtml(entityId)}">
        <div class="gm-override-head">
          <div class="gm-override-title">
            <span>GM Status &amp; Overrides</span>
            ${isOverridden ? '<span class="gm-edited-pill">Edited</span>' : ''}
          </div>
          <select class="gm-status-select" data-gm-quick-status aria-label="Entity Campaign Status" title="Set Campaign Status">
            ${statusOpts}
          </select>
        </div>
        ${notesDisplayHtml}
        <details class="gm-editor-details"${options.openByDefault ? ' open' : ''}>
          <summary class="gm-editor-toggle">✎ Edit Fields &amp; GM Notes</summary>
          <div class="gm-editor-grid">
            ${fieldsHtml}
            ${areaRow('gmNotes', 'GM Private Notes (saved with city)', activeNotes, 'Secrets, session events, encounter prep, loot, NPC voice...', 3)}
          </div>
          <div class="gm-editor-actions">
            <button type="button" class="btn btn-primary btn-xs" data-gm-save>Save Override</button>
            ${isOverridden ? '<button type="button" class="btn btn-secondary btn-xs" data-gm-reset>Reset to Generated</button>' : ''}
          </div>
        </details>
      </section>
    `;
  }

  function wireGmEditorEvents(container, callbacks) {
    const onSaveOverride = callbacks && callbacks.onSaveOverride;
    const onResetOverride = callbacks && callbacks.onResetOverride;
    if (typeof onSaveOverride !== 'function') return;

    container.querySelectorAll('[data-gm-editor-root]').forEach((card) => {
      const entityType = card.getAttribute('data-gm-editor-root');
      const entityId = card.getAttribute('data-gm-entity-id');
      const quickSelect = card.querySelector('[data-gm-quick-status]');

      const collectPatch = () => {
        const patch = {};
        if (quickSelect) {
          patch.gmStatus = quickSelect.value;
        }
        card.querySelectorAll('[data-gm-field]').forEach((inp) => {
          const key = inp.getAttribute('data-gm-field');
          if (!key) return;
          if (inp.type === 'number') {
            if (inp.value !== '' && Number.isFinite(Number(inp.value))) {
              patch[key] = Number(inp.value);
            }
          } else {
            patch[key] = inp.value;
          }
        });
        return patch;
      };

      if (quickSelect) {
        quickSelect.addEventListener('change', () => {
          onSaveOverride(entityType, entityId, collectPatch());
        });
      }

      const saveBtn = card.querySelector('[data-gm-save]');
      if (saveBtn) {
        saveBtn.addEventListener('click', () => {
          onSaveOverride(entityType, entityId, collectPatch());
        });
      }

      const resetBtn = card.querySelector('[data-gm-reset]');
      if (resetBtn && typeof onResetOverride === 'function') {
        resetBtn.addEventListener('click', () => {
          onResetOverride(entityType, entityId);
        });
      }
    });
  }

  function renderSelectionInspector(
    container,
    subtitleEl,
    badgeEl,
    selection,
    manifest,
    terrain,
    layout,
    region,
    buildingData,
    callbacks,
    populationData,
    factionData
  ) {
    const onBack = callbacks && callbacks.onBack;
    const backLabel = (callbacks && callbacks.backLabel) || '← Back to City Overview';
    const onNavigate = callbacks && callbacks.onNavigate;

    if (!selection || !selection.item) {
      renderInspector(
        container,
        subtitleEl,
        badgeEl,
        manifest,
        region,
        layout,
        buildingData,
        callbacks,
        null,
        populationData,
        factionData
      );
      return;
    }

    const { type, item } = selection;
    if (badgeEl) {
      badgeEl.textContent = type.charAt(0).toUpperCase() + type.slice(1);
    }

    const gmOverrides = callbacks && callbacks.gmOverrides ? callbacks.gmOverrides : null;
    const eraId = manifest && manifest.meta ? manifest.meta.eraId : 'classical';
    const entityKeyId = item.id || (type === 'wall' ? 'city-wall' : '');
    const currentPatch =
      gmOverrides && CityGen.overrides
        ? CityGen.overrides.getOverride(gmOverrides, eraId, type, entityKeyId)
        : null;
    const gmCardHtml = renderGmEditorCard(type, entityKeyId, item, currentPatch);
    const statusPillHtml = renderStatusBadge(type, item.gmStatus);

    let bodyHtml = '';

    if (type === 'faction') {
      if (subtitleEl) subtitleEl.textContent = `${item.name} · ${item.typeLabel || item.type}`;
      const infCls =
        item.influence === 'Dominant'
          ? 'stance-allied'
          : item.influence === 'Strong'
            ? 'stance-neutral'
            : item.influence === 'Moderate'
              ? 'stance-tense'
              : 'stance-rival';

      const relRows =
        item.relations && item.relations.length > 0
          ? item.relations
              .map((rel) => {
                const sCls = `stance-${rel.stance || 'neutral'}`;
                return `
                  <button type="button" class="link-row" data-nav-faction="${escapeHtml(rel.targetId)}">
                    <span>
                      <strong>${escapeHtml(rel.targetName)}</strong>
                      <span class="result-sub">${escapeHtml(rel.reason || '')}</span>
                    </span>
                    <span class="stance-pill ${sCls}">${escapeHtml(rel.stance)}</span>
                  </button>
                `;
              })
              .join('')
          : '<p class="empty-state">Operates largely independently of other local blocs.</p>';

      const memberPeople = (item.memberIds || [])
        .map((pid) => populationData && populationData.peopleById.get(pid))
        .filter(Boolean);
      const memberRows =
        memberPeople.length > 0
          ? memberPeople
              .map(
                (p) => `
                  <button type="button" class="link-row" data-nav-person="${escapeHtml(p.id)}">
                    <span>
                      <strong>${escapeHtml(p.name)}</strong>${p.id === item.leaderId ? ' <span class="mod-pill">Leader</span>' : ''}
                      <span class="result-sub">${escapeHtml(p.occupation)} · ${escapeHtml(p.socialClass || '')}</span>
                    </span>
                    <span class="mono" style="font-size:10.5px;color:#64748b">Age ${p.age}</span>
                  </button>
                `
              )
              .join('')
          : '<p class="empty-state">Members are hydrated on demand when inspecting affiliated buildings.</p>';

      const affBuildings = (item.affiliatedBuildingIds || [])
        .map((bid) => buildingData && buildingData.buildings.find((b) => b.id === bid))
        .filter(Boolean);
      const siteRows =
        affBuildings.length > 0
          ? affBuildings
              .map(
                (b) => `
                  <button type="button" class="link-row" data-nav-building="${escapeHtml(b.id)}">
                    <span>
                      <strong>${escapeHtml(b.name)}</strong>${b.id === item.hqBuildingId ? ' <span class="mod-pill">HQ</span>' : ''}
                      <span class="result-sub">${escapeHtml(b.typeName)} · ${escapeHtml(b.districtName)}</span>
                    </span>
                    <span class="mono" style="font-size:10.5px;color:#64748b">${escapeHtml(b.category)}</span>
                  </button>
                `
              )
              .join('')
          : '<p class="empty-state">No fixed headquarters on record.</p>';

      bodyHtml = `
        <section class="section-card">
          <h3 class="section-title">
            <span>${escapeHtml(item.name)}</span>
            <span class="stance-pill ${infCls}">${escapeHtml(item.influence || 'Moderate')}</span>
          </h3>
          <div class="meta-tags" style="margin-bottom:8px">
            <span class="tag tag-accent">${escapeHtml(item.typeLabel || item.type)}</span>
            <span class="tag">Origin: ${escapeHtml(item.originEra || manifest.meta.eraId)}</span>
          </div>
          <p class="section-desc" style="margin-bottom:8px"><strong>Public Agenda:</strong> ${escapeHtml(item.agenda || '')}</p>
          <div class="stat-list">
            <div class="stat-row">
              <span class="stat-key">Headquarters</span>
              <span class="stat-val">
                ${item.hqBuildingId
                  ? `<button type="button" class="inline-link-btn" data-nav-building="${escapeHtml(item.hqBuildingId)}">${escapeHtml(item.hqBuildingName || 'Headquarters')}</button>`
                  : escapeHtml(item.hqBuildingName || 'None')}
              </span>
            </div>
            <div class="stat-row">
              <span class="stat-key">Primary Turf</span>
              <span class="stat-val">
                ${item.turfDistrictId
                  ? `<button type="button" class="inline-link-btn" data-nav-district="${escapeHtml(item.turfDistrictId)}">${escapeHtml(item.turfDistrictName || 'District')}</button>`
                  : escapeHtml(item.turfDistrictName || 'City-wide')}
              </span>
            </div>
            <div class="stat-row">
              <span class="stat-key">Leader / Spokesperson</span>
              <span class="stat-val">
                ${item.leaderId
                  ? `<button type="button" class="inline-link-btn" data-nav-person="${escapeHtml(item.leaderId)}">${escapeHtml(item.leaderName || 'Leader')}</button>`
                  : escapeHtml(item.leaderName || 'Council')}
              </span>
            </div>
          </div>
        </section>

        ${item.secret ? `<div class="note-box"><strong>Secret / GM Hook:</strong> ${escapeHtml(item.secret)}</div>` : ''}

        <section class="section-card">
          <h3 class="section-title">
            <span>Inter-Faction Relations</span>
            <span class="mono" style="font-weight:500">${fmt((item.relations || []).length)}</span>
          </h3>
          <div class="stat-list">${relRows}</div>
        </section>

        <section class="section-card">
          <h3 class="section-title">
            <span>Known Members (Click to Inspect)</span>
            <span class="mono" style="font-weight:500">${fmt(memberPeople.length)}</span>
          </h3>
          <div class="stat-list">${memberRows}</div>
        </section>

        <section class="section-card">
          <h3 class="section-title">
            <span>HQ &amp; Affiliated Sites (Highlighted on Map)</span>
            <span class="mono" style="font-weight:500">${fmt(affBuildings.length)}</span>
          </h3>
          <div class="stat-list">${siteRows}</div>
        </section>
      `;
    } else if (type === 'person') {
      if (subtitleEl) subtitleEl.textContent = `${item.name} · ${item.occupation}`;
      const rels = populationData ? populationData.getPersonRelations(item.id) : { family: [], coworkers: [], neighbors: [], social: [] };

      const renderRelList = (entries, emptyText) => {
        if (!entries || entries.length === 0) return `<p class="empty-state">${emptyText}</p>`;
        return entries
          .slice(0, 14)
          .map(
            (e) => `
              <button type="button" class="link-row" data-nav-person="${escapeHtml(e.person.id)}">
                <span><strong>${escapeHtml(e.person.name)}</strong> <span style="color:#64748b">(${escapeHtml(e.person.occupation)})</span></span>
                <span class="mono" style="font-size:10.5px;color:#64748b">${escapeHtml(e.label)}</span>
              </button>
            `
          )
          .join('');
      };

      const traitTags = (item.traits || []).map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('');
      const empStatus = item.employmentStatus || 'employed';
      const empBadgeHtml =
        empStatus === 'underworld'
          ? '<span class="stance-pill stance-rival">Underworld</span>'
          : empStatus === 'unemployed'
            ? '<span class="stance-pill stance-tense">Unemployed</span>'
            : empStatus === 'dependent'
              ? '<span class="stance-pill stance-neutral">Dependent</span>'
              : '<span class="stance-pill stance-allied">Employed</span>';

      bodyHtml = `
        <section class="section-card">
          <h3 class="section-title">
            <span>${escapeHtml(item.name)}</span>
            ${empBadgeHtml}
          </h3>
          <div class="meta-tags" style="margin-bottom:8px">
            ${item.isNotable ? '<span class="tag tag-accent">Notable Citizen</span>' : ''}
            <span class="tag">${item.sex === 'F' ? 'Female' : 'Male'} · Age ${item.age} (${escapeHtml(item.lifeStage)})</span>
            ${traitTags}
          </div>
          <div class="stat-list">
            <div class="stat-row">
              <span class="stat-key">Culture / Heritage</span>
              <span class="stat-val">${escapeHtml(item.cultureName || manifest.meta.cultureShortName)}</span>
            </div>
            <div class="stat-row">
              <span class="stat-key">Religion / Faith</span>
              <span class="stat-val">${escapeHtml(item.religion || 'Civic Cult')}</span>
            </div>
            <div class="stat-row">
              <span class="stat-key">Social Class</span>
              <span class="stat-val">${escapeHtml(item.socialClass || 'Citizen')}</span>
            </div>
            <div class="stat-row">
              <span class="stat-key">Occupation</span>
              <span class="stat-val">${escapeHtml(item.occupation)}</span>
            </div>
            <div class="stat-row">
              <span class="stat-key">Home</span>
              <span class="stat-val">
                ${item.homeBuildingId
                  ? `<button type="button" class="inline-link-btn" data-nav-building="${escapeHtml(item.homeBuildingId)}">${escapeHtml(item.homeName)}</button>`
                  : escapeHtml(item.homeName || 'Unknown')}
              </span>
            </div>
            <div class="stat-row">
              <span class="stat-key">${empStatus === 'underworld' ? 'Hangout / Front' : 'Workplace'}</span>
              <span class="stat-val">
                ${item.workplaceBuildingId
                  ? `<button type="button" class="inline-link-btn" data-nav-building="${escapeHtml(item.workplaceBuildingId)}">${escapeHtml(item.workplaceName)}</button>`
                  : escapeHtml(item.workplaceName || 'None')}
              </span>
            </div>
            <div class="stat-row">
              <span class="stat-key">District &amp; Street</span>
              <span class="stat-val">${escapeHtml(item.districtName || '')}${item.streetName ? ` · ${escapeHtml(item.streetName)}` : ''}</span>
            </div>
          </div>
        </section>

        ${item.hook ? `<div class="note-box"><strong>Story Hook:</strong> ${escapeHtml(item.hook)}</div>` : ''}

        ${(() => {
          const pf = factionData ? factionData.getFactionsForPerson(item.id) : [];
          if (pf.length === 0) return '';
          const rows = pf
            .map(
              (f) => `
                <button type="button" class="link-row" data-nav-faction="${escapeHtml(f.id)}">
                  <span>
                    <strong>${escapeHtml(f.name)}</strong>${f.leaderId === item.id ? ' <span class="mod-pill">Leader</span>' : ''}
                    <span class="result-sub">${escapeHtml(f.typeLabel || f.type)} · ${escapeHtml(f.influence)}</span>
                  </span>
                </button>
              `
            )
            .join('');
          return `
            <section class="section-card">
              <h3 class="section-title">Guilds, Factions &amp; Gangs</h3>
              <div class="stat-list">${rows}</div>
            </section>
          `;
        })()}

        <section class="section-card">
          <h3 class="section-title">Family &amp; Household</h3>
          <div class="stat-list">${renderRelList(rels.family, 'Lives independently or distant family.')}</div>
        </section>

        <section class="section-card">
          <h3 class="section-title">Coworkers &amp; Guild</h3>
          <div class="stat-list">${renderRelList(rels.coworkers, 'Works independently.')}</div>
        </section>

        <section class="section-card">
          <h3 class="section-title">Neighbors &amp; Social Ties</h3>
          <div class="stat-list">${renderRelList(rels.neighbors.concat(rels.social), 'No notable social ties logged yet.')}</div>
        </section>
      `;
    } else if (type === 'building') {
      if (subtitleEl) subtitleEl.textContent = `${item.name} · ${item.streetName}`;
      const elev = Math.round(terrain.sampleElevation(item.x, item.y));
      const endurance = (item.continuity && item.continuity.endurance) || 'low';
      const ruinTxt = item.continuity && item.continuity.ruinPotential ? 'Yes (can survive as ruin/foundation)' : 'Unlikely (rebuilt over eras)';

      const occupants = populationData ? populationData.getBuildingOccupants(item.id) : { staff: [], residents: [] };
      const renderPeopleRows = (list, emptyMsg) => {
        if (!list || list.length === 0) return `<p class="empty-state">${emptyMsg}</p>`;
        return list
          .map((p) => {
            const flag =
              p.employmentStatus === 'underworld'
                ? ' <span class="mod-pill is-down">Underworld</span>'
                : p.employmentStatus === 'unemployed'
                  ? ' <span class="mod-pill">Unemployed</span>'
                  : p.isNotable
                    ? ' <span class="mod-pill">Notable</span>'
                    : '';
            const culturePill =
              p.cultureId && p.cultureId !== manifest.meta.cultureId
                ? ` <span class="mod-pill">${escapeHtml(p.cultureName || p.cultureId)}</span>`
                : '';
            return `
              <button type="button" class="link-row${p.gmStatus === 'dead' ? ' is-deceased' : ''}" data-nav-person="${escapeHtml(p.id)}">
                <span>
                  <strong>${escapeHtml(p.name)}</strong>${flag}${culturePill} ${renderStatusBadge('person', p.gmStatus)}${renderNoteBadge(p.gmNotes)}
                  <span class="result-sub">${escapeHtml(p.occupation)} · ${escapeHtml(p.socialClass || '')} · ${escapeHtml(p.religion || '')}</span>
                </span>
                <span class="mono" style="font-size:10.5px;color:#64748b">${p.homeBuildingId === item.id ? 'Lives here' : 'Commutes'}</span>
              </button>
            `;
          })
          .join('');
      };

      bodyHtml = `
        <section class="section-card">
          <h3 class="section-title">${escapeHtml(item.name)}</h3>
          <div class="meta-tags" style="margin-bottom:8px">
            <span class="tag tag-accent">${escapeHtml(item.category)}</span>
            <span class="tag">${escapeHtml(item.typeName)}</span>
            ${item.status === 'repurposed' ? '<span class="tag tag-accent">Repurposed Ancient Site</span>' : item.status === 'surviving' ? '<span class="tag tag-accent">Surviving Ancient Structure</span>' : ''}
            ${item.classicalName ? `<span class="tag"><em>${escapeHtml(item.classicalName)}</em></span>` : ''}
          </div>
          <div class="stat-list">
            <div class="stat-row">
              <span class="stat-key">Street Address</span>
              <span class="stat-val">
                ${item.streetId
                  ? `<button type="button" class="inline-link-btn" data-nav-road="${escapeHtml(item.streetId)}">${escapeHtml(item.streetName)}</button>`
                  : escapeHtml(item.streetName)}
              </span>
            </div>
            <div class="stat-row">
              <span class="stat-key">District</span>
              <span class="stat-val">
                ${item.districtId
                  ? `<button type="button" class="inline-link-btn" data-nav-district="${escapeHtml(item.districtId)}">${escapeHtml(item.districtName)}</button>`
                  : escapeHtml(item.districtName)}
              </span>
            </div>
            <div class="stat-row">
              <span class="stat-key">Staff / Workers</span>
              <span class="stat-val">${item.workers > 0 ? fmt(item.workers) : 'None (Residential)'}</span>
            </div>
            <div class="stat-row">
              <span class="stat-key">Households Housed</span>
              <span class="stat-val">${item.households > 0 ? fmt(item.households) : 'Non-residential'}</span>
            </div>
            <div class="stat-row">
              <span class="stat-key">Footprint &amp; Elevation</span>
              <span class="stat-val">${item.width}m × ${item.depth}m · ${elev}m elev</span>
            </div>
            ${item.parcel && item.parcel.areaM2 ? `
              <div class="stat-row">
                <span class="stat-key">Cadastral Parcel</span>
                <span class="stat-val">${fmt(item.parcel.areaM2)} m² (${fmt(Math.round(item.parcel.areaM2 * 10.764))} sq ft)</span>
              </div>
            ` : ''}
            ${item.representedUnits > 1.2 ? `
              <div class="stat-row">
                <span class="stat-key">Cluster Scale</span>
                <span class="stat-val">Represents ~${item.representedUnits} city units</span>
              </div>
            ` : ''}
          </div>
          <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" data-open-floorplan="${escapeHtml(item.id)}">
            Open Tactical Floorplan (5ft Grid)
          </button>
        </section>

        ${!item.isResidential ? `
          <section class="section-card">
            <h3 class="section-title">
              <span>Staff &amp; Workers (Click to Inspect)</span>
              <span class="mono" style="font-weight:500">${fmt(occupants.staff.length)}</span>
            </h3>
            <div class="stat-list">${renderPeopleRows(occupants.staff, 'Unstaffed or seasonal site.')}</div>
          </section>
        ` : ''}

        ${occupants.residents.length > 0 || item.isResidential ? `
          <section class="section-card">
            <h3 class="section-title">
              <span>Residents &amp; Household (Click to Inspect)</span>
              <span class="mono" style="font-weight:500">${fmt(occupants.residents.length)}</span>
            </h3>
            <div class="stat-list">${renderPeopleRows(occupants.residents, 'No permanent residents.')}</div>
          </section>
        ` : ''}

        ${(() => {
          const bf = factionData ? factionData.getFactionsForBuilding(item.id) : [];
          if (bf.length === 0) return '';
          const rows = bf
            .map(
              (f) => `
                <button type="button" class="link-row" data-nav-faction="${escapeHtml(f.id)}">
                  <span>
                    <strong>${escapeHtml(f.name)}</strong>${f.hqBuildingId === item.id ? ' <span class="mod-pill">HQ</span>' : ''}
                    <span class="result-sub">${escapeHtml(f.typeLabel || f.type)} · ${escapeHtml(f.influence)}</span>
                  </span>
                </button>
              `
            )
            .join('');
          return `
            <section class="section-card">
              <h3 class="section-title">Faction &amp; Guild Presence</h3>
              <div class="stat-list">${rows}</div>
            </section>
          `;
        })()}

        ${renderHistoryPanel(item, {
          alwaysShow: true,
          title: item.history && item.history.length ? 'Building History & Continuity' : 'Historical Continuity Metadata',
          extraRows: `
            <div class="stat-row"><span class="stat-key">Structural Endurance</span><span class="stat-val">${escapeHtml(endurance)}</span></div>
            <div class="stat-row"><span class="stat-key">Ruin Potential</span><span class="stat-val">${ruinTxt}</span></div>
          `
        })}
      `;
    } else if (type === 'district') {
      if (subtitleEl) subtitleEl.textContent = `${item.name} · ${manifest.meta.cultureShortName}`;

      const districtBuildings = buildingData
        ? buildingData.buildings.filter((b) => b.districtId === item.id)
        : [];
      const specialized = districtBuildings.filter((b) => !b.isResidential);
      const residentialCount = districtBuildings.length - specialized.length;

      // Unique named streets inside this district
      const streetNames = Array.from(new Set(districtBuildings.map((b) => b.streetName).filter(Boolean))).slice(0, 12);

      const specRows = specialized.length
        ? specialized
            .slice(0, 28)
            .map(
              (b) => `
                <button type="button" class="link-row" data-nav-building="${escapeHtml(b.id)}">
                  <span><strong>${escapeHtml(b.name)}</strong> <span style="color:#64748b">(${escapeHtml(b.typeName)})</span></span>
                  <span class="mono" style="color:#64748b;font-size:11px">${escapeHtml(b.category)}</span>
                </button>
              `
            )
            .join('')
        : '<p class="empty-state">Primarily residential homes &amp; neighborhood lanes.</p>';

      const streetTags = streetNames.length
        ? streetNames.map((sn) => `<span class="tag">${escapeHtml(sn)}</span>`).join('')
        : '<span class="tag">Local lanes</span>';

      bodyHtml = `
        <section class="section-card">
          <h3 class="section-title">${escapeHtml(item.name)}</h3>
          <div class="meta-tags" style="margin-bottom:8px">
            <span class="tag tag-accent">${escapeHtml(item.zone)}</span>
            <span class="tag">${item.isWalled ? 'Inside Walls' : 'Extramural'}</span>
            <span class="tag">Wealth: ${escapeHtml(item.wealthTier)}</span>
            <span class="tag mono">${item.areaHa} ha</span>
          </div>
          <p class="section-desc" style="margin-bottom:0">${escapeHtml(item.description)}</p>
        </section>

        <section class="section-card">
          <h3 class="section-title">District Summary</h3>
          <div class="stat-list">
            <div class="stat-row"><span class="stat-key">Placed Buildings</span><span class="stat-val">${fmt(districtBuildings.length)} (${fmt(specialized.length)} civic/trade · ${fmt(residentialCount)} homes)</span></div>
            <div class="stat-row"><span class="stat-key">Centroid Elevation</span><span class="stat-val">${Math.round(terrain.sampleElevation(item.centroid.x, item.centroid.y))} m</span></div>
            <div class="stat-row"><span class="stat-key">Origin Era</span><span class="stat-val">${escapeHtml(item.originEra)}</span></div>
          </div>
        </section>

        <section class="section-card">
          <h3 class="section-title">Named Streets</h3>
          <div class="meta-tags">${streetTags}</div>
        </section>

        <section class="section-card">
          <h3 class="section-title">
            <span>Notable Buildings (Click to Focus)</span>
            <span class="mono" style="font-weight:500">${fmt(specialized.length)}</span>
          </h3>
          <div class="stat-list">${specRows}</div>
        </section>
      `;
    } else if (type === 'landmark') {
      if (subtitleEl) subtitleEl.textContent = `${item.name} · Landmark`;
      const elev = Math.round(terrain.sampleElevation(item.point.x, item.point.y));
      bodyHtml = `
        <section class="section-card">
          <h3 class="section-title">${escapeHtml(item.name)}</h3>
          <p class="section-desc">${escapeHtml(item.subtitle || 'Major civic anchor.')}</p>
          <div style="margin-bottom:10px">
            <button type="button" class="btn btn-primary btn-sm" data-open-landmark-floorplan="${escapeHtml(item.id)}">
              Open Tactical Floorplan (5-ft Grid) →
            </button>
          </div>
          <div class="stat-list">
            <div class="stat-row"><span class="stat-key">Anchor Type</span><span class="stat-val">${escapeHtml(item.kind)}</span></div>
            <div class="stat-row"><span class="stat-key">Elevation</span><span class="stat-val">${elev} m</span></div>
            <div class="stat-row"><span class="stat-key">Coordinates</span><span class="stat-val">${Math.round(item.point.x)} m, ${Math.round(-item.point.y)} m</span></div>
            <div class="stat-row"><span class="stat-key">Origin Era</span><span class="stat-val">${escapeHtml(item.originEra)}</span></div>
          </div>
        </section>
        ${renderHistoryPanel(item, { title: 'Landmark History & Continuity' })}
      `;
    } else if (type === 'ruin') {
      if (subtitleEl) subtitleEl.textContent = `${item.name} · Historic Ruin`;
      const elev = Math.round(terrain.sampleElevation(item.point.x, item.point.y));
      bodyHtml = `
        <section class="section-card">
          <h3 class="section-title">${escapeHtml(item.name)}</h3>
          <div class="meta-tags" style="margin-bottom:8px">
            <span class="tag tag-accent">${escapeHtml(item.eraName || item.originEra)} Ruin</span>
            <span class="tag">Status: Ruined</span>
          </div>
          <p class="section-desc">${escapeHtml(item.description || 'Weathered ancient stonework preserved from an earlier era.')}</p>
          <div class="stat-list">
            <div class="stat-row"><span class="stat-key">Original Structure</span><span class="stat-val">${escapeHtml(item.originalName || 'Ancient Monument')}</span></div>
            <div class="stat-row"><span class="stat-key">Origin Era</span><span class="stat-val">${escapeHtml(item.eraName || item.originEra)}</span></div>
            <div class="stat-row"><span class="stat-key">Elevation</span><span class="stat-val">${elev} m</span></div>
            <div class="stat-row"><span class="stat-key">Coordinates</span><span class="stat-val">${Math.round(item.point.x)} m, ${Math.round(-item.point.y)} m</span></div>
          </div>
        </section>
        ${renderHistoryPanel(item, { title: 'Ruin History & Chronicle' })}
      `;
    } else if (type === 'road') {
      const d = item.details || {};
      const roadTitle = item.name || 'Unnamed Street';
      if (subtitleEl) subtitleEl.textContent = `${roadTitle} · ${item.tier}`;
      const streetBuildings = buildingData
        ? buildingData.buildings.filter((b) => b.streetId === item.id)
        : [];
      const bRows = streetBuildings.length
        ? streetBuildings
            .slice(0, 30)
            .map(
              (b) => `
                <button type="button" class="link-row" data-nav-building="${escapeHtml(b.id)}">
                  <span><strong>${escapeHtml(b.name)}</strong> <span style="color:#64748b">(${escapeHtml(b.typeName)})</span></span>
                  <span class="mono" style="color:#64748b;font-size:11px">${escapeHtml(b.category)}</span>
                </button>
              `
            )
            .join('')
        : '<p class="empty-state">No buildings directly fronting this stretch.</p>';

      bodyHtml = `
        <section class="section-card">
          <h3 class="section-title">${escapeHtml(roadTitle)}</h3>
          <div class="meta-tags" style="margin-bottom:8px">
            <span class="tag tag-accent">${escapeHtml(item.tier)}</span>
            <span class="tag">${d.isPaved ? 'Paved' : 'Unpaved / Dirt'}</span>
            ${d.widthMeters ? `<span class="tag mono">${d.widthMeters} m wide</span>` : ''}
            ${d.lengthMeters ? `<span class="tag mono">${fmt(d.lengthMeters)} m long</span>` : ''}
          </div>
          <div class="stat-list">
            <div class="stat-row"><span class="stat-key">Surface</span><span class="stat-val">${escapeHtml(d.surface || 'Packed Earth')}</span></div>
            <div class="stat-row"><span class="stat-key">Condition</span><span class="stat-val">${escapeHtml(d.condition || 'Maintained')}</span></div>
            <div class="stat-row"><span class="stat-key">Drainage</span><span class="stat-val">${escapeHtml(d.drainage || 'Roadside runoff')}</span></div>
            <div class="stat-row"><span class="stat-key">Typical Traffic</span><span class="stat-val">${escapeHtml(d.traffic || 'Local pedestrians & carts')}</span></div>
            <div class="stat-row"><span class="stat-key">Origin Era</span><span class="stat-val">${escapeHtml(item.originEra)}</span></div>
          </div>
        </section>

        ${renderHistoryPanel(item, { title: 'Road Alignment History' })}

        <section class="section-card">
          <h3 class="section-title">
            <span>Buildings Along This Street</span>
            <span class="mono" style="font-weight:500">${fmt(streetBuildings.length)}</span>
          </h3>
          <div class="stat-list">${bRows}</div>
        </section>
      `;
    } else if (type === 'wall') {
      const wd = item.wallDetails || {};
      const fort = manifest.fortifications;
      if (subtitleEl) subtitleEl.textContent = `${wd.kind || fort.name} · Defenses`;

      const gateLinks = item.gates && item.gates.length
        ? item.gates
            .map(
              (g) => `
                <button type="button" class="link-row" data-nav-gate="${escapeHtml(g.id)}">
                  <span><strong>${escapeHtml(g.name)}</strong></span>
                  <span class="mono" style="font-size:11px;color:#64748b">${g.neighborName ? `→ ${escapeHtml(g.neighborName)}` : 'Harbor'}</span>
                </button>
              `
            )
            .join('')
        : '<p class="empty-state">No fortified gatehouses (unwalled settlement).</p>';

      bodyHtml = `
        <section class="section-card">
          <h3 class="section-title">${escapeHtml(wd.kind || fort.name)}</h3>
          <div class="meta-tags" style="margin-bottom:8px">
            <span class="tag tag-accent">${escapeHtml(item.wallType.replace(/_/g, ' '))}</span>
            ${fort.wallPerimeterMeters > 0 ? `<span class="tag mono">${fmt(fort.wallPerimeterMeters)} m perimeter</span>` : '<span class="tag">Unwalled</span>'}
            ${wd.heightMeters > 0 ? `<span class="tag mono">${wd.heightMeters} m tall</span>` : ''}
          </div>
          <p class="section-desc">${escapeHtml(wd.material || fort.description)}</p>
          <div class="stat-list">
            <div class="stat-row"><span class="stat-key">Wall Height &amp; Thickness</span><span class="stat-val">${wd.heightMeters > 0 ? `${wd.heightMeters} m high · ${wd.thicknessMeters} m thick` : 'None'}</span></div>
            <div class="stat-row"><span class="stat-key">Defensive Ditch &amp; Walkway</span><span class="stat-val">${wd.hasDitch ? 'Dry Ditch (Fossa) &amp; Parapet Walk' : 'None'}</span></div>
            <div class="stat-row"><span class="stat-key">Outer Wall (Proteichisma)</span><span class="stat-val">${item.outerWallPolygon ? 'Yes (Double Circuit)' : 'No'}</span></div>
            <div class="stat-row"><span class="stat-key">Watchtowers &amp; Gates</span><span class="stat-val">${fmt(item.towers ? item.towers.length : 0)} towers · ${fmt(item.gates ? item.gates.length : 0)} gates</span></div>
            <div class="stat-row"><span class="stat-key">Condition</span><span class="stat-val">${escapeHtml(wd.condition || 'Maintained')}</span></div>
            <div class="stat-row"><span class="stat-key">Watch &amp; Garrison Force</span><span class="stat-val">${fmt(manifest.security.watchCount)} watch · ${fmt(manifest.security.garrisonCount)} garrison</span></div>
          </div>
        </section>

        <section class="section-card">
          <h3 class="section-title">Fortified Gates (Click to Focus)</h3>
          <div class="stat-list">${gateLinks}</div>
        </section>
      `;
    } else if (type === 'gate') {
      if (subtitleEl) subtitleEl.textContent = `${item.name} · Fortification Gate`;
      const gd = item.details || {};
      const wd = layout && layout.fortifications && layout.fortifications.wallDetails;
      const linkedNeighbor =
        region && item.neighborName
          ? region.neighbors.find((n) => n.name === item.neighborName)
          : null;
      bodyHtml = `
        <section class="section-card">
          <h3 class="section-title">${escapeHtml(item.name)}</h3>
          <p class="section-desc"><strong>${escapeHtml(gd.structure || 'Fortified Gatehouse')}</strong></p>
          <div class="stat-list">
            <div class="stat-row"><span class="stat-key">Doors &amp; Defenses</span><span class="stat-val">${escapeHtml(gd.doors || 'Reinforced timber gates')}</span></div>
            <div class="stat-row"><span class="stat-key">Watch &amp; Customs</span><span class="stat-val">${escapeHtml(gd.customs || 'Watch guardroom')}</span></div>
            <div class="stat-row"><span class="stat-key">Curfew &amp; Access</span><span class="stat-val">${escapeHtml(gd.hours || 'Open dawn to dusk')}</span></div>
            <div class="stat-row">
              <span class="stat-key">Attached Wall</span>
              <span class="stat-val">
                <button type="button" class="inline-link-btn" data-nav-wall="city-wall">${escapeHtml((wd && wd.kind) || manifest.fortifications.name)}</button>
              </span>
            </div>
            <div class="stat-row"><span class="stat-key">Origin Era</span><span class="stat-val">${escapeHtml(item.originEra)}</span></div>
            ${linkedNeighbor ? `<div class="stat-row"><span class="stat-key">Highway Leads To</span><span class="stat-val">${escapeHtml(linkedNeighbor.name)} (${linkedNeighbor.distanceDays}d)</span></div>` : ''}
          </div>
        </section>
        ${linkedNeighbor ? `<section class="section-card"><h3 class="section-title">Connected Regional Partner</h3>${renderNeighbors([linkedNeighbor])}</section>` : ''}
      `;
    } else if (type === 'bridge') {
      const bd = item.details || {};
      if (subtitleEl) subtitleEl.textContent = `${item.name} · River Crossing`;
      bodyHtml = `
        <section class="section-card">
          <h3 class="section-title">${escapeHtml(item.name)}</h3>
          <p class="section-desc"><strong>${escapeHtml(bd.structure || 'Strategic masonry or timber river crossing.')}</strong></p>
          <div class="stat-list">
            ${bd.spanMeters ? `<div class="stat-row"><span class="stat-key">Span &amp; Deck Width</span><span class="stat-val">${fmt(bd.spanMeters)} m span · ${Math.round(item.width)} m wide</span></div>` : `<div class="stat-row"><span class="stat-key">Deck Width</span><span class="stat-val">${Math.round(item.width)} m</span></div>`}
            ${bd.arches ? `<div class="stat-row"><span class="stat-key">Construction</span><span class="stat-val">${escapeHtml(bd.arches)}</span></div>` : ''}
            ${bd.toll ? `<div class="stat-row"><span class="stat-key">Toll &amp; Watch</span><span class="stat-val">${escapeHtml(bd.toll)}</span></div>` : ''}
            ${bd.condition ? `<div class="stat-row"><span class="stat-key">Condition</span><span class="stat-val">${escapeHtml(bd.condition)}</span></div>` : ''}
            <div class="stat-row"><span class="stat-key">Origin Era</span><span class="stat-val">${escapeHtml(item.originEra)}</span></div>
          </div>
        </section>
        ${renderHistoryPanel(item, { title: 'Bridge History & Continuity' })}
      `;
    }

    container.innerHTML = `
      <div class="inspector-top-bar">
        <button type="button" id="inspector-back-btn" class="back-btn">${escapeHtml(backLabel)}</button>
        ${statusPillHtml}
      </div>
      ${bodyHtml}
      ${gmCardHtml}
    `;

    wireGmEditorEvents(container, callbacks);

    const backBtn = document.getElementById('inspector-back-btn');
    if (backBtn && typeof onBack === 'function') {
      backBtn.addEventListener('click', onBack);
    }

    const onOpenFloorplan = callbacks && callbacks.onOpenFloorplan;
    if (typeof onOpenFloorplan === 'function') {
      container.querySelectorAll('[data-open-floorplan]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const bid = btn.getAttribute('data-open-floorplan');
          const b = buildingData && buildingData.buildings.find((x) => x.id === bid);
          if (b) onOpenFloorplan(b);
        });
      });
    }
    const onOpenLandmarkFloorplan = callbacks && callbacks.onOpenLandmarkFloorplan;
    if (typeof onOpenLandmarkFloorplan === 'function') {
      container.querySelectorAll('[data-open-landmark-floorplan]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const lid = btn.getAttribute('data-open-landmark-floorplan');
          const lm = layout && layout.landmarks && layout.landmarks.find((x) => x.id === lid);
          if (lm) onOpenLandmarkFloorplan(lm);
        });
      });
    }

    if (typeof onNavigate === 'function') {
      container.querySelectorAll('[data-nav-building]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const bid = btn.getAttribute('data-nav-building');
          const b = buildingData && buildingData.buildings.find((x) => x.id === bid);
          if (b) onNavigate('building', b);
        });
      });
      container.querySelectorAll('[data-nav-district]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const did = btn.getAttribute('data-nav-district');
          const d = layout && layout.districts.find((x) => x.id === did);
          if (d) onNavigate('district', d);
        });
      });
      container.querySelectorAll('[data-nav-road]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rid = btn.getAttribute('data-nav-road');
          const r = layout && layout.roads.find((x) => x.id === rid);
          if (r) onNavigate('road', r);
        });
      });
      container.querySelectorAll('[data-nav-gate]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const gid = btn.getAttribute('data-nav-gate');
          const g = layout && layout.fortifications.gates.find((x) => x.id === gid);
          if (g) onNavigate('gate', g);
        });
      });
      container.querySelectorAll('[data-nav-wall]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (layout && layout.fortifications) {
            onNavigate('wall', Object.assign({ id: 'city-wall' }, layout.fortifications));
          }
        });
      });
      container.querySelectorAll('[data-nav-person]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pid = btn.getAttribute('data-nav-person');
          const p = populationData && populationData.peopleById.get(pid);
          if (p) onNavigate('person', p);
        });
      });
      container.querySelectorAll('[data-nav-faction]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const fid = btn.getAttribute('data-nav-faction');
          const f = factionData && factionData.factionsById.get(fid);
          if (f) onNavigate('faction', f);
        });
      });
      container.querySelectorAll('[data-nav-ruin]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rid = btn.getAttribute('data-nav-ruin');
          const ru = layout && Array.isArray(layout.historicRuins) && layout.historicRuins.find((x) => x.id === rid);
          if (ru) onNavigate('ruin', ru);
        });
      });
    }
  }

  function renderInspector(
    container,
    subtitleEl,
    badgeEl,
    manifest,
    region,
    layout,
    buildingData,
    callbacks,
    geoLabels,
    populationData,
    factionData,
    continuity
  ) {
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

    const cityName = (buildingData && buildingData.settlementName) || meta.seed;
    const titleEl = document.querySelector('.panel-right .panel-title');
    if (titleEl) {
      titleEl.textContent = cityName;
    }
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

    const districtsHtml =
      layout && Array.isArray(layout.districts) && layout.districts.length
        ? `
          <section class="section-card">
            <h3 class="section-title">
              <span>Urban Districts (Click to Inspect)</span>
              <span class="mono" style="font-weight:500">${layout.districts.length} wards</span>
            </h3>
            <div class="stat-list">
              ${layout.districts
                .map((d) => {
                  const bCnt = buildingData
                    ? buildingData.buildings.filter((b) => b.districtId === d.id).length
                    : 0;
                  return `
                    <button type="button" class="link-row" data-nav-district="${escapeHtml(d.id)}">
                      <span><strong>${escapeHtml(d.name)}</strong> <span style="color:#64748b">(${escapeHtml(d.zone)})</span></span>
                      <span class="mono" style="font-size:11px">${bCnt > 0 ? `${fmt(bCnt)} bld · ` : ''}${d.areaHa} ha</span>
                    </button>
                  `;
                })
                .join('')}
            </div>
          </section>
        `
        : '';

    const factionsHtml =
      factionData && Array.isArray(factionData.factions) && factionData.factions.length > 0
        ? `
          <section class="section-card">
            <h3 class="section-title">
              <span>Factions, Guilds &amp; Gangs (Click to Highlight)</span>
              <span class="mono" style="font-weight:500">${factionData.factions.length} groups</span>
            </h3>
            <div class="stat-list">
              ${factionData.factions
                .map((f) => {
                  const infCls =
                    f.influence === 'Dominant'
                      ? 'stance-allied'
                      : f.influence === 'Strong'
                        ? 'stance-neutral'
                        : f.influence === 'Moderate'
                          ? 'stance-tense'
                          : 'stance-rival';
                  return `
                    <button type="button" class="link-row" data-nav-faction="${escapeHtml(f.id)}">
                      <span>
                        <strong>${escapeHtml(f.name)}</strong>
                        <span class="result-sub">${escapeHtml(f.typeLabel || f.type)} · HQ: ${escapeHtml(f.hqBuildingName || 'None')}</span>
                      </span>
                      <span class="stance-pill ${infCls}">${escapeHtml(f.influence)}</span>
                    </button>
                  `;
                })
                .join('')}
            </div>
          </section>
        `
        : '';

    const gmOverrides = callbacks && callbacks.gmOverrides ? callbacks.gmOverrides : null;
    const cityPatch =
      gmOverrides && CityGen.overrides
        ? CityGen.overrides.getOverride(gmOverrides, meta.eraId, 'city', 'city')
        : null;
    const cityGmCardHtml = renderGmEditorCard('city', 'city', buildingData || { settlementName: cityName }, cityPatch);

    const gmLogEntries =
      gmOverrides && CityGen.overrides
        ? CityGen.overrides.collectAnnotatedEntries(
            { manifest, layout, buildingData, populationData, factionData },
            gmOverrides
          )
        : [];
    const gmTrackerHtml =
      gmLogEntries.length > 0
        ? `
          <section class="section-card">
            <h3 class="section-title">
              <span>GM Campaign Log &amp; Overrides</span>
              <span class="mono" style="font-weight:500">${fmt(gmLogEntries.length)}</span>
            </h3>
            <div class="stat-list">
              ${gmLogEntries
                .map((e) => {
                  const navAttr =
                    e.type === 'city'
                      ? ''
                      : e.type === 'building'
                        ? `data-nav-building="${escapeHtml(e.id)}"`
                        : e.type === 'person' && e.item
                          ? `data-nav-person="${escapeHtml(e.id)}"`
                          : e.type === 'district'
                            ? `data-nav-district="${escapeHtml(e.id)}"`
                            : e.type === 'faction'
                              ? `data-nav-faction="${escapeHtml(e.id)}"`
                              : e.type === 'landmark'
                                ? `data-nav-landmark="${escapeHtml(e.id)}"`
                                : e.type === 'road'
                                  ? `data-nav-road="${escapeHtml(e.id)}"`
                                  : e.type === 'gate'
                                    ? `data-nav-gate="${escapeHtml(e.id)}"`
                                    : e.type === 'bridge'
                                      ? `data-nav-bridge="${escapeHtml(e.id)}"`
                                      : e.type === 'wall'
                                        ? `data-nav-wall="city-wall"`
                                        : e.type === 'ruin'
                                          ? `data-nav-ruin="${escapeHtml(e.id)}"`
                                          : '';
                  const stPill = renderStatusBadge(e.type, e.gmStatus);
                  const notePreview = e.gmNotes
                    ? escapeHtml(e.gmNotes.length > 72 ? `${e.gmNotes.slice(0, 72)}…` : e.gmNotes)
                    : escapeHtml(e.subtitle || e.type);
                  if (!navAttr) {
                    return `<div class="stat-row"><span><strong>${escapeHtml(e.name)}</strong> ${stPill}<span class="result-sub">${notePreview}</span></span><span class="mono" style="font-size:10px;color:#64748b">${escapeHtml(e.type)}</span></div>`;
                  }
                  return `
                    <button type="button" class="link-row${e.gmStatus === 'dead' || e.gmStatus === 'destroyed' ? ' is-deceased' : ''}" ${navAttr}>
                      <span>
                        <strong>${escapeHtml(e.name)}</strong> ${stPill}${renderNoteBadge(e.gmNotes)}
                        <span class="result-sub">${notePreview}</span>
                      </span>
                      <span class="mono" style="font-size:10px;color:#64748b">${escapeHtml(e.type)}</span>
                    </button>
                  `;
                })
                .join('')}
            </div>
          </section>
        `
        : '';

    const notablesHtml =
      populationData && Array.isArray(populationData.notables) && populationData.notables.length > 0
        ? `
          <section class="section-card">
            <h3 class="section-title">
              <span>Notable Citizens &amp; Leadership</span>
              <span class="mono" style="font-weight:500">${populationData.mode === 'eager' ? `${fmt(populationData.people.length)} hydrated` : 'Lazy mode'}</span>
            </h3>
            <div class="stat-list">
              ${populationData.notables
                .map(
                  (p) => `
                  <button type="button" class="link-row${p.gmStatus === 'dead' ? ' is-deceased' : ''}" data-nav-person="${escapeHtml(p.id)}">
                    <span>
                      <strong>${escapeHtml(p.name)}</strong>${p.employmentStatus === 'underworld' ? ' <span class="mod-pill is-down">Underworld</span>' : ''} ${renderStatusBadge('person', p.gmStatus)}${renderNoteBadge(p.gmNotes)}
                      <span class="result-sub">${escapeHtml(p.occupation)} · ${escapeHtml(p.socialClass || '')}</span>
                    </span>
                    <span class="mono" style="font-size:10.5px;color:#64748b">Age ${p.age}</span>
                  </button>
                `
                )
                .join('')}
            </div>
          </section>
        `
        : '';

    const geoHtml =
      Array.isArray(geoLabels) && geoLabels.length > 0
        ? `
          <section class="section-card">
            <h3 class="section-title">Surrounding Geography</h3>
            <div class="stat-list">
              ${geoLabels
                .map(
                  (gl) => `
                  <button type="button" class="link-row" data-nav-geo="${escapeHtml(gl.id)}">
                    <span><strong>${escapeHtml(gl.name)}</strong></span>
                    <span class="mono" style="font-size:11px;color:#64748b">${escapeHtml(gl.feature)}</span>
                  </button>
                `
                )
                .join('')}
            </div>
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

      ${(() => {
        const pl = region && region.pluralism;
        if (!pl) return '';
        const cBar = pl.culturalMakeup
          .map((c, idx) => `<div class="bar-seg" style="width:${c.share}%;background:${WORKFORCE_COLORS[idx % WORKFORCE_COLORS.length]}" title="${escapeHtml(c.label)}: ${c.share}%"></div>`)
          .join('');
        const cRows = pl.culturalMakeup
          .map((c, idx) => {
            const roleTag = c.status === 'ruling' ? ' (Ruling)' : c.status === 'substrate' ? ' (Native)' : '';
            return `
              <div class="stat-row">
                <span class="stat-key"><span class="legend-dot" style="background:${WORKFORCE_COLORS[idx % WORKFORCE_COLORS.length]}"></span>${escapeHtml(c.label)}${roleTag}</span>
                <span class="stat-val">${fmt(c.count)} <span style="color:#64748b;font-weight:400">(${c.share}%)</span></span>
              </div>
            `;
          })
          .join('');
        const rBar = pl.religiousMakeup
          .map((r, idx) => `<div class="bar-seg" style="width:${r.share}%;background:${WORKFORCE_COLORS[(idx + 2) % WORKFORCE_COLORS.length]}" title="${escapeHtml(r.label)}: ${r.share}%"></div>`)
          .join('');
        const rRows = pl.religiousMakeup
          .map(
            (r, idx) => `
              <div class="stat-row">
                <span class="stat-key"><span class="legend-dot" style="background:${WORKFORCE_COLORS[(idx + 2) % WORKFORCE_COLORS.length]}"></span>${escapeHtml(r.label)}</span>
                <span class="stat-val">${fmt(r.count)} <span style="color:#64748b;font-weight:400">(${r.share}%)</span></span>
              </div>
            `
          )
          .join('');
        return `
          <section class="section-card">
            <h3 class="section-title">Cultural &amp; Religious Composition</h3>
            <p class="section-desc">${escapeHtml(pl.summary)}</p>
            <h4 class="trade-subheading">Cultures &amp; Peoples</h4>
            <div class="bar-track">${cBar}</div>
            <div class="stat-list" style="margin-bottom:10px">${cRows}</div>
            <h4 class="trade-subheading">Religions &amp; Cults</h4>
            <div class="bar-track">${rBar}</div>
            <div class="stat-list">${rRows}</div>
          </section>
        `;
      })()}

      ${(() => {
        const cont = continuity || null;
        if (!cont) return '';
        const chronRows = (cont.chronicle || [])
          .map(
            (c) => `
              <div class="stat-row" style="align-items:flex-start;gap:8px">
                <span class="stat-key" style="min-width:96px;font-weight:600">${escapeHtml(c.era)}</span>
                <span class="stat-val" style="text-align:right;font-weight:400">${escapeHtml(c.event)}</span>
              </div>
            `
          )
          .join('');
        const ruinsList = (layout && Array.isArray(layout.historicRuins) ? layout.historicRuins : [])
          .map(
            (r) => `
              <button type="button" class="link-row" data-nav-ruin="${escapeHtml(r.id)}">
                <span><strong>${escapeHtml(r.name)}</strong> <span class="result-sub">Formerly ${escapeHtml(r.originalName)}</span></span>
                <span class="mod-pill">Ruin</span>
              </button>
            `
          )
          .join('');
        const repList = (cont.repurposedSites || [])
          .filter((rs) => rs.buildingId)
          .map(
            (rs) => `
              <button type="button" class="link-row" data-nav-building="${escapeHtml(rs.buildingId)}">
                <span><strong>${escapeHtml(rs.name)}</strong> <span class="result-sub">${rs.status === 'surviving' ? 'Surviving from' : 'Atop'} ${escapeHtml(rs.originalName)}</span></span>
                <span class="mod-pill">${rs.status === 'surviving' ? 'Surviving' : 'Repurposed'}</span>
              </button>
            `
          )
          .join('');
        return `
          <section class="section-card">
            <h3 class="section-title">
              <span>Historical Continuity Chronicle</span>
              <span class="mono" style="font-weight:500">${escapeHtml(cont.eraChain.join(' → '))}</span>
            </h3>
            <div class="meta-tags" style="margin-bottom:8px">
              <span class="tag tag-accent">Founded: ${escapeHtml(cont.foundingEraName)}</span>
              ${cont.originalSettlementName !== cont.evolvedSettlementName ? `<span class="tag">Formerly ${escapeHtml(cont.originalSettlementName)}</span>` : '<span class="tag">Original Name Retained</span>'}
              ${cont.inheritedSurnames && cont.inheritedSurnames.length ? `<span class="tag">${cont.inheritedSurnames.length} Enduring Lineages</span>` : ''}
            </div>
            <div class="stat-list" style="margin-bottom:8px">${chronRows}</div>
            ${cont.inheritedSurnames && cont.inheritedSurnames.length ? `<p class="section-desc" style="margin-bottom:8px"><strong>Surviving Classical Family Names:</strong> ${escapeHtml(cont.inheritedSurnames.join(', '))}</p>` : ''}
            ${repList ? `<h4 class="trade-subheading">Repurposed Foundations</h4><div class="stat-list" style="margin-bottom:8px">${repList}</div>` : ''}
            ${ruinsList ? `<h4 class="trade-subheading">Classical Ruins on Map (Click to Focus)</h4><div class="stat-list">${ruinsList}</div>` : ''}
          </section>
        `;
      })()}

      ${cityGmCardHtml}

      ${gmTrackerHtml}

      ${factionsHtml}

      ${notablesHtml}

      ${districtsHtml}

      ${geoHtml}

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

    wireGmEditorEvents(container, callbacks);

    const onNavigate = callbacks && callbacks.onNavigate;
    if (typeof onNavigate === 'function') {
      container.querySelectorAll('[data-nav-landmark]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const lid = btn.getAttribute('data-nav-landmark');
          const lm = layout && layout.landmarks && layout.landmarks.find((x) => x.id === lid);
          if (lm) onNavigate('landmark', lm);
        });
      });
      container.querySelectorAll('[data-nav-road]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rid = btn.getAttribute('data-nav-road');
          const r = layout && layout.roads && layout.roads.find((x) => x.id === rid);
          if (r) onNavigate('road', r);
        });
      });
      container.querySelectorAll('[data-nav-gate]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const gid = btn.getAttribute('data-nav-gate');
          const g = layout && layout.fortifications && layout.fortifications.gates.find((x) => x.id === gid);
          if (g) onNavigate('gate', g);
        });
      });
      container.querySelectorAll('[data-nav-bridge]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const brid = btn.getAttribute('data-nav-bridge');
          const br = layout && layout.bridges && layout.bridges.find((x) => x.id === brid);
          if (br) onNavigate('bridge', br);
        });
      });
      container.querySelectorAll('[data-nav-wall]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (layout && layout.fortifications) {
            onNavigate('wall', Object.assign({ id: 'city-wall' }, layout.fortifications));
          }
        });
      });
      container.querySelectorAll('[data-nav-district]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const did = btn.getAttribute('data-nav-district');
          const d = layout && layout.districts.find((x) => x.id === did);
          if (d) onNavigate('district', d);
        });
      });
      container.querySelectorAll('[data-nav-geo]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const gid = btn.getAttribute('data-nav-geo');
          const g = Array.isArray(geoLabels) && geoLabels.find((x) => x.id === gid);
          if (g) onNavigate('geo', g);
        });
      });
      container.querySelectorAll('[data-nav-person]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pid = btn.getAttribute('data-nav-person');
          const p = populationData && populationData.peopleById.get(pid);
          if (p) onNavigate('person', p);
        });
      });
      container.querySelectorAll('[data-nav-faction]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const fid = btn.getAttribute('data-nav-faction');
          const f = factionData && factionData.factionsById.get(fid);
          if (f) onNavigate('faction', f);
        });
      });
      container.querySelectorAll('[data-nav-ruin]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rid = btn.getAttribute('data-nav-ruin');
          const ru = layout && Array.isArray(layout.historicRuins) && layout.historicRuins.find((x) => x.id === rid);
          if (ru) onNavigate('ruin', ru);
        });
      });
      container.querySelectorAll('[data-nav-building]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const bid = btn.getAttribute('data-nav-building');
          const b = buildingData && buildingData.buildings.find((x) => x.id === bid);
          if (b) onNavigate('building', b);
        });
      });
    }
  }

  function renderSearchResults(container, searchResult, callbacks) {
    const onNavigate = callbacks && callbacks.onNavigate;
    const onClear = callbacks && callbacks.onClear;

    if (!searchResult || !searchResult.isActive) return;

    if (searchResult.totalMatches === 0) {
      container.innerHTML = `
        <section class="section-card">
          <h3 class="section-title">No Matching Results</h3>
          <p class="section-desc">Try searching by building type (e.g. <em>bakery</em>, <em>temple</em>, <em>inn</em>), citizen name, guild/gang, street name, district, or clearing a filter.</p>
          <button type="button" id="empty-clear-search-btn" class="btn btn-secondary btn-sm">Clear Search &amp; Filters</button>
        </section>
      `;
      const btn = document.getElementById('empty-clear-search-btn');
      if (btn && typeof onClear === 'function') btn.addEventListener('click', onClear);
      return;
    }

    let html = '';

    // 0. Matching Factions, Guilds & Gangs
    if (searchResult.matchedFactions && searchResult.matchedFactions.length > 0) {
      const fRows = searchResult.matchedFactions
        .map(
          (f) => `
          <button type="button" class="link-row" data-sr-type="faction" data-sr-id="${escapeHtml(f.id)}">
            <span>
              <strong>${escapeHtml(f.name)}</strong>
              <span class="result-sub">${escapeHtml(f.typeLabel || f.type)} · HQ: ${escapeHtml(f.hqBuildingName || '')}</span>
            </span>
            <span class="mono" style="font-size:10.5px;color:#64748b">${escapeHtml(f.influence || '')}</span>
          </button>
        `
        )
        .join('');
      html += `
        <section class="section-card">
          <h3 class="section-title">
            <span>Factions, Guilds &amp; Gangs</span>
            <span class="mono">${fmt(searchResult.matchedFactions.length)}</span>
          </h3>
          <div class="stat-list">${fRows}</div>
        </section>
      `;
    }

    // 1. Matching Citizens / People
    if (searchResult.matchedPeople.length > 0) {
      const pRows = searchResult.matchedPeople
        .slice(0, 40)
        .map(
          (p) => `
          <button type="button" class="link-row" data-sr-type="person" data-sr-id="${escapeHtml(p.id)}">
            <span>
              <strong>${escapeHtml(p.name)}</strong>
              <span class="result-sub">${escapeHtml(p.occupation || '')}${p.districtName ? ` · ${escapeHtml(p.districtName)}` : ''}</span>
            </span>
          </button>
        `
        )
        .join('');
      html += `
        <section class="section-card">
          <h3 class="section-title">
            <span>Citizens</span>
            <span class="mono">${fmt(searchResult.matchedPeople.length)}</span>
          </h3>
          <div class="stat-list">${pRows}</div>
        </section>
      `;
    }

    // 2. Matching Buildings
    if (searchResult.matchedBuildings.length > 0) {
      const shown = searchResult.matchedBuildings.slice(0, 80);
      const bRows = shown
        .map(
          (b) => `
          <button type="button" class="link-row" data-sr-type="building" data-sr-id="${escapeHtml(b.id)}">
            <span>
              <strong>${escapeHtml(b.name)}</strong>
              <span class="result-sub">${escapeHtml(b.typeName)} · ${escapeHtml(b.streetName)} · ${escapeHtml(b.districtName)}</span>
            </span>
            <span class="mono" style="font-size:10.5px;color:#64748b">${escapeHtml(b.category)}</span>
          </button>
        `
        )
        .join('');
      const capNote =
        searchResult.matchedBuildings.length > shown.length
          ? `<p class="section-desc" style="margin:6px 0 0">Showing first ${shown.length} of ${fmt(searchResult.matchedBuildings.length)} matching buildings (all highlighted on map).</p>`
          : '';
      html += `
        <section class="section-card">
          <h3 class="section-title">
            <span>Buildings (Click to Focus)</span>
            <span class="mono">${fmt(searchResult.matchedBuildings.length)}</span>
          </h3>
          <div class="stat-list">${bRows}</div>
          ${capNote}
        </section>
      `;
    }

    // 3. Matching Streets
    if (searchResult.matchedStreets.length > 0) {
      const sRows = searchResult.matchedStreets
        .slice(0, 25)
        .map(
          (r) => `
          <button type="button" class="link-row" data-sr-type="street" data-sr-id="${escapeHtml(r.id)}">
            <span><strong>${escapeHtml(r.name)}</strong></span>
            <span class="mono" style="font-size:10.5px;color:#64748b">${escapeHtml(r.tier)}</span>
          </button>
        `
        )
        .join('');
      html += `
        <section class="section-card">
          <h3 class="section-title">
            <span>Streets</span>
            <span class="mono">${fmt(searchResult.matchedStreets.length)}</span>
          </h3>
          <div class="stat-list">${sRows}</div>
        </section>
      `;
    }

    // 4. Matching Districts, Landmarks & Gates
    if (searchResult.matchedDistricts.length > 0) {
      const dRows = searchResult.matchedDistricts
        .map(
          (d) => `
          <button type="button" class="link-row" data-sr-type="district" data-sr-id="${escapeHtml(d.id)}">
            <span><strong>${escapeHtml(d.name)}</strong> <span style="color:#64748b">(${escapeHtml(d.zone)})</span></span>
            <span class="mono" style="font-size:10.5px">${d.areaHa} ha</span>
          </button>
        `
        )
        .join('');
      html += `
        <section class="section-card">
          <h3 class="section-title">
            <span>Districts</span>
            <span class="mono">${fmt(searchResult.matchedDistricts.length)}</span>
          </h3>
          <div class="stat-list">${dRows}</div>
        </section>
      `;
    }

    if (
      searchResult.matchedLandmarks.length > 0 ||
      searchResult.matchedGates.length > 0 ||
      (searchResult.matchedBridges && searchResult.matchedBridges.length > 0) ||
      (searchResult.matchedGeo && searchResult.matchedGeo.length > 0)
    ) {
      const lmRows = searchResult.matchedLandmarks
        .map(
          (lm) => `
          <button type="button" class="link-row" data-sr-type="landmark" data-sr-id="${escapeHtml(lm.id)}">
            <span><strong>${escapeHtml(lm.name)}</strong><span class="result-sub">${escapeHtml(lm.subtitle || lm.kind)}</span></span>
            <span class="mono" style="font-size:10.5px;color:#64748b">landmark</span>
          </button>
        `
        )
        .join('');
      const gRows = searchResult.matchedGates
        .map(
          (g) => `
          <button type="button" class="link-row" data-sr-type="gate" data-sr-id="${escapeHtml(g.id)}">
            <span><strong>${escapeHtml(g.name)}</strong></span>
            <span class="mono" style="font-size:10.5px;color:#64748b">gate</span>
          </button>
        `
        )
        .join('');
      const brRows = (searchResult.matchedBridges || [])
        .map(
          (br) => `
          <button type="button" class="link-row" data-sr-type="bridge" data-sr-id="${escapeHtml(br.id)}">
            <span><strong>${escapeHtml(br.name)}</strong></span>
            <span class="mono" style="font-size:10.5px;color:#64748b">bridge</span>
          </button>
        `
        )
        .join('');
      const geoRows = (searchResult.matchedGeo || [])
        .map(
          (gl) => `
          <button type="button" class="link-row" data-sr-type="geo" data-sr-id="${escapeHtml(gl.id)}">
            <span><strong>${escapeHtml(gl.name)}</strong></span>
            <span class="mono" style="font-size:10.5px;color:#64748b">${escapeHtml(gl.feature)}</span>
          </button>
        `
        )
        .join('');
      html += `
        <section class="section-card">
          <h3 class="section-title">Landmarks, Gates, Bridges &amp; Geography</h3>
          <div class="stat-list">${lmRows}${gRows}${brRows}${geoRows}</div>
        </section>
      `;
    }

    container.innerHTML = html;

    if (typeof onNavigate === 'function') {
      container.querySelectorAll('[data-sr-type]').forEach((btn) => {
        btn.addEventListener('click', () => {
          onNavigate(btn.getAttribute('data-sr-type'), btn.getAttribute('data-sr-id'));
        });
      });
    }
  }

  CityGen.ui = CityGen.ui || {};
  CityGen.ui.renderInspector = renderInspector;
  CityGen.ui.renderSelectionInspector = renderSelectionInspector;
  CityGen.ui.renderSearchResults = renderSearchResults;
})(globalThis.CityGen = globalThis.CityGen || {});
