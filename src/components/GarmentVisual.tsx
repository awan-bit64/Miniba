import { useEffect, useState } from 'react';
import type { GarmentType, TShirtColor, TShirtSide } from '../types';
import { getGarmentBasePhoto, resolveGarmentHex } from '../constants/assets';
import { renderPhotorealisticGarmentColor } from '../utils/garmentTint';
import { SafeImage } from './SafeImage';

interface GarmentVisualProps {
  garmentType?: GarmentType;
  color: TShirtColor;
  customColorHex?: string;
  side: TShirtSide;
  alt?: string;
  className?: string;
}

/**
 * Renders 100% real studio flat-lay photography for T-Shirt, Sweatshirt, Hoodie, and Sleeves
 * across White, Black, Sea Blue, Red, and any Custom Color hex using real-fabric pixel dyeing
 * that preserves authentic cotton texture, creases, ribbing, seams, and clean warm studio lighting.
 */
export function GarmentVisual({
  garmentType = 'tshirt',
  color,
  customColorHex,
  side,
  alt,
  className = '',
}: GarmentVisualProps) {
  const base = getGarmentBasePhoto(garmentType, color, side);
  const targetHex = resolveGarmentHex(color, customColorHex);
  const [tintedSrc, setTintedSrc] = useState<string | null>(null);
  const [tintedKey, setTintedKey] = useState<string>('');

  const requestKey = `${base.src}|${targetHex.toUpperCase()}|${base.flipHorizontal ? 'flip' : 'std'}`;

  useEffect(() => {
    if (!base.needsTint) {
      setTintedSrc(null);
      setTintedKey('');
      return;
    }

    let cancelled = false;
    renderPhotorealisticGarmentColor(base.src, targetHex, {
      flipHorizontal: base.flipHorizontal,
    })
      .then((dataUrl) => {
        if (!cancelled) {
          setTintedSrc(dataUrl);
          setTintedKey(requestKey);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTintedSrc(null);
          setTintedKey('');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [base.src, base.needsTint, base.flipHorizontal, targetHex, requestKey]);

  const resolvedSrc = base.needsTint && tintedSrc && tintedKey === requestKey ? tintedSrc : base.src;
  const applyCssFlip = base.flipHorizontal && !(base.needsTint && tintedSrc && tintedKey === requestKey);

  return (
    <SafeImage
      src={resolvedSrc}
      alt={alt || `${garmentType} ${color} ${side}`}
      className={`w-full h-full object-cover select-none pointer-events-none ${
        applyCssFlip ? '-scale-x-100' : ''
      } ${className}`}
      loading="eager"
    />
  );
}
