import { Eye, Heart } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import type { Product } from '../types/marketplace';
import {
  formatPriceTzs,
  formatVisitors,
  getListingKindShortLabel,
} from '../utils/marketplace';
import { ProductCover } from './ProductCover';

interface ProductCardProps {
  product: Product;
  variant?: 'home' | 'browse' | 'list' | 'compact' | 'followStrip';
}

export function ProductCard({ product, variant = 'home' }: ProductCardProps) {
  const { navigate, savedIds, toggleSaveProduct } = useMarketplace();
  const priceLabel = formatPriceTzs(product);
  const isSaved = savedIds.includes(product.id);
  const productHref = `/product/${product.id}`;

  const openProduct = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    navigate(productHref);
  };

  const renderHeartButton = (size: 'sm' | 'md' = 'md', extraClass = '') => (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        toggleSaveProduct(product.id);
      }}
      aria-label={isSaved ? `Remove ${product.title} from wishlist` : `Add ${product.title} to wishlist`}
      aria-pressed={isSaved}
      title={isSaved ? 'Remove from wishlist' : 'Add to wishlist'}
      className={`${
        size === 'sm' ? 'w-7 h-7' : 'w-8 h-8'
      } rounded-full inline-flex items-center justify-center transition-all cursor-pointer shrink-0 ${
        isSaved
          ? 'bg-[#7A1424] text-white dark:bg-[#F8951E] dark:text-[#11151E] shadow-xs'
          : 'bg-white/90 dark:bg-slate-900/90 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80 hover:text-[#7A1424] dark:hover:text-[#F8951E]'
      } ${extraClass}`}
    >
      <Heart className={`${size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} ${isSaved ? 'fill-current' : ''}`} />
    </button>
  );

  // Horizontal card for Home "From Creators You Follow":
  // Left thumbnail | Right top: Title (even partially truncated) + Wishlist heart | Right bottom: Price / FREE
  if (variant === 'followStrip') {
    return (
      <article className="w-full h-full group bg-white dark:bg-[#151B26] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-2 flex items-center gap-3 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-sm transition-all">
        <a
          href={productHref}
          onClick={openProduct}
          className="relative w-[70px] h-[70px] sm:w-[76px] sm:h-[76px] rounded-xl overflow-hidden shrink-0 bg-slate-100 dark:bg-slate-900"
        >
          <ProductCover
            product={product}
            compact
            badgeInset
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
          />
        </a>

        <div className="flex-1 min-w-0 flex flex-col justify-between gap-1.5 min-h-[70px] sm:min-h-[76px] py-0.5">
          <div className="flex items-start justify-between gap-2">
            <a href={productHref} onClick={openProduct} className="min-w-0 flex-1">
              <h3 className="text-[13px] sm:text-sm font-bold text-[#21252C] dark:text-white leading-snug line-clamp-2 group-hover:text-[#7A1424] dark:group-hover:text-[#F8951E] transition-colors">
                {product.title}
              </h3>
            </a>
            {renderHeartButton('sm')}
          </div>

          <div className="flex items-center">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] text-[11px] sm:text-xs font-bold tabular-nums whitespace-nowrap">
              {priceLabel}
            </span>
          </div>
        </div>
      </article>
    );
  }

  if (variant === 'list') {
    const kindLabel = getListingKindShortLabel(product.kind).toUpperCase();
    return (
      <article className="w-full group bg-white dark:bg-[#151B26] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-2 sm:p-2.5 flex flex-row items-stretch gap-2.5 sm:gap-3.5 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-sm transition-all">
        <a
          href={productHref}
          onClick={openProduct}
          className="relative w-[40%] max-w-[165px] sm:w-48 sm:max-w-none min-h-[128px] sm:min-h-[144px] rounded-xl overflow-hidden shrink-0 bg-slate-100 dark:bg-slate-900"
        >
          <ProductCover
            product={product}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
          />
        </a>
        <div className="flex-1 min-w-0 rounded-xl bg-slate-50/85 dark:bg-slate-900/55 px-3 py-2.5 sm:p-3.5 flex flex-col justify-between gap-2">
          <div className="flex items-start justify-between gap-2">
            <a href={productHref} onClick={openProduct} className="min-w-0 flex-1">
              <h3 className="text-[14px] sm:text-base font-bold text-[#21252C] dark:text-white leading-snug line-clamp-2 group-hover:text-[#7A1424] dark:group-hover:text-[#F8951E] transition-colors">
                {product.title}
              </h3>
              <p className="mt-1 text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                {product.shortDescription}
              </p>
            </a>
            {renderHeartButton('sm')}
          </div>

          <div className="space-y-1.5 pt-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] text-xs font-bold tabular-nums whitespace-nowrap">
                {priceLabel}
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {kindLabel}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>Visitors {formatVisitors(product.views)}</span>
            </div>
          </div>
        </div>
      </article>
    );
  }

  // Distinct compact horizontal row view (Browse 3rd view style)
  if (variant === 'compact') {
    const kindLabel = getListingKindShortLabel(product.kind);
    return (
      <article className="w-full group bg-white dark:bg-[#151B26] border border-slate-200/90 dark:border-slate-800 rounded-xl p-2 sm:p-2.5 flex items-center gap-3 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs transition-all">
        <a
          href={productHref}
          onClick={openProduct}
          className="relative w-16 h-16 sm:w-20 sm:h-16 rounded-lg overflow-hidden shrink-0 bg-slate-100 dark:bg-slate-900"
        >
          <ProductCover
            product={product}
            compact
            badgeInset
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
          />
        </a>

        <a href={productHref} onClick={openProduct} className="min-w-0 flex-1">
          <h3 className="text-sm font-bold text-[#21252C] dark:text-white leading-snug truncate group-hover:text-[#7A1424] dark:group-hover:text-[#F8951E] transition-colors">
            {product.title}
          </h3>
          <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 overflow-hidden whitespace-nowrap">
            <span className="font-medium truncate">{product.category}</span>
            <span aria-hidden="true" className="shrink-0">·</span>
            <span className="shrink-0">{kindLabel}</span>
            <span aria-hidden="true" className="shrink-0">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums shrink-0">
              <Eye className="w-3 h-3" />
              {formatVisitors(product.views)}
            </span>
          </div>
        </a>

        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2.5 py-1 rounded-lg bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] text-xs font-bold tabular-nums whitespace-nowrap">
            {priceLabel}
          </span>
          {renderHeartButton('sm')}
        </div>
      </article>
    );
  }

  // Matches the crisp rounded frame + inset image + soft bottom title surface from the reference screenshot
  if (variant === 'home') {
    return (
      <article className="relative w-full group bg-white dark:bg-[#151B26] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-1.5 flex flex-col hover:-translate-y-0.5 hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-200">
        <div className="relative w-full rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-900 aspect-[4/3]">
          <a href={productHref} onClick={openProduct} className="block w-full h-full">
            <ProductCover
              product={product}
              className="group-hover:scale-[1.02] transition-transform duration-200"
            />
          </a>
          <span className="pointer-events-none absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-md bg-slate-950/85 text-white text-[11px] sm:text-xs font-semibold tabular-nums backdrop-blur-xs">
            {priceLabel}
          </span>
          {renderHeartButton('sm', 'absolute top-2 right-2 z-10 backdrop-blur-xs')}
        </div>

        <a
          href={productHref}
          onClick={openProduct}
          className="mt-1.5 rounded-xl bg-slate-50/85 dark:bg-slate-900/55 px-2.5 sm:px-3 py-2.5 flex-1 flex items-center w-full min-h-[56px]"
        >
          <h3 className="text-[13px] sm:text-[15px] font-bold text-[#21252C] dark:text-white leading-snug line-clamp-2 group-hover:text-[#7A1424] dark:group-hover:text-[#F8951E] transition-colors">
            {product.title}
          </h3>
        </a>
      </article>
    );
  }

  return (
    <article className="relative w-full group bg-white dark:bg-[#151B26] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-1.5 flex flex-col hover:-translate-y-0.5 hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-200">
      <div className="relative w-full rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-900 aspect-[4/3]">
        <a href={productHref} onClick={openProduct} className="block w-full h-full">
          <ProductCover
            product={product}
            className="group-hover:scale-[1.02] transition-transform duration-200"
          />
        </a>
        <span className="pointer-events-none absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-md bg-[#7A1424]/92 text-white text-xs font-semibold tabular-nums backdrop-blur-xs border border-[#F8951E]/35">
          {priceLabel}
        </span>
        {renderHeartButton('sm', 'absolute top-2 right-2 z-10 backdrop-blur-xs')}
      </div>

      <a
        href={productHref}
        onClick={openProduct}
        className="p-3 flex-1 flex flex-col justify-between gap-2 w-full"
      >
        <div>
          <h3 className="text-[15px] font-bold text-[#21252C] dark:text-white leading-snug line-clamp-2 group-hover:text-[#7A1424] dark:group-hover:text-[#F8951E] transition-colors">
            {product.title}
          </h3>
          <p className="mt-1.5 text-[13px] text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
            {product.shortDescription}
          </p>
        </div>

        <div className="pt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          <Eye className="w-3.5 h-3.5" />
          <span>Visitors {formatVisitors(product.views)}</span>
        </div>
      </a>
    </article>
  );
}
