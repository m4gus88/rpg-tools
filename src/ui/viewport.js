/**
 * Interactive HiDPI 2D Architectural Cartographic Canvas Viewport.
 * Renders baked terrain & hydrology, Marching Squares contours, Voronoi districts,
 * cultural street networks, fortifications/gates/towers, bridges, harbors,
 * regional highways/sea lanes, and supports hover/click hit-testing.
 */
(function (CityGen) {
  'use strict';

  const DISTRICT_FILLS = {
    forum: 'rgba(180, 83, 9, 0.11)',
    acropolis: 'rgba(15, 118, 110, 0.13)',
    harbor: 'rgba(3, 105, 161, 0.10)',
    patrician: 'rgba(109, 40, 217, 0.08)',
    artisan: 'rgba(194, 65, 12, 0.08)',
    residential: 'rgba(100, 116, 139, 0.07)',
    extramural: 'rgba(101, 163, 13, 0.07)'
  };

  const BUILDING_COLORS = {
    residential: { fill: '#ddd6c8', stroke: '#8c8375' },
    civic: { fill: '#e6a076', stroke: '#9a3412' },
    religious: { fill: '#cf7c5b', stroke: '#7c2d12' },
    military: { fill: '#94a3b8', stroke: '#334155' },
    infrastructure: { fill: '#7cb5ad', stroke: '#0f766e' },
    trade: { fill: '#e4bc73', stroke: '#92400e' },
    hospitality: { fill: '#dfa08c', stroke: '#9a3412' },
    food: { fill: '#d9bf90', stroke: '#7c5d29' },
    craft: { fill: '#d3b286', stroke: '#785028' },
    maritime: { fill: '#8db9d1', stroke: '#0369a1' },
    extractive: { fill: '#baa994', stroke: '#5c4d3c' }
  };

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

      this.camera = {
        x: 0,
        y: 0,
        zoom: 0.65,
        minZoom: 0.08,
        maxZoom: 8.0
      };

      this.layers = {
        terrain: true,
        districts: true,
        roads: true,
        buildings: true,
        walls: true,
        landmarks: true,
        grid: false
      };

      this.manifest = null;
      this.region = null;
      this.terrain = null;
      this.layout = null;
      this.buildingData = null;

      this._terrainCanvas = null;
      this._terrainCacheKey = '';

      this._hovered = null;
      this._selected = null;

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

    toggleLayer(layerName) {
      if (this.layers[layerName] === undefined) return false;
      this.layers[layerName] = !this.layers[layerName];
      this.render();
      return this.layers[layerName];
    }

    clearSelection() {
      this._selected = null;
      this.render();
    }

    selectAndFocus(type, item) {
      this._selected = item ? { type, item } : null;
      if (item) {
        const x = item.x !== undefined ? item.x : item.point ? item.point.x : item.centroid ? item.centroid.x : 0;
        const y = item.y !== undefined ? item.y : item.point ? item.point.y : item.centroid ? item.centroid.y : 0;
        this.camera.x = x;
        this.camera.y = y;
        if (type === 'building' && this.camera.zoom < 1.35) {
          this.camera.zoom = 1.6;
        }
      }
      this.render();
      this._updateHud();
    }

    setScene({ manifest, region, terrain, layout, buildingData }) {
      this.manifest = manifest;
      this.region = region;
      this.terrain = terrain;
      this.layout = layout;
      this.buildingData = buildingData || null;
      this._hovered = null;
      this._selected = null;
      this._updateHoverReadout();

      this._bakeTerrainIfNeeded();
      this.fitToSettlement();
    }

    fitToSettlement() {
      if (this.terrain && this.layout) {
        const civic = this.terrain.anchors.civicCenter;
        this.camera.x = civic.x;
        this.camera.y = civic.y;
        const r = Math.max(this.layout.meta.urbanRadius * 1.45, 180);
        const minDim = Math.min(this._width, this._height);
        this.camera.zoom = CityGen.core.geom.clamp((minDim * 0.42) / r, this.camera.minZoom, this.camera.maxZoom);
      } else {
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

      // 1. Individual Buildings FIRST (so temples/barracks perched atop the Acropolis/Capitolium are clickable!)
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

      // 2. Gates
      if (this.layers.walls) {
        const gateR = Math.max(12, 14 / this.camera.zoom);
        for (const gate of this.layout.fortifications.gates) {
          if (G.dist(worldPt, gate.point) <= gateR) {
            return { type: 'gate', item: gate };
          }
        }
      }

      // 3. Bridges
      if (this.layers.roads) {
        const brR = Math.max(16, 15 / this.camera.zoom);
        for (const br of this.layout.bridges) {
          if (G.dist(worldPt, br.center) <= brR) {
            return { type: 'bridge', item: br };
          }
        }
      }

      // 4. Landmarks (open Forum plaza, Citadel terrace, Harbor piers, Necropolis)
      if (this.layers.landmarks) {
        for (const lm of this.layout.landmarks) {
          const hitR = Math.max(lm.radius, 18 / this.camera.zoom);
          if (G.dist(worldPt, lm.point) <= hitR) {
            return { type: 'landmark', item: lm };
          }
        }
      }

      // 5. Districts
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
      } else if (type === 'district') {
        el.textContent = `${item.name} (${item.areaHa} ha)`;
      } else if (type === 'landmark') {
        el.textContent = `${item.name} · ${item.subtitle || 'Landmark'}`;
      } else if (type === 'gate') {
        el.textContent = `${item.name} · Fortification Gate`;
      } else if (type === 'bridge') {
        el.textContent = `${item.name} · River Crossing`;
      }
    }

    _bakeTerrainIfNeeded() {
      if (!this.terrain) return;
      const meta = this.terrain.meta;
      const key = `${meta.seed}|${meta.features.join(',')}|${meta.worldRadius}`;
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

      // Clean architectural cartographic palette
      const deepWater = [180, 212, 228];
      const shallowWater = [207, 229, 240];
      const lowLand = isDesert ? [242, 232, 208] : [244, 242, 233];
      const midLand = isDesert ? [232, 214, 179] : [233, 230, 215];
      const highHill = isDesert ? [216, 192, 152] : [218, 214, 198];
      const mountain = [202, 201, 195];
      const peak = [232, 232, 229];
      const forestTint = [205, 220, 196];
      const marshTint = [202, 220, 212];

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
            const shade = ((h - hL) + (h - hU)) * 0.55;
            const delta = Math.max(-14, Math.min(14, shade));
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
        const niceMeters = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
        let chosen = 100;
        for (const m of niceMeters) {
          const px = m * this.camera.zoom;
          if (px >= 55 && px <= 145) {
            chosen = m;
            break;
          }
          if (px < 55) chosen = m;
        }
        const barPx = Math.max(36, Math.min(160, Math.round(chosen * this.camera.zoom)));
        this.hud.scaleBarLine.style.width = `${barPx}px`;
        this.hud.scaleBarLabel.textContent = chosen >= 1000 ? `${chosen / 1000} km` : `${chosen} m`;
      }
    }

    _drawGrid(ctx) {
      if (!this.layers.grid) return;

      const worldLeft = this.camera.x - (this._width * 0.5) / this.camera.zoom;
      const worldRight = this.camera.x + (this._width * 0.5) / this.camera.zoom;
      const worldTop = this.camera.y - (this._height * 0.5) / this.camera.zoom;
      const worldBottom = this.camera.y + (this._height * 0.5) / this.camera.zoom;

      const steps = [25, 50, 100, 250, 500, 1000];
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
        ctx.strokeStyle = Math.abs(x % majorStep) < 1e-6 ? 'rgba(71,85,105,0.22)' : 'rgba(71,85,105,0.10)';
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, this._height);
        ctx.stroke();
      }
      for (let y = startY; y <= worldBottom; y += minorStep) {
        const sy = Math.round(this.worldToScreen(0, y).y) + 0.5;
        ctx.strokeStyle = Math.abs(y % majorStep) < 1e-6 ? 'rgba(71,85,105,0.22)' : 'rgba(71,85,105,0.10)';
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(this._width, sy);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawTerrainWorld(ctx) {
      if (!this.terrain || !this.layers.terrain) return;
      const wr = this.terrain.meta.worldRadius;

      // 1. Baked elevation / biome / sea raster
      if (this._terrainCanvas) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(this._terrainCanvas, -wr, -wr, wr * 2, wr * 2);
      }

      // 2. Topographic contour lines
      ctx.lineCap = 'round';
      for (let i = 0; i < this.terrain.contours.length; i++) {
        const c = this.terrain.contours[i];
        if (!c.segments.length) continue;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(100, 92, 76, 0.24)' : 'rgba(100, 92, 76, 0.14)';
        ctx.lineWidth = (i % 2 === 0 ? 1.1 : 0.75) / this.camera.zoom;
        ctx.beginPath();
        for (let k = 0; k < c.segments.length; k++) {
          const s = c.segments[k];
          ctx.moveTo(s.x1, s.y1);
          ctx.lineTo(s.x2, s.y2);
        }
        ctx.stroke();
      }

      // 3. Crisp coastline / lakeshore stroke
      if (this.terrain.shorelineSegments.length > 0) {
        ctx.strokeStyle = '#5f94ae';
        ctx.lineWidth = 1.6 / this.camera.zoom;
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

        // Outer bank outline
        ctx.beginPath();
        pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.strokeStyle = '#6296b0';
        ctx.lineWidth = avgW + 3.2 / this.camera.zoom;
        ctx.stroke();

        // Inner water body
        ctx.strokeStyle = '#c4dfec';
        ctx.lineWidth = avgW;
        ctx.stroke();
      }

      // Subtle map extent border
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
      ctx.lineWidth = 1.5 / this.camera.zoom;
      ctx.strokeRect(-wr, -wr, wr * 2, wr * 2);
    }

    _drawDistrictsWorld(ctx) {
      if (!this.layout || !this.layers.districts) return;
      const fontFamily = getComputedStyle(document.body).fontFamily;

      for (const dist of this.layout.districts) {
        const isHovered = this._hovered && this._hovered.type === 'district' && this._hovered.item.id === dist.id;
        const isSelected = this._selected && this._selected.type === 'district' && this._selected.item.id === dist.id;

        ctx.beginPath();
        dist.polygon.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.closePath();

        ctx.fillStyle = DISTRICT_FILLS[dist.zone] || 'rgba(148, 163, 184, 0.12)';
        ctx.fill();

        ctx.strokeStyle = isSelected
          ? '#9a3412'
          : isHovered
            ? 'rgba(154, 52, 18, 0.65)'
            : 'rgba(100, 116, 139, 0.28)';
        ctx.lineWidth = (isSelected ? 2.4 : isHovered ? 1.8 : 1.0) / this.camera.zoom;
        ctx.setLineDash(isSelected || isHovered ? [] : [4 / this.camera.zoom, 4 / this.camera.zoom]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // District labels (drawn on top so borders don't cut through text)
      for (const dist of this.layout.districts) {
        const isSelected = this._selected && this._selected.type === 'district' && this._selected.item.id === dist.id;
        const fontSize = Math.max(8, Math.min(13, 10.5 / this.camera.zoom));
        ctx.font = `${isSelected ? '700' : '600'} ${fontSize}px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const label = dist.name.toUpperCase();

        // Crisp white halo for readability over terrain & roads
        ctx.lineWidth = 3 / this.camera.zoom;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.strokeText(label, dist.centroid.x, dist.centroid.y);
        ctx.fillStyle = isSelected ? '#9a3412' : 'rgba(51, 65, 85, 0.85)';
        ctx.fillText(label, dist.centroid.x, dist.centroid.y);
      }
    }

    _drawRoadsWorld(ctx) {
      if (!this.layout || !this.layers.roads) return;
      const fontFamily = getComputedStyle(document.body).fontFamily;

      // 1. Maritime Sea Lanes
      for (const route of this.layout.externalRoutes) {
        if (route.type !== 'sea_lane' || route.points.length < 2) continue;
        ctx.save();
        ctx.beginPath();
        route.points.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.strokeStyle = '#0369a1';
        ctx.lineWidth = 1.8 / this.camera.zoom;
        ctx.setLineDash([7 / this.camera.zoom, 5 / this.camera.zoom]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Sea lane destination tag near outer end
        const tip = route.points[route.points.length - 1];
        const prev = route.points[route.points.length - 2];
        const pos = CityGen.core.geom.lerpVec(prev, tip, 0.72);
        const fs = Math.max(8, 10 / this.camera.zoom);
        ctx.font = `600 ${fs}px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3 / this.camera.zoom;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        const txt = `⚓ ${route.neighbor.name} (${route.neighbor.distanceDays}d)`;
        ctx.strokeText(txt, pos.x, pos.y);
        ctx.fillStyle = '#0369a1';
        ctx.fillText(txt, pos.x, pos.y);
        ctx.restore();
      }

      // 2. Two-pass architectural cased street rendering (casing first, fill second)
      const tierSpecs = {
        lane: { casing: 3.4, fill: 1.9, casingColor: 'rgba(100,116,139,0.42)', fillColor: '#fcfbf8' },
        secondary: { casing: 5.4, fill: 3.3, casingColor: 'rgba(71,85,105,0.55)', fillColor: '#ffffff' },
        arterial: { casing: 8.0, fill: 5.2, casingColor: 'rgba(124,45,18,0.58)', fillColor: '#fffbf5' },
        highway: { casing: 9.2, fill: 6.0, casingColor: 'rgba(120,53,15,0.62)', fillColor: '#fef9ef' }
      };

      const order = ['lane', 'secondary', 'arterial', 'highway'];
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Pass A: Casing
      for (const tier of order) {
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

      // 3. Stone Bridges over River
      for (const br of this.layout.bridges) {
        const isSel = this._selected && this._selected.type === 'bridge' && this._selected.item.id === br.id;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(br.a.x, br.a.y);
        ctx.lineTo(br.b.x, br.b.y);
        ctx.lineCap = 'butt';
        ctx.strokeStyle = isSel ? '#9a3412' : '#334155';
        ctx.lineWidth = br.width + 3 / this.camera.zoom;
        ctx.stroke();

        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = br.width * 0.65;
        ctx.stroke();
        ctx.restore();
      }

      // 4. Regional Highway Destination Labels near outer edge
      for (const route of this.layout.externalRoutes) {
        if (route.type === 'sea_lane' || route.points.length < 3) continue;
        const pt = route.points[Math.min(2, route.points.length - 1)];
        const fs = Math.max(8, 10 / this.camera.zoom);
        ctx.font = `600 ${fs}px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const txt = `→ ${route.neighbor.name} (${route.neighbor.distanceDays}d)`;
        ctx.lineWidth = 3.2 / this.camera.zoom;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.strokeText(txt, pt.x, pt.y);
        ctx.fillStyle = '#475569';
        ctx.fillText(txt, pt.x, pt.y);
      }

      // 5. Zoom-aware internal Street Name Labels (appear cleanly when zoomed in)
      if (this.camera.zoom >= 0.78) {
        const fs = Math.max(6.5, Math.min(9.5, 9.5 / this.camera.zoom));
        ctx.font = `600 ${fs}px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const drawnCenters = [];

        for (const road of this.layout.roads) {
          if (!road.name || road.tier === 'highway' || road.tier === 'lane') continue;
          if (road.points.length < 2) continue;
          const midIdx = Math.floor((road.points.length - 1) * 0.5);
          const a = road.points[midIdx];
          const b = road.points[Math.min(road.points.length - 1, midIdx + 1)];
          if (CityGen.core.geom.dist(a, b) < 18) continue;

          const mx = (a.x + b.x) * 0.5;
          const my = (a.y + b.y) * 0.5;
          // Prevent overlapping street labels
          if (drawnCenters.some((c) => Math.hypot(c.x - mx, c.y - my) < 62 / this.camera.zoom)) {
            continue;
          }
          drawnCenters.push({ x: mx, y: my });

          let ang = Math.atan2(b.y - a.y, b.x - a.x);
          if (ang > Math.PI * 0.5 || ang < -Math.PI * 0.5) ang += Math.PI;

          ctx.save();
          ctx.translate(mx, my);
          ctx.rotate(ang);
          ctx.lineWidth = 2.6 / this.camera.zoom;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
          ctx.strokeText(road.name, 0, -4 / this.camera.zoom);
          ctx.fillStyle = '#475569';
          ctx.fillText(road.name, 0, -4 / this.camera.zoom);
          ctx.restore();
        }
      }
    }

    _drawBuildingsWorld(ctx) {
      if (!this.buildingData || !this.layers.buildings) return;
      const list = this.buildingData.buildings;
      if (!list || list.length === 0) return;

      const hoveredId = this._hovered && this._hovered.type === 'building' ? this._hovered.item.id : null;
      const selectedId = this._selected && this._selected.type === 'building' ? this._selected.item.id : null;

      // Compute visible world bounds for fast frustum culling
      const halfW = (this._width * 0.5) / this.camera.zoom + 45;
      const halfH = (this._height * 0.5) / this.camera.zoom + 45;
      const minX = this.camera.x - halfW;
      const maxX = this.camera.x + halfW;
      const minY = this.camera.y - halfH;
      const maxY = this.camera.y + halfH;

      const baseLineW = Math.max(0.6, Math.min(1.4, 1.0 / this.camera.zoom));

      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        if (b.x < minX || b.x > maxX || b.y < minY || b.y > maxY) continue;

        const palette = BUILDING_COLORS[b.category] || BUILDING_COLORS.residential;
        const isSel = b.id === selectedId;
        const isHov = b.id === hoveredId;

        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);

        ctx.fillStyle = isSel ? '#f97316' : isHov ? '#fb923c' : palette.fill;
        ctx.strokeStyle = isSel || isHov ? '#7c2d12' : palette.stroke;
        ctx.lineWidth = isSel ? baseLineW * 2.4 : isHov ? baseLineW * 1.8 : baseLineW;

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
          // Open arena / stage center
          ctx.beginPath();
          ctx.ellipse(0, 0, b.width * 0.28, b.depth * 0.28, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#f3f1e8';
          ctx.fill();
          ctx.stroke();
        } else {
          const hw = b.width * 0.5;
          const hd = b.depth * 0.5;
          ctx.beginPath();
          ctx.rect(-hw, -hd, b.width, b.depth);
          ctx.fill();
          ctx.stroke();

          // Open-air peristyle courtyard cutout for Domus / Baths / Caravanserai / Civic Halls
          if (b.shape === 'courtyard' && this.camera.zoom >= 0.42) {
            ctx.fillStyle = '#f5f3ec';
            ctx.fillRect(-hw * 0.44, -hd * 0.42, b.width * 0.44, b.depth * 0.42);
            ctx.strokeRect(-hw * 0.44, -hd * 0.42, b.width * 0.44, b.depth * 0.42);
          }
        }

        ctx.restore();
      }
    }

    _drawWallsWorld(ctx) {
      if (!this.layout || !this.layers.walls) return;
      const f = this.layout.fortifications;
      const poly = f.wallPolygon;
      if (!poly || poly.length < 3) return;

      const isCeltic = this.layout.meta.cultureId === 'celtic';

      ctx.save();
      ctx.lineJoin = 'round';

      // Outer proteichisma wall if double-walled
      if (f.outerWallPolygon && f.outerWallPolygon.length >= 3) {
        ctx.beginPath();
        f.outerWallPolygon.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.closePath();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2.2 / this.camera.zoom;
        ctx.stroke();
      }

      // Primary curtain wall / palisade / pomerium boundary
      ctx.beginPath();
      poly.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();

      if (f.wallType === 'none') {
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.65)';
        ctx.lineWidth = 1.6 / this.camera.zoom;
        ctx.setLineDash([6 / this.camera.zoom, 5 / this.camera.zoom]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (f.wallType === 'palisade') {
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 3.2 / this.camera.zoom;
        ctx.stroke();
      } else {
        // Drop shadow for crisp architectural wall depth
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
        ctx.lineWidth = 6.5 / this.camera.zoom;
        ctx.stroke();

        ctx.strokeStyle = isCeltic ? '#78350f' : '#1e293b';
        ctx.lineWidth = (f.wallType === 'double_wall_citadel' ? 4.4 : 3.6) / this.camera.zoom;
        ctx.stroke();
      }

      // Watchtowers
      if (f.wallType !== 'none' && f.towers.length > 0) {
        const ts = Math.max(4.5, 5.5 / this.camera.zoom);
        ctx.fillStyle = isCeltic ? '#78350f' : '#1e293b';
        for (const t of f.towers) {
          ctx.fillRect(t.x - ts * 0.5, t.y - ts * 0.5, ts, ts);
        }
      }

      // Gatehouses
      if (f.wallType !== 'none' && f.gates.length > 0) {
        const gs = Math.max(7, 8.5 / this.camera.zoom);
        for (const g of f.gates) {
          const isSel = this._selected && this._selected.type === 'gate' && this._selected.item.id === g.id;
          ctx.fillStyle = isSel ? '#b45309' : '#9a3412';
          ctx.strokeStyle = '#ffffff';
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

      for (const lm of this.layout.landmarks) {
        const isHovered = this._hovered && this._hovered.type === 'landmark' && this._hovered.item.id === lm.id;
        const isSelected = this._selected && this._selected.type === 'landmark' && this._selected.item.id === lm.id;

        ctx.save();
        if (lm.kind === 'civic') {
          const w = lm.radius * 1.45;
          const h = lm.radius * 1.05;
          ctx.fillStyle = '#fbf7ef';
          ctx.strokeStyle = isSelected || isHovered ? '#7c2d12' : '#9a3412';
          ctx.lineWidth = (isSelected ? 2.4 : 1.6) / this.camera.zoom;
          ctx.beginPath();
          ctx.rect(lm.point.x - w * 0.5, lm.point.y - h * 0.5, w, h);
          ctx.fill();
          ctx.stroke();
        } else if (lm.kind === 'citadel') {
          // Fortified hilltop terrace drawn UNDERNEATH the temples & barracks perched inside it!
          ctx.beginPath();
          ctx.arc(lm.point.x, lm.point.y, lm.radius, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(15, 118, 110, 0.14)';
          ctx.fill();
          ctx.strokeStyle = isSelected || isHovered ? '#115e59' : '#0f766e';
          ctx.lineWidth = (isSelected ? 2.8 : 2.1) / this.camera.zoom;
          ctx.stroke();
        } else if (lm.kind === 'harbor' && lm.waterDir) {
          const wd = lm.waterDir;
          const perp = { x: -wd.y, y: wd.x };
          const pierLen = lm.radius * 1.35;
          ctx.strokeStyle = isSelected || isHovered ? '#0c4a6e' : '#0369a1';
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
          ctx.arc(lm.point.x, lm.point.y, lm.radius * 0.85, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(100, 116, 139, 0.16)';
          ctx.fill();
          ctx.strokeStyle = '#64748b';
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

    _drawCompass(ctx) {
      const cx = this._width - 34;
      const cy = 78;
      const r = 16;

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx, cy - r + 3);
      ctx.lineTo(cx - 4, cy + 2);
      ctx.lineTo(cx + 4, cy + 2);
      ctx.closePath();
      ctx.fillStyle = '#9a3412';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cx, cy + r - 3);
      ctx.lineTo(cx - 4, cy + 2);
      ctx.lineTo(cx + 4, cy + 2);
      ctx.closePath();
      ctx.fillStyle = '#cbd5e1';
      ctx.fill();

      ctx.fillStyle = '#1e293b';
      ctx.font = '700 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('N', cx, cy - r - 2);
      ctx.restore();
    }

    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(this._dpr, 0, 0, this._dpr, 0, 0);

      // Neutral map canvas backdrop
      ctx.fillStyle = '#e7e5dd';
      ctx.fillRect(0, 0, this._width, this._height);

      // World-space layers
      ctx.save();
      ctx.translate(this._width * 0.5, this._height * 0.5);
      ctx.scale(this.camera.zoom, this.camera.zoom);
      ctx.translate(-this.camera.x, -this.camera.y);

      this._drawTerrainWorld(ctx);
      this._drawDistrictsWorld(ctx);
      this._drawRoadsWorld(ctx);
      this._drawLandmarkGroundsWorld(ctx);
      this._drawBuildingsWorld(ctx);
      this._drawWallsWorld(ctx);
      this._drawLandmarkLabelsWorld(ctx);

      ctx.restore();

      // Screen-space overlays
      this._drawGrid(ctx);
      this._drawCompass(ctx);

      ctx.restore();
    }
  }

  CityGen.ui = CityGen.ui || {};
  CityGen.ui.MapViewport = MapViewport;
})(globalThis.CityGen = globalThis.CityGen || {});
