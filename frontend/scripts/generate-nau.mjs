/**
 * Procedural 3D Portuguese Nau (Carrack) Generator — inspired by Vasco da Gama's "São Gabriel" (1497)
 *
 * Generates a complete GLB binary model at:
 *   frontend/public/models/nau.glb
 *
 * Semantic scene hierarchy:
 *   NauSaoGabriel
 *   ├── Hull     (lofted carrack hull, wales, decks, forecastle, multi-tier sterncastle & balcony, rudder, bowsprit, anchors, balustrades)
 *   ├── Masts    (main mast, fore mast, mizzen mast, crow's nests, yards, spritsail yard)
 *   ├── Sails    (billowing square sails & lateen sail with Order of Christ crosses, spritsail, Portuguese royal flag & pennant)
 *   └── Rigging  (shrouds, ratlines, stays, backstays, yard lifts, sheets)
 *
 * Coordinate convention:
 *   +X = Bow (Proa), -X = Stern (Popa), +Y = Up (Waterline at y = 0), +Z = Starboard, -Z = Port
 *   Total length normalized to 10.0 units.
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
const OUTPUT_PATH = path.join(FRONTEND_ROOT, 'public', 'models', 'nau.glb');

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
    raw[rowStart] = 0; // filter type 0 (None)
    raw.set(rgba.subarray(y * width * 4, (y + 1) * width * 4), rowStart + 1);
  }

  const compressed = zlib.deflateSync(raw, { level: 6 });

  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, width, false);
  ihdrView.setUint32(4, height, false);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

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
    return new Blob([pngBytes], { type: 'image/png' || type });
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
// 2. Deterministic Noise & Procedural CanvasTexture Generators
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

/**
 * Dark seasoned oak planks for the Nau hull & upperworks.
 */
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

      // Rich dark Portuguese oak (#381f10 to #5c361d)
      let r = 56 + v * 38 + pInfo.tone;
      let g = 31 + v * 24 + pInfo.tone * 0.65;
      let b = 17 + v * 14 + pInfo.tone * 0.4;

      // Subtle iron treenails near butt joints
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

/**
 * Weathered lighter oak/pine planking for the decks.
 */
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

/**
 * Very dark tarred oak for keel, wales, trim, balustrades, and castle ribs.
 */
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

/**
 * Oiled pine spar wood for masts, yards, and bowsprit.
 */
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

/**
 * Signed distance to the traditional Portuguese Order of Christ Cross (Cruz da Ordem de Cristo):
 *   - Outer cross: flared Cross Pattée in deep crimson (#9e1515)
 *   - Inner cross: crisp Greek cross in natural off-white (#f5eee0)
 */
function sampleOrderOfChristCross(u, v) {
  const ax = Math.abs(u);
  const ay = Math.abs(v);

  // Outer crimson flared cross
  const armLen = 0.45;
  const baseHalfW = 0.072;
  const flareSlope = 0.20;

  const inVertOuter = ay <= armLen && ax <= baseHalfW + flareSlope * ay * ay * 2.2;
  const inHorizOuter = ax <= armLen && ay <= baseHalfW + flareSlope * ax * ax * 2.2;
  const inOuter = inVertOuter || inHorizOuter;

  // Inner white Greek cross
  const innerLen = 0.37;
  const innerHalfW = 0.030;
  const inInner = (ay <= innerLen && ax <= innerHalfW) || (ax <= innerLen && ay <= innerHalfW);

  if (inInner) return 2; // inner white
  if (inOuter) return 1; // outer crimson
  return 0; // transparent / linen
}

/**
 * Unbleached woven linen sail texture, optionally stamped with the red Cruz da Ordem de Cristo.
 */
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

      // Raw linen weave
      const warp = Math.sin(x * 1.15) * 0.5 + 0.5;
      const weft = Math.sin(y * 1.15) * 0.5 + 0.5;
      const weave = (warp * 0.5 + weft * 0.5 - 0.5) * 11;
      const wear = (fbm2D(nx * 6, ny * 6, 701, 3) - 0.5) * 18;

      // Vertical stitched canvas panels
      const panelPos = x % panelW;
      const seamDarken = (panelPos < 1.6 || panelPos > panelW - 1.6) ? -18 : 0;

      // Subtle weathered hem near edges
      const edgeDist = Math.min(nx, 1 - nx, ny, 1 - ny);
      const hemDarken = edgeDist < 0.03 ? -14 * (1 - edgeDist / 0.03) : 0;

      let r = 234 + weave + wear + seamDarken + hemDarken;
      let g = 219 + weave + wear + seamDarken * 0.9 + hemDarken * 0.9;
      let b = 189 + weave + wear * 0.9 + seamDarken * 0.8 + hemDarken * 0.85;

      if (withCross) {
        // 2x2 supersampled anti-aliasing for crisp cross edges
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
 * Late 15th-century Portuguese Royal Standard / Flag (Quinas on white + crimson border with golden castles).
 */
function createPortugueseFlagTexture(width = 512, height = 256) {
  const canvas = new SoftwareCanvas(width, height);
  const px = canvas._pixels;

  const quinaCenters = [
    [0.5, 0.5],
    [0.5, 0.29],
    [0.5, 0.71],
    [0.37, 0.5],
    [0.63, 0.5],
  ];

  const castleCenters = [
    [0.10, 0.14], [0.50, 0.12], [0.90, 0.14],
    [0.10, 0.86], [0.50, 0.88], [0.90, 0.86],
    [0.10, 0.50], [0.90, 0.50],
  ];

  for (let y = 0; y < height; y++) {
    const ny = y / height;
    for (let x = 0; x < width; x++) {
      const nx = x / width;
      const idx = (y * width + x) * 4;
      const weave = (Math.sin(x * 1.1) * Math.sin(y * 1.1)) * 6;

      // Crimson outer border
      const inBorder = nx < 0.20 || nx > 0.80 || ny < 0.20 || ny > 0.80;

      let r = 243 + weave;
      let g = 235 + weave;
      let b = 216 + weave;

      if (inBorder) {
        r = 160 + weave * 0.6;
        g = 22 + weave * 0.3;
        b = 22 + weave * 0.3;

        // Golden crenelated castles inside border
        for (const [cx, cy] of castleCenters) {
          const dx = Math.abs(nx - cx);
          const dy = ny - cy;
          const inBody = dx < 0.032 && dy > -0.045 && dy < 0.055;
          const inTurret = (dx > 0.015 && dx < 0.032 || dx < 0.008) && dy >= -0.068 && dy <= -0.045;
          if (inBody || inTurret) {
            r = 220 + weave * 0.5;
            g = 168 + weave * 0.5;
            b = 42 + weave * 0.3;
            break;
          }
        }
      } else {
        // Five royal-blue Quinas shields in a cross
        for (const [qx, qy] of quinaCenters) {
          const dx = Math.abs(nx - qx) * 1.45;
          const dy = ny - qy;
          const inShield =
            (dy >= -0.075 && dy <= 0.025 && dx <= 0.048) ||
            (dy > 0.025 && dy <= 0.085 && dx <= 0.048 * (1 - (dy - 0.025) / 0.065));

          if (inShield) {
            r = 20 + weave * 0.4;
            g = 62 + weave * 0.4;
            b = 132 + weave * 0.5;

            // Five white bezants inside each shield
            const bezants = [
              [0, 0],
              [-0.016, -0.032],
              [0.016, -0.032],
              [-0.016, 0.032],
              [0.016, 0.032],
            ];
            for (const [bx, by] of bezants) {
              const dist = Math.hypot((nx - qx) * 1.45 - bx, dy - by);
              if (dist < 0.009) {
                r = 245;
                g = 240;
                b = 228;
                break;
              }
            }
            break;
          }
        }
      }

      setPixel(px, idx, r, g, b);
    }
  }

  return makeCanvasTexture(canvas, { wrap: THREE.ClampToEdgeWrapping });
}

// ============================================================================
// 3. Shared Materials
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

  const lateenSailTex = createSailTexture(512, 512, {
    withCross: true,
    crossCenterX: 0.42,
    crossCenterY: 0.56,
    crossScale: 0.36,
  });

  const flagTex = createPortugueseFlagTexture(512, 256);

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
    flag: new THREE.MeshStandardMaterial({
      name: 'Mat_PortugueseRoyalFlag',
      map: flagTex,
      roughness: 0.85,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
    pennant: new THREE.MeshStandardMaterial({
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
// 4. Hull Mathematical Profile & Parametric Loft
// ============================================================================

const HULL_X_STERN = -3.62;
const HULL_X_BOW = 3.12;

function hullX(u) {
  return THREE.MathUtils.lerp(HULL_X_STERN, HULL_X_BOW, u);
}

function hullHalfBeam(u) {
  if (u < 0.38) {
    const t = smoothstep(0, 0.38, u);
    return THREE.MathUtils.lerp(0.64, 1.38, t);
  }
  if (u < 0.62) {
    const t = (u - 0.38) / 0.24;
    return 1.38 - Math.sin(t * Math.PI * 0.5) * 0.05;
  }
  const t = Math.max(0, (u - 0.62) / 0.38);
  return Math.max(0.035, 1.33 * Math.pow(Math.max(0, 1 - Math.pow(t, 1.65)), 0.72));
}

function hullYKeel(u) {
  let y = -0.58;
  if (u > 0.78) {
    const t = smoothstep(0.78, 1.0, u);
    y += t * t * 0.44;
  }
  if (u < 0.10) {
    const t = smoothstep(0.10, 0.0, u);
    y += t * t * 0.24;
  }
  return y;
}

function hullYSheer(u) {
  // Lowest in the waist around u = 0.52, sweeping up to bow and high stern
  if (u < 0.52) {
    const t = (0.52 - u) / 0.52;
    return 0.64 + Math.pow(t, 1.6) * 0.72;
  }
  const t = (u - 0.52) / 0.48;
  return 0.64 + Math.pow(t, 1.55) * 0.44;
}

/**
 * Evaluates (x, y, z) on the starboard side of the carrack hull.
 *   u in [0, 1]: stern -> bow
 *   v in [0, 1]: keel -> gunwale sheer
 */
function evalHullPoint(u, v) {
  const x = hullX(u);
  const hb = hullHalfBeam(u);
  const yK = hullYKeel(u);
  const yS = hullYSheer(u);

  // Authentic carrack cross-section: rounded belly + inward tumblehome above v = 0.50
  let widthFactor;
  if (v <= 0.50) {
    widthFactor = Math.sin((v / 0.50) * Math.PI * 0.5);
    widthFactor = Math.pow(widthFactor, 0.74);
  } else {
    const t = (v - 0.50) / 0.50;
    const tumbleAmount = 0.22 * (1 - 0.55 * smoothstep(0.75, 1.0, u));
    widthFactor = 1.0 - tumbleAmount * (t * t);
  }

  // Stern transom stays slightly flatter across the bottom
  if (u < 0.12) {
    const sternBlend = smoothstep(0.12, 0.0, u);
    const flatShape = Math.pow(Math.min(1, v / 0.35), 0.55);
    widthFactor = THREE.MathUtils.lerp(widthFactor, flatShape * (1 - 0.18 * Math.max(0, v - 0.5)), sternBlend);
  }

  const y = THREE.MathUtils.lerp(yK, yS, Math.pow(v, 0.90));
  const z = hb * widthFactor;
  return new THREE.Vector3(x, y, z);
}

function buildLoftedHullGeometry(uSegs = 36, vSegs = 14) {
  // Full cross section j = 0 .. 2*vSegs:
  //   0..vSegs: Port gunwale -> keel (v from 1 down to 0, -z)
  //   vSegs..2*vSegs: keel -> Starboard gunwale (v from 0 up to 1, +z)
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

      // Subtle dark tarred pitch shade below the waterline (y <= 0)
      const waterlineFactor = smoothstep(-0.04, 0.10, p.y);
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
      // Outward winding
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

/**
 * Horizontal deck surface spanning the hull width across u in [uStart, uEnd].
 */
function buildDeckSurface(uStart, uEnd, heightOffset = 0, { vSample = 0.72, fixedY = null, inset = 0.03 } = {}) {
  const segs = 16;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const u = THREE.MathUtils.lerp(uStart, uEnd, i / segs);
    const p = evalHullPoint(u, vSample);
    const zMax = Math.max(0.05, p.z - inset);
    const y = fixedY !== null ? fixedY : p.y + heightOffset;

    positions.push(p.x, y, -zMax);
    positions.push(p.x, y, zMax);
    uvs.push((i / segs) * 2.0, 0);
    uvs.push((i / segs) * 2.0, 1);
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
// 5. Geometry Helpers (Ropes, Balustrades, Anchors, Billowing Sails)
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

  // Top & bottom rails
  addTubeSegment(
    group,
    pStart.clone().add(new THREE.Vector3(0, height, 0)),
    pEnd.clone().add(new THREE.Vector3(0, height, 0)),
    0.022,
    0.022,
    6,
    material
  );
  addTubeSegment(
    group,
    pStart.clone().add(new THREE.Vector3(0, 0.03, 0)),
    pEnd.clone().add(new THREE.Vector3(0, 0.03, 0)),
    0.018,
    0.018,
    6,
    material
  );

  // Turned vertical balusters
  const postGeo = new THREE.CylinderGeometry(0.015, 0.019, height, 6);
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

/**
 * Creates a billowing square/trapezoidal sail mesh hanging from a yard.
 * Facing wind from stern (-X) pushing sail belly forward (+X).
 */
function createBillowingSquareSail({
  name,
  widthTop,
  widthBottom,
  height,
  belly = 0.48,
  material,
  segW = 16,
  segH = 14,
}) {
  const geo = new THREE.PlaneGeometry(widthTop, height, segW, segH);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const origX = pos.getX(i); // [-widthTop/2, +widthTop/2]
    const origY = pos.getY(i); // [-height/2, +height/2]

    // u in [-1, 1] across width, v in [0 (top), 1 (bottom)]
    const uNorm = THREE.MathUtils.clamp(origX / (widthTop * 0.5 || 1), -1, 1);
    const vNorm = THREE.MathUtils.clamp((height * 0.5 - origY) / (height || 1), 0, 1);

    // Taper width smoothly from top to bottom
    const curHalfW = THREE.MathUtils.lerp(widthTop * 0.5, widthBottom * 0.5, vNorm);
    const z = uNorm * curHalfW;

    // Gentle arch at the bottom foot of the sail
    const footArch = Math.pow(vNorm, 2.2) * (1 - uNorm * uNorm) * 0.09;
    const y = -vNorm * height + footArch;

    // Parabolic wind belly forward along +X + light ripple
    const horizontalCurve = Math.cos(uNorm * Math.PI * 0.5);
    const verticalCurve = Math.sin(Math.pow(vNorm, 0.85) * Math.PI);
    const ripple = Math.sin(uNorm * Math.PI * 3.0) * Math.sin(vNorm * Math.PI) * 0.025;
    const x = belly * horizontalCurve * verticalCurve + ripple;

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  return mesh;
}

/**
 * Creates a triangular billowing lateen sail along a diagonal yard.
 *   pYardLow: lower-forward yard end
 *   pYardHigh: upper-aft yard peak
 *   pClew: lower-aft sail corner
 */
function createBillowingLateenSail({
  name,
  pYardLow,
  pYardHigh,
  pClew,
  bellyDir = new THREE.Vector3(0.22, 0.04, 0.97).normalize(),
  belly = 0.34,
  material,
  segs = 14,
}) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const rowOffsets = [];

  for (let i = 0; i <= segs; i++) {
    const s = i / segs; // 0 = along yard (pYardLow -> pYardHigh), 1 = pClew
    const cols = segs - i;
    rowOffsets.push(positions.length / 3);

    for (let j = 0; j <= cols; j++) {
      const t = cols > 0 ? j / cols : 0; // along yard from Low to High
      // Barycentric coordinates inside triangle (pYardLow, pYardHigh, pClew)
      const wClew = s;
      const wHigh = (1 - s) * t;
      const wLow = (1 - s) * (1 - t);

      const p = new THREE.Vector3()
        .addScaledVector(pYardLow, wLow)
        .addScaledVector(pYardHigh, wHigh)
        .addScaledVector(pClew, wClew);

      // Smooth parabolic billow inside the triangle interior
      const interior = Math.sin(Math.PI * Math.min(1, wLow * 2.2))
        * Math.sin(Math.PI * Math.min(1, wHigh * 2.2))
        * Math.sin(Math.PI * Math.min(1, wClew * 2.2));
      const inflate = Math.pow(Math.max(0, 27 * wLow * wHigh * wClew), 0.55) * 0.9 + interior * 0.15;
      p.addScaledVector(bellyDir, belly * Math.min(1.05, inflate));

      positions.push(p.x, p.y, p.z);

      // Map triangle cleanly inside [0.06..0.94] UV space so cross sits in visual center
      const uvX = wLow * 0.08 + wHigh * 0.92 + wClew * 0.36;
      const uvY = wLow * 0.14 + wHigh * 0.92 + wClew * 0.12;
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

/**
 * Builds an authentic late-15th-century wrought-iron anchor with wooden stock.
 */
function buildAnchor(materials, name = 'Anchor') {
  const anchor = new THREE.Group();
  anchor.name = name;

  // Main iron shank
  const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.72, 8), materials.iron);
  shank.position.y = -0.36;
  anchor.add(shank);

  // Top mooring ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.014, 8, 16), materials.iron);
  ring.position.y = 0.04;
  anchor.add(ring);

  // Perpendicular wooden stock (cepo de madeira)
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.62), materials.darkTimber);
  stock.position.y = -0.08;
  anchor.add(stock);

  // Curved iron arms
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.24, -0.56, 0),
    new THREE.Vector3(-0.14, -0.70, 0),
    new THREE.Vector3(0, -0.74, 0),
    new THREE.Vector3(0.14, -0.70, 0),
    new THREE.Vector3(0.24, -0.56, 0),
  ]);
  const arms = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 14, 0.022, 6, false), materials.iron);
  anchor.add(arms);

  // Triangular iron flukes
  const flukeGeo = new THREE.ConeGeometry(0.055, 0.13, 4);
  const flukeL = new THREE.Mesh(flukeGeo, materials.iron);
  flukeL.position.set(-0.25, -0.54, 0);
  flukeL.rotation.z = 0.55;
  anchor.add(flukeL);

  const flukeR = new THREE.Mesh(flukeGeo, materials.iron);
  flukeR.position.set(0.25, -0.54, 0);
  flukeR.rotation.z = -0.55;
  anchor.add(flukeR);

  return anchor;
}

/**
 * Builds a traditional round basket Crow's Nest (Cesto da Gávea).
 */
function buildCrowsNest(radiusBottom, radiusTop, height, materials, name = 'CrowsNest') {
  const group = new THREE.Group();
  group.name = name;

  // Solid wooden floor
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusBottom, radiusBottom * 0.92, 0.05, 18),
    materials.darkTimber
  );
  group.add(floor);

  // Flared basket wall
  const basketWall = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 18, 1, true),
    materials.hullWood
  );
  basketWall.position.y = height * 0.5;
  group.add(basketWall);

  // Upper wooden rim & iron hoop
  const topRim = new THREE.Mesh(
    new THREE.TorusGeometry(radiusTop, 0.026, 8, 22),
    materials.darkTimber
  );
  topRim.rotation.x = Math.PI * 0.5;
  topRim.position.y = height;
  group.add(topRim);

  const ironBand = new THREE.Mesh(
    new THREE.TorusGeometry(radiusTop * 0.94, 0.014, 6, 22),
    materials.iron
  );
  ironBand.rotation.x = Math.PI * 0.5;
  ironBand.position.y = height * 0.65;
  group.add(ironBand);

  // Radial timber trestletrees beneath
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const p1 = new THREE.Vector3(Math.cos(ang) * 0.06, -0.14, Math.sin(ang) * 0.06);
    const p2 = new THREE.Vector3(Math.cos(ang) * radiusBottom * 0.96, 0, Math.sin(ang) * radiusBottom * 0.96);
    addTubeSegment(group, p1, p2, 0.018, 0.018, 5, materials.darkTimber);
  }

  return group;
}

// ============================================================================
// 6. Main Ship Builder (Hull, Masts, Sails, Rigging)
// ============================================================================

function buildNauSaoGabriel() {
  const materials = createMaterials();
  const root = new THREE.Group();
  root.name = 'NauSaoGabriel';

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
  // A. HULL: Lofted body, keel, stempost, sternpost, wales, decks, castles
  // --------------------------------------------------------------------------
  const hullMesh = new THREE.Mesh(buildLoftedHullGeometry(36, 14), materials.hullWood);
  hullMesh.name = 'HullShell';
  hullGroup.add(hullMesh);

  // Main Waist Deck + Half-Deck (Tolda)
  const mainDeck = new THREE.Mesh(buildDeckSurface(0.24, 0.86, 0, { fixedY: 0.52 }), materials.deckWood);
  mainDeck.name = 'MainDeck';
  hullGroup.add(mainDeck);

  const halfDeck = new THREE.Mesh(buildDeckSurface(0.0, 0.36, 0, { fixedY: 1.15 }), materials.deckWood);
  halfDeck.name = 'HalfDeck';
  hullGroup.add(halfDeck);

  // Keel, Stempost (Roda de Proa) & Sternpost (Cadaste)
  const keelPts = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    keelPts.push(new THREE.Vector3(hullX(u), hullYKeel(u) - 0.05, 0));
  }
  const stemCurvePts = [
    ...keelPts,
    new THREE.Vector3(3.22, 0.16, 0),
    new THREE.Vector3(3.38, 0.65, 0),
    new THREE.Vector3(3.48, 1.12, 0),
  ];
  const keelStemMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stemCurvePts), 28, 0.068, 6, false),
    materials.darkTimber
  );
  keelStemMesh.name = 'KeelAndStempost';
  hullGroup.add(keelStemMesh);

  const sternpost = addTubeSegment(
    hullGroup,
    new THREE.Vector3(HULL_X_STERN + 0.02, -0.40, 0),
    new THREE.Vector3(HULL_X_STERN - 0.08, 1.38, 0),
    0.075,
    0.065,
    6,
    materials.darkTimber,
    'Sternpost'
  );
  void sternpost;

  // Curved Protruding Wales (Cintas) along both hull flanks
  for (const [wIdx, vVal] of [0.46, 0.64, 0.82].entries()) {
    for (const side of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= 16; i++) {
        const u = i / 16;
        const p = evalHullPoint(u, vVal);
        pts.push(new THREE.Vector3(p.x, p.y, (p.z + 0.015) * side));
      }
      const wale = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, 0.036, 5, false),
        materials.darkTimber
      );
      wale.name = `Wale_${wIdx + 1}_${side > 0 ? 'Stbd' : 'Port'}`;
      hullGroup.add(wale);
    }
  }

  // Gunwale Cap Rails along the waist and bow sheer
  for (const side of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 18; i++) {
      const u = i / 18;
      const p = evalHullPoint(u, 1.0);
      pts.push(new THREE.Vector3(p.x, p.y, p.z * side));
    }
    const cap = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.042, 6, false),
      materials.darkTimber
    );
    cap.name = `GunwaleRail_${side > 0 ? 'Stbd' : 'Port'}`;
    hullGroup.add(cap);
  }

  // Central Cargo Hatch with Grating, Capstan, Barrels & Period Cannons (Bombardas)
  const hatchGroup = new THREE.Group();
  hatchGroup.name = 'MainHatchAndDeckGear';
  const hatchFrame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.72), materials.darkTimber);
  hatchFrame.position.set(0.86, 0.56, 0);
  hatchGroup.add(hatchFrame);
  for (let gx = -0.36; gx <= 0.36; gx += 0.12) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.025, 0.62), materials.deckWood);
    slat.position.set(0.86 + gx, 0.64, 0);
    hatchGroup.add(slat);
  }
  for (let gz = -0.26; gz <= 0.26; gz += 0.13) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.025, 0.035), materials.deckWood);
    slat.position.set(0.86, 0.64, gz);
    hatchGroup.add(slat);
  }

  // Capstan (Cabrestante)
  const capstan = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.36, 10), materials.darkTimber);
  capstan.position.set(-0.68, 0.70, 0);
  hatchGroup.add(capstan);
  for (let a = 0; a < 2; a++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.58, 6), materials.mastWood);
    bar.position.set(-0.68, 0.80, 0);
    bar.rotation.z = Math.PI * 0.5;
    bar.rotation.y = a * Math.PI * 0.5;
    hatchGroup.add(bar);
  }

  // Wooden Provision Barrels on Main Deck
  const barrelGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.28, 10);
  for (const [bx, bz] of [[0.18, 0.62], [0.42, 0.66], [0.22, -0.64]]) {
    const barrel = new THREE.Mesh(barrelGeo, materials.darkTimber);
    barrel.position.set(bx, 0.66, bz);
    hatchGroup.add(barrel);
  }

  // Bronze Bombardas poking through waist bulwarks
  const cannonGeo = new THREE.CylinderGeometry(0.028, 0.042, 0.34, 8);
  for (const cx of [-0.45, 0.25, 0.95]) {
    const u = (cx - HULL_X_STERN) / (HULL_X_BOW - HULL_X_STERN);
    const pEdge = evalHullPoint(u, 0.84);
    for (const side of [-1, 1]) {
      const cannon = new THREE.Mesh(cannonGeo, materials.bronze);
      cannon.position.set(cx, pEdge.y, (pEdge.z + 0.03) * side);
      cannon.rotation.x = side * Math.PI * 0.5;
      hatchGroup.add(cannon);
    }
  }
  hullGroup.add(hatchGroup);

  // --------------------------------------------------------------------------
  // B. FORECASTLE (Castelo de Proa) — Elevated triangular prow projecting forward
  // --------------------------------------------------------------------------
  const forecastle = new THREE.Group();
  forecastle.name = 'Forecastle';

  const fcAftX = 1.48;
  const fcProwX = 3.74;
  const fcHalfW = 0.88;
  const fcAftY = 1.08;
  const fcProwY = 1.46;

  // Triangular overhanging forecastle deck
  const fcDeckGeo = new THREE.BufferGeometry();
  fcDeckGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [
        fcAftX, fcAftY, -fcHalfW,
        fcAftX, fcAftY, fcHalfW,
        fcProwX, fcProwY, 0.06,
        fcProwX, fcProwY, -0.06,
      ],
      3
    )
  );
  fcDeckGeo.setAttribute(
    'uv',
    new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 0.54, 1, 0.46], 2)
  );
  fcDeckGeo.setIndex([0, 1, 2, 0, 2, 3]);
  fcDeckGeo.computeVertexNormals();
  const fcDeck = new THREE.Mesh(fcDeckGeo, materials.deckWood);
  fcDeck.name = 'ForecastleDeck';
  forecastle.add(fcDeck);

  // Forecastle side bulwark panels + timber ribs
  for (const side of [-1, 1]) {
    const wallH = 0.38;
    const wallGeo = new THREE.BufferGeometry();
    wallGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [
          fcAftX, fcAftY - 0.14, fcHalfW * side,
          fcProwX, fcProwY - 0.12, 0.06 * side,
          fcProwX, fcProwY + wallH, 0.05 * side,
          fcAftX, fcAftY + wallH, (fcHalfW - 0.05) * side,
        ],
        3
      )
    );
    wallGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    wallGeo.setIndex(side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]);
    wallGeo.computeVertexNormals();
    forecastle.add(new THREE.Mesh(wallGeo, materials.hullWood));

    // Top wooden rail & diagonal support knee under overhanging prow
    addTubeSegment(
      forecastle,
      new THREE.Vector3(fcAftX, fcAftY + wallH, (fcHalfW - 0.05) * side),
      new THREE.Vector3(fcProwX, fcProwY + wallH, 0.05 * side),
      0.032,
      0.028,
      6,
      materials.darkTimber
    );
    addTubeSegment(
      forecastle,
      new THREE.Vector3(2.55, 0.68, 0.48 * side),
      new THREE.Vector3(fcProwX - 0.12, fcProwY - 0.06, 0.06 * side),
      0.045,
      0.035,
      6,
      materials.darkTimber
    );
  }

  // Forecastle aft balustrade overlooking the waist
  addBalustradeRun(
    forecastle,
    new THREE.Vector3(fcAftX, fcAftY, -fcHalfW + 0.06),
    new THREE.Vector3(fcAftX, fcAftY, fcHalfW - 0.06),
    0.34,
    materials.darkTimber,
    { name: 'ForecastleAftBalustrade' }
  );

  hullGroup.add(forecastle);

  // --------------------------------------------------------------------------
  // C. STERNCASTLE (Castelo de Popa) — Multi-tiered castle, cabins, Varanda & Lantern
  // --------------------------------------------------------------------------
  const sterncastle = new THREE.Group();
  sterncastle.name = 'Sterncastle';

  // Helper to add a flared/tumblehome timber cabin tier
  function addCastleTier(name, xFront, xBack, yBotFront, yBotBack, yTopFront, yTopBack, wFrontBot, wBackBot, wFrontTop, wBackTop) {
    const tier = new THREE.Group();
    tier.name = name;

    for (const side of [-1, 1]) {
      const wallGeo = new THREE.BufferGeometry();
      wallGeo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(
          [
            xBack, yBotBack, wBackBot * side,
            xFront, yBotFront, wFrontBot * side,
            xFront, yTopFront, wFrontTop * side,
            xBack, yTopBack, wBackTop * side,
          ],
          3
        )
      );
      wallGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
      wallGeo.setIndex(side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]);
      wallGeo.computeVertexNormals();
      tier.add(new THREE.Mesh(wallGeo, materials.hullWood));

      // Vertical timber ribs along the castle flank
      for (let k = 0; k <= 3; k++) {
        const t = k / 3;
        const rx = THREE.MathUtils.lerp(xBack, xFront, t);
        const ryB = THREE.MathUtils.lerp(yBotBack, yBotFront, t);
        const ryT = THREE.MathUtils.lerp(yTopBack, yTopFront, t);
        const rzB = THREE.MathUtils.lerp(wBackBot, wFrontBot, t) * side;
        const rzT = THREE.MathUtils.lerp(wBackTop, wFrontTop, t) * side;
        addTubeSegment(
          tier,
          new THREE.Vector3(rx, ryB, rzB),
          new THREE.Vector3(rx, ryT, rzT),
          0.025,
          0.022,
          5,
          materials.darkTimber
        );
      }

      // Upper trim rail
      addTubeSegment(
        tier,
        new THREE.Vector3(xBack, yTopBack, wBackTop * side),
        new THREE.Vector3(xFront, yTopFront, wFrontTop * side),
        0.032,
        0.032,
        6,
        materials.darkTimber
      );
    }

    // Aft transom wall closing the tier
    const aftGeo = new THREE.BufferGeometry();
    aftGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [
          xBack, yBotBack, -wBackBot,
          xBack, yBotBack, wBackBot,
          xBack, yTopBack, wBackTop,
          xBack, yTopBack, -wBackTop,
        ],
        3
      )
    );
    aftGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    aftGeo.setIndex([0, 2, 1, 0, 3, 2]);
    aftGeo.computeVertexNormals();
    tier.add(new THREE.Mesh(aftGeo, materials.hullWood));

    // Front bulkhead closing the cabin face (below deck level)
    const frontGeo = new THREE.BufferGeometry();
    frontGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [
          xFront, yBotFront, -wFrontBot,
          xFront, yBotFront, wFrontBot,
          xFront, yTopFront, wFrontTop,
          xFront, yTopFront, -wFrontTop,
        ],
        3
      )
    );
    frontGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    frontGeo.setIndex([0, 1, 2, 0, 2, 3]);
    frontGeo.computeVertexNormals();
    tier.add(new THREE.Mesh(frontGeo, materials.hullWood));

    // Upper deck roof of this tier
    const roofGeo = new THREE.BufferGeometry();
    roofGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [
          xBack, yTopBack - 0.02, -wBackTop,
          xBack, yTopBack - 0.02, wBackTop,
          xFront, yTopFront - 0.02, wFrontTop,
          xFront, yTopFront - 0.02, -wFrontTop,
        ],
        3
      )
    );
    roofGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 1, 1, 0], 2));
    roofGeo.setIndex([0, 1, 2, 0, 2, 3]);
    roofGeo.computeVertexNormals();
    tier.add(new THREE.Mesh(roofGeo, materials.deckWood));

    sterncastle.add(tier);
  }

  // Tier 1: Lower Sterncastle / Half-deck walls & Quarterdeck floor (y ~ 1.15 -> 1.72)
  addCastleTier(
    'SternTier1',
    -1.95, -3.72,
    1.05, 1.24,
    1.62, 1.78,
    1.08, 0.68,
    0.94, 0.62
  );

  // Tier 2: Upper Poop Castle / Toldilha (y ~ 1.72 -> 2.30)
  addCastleTier(
    'SternTier2_Poop',
    -2.68, -3.86,
    1.68, 1.78,
    2.14, 2.30,
    0.84, 0.62,
    0.72, 0.54
  );

  // Balustrades around Half-Deck break, Quarterdeck & Poop Castle
  addBalustradeRun(
    sterncastle,
    new THREE.Vector3(-1.22, 1.15, -1.04),
    new THREE.Vector3(-1.22, 1.15, 1.04),
    0.34,
    materials.darkTimber,
    { name: 'HalfDeckBalustrade' }
  );
  addBalustradeRun(
    sterncastle,
    new THREE.Vector3(-1.97, 1.62, -0.92),
    new THREE.Vector3(-1.97, 1.62, 0.92),
    0.32,
    materials.darkTimber,
    { name: 'QuarterDeckBalustrade' }
  );
  addBalustradeRun(
    sterncastle,
    new THREE.Vector3(-2.70, 2.14, -0.70),
    new THREE.Vector3(-2.70, 2.14, 0.70),
    0.30,
    materials.darkTimber,
    { name: 'PoopFrontBalustrade' }
  );
  for (const side of [-1, 1]) {
    addBalustradeRun(
      sterncastle,
      new THREE.Vector3(-2.70, 2.14, 0.70 * side),
      new THREE.Vector3(-3.84, 2.30, 0.52 * side),
      0.30,
      materials.darkTimber,
      { name: `PoopSideBalustrade_${side > 0 ? 'Stbd' : 'Port'}` }
    );
  }
  addBalustradeRun(
    sterncastle,
    new THREE.Vector3(-3.84, 2.30, -0.52),
    new THREE.Vector3(-3.84, 2.30, 0.52),
    0.30,
    materials.darkTimber,
    { name: 'PoopAftBalustrade' }
  );

  // Captain's Cabin Windows on Upper Transom
  for (const wz of [-0.26, 0, 0.26]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.16), materials.darkTimber);
    frame.position.set(-3.87, 1.98, wz);
    sterncastle.add(frame);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.11), materials.lanternGlass);
    glass.position.set(-3.88, 1.98, wz);
    sterncastle.add(glass);
  }

  // Overhanging Stern Balcony (Varanda de Popa)
  const balcony = new THREE.Group();
  balcony.name = 'SternBalcony';

  const balFloor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 1.24), materials.darkTimber);
  balFloor.position.set(-3.98, 1.46, 0);
  balcony.add(balFloor);

  // Carved underside brackets supporting the balcony
  for (const bz of [-0.46, -0.16, 0.16, 0.46]) {
    addTubeSegment(
      balcony,
      new THREE.Vector3(-3.66, 1.12, bz),
      new THREE.Vector3(-4.18, 1.44, bz),
      0.032,
      0.022,
      5,
      materials.darkTimber
    );
  }

  // Balcony balustrades (aft + sides)
  addBalustradeRun(
    balcony,
    new THREE.Vector3(-4.19, 1.49, -0.58),
    new THREE.Vector3(-4.19, 1.49, 0.58),
    0.32,
    materials.darkTimber,
    { name: 'BalconyAftRail' }
  );
  for (const side of [-1, 1]) {
    addBalustradeRun(
      balcony,
      new THREE.Vector3(-3.76, 1.49, 0.58 * side),
      new THREE.Vector3(-4.19, 1.49, 0.58 * side),
      0.32,
      materials.darkTimber,
      { name: `BalconySideRail_${side > 0 ? 'Stbd' : 'Port'}` }
    );
  }
  sterncastle.add(balcony);

  // Stern Lantern (Farol de Popa) at the poop peak
  const lanternGroup = new THREE.Group();
  lanternGroup.name = 'SternLantern';
  addTubeSegment(
    lanternGroup,
    new THREE.Vector3(-3.84, 2.32, 0),
    new THREE.Vector3(-4.08, 2.52, 0),
    0.02,
    0.016,
    6,
    materials.iron
  );
  const lanternBody = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 0.18, 6), materials.lanternGlass);
  lanternBody.position.set(-4.10, 2.63, 0);
  lanternGroup.add(lanternBody);
  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.11, 6), materials.bronze);
  lanternCap.position.set(-4.10, 2.77, 0);
  lanternGroup.add(lanternCap);
  sterncastle.add(lanternGroup);

  hullGroup.add(sterncastle);

  // Waist Balustrades along both sides of the main deck
  for (const side of [-1, 1]) {
    const pA = evalHullPoint(0.37, 1.0);
    const pB = evalHullPoint(0.75, 1.0);
    addBalustradeRun(
      hullGroup,
      new THREE.Vector3(pA.x, pA.y, (pA.z - 0.02) * side),
      new THREE.Vector3(pB.x, pB.y, (pB.z - 0.02) * side),
      0.22,
      materials.darkTimber,
      { spacing: 0.18, name: `WaistBalustrade_${side > 0 ? 'Stbd' : 'Port'}` }
    );
  }

  // Shroud Channels (Mesas de Enxárcia) projecting outboard for rigging anchors
  const channelSpecs = [
    { name: 'MainChannel', x: -0.18, y: 0.72, len: 1.08, w: 0.24, u: 0.51 },
    { name: 'ForeChannel', x: 2.08, y: 1.12, len: 0.72, w: 0.20, u: 0.84 },
    { name: 'MizzenChannel', x: -2.48, y: 1.46, len: 0.54, w: 0.16, u: 0.17 },
  ];
  for (const ch of channelSpecs) {
    const pHull = evalHullPoint(ch.u, 0.90);
    for (const side of [-1, 1]) {
      const board = new THREE.Mesh(new THREE.BoxGeometry(ch.len, 0.055, ch.w), materials.darkTimber);
      board.name = `${ch.name}_${side > 0 ? 'Stbd' : 'Port'}`;
      board.position.set(ch.x, ch.y, (pHull.z + ch.w * 0.45) * side);
      hullGroup.add(board);
    }
  }

  // --------------------------------------------------------------------------
  // D. RUDDER (Leme), BOWSPRIT (Gurupés) & ANCHORS (Âncoras)
  // --------------------------------------------------------------------------
  const rudderGroup = new THREE.Group();
  rudderGroup.name = 'Rudder';

  const rudderGeo = new THREE.BufferGeometry();
  const rw = 0.045;
  // Tapered rudder blade behind sternpost
  const rVerts = new Float32Array([
    -3.65, -0.48, -rw,  -4.08, -0.44, -rw,  -3.98, 1.06, -rw,  -3.68, 1.08, -rw,
    -3.65, -0.48,  rw,  -4.08, -0.44,  rw,  -3.98, 1.06,  rw,  -3.68, 1.08,  rw,
  ]);
  const rIdx = [
    0, 2, 1, 0, 3, 2, // port
    4, 5, 6, 4, 6, 7, // starboard
    1, 2, 6, 1, 6, 5, // trailing edge
    0, 4, 7, 0, 7, 3, // leading edge
    0, 1, 5, 0, 5, 4, // bottom
    3, 7, 6, 3, 6, 2, // top
  ];
  rudderGeo.setAttribute('position', new THREE.BufferAttribute(rVerts, 3));
  rudderGeo.setIndex(rIdx);
  rudderGeo.computeVertexNormals();
  rudderGroup.add(new THREE.Mesh(rudderGeo, materials.darkTimber));

  // Wrought-iron pintle straps across rudder
  for (const ry of [-0.25, 0.15, 0.55, 0.92]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.032, rw * 2.2), materials.iron);
    strap.position.set(-3.82, ry, 0);
    rudderGroup.add(strap);
  }
  hullGroup.add(rudderGroup);

  // Bowsprit (Gurupés) inclined at ~27 deg
  const bowspritRoot = new THREE.Vector3(2.35, 1.26, 0);
  const bowspritTip = new THREE.Vector3(5.05, 2.66, 0);
  addTubeSegment(
    hullGroup,
    bowspritRoot,
    bowspritTip,
    0.095,
    0.045,
    10,
    materials.mastWood,
    'Bowsprit'
  );
  // Gammoning iron/rope bands on bowsprit
  for (const t of [0.28, 0.42, 0.62]) {
    const p = new THREE.Vector3().lerpVectors(bowspritRoot, bowspritTip, t);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.085 - t * 0.025, 0.014, 6, 14), materials.rope);
    band.position.copy(p);
    band.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3().subVectors(bowspritTip, bowspritRoot).normalize()
    );
    hullGroup.add(band);
  }

  // Catheads (Turcos) & Anchors (Âncoras) on starboard and port bows
  for (const side of [-1, 1]) {
    const catStart = new THREE.Vector3(2.65, 1.18, 0.44 * side);
    const catEnd = new THREE.Vector3(2.88, 1.24, 0.72 * side);
    addTubeSegment(hullGroup, catStart, catEnd, 0.036, 0.032, 6, materials.darkTimber, `Cathead_${side > 0 ? 'Stbd' : 'Port'}`);

    const anchor = buildAnchor(materials, `Anchor_${side > 0 ? 'Stbd' : 'Port'}`);
    anchor.position.set(2.88, 1.14, 0.72 * side);
    anchor.rotation.y = side > 0 ? 0.25 : Math.PI - 0.25;
    hullGroup.add(anchor);
  }

  // --------------------------------------------------------------------------
  // E. MASTS (Mastro Grande, Traquete, Mezena, Vergas, Cestos da Gávea)
  // --------------------------------------------------------------------------
  // 1. Main Mast (Mastro Grande)
  const mainMastGroup = new THREE.Group();
  mainMastGroup.name = 'MainMast';
  const mainX = 0.05;
  const mainLowerTopY = 4.22;
  const mainTopY = 6.26;

  addTubeSegment(
    mainMastGroup,
    new THREE.Vector3(mainX, 0.48, 0),
    new THREE.Vector3(mainX, mainLowerTopY, 0),
    0.135,
    0.095,
    12,
    materials.mastWood,
    'MainLowerMast'
  );
  // Rope woolding bands around Main Mast
  for (const wy of [1.4, 2.1, 2.8, 3.5]) {
    const woold = new THREE.Mesh(new THREE.TorusGeometry(0.12 - (wy / 4.2) * 0.02, 0.014, 6, 14), materials.rope);
    woold.rotation.x = Math.PI * 0.5;
    woold.position.set(mainX, wy, 0);
    mainMastGroup.add(woold);
  }

  const mainCrowsNest = buildCrowsNest(0.32, 0.44, 0.40, materials, 'MainCrowsNest');
  mainCrowsNest.position.set(mainX, mainLowerTopY - 0.06, 0);
  mainMastGroup.add(mainCrowsNest);

  addTubeSegment(
    mainMastGroup,
    new THREE.Vector3(mainX, mainLowerTopY - 0.05, 0),
    new THREE.Vector3(mainX, mainTopY, 0),
    0.075,
    0.036,
    10,
    materials.mastWood,
    'MainTopmast'
  );
  const mainFinial = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), materials.bronze);
  mainFinial.position.set(mainX, mainTopY + 0.03, 0);
  mainMastGroup.add(mainFinial);

  // Main Yard (Verga Grande) & Main Topsail Yard (Verga da Gávea)
  const mainYardY = 3.74;
  const mainYardX = mainX + 0.14;
  const mainYardHalfW = 2.08;
  addTubeSegment(
    mainMastGroup,
    new THREE.Vector3(mainYardX, mainYardY, -mainYardHalfW),
    new THREE.Vector3(mainYardX, mainYardY, mainYardHalfW),
    0.042,
    0.042,
    8,
    materials.mastWood,
    'MainYard'
  );

  const mainTopYardY = 5.66;
  const mainTopYardX = mainX + 0.10;
  const mainTopYardHalfW = 1.20;
  addTubeSegment(
    mainMastGroup,
    new THREE.Vector3(mainTopYardX, mainTopYardY, -mainTopYardHalfW),
    new THREE.Vector3(mainTopYardX, mainTopYardY, mainTopYardHalfW),
    0.028,
    0.028,
    8,
    materials.mastWood,
    'MainTopsailYard'
  );
  mastsGroup.add(mainMastGroup);

  // 2. Fore Mast (Mastro do Traquete)
  const foreMastGroup = new THREE.Group();
  foreMastGroup.name = 'ForeMast';
  const foreX = 2.28;
  const foreLowerTopY = 3.68;
  const foreTopY = 4.78;

  addTubeSegment(
    foreMastGroup,
    new THREE.Vector3(foreX, 1.18, 0),
    new THREE.Vector3(foreX, foreLowerTopY, 0),
    0.105,
    0.072,
    10,
    materials.mastWood,
    'ForeLowerMast'
  );
  const foreCrowsNest = buildCrowsNest(0.24, 0.34, 0.32, materials, 'ForeCrowsNest');
  foreCrowsNest.position.set(foreX, foreLowerTopY - 0.05, 0);
  foreMastGroup.add(foreCrowsNest);

  addTubeSegment(
    foreMastGroup,
    new THREE.Vector3(foreX, foreLowerTopY - 0.04, 0),
    new THREE.Vector3(foreX, foreTopY, 0),
    0.055,
    0.028,
    8,
    materials.mastWood,
    'ForeTopmast'
  );
  const foreFinial = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), materials.bronze);
  foreFinial.position.set(foreX, foreTopY + 0.02, 0);
  foreMastGroup.add(foreFinial);

  const foreYardY = 3.28;
  const foreYardX = foreX + 0.12;
  const foreYardHalfW = 1.44;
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
  mastsGroup.add(foreMastGroup);

  // 3. Mizzen Mast (Mastro da Mezena) + Diagonal Lateen Yard (Verga Latina)
  const mizzenMastGroup = new THREE.Group();
  mizzenMastGroup.name = 'MizzenMast';
  const mizzenBase = new THREE.Vector3(-2.38, 1.64, 0);
  const mizzenTop = new THREE.Vector3(-2.58, 4.30, 0);

  addTubeSegment(
    mizzenMastGroup,
    mizzenBase,
    mizzenTop,
    0.082,
    0.046,
    10,
    materials.mastWood,
    'MizzenPole'
  );
  const mizzenFinial = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), materials.bronze);
  mizzenFinial.position.copy(mizzenTop).add(new THREE.Vector3(0, 0.02, 0));
  mizzenMastGroup.add(mizzenFinial);

  const mizzenYardLow = new THREE.Vector3(-1.18, 2.28, 0.10);
  const mizzenYardHigh = new THREE.Vector3(-3.96, 4.56, 0.10);
  addTubeSegment(
    mizzenMastGroup,
    mizzenYardLow,
    mizzenYardHigh,
    0.038,
    0.024,
    8,
    materials.mastWood,
    'MizzenLateenYard'
  );
  mastsGroup.add(mizzenMastGroup);

  // 4. Spritsail Yard (Verga de Cevadeira) slung beneath the bowsprit
  const spritPos = new THREE.Vector3().lerpVectors(bowspritRoot, bowspritTip, 0.64);
  const spritYardY = spritPos.y - 0.11;
  const spritYardX = spritPos.x;
  const spritYardHalfW = 0.94;
  addTubeSegment(
    mastsGroup,
    new THREE.Vector3(spritYardX, spritYardY, -spritYardHalfW),
    new THREE.Vector3(spritYardX, spritYardY, spritYardHalfW),
    0.028,
    0.028,
    8,
    materials.mastWood,
    'SpritsailYard'
  );

  // --------------------------------------------------------------------------
  // F. SAILS & FLAGS (Velas com Cruz da Ordem de Cristo e Bandeira Portuguesa)
  // --------------------------------------------------------------------------
  const mainSail = createBillowingSquareSail({
    name: 'MainSail',
    widthTop: 3.78,
    widthBottom: 3.92,
    height: 2.38,
    belly: 0.56,
    material: materials.sailSquare,
  });
  mainSail.position.set(mainYardX + 0.03, mainYardY - 0.03, 0);
  sailsGroup.add(mainSail);

  const mainTopsail = createBillowingSquareSail({
    name: 'MainTopsail',
    widthTop: 2.08,
    widthBottom: 2.74,
    height: 1.32,
    belly: 0.34,
    material: materials.sailSquare,
  });
  mainTopsail.position.set(mainTopYardX + 0.02, mainTopYardY - 0.03, 0);
  sailsGroup.add(mainTopsail);

  const foreSail = createBillowingSquareSail({
    name: 'ForeSail',
    widthTop: 2.58,
    widthBottom: 2.72,
    height: 1.66,
    belly: 0.42,
    material: materials.sailSquare,
  });
  foreSail.position.set(foreYardX + 0.03, foreYardY - 0.03, 0);
  sailsGroup.add(foreSail);

  const mizzenClew = new THREE.Vector3(-3.68, 2.28, 0.14);
  const mizzenSail = createBillowingLateenSail({
    name: 'MizzenLateenSail',
    pYardLow: mizzenYardLow,
    pYardHigh: mizzenYardHigh,
    pClew: mizzenClew,
    belly: 0.34,
    material: materials.sailLateen,
  });
  sailsGroup.add(mizzenSail);

  const spritSail = createBillowingSquareSail({
    name: 'Spritsail',
    widthTop: 1.64,
    widthBottom: 1.72,
    height: 1.08,
    belly: 0.28,
    material: materials.sailSquare,
  });
  spritSail.position.set(spritYardX + 0.02, spritYardY - 0.02, 0);
  sailsGroup.add(spritSail);

  // Portuguese Royal Flag waving at the top of the Main Mast
  const flagGeo = new THREE.PlaneGeometry(0.95, 0.48, 12, 4);
  const fPos = flagGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const fx = fPos.getX(i); // [-0.475, +0.475]
    const fy = fPos.getY(i);
    const t = (0.475 - fx) / 0.95; // 0 at mast attach (+X), 1 at trailing edge (-X)
    const waveZ = Math.sin(t * Math.PI * 2.4) * 0.08 * t;
    fPos.setXYZ(i, -t * 0.95, fy - t * 0.04, waveZ);
  }
  flagGeo.computeVertexNormals();
  const flagMesh = new THREE.Mesh(flagGeo, materials.flag);
  flagMesh.name = 'PortugueseFlag';
  flagMesh.position.set(mainX - 0.02, mainTopY - 0.28, 0);
  sailsGroup.add(flagMesh);

  // Slender Crimson Pennant at the Foremast Peak
  const penGeo = new THREE.BufferGeometry();
  const penSegs = 8;
  const pPos = [];
  const pIdx = [];
  for (let i = 0; i <= penSegs; i++) {
    const t = i / penSegs;
    const x = foreX - 0.02 - t * 0.85;
    const halfH = 0.095 * (1 - t * 0.88);
    const zWave = Math.sin(t * Math.PI * 2.2) * 0.055 * t;
    pPos.push(x, foreTopY - 0.14 + halfH, zWave);
    pPos.push(x, foreTopY - 0.14 - halfH, zWave);
  }
  for (let i = 0; i < penSegs; i++) {
    const a = i * 2;
    pIdx.push(a, a + 1, a + 3, a, a + 3, a + 2);
  }
  penGeo.setAttribute('position', new THREE.Float32BufferAttribute(pPos, 3));
  penGeo.setIndex(pIdx);
  penGeo.computeVertexNormals();
  const pennant = new THREE.Mesh(penGeo, materials.pennant);
  pennant.name = 'ForePennant';
  sailsGroup.add(pennant);

  // --------------------------------------------------------------------------
  // G. RIGGING (Enxárcias, Enfrechates, Estais, Brandais & Escotas)
  // --------------------------------------------------------------------------
  function addShroudFan(mastName, topPos, baseX, baseY, baseZAbs, spreadX, count, ratlineCount) {
    const group = new THREE.Group();
    group.name = `${mastName}Shrouds`;

    for (const side of [-1, 1]) {
      const topPts = [];
      const botPts = [];
      for (let i = 0; i < count; i++) {
        const frac = count > 1 ? i / (count - 1) - 0.5 : 0;
        const pTop = new THREE.Vector3(topPos.x + frac * 0.10, topPos.y, side * 0.22);
        const pBot = new THREE.Vector3(baseX + frac * spreadX, baseY, side * baseZAbs);
        topPts.push(pTop);
        botPts.push(pBot);
        addRope(group, pTop, pBot, 0.011, materials.rope);
      }

      // Horizontal ratlines (enfrechates)
      for (let r = 1; r <= ratlineCount; r++) {
        const v = r / (ratlineCount + 1);
        for (let i = 0; i < count - 1; i++) {
          const pA = new THREE.Vector3().lerpVectors(botPts[i], topPts[i], v);
          const pB = new THREE.Vector3().lerpVectors(botPts[i + 1], topPts[i + 1], v);
          addRope(group, pA, pB, 0.0055, materials.rope);
        }
      }
    }

    riggingGroup.add(group);
  }

  addShroudFan('Main', new THREE.Vector3(mainX, mainLowerTopY - 0.06, 0), -0.18, 0.74, 1.44, 0.96, 5, 10);
  addShroudFan('Fore', new THREE.Vector3(foreX, foreLowerTopY - 0.05, 0), 2.08, 1.14, 1.00, 0.64, 4, 7);
  addShroudFan('Mizzen', new THREE.Vector3(-2.53, 3.85, 0), -2.48, 1.48, 0.96, 0.46, 3, 5);

  // Topmast shrouds (from Main Crow's Nest edge to MainTopmast)
  for (const side of [-1, 1]) {
    for (const dx of [-0.14, 0.14]) {
      addRope(
        riggingGroup,
        new THREE.Vector3(mainX + dx, mainTopY - 0.45, side * 0.04),
        new THREE.Vector3(mainX + dx * 1.4, mainLowerTopY + 0.12, side * 0.42),
        0.008,
        materials.rope
      );
    }
  }

  // Longitudinal Stays (Estais) & Backstays
  const stays = [
    // Mainstay: main masthead -> forecastle base
    [new THREE.Vector3(mainX, mainLowerTopY - 0.10, 0), new THREE.Vector3(1.62, 1.24, 0), 0.017],
    // Main topmast stay -> fore masthead
    [new THREE.Vector3(mainX, mainTopY - 0.35, 0), new THREE.Vector3(foreX, foreLowerTopY - 0.05, 0), 0.011],
    // Forestay: fore masthead -> bowsprit mid
    [new THREE.Vector3(foreX, foreLowerTopY - 0.06, 0), new THREE.Vector3(4.12, 2.18, 0), 0.015],
    // Fore topmast stay -> bowsprit tip
    [new THREE.Vector3(foreX, foreTopY - 0.15, 0), bowspritTip, 0.009],
    // Bowsprit bobstay (cabresto): bowsprit outer -> stempost cutwater
    [new THREE.Vector3(4.45, 2.34, 0), new THREE.Vector3(3.32, 0.35, 0), 0.013],
    // Mizzen stay: mizzen masthead -> main mast lower
    [new THREE.Vector3(-2.55, 3.92, 0), new THREE.Vector3(mainX, 1.45, 0), 0.011],
    // Main backstays to quarterdeck flanks
    [new THREE.Vector3(mainX, mainTopY - 0.42, 0), new THREE.Vector3(-1.95, 1.62, 0.92), 0.009],
    [new THREE.Vector3(mainX, mainTopY - 0.42, 0), new THREE.Vector3(-1.95, 1.62, -0.92), 0.009],
  ];
  for (const [p1, p2, r] of stays) {
    addRope(riggingGroup, p1, p2, r, materials.rope, 'Stay');
  }

  // Yard Lifts (Amantilhos) supporting the yardarms
  for (const side of [-1, 1]) {
    addRope(
      riggingGroup,
      new THREE.Vector3(mainX, mainLowerTopY + 0.18, side * 0.06),
      new THREE.Vector3(mainYardX, mainYardY, side * mainYardHalfW * 0.94),
      0.008,
      materials.rope
    );
    addRope(
      riggingGroup,
      new THREE.Vector3(mainX, mainTopY - 0.14, side * 0.04),
      new THREE.Vector3(mainTopYardX, mainTopYardY, side * mainTopYardHalfW * 0.92),
      0.007,
      materials.rope
    );
    addRope(
      riggingGroup,
      new THREE.Vector3(foreX, foreLowerTopY + 0.16, side * 0.05),
      new THREE.Vector3(foreYardX, foreYardY, side * foreYardHalfW * 0.92),
      0.008,
      materials.rope
    );
    addRope(
      riggingGroup,
      bowspritTip,
      new THREE.Vector3(spritYardX, spritYardY, side * spritYardHalfW * 0.92),
      0.007,
      materials.rope
    );
  }

  // Sail Sheets (Escotas) anchoring sail lower corners toward hull/bulwarks
  for (const side of [-1, 1]) {
    addRope(
      riggingGroup,
      new THREE.Vector3(mainYardX + 0.03, mainYardY - 2.38, side * 1.94),
      new THREE.Vector3(-1.18, 1.15, side * 1.08),
      0.008,
      materials.rope
    );
    addRope(
      riggingGroup,
      new THREE.Vector3(foreYardX + 0.03, foreYardY - 1.68, side * 1.34),
      new THREE.Vector3(1.12, 0.72, side * 1.18),
      0.008,
      materials.rope
    );
    addRope(
      riggingGroup,
      new THREE.Vector3(spritYardX + 0.02, spritYardY - 1.10, side * 0.84),
      new THREE.Vector3(2.55, 1.30, side * 0.56),
      0.007,
      materials.rope
    );
  }
  // Mizzen lateen sheet to stern gallery
  addRope(riggingGroup, mizzenClew, new THREE.Vector3(-3.84, 2.30, 0.44), 0.008, materials.rope);

  // --------------------------------------------------------------------------
  // H. NORMALIZE SCALE (total length = 10.0, X/Z centered at 0, waterline y = 0)
  // --------------------------------------------------------------------------
  root.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(root);
  const rawSize = new THREE.Vector3();
  const rawCenter = new THREE.Vector3();
  rawBox.getSize(rawSize);
  rawBox.getCenter(rawCenter);

  const normScale = 10.0 / rawSize.x;
  const shiftX = -rawCenter.x;
  const shiftZ = -rawCenter.z;

  // Bake normalization into every sub-group so root stays at identity & waterline remains y = 0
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
  const nau = buildNauSaoGabriel();

  const finalBox = new THREE.Box3().setFromObject(nau);
  const finalSize = new THREE.Vector3();
  const finalCenter = new THREE.Vector3();
  finalBox.getSize(finalSize);
  finalBox.getCenter(finalCenter);

  let meshCount = 0;
  let triangleCount = 0;
  const groupSummary = {};
  for (const child of nau.children) {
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
  const glbBuffer = await exporter.parseAsync(nau, { binary: true });

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, Buffer.from(glbBuffer));

  const bytes = fs.statSync(OUTPUT_PATH).size;
  console.log('✅ Generated Nau São Gabriel GLB:', OUTPUT_PATH);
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
  console.error('❌ Failed to generate nau.glb:', err);
  process.exit(1);
});
