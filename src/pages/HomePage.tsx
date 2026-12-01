import { ChevronDown, ChevronLeft, ChevronRight, FileText, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { HomeImageCarousel } from '../components/HomeImageCarousel';
import { ProductCard } from '../components/ProductCard';
import { useMarketplace } from '../context/MarketplaceContext';
import type { ProductCategory } from '../types/marketplace';
import {
  filterProducts,
  filterProductsByTitleOrCategory,
  HOME_INITIAL_POST_LIMIT,
  MARKETPLACE_CATEGORIES,
  paginateHomeFeed,
} from '../utils/marketplace';

type HomeFeedTab = 'discover' | 'explore';
type ExploreContentKind = 'products' | 'posts';

export function HomePage() {
  const {
    products,
    posts,
    followedHandles,
    creatorsByHandle,
    carouselSlides,
    navigate,
    searchQuery,
    setSearchQuery,
  } = useMarketplace();
  const [activeTab, setActiveTab] = useState<HomeFeedTab>('discover');
  const [exploreKind, setExploreKind] = useState<ExploreContentKind>('products');
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'All'>('All');
  const [quickQuery, setQuickQuery] = useState('');
  const [discoverLimit, setDiscoverLimit] = useState(HOME_INITIAL_POST_LIMIT);
  const [exploreProductsLimit, setExploreProductsLimit] = useState(HOME_INITIAL_POST_LIMIT);
  const [explorePostsLimit, setExplorePostsLimit] = useState(HOME_INITIAL_POST_LIMIT);
  const creatorsStripRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setExploreProductsLimit(HOME_INITIAL_POST_LIMIT);
    setExplorePostsLimit(HOME_INITIAL_POST_LIMIT);
  }, [quickQuery, selectedCategory]);

  const activeCarouselSlides = useMemo(
    () => carouselSlides.filter((s) => s.active),
    [carouselSlides]
  );

  // Prioritize products from followed creators; fill with featured creator items if user follows none yet
  const followedFeedProducts = useMemo(() => {
    const followed = products.filter((p) => followedHandles.includes(p.creatorHandle));
    if (followed.length >= 4) {
      return followed;
    }
    const preferredOrder = [
      'kutengeneza-animation-kwa-ai',
      'smartphone-graphics-design-course',
      'capcut-pro-unlocked-new',
      'telegram-bot-python-level-2',
      'matangazo-ya-ai-masterclass-2026',
      'mafunzo-ya-kulipwa-youtube',
    ];
    const ranked = [
      ...followed,
      ...preferredOrder
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
      ...products,
    ];
    const seen = new Set<string>();
    return ranked.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    }).slice(0, 8);
  }, [products, followedHandles]);

  const activeGlobalSearch = searchQuery.trim();
  const navbarFilteredProducts = useMemo(
    () =>
      activeGlobalSearch
        ? filterProductsByTitleOrCategory(products, activeGlobalSearch)
        : products,
    [products, activeGlobalSearch]
  );

  const exploreProducts = useMemo(
    () =>
      filterProducts(navbarFilteredProducts, creatorsByHandle, {
        query: quickQuery,
        category: selectedCategory,
      }),
    [navbarFilteredProducts, creatorsByHandle, quickQuery, selectedCategory]
  );

  const explorePosts = useMemo(() => {
    const q = (activeGlobalSearch || quickQuery).trim().toLowerCase();
    if (!q) return posts;
    return posts.filter((post) =>
      `${post.title} ${post.excerpt} ${post.authorName} ${post.category}`.toLowerCase().includes(q)
    );
  }, [posts, quickQuery, activeGlobalSearch]);

  const discoverPage = useMemo(
    () => paginateHomeFeed(navbarFilteredProducts, discoverLimit, HOME_INITIAL_POST_LIMIT),
    [navbarFilteredProducts, discoverLimit]
  );

  const exploreProductsPage = useMemo(
    () => paginateHomeFeed(exploreProducts, exploreProductsLimit, HOME_INITIAL_POST_LIMIT),
    [exploreProducts, exploreProductsLimit]
  );

  const explorePostsPage = useMemo(
    () => paginateHomeFeed(explorePosts, explorePostsLimit, HOME_INITIAL_POST_LIMIT),
    [explorePosts, explorePostsLimit]
  );

  const scrollCreatorsStrip = (direction: 'left' | 'right') => {
    if (!creatorsStripRef.current) return;
    const offset = direction === 'left' ? -260 : 260;
    creatorsStripRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  return (
    <main className="pb-12">
      {/* Top Featured Image Carousel */}
      <HomeImageCarousel slides={activeCarouselSlides} />

      {/* From Creators You Follow Horizontal Image Card Carousel */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 sm:pt-9">
        <div className="flex items-center justify-between gap-4 mb-3.5">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[#21252C] dark:text-white">
            From Creators You Follow
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollCreatorsStrip('left')}
              aria-label="Scroll creators left"
              className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B26] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollCreatorsStrip('right')}
              aria-label="Scroll creators right"
              className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B26] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/browse')}
              className="ml-1 inline-flex items-center gap-0.5 text-xs sm:text-sm font-semibold text-[#7A1424] dark:text-[#F8951E] hover:underline whitespace-nowrap cursor-pointer"
            >
              <span>View all</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div
          ref={creatorsStripRef}
          className="flex gap-3 sm:gap-4 overflow-x-auto snap-x pb-2 -mx-4 px-4 sm:mx-0 sm:px-0"
        >
          {followedFeedProducts.map((product) => (
            <div key={product.id} className="w-[254px] sm:w-[280px] shrink-0 snap-start">
              <ProductCard product={product} variant="followStrip" />
            </div>
          ))}
        </div>
      </section>

      {/* Discover / Explore Segmented Control + Feed Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Home feed view"
            className="inline-flex items-center p-1 rounded-xl bg-slate-200/75 dark:bg-slate-800/80 w-fit"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'discover'}
              onClick={() => setActiveTab('discover')}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'discover'
                  ? 'bg-white dark:bg-[#151B26] text-[#7A1424] dark:text-[#F8951E] shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-[#21252C] dark:hover:text-white'
              }`}
            >
              Discover
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'explore'}
              onClick={() => setActiveTab('explore')}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'explore'
                  ? 'bg-white dark:bg-[#151B26] text-[#7A1424] dark:text-[#F8951E] shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-[#21252C] dark:hover:text-white'
              }`}
            >
              Explore
            </button>
          </div>

          {activeTab === 'explore' && (
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  placeholder="Filter products or posts..."
                  aria-label="Filter explore feed"
                  className="h-9 w-52 sm:w-64 pl-8 pr-3 rounded-lg bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-xs text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                />
              </div>

              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/75 dark:bg-slate-800/80">
                <button
                  type="button"
                  onClick={() => setExploreKind('products')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    exploreKind === 'products'
                      ? 'bg-white dark:bg-[#151B26] text-[#7A1424] dark:text-[#F8951E] shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Products ({products.length})
                </button>
                <button
                  type="button"
                  onClick={() => setExploreKind('posts')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    exploreKind === 'posts'
                      ? 'bg-white dark:bg-[#151B26] text-[#7A1424] dark:text-[#F8951E] shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Posts ({posts.length})
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Category Filter Bar when Explore -> Products */}
        {activeTab === 'explore' && exploreKind === 'products' && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {(['All', ...MARKETPLACE_CATEGORIES] as const).map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  selectedCategory === category
                    ? 'bg-[#7A1424] text-white border-transparent'
                    : 'bg-white dark:bg-[#151B26] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-[#7A1424] dark:hover:border-[#F8951E]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        )}

        {activeGlobalSearch && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-[#151B26] border border-[#7A1424]/25 dark:border-[#F8951E]/30 text-xs">
            <span className="text-slate-600 dark:text-slate-300">
              Showing{' '}
              <span className="font-bold text-[#7A1424] dark:text-[#F8951E]">
                {navbarFilteredProducts.length}
              </span>{' '}
              {navbarFilteredProducts.length === 1 ? 'listing' : 'listings'} matching &ldquo;
              {activeGlobalSearch}&rdquo;
            </span>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="font-semibold text-[#7A1424] dark:text-[#F8951E] hover:underline cursor-pointer"
            >
              Clear search
            </button>
          </div>
        )}

        {/* Feed Grid Content */}
        {activeTab === 'discover' ? (
          navbarFilteredProducts.length === 0 ? (
            <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-[#21252C] dark:text-white">
                No products match &ldquo;{activeGlobalSearch}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs font-semibold text-[#7A1424] dark:text-[#F8951E] hover:underline cursor-pointer"
              >
                Clear search
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
                {discoverPage.visibleItems.map((product) => (
                  <ProductCard key={product.id} product={product} variant="home" />
                ))}
              </div>
              {discoverPage.hasMore && (
                <div className="pt-3 flex justify-center">
                  <button
                    type="button"
                    onClick={() =>
                      setDiscoverLimit((prev) => prev + HOME_INITIAL_POST_LIMIT)
                    }
                    className="px-6 py-2.5 rounded-xl bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm border border-[#F8951E]/40 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>Explore More</span>
                    <ChevronDown className="w-4 h-4 text-[#F8951E]" />
                  </button>
                </div>
              )}
            </>
          )
        ) : exploreKind === 'products' ? (
          exploreProducts.length === 0 ? (
            <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-[#21252C] dark:text-white">
                No products match your filter
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setQuickQuery('');
                }}
                className="text-xs font-semibold text-[#7A1424] dark:text-[#F8951E] hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
                {exploreProductsPage.visibleItems.map((product) => (
                  <ProductCard key={product.id} product={product} variant="home" />
                ))}
              </div>
              {exploreProductsPage.hasMore && (
                <div className="pt-3 flex justify-center">
                  <button
                    type="button"
                    onClick={() =>
                      setExploreProductsLimit((prev) => prev + HOME_INITIAL_POST_LIMIT)
                    }
                    className="px-6 py-2.5 rounded-xl bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm border border-[#F8951E]/40 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>Explore More</span>
                    <ChevronDown className="w-4 h-4 text-[#F8951E]" />
                  </button>
                </div>
              )}
            </>
          )
        ) : explorePosts.length === 0 ? (
          <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No published creator posts match your query.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {explorePostsPage.visibleItems.map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() =>
                    navigate(
                      post.authorHandle !== 'admin'
                        ? `/creator/${post.authorHandle}`
                        : '/updates'
                    )
                  }
                  className="w-full text-left group bg-white dark:bg-[#151B26] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-1.5 flex flex-col hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer"
                >
                  <div className="rounded-xl bg-gradient-to-br from-slate-100 to-slate-200/70 dark:from-slate-800 dark:to-slate-900 p-4 flex flex-col justify-between min-h-[120px] w-full">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-[#7A1424] dark:text-[#F8951E]">
                        {post.category}
                      </span>
                      <FileText className="w-4 h-4 text-slate-400" />
                    </div>
                    <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                      {post.excerpt}
                    </p>
                  </div>
                  <div className="mt-1.5 rounded-xl bg-slate-50/85 dark:bg-slate-900/55 px-3 py-2.5 flex-1 flex flex-col justify-center w-full">
                    <h3 className="text-sm sm:text-[15px] font-bold text-[#21252C] dark:text-white leading-snug line-clamp-2 group-hover:text-[#7A1424] dark:group-hover:text-[#F8951E]">
                      {post.title}
                    </h3>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {post.authorName} · {post.publishedAt}
                    </p>
                  </div>
                </button>
              ))}
            </div>
            {explorePostsPage.hasMore && (
              <div className="pt-3 flex justify-center">
                <button
                  type="button"
                  onClick={() =>
                    setExplorePostsLimit((prev) => prev + HOME_INITIAL_POST_LIMIT)
                  }
                  className="px-6 py-2.5 rounded-xl bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm border border-[#F8951E]/40 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>Explore More</span>
                  <ChevronDown className="w-4 h-4 text-[#F8951E]" />
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
