import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import type { CarouselSlide } from '../types/marketplace';
import {
  getNextCarouselIndex,
  getPrevCarouselIndex,
} from '../utils/marketplace';
import { ProductCover } from './ProductCover';

interface HomeImageCarouselProps {
  slides: CarouselSlide[];
}

export function HomeImageCarousel({ slides }: HomeImageCarouselProps) {
  const { allProducts, navigate } = useMarketplace();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeIndex = slides.length > 0 ? activeIndex % slides.length : 0;

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => getNextCarouselIndex(prev, slides.length));
    }, 5200);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  if (slides.length === 0) return null;

  const activeSlide = slides[safeIndex];
  const linkedProduct = activeSlide.productId
    ? allProducts.find((p) => p.id === activeSlide.productId)
    : undefined;

  return (
    <section
      aria-label="Featured products carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-6"
    >
      <div className="relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs aspect-[4/3] sm:aspect-[21/9] lg:aspect-[24/9]">
        {slides.map((slide, idx) => {
          const isActive = idx === safeIndex;
          const slideProduct = slide.productId
            ? allProducts.find((p) => p.id === slide.productId)
            : undefined;
          return (
            <div
              key={slide.id}
              aria-hidden={!isActive}
              className={`absolute inset-0 transition-opacity duration-300 ${
                isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              {slide.imageUrl ? (
                <img
                  src={slide.imageUrl}
                  alt={slide.title}
                  className="w-full h-full object-cover"
                />
              ) : slideProduct ? (
                <ProductCover product={slideProduct} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#7A1424] to-[#2B060C]" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/75 to-slate-950/20" />
              <div className="hidden sm:block absolute inset-0 bg-gradient-to-r from-slate-950/75 via-slate-950/30 to-transparent" />
            </div>
          );
        })}

        {/* Slide Content Overlay */}
        <div className="relative z-20 h-full flex flex-col justify-end p-5 pr-16 sm:p-8 sm:pr-28 lg:p-10 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-white/90 font-medium drop-shadow-xs">
            {activeSlide.category && <span>{activeSlide.category}</span>}
            {activeSlide.authorName && (
              <>
                {activeSlide.category && <span aria-hidden="true">·</span>}
                <span>by {activeSlide.authorName}</span>
              </>
            )}
            {activeSlide.priceLabel && (
              <>
                {(activeSlide.category || activeSlide.authorName) && (
                  <span aria-hidden="true">·</span>
                )}
                <span className="font-mono tabular-nums font-semibold text-white">
                  {activeSlide.priceLabel}
                </span>
              </>
            )}
          </div>

          <h1 className="mt-1.5 text-xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white leading-tight text-balance line-clamp-2 drop-shadow-sm">
            {activeSlide.title}
          </h1>

          {activeSlide.subtitle && (
            <p className="mt-2 hidden sm:block text-sm text-white/85 line-clamp-2 max-w-xl">
              {activeSlide.subtitle}
            </p>
          )}

          <div className="mt-3.5 sm:mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                navigate(linkedProduct ? `/product/${linkedProduct.id}` : '/browse')
              }
              className="px-4 py-2 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm border border-[#F8951E]/50"
            >
              <span>{activeSlide.ctaLabel || 'Explore Item'}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#F8951E]" />
            </button>
          </div>
        </div>

        {/* Prev / Next Arrow Controls */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() =>
                setActiveIndex((prev) => getPrevCarouselIndex(prev, slides.length))
              }
              aria-label="Previous featured slide"
              className="absolute z-20 right-14 top-4 sm:top-5 w-9 h-9 rounded-full bg-black/45 hover:bg-[#7A1424] text-white backdrop-blur-xs flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                setActiveIndex((prev) => getNextCarouselIndex(prev, slides.length))
              }
              aria-label="Next featured slide"
              className="absolute z-20 right-4 top-4 sm:top-5 w-9 h-9 rounded-full bg-black/45 hover:bg-[#7A1424] text-white backdrop-blur-xs flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Slide Indicators */}
            <div
              role="tablist"
              aria-label="Featured slides"
              className="absolute z-20 right-5 bottom-5 flex items-center gap-1.5"
            >
              {slides.map((slide, idx) => {
                const selected = idx === safeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-label={`Slide ${idx + 1}: ${slide.title}`}
                    onClick={() => setActiveIndex(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      selected ? 'w-6 bg-[#F8951E]' : 'w-2 bg-white/45 hover:bg-white/75'
                    }`}
                  />
                );
              })}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

