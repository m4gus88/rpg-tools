/**
 * Interactive HiDPI 2D Cartographic Canvas Viewport (Pan, Zoom, Scale Bar, Coordinates).
 * Clean architectural style; renders Phase 1.5 cultural to-scale schematic footprint
 * and regional approach vectors until Phase 2 terrain & street layout arrives.
 */
(function (CityGen) {
  'use strict';

  class MapViewport {
    /**
     * @param {HTMLCanvasElement} canvas
     * @param {object} hudElements
     */
    constructor(canvas, hudElements) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.hud = hudElements || {};

      // Camera: world units are meters, origin (0,0) is city center
      this.camera = {
        x: 0,
        y: 0,
        zoom: 0.75, // pixels per meter
        minZoom: 0.05,
        maxZoom: 8.0
      };

      this.showGrid = true;
      this.manifest = null;
      this.region = null;
      this._isDragging = false;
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
          this._lastPointer = { x: e.clientX, y: e.clientY };
          this.camera.x -= dx / this.camera.zoom;
          this.camera.y -= dy / this.camera.zoom;
          this.render();
        }

        this._hoverWorld = this.screenToWorld(sx, sy);
        this._updateHud();
      });

      const endDrag = (e) => {
        if (!this._isDragging) return;
        this._isDragging = false;
        c.classList.remove('is-dragging');
        try {
          c.releasePointerCapture(e.pointerId);
        } catch (_) {
          // ignore if capture already released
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
        this.zoomAt(e.clientX - rect.left, e.clientY - rect.top, 1.5);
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

    toggleGrid() {
      this.showGrid = !this.showGrid;
      this.render();
      return this.showGrid;
    }

    setData(manifest, region) {
      this.manifest = manifest;
      this.region = region || null;
      this.fitToSettlement();
    }

    // Backwards-compatible alias
    setManifest(manifest) {
      this.setData(manifest, null);
    }

    fitToSettlement() {
      this.camera.x = 0;
      this.camera.y = 0;
      if (this.manifest) {
        const areaM2 = this.manifest.fortifications.urbanAreaHa * 10000;
        const radiusMeters = Math.max(85, Math.sqrt(areaM2 / Math.PI));
        const minDim = Math.min(this._width, this._height);
        const targetZoom = (minDim * 0.28) / radiusMeters;
        this.camera.zoom = CityGen.core.geom.clamp(targetZoom, this.camera.minZoom, this.camera.maxZoom);
      } else {
        this.camera.zoom = 0.75;
      }
      this.render();
      this._updateHud();
    }

    _updateHud() {
      if (this.hud.coordReadout) {
        const x = Math.round(this._hoverWorld.x);
        const y = Math.round(-this._hoverWorld.y);
        this.hud.coordReadout.textContent = `${x} m, ${y} m`;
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
      if (!this.showGrid) return;

      const worldLeft = this.camera.x - (this._width * 0.5) / this.camera.zoom;
      const worldRight = this.camera.x + (this._width * 0.5) / this.camera.zoom;
      const worldTop = this.camera.y - (this._height * 0.5) / this.camera.zoom;
      const worldBottom = this.camera.y + (this._height * 0.5) / this.camera.zoom;

      const steps = [10, 25, 50, 100, 250, 500, 1000];
      let minorStep = 100;
      for (const s of steps) {
        if (s * this.camera.zoom >= 32) {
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
        const isMajor = Math.abs(x % majorStep) < 1e-6;
        ctx.strokeStyle = isMajor ? '#e2dfd7' : '#eeece5';
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, this._height);
        ctx.stroke();
      }

      for (let y = startY; y <= worldBottom; y += minorStep) {
        const sy = Math.round(this.worldToScreen(0, y).y) + 0.5;
        const isMajor = Math.abs(y % majorStep) < 1e-6;
        ctx.strokeStyle = isMajor ? '#e2dfd7' : '#eeece5';
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(this._width, sy);
        ctx.stroke();
      }

      ctx.restore();
    }

    _buildWallPolygon(wallShape, walledRadius, gates, fortType, rng) {
      const pts = [];
      if (wallShape === 'rectilinear_chamfered' || wallShape === 'rectilinear_enclosure') {
        const rx = walledRadius * (wallShape === 'rectilinear_enclosure' ? 0.85 : 1.05);
        const ry = walledRadius * (wallShape === 'rectilinear_enclosure' ? 1.12 : 0.92);
        const ch = wallShape === 'rectilinear_chamfered' ? Math.min(rx, ry) * 0.22 : Math.min(rx, ry) * 0.08;
        pts.push(
          { x: -rx + ch, y: -ry },
          { x: rx - ch, y: -ry },
          { x: rx, y: -ry + ch },
          { x: rx, y: ry - ch },
          { x: rx - ch, y: ry },
          { x: -rx + ch, y: ry },
          { x: -rx, y: ry - ch },
          { x: -rx, y: -ry + ch }
        );
        return pts;
      }

      if (wallShape === 'circular_or_octagonal') {
        const sides = fortType === 'none' ? 24 : 8;
        for (let i = 0; i < sides; i++) {
          const angle = (i / sides) * Math.PI * 2 - Math.PI * 0.5;
          const jitter = fortType === 'none' ? 1.0 : rng.float(0.97, 1.03);
          pts.push({
            x: Math.cos(angle) * walledRadius * jitter,
            y: Math.sin(angle) * walledRadius * jitter
          });
        }
        return pts;
      }

      // Organic contour / hillfort / Greek contour polygon
      const sides = fortType === 'none' ? 24 : Math.max(10, Math.min(18, gates * 2 + 6));
      const jitterSpan = wallShape === 'organic_hillfort' ? 0.16 : 0.09;
      for (let i = 0; i < sides; i++) {
        const angle = (i / sides) * Math.PI * 2 - Math.PI * 0.5;
        const jitter = fortType === 'none' ? 1.0 : rng.float(1 - jitterSpan, 1 + jitterSpan);
        pts.push({
          x: Math.cos(angle) * walledRadius * jitter,
          y: Math.sin(angle) * walledRadius * jitter
        });
      }
      return pts;
    }

    _drawRegionalVectors(ctx, urbanRadius) {
      if (!this.region || !Array.isArray(this.region.neighbors) || this.region.neighbors.length === 0) {
        return;
      }

      const startR = urbanRadius * 1.08;
      const endR = urbanRadius * 1.62;
      const fontFamily = getComputedStyle(document.body).fontFamily;

      for (const nb of this.region.neighbors) {
        // Convert compass bearing (0 = North = -Y, 90 = East = +X) to canvas radians
        const rad = ((nb.bearingDeg - 90) * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        const x1 = cos * startR;
        const y1 = sin * startR;
        const x2 = cos * endR;
        const y2 = sin * endR;

        const color =
          nb.routeType === 'sea_lane'
            ? '#0369a1'
            : nb.routeType === 'river_route'
              ? '#0f766e'
              : '#64748b';

        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.75 / this.camera.zoom;
        if (nb.routeType === 'sea_lane') {
          ctx.setLineDash([6 / this.camera.zoom, 5 / this.camera.zoom]);
        } else if (nb.routeType === 'river_route') {
          ctx.setLineDash([10 / this.camera.zoom, 4 / this.camera.zoom]);
        }

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Arrowhead
        const headLen = 8 / this.camera.zoom;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - headLen * Math.cos(rad - 0.45), y2 - headLen * Math.sin(rad - 0.45));
        ctx.lineTo(x2 - headLen * Math.cos(rad + 0.45), y2 - headLen * Math.sin(rad + 0.45));
        ctx.closePath();
        ctx.fill();

        // Label beyond tip
        const lx = cos * (endR + 14 / this.camera.zoom);
        const ly = sin * (endR + 14 / this.camera.zoom);
        ctx.font = `600 ${Math.max(8, 10 / this.camera.zoom)}px ${fontFamily}`;
        ctx.textAlign = cos > 0.25 ? 'left' : cos < -0.25 ? 'right' : 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = color;
        const tag = `${nb.name} (${nb.distanceDays}d · ${nb.routeLabel})`;
        ctx.fillText(tag, lx, ly);
        ctx.restore();
      }
    }

    _drawSchematicFootprint(ctx) {
      if (!this.manifest) return;

      const m = this.manifest;
      const fort = m.fortifications;
      const style = m.meta.layoutStyle || {};
      const rng = CityGen.core.createRNG(m.meta.seed).fork(`preview:${m.meta.cultureId}`);

      const totalAreaM2 = fort.urbanAreaHa * 10000;
      const urbanRadius = Math.max(60, Math.sqrt(totalAreaM2 / Math.PI));
      const walledRadius =
        fort.wallType === 'none'
          ? urbanRadius
          : Math.max(50, fort.wallPerimeterMeters / (2 * Math.PI * 1.15));

      ctx.save();
      ctx.translate(this._width * 0.5, this._height * 0.5);
      ctx.scale(this.camera.zoom, this.camera.zoom);
      ctx.translate(-this.camera.x, -this.camera.y);

      // 0. Regional trade routes / neighbor vectors
      this._drawRegionalVectors(ctx, urbanRadius);

      // 1. Extramural / urban extent tint
      ctx.beginPath();
      ctx.arc(0, 0, urbanRadius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(180, 83, 9, 0.045)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.lineWidth = 1.5 / this.camera.zoom;
      ctx.setLineDash([8 / this.camera.zoom, 6 / this.camera.zoom]);
      ctx.stroke();
      ctx.setLineDash([]);

      // 2. Culturally styled perimeter polygon
      const wallPts = this._buildWallPolygon(
        style.wallShape || 'contour_polygon',
        walledRadius,
        fort.gates,
        fort.wallType,
        rng
      );

      ctx.beginPath();
      wallPts.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.80)';
      ctx.fill();

      // 3. Street pattern preview inside core
      const gridStep = Math.max(35, Math.round(walledRadius / 5));
      ctx.save();
      ctx.beginPath();
      wallPts.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.clip();

      if (style.roadPattern === 'organic_contour_oppidum' || style.roadPattern === 'citadel_bazaar_radial') {
        // Radial + ring organic lanes preview
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.24)';
        ctx.lineWidth = 1.1 / this.camera.zoom;
        const rings = style.roadPattern === 'organic_contour_oppidum' ? 2 : 3;
        for (let r = 1; r <= rings; r++) {
          ctx.beginPath();
          ctx.arc(0, 0, (walledRadius * r) / (rings + 1), 0, Math.PI * 2);
          ctx.stroke();
        }
        const spokes = 6;
        for (let s = 0; s < spokes; s++) {
          const a = (s / spokes) * Math.PI * 2 + 0.35;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * walledRadius * 1.2, Math.sin(a) * walledRadius * 1.2);
          ctx.stroke();
        }
      } else {
        // Planned orthogonal / Hippodamian / river-axis grid
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.22)';
        ctx.lineWidth = 1 / this.camera.zoom;
        for (let g = -walledRadius * 1.2; g <= walledRadius * 1.2; g += gridStep) {
          ctx.beginPath();
          ctx.moveTo(g, -walledRadius * 1.2);
          ctx.lineTo(g, walledRadius * 1.2);
          ctx.moveTo(-walledRadius * 1.2, g);
          ctx.lineTo(walledRadius * 1.2, g);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Primary cultural axes
      const axisReach = urbanRadius * 1.05;
      ctx.strokeStyle = 'rgba(154, 52, 18, 0.36)';
      ctx.lineWidth = 2.4 / this.camera.zoom;
      ctx.beginPath();
      ctx.moveTo(-axisReach, 0);
      ctx.lineTo(axisReach, 0);
      ctx.moveTo(0, -axisReach);
      ctx.lineTo(0, axisReach);
      ctx.stroke();

      // 4. Fortification perimeter stroke
      ctx.beginPath();
      wallPts.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();

      if (fort.wallType === 'none') {
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.5 / this.camera.zoom;
        ctx.setLineDash([5 / this.camera.zoom, 5 / this.camera.zoom]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (fort.wallType === 'palisade') {
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 3 / this.camera.zoom;
        ctx.stroke();
      } else {
        ctx.strokeStyle = m.meta.cultureId === 'celtic' ? '#78350f' : '#1e293b';
        ctx.lineWidth = (fort.wallType === 'double_wall_citadel' ? 5 : 3.5) / this.camera.zoom;
        ctx.stroke();

        if (fort.wallType === 'double_wall_citadel') {
          ctx.beginPath();
          wallPts.forEach((p, idx) => {
            const ox = p.x * 1.07;
            const oy = p.y * 1.07;
            if (idx === 0) ctx.moveTo(ox, oy);
            else ctx.lineTo(ox, oy);
          });
          ctx.closePath();
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 2 / this.camera.zoom;
          ctx.stroke();
        }
      }

      // 5. Gatehouse markers
      if (fort.gates > 0) {
        const gateSize = 7 / this.camera.zoom;
        for (let g = 0; g < fort.gates; g++) {
          const idx = Math.floor((g * wallPts.length) / fort.gates);
          const p = wallPts[idx];
          ctx.fillStyle = '#9a3412';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5 / this.camera.zoom;
          ctx.beginPath();
          ctx.rect(p.x - gateSize * 0.5, p.y - gateSize * 0.5, gateSize, gateSize);
          ctx.fill();
          ctx.stroke();
        }
      }

      // 6. Central civic/market anchor
      const forumSize = Math.max(22, walledRadius * 0.15);
      ctx.fillStyle = '#fff7ed';
      ctx.strokeStyle = '#9a3412';
      ctx.lineWidth = 1.75 / this.camera.zoom;
      ctx.beginPath();
      ctx.rect(-forumSize * 0.55, -forumSize * 0.38, forumSize * 1.1, forumSize * 0.76);
      ctx.fill();
      ctx.stroke();

      const fontFamily = getComputedStyle(document.body).fontFamily;

      // 7. Acropolis / Citadel anchor if warranted
      if (fort.hasAcropolis) {
        const ax = walledRadius * 0.34;
        const ay = -walledRadius * 0.34;
        const ar = Math.max(18, walledRadius * 0.15);
        ctx.beginPath();
        ctx.arc(ax, ay, ar, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(15, 118, 110, 0.14)';
        ctx.fill();
        ctx.strokeStyle = '#0f766e';
        ctx.lineWidth = 2 / this.camera.zoom;
        ctx.stroke();

        ctx.fillStyle = '#0f766e';
        ctx.font = `600 ${Math.max(8, 10 / this.camera.zoom)}px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(style.citadelLabel || 'ACROPOLIS', ax, ay);
      }

      // Center label
      ctx.fillStyle = '#9a3412';
      ctx.font = `700 ${Math.max(8, 10.5 / this.camera.zoom)}px ${fontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(style.centerLabel || 'FORUM', 0, 0);

      // Subtle axes labels
      const axes = style.axes || ['CARDO MAXIMUS (N–S)', 'DECUMANUS MAXIMUS (E–W)'];
      ctx.fillStyle = '#64748b';
      ctx.font = `500 ${Math.max(7.5, 9.5 / this.camera.zoom)}px ${fontFamily}`;
      ctx.fillText(axes[0], 0, -axisReach - 10 / this.camera.zoom);
      ctx.fillText(axes[1], axisReach + 6 / this.camera.zoom, 13 / this.camera.zoom);

      ctx.restore();
    }

    _drawCompass(ctx) {
      const cx = this._width - 34;
      const cy = 78;
      const r = 16;

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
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

      ctx.fillStyle = '#f7f6f2';
      ctx.fillRect(0, 0, this._width, this._height);

      this._drawGrid(ctx);
      this._drawSchematicFootprint(ctx);
      this._drawCompass(ctx);

      ctx.restore();
    }
  }

  CityGen.ui = CityGen.ui || {};
  CityGen.ui.MapViewport = MapViewport;
})(globalThis.CityGen = globalThis.CityGen || {});
