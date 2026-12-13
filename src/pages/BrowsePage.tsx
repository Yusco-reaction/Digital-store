import { ChevronDown, LayoutGrid, List, Rows3, Search, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ProductCard } from '../components/ProductCard';
import { ProductCover } from '../components/ProductCover';
import { useMarketplace } from '../context/MarketplaceContext';
import type { ListingKind, ProductCategory } from '../types/marketplace';
import {
  filterProducts,
  getListingKindLabel,
  LISTING_KIND_OPTIONS,
  MAX_POPULAR_SLOTS,
  selectPopularProducts,
} from '../utils/marketplace';

type ViewMode = 'grid' | 'list' | 'compact';
type BrowseKindFilter = 'all' | 'products_group' | 'services_group' | ListingKind;

export function BrowsePage() {
  const {
    currentPath,
    navigate,
    products,
    categories,
    creatorsByHandle,
    searchQuery,
    setSearchQuery,
  } = useMarketplace();

  const urlParams = useMemo(() => {
    const queryStr = currentPath.includes('?') ? currentPath.split('?')[1] : '';
    return new URLSearchParams(queryStr);
  }, [currentPath]);

  const [category, setCategory] = useState<ProductCategory | 'All'>(
    (urlParams.get('category') as ProductCategory | 'All') || 'All'
  );
  const [kind, setKind] = useState<BrowseKindFilter>(
    (urlParams.get('type') as BrowseKindFilter) || 'all'
  );
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [filterOpen, setFilterOpen] = useState(false);
  const filterMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const nextQ = urlParams.get('q');
    const nextCat = (urlParams.get('category') as ProductCategory | 'All') || 'All';
    const nextType = (urlParams.get('type') as BrowseKindFilter) || 'all';
    if (nextQ !== null) {
      setSearchQuery(nextQ);
    }
    setCategory(nextCat);
    setKind(nextType);
  }, [urlParams, setSearchQuery]);

  useEffect(() => {
    if (!filterOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (filterMenuRef.current && !filterMenuRef.current.contains(event.target as Node)) {
        setFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [filterOpen]);

  const trending = useMemo(
    () => selectPopularProducts(products, 6, MAX_POPULAR_SLOTS),
    [products]
  );

  const filtered = useMemo(
    () => filterProducts(products, creatorsByHandle, { query: searchQuery, category, kind }),
    [products, creatorsByHandle, searchQuery, category, kind]
  );

  const resetFilters = () => {
    setSearchQuery('');
    setCategory('All');
    setKind('all');
    setFilterOpen(false);
    navigate('/browse');
  };

  const hasActiveFilter = category !== 'All' || kind !== 'all';

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-6 space-y-5">
      {/* Most Popular Posts (6+ desktop grid, no number badges) */}
      {trending.length > 0 && (
        <section aria-label="Most Popular Post" className="space-y-2.5">
          <h2 className="text-sm sm:text-base font-bold text-[#21252C] dark:text-white tracking-tight">
            Most Popular Post
          </h2>
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
            {trending.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(`/product/${item.id}`)}
                className="group relative text-left w-full cursor-pointer"
              >
                <div className="w-full aspect-[16/10] rounded-xl overflow-hidden bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 shadow-xs">
                  <ProductCover
                    product={item}
                    compact
                    className="group-hover:scale-105 transition-transform duration-200"
                  />
                </div>
                <p className="mt-1.5 text-xs font-semibold text-[#21252C] dark:text-slate-200 leading-snug line-clamp-2 group-hover:text-[#7A1424] dark:group-hover:text-[#F8951E]">
                  {item.title}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Search & Category Filter Bar */}
      <section className="space-y-4">
        <div
          ref={filterMenuRef}
          className="relative bg-white dark:bg-[#151B26] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-2 shadow-xs"
        >
          <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0F141F] overflow-hidden">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search..."
                aria-label="Search digital products and services"
                className="w-full h-11 pl-10 pr-3 bg-transparent text-sm text-[#21252C] dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            <div className="w-px h-7 bg-slate-200 dark:bg-slate-700/80 shrink-0" />

            <button
              type="button"
              onClick={() => setFilterOpen((prev) => !prev)}
              aria-label="Filter by category or listing type"
              aria-expanded={filterOpen}
              className={`h-11 px-3.5 flex items-center gap-1 transition-colors shrink-0 cursor-pointer ${
                hasActiveFilter
                  ? 'text-[#7A1424] dark:text-[#F8951E] bg-[#7A1424]/10 dark:bg-[#F8951E]/15'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  filterOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          {filterOpen && (
            <div
              role="menu"
              aria-label="Category and listing type filter options"
              className="absolute right-2 top-[calc(100%+6px)] z-30 w-64 sm:w-[440px] max-h-[75vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 shadow-lg p-2.5 grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              <div className="space-y-0.5">
                <p className="px-2.5 pt-1 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Categories
                </p>
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={category === 'All'}
                  onClick={() => {
                    setCategory('All');
                    setFilterOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    category === 'All'
                      ? 'bg-[#7A1424] text-white'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  All Categories
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    role="menuitemradio"
                    aria-checked={category === cat}
                    onClick={() => {
                      setCategory(cat);
                      setFilterOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                      category === cat
                        ? 'bg-[#7A1424] text-white font-semibold'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="border-t sm:border-t-0 sm:border-l border-slate-100 dark:border-slate-800 pt-2 sm:pt-0 sm:pl-3 space-y-0.5">
                <p className="px-2.5 pt-1 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Listing Type
                </p>
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={kind === 'all'}
                  onClick={() => {
                    setKind('all');
                    setFilterOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    kind === 'all'
                      ? 'bg-[#7A1424] text-white'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  All Listing Types
                </button>
                {LISTING_KIND_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={kind === opt.id}
                    onClick={() => {
                      setKind(opt.id);
                      setFilterOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                      kind === opt.id
                        ? 'bg-[#7A1424] text-white font-semibold'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Type Segmented Tabs & View Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center p-1 rounded-full bg-slate-100/90 dark:bg-[#151B26] border border-slate-200/90 dark:border-slate-800">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'products_group', label: 'Products' },
                { id: 'services_group', label: 'Services' },
              ] as const
            ).map((tab) => {
              const active = kind === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setKind(tab.id)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#7A1424] dark:bg-slate-800 dark:text-[#F8951E] shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-[#21252C] dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center p-1 rounded-full bg-white dark:bg-[#151B26] border border-slate-200/90 dark:border-slate-800 shadow-2xs">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[#7A1424] text-white'
                  : 'text-slate-500 hover:text-[#21252C] dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#7A1424] text-white'
                  : 'text-slate-500 hover:text-[#21252C] dark:hover:text-white'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('compact')}
              aria-label="Compact view"
              aria-pressed={viewMode === 'compact'}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                viewMode === 'compact'
                  ? 'bg-[#7A1424] text-white'
                  : 'text-slate-500 hover:text-[#21252C] dark:hover:text-white'
              }`}
            >
              <Rows3 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {(hasActiveFilter || searchQuery.trim().length > 0) && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span>
              Showing {filtered.length} {filtered.length === 1 ? 'result' : 'results'}
              {category !== 'All' ? ` in ${category}` : ''}
              {kind !== 'all'
                ? ` · ${
                    kind === 'products_group'
                      ? 'Products'
                      : kind === 'services_group'
                        ? 'Services'
                        : getListingKindLabel(kind)
                  }`
                : ''}
              {searchQuery.trim() ? ` for "${searchQuery.trim()}"` : ''}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-semibold text-[#7A1424] dark:text-[#F8951E] hover:underline cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear filters</span>
            </button>
          </div>
        )}
      </section>

      {/* Listings Feed */}
      <section aria-label="Marketplace listings">
        {filtered.length === 0 ? (
          <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center">
            <h3 className="text-lg font-semibold text-[#21252C] dark:text-white">
              No matching products found
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Try clearing your filters or searching a different keyword.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 px-5 py-2.5 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : viewMode === 'list' ? (
          <div data-view-mode="list" className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} variant="list" />
            ))}
          </div>
        ) : viewMode === 'compact' ? (
          <div data-view-mode="compact" className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} variant="compact" />
            ))}
          </div>
        ) : (
          <div data-view-mode="grid" className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-5">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} variant="browse" />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
