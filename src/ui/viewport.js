/**
 * Interactive HiDPI 2D Architectural Cartographic Canvas Viewport.
 * Renders baked terrain & hydrology, Marching Squares contours, Voronoi districts,
 * cultural street networks, fortifications/gates/towers, bridges, harbors,
 * regional highways/sea lanes, and supports hover/click hit-testing.
 */
(function (CityGen) {
  'use strict';

  function lerpColor(c1, c2, t) {
    const k = Math.max(0, Math.min(1, t));
    return [
      Math.round(c1[0] + (c2[0] - c1[0]) * k),
      Math.round(c1[1] + (c2[1] - c1[1]) * k),
      Math.round(c1[2] + (c2[2] - c1[2]) * k)
    ];
  }

  class MapViewport {
    constructor(canvas, hudElements, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.hud = hudElements || {};
      this.callbacks = callbacks || {};

      this.themeId = 'clean';

      this.camera = {
        x: 0,
        y: 0,
        zoom: 0.65,
        minZoom: 0.08,
        maxZoom: 8.0
      };

      this.layers = {
        terrain: true,
        contours: true,
        districts: true,
        roads: true,
        parcels: false,
        buildings: true,
        walls: true,
        landmarks: true,
        routes: true,
        streetLabels: true,
        gateLabels: true,
        geoLabels: true,
        grid: false
      };

      this.manifest = null;
      this.region = null;
      this.terrain = null;
      this.layout = null;
      this.buildingData = null;
      this.geoLabels = [];

      this._terrainCanvas = null;
      this._terrainCacheKey = '';

      this._hovered = null;
      this._selected = null;
      this.filterState = null;
      this.focusedPersonLinks = null;
      this.focusedFaction = null;

      this._isDragging = false;
      this._dragDistance = 0;
      this._lastPointer = { x: 0, y: 0 };
      this._hoverWorld = { x: 0, y: 0 };
      this._dpr = window.devicePixelRatio || 1;
      this._width = 800;
      this._height = 600;

      this._bindEvents();
      this.resize();
      this.render();
    }

    _bindEvents() {
      const c = this.canvas;

      c.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        this._isDragging = true;
        this._dragDistance = 0;
        this._lastPointer = { x: e.clientX, y: e.clientY };
        c.classList.add('is-dragging');
        c.setPointerCapture(e.pointerId);
      });

      c.addEventListener('pointermove', (e) => {
        const rect = c.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;

        if (this._isDragging) {
          const dx = e.clientX - this._lastPointer.x;
          const dy = e.clientY - this._lastPointer.y;
          this._dragDistance += Math.hypot(dx, dy);
          this._lastPointer = { x: e.clientX, y: e.clientY };
          this.camera.x -= dx / this.camera.zoom;
          this.camera.y -= dy / this.camera.zoom;
          this.render();
        } else {
          const worldPt = this.screenToWorld(sx, sy);
          const hit = this._hitTest(worldPt);
          const prevKey = this._hovered ? `${this._hovered.type}:${this._hovered.item.id}` : '';
          const nextKey = hit ? `${hit.type}:${hit.item.id}` : '';
          if (prevKey !== nextKey) {
            this._hovered = hit;
            c.style.cursor = hit ? 'pointer' : 'grab';
            this._updateHoverReadout();
            this.render();
          }
        }

        this._hoverWorld = this.screenToWorld(sx, sy);
        this._updateHud();
      });

      const endDrag = (e) => {
        if (!this._isDragging) return;
        const wasClick = this._dragDistance < 5;
        this._isDragging = false;
        c.classList.remove('is-dragging');
        try {
          c.releasePointerCapture(e.pointerId);
        } catch (_) {
          // ignore
        }

        if (wasClick) {
          const rect = c.getBoundingClientRect();
          const worldPt = this.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
          const hit = this._hitTest(worldPt);
          this._selected = hit;
          this.render();
          if (typeof this.callbacks.onSelect === 'function') {
            this.callbacks.onSelect(hit);
          }
        }
      };

      c.addEventListener('pointerup', endDrag);
      c.addEventListener('pointercancel', endDrag);

      c.addEventListener(
        'wheel',
        (e) => {
          e.preventDefault();
          const rect = c.getBoundingClientRect();
          const sx = e.clientX - rect.left;
          const sy = e.clientY - rect.top;
          const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
          this.zoomAt(sx, sy, factor);
        },
        { passive: false }
      );

      c.addEventListener('dblclick', (e) => {
        const rect = c.getBoundingClientRect();
        this.zoomAt(e.clientX - rect.left, e.clientY - rect.top, 1.45);
      });

      window.addEventListener('resize', () => {
        this.resize();
        this.render();
      });
    }

    resize() {
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      this._width = Math.max(100, Math.floor(rect.width));
      this._height = Math.max(100, Math.floor(rect.height));
      this._dpr = window.devicePixelRatio || 1;
      this.canvas.width = Math.floor(this._width * this._dpr);
      this.canvas.height = Math.floor(this._height * this._dpr);
    }

    screenToWorld(sx, sy) {
      return {
        x: (sx - this._width * 0.5) / this.camera.zoom + this.camera.x,
        y: (sy - this._height * 0.5) / this.camera.zoom + this.camera.y
      };
    }

    worldToScreen(wx, wy) {
      return {
        x: (wx - this.camera.x) * this.camera.zoom + this._width * 0.5,
        y: (wy - this.camera.y) * this.camera.zoom + this._height * 0.5
      };
    }

    zoomAt(sx, sy, factor) {
      const before = this.screenToWorld(sx, sy);
      const nextZoom = CityGen.core.geom.clamp(
        this.camera.zoom * factor,
        this.camera.minZoom,
        this.camera.maxZoom
      );
      this.camera.zoom = nextZoom;
      const after = this.screenToWorld(sx, sy);
      this.camera.x += before.x - after.x;
      this.camera.y += before.y - after.y;
      this.render();
      this._updateHud();
    }

    zoomBy(factor) {
      this.zoomAt(this._width * 0.5, this._height * 0.5, factor);
    }

    getTheme() {
      return CityGen.ui.getMapTheme(this.themeId);
    }

    setTheme(themeId) {
      const theme = CityGen.ui.getMapTheme(themeId);
      if (this.themeId === theme.id) return theme;
      this.themeId = theme.id;
      this._bakeTerrainIfNeeded();
      this.render();
      return theme;
    }

    toggleLayer(layerName) {
      if (this.layers[layerName] === undefined) return false;
      this.layers[layerName] = !this.layers[layerName];
      this.render();
      return this.layers[layerName];
    }

    clearSelection() {
      this._selected = null;
      this.focusedPersonLinks = null;
      this.focusedFaction = null;
      this.render();
    }

    setFocusedFaction(faction, hqBuilding, affiliatedBuildings) {
      if (!faction) {
        this.focusedFaction = null;
        this.render();
        return;
      }
      this.focusedPersonLinks = null;
      this.focusedFaction = {
        faction,
        hqBuilding: hqBuilding || null,
        affiliatedBuildings: Array.isArray(affiliatedBuildings) ? affiliatedBuildings : []
      };

      const pts = [];
      if (hqBuilding) pts.push({ x: hqBuilding.x, y: hqBuilding.y });
      for (const b of this.focusedFaction.affiliatedBuildings) {
        pts.push({ x: b.x, y: b.y });
      }
      if (pts.length > 0) {
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const p of pts) {
          if (p.x < minX) minX = p.x;
          if (p.y < minY) minY = p.y;
          if (p.x > maxX) maxX = p.x;
          if (p.y > maxY) maxY = p.y;
        }
        this.camera.x = (minX + maxX) * 0.5;
        this.camera.y = (minY + maxY) * 0.5;
        const spanW = Math.max(120, (maxX - minX) * 1.65);
        const spanH = Math.max(120, (maxY - minY) * 1.65);
        const z = Math.min(this._width / spanW, this._height / spanH);
        this.camera.zoom = CityGen.core.geom.clamp(z, this.camera.minZoom, 1.9);
      }
      this.render();
      this._updateHud();
    }

    setFocusedPerson(homeBld, workBld) {
      if (!homeBld && !workBld) {
        this.focusedPersonLinks = null;
        this.render();
        return;
      }
      this.focusedPersonLinks = { homeBld: homeBld || null, workBld: workBld || null };
      const pts = [];
      if (homeBld) pts.push({ x: homeBld.x, y: homeBld.y });
      if (workBld) pts.push({ x: workBld.x, y: workBld.y });
      if (pts.length === 1) {
        this.camera.x = pts[0].x;
        this.camera.y = pts[0].y;
        if (this.camera.zoom < 1.35) this.camera.zoom = 1.55;
      } else if (pts.length === 2) {
        this.camera.x = (pts[0].x + pts[1].x) * 0.5;
        this.camera.y = (pts[0].y + pts[1].y) * 0.5;
        const span = Math.max(120, CityGen.core.geom.dist(pts[0], pts[1]) * 1.9);
        const minDim = Math.min(this._width, this._height);
        this.camera.zoom = CityGen.core.geom.clamp(minDim / span, this.camera.minZoom, 2.0);
      }
      this.render();
      this._updateHud();
    }

    setFilterState(filterState) {
      this.filterState = filterState && filterState.isActive ? filterState : null;
      this.render();
    }

    fitMatches() {
      if (!this.filterState || !this.filterState.isActive) return;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;

      const addPt = (x, y) => {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      };

      for (const b of this.filterState.matchedBuildings) {
        addPt(b.x - b.width, b.y - b.depth);
        addPt(b.x + b.width, b.y + b.depth);
      }
      if (!Number.isFinite(minX)) {
        for (const r of this.filterState.matchedStreets) {
          for (const p of r.points) addPt(p.x, p.y);
        }
      }
      if (!Number.isFinite(minX)) {
        for (const d of this.filterState.matchedDistricts) {
          for (const p of d.polygon) addPt(p.x, p.y);
        }
      }
      if (!Number.isFinite(minX)) return;

      this.camera.x = (minX + maxX) * 0.5;
      this.camera.y = (minY + maxY) * 0.5;
      const spanW = Math.max(90, (maxX - minX) * 1.35);
      const spanH = Math.max(90, (maxY - minY) * 1.35);
      const z = Math.min(this._width / spanW, this._height / spanH);
      this.camera.zoom = CityGen.core.geom.clamp(z, this.camera.minZoom, Math.min(2.6, this.camera.maxZoom));
      this.render();
      this._updateHud();
    }

    selectAndFocus(type, item) {
      this._selected = item ? { type, item } : null;
      if (item) {
        let x = 0;
        let y = 0;
        if (item.x !== undefined) {
          x = item.x;
          y = item.y;
        } else if (item.point) {
          x = item.point.x;
          y = item.point.y;
        } else if (item.center) {
          x = item.center.x;
          y = item.center.y;
        } else if (item.centroid) {
          x = item.centroid.x;
          y = item.centroid.y;
        } else if (Array.isArray(item.points) && item.points.length > 0) {
          const mid = item.points[Math.floor(item.points.length * 0.5)];
          x = mid.x;
          y = mid.y;
        } else if (type === 'wall' && this.terrain) {
          this.fitToSettlement();
          this._selected = { type, item };
          this.render();
          return;
        }
        this.camera.x = x;
        this.camera.y = y;
        if ((type === 'building' || type === 'gate' || type === 'bridge' || type === 'ruin') && this.camera.zoom < 1.35) {
          this.camera.zoom = 1.6;
        }
      }
      this.render();
      this._updateHud();
    }

    setScene({ manifest, region, terrain, layout, buildingData, geoLabels }) {
      this.manifest = manifest;
      this.region = region;
      this.terrain = terrain;
      this.layout = layout;
      this.buildingData = buildingData || null;
      this.geoLabels = Array.isArray(geoLabels) ? geoLabels : [];
      this._hovered = null;
      this._selected = null;
      this.filterState = null;
      this.focusedPersonLinks = null;
      this.focusedFaction = null;
      this._updateHoverReadout();

      this._bakeTerrainIfNeeded();
      this.fitToSettlement();
    }

    fitToSettlement() {
      if (this.terrain && this.layout) {
        const wr = this.terrain.meta.worldRadius || 800;
        const minDim = Math.min(this._width, this._height);
        // Scale minZoom dynamically so wide Industrial/Modern metropolitan maps can zoom all the way out to the edges
        this.camera.minZoom = Math.min(0.08, Math.max(0.008, (minDim * 0.42) / Math.max(1000, wr * 1.1)));
        const civic = this.terrain.anchors.civicCenter;
        this.camera.x = civic.x;
        this.camera.y = civic.y;
        const r = Math.max(this.layout.meta.urbanRadius * 1.45, 180);
        this.camera.zoom = CityGen.core.geom.clamp((minDim * 0.42) / r, this.camera.minZoom, this.camera.maxZoom);
      } else {
        this.camera.minZoom = 0.08;
        this.camera.x = 0;
        this.camera.y = 0;
        this.camera.zoom = 0.75;
      }
      this.render();
      this._updateHud();
    }

    _hitTest(worldPt) {
      if (!this.layout) return null;
      const G = CityGen.core.geom;

      // 1. Gates (compact high-priority targets on fortification walls)
      if (this.layers.walls && this.layout.fortifications.wallType !== 'none') {
        const gateR = Math.max(11, 14 / this.camera.zoom);
        for (const gate of this.layout.fortifications.gates) {
          if (G.dist(worldPt, gate.point) <= gateR) {
            return { type: 'gate', item: gate };
          }
        }
      }

      // 2. Bridges
      if (this.layers.roads) {
        const brR = Math.max(15, 14 / this.camera.zoom);
        for (const br of this.layout.bridges) {
          if (G.dist(worldPt, br.center) <= brR) {
            return { type: 'bridge', item: br };
          }
        }
      }

      // 3. Individual Buildings (O(1) SpatialHash lookup!)
      if (this.layers.buildings && this.buildingData && this.buildingData.index) {
        const candidates = this.buildingData.index.queryBounds({
          minX: worldPt.x - 24,
          minY: worldPt.y - 24,
          maxX: worldPt.x + 24,
          maxY: worldPt.y + 24
        });
        let closest = null;
        let closestDist = Infinity;
        for (let i = 0; i < candidates.length; i++) {
          const b = candidates[i];
          if (
            this.filterState &&
            this.filterState.isActive &&
            this.filterState.hideNonMatches &&
            !this.filterState.matchedBuildingIds.has(b.id)
          ) {
            continue;
          }
          const dx = worldPt.x - b.x;
          const dy = worldPt.y - b.y;
          const cos = Math.cos(-b.angle);
          const sin = Math.sin(-b.angle);
          const lx = dx * cos - dy * sin;
          const ly = dx * sin + dy * cos;
          const pad = 2.5 / this.camera.zoom;
          const hit =
            b.shape === 'round'
              ? Math.hypot(lx, ly) <= b.width * 0.5 + pad
              : Math.abs(lx) <= b.width * 0.5 + pad && Math.abs(ly) <= b.depth * 0.5 + pad;
          if (hit) {
            const d = Math.hypot(dx, dy);
            if (d < closestDist) {
              closestDist = d;
              closest = b;
            }
          }
        }
        if (closest) {
          return { type: 'building', item: closest };
        }
      }

      // 4. Fortification Wall perimeter (main wall or outer proteichisma wall)
      if (this.layers.walls && this.layout.fortifications.wallPolygon.length >= 3) {
        const wallTol = Math.max(6, 9 / this.camera.zoom);
        const polys = [this.layout.fortifications.wallPolygon];
        if (this.layout.fortifications.outerWallPolygon) {
          polys.push(this.layout.fortifications.outerWallPolygon);
        }
        for (const poly of polys) {
          for (let i = 0; i < poly.length; i++) {
            const a = poly[i];
            const b = poly[(i + 1) % poly.length];
            if (G.pointToSegmentDist(worldPt, a, b) <= wallTol) {
              return {
                type: 'wall',
                item: Object.assign({ id: 'city-wall' }, this.layout.fortifications)
              };
            }
          }
        }
      }

      // 5. Roads / Streets
      if (this.layers.roads && this.layout.roads.length > 0) {
        const roadTol = Math.max(5.5, 8 / this.camera.zoom);
        let bestRoad = null;
        let bestRoadDist = roadTol;
        for (let i = 0; i < this.layout.roads.length; i++) {
          const r = this.layout.roads[i];
          for (let s = 0; s < r.points.length - 1; s++) {
            const d = G.pointToSegmentDist(worldPt, r.points[s], r.points[s + 1]);
            if (d < bestRoadDist) {
              bestRoadDist = d;
              bestRoad = r;
            }
          }
        }
        if (bestRoad) {
          return { type: 'road', item: bestRoad };
        }
      }

      // 6. Landmarks & Historic Classical Ruins
      if (this.layers.landmarks) {
        if (Array.isArray(this.layout.historicRuins)) {
          for (const ruin of this.layout.historicRuins) {
            if (!ruin.point) continue;
            const hitR = Math.max(ruin.radius || 14, 18 / this.camera.zoom);
            if (G.dist(worldPt, ruin.point) <= hitR) {
              return { type: 'ruin', item: ruin };
            }
          }
        }
        for (const lm of this.layout.landmarks) {
          const hitR = Math.max(lm.radius, 18 / this.camera.zoom);
          if (G.dist(worldPt, lm.point) <= hitR) {
            return { type: 'landmark', item: lm };
          }
        }
      }

      // 7. Districts
      if (this.layers.districts) {
        for (const dist of this.layout.districts) {
          if (G.pointInPolygon(worldPt, dist.polygon)) {
            return { type: 'district', item: dist };
          }
        }
      }

      return null;
    }

    _updateHoverReadout() {
      const el = this.hud.hoverReadout;
      if (!el) return;
      if (!this._hovered) {
        el.hidden = true;
        return;
      }
      const { type, item } = this._hovered;
      el.hidden = false;
      if (type === 'building') {
        el.textContent = `${item.name} · ${item.typeName} · ${item.streetName}`;
      } else if (type === 'road') {
        const surf = item.details ? item.details.surface : item.tier;
        el.textContent = `${item.name || 'Unnamed Street'} · ${surf}`;
      } else if (type === 'wall') {
        const kind = item.wallDetails ? item.wallDetails.kind : 'City Wall';
        const perim = this.manifest && this.manifest.fortifications.wallPerimeterMeters;
        el.textContent = perim ? `${kind} · ${perim.toLocaleString('en-US')} m` : kind;
      } else if (type === 'district') {
        el.textContent = `${item.name} (${item.areaHa} ha)`;
      } else if (type === 'landmark') {
        el.textContent = `${item.name} · ${item.subtitle || 'Landmark'}`;
      } else if (type === 'gate') {
        const st = item.details ? item.details.structure : 'Fortification Gate';
        el.textContent = `${item.name} · ${st}`;
      } else if (type === 'bridge') {
        el.textContent = `${item.name} · River Crossing`;
      } else if (type === 'ruin') {
        el.textContent = `${item.name} · ${item.eraName || 'Ancient'} Ruin (formerly ${item.originalName})`;
      }
    }

    _bakeTerrainIfNeeded() {
      if (!this.terrain) return;
      const theme = this.getTheme();
      const meta = this.terrain.meta;
      const key = `${meta.seed}|${meta.features.join(',')}|${meta.worldRadius}|${theme.id}`;
      if (this._terrainCacheKey === key && this._terrainCanvas) return;

      const size = this.terrain.grid.size;
      const off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      const octx = off.getContext('2d');
      const img = octx.createImageData(size, size);
      const data = img.data;

      const elev = this.terrain.grid.elevation;
      const forest = this.terrain.grid.forestMask;
      const marsh = this.terrain.grid.marshMask;
      const isDesert = meta.features.includes('desert');

      const pal = theme.terrain;
      const deepWater = pal.deepWater;
      const shallowWater = pal.shallowWater;
      const lowLand = isDesert ? pal.desertLow : pal.lowLand;
      const midLand = isDesert ? pal.desertMid : pal.midLand;
      const highHill = isDesert ? pal.desertHigh : pal.highHill;
      const mountain = pal.mountain;
      const peak = pal.peak;
      const forestTint = pal.forestTint;
      const marshTint = pal.marshTint;
      const shadeStrength = pal.hillshadeStrength || 0.55;
      const shadeClamp = pal.hillshadeClamp || 14;
      const grainAmp = pal.paperGrain || 0;
      const grainRng = grainAmp > 0 ? CityGen.core.createRNG(meta.seed).fork('parchment-grain') : null;

      for (let j = 0; j < size; j++) {
        for (let i = 0; i < size; i++) {
          const idx = j * size + i;
          const h = elev[idx];
          let rgb;

          if (h <= 0) {
            const t = Math.min(1, -h / 18);
            rgb = lerpColor(shallowWater, deepWater, t);
          } else if (h < 18) {
            rgb = lerpColor(lowLand, midLand, h / 18);
          } else if (h < 46) {
            rgb = lerpColor(midLand, highHill, (h - 18) / 28);
          } else if (h < 92) {
            rgb = lerpColor(highHill, mountain, (h - 46) / 46);
          } else {
            rgb = lerpColor(mountain, peak, Math.min(1, (h - 92) / 55));
          }

          if (h > 0) {
            // Subtle NW directional hillshade for crisp cartographic relief
            const hL = elev[j * size + Math.max(0, i - 1)];
            const hU = elev[Math.max(0, j - 1) * size + i];
            const shade = ((h - hL) + (h - hU)) * shadeStrength;
            const delta = Math.max(-shadeClamp, Math.min(shadeClamp, shade));
            rgb = [
              Math.max(0, Math.min(255, rgb[0] + delta)),
              Math.max(0, Math.min(255, rgb[1] + delta)),
              Math.max(0, Math.min(255, rgb[2] + delta))
            ];

            if (forest[idx] > 0.44) {
              const ft = Math.min(0.52, (forest[idx] - 0.44) * 1.15);
              rgb = lerpColor(rgb, forestTint, ft);
            }
            if (marsh[idx] > 0.44) {
              const mt = Math.min(0.55, (marsh[idx] - 0.44) * 1.2);
              rgb = lerpColor(rgb, marshTint, mt);
            }
          }

          // Deterministic subtle paper fiber grain for Parchment theme
          if (grainRng) {
            const g = Math.round((grainRng.next() - 0.5) * 2 * grainAmp);
            rgb = [
              Math.max(0, Math.min(255, rgb[0] + g)),
              Math.max(0, Math.min(255, rgb[1] + g)),
              Math.max(0, Math.min(255, rgb[2] + Math.round(g * 0.85)))
            ];
          }

          const p = idx * 4;
          data[p] = rgb[0];
          data[p + 1] = rgb[1];
          data[p + 2] = rgb[2];
          data[p + 3] = 255;
        }
      }

      octx.putImageData(img, 0, 0);
      this._terrainCanvas = off;
      this._terrainCacheKey = key;
    }

    _updateHud() {
      if (this.hud.coordReadout) {
        const x = Math.round(this._hoverWorld.x);
        const y = Math.round(-this._hoverWorld.y);
        let elevTxt = '';
        if (this.terrain) {
          const h = Math.round(this.terrain.sampleElevation(this._hoverWorld.x, this._hoverWorld.y));
          elevTxt = h <= 0 ? ' · water' : ` · ${h}m elev`;
        }
        this.hud.coordReadout.textContent = `${x} m, ${y} m${elevTxt}`;
      }
      if (this.hud.zoomReadout) {
        this.hud.zoomReadout.textContent = `${Math.round(this.camera.zoom * 100)}%`;
      }
      if (this.hud.scaleBarLine && this.hud.scaleBarLabel) {
        const niceMeters = [10, 20, 40, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000];
        let chosen = 100;
        for (const m of niceMeters) {
          const px = m * this.camera.zoom;
          if (px >= 72 && px <= 168) {
            chosen = m;
            break;
          }
          if (px < 72) chosen = m;
        }
        const barPx = Math.max(56, Math.min(180, Math.round(chosen * this.camera.zoom)));
        const fmtDist = (v) => (v >= 1000 ? `${v / 1000} km` : `${v} m`);
        this.hud.scaleBarLine.style.width = `${barPx}px`;
        this.hud.scaleBarLabel.textContent = fmtDist(chosen);
        if (this.hud.scaleBarMid) {
          this.hud.scaleBarMid.textContent = fmtDist(chosen / 2);
        }
      }
    }

    _drawGrid(ctx) {
      if (!this.layers.grid) return;
      const theme = this.getTheme();

      const worldLeft = this.camera.x - (this._width * 0.5) / this.camera.zoom;
      const worldRight = this.camera.x + (this._width * 0.5) / this.camera.zoom;
      const worldTop = this.camera.y - (this._height * 0.5) / this.camera.zoom;
      const worldBottom = this.camera.y + (this._height * 0.5) / this.camera.zoom;

      const steps = [25, 50, 100, 250, 500, 1000, 2500, 5000];
      let minorStep = 100;
      for (const s of steps) {
        if (s * this.camera.zoom >= 36) {
          minorStep = s;
          break;
        }
      }
      const majorStep = minorStep * 5;
      const startX = Math.floor(worldLeft / minorStep) * minorStep;
      const startY = Math.floor(worldTop / minorStep) * minorStep;

      ctx.save();
      ctx.lineWidth = 1;
      for (let x = startX; x <= worldRight; x += minorStep) {
        const sx = Math.round(this.worldToScreen(x, 0).x) + 0.5;
        ctx.strokeStyle = Math.abs(x % majorStep) < 1e-6 ? theme.gridMajor : theme.gridMinor;
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, this._height);
        ctx.stroke();
      }
      for (let y = startY; y <= worldBottom; y += minorStep) {
        const sy = Math.round(this.worldToScreen(0, y).y) + 0.5;
        ctx.strokeStyle = Math.abs(y % majorStep) < 1e-6 ? theme.gridMajor : theme.gridMinor;
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(this._width, sy);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawTerrainWorld(ctx) {
      if (!this.terrain || !this.layers.terrain) return;
      const theme = this.getTheme();
      const wr = this.terrain.meta.worldRadius;

      // 1. Baked elevation / biome / sea raster
      if (this._terrainCanvas) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(this._terrainCanvas, -wr, -wr, wr * 2, wr * 2);
      }

      // 2. Topographic contour lines
      if (this.layers.contours) {
        ctx.lineCap = 'round';
        for (let i = 0; i < this.terrain.contours.length; i++) {
          const c = this.terrain.contours[i];
          if (!c.segments.length) continue;
          ctx.strokeStyle = i % 2 === 0 ? theme.contourMajor : theme.contourMinor;
          ctx.lineWidth = (i % 2 === 0 ? 1.15 : 0.75) / this.camera.zoom;
          ctx.beginPath();
          for (let k = 0; k < c.segments.length; k++) {
            const s = c.segments[k];
            ctx.moveTo(s.x1, s.y1);
            ctx.lineTo(s.x2, s.y2);
          }
          ctx.stroke();
        }
      }

      // 3. Crisp coastline / lakeshore stroke (+ antique/blueprint coastal accent)
      if (this.terrain.shorelineSegments.length > 0) {
        if (theme.shoreRipple) {
          ctx.strokeStyle = theme.shoreRipple;
          ctx.lineWidth = 4.6 / this.camera.zoom;
          ctx.beginPath();
          for (let k = 0; k < this.terrain.shorelineSegments.length; k++) {
            const s = this.terrain.shorelineSegments[k];
            ctx.moveTo(s.x1, s.y1);
            ctx.lineTo(s.x2, s.y2);
          }
          ctx.stroke();
        }
        ctx.strokeStyle = theme.shoreline;
        ctx.lineWidth = 1.65 / this.camera.zoom;
        ctx.beginPath();
        for (let k = 0; k < this.terrain.shorelineSegments.length; k++) {
          const s = this.terrain.shorelineSegments[k];
          ctx.moveTo(s.x1, s.y1);
          ctx.lineTo(s.x2, s.y2);
        }
        ctx.stroke();
      }

      // 4. Meandering River channel (bank casing + water ribbon)
      if (this.terrain.river && this.terrain.river.points.length >= 2) {
        const pts = this.terrain.river.points;
        const avgW = this.terrain.river.baseWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        ctx.beginPath();
        pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.strokeStyle = theme.riverBank;
        ctx.lineWidth = avgW + 3.2 / this.camera.zoom;
        ctx.stroke();

        ctx.strokeStyle = theme.riverFill;
        ctx.lineWidth = avgW;
        ctx.stroke();
      }

      // Map extent border (single or double-ruled cartographic frame)
      ctx.strokeStyle = theme.mapBorder;
      ctx.lineWidth = 1.6 / this.camera.zoom;
      ctx.strokeRect(-wr, -wr, wr * 2, wr * 2);
      if (theme.doubleFrame) {
        const inset = Math.max(8, 12 / this.camera.zoom);
        ctx.lineWidth = 0.85 / this.camera.zoom;
        ctx.strokeRect(-wr + inset, -wr + inset, (wr - inset) * 2, (wr - inset) * 2);
      }
    }

    _drawDistrictsWorld(ctx) {
      if (!this.layout || !this.layers.districts) return;
      const theme = this.getTheme();

      for (const dist of this.layout.districts) {
        const isHovered = this._hovered && this._hovered.type === 'district' && this._hovered.item.id === dist.id;
        const isSelected = this._selected && this._selected.type === 'district' && this._selected.item.id === dist.id;

        ctx.beginPath();
        dist.polygon.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.closePath();

        ctx.fillStyle = theme.districtFills[dist.zone] || theme.districtFills.residential;
        ctx.fill();

        ctx.strokeStyle = isSelected
          ? theme.districtSelectedStroke
          : isHovered
            ? theme.districtHoverStroke
            : theme.districtStroke;
        ctx.lineWidth = (isSelected ? 2.4 : isHovered ? 1.8 : 1.0) / this.camera.zoom;
        ctx.setLineDash(isSelected || isHovered ? [] : [4 / this.camera.zoom, 4 / this.camera.zoom]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    _drawRoadsWorld(ctx) {
      if (!this.layout || !this.layers.roads) return;
      const theme = this.getTheme();

      // 1. Maritime Sea Lanes
      if (this.layers.routes) {
        for (const route of this.layout.externalRoutes) {
          if (route.type !== 'sea_lane' || route.points.length < 2) continue;
          ctx.save();
          ctx.beginPath();
          route.points.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
          ctx.strokeStyle = theme.seaLane;
          ctx.lineWidth = 1.8 / this.camera.zoom;
          ctx.setLineDash([7 / this.camera.zoom, 5 / this.camera.zoom]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      }

      // 2. Two-pass architectural cased street rendering (casing first, fill second)
      const tierSpecs = theme.roads;
      const order = ['lane', 'secondary', 'arterial', 'highway'];
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Pass A: Casing
      for (const tier of order) {
        if (tier === 'highway' && !this.layers.routes) continue;
        const spec = tierSpecs[tier];
        const width = Math.max(spec.casing * 0.7, spec.casing / Math.sqrt(Math.max(0.3, this.camera.zoom)));
        ctx.strokeStyle = spec.casingColor;
        ctx.lineWidth = width;
        ctx.beginPath();
        for (const r of this.layout.roads) {
          if (r.tier !== tier) continue;
          r.points.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        }
        ctx.stroke();
      }

      // Pass B: Road surface fill
      for (const tier of order) {
        if (tier === 'highway' && !this.layers.routes) continue;
        const spec = tierSpecs[tier];
        const width = Math.max(spec.fill * 0.7, spec.fill / Math.sqrt(Math.max(0.3, this.camera.zoom)));
        ctx.strokeStyle = spec.fillColor;
        ctx.lineWidth = width;
        ctx.beginPath();
        for (const r of this.layout.roads) {
          if (r.tier !== tier) continue;
          r.points.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        }
        ctx.stroke();
      }

      // 2.5 Highlight Streets matching active search query
      if (this.filterState && this.filterState.isActive && this.filterState.matchedStreetIds.size > 0) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = theme.roadHighlightHalo;
        ctx.lineWidth = Math.max(10, 14 / Math.sqrt(Math.max(0.3, this.camera.zoom)));
        ctx.beginPath();
        for (const r of this.layout.roads) {
          if (!this.filterState.matchedStreetIds.has(r.id)) continue;
          r.points.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        }
        ctx.stroke();

        ctx.strokeStyle = theme.roadHighlightStroke;
        ctx.lineWidth = Math.max(3.5, 4.5 / Math.sqrt(Math.max(0.3, this.camera.zoom)));
        ctx.stroke();
        ctx.restore();
      }

      // 2.6 Highlight Hovered or Selected Road
      const activeRoadIds = new Set();
      if (this._hovered && this._hovered.type === 'road') activeRoadIds.add(this._hovered.item.id);
      if (this._selected && this._selected.type === 'road') activeRoadIds.add(this._selected.item.id);
      if (activeRoadIds.size > 0) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (const r of this.layout.roads) {
          if (!activeRoadIds.has(r.id)) continue;
          const isSel = this._selected && this._selected.type === 'road' && this._selected.item.id === r.id;
          ctx.beginPath();
          r.points.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
          ctx.strokeStyle = theme.roadHighlightHalo;
          ctx.lineWidth = Math.max(10, 13 / Math.sqrt(Math.max(0.3, this.camera.zoom)));
          ctx.stroke();

          ctx.strokeStyle = isSel ? theme.roadSelectedStroke : theme.roadHighlightStroke;
          ctx.lineWidth = Math.max(3.5, 4.5 / Math.sqrt(Math.max(0.3, this.camera.zoom)));
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. Stone Bridges over River
      for (const br of this.layout.bridges) {
        const isSel = this._selected && this._selected.type === 'bridge' && this._selected.item.id === br.id;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(br.a.x, br.a.y);
        ctx.lineTo(br.b.x, br.b.y);
        ctx.lineCap = 'butt';
        ctx.strokeStyle = isSel ? theme.bridgeSelected : theme.bridgeCasing;
        ctx.lineWidth = br.width + 3 / this.camera.zoom;
        ctx.stroke();

        ctx.strokeStyle = theme.bridgeFill;
        ctx.lineWidth = br.width * 0.65;
        ctx.stroke();
        ctx.restore();
      }
    }

    /**
     * Screen-space AABB label collision check & registration (guarantees zero overlapping text labels).
     */
    _claimLabelBox(boxes, sx, sy, w, h, align, angle) {
      const padX = 5;
      const padY = 3;
      let halfW = w * 0.5;
      let halfH = h * 0.5;
      if (angle) {
        const c = Math.abs(Math.cos(angle));
        const s = Math.abs(Math.sin(angle));
        halfW = (w * c + h * s) * 0.5;
        halfH = (w * s + h * c) * 0.5;
      }

      let cx = sx;
      if (!angle) {
        if (align === 'left') cx = sx + halfW;
        else if (align === 'right') cx = sx - halfW;
      }

      const x1 = cx - halfW - padX;
      const x2 = cx + halfW + padX;
      const y1 = sy - halfH - padY;
      const y2 = sy + halfH + padY;

      // Skip off-screen labels cleanly
      if (x2 < 4 || x1 > this._width - 4 || y2 < 4 || y1 > this._height - 4) return false;

      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (x1 < b.x2 && x2 > b.x1 && y1 < b.y2 && y2 > b.y1) {
          return false;
        }
      }
      boxes.push({ x1, y1, x2, y2 });
      return true;
    }

    /**
     * Unified Priority Screen-Space Label Pass (strictly zero text-on-text collisions).
     */
    _drawAllLabelsScreen(ctx) {
      if (!this.layout) return;
      const G = CityGen.core.geom;
      const theme = this.getTheme();
      const lbl = theme.labels;
      const fontFamily = theme.fontFamily;
      const boxes = [];

      const tryDraw = (text, sx, sy, opts) => {
        const font = opts.font;
        const align = opts.align || 'center';
        const angle = opts.angle || 0;
        const nudges = opts.nudges || [0];
        ctx.font = font;
        const tw = ctx.measureText(text).width;
        const th = opts.fontSize || 11;

        for (let n = 0; n < nudges.length; n++) {
          const ny = sy + nudges[n];
          if (!this._claimLabelBox(boxes, sx, ny, tw, th, align, angle)) continue;

          ctx.save();
          ctx.translate(sx, ny);
          if (angle) ctx.rotate(angle);
          ctx.font = font;
          ctx.textAlign = angle ? 'center' : align;
          ctx.textBaseline = 'middle';
          ctx.lineWidth = opts.haloWidth || 3.4;
          ctx.lineJoin = 'round';
          ctx.strokeStyle = opts.halo || lbl.halo;
          ctx.strokeText(text, 0, 0);
          ctx.fillStyle = opts.color || '#1e293b';
          ctx.fillText(text, 0, 0);
          ctx.restore();
          return true;
        }
        return false;
      };

      // Priority 1: Focused Person HOME / WORK Pins & Faction HQ Pin
      if (this.focusedFaction && this.focusedFaction.hqBuilding) {
        const hq = this.focusedFaction.hqBuilding;
        const sp = this.worldToScreen(hq.x, hq.y);
        const rPx = Math.max(hq.boundRadius * this.camera.zoom + 6, 14);
        const fColors = theme.isDark
          ? {
              underworld: '#fca5a5',
              political: '#c4b5fd',
              guild: '#fde047',
              religious: '#fdba74',
              military: '#5eead4'
            }
          : {
              underworld: '#b91c1c',
              political: '#4338ca',
              guild: '#b45309',
              religious: '#9a3412',
              military: '#0f766e'
            };
        const col = fColors[this.focusedFaction.faction.type] || lbl.landmarkCivic;
        tryDraw(`HQ: ${this.focusedFaction.faction.name}`, sp.x, sp.y - rPx - 8, {
          font: `700 11px ${fontFamily}`,
          fontSize: 11,
          color: col
        });
      }
      if (this.focusedPersonLinks) {
        const { homeBld, workBld } = this.focusedPersonLinks;
        const homeCol = theme.isDark ? '#fde047' : '#c2410c';
        const workCol = theme.isDark ? '#5eead4' : '#0f766e';
        const drawPinLbl = (bld, text, color) => {
          if (!bld) return;
          const sp = this.worldToScreen(bld.x, bld.y);
          const rPx = Math.max(bld.boundRadius * this.camera.zoom + 5, 12);
          tryDraw(text, sp.x, sp.y - rPx - 8, {
            font: `700 11px ${fontFamily}`,
            fontSize: 11,
            color
          });
        };
        if (homeBld && workBld && homeBld.id === workBld.id) {
          drawPinLbl(homeBld, 'HOME & WORK', homeCol);
        } else {
          drawPinLbl(homeBld, 'HOME', homeCol);
          drawPinLbl(workBld, 'WORK', workCol);
        }
      }

      // Priority 2: Landmark Labels (FORUM, CAPITOLIUM, HARBOR, NECROPOLIS)
      if (this.layers.landmarks) {
        for (const lm of this.layout.landmarks) {
          let wy = lm.point.y;
          if (lm.kind === 'citadel') wy = lm.point.y - lm.radius - 10 / this.camera.zoom;
          else if (lm.kind === 'harbor') wy = lm.point.y - lm.radius * 0.85;
          const sp = this.worldToScreen(lm.point.x, wy);
          const color =
            lm.kind === 'citadel'
              ? lbl.landmarkCitadel
              : lm.kind === 'harbor'
                ? lbl.landmarkHarbor
                : lm.kind === 'necropolis'
                  ? lbl.landmarkNecropolis
                  : lbl.landmarkCivic;
          tryDraw(lm.name, sp.x, sp.y, {
            font: `700 11px ${fontFamily}`,
            fontSize: 11,
            color,
            nudges: [0, -14, 14]
          });
        }
      }

      // Priority 3: Gate Labels
      if (this.layers.walls && this.layers.gateLabels && this.layout.fortifications.wallType !== 'none') {
        const civic = this.terrain ? this.terrain.anchors.civicCenter : { x: 0, y: 0 };
        for (const g of this.layout.fortifications.gates) {
          const outDir = G.normalize(G.sub(g.point, civic));
          const sp = this.worldToScreen(g.point.x, g.point.y);
          const align = outDir.x > 0.28 ? 'left' : outDir.x < -0.28 ? 'right' : 'center';
          tryDraw(g.name, sp.x + outDir.x * 16, sp.y + outDir.y * 16, {
            font: `700 10px ${fontFamily}`,
            fontSize: 10,
            color: lbl.gate,
            align,
            nudges: [0, -13, 13]
          });
        }
      }

      // Priority 3.5: Bridge Labels
      if (this.layers.roads && (this.layers.gateLabels || this.layers.streetLabels) && Array.isArray(this.layout.bridges)) {
        for (const br of this.layout.bridges) {
          if (!br.name || !br.center) continue;
          const sp = this.worldToScreen(br.center.x, br.center.y);
          const isSel = this._selected && this._selected.type === 'bridge' && this._selected.item.id === br.id;
          tryDraw(br.name, sp.x, sp.y - 12, {
            font: `700 10px ${fontFamily}`,
            fontSize: 10,
            color: isSel ? lbl.districtSelected : lbl.landmarkHarbor,
            nudges: [0, 24, -14]
          });
        }
      }

      // Priority 3.5: Historic Classical Ruins
      if (this.layers.landmarks && Array.isArray(this.layout.historicRuins)) {
        for (const ruin of this.layout.historicRuins) {
          if (!ruin.point) continue;
          const sp = this.worldToScreen(ruin.point.x, ruin.point.y - (ruin.radius || 14) - 6 / this.camera.zoom);
          const isSel = this._selected && this._selected.type === 'ruin' && this._selected.item.id === ruin.id;
          tryDraw(ruin.name.toUpperCase(), sp.x, sp.y, {
            font: `700 9.5px ${fontFamily}`,
            fontSize: 9.5,
            color: isSel ? lbl.districtSelected : '#92400e',
            nudges: [0, 14, -14]
          });
        }
      }

      // Priority 4: District Labels
      if (this.layers.districts) {
        for (const dist of this.layout.districts) {
          const isSel = this._selected && this._selected.type === 'district' && this._selected.item.id === dist.id;
          const sp = this.worldToScreen(dist.centroid.x, dist.centroid.y);
          tryDraw(dist.name.toUpperCase(), sp.x, sp.y, {
            font: `${isSel ? '700' : '600'} 10.5px ${fontFamily}`,
            fontSize: 10.5,
            color: isSel ? lbl.districtSelected : lbl.district,
            halo: lbl.districtHalo,
            nudges: [0, 18, -18, 32]
          });
        }
      }

      // Priority 5: Geography Labels (River, Sea, Lake, Mountains, Hills, Forest, Desert, Marsh, Plains)
      if (this.layers.geoLabels && this.geoLabels && this.geoLabels.length > 0) {
        const geoSpecs = {
          water: { weight: '600 italic', size: 12 },
          relief: { weight: '700 italic', size: 11.5 },
          forest: { weight: '600 italic', size: 11 },
          marsh: { weight: '600 italic', size: 10.5 },
          desert: { weight: '600 italic', size: 11.5 },
          plains: { weight: '600 italic', size: 11 }
        };
        for (const gl of this.geoLabels) {
          const spSpec = geoSpecs[gl.style] || geoSpecs.plains;
          const st = lbl.geo[gl.style] || lbl.geo.plains;
          const sp = this.worldToScreen(gl.x, gl.y);
          const text = gl.style === 'relief' || gl.feature === 'seashore' || gl.feature === 'island'
            ? gl.name.toUpperCase()
            : gl.name;
          tryDraw(text, sp.x, sp.y, {
            font: `${spSpec.weight} ${spSpec.size}px ${fontFamily}`,
            fontSize: spSpec.size,
            color: st.color,
            halo: st.halo,
            angle: gl.angle || 0,
            nudges: [0, 16, -16]
          });
        }
      }

      // Priority 6: Regional Highway & Sea-Lane Destination Labels
      if (this.layers.roads && this.layers.routes) {
        for (const route of this.layout.externalRoutes) {
          if (route.points.length < 2) continue;
          if (route.type === 'sea_lane') {
            const tip = route.points[route.points.length - 1];
            const prev = route.points[route.points.length - 2];
            const pos = G.lerpVec(prev, tip, 0.72);
            const sp = this.worldToScreen(pos.x, pos.y);
            tryDraw(`⚓ ${route.neighbor.name} (${route.neighbor.distanceDays}d)`, sp.x, sp.y, {
              font: `600 10px ${fontFamily}`,
              fontSize: 10,
              color: lbl.seaRoute,
              nudges: [0, -14, 14]
            });
          } else if (route.points.length >= 3) {
            const pt = route.points[Math.min(2, route.points.length - 1)];
            const sp = this.worldToScreen(pt.x, pt.y);
            tryDraw(`→ ${route.neighbor.name} (${route.neighbor.distanceDays}d)`, sp.x, sp.y, {
              font: `600 10px ${fontFamily}`,
              fontSize: 10,
              color: lbl.landRoute,
              nudges: [0, -14, 14]
            });
          }
        }
      }

      // Priority 7: Street Name Labels (rotated along street segments, zero collisions!)
      if (this.layers.roads && this.layers.streetLabels) {
        const filterActive = Boolean(this.filterState && this.filterState.isActive && this.filterState.matchedStreetIds.size > 0);
        const showSecondary = this.camera.zoom >= 0.62;
        const sortedRoads = this.layout.roads
          .filter((r) => r.name && r.tier !== 'highway' && r.tier !== 'lane' && r.points.length >= 2)
          .sort((a, b) => {
            const aMatch = filterActive && this.filterState.matchedStreetIds.has(a.id) ? 0 : 1;
            const bMatch = filterActive && this.filterState.matchedStreetIds.has(b.id) ? 0 : 1;
            if (aMatch !== bMatch) return aMatch - bMatch;
            if (a.tier === 'arterial' && b.tier !== 'arterial') return -1;
            if (b.tier === 'arterial' && a.tier !== 'arterial') return 1;
            return 0;
          });

        for (const road of sortedRoads) {
          const isMatched = filterActive && this.filterState.matchedStreetIds.has(road.id);
          if (!isMatched && road.tier === 'secondary' && !showSecondary) continue;

          let bestIdx = 0;
          let bestLen = 0;
          for (let i = 0; i < road.points.length - 1; i++) {
            const l = G.dist(road.points[i], road.points[i + 1]);
            if (l > bestLen) {
              bestLen = l;
              bestIdx = i;
            }
          }
          if (bestLen * this.camera.zoom < 32 && !isMatched) continue;

          const a = road.points[bestIdx];
          const b = road.points[bestIdx + 1];
          const sp = this.worldToScreen((a.x + b.x) * 0.5, (a.y + b.y) * 0.5);
          let ang = Math.atan2(b.y - a.y, b.x - a.x);
          if (ang > Math.PI * 0.5 || ang < -Math.PI * 0.5) ang += Math.PI;

          tryDraw(road.name, sp.x, sp.y - 6, {
            font: `600 9.5px ${fontFamily}`,
            fontSize: 9.5,
            color: isMatched ? lbl.streetMatched : road.tier === 'arterial' ? lbl.streetArterial : lbl.streetSecondary,
            angle: ang,
            nudges: [0]
          });
        }
      }
    }

    _drawSingleBuilding(ctx, b, fillStyle, strokeStyle, lineWidth, drawHalo, theme) {
      const th = theme || this.getTheme();
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.angle);

      if (drawHalo) {
        const pad = Math.max(3.5, 6 / this.camera.zoom);
        ctx.fillStyle = th.matchBuildingHalo;
        ctx.beginPath();
        if (b.shape === 'round') {
          ctx.arc(0, 0, b.width * 0.5 + pad, 0, Math.PI * 2);
        } else if (b.shape === 'oval') {
          ctx.ellipse(0, 0, b.width * 0.5 + pad, b.depth * 0.5 + pad, 0, 0, Math.PI * 2);
        } else {
          ctx.rect(-(b.width * 0.5 + pad), -(b.depth * 0.5 + pad), b.width + pad * 2, b.depth + pad * 2);
        }
        ctx.fill();
      }

      ctx.fillStyle = fillStyle;
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;

      if (b.shape === 'round') {
        const r = b.width * 0.5;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (b.shape === 'oval') {
        ctx.beginPath();
        ctx.ellipse(0, 0, b.width * 0.5, b.depth * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, 0, b.width * 0.28, b.depth * 0.28, 0, 0, Math.PI * 2);
        ctx.fillStyle = th.ovalInnerFill;
        ctx.fill();
        ctx.stroke();
      } else if (b.shape === 'l_shape') {
        const hw = b.width * 0.5;
        const hd = b.depth * 0.5;
        const wx = -hw + b.width * 0.44;
        const wy = -hd + b.depth * 0.46;
        ctx.beginPath();
        ctx.moveTo(-hw, -hd);
        ctx.lineTo(hw, -hd);
        ctx.lineTo(hw, wy);
        ctx.lineTo(wx, wy);
        ctx.lineTo(wx, hd);
        ctx.lineTo(-hw, hd);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (b.shape === 'u_shape') {
        const hw = b.width * 0.5;
        const hd = b.depth * 0.5;
        const ix = b.width * 0.22;
        const iy = -hd + b.depth * 0.42;
        ctx.beginPath();
        ctx.moveTo(-hw, -hd);
        ctx.lineTo(hw, -hd);
        ctx.lineTo(hw, hd);
        ctx.lineTo(ix, hd);
        ctx.lineTo(ix, iy);
        ctx.lineTo(-ix, iy);
        ctx.lineTo(-ix, hd);
        ctx.lineTo(-hw, hd);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        const hw = b.width * 0.5;
        const hd = b.depth * 0.5;
        ctx.beginPath();
        ctx.rect(-hw, -hd, b.width, b.depth);
        ctx.fill();
        ctx.stroke();

        if (b.shape === 'courtyard' && this.camera.zoom >= 0.42) {
          ctx.fillStyle = th.courtyardFill;
          ctx.fillRect(-hw * 0.44, -hd * 0.42, b.width * 0.44, b.depth * 0.42);
          ctx.strokeRect(-hw * 0.44, -hd * 0.42, b.width * 0.44, b.depth * 0.42);
        }
      }

      ctx.restore();
    }

    _drawParcelsWorld(ctx) {
      if (!this.buildingData || !this.buildingData.buildings || this.buildingData.buildings.length === 0) return;
      const showAll = Boolean(this.layers.parcels);
      const selectedBld = this._selected && this._selected.type === 'building' ? this._selected.item : null;
      const hoveredBld = this._hovered && this._hovered.type === 'building' ? this._hovered.item : null;
      if (!showAll && !selectedBld && !hoveredBld) return;

      const theme = this.getTheme();
      const strokeCol =
        theme.id === 'blueprint'
          ? 'rgba(147, 197, 253, 0.36)'
          : theme.id === 'parchment'
            ? 'rgba(120, 86, 52, 0.34)'
            : 'rgba(100, 116, 139, 0.38)';
      const fillCol =
        theme.id === 'blueprint'
          ? 'rgba(30, 58, 138, 0.10)'
          : theme.id === 'parchment'
            ? 'rgba(180, 142, 92, 0.08)'
            : 'rgba(148, 163, 184, 0.09)';

      const halfW = (this._width * 0.5) / this.camera.zoom + 60;
      const halfH = (this._height * 0.5) / this.camera.zoom + 60;
      const minX = this.camera.x - halfW;
      const maxX = this.camera.x + halfW;
      const minY = this.camera.y - halfH;
      const maxY = this.camera.y + halfH;

      ctx.save();
      if (showAll) {
        const list = this.buildingData.buildings;
        ctx.fillStyle = fillCol;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = Math.max(0.45, Math.min(1.15, 0.9 / this.camera.zoom));
        ctx.setLineDash([3.5 / this.camera.zoom, 2.5 / this.camera.zoom]);
        ctx.beginPath();
        for (let i = 0; i < list.length; i++) {
          const b = list[i];
          if (!b.parcel || !b.parcel.polygon || b.parcel.polygon.length < 3) continue;
          if (b.x < minX || b.x > maxX || b.y < minY || b.y > maxY) continue;
          const poly = b.parcel.polygon;
          ctx.moveTo(poly[0].x, poly[0].y);
          for (let k = 1; k < poly.length; k++) ctx.lineTo(poly[k].x, poly[k].y);
          ctx.closePath();
        }
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Always outline the selected (or closely hovered) building's exact parcel boundary cleanly
      const focusBld = selectedBld || (this.camera.zoom >= 0.65 ? hoveredBld : null);
      if (focusBld && focusBld.parcel && focusBld.parcel.polygon && focusBld.parcel.polygon.length >= 3) {
        const poly = focusBld.parcel.polygon;
        ctx.beginPath();
        ctx.moveTo(poly[0].x, poly[0].y);
        for (let k = 1; k < poly.length; k++) ctx.lineTo(poly[k].x, poly[k].y);
        ctx.closePath();
        ctx.fillStyle = theme.id === 'blueprint' ? 'rgba(253, 224, 71, 0.12)' : 'rgba(245, 158, 11, 0.14)';
        ctx.fill();
        ctx.strokeStyle = theme.id === 'blueprint' ? '#fde047' : '#d97706';
        ctx.lineWidth = (selectedBld ? 1.8 : 1.2) / this.camera.zoom;
        ctx.setLineDash([5 / this.camera.zoom, 3 / this.camera.zoom]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    _drawBuildingsWorld(ctx) {
      if (!this.buildingData || !this.layers.buildings) return;
      const list = this.buildingData.buildings;
      if (!list || list.length === 0) return;

      const theme = this.getTheme();
      const hoveredId = this._hovered && this._hovered.type === 'building' ? this._hovered.item.id : null;
      const selectedId = this._selected && this._selected.type === 'building' ? this._selected.item.id : null;

      const halfW = (this._width * 0.5) / this.camera.zoom + 45;
      const halfH = (this._height * 0.5) / this.camera.zoom + 45;
      const minX = this.camera.x - halfW;
      const maxX = this.camera.x + halfW;
      const minY = this.camera.y - halfH;
      const maxY = this.camera.y + halfH;

      const baseLineW = Math.max(0.6, Math.min(1.4, 1.0 / this.camera.zoom));
      const filterActive = Boolean(this.filterState && this.filterState.isActive);
      const hideOthers = Boolean(filterActive && this.filterState.hideNonMatches);
      const matchedIds = filterActive ? this.filterState.matchedBuildingIds : null;

      const highlighted = [];

      // Pass 1: Normal buildings (or dimmed non-matches when a search filter is active)
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        if (b.x < minX || b.x > maxX || b.y < minY || b.y > maxY) continue;

        if (filterActive) {
          if (matchedIds.has(b.id)) {
            highlighted.push(b);
            continue;
          }
          if (hideOthers) continue;

          this._drawSingleBuilding(
            ctx,
            b,
            theme.dimBuildingFill,
            theme.dimBuildingStroke,
            baseLineW * 0.85,
            false,
            theme
          );
          continue;
        }

        const palette = theme.buildings[b.category] || theme.buildings.residential;
        const isSel = b.id === selectedId;
        const isHov = b.id === hoveredId;
        let fillCol = isSel ? theme.selectedBuildingFill : isHov ? theme.hoverBuildingFill : palette.fill;
        let strokeCol = isSel || isHov ? theme.selectedBuildingStroke : palette.stroke;
        if (!isSel && !isHov) {
          if (b.gmStatus === 'destroyed') {
            fillCol = theme.isDark ? '#334155' : '#475569';
            strokeCol = '#dc2626';
          } else if (b.gmStatus === 'damaged') {
            strokeCol = '#d97706';
          } else if (b.gmStatus === 'abandoned') {
            fillCol = theme.dimBuildingFill;
          }
        }
        this._drawSingleBuilding(
          ctx,
          b,
          fillCol,
          strokeCol,
          isSel ? baseLineW * 2.4 : isHov ? baseLineW * 1.8 : b.gmStatus === 'destroyed' || b.gmStatus === 'damaged' ? baseLineW * 1.6 : baseLineW,
          false,
          theme
        );
        // Subtle destroyed X rubble mark or GM note indicator dot on map
        if (b.gmStatus === 'destroyed') {
          const rx = Math.min(b.width, b.depth) * 0.34;
          ctx.save();
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = Math.max(1.2, 1.8 / this.camera.zoom);
          ctx.beginPath();
          ctx.moveTo(b.x - rx, b.y - rx);
          ctx.lineTo(b.x + rx, b.y + rx);
          ctx.moveTo(b.x + rx, b.y - rx);
          ctx.lineTo(b.x - rx, b.y + rx);
          ctx.stroke();
          ctx.restore();
        } else if (b.gmNotes && b.gmNotes.trim()) {
          const dotR = Math.max(2.6, 4.2 / this.camera.zoom);
          ctx.save();
          ctx.beginPath();
          ctx.arc(b.x, b.y, dotR, 0, Math.PI * 2);
          ctx.fillStyle = '#f59e0b';
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.2 / this.camera.zoom;
          ctx.stroke();
          ctx.restore();
        }
      }

      // Pass 2: Matching buildings drawn ON TOP with vivid contrast + glow halo
      if (filterActive && highlighted.length > 0) {
        for (let i = 0; i < highlighted.length; i++) {
          const b = highlighted[i];
          const isSel = b.id === selectedId;
          const isHov = b.id === hoveredId;
          this._drawSingleBuilding(
            ctx,
            b,
            isSel ? theme.matchBuildingSelectedFill : isHov ? theme.hoverBuildingFill : theme.matchBuildingFill,
            theme.matchBuildingStroke,
            isSel ? baseLineW * 2.6 : baseLineW * 1.8,
            true,
            theme
          );
        }
      }
    }

    _drawWallsWorld(ctx) {
      if (!this.layout || !this.layers.walls) return;
      const theme = this.getTheme();
      const wc = theme.walls;
      const f = this.layout.fortifications;
      const poly = f.wallPolygon;
      if (!poly || poly.length < 3) return;

      const isCeltic = this.layout.meta.cultureId === 'celtic';
      const wallSelected = this._selected && this._selected.type === 'wall';
      const wallHovered = this._hovered && this._hovered.type === 'wall';

      ctx.save();
      ctx.lineJoin = 'round';

      // Outer proteichisma wall if double-walled
      if (f.outerWallPolygon && f.outerWallPolygon.length >= 3) {
        ctx.beginPath();
        f.outerWallPolygon.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.closePath();
        ctx.strokeStyle = wallSelected || wallHovered ? wc.highlight : wc.outer;
        ctx.lineWidth = (wallSelected ? 3.2 : 2.2) / this.camera.zoom;
        ctx.stroke();
      }

      // Primary curtain wall / palisade / pomerium boundary
      ctx.beginPath();
      poly.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();

      if (wallSelected || wallHovered) {
        ctx.strokeStyle = theme.roadHighlightHalo;
        ctx.lineWidth = 10 / this.camera.zoom;
        ctx.stroke();
      }

      if (f.wallType === 'none') {
        ctx.strokeStyle = wallSelected || wallHovered ? wc.selected : wc.pomerium;
        ctx.lineWidth = (wallSelected || wallHovered ? 2.4 : 1.6) / this.camera.zoom;
        ctx.setLineDash([6 / this.camera.zoom, 5 / this.camera.zoom]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (f.wallType === 'metro_beltway') {
        // Divided Orbital Expressway / Metro Beltway (asphalt casing + yellow highway divider)
        const casing = theme.id === 'blueprint' ? '#38bdf8' : '#334155';
        const roadFill = theme.id === 'blueprint' ? '#133155' : '#64748b';
        const divider = theme.id === 'blueprint' ? '#fde047' : '#f59e0b';
        ctx.strokeStyle = casing;
        ctx.lineWidth = 8.4 / this.camera.zoom;
        ctx.stroke();
        ctx.strokeStyle = roadFill;
        ctx.lineWidth = 6.0 / this.camera.zoom;
        ctx.stroke();
        ctx.strokeStyle = divider;
        ctx.lineWidth = 1.4 / this.camera.zoom;
        ctx.setLineDash([8 / this.camera.zoom, 5 / this.camera.zoom]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (f.wallType === 'ring_boulevard') {
        // Tree-lined 19th-century Ring Boulevard replacing demolished ramparts!
        const outerCol = theme.id === 'blueprint' ? '#38bdf8' : theme.id === 'parchment' ? '#6e5237' : '#475569';
        const medianCol = theme.id === 'blueprint' ? '#0ea5e9' : theme.id === 'parchment' ? '#8c9b6e' : '#65a30d';
        ctx.strokeStyle = outerCol;
        ctx.lineWidth = 7.2 / this.camera.zoom;
        ctx.stroke();
        ctx.strokeStyle = theme.id === 'blueprint' ? '#133155' : '#f1efe8';
        ctx.lineWidth = 4.8 / this.camera.zoom;
        ctx.stroke();
        ctx.strokeStyle = medianCol;
        ctx.lineWidth = 1.8 / this.camera.zoom;
        ctx.setLineDash([7 / this.camera.zoom, 4 / this.camera.zoom]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (f.wallType === 'palisade') {
        ctx.strokeStyle = wallSelected || wallHovered ? wc.highlight : wc.palisade;
        ctx.lineWidth = (wallSelected ? 4.4 : 3.2) / this.camera.zoom;
        ctx.stroke();
      } else {
        ctx.strokeStyle = wc.shadow;
        ctx.lineWidth = 6.5 / this.camera.zoom;
        ctx.stroke();

        ctx.strokeStyle = wallSelected ? wc.selected : wallHovered ? wc.highlight : isCeltic ? wc.celtic : wc.stone;
        ctx.lineWidth = (f.wallType === 'double_wall_citadel' ? 4.4 : 3.6) / this.camera.zoom;
        ctx.stroke();
      }

      // Watchtowers
      if (f.wallType !== 'none' && f.towers.length > 0) {
        const ts = Math.max(4.5, 5.5 / this.camera.zoom);
        ctx.fillStyle = wallSelected || wallHovered ? wc.selected : isCeltic ? wc.celtic : wc.stone;
        for (const t of f.towers) {
          ctx.fillRect(t.x - ts * 0.5, t.y - ts * 0.5, ts, ts);
        }
      }

      // Gatehouses
      if (f.wallType !== 'none' && f.gates.length > 0) {
        const gs = Math.max(7, 8.5 / this.camera.zoom);
        for (const g of f.gates) {
          const isSel = this._selected && this._selected.type === 'gate' && this._selected.item.id === g.id;
          const isHov = this._hovered && this._hovered.type === 'gate' && this._hovered.item.id === g.id;
          if (isSel || isHov) {
            ctx.beginPath();
            ctx.arc(g.point.x, g.point.y, gs * 1.15, 0, Math.PI * 2);
            ctx.fillStyle = theme.matchBuildingHalo;
            ctx.fill();
          }
          ctx.fillStyle = isSel ? wc.selected : isHov ? wc.highlight : wc.gateFill;
          ctx.strokeStyle = wc.gateStroke;
          ctx.lineWidth = 1.6 / this.camera.zoom;
          ctx.beginPath();
          ctx.rect(g.point.x - gs * 0.5, g.point.y - gs * 0.5, gs, gs);
          ctx.fill();
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    _drawLandmarkGroundsWorld(ctx) {
      if (!this.layout || !this.layers.landmarks) return;
      const theme = this.getTheme();
      const lmc = theme.landmarks;

      for (const lm of this.layout.landmarks) {
        const isHovered = this._hovered && this._hovered.type === 'landmark' && this._hovered.item.id === lm.id;
        const isSelected = this._selected && this._selected.type === 'landmark' && this._selected.item.id === lm.id;

        ctx.save();
        if (lm.kind === 'civic') {
          ctx.fillStyle = lmc.civicFill;
          ctx.strokeStyle = isSelected || isHovered ? theme.selectedBuildingStroke : lmc.civicStroke;
          ctx.lineWidth = (isSelected ? 2.4 : 1.6) / this.camera.zoom;
          ctx.beginPath();
          if (Array.isArray(lm.polygon) && lm.polygon.length >= 3) {
            lm.polygon.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
            ctx.closePath();
          } else {
            const w = lm.radius * 1.45;
            const h = lm.radius * 1.05;
            ctx.rect(lm.point.x - w * 0.5, lm.point.y - h * 0.5, w, h);
          }
          ctx.fill();
          ctx.stroke();
        } else if (lm.kind === 'citadel') {
          ctx.beginPath();
          if (Array.isArray(lm.polygon) && lm.polygon.length >= 3) {
            lm.polygon.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
            ctx.closePath();
          } else {
            ctx.arc(lm.point.x, lm.point.y, lm.radius, 0, Math.PI * 2);
          }
          ctx.fillStyle = lmc.citadelFill;
          ctx.fill();
          ctx.strokeStyle = isSelected || isHovered ? theme.selectedBuildingStroke : lmc.citadelStroke;
          ctx.lineWidth = (isSelected ? 2.8 : 2.1) / this.camera.zoom;
          ctx.stroke();
        } else if (lm.kind === 'harbor' && lm.waterDir) {
          const wd = lm.waterDir;
          const perp = { x: -wd.y, y: wd.x };
          const pierLen = lm.radius * 1.35;
          ctx.strokeStyle = isSelected || isHovered ? theme.selectedBuildingStroke : lmc.harborStroke;
          ctx.lineWidth = 3.2 / this.camera.zoom;
          for (const side of [-0.7, 0, 0.7]) {
            const base = {
              x: lm.point.x + perp.x * (lm.radius * side),
              y: lm.point.y + perp.y * (lm.radius * side)
            };
            ctx.beginPath();
            ctx.moveTo(base.x, base.y);
            ctx.lineTo(base.x + wd.x * pierLen, base.y + wd.y * pierLen);
            ctx.stroke();
          }
        } else if (lm.kind === 'necropolis') {
          ctx.beginPath();
          if (Array.isArray(lm.polygon) && lm.polygon.length >= 3) {
            lm.polygon.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
            ctx.closePath();
          } else {
            ctx.arc(lm.point.x, lm.point.y, lm.radius * 0.85, 0, Math.PI * 2);
          }
          ctx.fillStyle = lmc.necropolisFill;
          ctx.fill();
          ctx.strokeStyle = lmc.necropolisStroke;
          ctx.lineWidth = 1.4 / this.camera.zoom;
          ctx.setLineDash([3 / this.camera.zoom, 3 / this.camera.zoom]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
      }
    }

    _drawLandmarkLabelsWorld(ctx) {
      if (!this.layout || !this.layers.landmarks) return;
      const fontFamily = getComputedStyle(document.body).fontFamily;

      for (const lm of this.layout.landmarks) {
        ctx.save();
        const fs = Math.max(8, Math.min(12.5, 10.5 / this.camera.zoom));
        ctx.font = `700 ${fs}px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Offset Citadel label along its upper rim so temples/barracks inside stay cleanly visible
        let ly = lm.point.y;
        if (lm.kind === 'citadel') {
          ly = lm.point.y - lm.radius - 7 / this.camera.zoom;
        } else if (lm.kind === 'harbor') {
          ly = lm.point.y - lm.radius * 0.85;
        }

        ctx.lineWidth = 3.2 / this.camera.zoom;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.strokeText(lm.name, lm.point.x, ly);
        ctx.fillStyle =
          lm.kind === 'citadel'
            ? '#0f766e'
            : lm.kind === 'harbor'
              ? '#0369a1'
              : lm.kind === 'necropolis'
                ? '#475569'
                : '#9a3412';
        ctx.fillText(lm.name, lm.point.x, ly);
        ctx.restore();
      }
    }

    _drawFactionFocusOverlayWorld(ctx) {
      if (!this.focusedFaction) return;
      const { faction, hqBuilding, affiliatedBuildings } = this.focusedFaction;
      const palettes = {
        underworld: { fill: 'rgba(185, 28, 28, 0.24)', stroke: '#b91c1c' },
        political: { fill: 'rgba(67, 56, 202, 0.22)', stroke: '#4338ca' },
        guild: { fill: 'rgba(180, 83, 9, 0.24)', stroke: '#b45309' },
        religious: { fill: 'rgba(154, 52, 18, 0.24)', stroke: '#9a3412' },
        military: { fill: 'rgba(15, 118, 110, 0.24)', stroke: '#0f766e' }
      };
      const pal = palettes[faction.type] || palettes.guild;

      ctx.save();
      if (hqBuilding && affiliatedBuildings.length > 1) {
        ctx.strokeStyle = pal.stroke;
        ctx.globalAlpha = 0.4;
        ctx.lineWidth = 1.6 / this.camera.zoom;
        ctx.setLineDash([5 / this.camera.zoom, 5 / this.camera.zoom]);
        ctx.beginPath();
        for (const b of affiliatedBuildings) {
          if (b.id === hqBuilding.id) continue;
          ctx.moveTo(hqBuilding.x, hqBuilding.y);
          ctx.lineTo(b.x, b.y);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }

      for (const b of affiliatedBuildings) {
        const isHq = hqBuilding && b.id === hqBuilding.id;
        const r = Math.max(b.boundRadius + (isHq ? 6 : 3.5) / this.camera.zoom, (isHq ? 13 : 9) / this.camera.zoom);
        ctx.beginPath();
        ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
        ctx.fillStyle = pal.fill;
        ctx.fill();
        ctx.strokeStyle = pal.stroke;
        ctx.lineWidth = (isHq ? 2.6 : 1.7) / this.camera.zoom;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawPersonFocusOverlayWorld(ctx) {
      if (!this.focusedPersonLinks) return;
      const { homeBld, workBld } = this.focusedPersonLinks;
      const fontFamily = getComputedStyle(document.body).fontFamily;
      const fs = Math.max(8, 10.5 / this.camera.zoom);

      ctx.save();
      if (homeBld && workBld && homeBld.id !== workBld.id) {
        ctx.strokeStyle = '#0f766e';
        ctx.lineWidth = 2.4 / this.camera.zoom;
        ctx.setLineDash([6 / this.camera.zoom, 5 / this.camera.zoom]);
        ctx.beginPath();
        ctx.moveTo(homeBld.x, homeBld.y);
        ctx.lineTo(workBld.x, workBld.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      const drawPin = (bld, fill, stroke) => {
        if (!bld) return;
        const r = Math.max(bld.boundRadius + 5 / this.camera.zoom, 12 / this.camera.zoom);
        ctx.beginPath();
        ctx.arc(bld.x, bld.y, r, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2.4 / this.camera.zoom;
        ctx.stroke();
      };

      if (homeBld && workBld && homeBld.id === workBld.id) {
        drawPin(homeBld, 'rgba(234, 88, 12, 0.25)', '#c2410c');
      } else {
        drawPin(homeBld, 'rgba(234, 88, 12, 0.25)', '#c2410c');
        drawPin(workBld, 'rgba(15, 118, 110, 0.25)', '#0f766e');
      }
      ctx.restore();
    }

    _drawRailwaysWorld(ctx) {
      if (!this.layout || !this.layers.roads || !Array.isArray(this.layout.railways) || this.layout.railways.length === 0) {
        return;
      }
      const theme = this.getTheme();
      const railCol = theme.id === 'blueprint' ? '#fde047' : theme.id === 'parchment' ? '#3b2819' : '#1e293b';
      const tieCol = theme.id === 'blueprint' ? 'rgba(253, 224, 71, 0.72)' : theme.id === 'parchment' ? '#593d27' : '#334155';
      const G = CityGen.core.geom;

      ctx.save();
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'round';
      for (const rail of this.layout.railways) {
        const pts = rail.points;
        if (!pts || pts.length < 2) continue;

        // Light ballast under-casing so rail corridors stay clearly legible over dense modern street grids
        ctx.beginPath();
        pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.strokeStyle = theme.id === 'blueprint' ? 'rgba(13, 34, 59, 0.85)' : 'rgba(248, 250, 252, 0.88)';
        ctx.lineWidth = Math.max(5.0, 6.2 / this.camera.zoom);
        ctx.stroke();

        // Steel rail spine
        ctx.beginPath();
        pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.strokeStyle = railCol;
        ctx.lineWidth = Math.max(2.2, 3.0 / this.camera.zoom);
        ctx.stroke();

        // Crisp perpendicular railroad sleepers (cross-ties)
        const tieSpacing = Math.max(8, 11 / this.camera.zoom);
        const tieHalf = Math.max(3.8, 5.2 / this.camera.zoom);
        ctx.strokeStyle = tieCol;
        ctx.lineWidth = Math.max(1.2, 1.5 / this.camera.zoom);
        ctx.beginPath();
        let carry = 0;
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i];
          const b = pts[i + 1];
          const segLen = G.dist(a, b);
          if (segLen < 0.5) continue;
          const dir = G.scale(G.sub(b, a), 1 / segLen);
          const perp = G.perp(dir);
          for (let d = carry; d < segLen; d += tieSpacing) {
            const px = a.x + dir.x * d;
            const py = a.y + dir.y * d;
            ctx.moveTo(px - perp.x * tieHalf, py - perp.y * tieHalf);
            ctx.lineTo(px + perp.x * tieHalf, py + perp.y * tieHalf);
          }
          carry = tieSpacing - ((segLen - carry) % tieSpacing);
        }
        ctx.stroke();

        // Terminus turnaround marker
        if (rail.stationPoint) {
          const r = Math.max(5.5, 7.5 / this.camera.zoom);
          ctx.beginPath();
          ctx.arc(rail.stationPoint.x, rail.stationPoint.y, r, 0, Math.PI * 2);
          ctx.fillStyle = theme.id === 'blueprint' ? '#0d223b' : '#ffffff';
          ctx.fill();
          ctx.strokeStyle = railCol;
          ctx.lineWidth = 2.2 / this.camera.zoom;
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawHistoricWallRingsWorld(ctx) {
      if (!this.layout || !this.layers.walls || !Array.isArray(this.layout.historicWallRings) || this.layout.historicWallRings.length === 0) {
        return;
      }
      const theme = this.getTheme();
      const ringColor = theme.id === 'blueprint' ? 'rgba(253, 224, 71, 0.55)' : theme.id === 'parchment' ? 'rgba(146, 64, 14, 0.48)' : 'rgba(180, 83, 9, 0.44)';
      ctx.save();
      ctx.lineJoin = 'round';
      for (const ring of this.layout.historicWallRings) {
        if (!ring.polygon || ring.polygon.length < 3) continue;
        ctx.beginPath();
        ring.polygon.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.closePath();
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = Math.max(2.0, 3.2 / this.camera.zoom);
        ctx.setLineDash([8 / this.camera.zoom, 6 / this.camera.zoom]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    _drawHistoricRuinsWorld(ctx) {
      if (!this.layout || !this.layers.landmarks || !Array.isArray(this.layout.historicRuins) || this.layout.historicRuins.length === 0) {
        return;
      }
      const theme = this.getTheme();
      const fillCol = theme.id === 'blueprint' ? 'rgba(253, 224, 71, 0.14)' : 'rgba(180, 83, 9, 0.16)';
      const strokeCol = theme.id === 'blueprint' ? '#fde047' : '#92400e';
      ctx.save();
      for (const ruin of this.layout.historicRuins) {
        if (!ruin.point) continue;
        const isSel = this._selected && this._selected.type === 'ruin' && this._selected.item.id === ruin.id;
        const isHov = this._hovered && this._hovered.type === 'ruin' && this._hovered.item.id === ruin.id;
        const r = ruin.radius || 14;
        ctx.save();
        ctx.translate(ruin.point.x, ruin.point.y);
        ctx.beginPath();
        if (ruin.shape === 'oval') {
          ctx.ellipse(0, 0, r, r * 0.76, 0, 0, Math.PI * 2);
        } else if (ruin.shape === 'rect') {
          ctx.rect(-r * 0.9, -r * 0.72, r * 1.8, r * 1.44);
        } else {
          ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
        }
        ctx.fillStyle = fillCol;
        ctx.fill();
        ctx.strokeStyle = isSel || isHov ? theme.selectedBuildingStroke : strokeCol;
        ctx.lineWidth = (isSel ? 2.6 : 1.7) / this.camera.zoom;
        ctx.setLineDash([5 / this.camera.zoom, 3.5 / this.camera.zoom]);
        ctx.stroke();

        // Inner broken masonry ring for antique ruin silhouette
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.56, r * 0.42, 0, 0.3, Math.PI * 1.72);
        ctx.lineWidth = 1.2 / this.camera.zoom;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      ctx.restore();
    }

    _drawCompass(ctx) {
      const theme = this.getTheme();
      const c = theme.compass;
      const cx = this._width - 42;
      const cy = 90;
      const r = 24;

      ctx.save();
      ctx.translate(cx, cy);

      // Outer backdrop disc + double degree rings
      ctx.beginPath();
      ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
      ctx.fillStyle = c.bg;
      ctx.fill();
      ctx.strokeStyle = c.ring;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
      ctx.strokeStyle = c.innerRing;
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // Minor intercardinal 4-point star (NE, SE, SW, NW)
      const diagLen = r * 0.62;
      const diagW = 3.2;
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 2 + Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(0, -diagLen);
        ctx.lineTo(diagW, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = c.minorPoint;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, -diagLen);
        ctx.lineTo(-diagW, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = c.lightPoint;
        ctx.fill();
        ctx.strokeStyle = c.minorPoint;
        ctx.lineWidth = 0.6;
        ctx.stroke();
        ctx.restore();
      }

      // Major cardinal 4-point split-shaded star (N, E, S, W)
      const mainLen = r - 1;
      const mainW = 4.6;
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 2);
        const isNorth = i === 0;

        // Right half (shaded)
        ctx.beginPath();
        ctx.moveTo(0, -mainLen);
        ctx.lineTo(mainW, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = isNorth ? c.northFill : c.darkPoint;
        ctx.fill();

        // Left half (lit)
        ctx.beginPath();
        ctx.moveTo(0, -mainLen);
        ctx.lineTo(-mainW, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = c.lightPoint;
        ctx.fill();
        ctx.strokeStyle = isNorth ? c.northFill : c.darkPoint;
        ctx.lineWidth = 0.7;
        ctx.stroke();
        ctx.restore();
      }

      // Center pin
      ctx.beginPath();
      ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = c.northFill;
      ctx.fill();

      // Cardinal letters
      const ff = theme.fontFamily;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 9.5px ${ff}`;
      ctx.fillStyle = c.northText;
      ctx.fillText('N', 0, -(r + 10));

      ctx.font = `600 8px ${ff}`;
      ctx.fillStyle = c.text;
      ctx.fillText('S', 0, r + 10);
      ctx.fillText('E', r + 10, 0.5);
      ctx.fillText('W', -(r + 10), 0.5);

      ctx.restore();
    }

    render() {
      const ctx = this.ctx;
      const theme = this.getTheme();
      ctx.save();
      ctx.setTransform(this._dpr, 0, 0, this._dpr, 0, 0);

      // Theme canvas backdrop
      ctx.fillStyle = theme.backdrop;
      ctx.fillRect(0, 0, this._width, this._height);

      // World-space layers
      ctx.save();
      ctx.translate(this._width * 0.5, this._height * 0.5);
      ctx.scale(this.camera.zoom, this.camera.zoom);
      ctx.translate(-this.camera.x, -this.camera.y);

      this._drawTerrainWorld(ctx);
      this._drawDistrictsWorld(ctx);
      this._drawHistoricWallRingsWorld(ctx);
      this._drawRoadsWorld(ctx);
      this._drawRailwaysWorld(ctx);
      this._drawLandmarkGroundsWorld(ctx);
      this._drawHistoricRuinsWorld(ctx);
      this._drawParcelsWorld(ctx);
      this._drawBuildingsWorld(ctx);
      this._drawWallsWorld(ctx);
      this._drawFactionFocusOverlayWorld(ctx);
      this._drawPersonFocusOverlayWorld(ctx);

      ctx.restore();

      // Optional subtle aged-paper / cyanotype edge vignette
      if (theme.vignetteColor) {
        const maxR = Math.hypot(this._width, this._height) * 0.62;
        const grad = ctx.createRadialGradient(
          this._width * 0.5,
          this._height * 0.5,
          maxR * 0.45,
          this._width * 0.5,
          this._height * 0.5,
          maxR
        );
        grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
        grad.addColorStop(1, theme.vignetteColor);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, this._width, this._height);
      }

      // Screen-space overlays & unified collision-free label pass
      this._drawGrid(ctx);
      this._drawAllLabelsScreen(ctx);
      this._drawCompass(ctx);

      ctx.restore();
    }

    /**
     * Render a clean High-DPI snapshot of the full settlement onto an offscreen canvas
     * (used by Phase 5B PNG export without disturbing the user's live pan/zoom/selection).
     */
    renderToCanvas(targetCanvas, width, height, opts) {
      const options = opts || {};
      const prevCtx = this.ctx;
      const prevW = this._width;
      const prevH = this._height;
      const prevDpr = this._dpr;
      const prevCam = Object.assign({}, this.camera);
      const prevHover = this._hovered;
      const prevSel = this._selected;
      const prevFilter = this.filterState;
      const prevPerson = this.focusedPersonLinks;
      const prevFac = this.focusedFaction;

      try {
        this.ctx = targetCanvas.getContext('2d');
        this._width = width;
        this._height = height;
        this._dpr = 1;
        this._hovered = null;
        this._selected = null;
        this.filterState = null;
        this.focusedPersonLinks = null;
        this.focusedFaction = null;

        if (this.terrain && this.layout) {
          const civic = this.terrain.anchors.civicCenter;
          this.camera.x = civic.x;
          this.camera.y = civic.y;
          const r = Math.max(this.layout.meta.urbanRadius * 1.48, 190);
          const minDim = Math.min(width, height);
          this.camera.zoom = CityGen.core.geom.clamp((minDim * 0.43) / r, this.camera.minZoom, this.camera.maxZoom);
        }

        this.render();

        const ctx = this.ctx;
        const theme = this.getTheme();
        const cc = theme.compass;
        const ff = theme.fontFamily;

        // Crisp export border frame
        ctx.save();
        ctx.strokeStyle = theme.mapBorder;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(20, 20, width - 40, height - 40);
        if (theme.doubleFrame) {
          ctx.lineWidth = 1.1;
          ctx.strokeRect(27, 27, width - 54, height - 54);
        }

        // Title Cartouche (top-left)
        if (options.includeCartouche !== false && this.manifest) {
          const cityName = (this.buildingData && this.buildingData.settlementName) || this.manifest.meta.seed;
          const subLine = `${this.manifest.meta.cultureShortName} · ${this.manifest.summary.tierLabel.split(' (')[0]} · Pop. ${Number(this.manifest.summary.population).toLocaleString('en-US')} · ~${Number(this.manifest.meta.ageYears).toLocaleString('en-US')} yrs`;
          ctx.font = `700 26px ${ff}`;
          const w1 = ctx.measureText(cityName).width;
          ctx.font = `500 14px ${ff}`;
          const w2 = ctx.measureText(subLine).width;
          const boxW = Math.max(360, Math.max(w1, w2) + 44);
          const boxH = 78;

          ctx.fillStyle = cc.bg;
          ctx.strokeStyle = cc.ring;
          ctx.lineWidth = 1.6;
          ctx.fillRect(42, 42, boxW, boxH);
          ctx.strokeRect(42, 42, boxW, boxH);

          ctx.fillStyle = cc.text;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.font = `700 26px ${ff}`;
          ctx.fillText(cityName, 62, 54);
          ctx.globalAlpha = 0.84;
          ctx.font = `500 14px ${ff}`;
          ctx.fillText(subLine, 62, 90);
          ctx.globalAlpha = 1;
        }

        // Alternating Scale Bar (bottom-left)
        if (options.includeScaleBar !== false) {
          const niceMeters = [20, 50, 100, 200, 500, 1000, 2000];
          let chosenM = 100;
          for (const m of niceMeters) {
            const px = m * this.camera.zoom;
            if (px >= 120 && px <= 280) {
              chosenM = m;
              break;
            }
            if (px < 120) chosenM = m;
          }
          const barW = Math.max(110, Math.min(280, Math.round(chosenM * this.camera.zoom)));
          const segW = barW / 4;
          const fmtD = (v) => (v >= 1000 ? `${v / 1000} km` : `${v} m`);
          const bx = 42;
          const by = height - 92;

          ctx.fillStyle = cc.bg;
          ctx.strokeStyle = cc.ring;
          ctx.lineWidth = 1.4;
          ctx.fillRect(bx, by, barW + 38, 48);
          ctx.strokeRect(bx, by, barW + 38, 48);

          for (let s = 0; s < 4; s++) {
            ctx.fillStyle = s % 2 === 0 ? cc.text : cc.bg;
            ctx.strokeStyle = cc.text;
            ctx.lineWidth = 1.2;
            ctx.fillRect(bx + 19 + s * segW, by + 12, segW, 9);
            ctx.strokeRect(bx + 19 + s * segW, by + 12, segW, 9);
          }
          ctx.fillStyle = cc.text;
          ctx.font = `600 12px ${ff}`;
          ctx.textBaseline = 'top';
          ctx.textAlign = 'left';
          ctx.fillText('0', bx + 19, by + 26);
          ctx.textAlign = 'center';
          ctx.fillText(fmtD(chosenM / 2), bx + 19 + barW * 0.5, by + 26);
          ctx.textAlign = 'right';
          ctx.fillText(fmtD(chosenM), bx + 19 + barW, by + 26);
        }
        ctx.restore();
      } finally {
        this.ctx = prevCtx;
        this._width = prevW;
        this._height = prevH;
        this._dpr = prevDpr;
        this.camera = prevCam;
        this._hovered = prevHover;
        this._selected = prevSel;
        this.filterState = prevFilter;
        this.focusedPersonLinks = prevPerson;
        this.focusedFaction = prevFac;
      }
    }
  }

  CityGen.ui = CityGen.ui || {};
  CityGen.ui.MapViewport = MapViewport;
})(globalThis.CityGen = globalThis.CityGen || {});
