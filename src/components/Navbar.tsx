import {
  ArrowRight,
  BookOpen,
  Compass,
  HelpCircle,
  Home,
  LayoutGrid,
  LogIn,
  LogOut,
  Menu,
  Moon,
  MoreHorizontal,
  Search,
  Settings,
  Sun,
  Tag,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import { countUnreadAdminRepliesForUser } from '../utils/account';
import {
  filterProductsByTitleOrCategory,
  formatPriceTzs,
  matchingMarketplaceCategories,
} from '../utils/marketplace';
import { BrandLogo } from './BrandLogo';
import { ProductCover } from './ProductCover';

export function Navbar() {
  const {
    currentPath,
    navigate,
    searchQuery,
    setSearchQuery,
    products,
    categories,
    creatorsByHandle,
    theme,
    toggleTheme,
    user,
    signOut,
    unlockedIds,
    setAccountModalOpen,
    userCreatorStatus,
    directMessages,
  } = useMarketplace();
  const pathname = currentPath.split('?')[0];

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const desktopSearchRef = useRef<HTMLDivElement | null>(null);
  const mobileSearchRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const trimmedQuery = searchQuery.trim();
  const unreadAdminCount = useMemo(
    () => countUnreadAdminRepliesForUser(directMessages, user?.email),
    [directMessages, user?.email]
  );

  const matchedCategories = useMemo(
    () => matchingMarketplaceCategories(searchQuery, categories),
    [searchQuery, categories]
  );

  const matchedProducts = useMemo(
    () => (trimmedQuery ? filterProductsByTitleOrCategory(products, searchQuery) : []),
    [products, searchQuery, trimmedQuery]
  );

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      const inDesktop = desktopSearchRef.current?.contains(target);
      const inMobile = mobileSearchRef.current?.contains(target);
      const inMenu = menuRef.current?.contains(target);
      if (!inDesktop && !inMobile) {
        setDropdownOpen(false);
      }
      if (!inMenu) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleSubmitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setDropdownOpen(false);
    setMobileSearchOpen(false);
    if (trimmedQuery) {
      navigate(`/browse?q=${encodeURIComponent(trimmedQuery)}`);
    } else {
      navigate('/browse');
    }
  };

  const handleSelectProduct = (productId: string) => {
    setDropdownOpen(false);
    setMobileSearchOpen(false);
    navigate(`/product/${productId}`);
  };

  const handleSelectCategory = (category: string) => {
    setSearchQuery('');
    setDropdownOpen(false);
    setMobileSearchOpen(false);
    navigate(`/browse?category=${encodeURIComponent(category)}`);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setDropdownOpen(false);
  };

  const renderSearchDropdown = () => {
    if (!dropdownOpen || trimmedQuery.length === 0) return null;

    return (
      <div
        role="region"
        aria-label="Search results"
        className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 rounded-2xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden"
      >
        {matchedCategories.length > 0 && (
          <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mr-1">
              Categories:
            </span>
            {matchedCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleSelectCategory(cat)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] text-xs font-semibold hover:bg-[#7A1424] hover:text-white transition-colors cursor-pointer"
              >
                <Tag className="w-3 h-3" />
                <span>{cat}</span>
              </button>
            ))}
          </div>
        )}

        {matchedProducts.length === 0 ? (
          <div className="p-5 text-center space-y-1">
            <p className="text-sm font-semibold text-[#21252C] dark:text-white">
              No products matching &ldquo;{trimmedQuery}&rdquo;
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Try another product title or category like Courses, E-books, or Games.
            </p>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-60 sm:max-h-80 overflow-y-auto">
              {matchedProducts.slice(0, 6).map((item) => {
                const creator = creatorsByHandle[item.creatorHandle];
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectProduct(item.id)}
                      className="w-full px-3.5 py-2.5 flex items-center gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                    >
                      <div className="w-12 h-9 rounded-lg overflow-hidden shrink-0 border border-slate-200/80 dark:border-slate-700/60">
                        <ProductCover product={item} compact />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#21252C] dark:text-white truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {item.category}
                          {creator ? ` · by ${creator.name}` : ''}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-[#7A1424] dark:text-[#F8951E] tabular-nums whitespace-nowrap shrink-0">
                        {formatPriceTzs(item)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <button
              type="button"
              onClick={() => {
                setDropdownOpen(false);
                setMobileSearchOpen(false);
                navigate(`/browse?q=${encodeURIComponent(trimmedQuery)}`);
              }}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900/80 border-t border-slate-200/80 dark:border-slate-800 text-xs font-semibold text-[#7A1424] dark:text-[#F8951E] hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between cursor-pointer"
            >
              <span>
                View all {matchedProducts.length} matching{' '}
                {matchedProducts.length === 1 ? 'listing' : 'listings'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </>
        )}
      </div>
    );
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0F141F]/95 backdrop-blur border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4 lg:gap-6">
          <div className="flex items-center gap-6 shrink-0">
            <a
              href="/store"
              onClick={(e) => {
                e.preventDefault();
                navigate('/store');
              }}
              className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7A1424] rounded-lg"
            >
              <BrandLogo />
            </a>

            <nav aria-label="Main navigation" className="hidden md:flex items-center gap-5">
              <a
                href="/browse"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/browse');
                }}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  pathname === '/browse'
                    ? 'text-[#7A1424] dark:text-[#F8951E]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#21252C] dark:hover:text-white'
                }`}
              >
                Browse
              </a>
              {user && (
                <>
                  <a
                    href="/library"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/library');
                    }}
                    className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                      pathname === '/library'
                        ? 'text-[#7A1424] dark:text-[#F8951E]'
                        : 'text-slate-600 dark:text-slate-300 hover:text-[#21252C] dark:hover:text-white'
                    }`}
                  >
                    Library ({unlockedIds.length})
                  </a>
                  <a
                    href="/profile"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/profile');
                    }}
                    className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                      pathname === '/profile'
                        ? 'text-[#7A1424] dark:text-[#F8951E]'
                        : 'text-slate-600 dark:text-slate-300 hover:text-[#21252C] dark:hover:text-white'
                    }`}
                  >
                    Profile
                  </a>
                </>
              )}
              <a
                href="/more"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/more');
                }}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  pathname === '/more' ||
                  pathname === '/about' ||
                  pathname === '/contact' ||
                  pathname === '/faq' ||
                  pathname === '/terms' ||
                  pathname === '/privacy' ||
                  pathname === '/updates'
                    ? 'text-[#7A1424] dark:text-[#F8951E]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#21252C] dark:hover:text-white'
                }`}
              >
                <span>More{unreadAdminCount > 0 ? ` (${unreadAdminCount})` : ''}</span>
              </a>
            </nav>
          </div>

          {/* Real-time Desktop Search Bar */}
          <div ref={desktopSearchRef} className="hidden md:block relative flex-1 max-w-md">
            <form onSubmit={handleSubmitSearch} className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                inputMode="search"
                role="searchbox"
                value={searchQuery}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setDropdownOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setDropdownOpen(false);
                  }
                }}
                placeholder="Search products by title or category..."
                aria-label="Search marketplace by title or category"
                className="w-full h-10 pl-10 pr-9 rounded-xl bg-slate-100/80 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-sm text-[#21252C] dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-[#151B26] focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E] transition-colors"
              />
              {trimmedQuery.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Clear navbar search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full inline-flex items-center justify-center text-slate-400 hover:text-[#7A1424] dark:hover:text-[#F8951E] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </form>
            {renderSearchDropdown()}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen((prev) => !prev);
                setDropdownOpen(true);
                setMenuOpen(false);
              }}
              aria-label="Toggle mobile search"
              aria-expanded={mobileSearchOpen}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {mobileSearchOpen ? (
                <X className="w-[18px] h-[18px] text-[#7A1424] dark:text-[#F8951E]" />
              ) : (
                <Search className="w-[18px] h-[18px]" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-[18px] h-[18px]" />
              ) : (
                <Moon className="w-[18px] h-[18px]" />
              )}
            </button>

            {!user && (
              <div className="hidden md:flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate(`/auth?mode=signin&next=${encodeURIComponent(currentPath)}`)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-[#21252C] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <User className="w-4 h-4" />
                  <span>Sign In</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/auth?mode=signup&next=%2Fprofile`)}
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#7A1424] hover:bg-[#5E0E1B] rounded-[10px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Get Started
                </button>
              </div>
            )}

            {/* Hamburger Navigation Menu matching Screenshot 2 */}
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="Open navigation menu"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-[#151B26] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {menuOpen ? <X className="w-[18px] h-[18px]" /> : <Menu className="w-[18px] h-[18px]" />}
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label="Account and navigation menu"
                  className="absolute right-0 top-[calc(100%+10px)] z-50 w-60 rounded-2xl bg-white dark:bg-[#151B26] border border-slate-200/90 dark:border-slate-800 shadow-2xl py-2 overflow-hidden"
                >
                  {user ? (
                    <>
                      <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
                        <p className="text-sm font-bold text-[#21252C] dark:text-white truncate">
                          {user.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {user.email}
                        </p>
                      </div>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          setAccountModalOpen(true);
                        }}
                        className="w-full px-4 py-3 flex items-center gap-3 text-sm font-medium text-[#21252C] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors text-left cursor-pointer"
                      >
                        <Settings className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                        <span>My Account</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          navigate('/profile');
                        }}
                        className="w-full px-4 py-3 flex items-center gap-3 text-sm font-medium text-[#21252C] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors text-left cursor-pointer"
                      >
                        <User className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                        <span>My Profile</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          navigate('/sell');
                        }}
                        className="w-full px-4 py-3 flex items-center justify-between gap-2 text-sm font-medium text-[#21252C] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors text-left cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-3">
                          <LayoutGrid className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                          <span>Seller Dashboard</span>
                        </span>
                        {userCreatorStatus === 'approved' && (
                          <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                            Active
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          navigate('/library');
                        }}
                        className="w-full px-4 py-3 flex items-center gap-3 text-sm font-medium text-[#21252C] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors text-left cursor-pointer"
                      >
                        <BookOpen className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                        <span>My Library</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          navigate('/more');
                        }}
                        className="w-full px-4 py-3 flex items-center justify-between gap-2 text-sm font-medium text-[#21252C] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors text-left cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-3">
                          <HelpCircle className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                          <span>More &amp; Support</span>
                        </span>
                        {unreadAdminCount > 0 && (
                          <span className="text-[11px] font-bold text-[#7A1424] dark:text-[#F8951E] tabular-nums">
                            {unreadAdminCount} new
                          </span>
                        )}
                      </button>

                      <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          signOut();
                          navigate('/store');
                        }}
                        className="w-full px-4 py-3 flex items-center gap-3 text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors text-left cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          navigate('/auth?mode=signin&next=%2Fprofile');
                        }}
                        className="w-full px-4 py-3 flex items-center gap-3 text-sm font-medium text-[#21252C] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors text-left cursor-pointer"
                      >
                        <LogIn className="w-4 h-4 text-slate-500" />
                        <span>Sign In</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          navigate('/auth?mode=signup&next=%2Fprofile');
                        }}
                        className="w-full px-4 py-3 flex items-center gap-3 text-sm font-medium text-[#7A1424] dark:text-[#F8951E] hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors text-left cursor-pointer"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>Create Account</span>
                      </button>
                      <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          navigate('/browse');
                        }}
                        className="w-full px-4 py-3 flex items-center gap-3 text-sm font-medium text-[#21252C] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors text-left cursor-pointer"
                      >
                        <Compass className="w-4 h-4 text-slate-500" />
                        <span>Browse Marketplace</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          navigate('/more');
                        }}
                        className="w-full px-4 py-3 flex items-center gap-3 text-sm font-medium text-[#21252C] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors text-left cursor-pointer"
                      >
                        <HelpCircle className="w-4 h-4 text-slate-500" />
                        <span>More &amp; Support</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Real-time Mobile Search Drawer */}
        {mobileSearchOpen && (
          <div
            ref={mobileSearchRef}
            className="md:hidden px-4 pb-3 pt-1 border-t border-slate-100 dark:border-slate-800/80 relative"
          >
            <form onSubmit={handleSubmitSearch} className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                inputMode="search"
                role="searchbox"
                autoFocus
                value={searchQuery}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setDropdownOpen(true);
                }}
                placeholder="Search products by title or category..."
                aria-label="Search marketplace mobile"
                className="w-full h-10 pl-10 pr-9 rounded-xl bg-slate-100/90 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-[#151B26] focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
              {trimmedQuery.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Clear mobile search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full inline-flex items-center justify-center text-slate-400 hover:text-[#7A1424] dark:hover:text-[#F8951E] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </form>
            {renderSearchDropdown()}
          </div>
        )}
      </header>

      <nav
        aria-label="Primary"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-white/95 dark:bg-[#0F141F]/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 px-1.5 py-1.5"
      >
        <div className="grid grid-cols-5 h-full gap-1">
          <button
            type="button"
            onClick={() => navigate('/store')}
            className={`min-h-[44px] flex flex-col items-center justify-center rounded-xl px-1 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
              pathname === '/' || pathname === '/store'
                ? 'bg-[#7A1424] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Home className="w-4 h-4 mb-0.5 shrink-0" />
            <span>Home</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/browse')}
            className={`min-h-[44px] flex flex-col items-center justify-center rounded-xl px-1 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
              pathname === '/browse'
                ? 'bg-[#7A1424] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Compass className="w-4 h-4 mb-0.5 shrink-0" />
            <span>Browse</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/library')}
            className={`min-h-[44px] flex flex-col items-center justify-center rounded-xl px-1 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
              pathname === '/library'
                ? 'bg-[#7A1424] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <BookOpen className="w-4 h-4 mb-0.5 shrink-0" />
            <span>Library</span>
          </button>
          <button
            type="button"
            onClick={() => navigate(user ? '/profile' : '/auth?mode=signin&next=%2Fprofile')}
            className={`min-h-[44px] flex flex-col items-center justify-center rounded-xl px-1 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
              pathname === '/auth' || pathname === '/profile' || pathname === '/sell'
                ? 'bg-[#7A1424] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <User className="w-4 h-4 mb-0.5 shrink-0" />
            <span>Profile</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/more')}
            className={`relative min-h-[44px] flex flex-col items-center justify-center rounded-xl px-1 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
              pathname === '/more' ||
              pathname === '/about' ||
              pathname === '/contact' ||
              pathname === '/faq' ||
              pathname === '/terms' ||
              pathname === '/privacy' ||
              pathname === '/updates'
                ? 'bg-[#7A1424] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <MoreHorizontal className="w-4 h-4 mb-0.5 shrink-0" />
            <span>More</span>
            {unreadAdminCount > 0 && (
              <span
                aria-label={`${unreadAdminCount} unread admin replies`}
                className="absolute top-1 right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#F8951E] text-[#151B26] text-[10px] font-bold flex items-center justify-center tabular-nums"
              >
                {unreadAdminCount}
              </span>
            )}
          </button>
        </div>
      </nav>
    </>
  );
}
