/**
 * Procedural 3D Portuguese Caravela Redonda ("Bérrio") Generator — 1497 Armada da Índia
 *
 * Generates a complete GLB binary model at:
 *   frontend/public/models/berrio.glb
 *
 * Architectural profile (contrasting with the taller, broader Nau "São Gabriel"):
 *   - Sleek, narrower, hydrodynamic hull with shallower draft and flush bow (NO forecastle)
 *   - Low/moderate sterncastle (Tombadilho) with wooden guardrails (guarda-corpo)
 *   - Hybrid 3-mast rig:
 *       * ForeMast (Proa): square-rigged with ForeCourseSail & ForeTopsail
 *       * MainMast (Centro): large diagonal Lateen sail (entena)
 *       * MizzenMast (Popa): diagonal Lateen sail (entena)
 *   - Short bowsprit (Gurupés curto), deck hatches (Escotilhas), rudder, shrouds & Portuguese pennant
 *
 * Semantic scene hierarchy:
 *   CaravelaBerrio
 *   ├── Hull
 *   ├── Masts
 *   ├── Sails
 *   └── Rigging
 *
 * Coordinate convention (identical to nau.glb):
 *   +X = Bow (Proa), -X = Stern (Popa), +Y = Up (Waterline at y = 0), +Z = Starboard, -Z = Port
 *   Total length normalized to 7.800 units (~78% of Nau's 10.000 units).
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_ROOT = path.resolve(__dirname, '..');
const OUTPUT_PATH = path.join(FRONTEND_ROOT, 'public', 'models', 'berrio.glb');

// ============================================================================
// 1. Minimal Node.js Polyfills for Three.js GLTFExporter + Pure-Node PNG Encoder
// ============================================================================

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = data.length;
  const out = new Uint8Array(12 + len);
  const view = new DataView(out.buffer);
  view.setUint32(0, len, false);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + len, crc32(out.subarray(4, 8 + len)), false);
  return out;
}

function encodePNG(rgba, width, height) {
  const stride = width * 4 + 1;
  const raw = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * stride;
    raw[rowStart] = 0;
    raw.set(rgba.subarray(y * width * 4, (y + 1) * width * 4), rowStart + 1);
  }

  const compressed = zlib.deflateSync(raw, { level: 6 });

  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, width, false);
  ihdrView.setUint32(4, height, false);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdrChunk = pngChunk('IHDR', ihdr);
  const idatChunk = pngChunk('IDAT', new Uint8Array(compressed));
  const iendChunk = pngChunk('IEND', new Uint8Array(0));

  const totalLen = signature.length + ihdrChunk.length + idatChunk.length + iendChunk.length;
  const png = new Uint8Array(totalLen);
  let offset = 0;
  for (const part of [signature, ihdrChunk, idatChunk, iendChunk]) {
    png.set(part, offset);
    offset += part.length;
  }
  return png;
}

class PolyfillImageData {
  constructor(dataOrWidth, widthOrHeight, maybeHeight) {
    if (dataOrWidth instanceof Uint8ClampedArray) {
      this.data = dataOrWidth;
      this.width = widthOrHeight;
      this.height = maybeHeight;
    } else {
      this.width = dataOrWidth;
      this.height = widthOrHeight;
      this.data = new Uint8ClampedArray(this.width * this.height * 4);
    }
  }
}

class SoftwareContext2D {
  constructor(canvas) {
    this.canvas = canvas;
    this._tx = 0;
    this._ty = 0;
    this._sx = 1;
    this._sy = 1;
  }

  translate(x, y) {
    this._tx += x * this._sx;
    this._ty += y * this._sy;
  }

  scale(sx, sy) {
    this._sx *= sx;
    this._sy *= sy;
  }

  getImageData(sx, sy, sw, sh) {
    const out = new Uint8ClampedArray(sw * sh * 4);
    const { _width: w, _height: h, _pixels: px } = this.canvas;
    for (let y = 0; y < sh; y++) {
      const srcY = sy + y;
      if (srcY < 0 || srcY >= h) continue;
      for (let x = 0; x < sw; x++) {
        const srcX = sx + x;
        if (srcX < 0 || srcX >= w) continue;
        const si = (srcY * w + srcX) * 4;
        const di = (y * sw + x) * 4;
        out[di] = px[si];
        out[di + 1] = px[si + 1];
        out[di + 2] = px[si + 2];
        out[di + 3] = px[si + 3];
      }
    }
    return new PolyfillImageData(out, sw, sh);
  }

  putImageData(imageData, dx, dy) {
    const { _width: w, _height: h, _pixels: px } = this.canvas;
    const sw = imageData.width;
    const sh = imageData.height;
    const src = imageData.data;
    for (let y = 0; y < sh; y++) {
      const dstY = dy + y;
      if (dstY < 0 || dstY >= h) continue;
      for (let x = 0; x < sw; x++) {
        const dstX = dx + x;
        if (dstX < 0 || dstX >= w) continue;
        const si = (y * sw + x) * 4;
        const di = (dstY * w + dstX) * 4;
        px[di] = src[si];
        px[di + 1] = src[si + 1];
        px[di + 2] = src[si + 2];
        px[di + 3] = src[si + 3];
      }
    }
  }

  drawImage(src, dx, dy, dw = src.width, dh = src.height) {
    const srcW = src.width;
    const srcH = src.height;
    const srcPx = src._pixels || src.data;
    if (!srcPx || srcW <= 0 || srcH <= 0 || dw <= 0 || dh <= 0) return;

    const dstW = this.canvas._width;
    const dstH = this.canvas._height;
    const dstPx = this.canvas._pixels;

    for (let y = 0; y < dh; y++) {
      const outY = this._sy < 0
        ? Math.floor(this._ty + (dy + y + 1) * this._sy)
        : Math.floor(this._ty + (dy + y) * this._sy);
      if (outY < 0 || outY >= dstH) continue;

      const sy = Math.min(srcH - 1, Math.floor((y * srcH) / dh));
      for (let x = 0; x < dw; x++) {
        const outX = this._sx < 0
          ? Math.floor(this._tx + (dx + x + 1) * this._sx)
          : Math.floor(this._tx + (dx + x) * this._sx);
        if (outX < 0 || outX >= dstW) continue;

        const sx = Math.min(srcW - 1, Math.floor((x * srcW) / dw));
        const si = (sy * srcW + sx) * 4;
        const di = (outY * dstW + outX) * 4;
        dstPx[di] = srcPx[si];
        dstPx[di + 1] = srcPx[si + 1];
        dstPx[di + 2] = srcPx[si + 2];
        dstPx[di + 3] = srcPx[si + 3];
      }
    }
  }
}

class SoftwareCanvas {
  constructor(width = 1, height = 1) {
    this._width = Math.max(1, width | 0);
    this._height = Math.max(1, height | 0);
    this._pixels = new Uint8ClampedArray(this._width * this._height * 4);
  }

  get width() {
    return this._width;
  }

  set width(w) {
    this._width = Math.max(1, w | 0);
    this._pixels = new Uint8ClampedArray(this._width * this._height * 4);
  }

  get height() {
    return this._height;
  }

  set height(h) {
    this._height = Math.max(1, h | 0);
    this._pixels = new Uint8ClampedArray(this._width * this._height * 4);
  }

  getContext(type) {
    if (type !== '2d') return null;
    return new SoftwareContext2D(this);
  }

  async convertToBlob({ type = 'image/png' } = {}) {
    const pngBytes = encodePNG(this._pixels, this._width, this._height);
    return new Blob([pngBytes], { type: type || 'image/png' });
  }

  toBlob(callback, type = 'image/png') {
    this.convertToBlob({ type }).then(callback);
  }
}

class PolyfillFileReader {
  constructor() {
    this.result = null;
    this.onloadend = null;
  }

  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buf) => {
      this.result = buf;
      if (typeof this.onloadend === 'function') this.onloadend();
    });
  }

  readAsDataURL(blob) {
    blob.arrayBuffer().then((buf) => {
      const b64 = Buffer.from(buf).toString('base64');
      this.result = `data:${blob.type || 'application/octet-stream'};base64,${b64}`;
      if (typeof this.onloadend === 'function') this.onloadend();
    });
  }
}

globalThis.ImageData = PolyfillImageData;
globalThis.OffscreenCanvas = SoftwareCanvas;
globalThis.HTMLCanvasElement = SoftwareCanvas;
globalThis.FileReader = PolyfillFileReader;
globalThis.document = {
  createElement(tag) {
    if (tag === 'canvas') return new SoftwareCanvas(1, 1);
    return {};
  },
};

// ============================================================================
// 2. Deterministic Noise & Fleet-Matched Procedural CanvasTexture Generators
// ============================================================================

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix, iy, seed) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function valueNoise2D(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy, seed);
  const b = hash2D(ix + 1, iy, seed);
  const c = hash2D(ix, iy + 1, seed);
  const d = hash2D(ix + 1, iy + 1, seed);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbm2D(x, y, seed, octaves = 3) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise2D(x * freq, y * freq, seed + i * 31);
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return sum / norm;
}

function setPixel(px, idx, r, g, b, a = 255) {
  px[idx] = Math.max(0, Math.min(255, r | 0));
  px[idx + 1] = Math.max(0, Math.min(255, g | 0));
  px[idx + 2] = Math.max(0, Math.min(255, b | 0));
  px[idx + 3] = Math.max(0, Math.min(255, a | 0));
}

function makeCanvasTexture(canvas, { repeatX = 1, repeatY = 1, wrap = THREE.RepeatWrapping } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function createHullWoodTexture(width = 512, height = 512) {
  const canvas = new SoftwareCanvas(width, height);
  const px = canvas._pixels;
  const plankCount = 12;
  const plankH = height / plankCount;
  const rand = mulberry32(1497);

  const plankOffsets = Array.from({ length: plankCount }, () => ({
    tone: (rand() - 0.5) * 20,
    jointX: Math.floor((0.2 + rand() * 0.6) * width),
    grainShift: rand() * 50,
  }));

  for (let y = 0; y < height; y++) {
    const pIdx = Math.min(plankCount - 1, Math.floor(y / plankH));
    const localY = y - pIdx * plankH;
    const isHorizSeam = localY < 2.2 || localY > plankH - 1.5;
    const pInfo = plankOffsets[pIdx];

    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const isButtJoint = Math.abs(x - pInfo.jointX) < 1.5;

      if (isHorizSeam || isButtJoint) {
        setPixel(px, idx, 24, 14, 8);
        continue;
      }

      const grain = fbm2D(x * 0.018 + pInfo.grainShift, y * 0.24, 101, 3);
      const fine = valueNoise2D(x * 0.08, y * 0.55, 203);
      const streak = Math.sin(y * 0.7 + grain * 8.0) * 0.5 + 0.5;
      const v = grain * 0.55 + fine * 0.25 + streak * 0.20;

      let r = 56 + v * 38 + pInfo.tone;
      let g = 31 + v * 24 + pInfo.tone * 0.65;
      let b = 17 + v * 14 + pInfo.tone * 0.4;

      const dxJoint = Math.abs(x - pInfo.jointX);
      const dyNailA = Math.abs(localY - plankH * 0.28);
      const dyNailB = Math.abs(localY - plankH * 0.72);
      if ((dxJoint > 5 && dxJoint < 9) && (dyNailA < 2.1 || dyNailB < 2.1)) {
        r *= 0.45;
        g *= 0.45;
        b *= 0.45;
      }

      setPixel(px, idx, r, g, b);
    }
  }

  return makeCanvasTexture(canvas, { repeatX: 3, repeatY: 2 });
}

function createDeckWoodTexture(width = 512, height = 512) {
  const canvas = new SoftwareCanvas(width, height);
  const px = canvas._pixels;
  const plankCount = 16;
  const plankH = height / plankCount;
  const rand = mulberry32(1498);
  const tones = Array.from({ length: plankCount }, () => (rand() - 0.5) * 18);

  for (let y = 0; y < height; y++) {
    const pIdx = Math.min(plankCount - 1, Math.floor(y / plankH));
    const localY = y - pIdx * plankH;
    const isSeam = localY < 1.8 || localY > plankH - 1.2;

    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const jointX = ((pIdx * 137 + 80) % width);
      if (isSeam || Math.abs(x - jointX) < 1.4) {
        setPixel(px, idx, 38, 25, 14);
        continue;
      }

      const grain = fbm2D(x * 0.02 + pIdx * 13, y * 0.25, 307, 3);
      const r = 104 + grain * 36 + tones[pIdx];
      const g = 74 + grain * 27 + tones[pIdx] * 0.75;
      const b = 44 + grain * 17 + tones[pIdx] * 0.45;
      setPixel(px, idx, r, g, b);
    }
  }

  return makeCanvasTexture(canvas, { repeatX: 2, repeatY: 2 });
}

function createDarkTimberTexture(width = 256, height = 256) {
  const canvas = new SoftwareCanvas(width, height);
  const px = canvas._pixels;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const g = fbm2D(x * 0.04, y * 0.28, 409, 3);
      setPixel(px, idx, 38 + g * 24, 22 + g * 15, 12 + g * 9);
    }
  }
  return makeCanvasTexture(canvas, { repeatX: 2, repeatY: 2 });
}

function createMastWoodTexture(width = 256, height = 256) {
  const canvas = new SoftwareCanvas(width, height);
  const px = canvas._pixels;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const g = fbm2D(x * 0.22, y * 0.03, 509, 3);
      setPixel(px, idx, 104 + g * 34, 68 + g * 24, 34 + g * 15);
    }
  }
  return makeCanvasTexture(canvas, { repeatX: 1, repeatY: 3 });
}

function sampleOrderOfChristCross(u, v) {
  const ax = Math.abs(u);
  const ay = Math.abs(v);

  const armLen = 0.45;
  const baseHalfW = 0.072;
  const flareSlope = 0.20;

  const inVertOuter = ay <= armLen && ax <= baseHalfW + flareSlope * ay * ay * 2.2;
  const inHorizOuter = ax <= armLen && ay <= baseHalfW + flareSlope * ax * ax * 2.2;
  const inOuter = inVertOuter || inHorizOuter;

  const innerLen = 0.37;
  const innerHalfW = 0.030;
  const inInner = (ay <= innerLen && ax <= innerHalfW) || (ax <= innerLen && ay <= innerHalfW);

  if (inInner) return 2;
  if (inOuter) return 1;
  return 0;
}

function createSailTexture(
  width = 512,
  height = 512,
  { withCross = true, crossCenterX = 0.5, crossCenterY = 0.5, crossScale = 0.56 } = {}
) {
  const canvas = new SoftwareCanvas(width, height);
  const px = canvas._pixels;
  const panelCount = 6;
  const panelW = width / panelCount;

  for (let y = 0; y < height; y++) {
    const ny = y / height;
    for (let x = 0; x < width; x++) {
      const nx = x / width;
      const idx = (y * width + x) * 4;

      const warp = Math.sin(x * 1.15) * 0.5 + 0.5;
      const weft = Math.sin(y * 1.15) * 0.5 + 0.5;
      const weave = (warp * 0.5 + weft * 0.5 - 0.5) * 11;
      const wear = (fbm2D(nx * 6, ny * 6, 701, 3) - 0.5) * 18;

      const panelPos = x % panelW;
      const seamDarken = (panelPos < 1.6 || panelPos > panelW - 1.6) ? -18 : 0;

      const edgeDist = Math.min(nx, 1 - nx, ny, 1 - ny);
      const hemDarken = edgeDist < 0.03 ? -14 * (1 - edgeDist / 0.03) : 0;

      let r = 234 + weave + wear + seamDarken + hemDarken;
      let g = 219 + weave + wear + seamDarken * 0.9 + hemDarken * 0.9;
      let b = 189 + weave + wear * 0.9 + seamDarken * 0.8 + hemDarken * 0.85;

      if (withCross) {
        let redCount = 0;
        let whiteCount = 0;
        for (let sy = -0.25; sy <= 0.25; sy += 0.5) {
          for (let sx = -0.25; sx <= 0.25; sx += 0.5) {
            const cu = ((x + sx) / width - crossCenterX) / crossScale;
            const cv = ((y + sy) / height - crossCenterY) / crossScale;
            const hit = sampleOrderOfChristCross(cu, cv);
            if (hit === 1) redCount++;
            else if (hit === 2) whiteCount++;
          }
        }

        const totalHit = (redCount + whiteCount) / 4;
        if (totalHit > 0) {
          const redRatio = redCount / 4;
          const whiteRatio = whiteCount / 4;
          const dyeR = 166 + weave * 0.65 + wear * 0.45 + seamDarken * 0.5;
          const dyeG = 24 + weave * 0.35 + wear * 0.2;
          const dyeB = 24 + weave * 0.35 + wear * 0.2;

          const whR = 246 + weave * 0.6 + wear * 0.3 + seamDarken * 0.4;
          const whG = 238 + weave * 0.6 + wear * 0.3 + seamDarken * 0.4;
          const whB = 224 + weave * 0.6 + wear * 0.3 + seamDarken * 0.4;

          const bgRatio = 1 - totalHit;
          r = r * bgRatio + dyeR * redRatio + whR * whiteRatio;
          g = g * bgRatio + dyeG * redRatio + whG * whiteRatio;
          b = b * bgRatio + dyeB * redRatio + whB * whiteRatio;
        }
      }

      setPixel(px, idx, r, g, b);
    }
  }

  return makeCanvasTexture(canvas, { wrap: THREE.ClampToEdgeWrapping });
}

/**
 * Portuguese Naval Pennant (Flâmula Portuguesa) texture:
 * Cream-white pennant with crimson borders, royal-blue Quinas shield & Order of Christ cross near the hoist.
 */
function createPortuguesePennantTexture(width = 512, height = 192) {
  const canvas = new SoftwareCanvas(width, height);
  const px = canvas._pixels;

  for (let y = 0; y < height; y++) {
    const ny = y / height;
    for (let x = 0; x < width; x++) {
      const nx = x / width;
      const idx = (y * width + x) * 4;
      const weave = Math.sin(x * 1.1) * Math.sin(y * 1.1) * 6;

      // Crimson top/bottom border and trailing crimson tip
      const isBorder = ny < 0.16 || ny > 0.84 || nx < 0.05 || nx > 0.58;

      let r = 243 + weave;
      let g = 235 + weave;
      let b = 216 + weave;

      if (isBorder) {
        r = 166 + weave * 0.6;
        g = 24 + weave * 0.3;
        b = 24 + weave * 0.3;
      } else {
        // Order of Christ cross near the hoist (nx ~ 0.24, ny ~ 0.5)
        const cu = (nx - 0.24) * 2.1;
        const cv = (ny - 0.50) * 1.5;
        const crossHit = sampleOrderOfChristCross(cu, cv);
        if (crossHit === 1) {
          r = 168 + weave * 0.5;
          g = 24 + weave * 0.3;
          b = 24 + weave * 0.3;
        } else if (crossHit === 2) {
          r = 246;
          g = 238;
          b = 224;
        } else {
          // Royal-blue Quina shield at nx ~ 0.44
          const dx = Math.abs(nx - 0.44) * 2.8;
          const dy = ny - 0.50;
          if ((dy >= -0.18 && dy <= 0.06 && dx <= 0.14) || (dy > 0.06 && dy <= 0.22 && dx <= 0.14 * (1 - (dy - 0.06) / 0.17))) {
            r = 22;
            g = 64;
            b = 136;
          }
        }
      }

      setPixel(px, idx, r, g, b);
    }
  }

  return makeCanvasTexture(canvas, { wrap: THREE.ClampToEdgeWrapping });
}

// ============================================================================
// 3. Shared Fleet PBR Materials (Matches nau.glb)
// ============================================================================

function createMaterials() {
  const hullTex = createHullWoodTexture();
  const deckTex = createDeckWoodTexture();
  const darkTimberTex = createDarkTimberTexture();
  const mastTex = createMastWoodTexture();

  const squareSailTex = createSailTexture(512, 512, {
    withCross: true,
    crossCenterX: 0.5,
    crossCenterY: 0.5,
    crossScale: 0.56,
  });

  // Centered inside the UV triangle (0.08,0.10)-(0.48,0.92)-(0.92,0.14)
  const lateenSailTex = createSailTexture(512, 512, {
    withCross: true,
    crossCenterX: 0.49,
    crossCenterY: 0.62,
    crossScale: 0.40,
  });

  const pennantTex = createPortuguesePennantTexture(512, 192);

  return {
    hullWood: new THREE.MeshStandardMaterial({
      name: 'Mat_HullOak',
      map: hullTex,
      vertexColors: true,
      roughness: 0.82,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
    deckWood: new THREE.MeshStandardMaterial({
      name: 'Mat_DeckWood',
      map: deckTex,
      roughness: 0.86,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
    darkTimber: new THREE.MeshStandardMaterial({
      name: 'Mat_DarkTimber',
      map: darkTimberTex,
      roughness: 0.78,
      metalness: 0.05,
    }),
    mastWood: new THREE.MeshStandardMaterial({
      name: 'Mat_MastPine',
      map: mastTex,
      roughness: 0.72,
      metalness: 0.04,
    }),
    sailSquare: new THREE.MeshStandardMaterial({
      name: 'Mat_SailLinen_Cross',
      map: squareSailTex,
      roughness: 0.92,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
    sailLateen: new THREE.MeshStandardMaterial({
      name: 'Mat_SailLinen_Lateen',
      map: lateenSailTex,
      roughness: 0.92,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
    pennantFlag: new THREE.MeshStandardMaterial({
      name: 'Mat_PortuguesePennant',
      map: pennantTex,
      roughness: 0.85,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
    pennantCrimson: new THREE.MeshStandardMaterial({
      name: 'Mat_PennantCrimson',
      color: 0xa41c1c,
      roughness: 0.85,
      side: THREE.DoubleSide,
    }),
    rope: new THREE.MeshStandardMaterial({
      name: 'Mat_HempRope',
      color: 0x8f744c,
      roughness: 0.94,
      metalness: 0.0,
    }),
    iron: new THREE.MeshStandardMaterial({
      name: 'Mat_WroughtIron',
      color: 0x26292e,
      roughness: 0.48,
      metalness: 0.85,
    }),
    bronze: new THREE.MeshStandardMaterial({
      name: 'Mat_AgedBronze',
      color: 0x8a6a35,
      roughness: 0.36,
      metalness: 0.82,
    }),
    lanternGlass: new THREE.MeshStandardMaterial({
      name: 'Mat_CabinLanternGlass',
      color: 0xffd27d,
      emissive: 0xff9a2e,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.1,
    }),
  };
}

// ============================================================================
// 4. Sleek Caravela Hull Profile & Parametric Loft (Narrower, Shallower Draft)
// ============================================================================

const HULL_X_STERN = -3.12;
const HULL_X_BOW = 3.34;

function hullX(u) {
  return THREE.MathUtils.lerp(HULL_X_STERN, HULL_X_BOW, u);
}

function hullHalfBeam(u) {
  // Narrower, sharper hydrodynamic beam (~1.86 max width vs Nau's ~2.76)
  if (u < 0.36) {
    const t = smoothstep(0, 0.36, u);
    return THREE.MathUtils.lerp(0.48, 0.93, t);
  }
  if (u < 0.58) {
    const t = (u - 0.36) / 0.22;
    return 0.93 - Math.sin(t * Math.PI * 0.5) * 0.04;
  }
  const t = Math.max(0, (u - 0.58) / 0.42);
  return Math.max(0.028, 0.89 * Math.pow(Math.max(0, 1 - Math.pow(t, 1.45)), 0.78));
}

function hullYKeel(u) {
  // Shallower draft (-0.38 vs Nau's -0.58)
  let y = -0.38;
  if (u > 0.74) {
    const t = smoothstep(0.74, 1.0, u);
    y += t * t * 0.30;
  }
  if (u < 0.12) {
    const t = smoothstep(0.12, 0.0, u);
    y += t * t * 0.16;
  }
  return y;
}

function hullYSheer(u) {
  // Low, clean flush bow (no forecastle) and modest rise to stern tombadilho
  if (u < 0.50) {
    const t = Math.max(0, (0.50 - u) / 0.50);
    return 0.50 + Math.pow(t, 1.55) * 0.54;
  }
  const t = Math.max(0, (u - 0.50) / 0.50);
  return 0.50 + Math.pow(t, 1.65) * 0.34;
}

function evalHullPoint(u, v) {
  const x = hullX(u);
  const hb = hullHalfBeam(u);
  const yK = hullYKeel(u);
  const yS = hullYSheer(u);

  let widthFactor;
  if (v <= 0.52) {
    widthFactor = Math.sin((v / 0.52) * Math.PI * 0.5);
    widthFactor = Math.pow(Math.max(0, widthFactor), 0.78);
  } else {
    const t = (v - 0.52) / 0.48;
    const tumbleAmount = 0.13 * (1 - 0.65 * smoothstep(0.72, 1.0, u));
    widthFactor = 1.0 - tumbleAmount * (t * t);
  }

  if (u < 0.12) {
    const sternBlend = smoothstep(0.12, 0.0, u);
    const flatShape = Math.pow(Math.min(1, v / 0.35), 0.58);
    widthFactor = THREE.MathUtils.lerp(widthFactor, flatShape * (1 - 0.14 * Math.max(0, v - 0.5)), sternBlend);
  }

  const y = THREE.MathUtils.lerp(yK, yS, Math.pow(Math.max(0, v), 0.88));
  const z = hb * widthFactor;
  return new THREE.Vector3(x, y, z);
}

function buildLoftedHullGeometry(uSegs = 36, vSegs = 14) {
  const cols = vSegs * 2 + 1;
  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  for (let i = 0; i <= uSegs; i++) {
    const u = i / uSegs;
    for (let j = 0; j < cols; j++) {
      let v;
      let side;
      if (j <= vSegs) {
        v = 1 - j / vSegs;
        side = -1;
      } else {
        v = (j - vSegs) / vSegs;
        side = 1;
      }
      const p = evalHullPoint(u, v);
      positions.push(p.x, p.y, p.z * side);
      uvs.push(u * 2.5, (j / (cols - 1)) * 2.0);

      // Dark tarred pitch shading below waterline (y = 0)
      const waterlineFactor = smoothstep(-0.04, 0.09, p.y);
      const shade = THREE.MathUtils.lerp(0.52, 1.0, waterlineFactor);
      colors.push(shade, shade * 0.98, shade * 0.95);
    }
  }

  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  // Close stern transom (u = 0)
  const sternCenterIdx = positions.length / 3;
  const pSternMid = evalHullPoint(0, 0.55);
  positions.push(pSternMid.x, pSternMid.y, 0);
  uvs.push(0, 0.5);
  colors.push(0.9, 0.9, 0.9);
  for (let j = 0; j < cols - 1; j++) {
    indices.push(sternCenterIdx, j + 1, j);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildDeckSurface(uStart, uEnd, heightFn, { vSample = 0.78, inset = 0.025 } = {}) {
  const segs = 20;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const u = THREE.MathUtils.lerp(uStart, uEnd, i / segs);
    const p = evalHullPoint(u, vSample);
    const zMax = Math.max(0.02, p.z - inset);
    const y = heightFn(u, p);

    positions.push(p.x, y, -zMax);
    positions.push(p.x, y, zMax);
    uvs.push((i / segs) * 2.4, 0);
    uvs.push((i / segs) * 2.4, 1);
  }

  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    const b = i * 2 + 1;
    const c = (i + 1) * 2 + 1;
    const d = (i + 1) * 2;
    indices.push(a, b, c);
    indices.push(a, c, d);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// 5. Geometry Helpers (Ropes, Guardrails, Anchor, Sails)
// ============================================================================

function addTubeSegment(parent, p1, p2, r1, r2, radialSegments, material, name) {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  if (len < 1e-4) return null;
  const geo = new THREE.CylinderGeometry(r2, r1, len, radialSegments, 1);
  const mesh = new THREE.Mesh(geo, material);
  if (name) mesh.name = name;
  mesh.position.addVectors(p1, p2).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  parent.add(mesh);
  return mesh;
}

function addRope(parent, p1, p2, radius, material, name) {
  return addTubeSegment(parent, p1, p2, radius, radius, 5, material, name);
}

function addBalustradeRun(parent, pStart, pEnd, height, material, { spacing = 0.14, name = 'Balustrade' } = {}) {
  const group = new THREE.Group();
  group.name = name;

  const span = pStart.distanceTo(pEnd);
  const postCount = Math.max(2, Math.round(span / spacing) + 1);

  addTubeSegment(
    group,
    pStart.clone().add(new THREE.Vector3(0, height, 0)),
    pEnd.clone().add(new THREE.Vector3(0, height, 0)),
    0.020,
    0.020,
    6,
    material
  );
  addTubeSegment(
    group,
    pStart.clone().add(new THREE.Vector3(0, 0.03, 0)),
    pEnd.clone().add(new THREE.Vector3(0, 0.03, 0)),
    0.016,
    0.016,
    6,
    material
  );

  const postGeo = new THREE.CylinderGeometry(0.014, 0.017, height, 6);
  for (let i = 0; i < postCount; i++) {
    const t = i / (postCount - 1);
    const pos = new THREE.Vector3().lerpVectors(pStart, pEnd, t);
    const post = new THREE.Mesh(postGeo, material);
    post.position.set(pos.x, pos.y + height * 0.5, pos.z);
    group.add(post);
  }

  parent.add(group);
  return group;
}

function createBillowingSquareSail({
  name,
  widthTop,
  widthBottom,
  height,
  belly = 0.42,
  material,
  segW = 16,
  segH = 14,
}) {
  const geo = new THREE.PlaneGeometry(widthTop, height, segW, segH);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const origX = pos.getX(i);
    const origY = pos.getY(i);

    const uNorm = THREE.MathUtils.clamp(origX / (widthTop * 0.5 || 1), -1, 1);
    const vNorm = THREE.MathUtils.clamp((height * 0.5 - origY) / (height || 1), 0, 1);

    const curHalfW = THREE.MathUtils.lerp(widthTop * 0.5, widthBottom * 0.5, vNorm);
    const z = uNorm * curHalfW;

    const footArch = Math.pow(vNorm, 2.2) * (1 - uNorm * uNorm) * 0.08;
    const y = -vNorm * height + footArch;

    const horizontalCurve = Math.cos(uNorm * Math.PI * 0.5);
    const verticalCurve = Math.sin(Math.pow(vNorm, 0.85) * Math.PI);
    const ripple = Math.sin(uNorm * Math.PI * 3.0) * Math.sin(vNorm * Math.PI) * 0.020;
    const x = belly * horizontalCurve * verticalCurve + ripple;

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  return mesh;
}

function createBillowingLateenSail({
  name,
  pYardLow,
  pYardHigh,
  pClew,
  bellyDir = new THREE.Vector3(0.24, 0.05, 0.97).normalize(),
  belly = 0.36,
  material,
  segs = 16,
}) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const rowOffsets = [];

  for (let i = 0; i <= segs; i++) {
    const s = i / segs;
    const cols = segs - i;
    rowOffsets.push(positions.length / 3);

    for (let j = 0; j <= cols; j++) {
      const t = cols > 0 ? j / cols : 0;
      const wClew = s;
      const wHigh = (1 - s) * t;
      const wLow = (1 - s) * (1 - t);

      const p = new THREE.Vector3()
        .addScaledVector(pYardLow, wLow)
        .addScaledVector(pYardHigh, wHigh)
        .addScaledVector(pClew, wClew);

      const interior = Math.sin(Math.PI * Math.min(1, wLow * 2.2))
        * Math.sin(Math.PI * Math.min(1, wHigh * 2.2))
        * Math.sin(Math.PI * Math.min(1, wClew * 2.2));
      const inflate = Math.pow(Math.max(0, 27 * wLow * wHigh * wClew), 0.55) * 0.9 + interior * 0.16;
      p.addScaledVector(bellyDir, belly * Math.min(1.05, inflate));

      positions.push(p.x, p.y, p.z);

      // Well-proportioned UV triangle so the Order of Christ cross sits cleanly inside
      const uvX = wLow * 0.08 + wHigh * 0.48 + wClew * 0.92;
      const uvY = wLow * 0.10 + wHigh * 0.92 + wClew * 0.14;
      uvs.push(uvX, uvY);
    }
  }

  for (let i = 0; i < segs; i++) {
    const rowA = rowOffsets[i];
    const rowB = rowOffsets[i + 1];
    const colsA = segs - i;

    for (let j = 0; j < colsA; j++) {
      const a0 = rowA + j;
      const a1 = rowA + j + 1;
      const b0 = rowB + j;
      indices.push(a0, a1, b0);
      if (j < colsA - 1) {
        const b1 = rowB + j + 1;
        indices.push(a1, b1, b0);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  return mesh;
}

function buildAnchor(materials, name = 'Anchor') {
  const anchor = new THREE.Group();
  anchor.name = name;

  const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.023, 0.56, 8), materials.iron);
  shank.position.y = -0.28;
  anchor.add(shank);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.012, 8, 14), materials.iron);
  ring.position.y = 0.03;
  anchor.add(ring);

  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.052, 0.48), materials.darkTimber);
  stock.position.y = -0.06;
  anchor.add(stock);

  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.19, -0.44, 0),
    new THREE.Vector3(-0.11, -0.55, 0),
    new THREE.Vector3(0, -0.58, 0),
    new THREE.Vector3(0.11, -0.55, 0),
    new THREE.Vector3(0.19, -0.44, 0),
  ]);
  anchor.add(new THREE.Mesh(new THREE.TubeGeometry(armCurve, 12, 0.018, 6, false), materials.iron));

  const flukeGeo = new THREE.ConeGeometry(0.042, 0.10, 4);
  const flukeL = new THREE.Mesh(flukeGeo, materials.iron);
  flukeL.position.set(-0.20, -0.42, 0);
  flukeL.rotation.z = 0.55;
  anchor.add(flukeL);

  const flukeR = new THREE.Mesh(flukeGeo, materials.iron);
  flukeR.position.set(0.20, -0.42, 0);
  flukeR.rotation.z = -0.55;
  anchor.add(flukeR);

  return anchor;
}

function buildCrowsNest(radiusBottom, radiusTop, height, materials, name = 'CrowsNest') {
  const group = new THREE.Group();
  group.name = name;

  group.add(
    new THREE.Mesh(
      new THREE.CylinderGeometry(radiusBottom, radiusBottom * 0.92, 0.04, 16),
      materials.darkTimber
    )
  );

  const basketWall = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 16, 1, true),
    materials.hullWood
  );
  basketWall.position.y = height * 0.5;
  group.add(basketWall);

  const topRim = new THREE.Mesh(new THREE.TorusGeometry(radiusTop, 0.020, 8, 20), materials.darkTimber);
  topRim.rotation.x = Math.PI * 0.5;
  topRim.position.y = height;
  group.add(topRim);

  const ironBand = new THREE.Mesh(new THREE.TorusGeometry(radiusTop * 0.94, 0.011, 6, 20), materials.iron);
  ironBand.rotation.x = Math.PI * 0.5;
  ironBand.position.y = height * 0.65;
  group.add(ironBand);

  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    addTubeSegment(
      group,
      new THREE.Vector3(Math.cos(ang) * 0.05, -0.11, Math.sin(ang) * 0.05),
      new THREE.Vector3(Math.cos(ang) * radiusBottom * 0.95, 0, Math.sin(ang) * radiusBottom * 0.95),
      0.014,
      0.014,
      5,
      materials.darkTimber
    );
  }

  return group;
}

// ============================================================================
// 6. Build Caravela Redonda ("Bérrio")
// ============================================================================

function buildCaravelaBerrio() {
  const materials = createMaterials();
  const root = new THREE.Group();
  root.name = 'CaravelaBerrio';

  const hullGroup = new THREE.Group();
  hullGroup.name = 'Hull';

  const mastsGroup = new THREE.Group();
  mastsGroup.name = 'Masts';

  const sailsGroup = new THREE.Group();
  sailsGroup.name = 'Sails';

  const riggingGroup = new THREE.Group();
  riggingGroup.name = 'Rigging';

  root.add(hullGroup, mastsGroup, sailsGroup, riggingGroup);

  // --------------------------------------------------------------------------
  // A. HULL: Sleek hull, flush bow (NO forecastle), low Tombadilho stern deck
  // --------------------------------------------------------------------------
  const hullMesh = new THREE.Mesh(buildLoftedHullGeometry(36, 14), materials.hullWood);
  hullMesh.name = 'HullShell';
  hullGroup.add(hullMesh);

  // Flush continuous Main Deck all the way to the sharp, clean bow
  const mainDeck = new THREE.Mesh(
    buildDeckSurface(0.22, 0.97, (u) => {
      // Gentle rise toward the low bow, flat in the waist
      return u > 0.65 ? 0.42 + smoothstep(0.65, 0.97, u) * 0.24 : 0.42;
    }),
    materials.deckWood
  );
  mainDeck.name = 'MainDeck';
  hullGroup.add(mainDeck);

  // Keel, sharp sleek Stempost & Sternpost
  const keelPts = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    keelPts.push(new THREE.Vector3(hullX(u), hullYKeel(u) - 0.04, 0));
  }
  const stemCurvePts = [
    ...keelPts,
    new THREE.Vector3(3.34, 0.14, 0),
    new THREE.Vector3(3.35, 0.50, 0),
    new THREE.Vector3(3.36, 0.86, 0),
  ];
  const keelStemMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stemCurvePts), 28, 0.055, 6, false),
    materials.darkTimber
  );
  keelStemMesh.name = 'KeelAndStempost';
  hullGroup.add(keelStemMesh);

  addTubeSegment(
    hullGroup,
    new THREE.Vector3(HULL_X_STERN + 0.02, -0.24, 0),
    new THREE.Vector3(HULL_X_STERN - 0.06, 1.06, 0),
    0.062,
    0.054,
    6,
    materials.darkTimber,
    'Sternpost'
  );

  // Curved Wales (Cintas) & Gunwale Cap Rails
  for (const [wIdx, vVal] of [0.50, 0.72].entries()) {
    for (const side of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= 16; i++) {
        const u = i / 16;
        const p = evalHullPoint(u, vVal);
        pts.push(new THREE.Vector3(p.x, p.y, (p.z + 0.012) * side));
      }
      const wale = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, 0.028, 5, false),
        materials.darkTimber
      );
      wale.name = `Wale_${wIdx + 1}_${side > 0 ? 'Stbd' : 'Port'}`;
      hullGroup.add(wale);
    }
  }

  for (const side of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 18; i++) {
      const u = i / 18;
      const p = evalHullPoint(u, 1.0);
      pts.push(new THREE.Vector3(p.x, p.y, p.z * side));
    }
    const cap = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.034, 6, false),
      materials.darkTimber
    );
    cap.name = `GunwaleRail_${side > 0 ? 'Stbd' : 'Port'}`;
    hullGroup.add(cap);
  }

  // Low/Moderate Sterncastle (Tombadilho) with wooden guardrails (NO high multi-tier castle)
  const tombadilho = new THREE.Group();
  tombadilho.name = 'Tombadilho';

  const tFrontX = -1.62;
  const tBackX = -3.18;
  const tYBotF = 0.62;
  const tYBotB = 0.88;
  const tYTopF = 0.94;
  const tYTopB = 1.08;
  const tWFront = 0.72;
  const tWBack = 0.48;

  for (const side of [-1, 1]) {
    const wallGeo = new THREE.BufferGeometry();
    wallGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [
          tBackX, tYBotB, (tWBack + 0.03) * side,
          tFrontX, tYBotF, (tWFront + 0.05) * side,
          tFrontX, tYTopF, tWFront * side,
          tBackX, tYTopB, tWBack * side,
        ],
        3
      )
    );
    wallGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    wallGeo.setIndex(side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]);
    wallGeo.computeVertexNormals();
    tombadilho.add(new THREE.Mesh(wallGeo, materials.hullWood));

    addTubeSegment(
      tombadilho,
      new THREE.Vector3(tBackX, tYTopB, tWBack * side),
      new THREE.Vector3(tFrontX, tYTopF, tWFront * side),
      0.026,
      0.026,
      6,
      materials.darkTimber
    );
  }

  // Forward bulkhead & aft transom of Tombadilho
  const frontBulk = new THREE.BufferGeometry();
  frontBulk.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [
        tFrontX, 0.42, -tWFront,
        tFrontX, 0.42, tWFront,
        tFrontX, tYTopF, tWFront,
        tFrontX, tYTopF, -tWFront,
      ],
      3
    )
  );
  frontBulk.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  frontBulk.setIndex([0, 1, 2, 0, 2, 3]);
  frontBulk.computeVertexNormals();
  tombadilho.add(new THREE.Mesh(frontBulk, materials.hullWood));

  const aftTransom = new THREE.BufferGeometry();
  aftTransom.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [
        tBackX, tYBotB, -tWBack,
        tBackX, tYBotB, tWBack,
        tBackX, tYTopB, tWBack,
        tBackX, tYTopB, -tWBack,
      ],
      3
    )
  );
  aftTransom.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  aftTransom.setIndex([0, 2, 1, 0, 3, 2]);
  aftTransom.computeVertexNormals();
  tombadilho.add(new THREE.Mesh(aftTransom, materials.hullWood));

  // Tombadilho upper deck
  const tDeckGeo = new THREE.BufferGeometry();
  tDeckGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [
        tBackX, tYTopB - 0.015, -tWBack,
        tBackX, tYTopB - 0.015, tWBack,
        tFrontX, tYTopF - 0.015, tWFront,
        tFrontX, tYTopF - 0.015, -tWFront,
      ],
      3
    )
  );
  tDeckGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 1, 1, 0], 2));
  tDeckGeo.setIndex([0, 1, 2, 0, 2, 3]);
  tDeckGeo.computeVertexNormals();
  tombadilho.add(new THREE.Mesh(tDeckGeo, materials.deckWood));

  // Wooden guardrails (Guarda-corpo) along Tombadilho sides, front break & aft taffrail
  for (const side of [-1, 1]) {
    addBalustradeRun(
      tombadilho,
      new THREE.Vector3(tFrontX + 0.04, tYTopF, (tWFront - 0.04) * side),
      new THREE.Vector3(tBackX + 0.04, tYTopB, (tWBack - 0.04) * side),
      0.24,
      materials.darkTimber,
      { spacing: 0.16, name: `TombadilhoSideRail_${side > 0 ? 'Stbd' : 'Port'}` }
    );
  }
  addBalustradeRun(
    tombadilho,
    new THREE.Vector3(tFrontX + 0.04, tYTopF, -(tWFront - 0.04)),
    new THREE.Vector3(tFrontX + 0.04, tYTopF, tWFront - 0.04),
    0.24,
    materials.darkTimber,
    { spacing: 0.16, name: 'TombadilhoFrontRail' }
  );
  addBalustradeRun(
    tombadilho,
    new THREE.Vector3(tBackX + 0.04, tYTopB, -(tWBack - 0.04)),
    new THREE.Vector3(tBackX + 0.04, tYTopB, tWBack - 0.04),
    0.24,
    materials.darkTimber,
    { spacing: 0.16, name: 'TombadilhoAftRail' }
  );

  // Two small stern cabin windows + compact stern lantern
  for (const wz of [-0.18, 0.18]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.13, 0.12), materials.darkTimber);
    frame.position.set(tBackX - 0.01, 0.96, wz);
    tombadilho.add(frame);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.08), materials.lanternGlass);
    glass.position.set(tBackX - 0.02, 0.96, wz);
    tombadilho.add(glass);
  }
  addTubeSegment(
    tombadilho,
    new THREE.Vector3(tBackX, tYTopB + 0.04, 0),
    new THREE.Vector3(tBackX - 0.22, tYTopB + 0.22, 0),
    0.016,
    0.013,
    6,
    materials.iron
  );
  const lanternBody = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.048, 0.14, 6), materials.lanternGlass);
  lanternBody.position.set(tBackX - 0.24, tYTopB + 0.30, 0);
  tombadilho.add(lanternBody);
  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.09, 6), materials.bronze);
  lanternCap.position.set(tBackX - 0.24, tYTopB + 0.41, 0);
  tombadilho.add(lanternCap);

  hullGroup.add(tombadilho);

  // Deck Hatches (Escotilhas), Capstan, Barrels & Rail Bombardas
  const deckGear = new THREE.Group();
  deckGear.name = 'HatchesAndDeckGear';

  function addHatch(name, hx, hy, len, width) {
    const hGroup = new THREE.Group();
    hGroup.name = name;
    const coaming = new THREE.Mesh(new THREE.BoxGeometry(len, 0.11, width), materials.darkTimber);
    coaming.position.set(hx, hy + 0.04, 0);
    hGroup.add(coaming);
    const barsX = Math.max(3, Math.round(len / 0.11));
    for (let i = 0; i < barsX; i++) {
      const ox = THREE.MathUtils.lerp(-len * 0.42, len * 0.42, i / (barsX - 1));
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.02, width * 0.86), materials.deckWood);
      slat.position.set(hx + ox, hy + 0.10, 0);
      hGroup.add(slat);
    }
    for (const oz of [-width * 0.24, 0, width * 0.24]) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(len * 0.88, 0.02, 0.025), materials.deckWood);
      slat.position.set(hx, hy + 0.10, oz);
      hGroup.add(slat);
    }
    deckGear.add(hGroup);
  }

  addHatch('MainCargoHatch', 0.56, 0.42, 0.78, 0.56);
  addHatch('ForeHatch', 2.26, 0.50, 0.48, 0.38);

  const capstan = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.115, 0.28, 10), materials.darkTimber);
  capstan.position.set(-0.98, 0.56, 0);
  deckGear.add(capstan);
  for (let a = 0; a < 2; a++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.44, 6), materials.mastWood);
    bar.position.set(-0.98, 0.64, 0);
    bar.rotation.z = Math.PI * 0.5;
    bar.rotation.y = a * Math.PI * 0.5;
    deckGear.add(bar);
  }

  // Light bronze swivel/rail bombardas
  const cannonGeo = new THREE.CylinderGeometry(0.022, 0.032, 0.28, 8);
  for (const cx of [-0.15, 0.85]) {
    const u = (cx - HULL_X_STERN) / (HULL_X_BOW - HULL_X_STERN);
    const pEdge = evalHullPoint(u, 0.88);
    for (const side of [-1, 1]) {
      const cannon = new THREE.Mesh(cannonGeo, materials.bronze);
      cannon.position.set(cx, pEdge.y, (pEdge.z + 0.02) * side);
      cannon.rotation.x = side * Math.PI * 0.5;
      deckGear.add(cannon);
    }
  }
  hullGroup.add(deckGear);

  // Shroud Channels (Mesas de Enxárcia)
  const channelSpecs = [
    { name: 'ForeChannel', x: 1.54, y: 0.66, len: 0.68, w: 0.18, u: 0.72 },
    { name: 'MainChannel', x: -0.44, y: 0.56, len: 0.62, w: 0.16, u: 0.41 },
    { name: 'MizzenChannel', x: -2.26, y: 0.94, len: 0.42, w: 0.13, u: 0.13 },
  ];
  for (const ch of channelSpecs) {
    const pHull = evalHullPoint(ch.u, 0.92);
    for (const side of [-1, 1]) {
      const board = new THREE.Mesh(new THREE.BoxGeometry(ch.len, 0.045, ch.w), materials.darkTimber);
      board.name = `${ch.name}_${side > 0 ? 'Stbd' : 'Port'}`;
      board.position.set(ch.x, ch.y, (pHull.z + ch.w * 0.45) * side);
      hullGroup.add(board);
    }
  }

  // Rudder (Leme)
  const rudderGroup = new THREE.Group();
  rudderGroup.name = 'Rudder';
  const rw = 0.036;
  const rVerts = new Float32Array([
    -3.14, -0.32, -rw,  -3.48, -0.28, -rw,  -3.42, 0.82, -rw,  -3.16, 0.84, -rw,
    -3.14, -0.32,  rw,  -3.48, -0.28,  rw,  -3.42, 0.82,  rw,  -3.16, 0.84,  rw,
  ]);
  const rIdx = [
    0, 2, 1, 0, 3, 2,
    4, 5, 6, 4, 6, 7,
    1, 2, 6, 1, 6, 5,
    0, 4, 7, 0, 7, 3,
    0, 1, 5, 0, 5, 4,
    3, 7, 6, 3, 6, 2,
  ];
  const rudderGeo = new THREE.BufferGeometry();
  rudderGeo.setAttribute('position', new THREE.BufferAttribute(rVerts, 3));
  rudderGeo.setIndex(rIdx);
  rudderGeo.computeVertexNormals();
  rudderGroup.add(new THREE.Mesh(rudderGeo, materials.darkTimber));
  for (const ry of [-0.14, 0.24, 0.62]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.026, rw * 2.2), materials.iron);
    strap.position.set(-3.28, ry, 0);
    rudderGroup.add(strap);
  }
  hullGroup.add(rudderGroup);

  // Short Bowsprit (Gurupés curto) rising cleanly from the low prow
  const bowspritRoot = new THREE.Vector3(2.84, 0.72, 0);
  const bowspritTip = new THREE.Vector3(4.32, 1.46, 0);
  addTubeSegment(
    hullGroup,
    bowspritRoot,
    bowspritTip,
    0.068,
    0.034,
    10,
    materials.mastWood,
    'ShortBowsprit'
  );
  for (const t of [0.35, 0.56]) {
    const p = new THREE.Vector3().lerpVectors(bowspritRoot, bowspritTip, t);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.062 - t * 0.02, 0.011, 6, 12), materials.rope);
    band.position.copy(p);
    band.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3().subVectors(bowspritTip, bowspritRoot).normalize()
    );
    hullGroup.add(band);
  }

  // Compact Bow Anchor on Starboard Cathead
  const catStart = new THREE.Vector3(2.58, 0.74, 0.36);
  const catEnd = new THREE.Vector3(2.74, 0.79, 0.56);
  addTubeSegment(hullGroup, catStart, catEnd, 0.028, 0.024, 6, materials.darkTimber, 'Cathead_Stbd');
  const bowAnchor = buildAnchor(materials, 'Anchor_Stbd');
  bowAnchor.position.set(2.74, 0.72, 0.56);
  bowAnchor.rotation.y = 0.25;
  hullGroup.add(bowAnchor);

  // --------------------------------------------------------------------------
  // B. MASTS (Hybrid: Square-rigged ForeMast, Lateen MainMast & MizzenMast)
  // --------------------------------------------------------------------------
  // 1. Fore Mast (Mastro do Traquete — velas redondas)
  const foreMastGroup = new THREE.Group();
  foreMastGroup.name = 'ForeMast';
  const foreX = 1.66;
  const foreLowerTopY = 3.52;
  const foreTopY = 5.14;

  addTubeSegment(
    foreMastGroup,
    new THREE.Vector3(foreX, 0.42, 0),
    new THREE.Vector3(foreX, foreLowerTopY, 0),
    0.098,
    0.068,
    12,
    materials.mastWood,
    'ForeLowerMast'
  );
  for (const wy of [1.2, 1.9, 2.6]) {
    const woold = new THREE.Mesh(new THREE.TorusGeometry(0.088 - (wy / 3.5) * 0.015, 0.011, 6, 12), materials.rope);
    woold.rotation.x = Math.PI * 0.5;
    woold.position.set(foreX, wy, 0);
    foreMastGroup.add(woold);
  }

  const foreCrowsNest = buildCrowsNest(0.21, 0.30, 0.29, materials, 'ForeCrowsNest');
  foreCrowsNest.position.set(foreX, foreLowerTopY - 0.05, 0);
  foreMastGroup.add(foreCrowsNest);

  addTubeSegment(
    foreMastGroup,
    new THREE.Vector3(foreX, foreLowerTopY - 0.04, 0),
    new THREE.Vector3(foreX, foreTopY, 0),
    0.052,
    0.026,
    10,
    materials.mastWood,
    'ForeTopmast'
  );
  const foreFinial = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), materials.bronze);
  foreFinial.position.set(foreX, foreTopY + 0.02, 0);
  foreMastGroup.add(foreFinial);

  const foreYardY = 3.12;
  const foreYardX = foreX + 0.11;
  const foreYardHalfW = 1.56;
  addTubeSegment(
    foreMastGroup,
    new THREE.Vector3(foreYardX, foreYardY, -foreYardHalfW),
    new THREE.Vector3(foreYardX, foreYardY, foreYardHalfW),
    0.036,
    0.036,
    8,
    materials.mastWood,
    'ForeYard'
  );

  const foreTopYardY = 4.64;
  const foreTopYardX = foreX + 0.08;
  const foreTopYardHalfW = 0.94;
  addTubeSegment(
    foreMastGroup,
    new THREE.Vector3(foreTopYardX, foreTopYardY, -foreTopYardHalfW),
    new THREE.Vector3(foreTopYardX, foreTopYardY, foreTopYardHalfW),
    0.025,
    0.025,
    8,
    materials.mastWood,
    'ForeTopsailYard'
  );
  mastsGroup.add(foreMastGroup);

  // 2. Main Mast (Mastro Grande — vela latina em longa entena diagonal)
  const mainMastGroup = new THREE.Group();
  mainMastGroup.name = 'MainMast';
  const mainBase = new THREE.Vector3(-0.30, 0.40, 0);
  const mainTop = new THREE.Vector3(-0.42, 3.84, 0);

  addTubeSegment(
    mainMastGroup,
    mainBase,
    mainTop,
    0.095,
    0.052,
    12,
    materials.mastWood,
    'MainPoleMast'
  );
  const mainFinial = new THREE.Mesh(new THREE.SphereGeometry(0.040, 8, 8), materials.bronze);
  mainFinial.position.copy(mainTop).add(new THREE.Vector3(0, 0.02, 0));
  mainMastGroup.add(mainFinial);

  const mainYardLow = new THREE.Vector3(0.96, 1.38, 0.11);
  const mainYardHigh = new THREE.Vector3(-2.06, 4.94, 0.11);
  addTubeSegment(
    mainMastGroup,
    mainYardLow,
    mainYardHigh,
    0.046,
    0.026,
    8,
    materials.mastWood,
    'MainLateenYard'
  );
  mastsGroup.add(mainMastGroup);

  // 3. Mizzen Mast (Mastro da Mezena — vela latina na popa)
  const mizzenMastGroup = new THREE.Group();
  mizzenMastGroup.name = 'MizzenMast';
  const mizzenBase = new THREE.Vector3(-2.22, 0.96, 0);
  const mizzenTop = new THREE.Vector3(-2.36, 3.16, 0);

  addTubeSegment(
    mizzenMastGroup,
    mizzenBase,
    mizzenTop,
    0.068,
    0.038,
    10,
    materials.mastWood,
    'MizzenPoleMast'
  );
  const mizzenFinial = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), materials.bronze);
  mizzenFinial.position.copy(mizzenTop).add(new THREE.Vector3(0, 0.02, 0));
  mizzenMastGroup.add(mizzenFinial);

  const mizzenYardLow = new THREE.Vector3(-1.32, 1.50, 0.10);
  const mizzenYardHigh = new THREE.Vector3(-3.48, 3.84, 0.10);
  addTubeSegment(
    mizzenMastGroup,
    mizzenYardLow,
    mizzenYardHigh,
    0.034,
    0.020,
    8,
    materials.mastWood,
    'MizzenLateenYard'
  );
  mastsGroup.add(mizzenMastGroup);

  // --------------------------------------------------------------------------
  // C. SAILS & PENNANT (Velas redondas na proa, 2 latinas no centro/popa)
  // --------------------------------------------------------------------------
  const foreCourseSail = createBillowingSquareSail({
    name: 'ForeCourseSail',
    widthTop: 2.86,
    widthBottom: 3.00,
    height: 1.92,
    belly: 0.44,
    material: materials.sailSquare,
  });
  foreCourseSail.position.set(foreYardX + 0.03, foreYardY - 0.02, 0);
  sailsGroup.add(foreCourseSail);

  const foreTopsail = createBillowingSquareSail({
    name: 'ForeTopsail',
    widthTop: 1.68,
    widthBottom: 2.18,
    height: 1.04,
    belly: 0.28,
    material: materials.sailSquare,
  });
  foreTopsail.position.set(foreTopYardX + 0.02, foreTopYardY - 0.02, 0);
  sailsGroup.add(foreTopsail);

  const mainClew = new THREE.Vector3(-1.74, 1.50, 0.16);
  const mainLateenSail = createBillowingLateenSail({
    name: 'MainLateenSail',
    pYardLow: mainYardLow,
    pYardHigh: mainYardHigh,
    pClew: mainClew,
    belly: 0.42,
    material: materials.sailLateen,
  });
  sailsGroup.add(mainLateenSail);

  const mizzenClew = new THREE.Vector3(-3.22, 1.58, 0.14);
  const mizzenLateenSail = createBillowingLateenSail({
    name: 'MizzenLateenSail',
    pYardLow: mizzenYardLow,
    pYardHigh: mizzenYardHigh,
    pClew: mizzenClew,
    belly: 0.28,
    material: materials.sailLateen,
  });
  sailsGroup.add(mizzenLateenSail);

  // Portuguese Naval Pennant (Flâmula Portuguesa) at ForeTopmast peak
  const penSegs = 14;
  const pPos = [];
  const pUv = [];
  const pIdx = [];
  const penLen = 1.42;
  const penHalfH0 = 0.16;
  for (let i = 0; i <= penSegs; i++) {
    const t = i / penSegs;
    const x = foreX - 0.02 - t * penLen;
    const halfH = penHalfH0 * (1 - t * 0.84);
    const yDrop = -t * 0.06;
    const zWave = Math.sin(t * Math.PI * 2.8) * 0.075 * t;
    pPos.push(x, foreTopY - 0.16 + yDrop + halfH, zWave);
    pPos.push(x, foreTopY - 0.16 + yDrop - halfH, zWave);
    pUv.push(t, 1);
    pUv.push(t, 0);
  }
  for (let i = 0; i < penSegs; i++) {
    const a = i * 2;
    pIdx.push(a, a + 1, a + 3, a, a + 3, a + 2);
  }
  const penGeo = new THREE.BufferGeometry();
  penGeo.setAttribute('position', new THREE.Float32BufferAttribute(pPos, 3));
  penGeo.setAttribute('uv', new THREE.Float32BufferAttribute(pUv, 2));
  penGeo.setIndex(pIdx);
  penGeo.computeVertexNormals();
  const portuguesePennant = new THREE.Mesh(penGeo, materials.pennantFlag);
  portuguesePennant.name = 'PortuguesePennant';
  sailsGroup.add(portuguesePennant);

  // Slender crimson streamer at MainMast peak
  const sPos = [];
  const sIdx = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const x = mainTop.x - 0.02 - t * 0.82;
    const halfH = 0.08 * (1 - t * 0.88);
    const zWave = Math.sin(t * Math.PI * 2.4) * 0.05 * t;
    sPos.push(x, mainTop.y - 0.12 + halfH, zWave);
    sPos.push(x, mainTop.y - 0.12 - halfH, zWave);
  }
  for (let i = 0; i < 8; i++) {
    const a = i * 2;
    sIdx.push(a, a + 1, a + 3, a, a + 3, a + 2);
  }
  const streamerGeo = new THREE.BufferGeometry();
  streamerGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
  streamerGeo.setIndex(sIdx);
  streamerGeo.computeVertexNormals();
  const mainStreamer = new THREE.Mesh(streamerGeo, materials.pennantCrimson);
  mainStreamer.name = 'MainMastStreamer';
  sailsGroup.add(mainStreamer);

  // --------------------------------------------------------------------------
  // D. RIGGING (Enxárcias, Enfrechates, Estais, Amantilhos e Escotas)
  // --------------------------------------------------------------------------
  function addShroudFan(mastName, topPos, baseX, baseY, baseZAbs, spreadX, count, ratlineCount) {
    const group = new THREE.Group();
    group.name = `${mastName}Shrouds`;

    for (const side of [-1, 1]) {
      const topPts = [];
      const botPts = [];
      for (let i = 0; i < count; i++) {
        const frac = count > 1 ? i / (count - 1) - 0.5 : 0;
        const pTop = new THREE.Vector3(topPos.x + frac * 0.08, topPos.y, side * 0.16);
        const pBot = new THREE.Vector3(baseX + frac * spreadX, baseY, side * baseZAbs);
        topPts.push(pTop);
        botPts.push(pBot);
        addRope(group, pTop, pBot, 0.009, materials.rope);
      }

      for (let r = 1; r <= ratlineCount; r++) {
        const v = r / (ratlineCount + 1);
        for (let i = 0; i < count - 1; i++) {
          const pA = new THREE.Vector3().lerpVectors(botPts[i], topPts[i], v);
          const pB = new THREE.Vector3().lerpVectors(botPts[i + 1], topPts[i + 1], v);
          addRope(group, pA, pB, 0.0045, materials.rope);
        }
      }
    }

    riggingGroup.add(group);
  }

  addShroudFan('Fore', new THREE.Vector3(foreX, foreLowerTopY - 0.05, 0), 1.54, 0.68, 0.88, 0.60, 4, 8);
  addShroudFan('Main', new THREE.Vector3(-0.40, 3.45, 0), -0.44, 0.58, 0.98, 0.54, 3, 6);
  addShroudFan('Mizzen', new THREE.Vector3(-2.34, 2.86, 0), -2.26, 0.96, 0.72, 0.34, 2, 4);

  // Fore topmast shrouds
  for (const side of [-1, 1]) {
    for (const dx of [-0.10, 0.10]) {
      addRope(
        riggingGroup,
        new THREE.Vector3(foreX + dx, foreTopY - 0.35, side * 0.03),
        new THREE.Vector3(foreX + dx * 1.3, foreLowerTopY + 0.08, side * 0.28),
        0.0065,
        materials.rope
      );
    }
  }

  // Stays (Estais) & Backstays
  const stays = [
    // Forestay -> short bowsprit mid
    [new THREE.Vector3(foreX, foreLowerTopY - 0.08, 0), new THREE.Vector3(3.74, 1.18, 0), 0.013],
    // Fore topmast stay -> bowsprit tip
    [new THREE.Vector3(foreX, foreTopY - 0.18, 0), bowspritTip, 0.008],
    // Bowsprit bobstay -> stempost
    [new THREE.Vector3(4.02, 1.32, 0), new THREE.Vector3(3.35, 0.32, 0), 0.010],
    // Mainstay -> lower foremast
    [new THREE.Vector3(-0.40, 3.55, 0), new THREE.Vector3(foreX, 1.24, 0), 0.012],
    // Mizzen stay -> lower mainmast
    [new THREE.Vector3(-2.34, 2.94, 0), new THREE.Vector3(-0.32, 1.18, 0), 0.009],
    // Fore topmast backstays
    [new THREE.Vector3(foreX, foreTopY - 0.30, 0), new THREE.Vector3(0.45, 0.52, 0.88), 0.007],
    [new THREE.Vector3(foreX, foreTopY - 0.30, 0), new THREE.Vector3(0.45, 0.52, -0.88), 0.007],
  ];
  for (const [p1, p2, r] of stays) {
    addRope(riggingGroup, p1, p2, r, materials.rope, 'Stay');
  }

  // Yard Lifts (Amantilhos) & Fore Sail Sheets
  for (const side of [-1, 1]) {
    addRope(
      riggingGroup,
      new THREE.Vector3(foreX, foreLowerTopY + 0.14, side * 0.04),
      new THREE.Vector3(foreYardX, foreYardY, side * foreYardHalfW * 0.94),
      0.007,
      materials.rope
    );
    addRope(
      riggingGroup,
      new THREE.Vector3(foreX, foreTopY - 0.12, side * 0.03),
      new THREE.Vector3(foreTopYardX, foreTopYardY, side * foreTopYardHalfW * 0.92),
      0.006,
      materials.rope
    );
    addRope(
      riggingGroup,
      new THREE.Vector3(foreYardX + 0.03, foreYardY - 1.92, side * 1.48),
      new THREE.Vector3(0.42, 0.52, side * 0.88),
      0.007,
      materials.rope
    );
  }

  // Lateen Yard Halyards / Vangs & Sheets
  addRope(riggingGroup, mainTop, new THREE.Vector3(-0.48, 3.12, 0.11), 0.010, materials.rope);
  addRope(riggingGroup, mainClew, new THREE.Vector3(-1.66, 0.96, 0.68), 0.007, materials.rope);
  addRope(riggingGroup, mizzenTop, new THREE.Vector3(-2.38, 2.66, 0.10), 0.008, materials.rope);
  addRope(riggingGroup, mizzenClew, new THREE.Vector3(-3.16, 1.08, 0.44), 0.007, materials.rope);

  // --------------------------------------------------------------------------
  // E. NORMALIZE SCALE (L = 7.800 units, X/Z centered at 0, waterline y = 0)
  // --------------------------------------------------------------------------
  root.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(root);
  const rawSize = new THREE.Vector3();
  const rawCenter = new THREE.Vector3();
  rawBox.getSize(rawSize);
  rawBox.getCenter(rawCenter);

  const TARGET_LENGTH = 7.8;
  const normScale = TARGET_LENGTH / rawSize.x;
  const shiftX = -rawCenter.x;
  const shiftZ = -rawCenter.z;

  for (const subGroup of [hullGroup, mastsGroup, sailsGroup, riggingGroup]) {
    subGroup.scale.setScalar(normScale);
    subGroup.position.set(shiftX * normScale, 0, shiftZ * normScale);
  }

  root.updateMatrixWorld(true);
  return root;
}

// ============================================================================
// 7. Export GLB & Print Diagnostics
// ============================================================================

async function main() {
  const berrio = buildCaravelaBerrio();

  const finalBox = new THREE.Box3().setFromObject(berrio);
  const finalSize = new THREE.Vector3();
  const finalCenter = new THREE.Vector3();
  finalBox.getSize(finalSize);
  finalBox.getCenter(finalCenter);

  let meshCount = 0;
  let triangleCount = 0;
  const groupSummary = {};
  for (const child of berrio.children) {
    let count = 0;
    child.traverse((obj) => {
      if (obj.isMesh) {
        count++;
        meshCount++;
        const geo = obj.geometry;
        triangleCount += geo.index ? geo.index.count / 3 : geo.attributes.position.count / 3;
      }
    });
    groupSummary[child.name] = count;
  }

  const exporter = new GLTFExporter();
  const glbBuffer = await exporter.parseAsync(berrio, { binary: true });

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, Buffer.from(glbBuffer));

  const bytes = fs.statSync(OUTPUT_PATH).size;
  console.log('✅ Generated Caravela Redonda (Bérrio) GLB:', OUTPUT_PATH);
  console.log(`   File size     : ${(bytes / 1024).toFixed(1)} KB (${bytes} bytes)`);
  console.log(`   Total meshes  : ${meshCount} (${Math.round(triangleCount)} triangles)`);
  console.log(`   Sub-groups    :`, groupSummary);
  console.log(
    `   Dimensions    : L=${finalSize.x.toFixed(3)} x H=${finalSize.y.toFixed(3)} x W=${finalSize.z.toFixed(3)}`
  );
  console.log(
    `   Bounds Y      : min=${finalBox.min.y.toFixed(3)}, max=${finalBox.max.y.toFixed(3)} (waterline y = 0)`
  );
  console.log(
    `   Center X/Z    : x=${finalCenter.x.toFixed(4)}, z=${finalCenter.z.toFixed(4)}`
  );
}

main().catch((err) => {
  console.error('❌ Failed to generate berrio.glb:', err);
  process.exit(1);
});
