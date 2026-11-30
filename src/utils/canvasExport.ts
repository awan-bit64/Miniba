import type { DesignElement, GarmentType, TShirtColor, TShirtSide } from '../types';
import {
  getGarmentBasePhoto,
  getPrintZoneBounds,
  isDarkColorHex,
  resolveGarmentHex,
} from '../constants/assets';
import { renderPhotorealisticGarmentColor } from './garmentTint';
import { computeProductionExportDimensions } from './designerMath';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawCurvedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  curveRadius: number,
  letterSpacing: number
) {
  const chars = Array.from(text);
  if (chars.length === 0) return;

  const widths = chars.map((ch) => ctx.measureText(ch).width + letterSpacing);
  const totalWidth = widths.reduce((sum, w) => sum + w, 0) - letterSpacing;

  if (!curveRadius || Math.abs(curveRadius) < 1) {
    let cursorX = -totalWidth / 2;
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const charW = ctx.measureText(ch).width;
      ctx.fillText(ch, cursorX + charW / 2, 0);
      cursorX += charW + letterSpacing;
    }
    return;
  }

  const radius = Math.max(120, (120 - Math.min(100, Math.abs(curveRadius))) * 9);
  const direction = curveRadius > 0 ? 1 : -1;
  const totalAngle = totalWidth / radius;
  let currentAngle = -totalAngle / 2;

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const stepW = widths[i];
    const charAngle = stepW / radius;
    const midAngle = currentAngle + charAngle / 2;

    ctx.save();
    ctx.translate(0, direction * radius);
    ctx.rotate(direction * midAngle);
    ctx.translate(0, -direction * radius);
    ctx.fillText(ch, 0, 0);
    ctx.restore();

    currentAngle += charAngle;
  }
}

async function renderElementsToCanvas(
  ctx: CanvasRenderingContext2D,
  elements: DesignElement[],
  canvasWidth: number,
  canvasHeight: number
): Promise<void> {
  const sorted = [...elements].sort((a, b) => a.zIndex - b.zIndex);
  const scaleFactor = canvasWidth / 1000;

  for (const el of sorted) {
    const cx = (el.x / 100) * canvasWidth;
    const cy = (el.y / 100) * canvasHeight;
    const boxW = (el.width / 100) * canvasWidth;
    const boxH = (el.height / 100) * canvasHeight;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((el.rotation * Math.PI) / 180);
    ctx.globalAlpha = el.opacity ?? 1;

    if (el.type === 'text' && el.text) {
      const fontSizePx = Math.max(12, (el.fontSize ?? 64) * scaleFactor);
      const weight = el.fontWeight === 'bold' ? '700' : '400';
      const style = el.fontStyle === 'italic' ? 'italic' : 'normal';
      const family = el.fontFamily || '"Plus Jakarta Sans", sans-serif';

      ctx.font = `${style} ${weight} ${fontSizePx}px ${family}`;
      ctx.fillStyle = el.color || '#222916';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const lines = el.text.split('\n');
      const lineHeight = fontSizePx * 1.18;
      const startY = -((lines.length - 1) * lineHeight) / 2;
      const spacing = (el.letterSpacing ?? 0) * scaleFactor;

      lines.forEach((line, lineIdx) => {
        ctx.save();
        ctx.translate(0, startY + lineIdx * lineHeight);
        drawCurvedText(ctx, line, el.curveRadius ?? 0, spacing);
        ctx.restore();
      });
    } else if (el.type === 'image' && el.imageUrl) {
      try {
        const img = await loadImage(el.imageUrl);
        const natW = img.naturalWidth || 512;
        const natH = img.naturalHeight || 512;
        const sx = (el.cropX ?? 0) * natW;
        const sy = (el.cropY ?? 0) * natH;
        const sw = (el.cropW ?? 1) * natW;
        const sh = (el.cropH ?? 1) * natH;
        ctx.drawImage(img, sx, sy, sw, sh, -boxW / 2, -boxH / 2, boxW, boxH);
      } catch {
        // Skip broken image cleanly
      }
    } else if (el.type === 'artwork' && el.svgPath) {
      const viewBox = el.svgViewBox || '0 0 100 100';
      const stroke = el.color || '#222916';
      const strokeW = el.strokeWidth ?? 2.8;
      const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="512" height="512"><path d="${el.svgPath}" fill="none" stroke="${stroke}" stroke-width="${strokeW}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      try {
        const svgImg = await loadImage(blobUrl);
        ctx.drawImage(svgImg, -boxW / 2, -boxH / 2, boxW, boxH);
      } finally {
        URL.revokeObjectURL(blobUrl);
      }
    }

    ctx.restore();
  }
}

/**
 * Generates a realistic composite preview thumbnail (garment mockup + design layered inside print zone)
 * for cart, order history, and admin inspection across T-Shirt, Sweatshirt, Hoodie, and all 4 sides.
 */
export async function renderMockupPreviewDataUrl(params: {
  garmentType?: GarmentType;
  color: TShirtColor;
  customColorHex?: string;
  side: TShirtSide;
  elements: DesignElement[];
  widthPx?: number;
}): Promise<string> {
  const garmentType: GarmentType = params.garmentType || 'tshirt';
  const width = params.widthPx ?? 540;
  const height = Math.round((width * 4) / 3);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#F2F4EB';
  ctx.fillRect(0, 0, width, height);

  const base = getGarmentBasePhoto(garmentType, params.color, params.side);
  const targetHex = resolveGarmentHex(params.color, params.customColorHex);

  try {
    const src = base.needsTint
      ? await renderPhotorealisticGarmentColor(base.src, targetHex, {
          flipHorizontal: base.flipHorizontal,
          maxWidth: width,
        })
      : base.src;
    const mockup = await loadImage(src);
    ctx.save();
    if (!base.needsTint && base.flipHorizontal) {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(mockup, 0, 0, width, height);
    ctx.restore();
  } catch {
    ctx.fillStyle = targetHex;
    ctx.fillRect(width * 0.2, height * 0.18, width * 0.6, height * 0.68);
  }

  if (params.elements.length > 0) {
    const zone = getPrintZoneBounds(garmentType, params.side);
    const zx = (zone.leftPct / 100) * width;
    const zy = (zone.topPct / 100) * height;
    const zw = (zone.widthPct / 100) * width;
    const zh = (zone.heightPct / 100) * height;

    const printCanvas = document.createElement('canvas');
    printCanvas.width = Math.round(zw * 2);
    printCanvas.height = Math.round(zh * 2);
    const pCtx = printCanvas.getContext('2d');
    if (pCtx) {
      await renderElementsToCanvas(pCtx, params.elements, printCanvas.width, printCanvas.height);
      const darkGarment = isDarkColorHex(resolveGarmentHex(params.color, params.customColorHex));
      ctx.save();
      if (!darkGarment) {
        ctx.globalCompositeOperation = 'multiply';
        ctx.globalAlpha = 0.94;
      } else {
        ctx.globalAlpha = 0.96;
      }
      ctx.drawImage(printCanvas, zx, zy, zw, zh);
      ctx.restore();
    }
  }

  return canvas.toDataURL('image/jpeg', 0.88);
}

/**
 * Generates a true transparent high-resolution PNG file at the configured physical print dimensions & DPI
 * for physical DTG / DTF / Embroidery machines.
 */
export async function renderProductionTransparentPng(params: {
  elements: DesignElement[];
  printAreaCm: { width: number; height: number };
  targetDpi: number;
  maxDimensionPx?: number;
}): Promise<{ dataUrl: string; widthPx: number; heightPx: number; dpi: number }> {
  const ideal = computeProductionExportDimensions(params.printAreaCm, params.targetDpi);
  let widthPx = ideal.widthPx;
  let heightPx = ideal.heightPx;
  let effectiveDpi = params.targetDpi;

  if (params.maxDimensionPx && Math.max(widthPx, heightPx) > params.maxDimensionPx) {
    const ratio = params.maxDimensionPx / Math.max(widthPx, heightPx);
    widthPx = Math.round(widthPx * ratio);
    heightPx = Math.round(heightPx * ratio);
    effectiveDpi = Math.round(params.targetDpi * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { dataUrl: '', widthPx, heightPx, dpi: effectiveDpi };
  }

  ctx.clearRect(0, 0, widthPx, heightPx);
  await renderElementsToCanvas(ctx, params.elements, widthPx, heightPx);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    widthPx,
    heightPx,
    dpi: effectiveDpi,
  };
}
