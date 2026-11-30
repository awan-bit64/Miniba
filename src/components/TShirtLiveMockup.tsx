import type { DesignElement, GarmentType, TShirtColor, TShirtSide } from '../types';
import { getPrintZoneBounds, isDarkColorHex, resolveGarmentHex } from '../constants/assets';
import { GarmentVisual } from './GarmentVisual';

interface TShirtLiveMockupProps {
  garmentType?: GarmentType;
  color: TShirtColor;
  customColorHex?: string;
  side?: TShirtSide;
  elements: DesignElement[];
  className?: string;
  showPrintBounds?: boolean;
  alt?: string;
}

/**
 * Renders a realistic garment mockup (T-Shirt, Sweatshirt, Hoodie; Front, Back, Left/Right Arm)
 * with live-layered vector/text/library/uploaded elements inside the garment's printable zone.
 */
export function TShirtLiveMockup({
  garmentType = 'tshirt',
  color,
  customColorHex,
  side = 'front',
  elements,
  className = '',
  showPrintBounds = false,
  alt,
}: TShirtLiveMockupProps) {
  const zone = getPrintZoneBounds(garmentType, side);
  const sorted = [...elements].sort((a, b) => a.zIndex - b.zIndex);
  const darkGarment = isDarkColorHex(resolveGarmentHex(color, customColorHex));

  return (
    <div
      className={`relative aspect-[3/4] w-full overflow-hidden bg-[#F2F4EB] select-none ${className}`}
    >
      <GarmentVisual
        garmentType={garmentType}
        color={color}
        customColorHex={customColorHex}
        side={side}
        alt={alt}
      />

      <div
        className={`absolute overflow-hidden ${
          showPrintBounds ? 'border border-dashed border-[#587223]/60' : ''
        }`}
        style={{
          left: `${zone.leftPct}%`,
          top: `${zone.topPct}%`,
          width: `${zone.widthPct}%`,
          height: `${zone.heightPct}%`,
          mixBlendMode: !darkGarment ? 'multiply' : 'normal',
        }}
      >
        <svg
          viewBox="0 0 1000 1333"
          className="w-full h-full pointer-events-none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {sorted.map((el) => {
            const cx = (el.x / 100) * 1000;
            const cy = (el.y / 100) * 1333;
            const bw = (el.width / 100) * 1000;
            const bh = (el.height / 100) * 1333;

            if (el.type === 'text' && el.text) {
              const fontSize = el.fontSize ?? 64;
              const lines = el.text.split('\n');
              const lineHeight = fontSize * 1.18;
              const startY = -((lines.length - 1) * lineHeight) / 2;
              const curve = el.curveRadius ?? 0;

              return (
                <g
                  key={el.id}
                  transform={`translate(${cx}, ${cy}) rotate(${el.rotation})`}
                  opacity={el.opacity ?? 1}
                >
                  {Math.abs(curve) >= 2 && lines.length === 1 ? (
                    (() => {
                      const pathId = `curve-prev-${el.id}`;
                      const r = Math.max(150, (120 - Math.min(100, Math.abs(curve))) * 8);
                      const sweep = curve > 0 ? 1 : 0;
                      const d =
                        curve > 0
                          ? `M ${-r},${r * 0.25} A ${r},${r} 0 0 ${sweep} ${r},${r * 0.25}`
                          : `M ${-r},${-r * 0.25} A ${r},${r} 0 0 ${sweep} ${r},${-r * 0.25}`;
                      return (
                        <>
                          <defs>
                            <path id={pathId} d={d} fill="none" />
                          </defs>
                          <text
                            fill={el.color || '#222916'}
                            fontFamily={el.fontFamily || '"Plus Jakarta Sans", sans-serif'}
                            fontSize={fontSize}
                            fontWeight={el.fontWeight === 'bold' ? 700 : 400}
                            fontStyle={el.fontStyle || 'normal'}
                            letterSpacing={el.letterSpacing ?? 0}
                            textAnchor="middle"
                          >
                            <textPath href={`#${pathId}`} startOffset="50%">
                              {el.text}
                            </textPath>
                          </text>
                        </>
                      );
                    })()
                  ) : (
                    lines.map((line, idx) => (
                      <text
                        key={idx}
                        x={0}
                        y={startY + idx * lineHeight}
                        fill={el.color || '#222916'}
                        fontFamily={el.fontFamily || '"Plus Jakarta Sans", sans-serif'}
                        fontSize={fontSize}
                        fontWeight={el.fontWeight === 'bold' ? 700 : 400}
                        fontStyle={el.fontStyle || 'normal'}
                        letterSpacing={el.letterSpacing ?? 0}
                        textAnchor="middle"
                        dominantBaseline="central"
                      >
                        {line}
                      </text>
                    ))
                  )}
                </g>
              );
            }

            if (el.type === 'artwork' && el.svgPath) {
              return (
                <g
                  key={el.id}
                  transform={`translate(${cx}, ${cy}) rotate(${el.rotation})`}
                  opacity={el.opacity ?? 1}
                >
                  <svg
                    x={-bw / 2}
                    y={-bh / 2}
                    width={bw}
                    height={bh}
                    viewBox={el.svgViewBox || '0 0 100 100'}
                    preserveAspectRatio="xMidYMid meet"
                  >
                    <path
                      d={el.svgPath}
                      fill="none"
                      stroke={el.color || '#222916'}
                      strokeWidth={el.strokeWidth ?? 2.8}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </g>
              );
            }

            if (el.type === 'image' && el.imageUrl) {
              return (
                <g
                  key={el.id}
                  transform={`translate(${cx}, ${cy}) rotate(${el.rotation})`}
                  opacity={el.opacity ?? 1}
                >
                  <image
                    href={el.imageUrl}
                    x={-bw / 2}
                    y={-bh / 2}
                    width={bw}
                    height={bh}
                    preserveAspectRatio="xMidYMid meet"
                  />
                </g>
              );
            }

            return null;
          })}
        </svg>
      </div>
    </div>
  );
}
