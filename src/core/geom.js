/**
 * Core 2D geometry, math helpers, SpatialHash grid, and seeded 2D Gradient Noise.
 * Zero DOM dependencies. Deterministic when paired with CityGen.core.RNG.
 */
(function (CityGen) {
  'use strict';

  function clamp(value, min, max) {
    return value < min ? min : value > max ? max : value;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0 || 1), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function vec(x, y) {
    return { x, y };
  }

  function add(a, b) {
    return { x: a.x + b.x, y: a.y + b.y };
  }

  function sub(a, b) {
    return { x: a.x - b.x, y: a.y - b.y };
  }

  function scale(v, s) {
    return { x: v.x * s, y: v.y * s };
  }

  function dot(a, b) {
    return a.x * b.x + a.y * b.y;
  }

  function cross(a, b) {
    return a.x * b.y - a.y * b.x;
  }

  function lenSq(v) {
    return v.x * v.x + v.y * v.y;
  }

  function len(v) {
    return Math.hypot(v.x, v.y);
  }

  function distSq(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return dx * dx + dy * dy;
  }

  function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function normalize(v) {
    const l = Math.hypot(v.x, v.y);
    if (l < 1e-9) return { x: 0, y: 0 };
    return { x: v.x / l, y: v.y / l };
  }

  function perp(v) {
    return { x: -v.y, y: v.x };
  }

  function lerpVec(a, b, t) {
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }

  function rotate(v, radians) {
    const c = Math.cos(radians);
    const s = Math.sin(radians);
    return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
  }

  /**
   * Line segment intersection between [a1, a2] and [b1, b2].
   * Returns { x, y, t, u } if intersecting, or null if parallel/disjoint.
   */
  function segmentIntersection(a1, a2, b1, b2) {
    const r = sub(a2, a1);
    const s = sub(b2, b1);
    const denom = cross(r, s);
    if (Math.abs(denom) < 1e-9) return null;

    const qp = sub(b1, a1);
    const t = cross(qp, s) / denom;
    const u = cross(qp, r) / denom;

    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
      return {
        x: a1.x + t * r.x,
        y: a1.y + t * r.y,
        t,
        u
      };
    }
    return null;
  }

  /**
   * Shortest distance from point p to line segment [a, b].
   */
  function pointToSegmentDist(p, a, b) {
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const l2 = abx * abx + aby * aby;
    if (l2 < 1e-12) return dist(p, a);
    const t = clamp(((p.x - a.x) * abx + (p.y - a.y) * aby) / l2, 0, 1);
    const projX = a.x + t * abx;
    const projY = a.y + t * aby;
    return Math.hypot(p.x - projX, p.y - projY);
  }

  /**
   * Signed polygon area (positive for CCW in standard Cartesian coords).
   */
  function polygonSignedArea(points) {
    let sum = 0;
    const n = points.length;
    for (let i = 0; i < n; i++) {
      const p1 = points[i];
      const p2 = points[(i + 1) % n];
      sum += p1.x * p2.y - p2.x * p1.y;
    }
    return sum * 0.5;
  }

  function polygonArea(points) {
    return Math.abs(polygonSignedArea(points));
  }

  function polygonCentroid(points) {
    const n = points.length;
    if (n === 0) return { x: 0, y: 0 };
    let signedArea = 0;
    let cx = 0;
    let cy = 0;
    for (let i = 0; i < n; i++) {
      const p0 = points[i];
      const p1 = points[(i + 1) % n];
      const a = p0.x * p1.y - p1.x * p0.y;
      signedArea += a;
      cx += (p0.x + p1.x) * a;
      cy += (p0.y + p1.y) * a;
    }
    signedArea *= 0.5;
    if (Math.abs(signedArea) < 1e-9) {
      let sx = 0;
      let sy = 0;
      for (const p of points) {
        sx += p.x;
        sy += p.y;
      }
      return { x: sx / n, y: sy / n };
    }
    const factor = 1 / (6 * signedArea);
    return { x: cx * factor, y: cy * factor };
  }

  function polygonBounds(points) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    return {
      minX,
      minY,
      maxX,
      maxY,
      width: maxX - minX,
      height: maxY - minY
    };
  }

  /**
   * Ray-casting point-in-polygon check.
   */
  function pointInPolygon(point, polygon) {
    let inside = false;
    const x = point.x;
    const y = point.y;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].x;
      const yi = polygon[i].y;
      const xj = polygon[j].x;
      const yj = polygon[j].y;

      const intersect =
        yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  /**
   * Lightweight 2D spatial hash grid for fast hit-testing and proximity queries.
   */
  class SpatialHash {
    constructor(cellSize = 64) {
      this.cellSize = cellSize;
      this._cells = new Map();
    }

    _key(cx, cy) {
      return `${cx},${cy}`;
    }

    clear() {
      this._cells.clear();
    }

    insert(item, bounds) {
      const minCX = Math.floor(bounds.minX / this.cellSize);
      const maxCX = Math.floor(bounds.maxX / this.cellSize);
      const minCY = Math.floor(bounds.minY / this.cellSize);
      const maxCY = Math.floor(bounds.maxY / this.cellSize);
      for (let cy = minCY; cy <= maxCY; cy++) {
        for (let cx = minCX; cx <= maxCX; cx++) {
          const key = this._key(cx, cy);
          let bucket = this._cells.get(key);
          if (!bucket) {
            bucket = [];
            this._cells.set(key, bucket);
          }
          bucket.push(item);
        }
      }
    }

    queryPoint(x, y) {
      const cx = Math.floor(x / this.cellSize);
      const cy = Math.floor(y / this.cellSize);
      const bucket = this._cells.get(this._key(cx, cy));
      return bucket ? bucket.slice() : [];
    }

    queryBounds(bounds) {
      const minCX = Math.floor(bounds.minX / this.cellSize);
      const maxCX = Math.floor(bounds.maxX / this.cellSize);
      const minCY = Math.floor(bounds.minY / this.cellSize);
      const maxCY = Math.floor(bounds.maxY / this.cellSize);
      const seen = new Set();
      const results = [];
      for (let cy = minCY; cy <= maxCY; cy++) {
        for (let cx = minCX; cx <= maxCX; cx++) {
          const bucket = this._cells.get(this._key(cx, cy));
          if (!bucket) continue;
          for (let i = 0; i < bucket.length; i++) {
            const item = bucket[i];
            if (!seen.has(item)) {
              seen.add(item);
              results.push(item);
            }
          }
        }
      }
      return results;
    }
  }

  /**
   * Seeded 2D Perlin-style Gradient Noise + Fractal Brownian Motion (fBm).
   */
  class Noise2D {
    constructor(rng) {
      const base = [];
      for (let i = 0; i < 256; i++) base.push(i);
      const shuffled = rng.shuffle(base);
      this._perm = new Uint8Array(512);
      for (let i = 0; i < 512; i++) {
        this._perm[i] = shuffled[i & 255];
      }
    }

    static _fade(t) {
      return t * t * t * (t * (t * 6 - 15) + 10);
    }

    static _grad(hash, x, y) {
      switch (hash & 7) {
        case 0: return x + y;
        case 1: return -x + y;
        case 2: return x - y;
        case 3: return -x - y;
        case 4: return x;
        case 5: return -x;
        case 6: return y;
        default: return -y;
      }
    }

    /**
     * Sample smooth 2D gradient noise in approximate range [-1, 1].
     */
    sample(x, y) {
      const xi = Math.floor(x) & 255;
      const yi = Math.floor(y) & 255;
      const xf = x - Math.floor(x);
      const yf = y - Math.floor(y);

      const u = Noise2D._fade(xf);
      const v = Noise2D._fade(yf);

      const p = this._perm;
      const aa = p[p[xi] + yi];
      const ab = p[p[xi] + yi + 1];
      const ba = p[p[xi + 1] + yi];
      const bb = p[p[xi + 1] + yi + 1];

      const x1 = lerp(Noise2D._grad(aa, xf, yf), Noise2D._grad(ba, xf - 1, yf), u);
      const x2 = lerp(Noise2D._grad(ab, xf, yf - 1), Noise2D._grad(bb, xf - 1, yf - 1), u);
      return lerp(x1, x2, v);
    }

    /**
     * Fractal Brownian Motion normalized to [0, 1].
     */
    fbm(x, y, options) {
      const opts = options || {};
      const octaves = opts.octaves || 4;
      const lacunarity = opts.lacunarity || 2.0;
      const gain = opts.gain || 0.5;

      let freq = 1;
      let amp = 1;
      let sum = 0;
      let norm = 0;

      for (let i = 0; i < octaves; i++) {
        sum += this.sample(x * freq, y * freq) * amp;
        norm += amp;
        freq *= lacunarity;
        amp *= gain;
      }
      return clamp((sum / (norm || 1)) * 0.5 + 0.5, 0, 1);
    }
  }

  CityGen.core = CityGen.core || {};
  CityGen.core.geom = {
    clamp,
    lerp,
    smoothstep,
    vec,
    add,
    sub,
    scale,
    dot,
    cross,
    lenSq,
    len,
    distSq,
    dist,
    normalize,
    perp,
    lerpVec,
    rotate,
    segmentIntersection,
    pointToSegmentDist,
    polygonSignedArea,
    polygonArea,
    polygonCentroid,
    polygonBounds,
    pointInPolygon,
    SpatialHash,
    Noise2D
  };
})(globalThis.CityGen = globalThis.CityGen || {});
