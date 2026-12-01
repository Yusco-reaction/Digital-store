import { ArrowLeft, CheckCircle2, UserCheck, UserPlus } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useMarketplace } from '../context/MarketplaceContext';

export function CreatorProfilePage({ handle }: { handle: string }) {
  const {
    creatorsByHandle,
    products,
    posts,
    navigate,
    user,
    followedHandles,
    toggleFollowCreator,
  } = useMarketplace();

  const creator = creatorsByHandle[handle];
  if (!creator) {
    return (
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#21252C] dark:text-white">Creator not found</h1>
        <button
          type="button"
          onClick={() => navigate('/browse')}
          className="mt-6 px-5 py-2.5 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold cursor-pointer"
        >
          Browse Marketplace
        </button>
      </main>
    );
  }

  const isAdminProfile = creator.handle === 'ibnrashidy';
  const creatorProducts = products.filter((p) => p.creatorHandle === creator.handle);
  const creatorPosts = posts.filter(
    (p) => p.authorHandle === creator.handle || (isAdminProfile && p.authorHandle === 'admin')
  );
  const isFollowing = followedHandles.includes(creator.handle);

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <button
        type="button"
        onClick={() => navigate('/browse')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-[#21252C] dark:hover:text-white cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Browse</span>
      </button>

      <section className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <span
            className="w-16 h-16 rounded-full flex items-center justify-center text-xl font-bold text-white shrink-0"
            style={{ backgroundColor: creator.accentColor }}
          >
            {creator.initials}
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-[#21252C] dark:text-white">
                {creator.name}
              </h1>
              {creator.verified && (
                <CheckCircle2 className="w-5 h-5 text-[#F8951E]" aria-label="Verified Seller" />
              )}
              {isAdminProfile && (
                <span className="px-2 py-0.5 rounded-md bg-[#7A1424] text-white border border-[#F8951E]/50 text-[11px] font-bold uppercase tracking-wide">
                  Admin
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              @{creator.handle} · {creator.followersCount + (isFollowing ? 1 : 0)} followers · {creatorProducts.length} listings
            </p>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              {creator.bio}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!user) {
              navigate(`/auth?mode=signin&next=${encodeURIComponent(`/creator/${creator.handle}`)}`);
              return;
            }
            toggleFollowCreator(creator.handle);
          }}
          className={`px-5 py-2.5 rounded-[10px] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            isFollowing
              ? 'bg-slate-100 dark:bg-slate-800 text-[#21252C] dark:text-white border border-slate-200 dark:border-slate-700'
              : 'bg-[#7A1424] hover:bg-[#5E0E1B] text-white'
          }`}
        >
          {isFollowing ? <UserCheck className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
          <span>{isFollowing ? 'Following' : 'Follow Creator'}</span>
        </button>
      </section>

      <section>
        <h2 className="text-lg font-bold text-[#21252C] dark:text-white mb-5">
          Listings by {creator.name}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {creatorProducts.map((product) => (
            <ProductCard key={product.id} product={product} variant="browse" />
          ))}
        </div>
      </section>

      {creatorPosts.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-[#21252C] dark:text-white">
            Posts from {creator.name}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {creatorPosts.map((post) => (
              <article
                key={post.id}
                className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2"
              >
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-[#7A1424] dark:text-[#F8951E]">
                    {post.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{post.publishedAt}</span>
                </div>
                <h3 className="text-base font-bold text-[#21252C] dark:text-white">
                  {post.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {post.excerpt}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
