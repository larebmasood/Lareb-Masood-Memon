import { useEffect, useState } from 'react';
import type { SalonCategory, ServiceItem } from '../types/salon';

interface ServiceVisualProps {
  item: Pick<ServiceItem, 'title' | 'category' | 'imageUrl' | 'type' | 'visualTone'>;
  className?: string;
  imageClassName?: string;
}

const TONE_CLASSES: Record<NonNullable<ServiceItem['visualTone']>, string> = {
  travertine: 'from-[#F1ECE4] via-[#EAE2D7] to-[#DFD4C6]',
  sand: 'from-[#EDE5DA] via-[#E3D7C8] to-[#D4C5B9]',
  stone: 'from-[#EFECE8] via-[#E5E0D9] to-[#D7D0C7]',
  espresso: 'from-[#E7E0D7] via-[#DCD1C4] to-[#CEC0AF]',
  pearl: 'from-[#F6F3EE] via-[#EFEAE2] to-[#E4DDD2]',
};

function CategoryMonogramSvg({ category }: { category: SalonCategory }) {
  switch (category) {
    case 'Bridal':
      return (
        <svg
          viewBox="0 0 80 80"
          className="h-14 w-14 text-[#8C7A6B]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          aria-hidden="true"
        >
          <path d="M40 12 L48 32 L68 40 L48 48 L40 68 L32 48 L12 40 L32 32 Z" />
          <circle cx="40" cy="40" r="8" />
          <circle cx="40" cy="40" r="2.2" fill="currentColor" />
        </svg>
      );
    case 'Hair':
      return (
        <svg
          viewBox="0 0 80 80"
          className="h-14 w-14 text-[#8C7A6B]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          aria-hidden="true"
        >
          <path d="M22 62 C26 36, 36 22, 48 18 C40 34, 34 48, 36 64" />
          <path d="M36 64 C42 40, 50 26, 62 20 C54 38, 48 52, 50 66" />
          <line x1="18" y1="66" x2="62" y2="66" />
        </svg>
      );
    case 'Skincare':
      return (
        <svg
          viewBox="0 0 80 80"
          className="h-14 w-14 text-[#8C7A6B]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          aria-hidden="true"
        >
          <rect x="28" y="30" width="24" height="34" rx="5" />
          <path d="M35 30 V22 H45 V30" />
          <path d="M40 12 C40 12 36 17 36 19.5 A4 4 0 0 0 44 19.5 C44 17 40 12 40 12 Z" />
          <line x1="33" y1="45" x2="47" y2="45" />
          <line x1="36" y1="51" x2="44" y2="51" />
        </svg>
      );
    case 'Nails':
      return (
        <svg
          viewBox="0 0 80 80"
          className="h-14 w-14 text-[#8C7A6B]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          aria-hidden="true"
        >
          <rect x="26" y="36" width="28" height="28" rx="4" />
          <rect x="34" y="16" width="12" height="20" rx="2" />
          <line x1="34" y1="24" x2="46" y2="24" />
          <ellipse cx="40" cy="50" rx="7" ry="4" />
        </svg>
      );
    case 'Spa':
    default:
      return (
        <svg
          viewBox="0 0 80 80"
          className="h-14 w-14 text-[#8C7A6B]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          aria-hidden="true"
        >
          <ellipse cx="40" cy="56" rx="20" ry="7" />
          <ellipse cx="40" cy="43" rx="14" ry="5.5" />
          <ellipse cx="40" cy="31" rx="9" ry="4" />
          <path d="M40 15 C40 15 36 20 36 22.5 A4 4 0 0 0 44 22.5 C44 20 40 15 40 15 Z" />
        </svg>
      );
  }
}

export function ServiceVisual({
  item,
  className = '',
  imageClassName = '',
}: ServiceVisualProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [item.imageUrl]);

  const trimmedUrl = item.imageUrl?.trim();
  const shouldRenderImg = Boolean(trimmedUrl) && !hasError;

  if (shouldRenderImg) {
    return (
      <div className={`relative overflow-hidden bg-[#EFEAE4] ${className}`}>
        <img
          src={trimmedUrl}
          alt={item.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setHasError(true)}
          className={`h-full w-full object-cover transition-transform duration-500 ease-out ${imageClassName}`}
        />
      </div>
    );
  }

  const toneClass = TONE_CLASSES[item.visualTone ?? 'travertine'];

  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br ${toneClass} p-6 text-center ${className}`}
    >
      <div
        className={`flex flex-col items-center justify-center transition-transform duration-500 ease-out ${imageClassName}`}
      >
        <div className="mb-3 rounded-full border border-[#C9BBAE]/80 bg-[#FAF9F6]/60 p-4">
          <CategoryMonogramSvg category={item.category} />
        </div>
        <span className="font-display text-base font-medium tracking-wide text-[#2A2622]">
          {item.type === 'product' ? 'Apothecary' : 'Signature Studio'}
        </span>
        <span className="mt-1 text-xs text-[#6E6257]">{item.category}</span>
      </div>
    </div>
  );
}
