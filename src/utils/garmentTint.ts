export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export function parseHexRgb(hex: string): RgbColor {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return { r: 88, g: 114, b: 35 };
  }
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function clampByte(v: number): number {
  if (v <= 0) return 0;
  if (v >= 255) return 255;
  return Math.round(v);
}

export function getLuminance(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/**
 * Classifies whether a pixel belongs to the warm cream studio paper backdrop
 * (including the soft cast drop shadow around the garment perimeter) rather than
 * the crisp cool/neutral white cotton garment fabric.
 */
export function isBackdropLikePixel(
  r: number,
  g: number,
  b: number,
  bg: RgbColor,
  strictInterior = false
): boolean {
  const bgLum = Math.max(1, getLuminance(bg.r, bg.g, bg.b));
  const lum = getLuminance(r, g, b);
  const scale = lum / bgLum;

  const minScale = strictInterior ? 0.74 : 0.62;
  const maxScale = strictInterior ? 1.05 : 1.08;
  if (scale < minScale || scale > maxScale) {
    return false;
  }

  const expectedR = bg.r * scale;
  const expectedG = bg.g * scale;
  const expectedB = bg.b * scale;
  const chromaDist =
    Math.abs(r - expectedR) + Math.abs(g - expectedG) + Math.abs(b - expectedB);

  const bgWarmth = bg.r - bg.b;
  const pixelWarmth = r - b;

  if (bgWarmth >= 6) {
    if (strictInterior) {
      return (
        chromaDist <= 13 &&
        pixelWarmth >= Math.max(7.5, bgWarmth * scale * 0.64)
      );
    }
    return (
      chromaDist <= 22 &&
      pixelWarmth >= Math.max(4.5, bgWarmth * scale * 0.44)
    );
  }

  const maxChroma = strictInterior ? 10 : 16;
  return chromaDist <= maxChroma && Math.abs(lum - bgLum) <= (strictInterior ? 14 : 22);
}

/**
 * Computes a soft [0..1] garment mask separating the white cotton garment from
 * the seamless warm-cream studio backdrop (both outer perimeter and enclosed
 * sleeve-to-torso triangles), with 2-pass edge feathering to prevent color halos.
 */
export function computeGarmentAlphaMask(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): { mask: Float32Array; whiteRefLum: number } {
  const total = width * height;
  const isBg = new Uint8Array(total);

  // Sample average studio backdrop color from the 4 corners
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let samples = 0;
  const patch = Math.min(10, Math.floor(Math.min(width, height) / 12));
  const corners = [
    [2, 2],
    [width - patch - 2, 2],
    [2, height - patch - 2],
    [width - patch - 2, height - patch - 2],
  ];
  for (const [cx, cy] of corners) {
    for (let dy = 0; dy < patch; dy++) {
      for (let dx = 0; dx < patch; dx++) {
        const px = Math.max(0, Math.min(width - 1, cx + dx));
        const py = Math.max(0, Math.min(height - 1, cy + dy));
        const idx = (py * width + px) * 4;
        sumR += rgba[idx];
        sumG += rgba[idx + 1];
        sumB += rgba[idx + 2];
        samples++;
      }
    }
  }
  const bg: RgbColor = {
    r: sumR / Math.max(1, samples),
    g: sumG / Math.max(1, samples),
    b: sumB / Math.max(1, samples),
  };

  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const enqueueIfBg = (x: number, y: number, strict: boolean) => {
    const pos = y * width + x;
    if (isBg[pos]) return;
    const idx = pos * 4;
    if (isBackdropLikePixel(rgba[idx], rgba[idx + 1], rgba[idx + 2], bg, strict)) {
      isBg[pos] = 1;
      queue[tail++] = pos;
    }
  };

  // Seed outer 4 image borders
  for (let x = 0; x < width; x++) {
    enqueueIfBg(x, 0, false);
    enqueueIfBg(x, height - 1, false);
  }
  for (let y = 1; y < height - 1; y++) {
    enqueueIfBg(0, y, false);
    enqueueIfBg(width - 1, y, false);
  }

  const runBfs = () => {
    while (head < tail) {
      const pos = queue[head++];
      const x = pos % width;
      const y = (pos - x) / width;

      if (x > 0) enqueueIfBg(x - 1, y, false);
      if (x + 1 < width) enqueueIfBg(x + 1, y, false);
      if (y > 0) enqueueIfBg(x, y - 1, false);
      if (y + 1 < height) enqueueIfBg(x, y + 1, false);
    }
  };

  runBfs();

  // Pass 2: catch enclosed warm-cream backdrop holes (e.g., triangles between
  // folded sweatshirt/hoodie sleeves and the torso) using stricter warmth match
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const pos = y * width + x;
      if (isBg[pos]) continue;
      const idx = pos * 4;
      if (isBackdropLikePixel(rgba[idx], rgba[idx + 1], rgba[idx + 2], bg, true)) {
        isBg[pos] = 1;
        queue[tail++] = pos;
      }
    }
  }
  runBfs();

  // Compute the 95th-percentile highlight luminance of garment pixels for accurate shading
  const lumHist = new Uint32Array(256);
  let garmentCount = 0;
  for (let pos = 0; pos < total; pos++) {
    if (isBg[pos]) continue;
    const idx = pos * 4;
    const lum = clampByte(getLuminance(rgba[idx], rgba[idx + 1], rgba[idx + 2]));
    lumHist[lum]++;
    garmentCount++;
  }
  let whiteRefLum = 242;
  if (garmentCount > 50) {
    const targetRank = Math.floor(garmentCount * 0.94);
    let acc = 0;
    for (let l = 0; l < 256; l++) {
      acc += lumHist[l];
      if (acc >= targetRank) {
        whiteRefLum = Math.max(210, Math.min(250, l));
        break;
      }
    }
  }

  // Morphological 3x3 majority cleanup on mask boundary to eliminate 1px serrated edge teeth
  const cleanedBg = new Uint8Array(isBg);
  for (let y = 1; y < height - 1; y++) {
    const row = y * width;
    for (let x = 1; x < width - 1; x++) {
      const pos = row + x;
      let bgNeighbors = 0;
      bgNeighbors += isBg[pos - width - 1] + isBg[pos - width] + isBg[pos - width + 1];
      bgNeighbors += isBg[pos - 1] + isBg[pos + 1];
      bgNeighbors += isBg[pos + width - 1] + isBg[pos + width] + isBg[pos + width + 1];

      if (isBg[pos] === 0 && bgNeighbors >= 5) {
        cleanedBg[pos] = 1;
      } else if (isBg[pos] === 1 && bgNeighbors <= 2) {
        cleanedBg[pos] = 0;
      }
    }
  }

  // Convert binary mask to soft float mask with 2-pass smooth anti-alias feathering along edges
  let alphaA = new Float32Array(total);
  let alphaB = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    alphaA[i] = cleanedBg[i] ? 0 : 1;
  }

  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < height; y++) {
      const y0 = y > 0 ? y - 1 : 0;
      const y1 = y + 1 < height ? y + 1 : height - 1;
      for (let x = 0; x < width; x++) {
        const pos = y * width + x;
        const center = alphaA[pos];
        // Fast skip interior uniform pixels
        if (
          x > 0 &&
          x + 1 < width &&
          y > 0 &&
          y + 1 < height &&
          alphaA[pos - 1] === center &&
          alphaA[pos + 1] === center &&
          alphaA[pos - width] === center &&
          alphaA[pos + width] === center
        ) {
          alphaB[pos] = center;
          continue;
        }
        const x0 = x > 0 ? x - 1 : 0;
        const x1 = x + 1 < width ? x + 1 : width - 1;
        let sum = 0;
        let count = 0;
        for (let ny = y0; ny <= y1; ny++) {
          const row = ny * width;
          for (let nx = x0; nx <= x1; nx++) {
            sum += alphaA[row + nx];
            count++;
          }
        }
        alphaB[pos] = sum / count;
      }
    }
    const tmp = alphaA;
    alphaA = alphaB;
    alphaB = tmp;
  }

  return { mask: alphaA, whiteRefLum };
}

/**
 * Computes photorealistic dyed cotton fabric RGB from a white cotton pixel's
 * luminance, preserving real folds, ribbed knit grooves, seams, and soft studio sheen.
 */
export function computeDyedFabricRgb(
  srcR: number,
  srcG: number,
  srcB: number,
  target: RgbColor,
  whiteRefLum = 242
): RgbColor {
  const srcLum = getLuminance(srcR, srcG, srcB);
  const n = Math.max(0, Math.min(1.04, srcLum / Math.max(180, whiteRefLum)));
  const targetLum = getLuminance(target.r, target.g, target.b) / 255;

  // Darker & deeply saturated cotton shows deeper fold contrast under softbox light
  const contrastGamma = 1.32 + (1 - targetLum) * 0.78;
  const shade = Math.pow(Math.min(1, n), contrastGamma);

  // Subtle diffuse matte cotton sheen on raised sunlit ridges (prevents flat/muddy blacks)
  const ridge = Math.max(0, (n - 0.86) / 0.14);
  const sheen = Math.pow(ridge, 1.6) * (1 - targetLum) * 14;

  // Preserve subtle natural shadow depth in deep pockets/hood creases
  const shadowBoost = n < 0.72 ? 0.92 + 0.08 * (n / 0.72) : 1;

  return {
    r: clampByte(target.r * shade * shadowBoost + sheen),
    g: clampByte(target.g * shade * shadowBoost + sheen),
    b: clampByte(target.b * shade * shadowBoost + sheen),
  };
}

interface DecodedGarmentBase {
  width: number;
  height: number;
  sourceRgba: Uint8ClampedArray;
  mask: Float32Array;
  whiteRefLum: number;
}

const baseDecodeCache = new Map<string, Promise<DecodedGarmentBase>>();
const tintedDataUrlCache = new Map<string, string>();
const MAX_TINT_CACHE = 48;

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function getDecodedGarmentBase(
  photoSrc: string,
  maxWidth: number
): Promise<DecodedGarmentBase> {
  const key = `${photoSrc}|${maxWidth}`;
  const existing = baseDecodeCache.get(key);
  if (existing) return existing;

  const promise = (async () => {
    const img = await loadImageElement(photoSrc);
    const natW = img.naturalWidth || 600;
    const natH = img.naturalHeight || 800;
    const scale = Math.min(1, maxWidth / natW);
    const width = Math.max(1, Math.round(natW * scale));
    const height = Math.max(1, Math.round(natH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      throw new Error('2D canvas context unavailable');
    }
    ctx.drawImage(img, 0, 0, width, height);
    const imageData = ctx.getImageData(0, 0, width, height);
    const sourceRgba = new Uint8ClampedArray(imageData.data);
    const { mask, whiteRefLum } = computeGarmentAlphaMask(sourceRgba, width, height);

    return { width, height, sourceRgba, mask, whiteRefLum };
  })();

  baseDecodeCache.set(key, promise);
  return promise;
}

/**
 * Photorealistically dyes a real white cotton studio photograph to any target hex color
 * while keeping the warm studio backdrop and natural drop shadow completely untouched.
 * Cached aggressively so color switching and custom hex picking feel instantaneous.
 */
export async function renderPhotorealisticGarmentColor(
  photoSrc: string,
  targetHex: string,
  options?: { flipHorizontal?: boolean; maxWidth?: number }
): Promise<string> {
  const normalizedHex = targetHex.trim().toUpperCase();
  const flip = Boolean(options?.flipHorizontal);
  const maxWidth = options?.maxWidth ?? 660;
  const cacheKey = `${photoSrc}|${normalizedHex}|${flip ? 'flip' : 'std'}|${maxWidth}`;

  const cached = tintedDataUrlCache.get(cacheKey);
  if (cached) return cached;

  const base = await getDecodedGarmentBase(photoSrc, maxWidth);
  const target = parseHexRgb(normalizedHex);
  const { width, height, sourceRgba, mask, whiteRefLum } = base;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = width;
  outCanvas.height = height;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) return photoSrc;

  const outData = ctx.createImageData(width, height);
  const dst = outData.data;
  const total = width * height;

  for (let pos = 0; pos < total; pos++) {
    const idx = pos * 4;
    const alpha = mask[pos];
    const sr = sourceRgba[idx];
    const sg = sourceRgba[idx + 1];
    const sb = sourceRgba[idx + 2];

    if (alpha <= 0.004) {
      dst[idx] = sr;
      dst[idx + 1] = sg;
      dst[idx + 2] = sb;
      dst[idx + 3] = 255;
      continue;
    }

    const dyed = computeDyedFabricRgb(sr, sg, sb, target, whiteRefLum);
    if (alpha >= 0.996) {
      dst[idx] = dyed.r;
      dst[idx + 1] = dyed.g;
      dst[idx + 2] = dyed.b;
      dst[idx + 3] = 255;
    } else {
      const inv = 1 - alpha;
      dst[idx] = clampByte(sr * inv + dyed.r * alpha);
      dst[idx + 1] = clampByte(sg * inv + dyed.g * alpha);
      dst[idx + 2] = clampByte(sb * inv + dyed.b * alpha);
      dst[idx + 3] = 255;
    }
  }

  ctx.putImageData(outData, 0, 0);

  let finalCanvas = outCanvas;
  if (flip) {
    const flipped = document.createElement('canvas');
    flipped.width = width;
    flipped.height = height;
    const fCtx = flipped.getContext('2d');
    if (fCtx) {
      fCtx.translate(width, 0);
      fCtx.scale(-1, 1);
      fCtx.drawImage(outCanvas, 0, 0);
      finalCanvas = flipped;
    }
  }

  const dataUrl = finalCanvas.toDataURL('image/jpeg', 0.91);

  if (tintedDataUrlCache.size >= MAX_TINT_CACHE) {
    const firstKey = tintedDataUrlCache.keys().next().value;
    if (firstKey) tintedDataUrlCache.delete(firstKey);
  }
  tintedDataUrlCache.set(cacheKey, dataUrl);
  return dataUrl;
}
