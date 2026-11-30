import type { DesignElement } from '../types';

export interface SnapResult {
  x: number;
  y: number;
  snappedHorizontalCenter: boolean;
  snappedVerticalCenter: boolean;
}

/**
 * Clamps an element inside the printable area (0..100 normalized space)
 * and snaps smoothly to horizontal/vertical centerlines when within threshold.
 */
export function snapAndClampPosition(
  rawX: number,
  rawY: number,
  widthPct: number,
  heightPct: number,
  snapThreshold = 2.2
): SnapResult {
  const halfW = Math.min(50, Math.max(2, widthPct / 2));
  const halfH = Math.min(50, Math.max(2, heightPct / 2));

  let x = Math.max(halfW, Math.min(100 - halfW, rawX));
  let y = Math.max(halfH, Math.min(100 - halfH, rawY));

  let snappedHorizontalCenter = false;
  let snappedVerticalCenter = false;

  if (Math.abs(x - 50) <= snapThreshold) {
    x = 50;
    snappedVerticalCenter = true;
  }
  if (Math.abs(y - 50) <= snapThreshold) {
    y = 50;
    snappedHorizontalCenter = true;
  }

  return {
    x: Math.round(x * 10) / 10,
    y: Math.round(y * 10) / 10,
    snappedHorizontalCenter,
    snappedVerticalCenter,
  };
}

export interface PrintDpiCheck {
  effectiveDpi: number;
  physicalWidthCm: number;
  physicalHeightCm: number;
  quality: 'excellent' | 'acceptable' | 'low';
  warningMessage?: string;
}

/**
 * Evaluates effective print DPI of an uploaded raster image based on its
 * pixel dimensions, optional crop box, and physical print width/height on the garment.
 */
export function evaluateImagePrintQuality(params: {
  naturalWidth: number;
  naturalHeight: number;
  elementWidthPct: number;
  elementHeightPct: number;
  printAreaCm: { width: number; height: number };
  cropW?: number;
  cropH?: number;
}): PrintDpiCheck {
  const cropW = params.cropW ?? 1;
  const cropH = params.cropH ?? 1;

  const croppedPixelsW = Math.max(1, params.naturalWidth * cropW);
  const croppedPixelsH = Math.max(1, params.naturalHeight * cropH);

  const physicalWidthCm = Math.max(
    0.5,
    (params.elementWidthPct / 100) * params.printAreaCm.width
  );
  const physicalHeightCm = Math.max(
    0.5,
    (params.elementHeightPct / 100) * params.printAreaCm.height
  );

  const physicalWidthInches = physicalWidthCm / 2.54;
  const physicalHeightInches = physicalHeightCm / 2.54;

  const dpiX = croppedPixelsW / physicalWidthInches;
  const dpiY = croppedPixelsH / physicalHeightInches;
  const effectiveDpi = Math.round(Math.min(dpiX, dpiY));

  if (effectiveDpi < 150) {
    return {
      effectiveDpi,
      physicalWidthCm: Math.round(physicalWidthCm * 10) / 10,
      physicalHeightCm: Math.round(physicalHeightCm * 10) / 10,
      quality: 'low',
      warningMessage: `Düşük çözünürlük (${effectiveDpi} DPI). Net baskı için görseli küçültün veya daha yüksek çözünürlüklü bir dosya yükleyin (önerilen ≥ 200 DPI).`,
    };
  }
  if (effectiveDpi < 220) {
    return {
      effectiveDpi,
      physicalWidthCm: Math.round(physicalWidthCm * 10) / 10,
      physicalHeightCm: Math.round(physicalHeightCm * 10) / 10,
      quality: 'acceptable',
    };
  }
  return {
    effectiveDpi,
    physicalWidthCm: Math.round(physicalWidthCm * 10) / 10,
    physicalHeightCm: Math.round(physicalHeightCm * 10) / 10,
    quality: 'excellent',
  };
}

/**
 * Computes target pixel dimensions for high-resolution transparent PNG production export.
 */
export function computeProductionExportDimensions(
  printAreaCm: { width: number; height: number },
  targetDpi: number
): { widthPx: number; heightPx: number } {
  const safeDpi = Math.max(72, Math.min(600, targetDpi));
  return {
    widthPx: Math.round((printAreaCm.width / 2.54) * safeDpi),
    heightPx: Math.round((printAreaCm.height / 2.54) * safeDpi),
  };
}

/**
 * Reorders an element forward or backward within the zIndex layer stack.
 */
export function reorderElementLayer(
  elements: DesignElement[],
  targetId: string,
  direction: 'forward' | 'backward'
): DesignElement[] {
  const sorted = [...elements].sort((a, b) => a.zIndex - b.zIndex);
  const idx = sorted.findIndex((el) => el.id === targetId);
  if (idx === -1) return elements;

  const swapIdx = direction === 'forward' ? idx + 1 : idx - 1;
  if (swapIdx < 0 || swapIdx >= sorted.length) return elements;

  const copy = [...sorted];
  const temp = copy[idx];
  copy[idx] = copy[swapIdx];
  copy[swapIdx] = temp;

  return copy.map((el, i) => ({ ...el, zIndex: i + 1 }));
}

export interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
}

export function createHistory<T>(initial: T): HistoryState<T> {
  return { past: [], present: initial, future: [] };
}

export function pushHistory<T>(
  state: HistoryState<T>,
  nextPresent: T,
  maxSteps = 40
): HistoryState<T> {
  const past = [...state.past, state.present].slice(-maxSteps);
  return { past, present: nextPresent, future: [] };
}

export function undoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.past.length === 0) return state;
  const previous = state.past[state.past.length - 1];
  return {
    past: state.past.slice(0, -1),
    present: previous,
    future: [state.present, ...state.future],
  };
}

export function redoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.future.length === 0) return state;
  const next = state.future[0];
  return {
    past: [...state.past, state.present],
    present: next,
    future: state.future.slice(1),
  };
}
