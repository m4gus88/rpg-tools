/**
 * Headless Layer 1 Simulation: Immutable Geography, Hydrology & Terrain Engine.
 * Zero DOM dependencies. Deterministic via CityGen.core.createRNG.
 *
 * Keyed strictly by (seed, terrainFeatures, worldRadius) so terrain remains
 * immutable across eras and cultures for Phase 6 Historical Continuity.
 */
(function (CityGen) {
  'use strict';

  const DEFAULT_GRID_SIZE = 128; // 128x128 elevation & water grid (~16k samples, fast & smooth)
  const LARGE_GRID_SIZE = 160;   // 160x160 grid for wide Industrial/Modern metropolitan basins

  /**
   * Extract smooth contour polylines from a 2D scalar grid using Marching Squares.
   * Returns an array of line segments: [{ x1, y1, x2, y2 }] in world meters.
   */
  function extractContourSegments(grid, size, threshold, worldRadius) {
    const segments = [];
    const cellWorld = (worldRadius * 2) / (size - 1);

    function toWorld(gx, gy) {
      return {
        x: -worldRadius + gx * cellWorld,
        y: -worldRadius + gy * cellWorld
      };
    }

    function interp(v1, v2) {
      const denom = v2 - v1;
      if (Math.abs(denom) < 1e-6) return 0.5;
      return CityGen.core.geom.clamp((threshold - v1) / denom, 0, 1);
    }

    for (let j = 0; j < size - 1; j++) {
      for (let i = 0; i < size - 1; i++) {
        const vTL = grid[j * size + i];
        const vTR = grid[j * size + i + 1];
        const vBR = grid[(j + 1) * size + i + 1];
        const vBL = grid[(j + 1) * size + i];

        let mask = 0;
        if (vTL >= threshold) mask |= 8;
        if (vTR >= threshold) mask |= 4;
        if (vBR >= threshold) mask |= 2;
        if (vBL >= threshold) mask |= 1;

        if (mask === 0 || mask === 15) continue;

        const top = () => toWorld(i + interp(vTL, vTR), j);
        const right = () => toWorld(i + 1, j + interp(vTR, vBR));
        const bottom = () => toWorld(i + interp(vBL, vBR), j + 1);
        const left = () => toWorld(i, j + interp(vTL, vBL));

        const addSeg = (p1, p2) => segments.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y });

        switch (mask) {
          case 1:
          case 14:
            addSeg(left(), bottom());
            break;
          case 2:
          case 13:
            addSeg(bottom(), right());
            break;
          case 3:
          case 12:
            addSeg(left(), right());
            break;
          case 4:
          case 11:
            addSeg(top(), right());
            break;
          case 5:
            addSeg(left(), top());
            addSeg(bottom(), right());
            break;
          case 6:
          case 9:
            addSeg(top(), bottom());
            break;
          case 7:
          case 8:
            addSeg(left(), top());
            break;
          case 10:
            addSeg(left(), bottom());
            addSeg(top(), right());
            break;
          default:
            break;
        }
      }
    }

    return segments;
  }

  /**
   * Generate immutable terrain, hydrology, resources, suitability anchors, and contour lines.
   * @param {object} params
   * @param {string} params.seed
   * @param {string[]} params.terrainFeatures
   * @param {number} params.urbanRadiusMeters  Approximate urban radius from Phase 1
   * @param {object} [params.region]           Optional Phase 1.5 region (aligns sea coast with sea lanes)
   */
  function generateTerrain(params) {
    const G = CityGen.core.geom;
    const seed = String(params.seed || 'AURELIA-142');
    const features = Array.isArray(params.terrainFeatures) ? params.terrainFeatures : ['plains', 'river'];
    const tSet = new Set(features);

    // Terrain scale separates historic siteRadius (keeps river/coast/acropolis anchored to the founding core)
    // from peakUrbanRadius (extends worldRadius cleanly for Industrial/Modern sprawl and multi-era continuity).
    const urbanRadius = Math.max(70, Number(params.referenceRadiusMeters || params.urbanRadiusMeters) || 220);
    const peakUrbanRadius = Math.max(urbanRadius, Number(params.peakUrbanRadiusMeters) || urbanRadius);
    const defaultMarginMult = peakUrbanRadius > 650 ? 3.25 : 2.85;
    const worldMarginMult = Number(params.worldMarginMultiplier) || defaultMarginMult;
    const noiseScale = Math.max(460, Math.round(urbanRadius * 2.85));
    const worldRadius = Math.max(noiseScale, Math.round(peakUrbanRadius * worldMarginMult));
    const GRID_SIZE = worldRadius > 2600 ? LARGE_GRID_SIZE : DEFAULT_GRID_SIZE;

    const rootRng = CityGen.core.createRNG(seed);
    const rng = rootRng.fork('terrain:v1');
    const heightNoise = new G.Noise2D(rootRng.fork('terrain:height-noise'));
    const detailNoise = new G.Noise2D(rootRng.fork('terrain:detail-noise'));
    const biomeNoise = new G.Noise2D(rootRng.fork('terrain:biome-noise'));

    const hasSea = tSet.has('seashore');
    const hasIsland = tSet.has('island');
    const hasLake = tSet.has('lake');
    const hasRiver = tSet.has('river');
    const hasMountains = tSet.has('mountains');
    const hasHills = tSet.has('hills');
    const hasDesert = tSet.has('desert');
    const hasForest = tSet.has('forest');
    const hasMarsh = tSet.has('marsh');
    const hasPlains = tSet.has('plains');

    // 1. Immutable directional bearings derived strictly from seed & terrain features
    const seaAngle = rng.float(0, Math.PI * 2);

    // Mountains sit away from the sea if both are selected
    const mountainAngle = hasSea
      ? seaAngle + Math.PI + rng.float(-0.55, 0.55)
      : rng.float(0, Math.PI * 2);

    // Lake sits off to one flank (not blocking center or sea)
    const lakeAngle = hasSea
      ? seaAngle + (rng.chance(0.5) ? 1.55 : -1.55) + rng.float(-0.25, 0.25)
      : mountainAngle + Math.PI + rng.float(-0.7, 0.7);
    const lakeCenter = {
      x: Math.cos(lakeAngle) * noiseScale * 0.56,
      y: Math.sin(lakeAngle) * noiseScale * 0.56
    };
    const lakeRadiusX = noiseScale * rng.float(0.24, 0.34);
    const lakeRadiusY = noiseScale * rng.float(0.18, 0.28);

    // Prominent acropolis/hilltop knoll near the settlement core when hills/mountains exist
    const knollAngle = hasSea
      ? seaAngle + Math.PI + rng.float(-0.9, 0.9)
      : rng.float(0, Math.PI * 2);
    const knollDist = urbanRadius * rng.float(0.32, 0.52);
    const knollCenter = {
      x: Math.cos(knollAngle) * knollDist,
      y: Math.sin(knollAngle) * knollDist
    };

    // Sheltered harbor cove offset along the coast
    const coastDistBase = urbanRadius * rng.float(0.62, 0.85);
    const bayCenter = {
      x: Math.cos(seaAngle) * (coastDistBase * 0.92),
      y: Math.sin(seaAngle) * (coastDistBase * 0.92)
    };

    // 2. Build elevation grid (values in meters roughly [-35 .. +160], sea level = 0)
    const elevation = new Float32Array(GRID_SIZE * GRID_SIZE);
    const forestMask = new Float32Array(GRID_SIZE * GRID_SIZE);
    const marshMask = new Float32Array(GRID_SIZE * GRID_SIZE);

    const seaDir = { x: Math.cos(seaAngle), y: Math.sin(seaAngle) };
    const mtnDir = { x: Math.cos(mountainAngle), y: Math.sin(mountainAngle) };

    const cellWorld = (worldRadius * 2) / (GRID_SIZE - 1);

    for (let j = 0; j < GRID_SIZE; j++) {
      const wy = -worldRadius + j * cellWorld;
      for (let i = 0; i < GRID_SIZE; i++) {
        const wx = -worldRadius + i * cellWorld;
        // Sample noise relative to noiseScale so expanding worldRadius preserves inner geography bit-for-bit!
        const nx = wx / noiseScale;
        const ny = wy / noiseScale;
        const r = Math.hypot(wx / worldRadius, wy / worldRadius);

        const baseFbm = heightNoise.fbm(nx * 1.85 + 4.1, ny * 1.85 + 2.7, { octaves: 4, gain: 0.5 });
        const fineFbm = detailNoise.fbm(nx * 4.2 - 1.3, ny * 4.2 + 5.9, { octaves: 3, gain: 0.45 });

        let h = 14 + (baseFbm - 0.5) * 18 + (fineFbm - 0.5) * 5;

        if (hasPlains && !hasHills && !hasMountains) {
          h = 10 + (baseFbm - 0.5) * 10 + (fineFbm - 0.5) * 3;
        }

        if (hasDesert) {
          h += (baseFbm - 0.45) * 14 + Math.sin(nx * 5 + ny * 3 + fineFbm * 2) * 3.5;
        }

        if (hasHills) {
          h += (baseFbm - 0.35) * 34 + (fineFbm - 0.5) * 8;
          // Distinct defensible hilltop knoll near core
          const dk = Math.hypot(wx - knollCenter.x, wy - knollCenter.y) / (urbanRadius * 0.48);
          if (dk < 2.2) {
            h += 28 * Math.exp(-dk * dk * 1.2);
          }
        }

        if (hasMountains) {
          const mProj = (wx / worldRadius) * mtnDir.x + (wy / worldRadius) * mtnDir.y; // [-1, 1]
          const mFactor = G.smoothstep(-0.08, 0.95, mProj + (baseFbm - 0.5) * 0.35);
          // Carve a gentle pass through the ridge near perpendicular center
          const perpM = Math.abs(-(wx / worldRadius) * mtnDir.y + (wy / worldRadius) * mtnDir.x);
          const passDip = 1 - 0.32 * Math.exp(-perpM * perpM * 8);
          h += mFactor * mFactor * 128 * passDip + (fineFbm - 0.5) * 16 * mFactor;

          if (!hasHills) {
            const dk = Math.hypot(wx - knollCenter.x, wy - knollCenter.y) / (urbanRadius * 0.48);
            if (dk < 2.0) {
              h += 24 * Math.exp(-dk * dk * 1.15);
            }
          }
        }

        // Island radial drop-off into sea
        if (hasIsland) {
          const angNoise = heightNoise.fbm(nx * 2.4 + 9.2, ny * 2.4 - 3.4, { octaves: 3 }) - 0.5;
          const islandRadius = 0.68 + angNoise * 0.22;
          // Carve a natural harbor cove on seaAngle side
          const coveDist = Math.hypot(wx - bayCenter.x, wy - bayCenter.y) / (urbanRadius * 0.46);
          const coveCarve = Math.exp(-coveDist * coveDist * 1.5) * 0.16;
          const effR = r + coveCarve;
          const drop = G.smoothstep(islandRadius - 0.12, islandRadius + 0.14, effR);
          h = G.lerp(h + 6, -24, drop);
        } else if (hasSea) {
          // Coastline along seaDir with natural bays and headlands
          const proj = wx * seaDir.x + wy * seaDir.y;
          const along = -wx * seaDir.y + wy * seaDir.x;
          const coastWave =
            (heightNoise.fbm((along / noiseScale) * 2.4 + 3.1, 1.7, { octaves: 3 }) - 0.5) *
            noiseScale *
            0.28;
          // Sheltered cove indentation near bayCenter
          const bayDist = Math.hypot(wx - bayCenter.x, wy - bayCenter.y) / (urbanRadius * 0.52);
          const bayIndent = Math.exp(-bayDist * bayDist * 1.4) * urbanRadius * 0.34;
          const shorelineDist = proj - (coastDistBase + coastWave - bayIndent);
          const seaDrop = G.smoothstep(-urbanRadius * 0.18, urbanRadius * 0.22, shorelineDist);
          h = G.lerp(h, -26 - Math.max(0, shorelineDist / worldRadius) * 20, seaDrop);
        }

        // Lake basin carve (only if inland enough)
        if (hasLake) {
          const lx = (wx - lakeCenter.x) / lakeRadiusX;
          const ly = (wy - lakeCenter.y) / lakeRadiusY;
          const lNoise = (detailNoise.fbm(nx * 3.1 + 7.1, ny * 3.1 - 2.3, { octaves: 3 }) - 0.5) * 0.32;
          const lr = Math.hypot(lx, ly) + lNoise;
          if (lr < 1.15) {
            const lakeDrop = 1 - G.smoothstep(0.62, 1.08, lr);
            h = G.lerp(h, -12, lakeDrop);
          }
        }

        // Gentle central building shelf so settlement core isn't drowned in edge cases
        if (!hasSea && !hasIsland && r < 0.25 && h < 4) {
          h = 4 + (0.25 - r) * 16;
        }

        elevation[j * GRID_SIZE + i] = h;

        // Forest & Marsh masks (evaluated cleanly after elevation)
        const bVal = biomeNoise.fbm(nx * 3.2 + 11.4, ny * 3.2 - 6.8, { octaves: 3 });
        if (hasForest && h > 4 && h < 72 && !hasDesert) {
          const urbanClear = G.smoothstep(urbanRadius * 0.78, urbanRadius * 1.38, Math.hypot(wx, wy));
          forestMask[j * GRID_SIZE + i] = bVal * urbanClear;
        }
        if (hasMarsh && h > 0.5 && h < 14) {
          const urbanClear = G.smoothstep(urbanRadius * 0.55, urbanRadius * 1.15, Math.hypot(wx, wy));
          marshMask[j * GRID_SIZE + i] = bVal * urbanClear;
        }
      }
    }

    // Helper for bilinear elevation sampling
    function sampleGrid(arr, wx, wy) {
      const gx = ((wx + worldRadius) / (worldRadius * 2)) * (GRID_SIZE - 1);
      const gy = ((wy + worldRadius) / (worldRadius * 2)) * (GRID_SIZE - 1);
      const x0 = G.clamp(Math.floor(gx), 0, GRID_SIZE - 2);
      const y0 = G.clamp(Math.floor(gy), 0, GRID_SIZE - 2);
      const tx = G.clamp(gx - x0, 0, 1);
      const ty = G.clamp(gy - y0, 0, 1);

      const v00 = arr[y0 * GRID_SIZE + x0];
      const v10 = arr[y0 * GRID_SIZE + x0 + 1];
      const v01 = arr[(y0 + 1) * GRID_SIZE + x0];
      const v11 = arr[(y0 + 1) * GRID_SIZE + x0 + 1];

      return G.lerp(G.lerp(v00, v10, tx), G.lerp(v01, v11, tx), ty);
    }

    // 3. Meandering River Generation (passes cleanly near urban core and drains to sea/lake/edge)
    let river = null;
    if (hasRiver) {
      // River runs roughly perpendicular to sea/mountains or diagonally across site
      const flowAngle = hasSea
        ? seaAngle + rng.float(-0.42, 0.42)
        : hasMountains
          ? mountainAngle + Math.PI + rng.float(-0.4, 0.4)
          : rng.float(0, Math.PI * 2);

      const flowDir = { x: Math.cos(flowAngle), y: Math.sin(flowAngle) };
      const flowPerp = { x: -flowDir.y, y: flowDir.x };
      // Offset slightly from (0,0) so the main civic core sits comfortably on one bank
      const bankOffset = (rng.chance(0.5) ? 1 : -1) * urbanRadius * rng.float(0.24, 0.42);
      const meanderAmp = noiseScale * rng.float(0.08, 0.15);
      const meanderFreq = rng.float(1.6, 2.5);
      const meanderPhase = rng.float(0, Math.PI * 2);
      const maxRiverW = peakUrbanRadius > 650 ? 140 : 56;
      const baseWidth = G.clamp(Math.max(urbanRadius, peakUrbanRadius * 0.35) * 0.11, 20, maxRiverW);

      const points = [];
      const widths = [];
      const steps = Math.min(160, Math.max(64, Math.round((worldRadius / noiseScale) * 64)));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps; // 0 = upstream, 1 = downstream
        const along = G.lerp(-worldRadius * 1.1, worldRadius * 1.1, t);
        // Normalized coordinate relative to noiseScale so river path near core stays invariant when worldRadius expands
        const sNorm = 0.5 + along / (2.2 * noiseScale);
        const wave =
          Math.sin(sNorm * Math.PI * meanderFreq + meanderPhase) * meanderAmp +
          Math.sin(sNorm * Math.PI * meanderFreq * 2.1 + meanderPhase * 0.7) * (meanderAmp * 0.25);
        // Pin closer to bankOffset near center so river reliably skirts the city
        const centerPin = Math.exp(-Math.pow((sNorm - 0.5) * 3.5, 2));
        const lateral = bankOffset * centerPin + wave * (1 - centerPin * 0.55);

        const px = flowDir.x * along + flowPerp.x * lateral;
        const py = flowDir.y * along + flowPerp.y * lateral;
        const w = baseWidth * (0.82 + G.clamp(sNorm, 0, 1.35) * 0.42);

        points.push({ x: px, y: py });
        widths.push(w);

        // Stop extending once deep into sea
        if ((hasSea || hasIsland) && t > 0.55 && sampleGrid(elevation, px, py) < -10) {
          break;
        }
      }

      // Carve a subtle riverbed valley depression into the heightmap
      const maxValleyHalf = baseWidth * 4.2;
      for (let j = 0; j < GRID_SIZE; j++) {
        const wy = -worldRadius + j * cellWorld;
        for (let i = 0; i < GRID_SIZE; i++) {
          const wx = -worldRadius + i * cellWorld;
          let minDist = Infinity;
          let nearestW = baseWidth;
          for (let k = 0; k < points.length - 1; k++) {
            const a = points[k];
            const b = points[k + 1];
            const minX = a.x < b.x ? a.x : b.x;
            const maxX = a.x > b.x ? a.x : b.x;
            if (wx < minX - maxValleyHalf || wx > maxX + maxValleyHalf) continue;
            const minY = a.y < b.y ? a.y : b.y;
            const maxY = a.y > b.y ? a.y : b.y;
            if (wy < minY - maxValleyHalf || wy > maxY + maxValleyHalf) continue;
            const d = G.pointToSegmentDist({ x: wx, y: wy }, a, b);
            if (d < minDist) {
              minDist = d;
              nearestW = widths[k];
            }
          }
          const valleyHalf = nearestW * 2.6;
          if (minDist < valleyHalf) {
            const idx = j * GRID_SIZE + i;
            const currentH = elevation[idx];
            if (currentH > 1) {
              const t = 1 - G.smoothstep(nearestW * 0.45, valleyHalf, minDist);
              elevation[idx] = G.lerp(currentH, Math.min(currentH, 3.5), t * 0.72);
            }
          }
        }
      }

      // Select 1–2 prime narrow bridge crossings near the urban core
      const crossings = [];
      let bestMidIdx = -1;
      let bestMidDist = Infinity;
      for (let k = 4; k < points.length - 4; k++) {
        const p = points[k];
        if (sampleGrid(elevation, p.x, p.y) < 0.2) continue;
        const dCenter = Math.hypot(p.x, p.y);
        if (dCenter < bestMidDist) {
          bestMidDist = dCenter;
          bestMidIdx = k;
        }
      }
      if (bestMidIdx !== -1) {
        const p = points[bestMidIdx];
        const prev = points[Math.max(0, bestMidIdx - 1)];
        const next = points[Math.min(points.length - 1, bestMidIdx + 1)];
        const tangent = G.normalize(G.sub(next, prev));
        const normal = G.perp(tangent);
        crossings.push({
          id: 'bridge-main',
          point: p,
          normal,
          tangent,
          width: widths[bestMidIdx]
        });

        // Add a second crossing for larger towns/cities
        if (urbanRadius >= 230) {
          const altIdx = Math.max(4, Math.min(points.length - 5, bestMidIdx - 6));
          const p2 = points[altIdx];
          if (sampleGrid(elevation, p2.x, p2.y) >= 0.2 && G.dist(p, p2) > urbanRadius * 0.35) {
            const t2 = G.normalize(G.sub(points[altIdx + 1], points[altIdx - 1]));
            crossings.push({
              id: 'bridge-secondary',
              point: p2,
              normal: G.perp(t2),
              tangent: t2,
              width: widths[altIdx]
            });
          }
        }
      }

      river = {
        points,
        widths,
        baseWidth,
        flowAngle,
        crossings
      };
    }

    // Distance to river helper
    function distToRiver(wx, wy) {
      if (!river) return { dist: Infinity, width: 0, nearest: null };
      let minDist = Infinity;
      let bestW = river.baseWidth;
      let nearest = river.points[0];
      for (let k = 0; k < river.points.length - 1; k++) {
        const a = river.points[k];
        const b = river.points[k + 1];
        const d = G.pointToSegmentDist({ x: wx, y: wy }, a, b);
        if (d < minDist) {
          minDist = d;
          bestW = river.widths[k];
          nearest = { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 };
        }
      }
      return { dist: minDist, width: bestW, nearest };
    }

    function sampleElevation(wx, wy) {
      return sampleGrid(elevation, wx, wy);
    }

    function sampleSlope(wx, wy) {
      const eps = cellWorld;
      const dx = (sampleElevation(wx + eps, wy) - sampleElevation(wx - eps, wy)) / (2 * eps);
      const dy = (sampleElevation(wx, wy + eps) - sampleElevation(wx, wy - eps)) / (2 * eps);
      return Math.hypot(dx, dy);
    }

    function isInRiver(wx, wy) {
      if (!river) return false;
      const rInfo = distToRiver(wx, wy);
      return rInfo.dist < rInfo.width * 0.52;
    }

    function isWater(wx, wy) {
      if (sampleElevation(wx, wy) <= 0) return true;
      return isInRiver(wx, wy);
    }

    // 4. Site Suitability Analysis: Civic Center, Acropolis/Citadel, Harbor
    // Civic Center: flat dry ground close to (0,0), slightly offset from river channel
    let civicCenter = { x: 0, y: 0 };
    let bestCivicScore = -Infinity;
    const scanStep = Math.max(18, Math.round(urbanRadius * 0.14));
    for (let wy = -urbanRadius * 0.55; wy <= urbanRadius * 0.55; wy += scanStep) {
      for (let wx = -urbanRadius * 0.55; wx <= urbanRadius * 0.55; wx += scanStep) {
        const h = sampleElevation(wx, wy);
        if (h < 2.5 || isInRiver(wx, wy)) continue;
        const slope = sampleSlope(wx, wy);
        const rInfo = distToRiver(wx, wy);
        const riverSafety = river && rInfo.dist < rInfo.width * 1.15 ? -35 : 0;
        const riverBonus = river && rInfo.dist >= rInfo.width * 1.2 && rInfo.dist < urbanRadius * 0.55 ? 8 : 0;
        const distPenalty = Math.hypot(wx, wy) / urbanRadius;
        const score = 30 - distPenalty * 28 - slope * 65 - Math.abs(h - 16) * 0.35 + riverSafety + riverBonus;
        if (score > bestCivicScore) {
          bestCivicScore = score;
          civicCenter = { x: Math.round(wx), y: Math.round(wy) };
        }
      }
    }

    // Acropolis / Citadel Candidate: highest defensible dry knoll within 0.25–0.85 urbanRadius of civicCenter
    let acropolisCandidate = {
      x: Math.round(civicCenter.x + Math.cos(knollAngle) * urbanRadius * 0.42),
      y: Math.round(civicCenter.y + Math.sin(knollAngle) * urbanRadius * 0.42)
    };
    let bestAcroScore = -Infinity;
    for (let wy = -urbanRadius * 0.85; wy <= urbanRadius * 0.85; wy += scanStep) {
      for (let wx = -urbanRadius * 0.85; wx <= urbanRadius * 0.85; wx += scanStep) {
        const h = sampleElevation(wx, wy);
        if (h < 5 || isInRiver(wx, wy)) continue;
        const dFromCivic = G.dist({ x: wx, y: wy }, civicCenter);
        if (dFromCivic < urbanRadius * 0.26 || dFromCivic > urbanRadius * 0.82) continue;
        const slope = sampleSlope(wx, wy);
        const score = h * 1.6 - slope * 18 - (dFromCivic / urbanRadius) * 14;
        if (score > bestAcroScore) {
          bestAcroScore = score;
          acropolisCandidate = { x: Math.round(wx), y: Math.round(wy) };
        }
      }
    }

    // Harbor Candidate: sheltered shoreline point closest to civicCenter (preferring sea/island over lake/river)
    let harborCandidate = null;
    if (hasSea || hasIsland || hasLake || hasRiver) {
      let bestHarborScore = -Infinity;
      if (hasSea || hasIsland || hasLake) {
        for (let wy = -worldRadius * 0.65; wy <= worldRadius * 0.65; wy += scanStep) {
          for (let wx = -worldRadius * 0.65; wx <= worldRadius * 0.65; wx += scanStep) {
            const h = sampleElevation(wx, wy);
            if (h < 0.2 || h > 6.5) continue;
            // Must border open water (not just river) within 2 steps
            let waterDir = null;
            for (let a = 0; a < 8; a++) {
              const ang = (a / 8) * Math.PI * 2;
              const tx = wx + Math.cos(ang) * scanStep * 1.6;
              const ty = wy + Math.sin(ang) * scanStep * 1.6;
              if (sampleElevation(tx, ty) < -2.5) {
                waterDir = { x: Math.cos(ang), y: Math.sin(ang) };
                break;
              }
            }
            if (!waterDir) continue;
            const dFromCivic = G.dist({ x: wx, y: wy }, civicCenter);
            if (dFromCivic > urbanRadius * 1.45) continue;
            const score = 40 - (dFromCivic / urbanRadius) * 32 - Math.abs(h - 2) * 3;
            if (score > bestHarborScore) {
              bestHarborScore = score;
              harborCandidate = {
                point: { x: Math.round(wx), y: Math.round(wy) },
                waterDir,
                type: hasSea || hasIsland ? 'sea' : 'lake'
              };
            }
          }
        }
      }

      if (!harborCandidate && river && river.crossings.length > 0) {
        const cr = river.crossings[0];
        const sideSign = G.dot(G.sub(civicCenter, cr.point), cr.normal) >= 0 ? 1 : -1;
        const bankPt = G.add(cr.point, G.scale(cr.normal, sideSign * (cr.width * 0.65)));
        harborCandidate = {
          point: { x: Math.round(bankPt.x), y: Math.round(bankPt.y) },
          waterDir: G.scale(cr.normal, -sideSign),
          type: 'river'
        };
      }
    }

    // 5. Extract crisp topographic contours + shoreline segments via Marching Squares
    const contourLevels = hasMountains
      ? [12, 26, 44, 68, 96]
      : hasHills
        ? [10, 20, 32, 46]
        : [8, 16, 24];

    const contours = contourLevels.map((level) => ({
      elevation: level,
      segments: extractContourSegments(elevation, GRID_SIZE, level, worldRadius)
    }));

    const shorelineSegments =
      hasSea || hasIsland || hasLake
        ? extractContourSegments(elevation, GRID_SIZE, 0, worldRadius)
        : [];

    return {
      meta: {
        seed,
        features,
        gridSize: GRID_SIZE,
        worldRadius,
        urbanRadius,
        peakUrbanRadius,
        noiseScale,
        seaAngle,
        mountainAngle
      },
      grid: {
        size: GRID_SIZE,
        cellWorld,
        elevation,
        forestMask,
        marshMask
      },
      river,
      contours,
      shorelineSegments,
      anchors: {
        civicCenter,
        acropolisCandidate,
        harborCandidate
      },
      // Sampling methods attached for fast headless queries by layout.js & renderer
      sampleElevation,
      sampleSlope,
      isInRiver,
      isWater,
      distToRiver
    };
  }

  CityGen.sim = CityGen.sim || {};
  CityGen.sim.generateTerrain = generateTerrain;
})(globalThis.CityGen = globalThis.CityGen || {});
