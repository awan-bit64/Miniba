import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDyedFabricRgb,
  computeGarmentAlphaMask,
  isBackdropLikePixel,
  parseHexRgb,
} from './garmentTint';

test('parseHexRgb parses valid hex and falls back gracefully', () => {
  assert.deepEqual(parseHexRgb('#2B6E8C'), { r: 43, g: 110, b: 140 });
  assert.deepEqual(parseHexRgb('#A92B2B'), { r: 169, g: 43, b: 43 });
  assert.deepEqual(parseHexRgb('invalid'), { r: 88, g: 114, b: 35 });
});

test('isBackdropLikePixel distinguishes warm cream studio paper & cast shadow from cool white cotton', () => {
  const warmStudioBg = { r: 241, g: 237, b: 226 }; // warmth = +15

  // Studio backdrop itself
  assert.equal(isBackdropLikePixel(241, 237, 226, warmStudioBg, false), true);
  // Soft warm drop shadow on studio backdrop (~82% brightness)
  assert.equal(isBackdropLikePixel(198, 194, 185, warmStudioBg, false), true);
  // Crisp pure white cotton shirt (cool/neutral white, warmth ≈ -2)
  assert.equal(isBackdropLikePixel(244, 245, 246, warmStudioBg, false), false);
  // Shaded cotton crease inside shirt (neutral cool grey)
  assert.equal(isBackdropLikePixel(206, 207, 210, warmStudioBg, false), false);
});

test('computeGarmentAlphaMask cleanly masks outer backdrop AND enclosed sleeve-to-torso warm backdrop gaps', () => {
  const width = 32;
  const height = 32;
  const rgba = new Uint8ClampedArray(width * height * 4);

  // Fill entire frame with warm cream studio backdrop
  for (let i = 0; i < width * height; i++) {
    rgba[i * 4] = 241;
    rgba[i * 4 + 1] = 237;
    rgba[i * 4 + 2] = 226;
    rgba[i * 4 + 3] = 255;
  }

  // Draw a crisp white cotton garment (x: 5..26, y: 5..26) with an enclosed warm cream hole at (13..18, 13..18)
  for (let y = 5; y <= 26; y++) {
    for (let x = 5; x <= 26; x++) {
      const inEnclosedHole = x >= 13 && x <= 18 && y >= 13 && y <= 18;
      if (inEnclosedHole) continue;
      const idx = (y * width + x) * 4;
      rgba[idx] = 245;
      rgba[idx + 1] = 246;
      rgba[idx + 2] = 247;
    }
  }

  const { mask } = computeGarmentAlphaMask(rgba, width, height);

  // Outer corner is pure backdrop (alpha = 0)
  assert.equal(mask[0], 0);
  // Solid garment interior is fully opaque (alpha = 1)
  assert.equal(mask[8 * width + 8], 1);
  // Center of enclosed warm-cream backdrop gap is cleanly excluded from garment dyeing
  assert.equal(mask[15 * width + 15], 0);
});

test('computeDyedFabricRgb preserves real cotton fold shading across Sea Blue, Red, and Black', () => {
  const seaBlue = parseHexRgb('#2B6E8C');
  const flatCotton = computeDyedFabricRgb(242, 243, 244, seaBlue, 242);
  const creaseShadow = computeDyedFabricRgb(178, 179, 181, seaBlue, 242);

  // Sea blue stays distinctively blue-teal on flat cotton
  assert.ok(flatCotton.b > flatCotton.r + 60);
  // Crease shadow is significantly darker than flat cotton, preserving fold depth
  assert.ok(creaseShadow.b < flatCotton.b - 45);
  assert.ok(creaseShadow.g < flatCotton.g - 35);

  const matteBlack = parseHexRgb('#1F221D');
  const blackFlat = computeDyedFabricRgb(242, 243, 244, matteBlack, 242);
  const blackCrease = computeDyedFabricRgb(165, 166, 168, matteBlack, 242);
  assert.ok(blackFlat.r < 55 && blackFlat.g < 58 && blackFlat.b < 55);
  assert.ok(blackCrease.r < blackFlat.r);
});
