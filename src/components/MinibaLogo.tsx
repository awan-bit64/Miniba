import { ASSETS } from '../constants/assets';

export const MINIBA_LOGO_URL = ASSETS.brandLogoEmblem;

interface MinibaLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

/**
 * Miniba Atelier botanical olive-branch circular emblem paired with refined editorial wordmark.
 */
export function MinibaLogo({
  variant = 'dark',
  size = 'md',
  showWordmark = true,
  className = '',
}: MinibaLogoProps) {
  const textColor = variant === 'light' ? 'text-[#FAFBF6]' : 'text-[#263214]';
  const subColor = variant === 'light' ? 'text-[#C9D29F]' : 'text-[#587223]';

  const iconSizes = {
    sm: 'w-9 h-9',
    md: 'w-11 h-11 sm:w-12 sm:h-12',
    lg: 'w-14 h-14',
  };

  const wordmarkSizes = {
    sm: 'text-xl',
    md: 'text-2xl sm:text-[26px]',
    lg: 'text-3xl',
  };

  return (
    <span className={`inline-flex items-center gap-3 whitespace-nowrap shrink-0 ${className}`}>
      <span
        className={`${iconSizes[size]} shrink-0 rounded-full overflow-hidden inline-flex items-center justify-center shadow-xs ring-1 ${
          variant === 'light'
            ? 'ring-[#C9D29F]/70 bg-[#C9D29F]'
            : 'ring-[#587223]/40 bg-[#C9D29F]'
        }`}
      >
        <img
          src={MINIBA_LOGO_URL}
          alt="Miniba Atelier"
          className="w-full h-full object-cover scale-[1.45] select-none"
          draggable={false}
        />
      </span>
      {showWordmark && (
        <span className="flex flex-col text-left leading-none">
          <span
            className={`font-editorial font-semibold tracking-tight leading-none ${wordmarkSizes[size]} ${textColor}`}
          >
            Miniba Atelier
          </span>
          {size !== 'sm' && (
            <span className={`text-[9.5px] uppercase tracking-[0.24em] font-semibold mt-1 ${subColor}`}>
              Botanical Textile Studio
            </span>
          )}
        </span>
      )}
    </span>
  );
}
