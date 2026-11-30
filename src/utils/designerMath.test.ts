import test from 'node:test';
import assert from 'node:assert/strict';
import {
  snapAndClampPosition,
  evaluateImagePrintQuality,
  computeProductionExportDimensions,
  reorderElementLayer,
  createHistory,
  pushHistory,
  undoHistory,
  redoHistory,
} from './designerMath';
import type { DesignElement } from '../types';

test('snaps element near centerlines and clamps inside printable area', () => {
  const snapped = snapAndClampPosition(51.2, 48.9, 40, 20);
  assert.equal(snapped.x, 50);
  assert.equal(snapped.y, 50);
  assert.equal(snapped.snappedVerticalCenter, true);
  assert.equal(snapped.snappedHorizontalCenter, true);

  const clamped = snapAndClampPosition(5, 98, 30, 20);
  assert.equal(clamped.x, 15);
  assert.equal(clamped.y, 90);
});

test('flags low-DPI raster uploads and approves 300-DPI artwork', () => {
  const lowRes = evaluateImagePrintQuality({
    naturalWidth: 400,
    naturalHeight: 400,
    elementWidthPct: 80,
    elementHeightPct: 60,
    printAreaCm: { width: 30, height: 40 },
  });
  assert.equal(lowRes.quality, 'low');
  assert.ok(lowRes.warningMessage);
  assert.ok(lowRes.effectiveDpi < 150);

  const hiRes = evaluateImagePrintQuality({
    naturalWidth: 3000,
    naturalHeight: 3000,
    elementWidthPct: 50,
    elementHeightPct: 37.5,
    printAreaCm: { width: 30, height: 40 },
  });
  assert.equal(hiRes.quality, 'excellent');
  assert.equal(hiRes.warningMessage, undefined);
  assert.ok(hiRes.effectiveDpi >= 300);
});

test('computes exact production PNG pixel dimensions for 30x40cm at 300 DPI', () => {
  const dims = computeProductionExportDimensions({ width: 30, height: 40 }, 300);
  assert.equal(dims.widthPx, 3543);
  assert.equal(dims.heightPx, 4724);
});

test('reorders z-index layers cleanly and manages undo/redo history', () => {
  const base: DesignElement[] = [
    { id: 'a', type: 'text', x: 50, y: 50, width: 40, height: 15, rotation: 0, zIndex: 1 },
    { id: 'b', type: 'text', x: 50, y: 60, width: 40, height: 15, rotation: 0, zIndex: 2 },
  ];
  const moved = reorderElementLayer(base, 'a', 'forward');
  assert.equal(moved.find((e) => e.id === 'a')?.zIndex, 2);
  assert.equal(moved.find((e) => e.id === 'b')?.zIndex, 1);

  let hist = createHistory([1]);
  hist = pushHistory(hist, [1, 2]);
  hist = pushHistory(hist, [1, 2, 3]);
  hist = undoHistory(hist);
  assert.deepEqual(hist.present, [1, 2]);
  hist = redoHistory(hist);
  assert.deepEqual(hist.present, [1, 2, 3]);
});
