import { Bookmark, Download, ExternalLink, LockOpen, Users } from 'lucide-react';
import { useState } from 'react';
import { ProductCard } from '../components/ProductCard';
import { useMarketplace } from '../context/MarketplaceContext';
import { isValidExternalUrl } from '../utils/admin';

export function LibraryPage() {
  const {
    products,
    unlockedIds,
    savedIds,
    followedHandles,
    creatorsByHandle,
    navigate,
    downloadProductFile,
  } = useMarketplace();

  const [tab, setTab] = useState<'unlocked' | 'saved' | 'following'>('unlocked');

  const unlockedProducts = products.filter((p) => unlockedIds.includes(p.id));
  const savedProducts = products.filter((p) => savedIds.includes(p.id));
  const followedCreators = followedHandles
    .map((h) => creatorsByHandle[h])
    .filter(Boolean);

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#21252C] dark:text-white">
            My Library
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Access your purchased downloads, saved listings, and followed creators.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-full bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 w-fit">
          <button
            type="button"
            onClick={() => setTab('unlocked')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'unlocked'
                ? 'bg-[#7A1424] text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#21252C] dark:hover:text-white'
            }`}
          >
            Unlocked ({unlockedProducts.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('saved')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'saved'
                ? 'bg-[#7A1424] text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#21252C] dark:hover:text-white'
            }`}
          >
            Saved ({savedProducts.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('following')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'following'
                ? 'bg-[#7A1424] text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#21252C] dark:hover:text-white'
            }`}
          >
            Following ({followedCreators.length})
          </button>
        </div>
      </div>

      {tab === 'unlocked' && (
        unlockedProducts.length === 0 ? (
          <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3">
            <LockOpen className="w-8 h-8 text-slate-400 mx-auto" />
            <h2 className="text-lg font-semibold text-[#21252C] dark:text-white">
              No unlocked products yet
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
              Products you purchase via mobile money or unlock for free will appear here for instant download anytime.
            </p>
            <button
              type="button"
              onClick={() => navigate('/browse')}
              className="mt-2 px-5 py-2.5 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold cursor-pointer"
            >
              Browse Marketplace
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {unlockedProducts.map((item) => (
              <div
                key={item.id}
                className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="text-xs font-medium text-[#7A1424] dark:text-[#F8951E]">
                    {item.category} · Unlocked
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate(`/product/${item.id}`)}
                    className="text-base font-bold text-[#21252C] dark:text-white hover:underline text-left cursor-pointer"
                  >
                    {item.title}
                  </button>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.deliveredContent.files.length > 0 && (
                      <>
                        {item.deliveredContent.files.length} downloadable{' '}
                        {item.deliveredContent.files.length === 1 ? 'file' : 'files'}
                      </>
                    )}
                    {item.deliveredContent.files.length > 0 &&
                      item.deliveredContent.externalUrl &&
                      isValidExternalUrl(item.deliveredContent.externalUrl) &&
                      ' · '}
                    {item.deliveredContent.externalUrl &&
                      isValidExternalUrl(item.deliveredContent.externalUrl) &&
                      'Access link ready'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {item.deliveredContent.externalUrl &&
                    isValidExternalUrl(item.deliveredContent.externalUrl) && (
                    <a
                      href={item.deliveredContent.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{item.deliveredContent.externalLinkLabel || 'Open Link'}</span>
                    </a>
                  )}
                  {item.deliveredContent.files.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const firstFile = item.deliveredContent.files[0];
                        if (firstFile) {
                          void downloadProductFile(item, firstFile);
                        }
                      }}
                      className={`px-4 py-2 rounded-[10px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                        item.deliveredContent.externalUrl &&
                        isValidExternalUrl(item.deliveredContent.externalUrl)
                          ? 'border border-slate-200 dark:border-slate-700 text-[#21252C] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
                          : 'bg-[#7A1424] hover:bg-[#5E0E1B] text-white'
                      }`}
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Files</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate(`/product/${item.id}`)}
                    className="px-4 py-2 rounded-[10px] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#21252C] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Open Page
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'saved' && (
        savedProducts.length === 0 ? (
          <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3">
            <Bookmark className="w-8 h-8 text-slate-400 mx-auto" />
            <h2 className="text-lg font-semibold text-[#21252C] dark:text-white">
              Nothing saved yet
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Tap the heart icon on any product or service to save it to your wishlist.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedProducts.map((product) => (
              <ProductCard key={product.id} product={product} variant="browse" />
            ))}
          </div>
        )
      )}

      {tab === 'following' && (
        followedCreators.length === 0 ? (
          <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3">
            <Users className="w-8 h-8 text-slate-400 mx-auto" />
            <h2 className="text-lg font-semibold text-[#21252C] dark:text-white">
              Not following any creators yet
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Follow creators to unlock free resources and track new releases.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {followedCreators.map((creator) => (
              <button
                key={creator.handle}
                type="button"
                onClick={() => navigate(`/creator/${creator.handle}`)}
                className="text-left p-5 rounded-2xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 hover:border-[#7A1424] dark:hover:border-[#F8951E] transition-colors flex items-center gap-3.5 cursor-pointer"
              >
                <span
                  className="w-11 h-11 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0"
                  style={{ backgroundColor: creator.accentColor }}
                >
                  {creator.initials}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#21252C] dark:text-white truncate">
                    {creator.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    @{creator.handle}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )
      )}
    </main>
  );
}
