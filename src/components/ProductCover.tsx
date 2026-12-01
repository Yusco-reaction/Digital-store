import { useState } from 'react';
import { BookOpen, Code2, Gamepad2, Layers, PlayCircle, Smartphone, Sparkles } from 'lucide-react';
import type { Product } from '../types/marketplace';

interface ProductCoverProps {
  product: Product;
  className?: string;
  compact?: boolean;
  badgeInset?: boolean;
}

export function ProductCover({
  product,
  className = '',
  compact = false,
  badgeInset = false,
}: ProductCoverProps) {
  const [imgError, setImgError] = useState(false);

  if (product.coverImage && !imgError) {
    return (
      <img
        src={product.coverImage}
        alt={product.title}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  const { bgFrom, bgTo, accent, label, motif } = product.coverTheme;

  const MotifIcon =
    motif === 'book'
      ? BookOpen
      : motif === 'code'
        ? Code2
        : motif === 'app'
          ? Smartphone
          : motif === 'game'
            ? Gamepad2
            : motif === 'video'
              ? PlayCircle
              : motif === 'prompt'
                ? Sparkles
                : Layers;

  if (compact) {
    return (
      <div
        className={`relative w-full h-full overflow-hidden flex flex-col items-center justify-center px-2.5 text-center select-none ${
          badgeInset ? 'pt-3 pb-8' : 'py-1.5'
        } ${className}`}
        style={{
          background: `linear-gradient(135deg, ${bgFrom} 0%, ${bgTo} 100%)`,
        }}
      >
        <div
          className={`${badgeInset ? 'w-9 h-9 mb-1.5' : 'w-7 h-7 sm:w-8 sm:h-8 mb-1'} rounded-xl flex items-center justify-center border shrink-0`}
          style={{
            borderColor: `${accent}44`,
            backgroundColor: `${accent}20`,
            color: accent,
          }}
        >
          <MotifIcon className={badgeInset ? 'w-4 h-4' : 'w-3.5 h-3.5 sm:w-4 sm:h-4'} />
        </div>
        <span
          className="text-[10px] sm:text-[11px] font-semibold tracking-wide uppercase leading-tight truncate max-w-full"
          style={{ color: accent }}
        >
          {label}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full overflow-hidden flex flex-col justify-start gap-2 sm:gap-3 px-3.5 sm:px-5 pt-3.5 sm:pt-4 pb-12 select-none ${className}`}
      style={{
        background: `linear-gradient(135deg, ${bgFrom} 0%, ${bgTo} 100%)`,
      }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 400 300"
        className="absolute inset-0 w-full h-full opacity-20 pointer-events-none"
        preserveAspectRatio="none"
      >
        <defs>
          <pattern id={`grid-${product.id}`} width="28" height="28" patternUnits="userSpaceOnUse">
            <path d="M 28 0 L 0 0 0 28" fill="none" stroke={accent} strokeWidth="0.8" />
          </pattern>
        </defs>
        <rect width="400" height="300" fill={`url(#grid-${product.id})`} />
        <circle cx="330" cy="50" r="90" fill={accent} fillOpacity="0.22" />
      </svg>

      <div className="relative z-10 flex items-center justify-between gap-2">
        <span
          className="text-[10px] sm:text-[11px] font-semibold tracking-wide uppercase truncate"
          style={{ color: accent }}
        >
          {label}
        </span>
        <div
          className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center border shrink-0"
          style={{
            borderColor: `${accent}44`,
            backgroundColor: `${accent}18`,
            color: accent,
          }}
        >
          <MotifIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </div>
      </div>

      <div className="relative z-10">
        <p className="text-white font-bold text-sm sm:text-base leading-snug line-clamp-2 drop-shadow-sm">
          {product.title}
        </p>
      </div>
    </div>
  );
}
