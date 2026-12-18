import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Heart,
  LockOpen,
  LogIn,
  MessageSquare,
  Share2,
  ShoppingCart,
  ThumbsUp,
  UserPlus,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { MobileMoneyModal } from '../components/MobileMoneyModal';
import { ProductCover } from '../components/ProductCover';
import { useMarketplace } from '../context/MarketplaceContext';
import { isValidExternalUrl } from '../utils/admin';
import {
  canAccessFreeProduct,
  formatPriceTzs,
  getListingKindShortLabel,
  isServiceListingKind,
} from '../utils/marketplace';

export function ProductDetailPage({ productId }: { productId: string }) {
  const {
    products,
    creatorsByHandle,
    navigate,
    user,
    unlockedIds,
    savedIds,
    followedHandles,
    unlockProduct,
    recordOrder,
    downloadProductFile,
    incrementProductView,
    toggleSaveProduct,
    toggleFollowCreator,
    addComment,
    toggleCommentLike,
    adminSettings,
    notify,
  } = useMarketplace();

  useEffect(() => {
    if (productId) {
      incrementProductView(productId);
    }
  }, [productId, incrementProductView]);

  const [expandedDesc, setExpandedDesc] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  const product = useMemo(
    () => products.find((p) => p.id === productId),
    [products, productId]
  );

  if (!product) {
    return (
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#21252C] dark:text-white">Product not found</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          This listing may have been removed or moved.
        </p>
        <button
          type="button"
          onClick={() => navigate('/browse')}
          className="mt-6 px-5 py-2.5 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold cursor-pointer"
        >
          Back to Browse
        </button>
      </main>
    );
  }

  const creator = creatorsByHandle[product.creatorHandle];
  const isUnlocked = unlockedIds.includes(product.id);
  const isSaved = savedIds.includes(product.id);
  const isFollowing = followedHandles.includes(product.creatorHandle);
  const freeCheck = canAccessFreeProduct({
    isSignedIn: Boolean(user),
    isFollowingCreator: isFollowing,
  });

  const moreFromCreator = products
    .filter((p) => p.creatorHandle === product.creatorHandle && p.id !== product.id)
    .slice(0, 6);

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/product/${product.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      notify('Product link copied to clipboard', 'success');
    } catch {
      notify('Link ready to share', 'info');
    }
  };

  const handleFreeUnlock = async () => {
    if (!freeCheck.unlocked) return;
    await unlockProduct(product.id);
    notify(`Unlocked "${product.title}" — added to your Library`, 'success');
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate(`/auth?mode=signin&next=${encodeURIComponent(`/product/${product.id}`)}`);
      return;
    }
    if (!commentText.trim()) return;
    addComment(product.id, commentText);
    setCommentText('');
  };

  const handleReplySubmit = (e: React.FormEvent, commentId: string) => {
    e.preventDefault();
    if (!user) {
      navigate(`/auth?mode=signin&next=${encodeURIComponent(`/product/${product.id}`)}`);
      return;
    }
    if (!replyText.trim()) return;
    addComment(product.id, replyText, commentId);
    setReplyText('');
    setReplyTargetId(null);
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-12">
      {/* Two-Column Top Product Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Media Showcase */}
        <div className="lg:col-span-7">
          <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-slate-200 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
            <ProductCover product={product} />
            <button
              type="button"
              onClick={() => navigate('/browse')}
              aria-label="Go back"
              className="absolute top-4 left-4 w-9 h-9 rounded-full bg-white/90 dark:bg-slate-900/90 text-[#21252C] dark:text-white flex items-center justify-center shadow-sm hover:bg-white dark:hover:bg-slate-900 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right Purchase & Metadata Column */}
        <div className="lg:col-span-5 space-y-5">
          <div>
            <span className="inline-block text-xs font-semibold text-slate-500 dark:text-slate-400">
              {product.category}
            </span>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#21252C] dark:text-white leading-tight">
              {product.title}
            </h1>

            {creator && (
              <button
                type="button"
                onClick={() => navigate(`/creator/${creator.handle}`)}
                className="mt-3 inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 hover:text-[#7A1424] dark:hover:text-[#F8951E] transition-colors cursor-pointer"
              >
                <span
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                  style={{ backgroundColor: creator.accentColor }}
                >
                  {creator.initials}
                </span>
                <span>by {creator.name}</span>
                {creator.handle === 'ibnrashidy' && (
                  <span className="px-1.5 py-0.5 rounded bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] text-[10px] font-bold uppercase tracking-wide">
                    Admin
                  </span>
                )}
              </button>
            )}

            <div className="mt-3 flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" />
                {product.views} views
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5" />
                {product.comments.length} {product.comments.length === 1 ? 'comment' : 'comments'}
              </span>
            </div>

            <div className="mt-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              <p className={expandedDesc ? '' : 'line-clamp-3'}>
                {expandedDesc ? product.fullDescription : product.shortDescription}
              </p>
              <button
                type="button"
                onClick={() => setExpandedDesc((v) => !v)}
                className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#7A1424] dark:text-[#F8951E] hover:underline cursor-pointer"
              >
                <span>{expandedDesc ? 'Show less' : 'Read more'}</span>
                {expandedDesc ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Purchase / Free Unlock Card */}
          <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Price</p>
                <p className="mt-0.5 text-2xl font-bold text-[#21252C] dark:text-white tabular-nums">
                  {formatPriceTzs(product)}
                </p>
              </div>
              {product.isFree && (
                <span className="px-2.5 py-1 rounded-full bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] text-xs font-medium">
                  Free Content
                </span>
              )}
            </div>

            {isUnlocked ? (
              <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 space-y-3">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-sm font-semibold">
                  <LockOpen className="w-4 h-4" />
                  <span>{product.deliveredContent.headline}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {product.deliveredContent.summary}
                </p>

                {product.deliveredContent.externalUrl &&
                  isValidExternalUrl(product.deliveredContent.externalUrl) && (
                  <div className="space-y-1.5">
                    <a
                      href={product.deliveredContent.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 px-4 rounded-xl bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <ExternalLink className="w-4 h-4 shrink-0" />
                      <span>
                        {product.deliveredContent.externalLinkLabel ||
                          (isServiceListingKind(product.kind)
                            ? 'Open Service Link'
                            : 'Open Product Link')}
                      </span>
                    </a>
                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                      {product.deliveredContent.externalUrl}
                    </p>
                  </div>
                )}

                {product.deliveredContent.files.length > 0 && (
                  <div className="space-y-2">
                    {product.deliveredContent.files.map((file, idx) => (
                      <button
                        key={`${file.name}-${idx}`}
                        type="button"
                        onClick={() => {
                          void downloadProductFile(product, file);
                        }}
                        className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-left hover:border-[#7A1424] dark:hover:border-[#F8951E] transition-colors cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 min-w-0">
                          <FileText className="w-4 h-4 text-[#7A1424] dark:text-[#F8951E] shrink-0" />
                          <span className="text-xs font-medium text-[#21252C] dark:text-white truncate">
                            {file.name}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7A1424] dark:text-[#F8951E] shrink-0">
                          <Download className="w-3.5 h-3.5" />
                          {file.size}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : product.isFree ? (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-[#21252C] dark:text-white">
                  Complete to unlock:
                </p>

                <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-xs font-medium text-[#21252C] dark:text-slate-200">
                    {user ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <LogIn className="w-4 h-4 text-slate-400" />
                    )}
                    <span>Sign In</span>
                  </span>
                  {user ? (
                    <span className="text-xs font-semibold text-emerald-600">Done</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/auth?mode=signin&next=${encodeURIComponent(`/product/${product.id}`)}`)
                      }
                      className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-[#21252C] dark:text-white hover:bg-slate-50 cursor-pointer"
                    >
                      Sign In
                    </button>
                  )}
                </div>

                <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-xs font-medium text-[#21252C] dark:text-slate-200">
                    {isFollowing ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <UserPlus className="w-4 h-4 text-slate-400" />
                    )}
                    <span>Follow Creator</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) {
                        navigate(`/auth?mode=signin&next=${encodeURIComponent(`/product/${product.id}`)}`);
                        return;
                      }
                      toggleFollowCreator(product.creatorHandle);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      isFollowing
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                        : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#21252C] dark:text-white hover:bg-slate-50'
                    }`}
                  >
                    {isFollowing ? 'Following' : 'Follow'}
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!freeCheck.unlocked}
                  onClick={handleFreeUnlock}
                  className={`w-full py-3 px-4 rounded-[10px] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                    freeCheck.unlocked
                      ? 'bg-[#7A1424] hover:bg-[#5E0E1B] text-white cursor-pointer'
                      : 'bg-[#7A1424]/45 text-white cursor-not-allowed'
                  }`}
                >
                  <Download className="w-4 h-4" />
                  <span>Access Content</span>
                </button>
                {!freeCheck.unlocked && (
                  <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                    Complete all steps above to unlock this free content
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setShowCheckout(true)}
                  className="w-full py-3 px-4 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>{product.ctaLabel || 'Buy Now'}</span>
                </button>
                <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                  Pay securely with M-Pesa, Airtel Money, Mixx by Yas, or Halotel
                </p>
              </div>
            )}
          </div>

          {/* Wishlist & Share Actions */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => toggleSaveProduct(product.id)}
              aria-pressed={isSaved}
              className={`py-2.5 px-4 rounded-xl border text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                isSaved
                  ? 'border-[#7A1424] dark:border-[#F8951E] bg-[#7A1424]/5 dark:bg-[#F8951E]/10 text-[#7A1424] dark:text-[#F8951E]'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B26] text-[#21252C] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
              <span>{isSaved ? 'Wishlisted' : 'Add to Wishlist'}</span>
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B26] text-[#21252C] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>Share</span>
            </button>
          </div>

          {/* Creator Profile Card */}
          {creator && (
            <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => navigate(`/creator/${creator.handle}`)}
                className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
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
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {creator.tagline}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => navigate(`/creator/${creator.handle}`)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#21252C] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
              >
                Profile
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Comments Section */}
      <section className="pt-6 border-t border-slate-200/80 dark:border-slate-800/80 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <MessageSquare className="w-5 h-5 text-[#7A1424] dark:text-[#F8951E]" />
            <h2 className="text-lg sm:text-xl font-bold text-[#21252C] dark:text-white">
              Comments ({product.comments.length})
            </h2>
          </div>
          {user && (
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Commenting as <span className="font-semibold text-[#21252C] dark:text-white">{user.name}</span>
            </span>
          )}
        </div>

        {adminSettings.allowProductComments ? (
          <form
            onSubmit={handleCommentSubmit}
            className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3.5"
          >
            <div>
              <label
                htmlFor="product-comment-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2"
              >
                Ask a question or leave feedback
              </label>
              <textarea
                id="product-comment-input"
                rows={4}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={
                  user
                    ? 'Write your question, review, or feedback about this product...'
                    : 'Sign in to ask a question or leave feedback...'
                }
                className="w-full min-h-[116px] p-3.5 sm:p-4 rounded-xl bg-slate-50/80 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-sm sm:text-base text-[#21252C] dark:text-white placeholder:text-slate-400 leading-relaxed focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-[#7A1424]/15 dark:focus:ring-[#F8951E]/20 focus:border-[#7A1424] dark:focus:border-[#F8951E] transition-colors resize-y"
              />
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {user
                  ? 'Your comment will appear publicly on this product page.'
                  : 'Sign in with your Ibnstore account to post a comment.'}
              </p>
              <button
                type="submit"
                className="w-full sm:w-auto px-6 h-11 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <MessageSquare className="w-4 h-4" />
                <span>{user ? 'Post Comment' : 'Sign In to Comment'}</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 text-xs text-slate-500 dark:text-slate-400">
            New product comments are currently paused by the marketplace administrator.
          </div>
        )}

        {product.comments.length === 0 ? (
          <div className="bg-white dark:bg-[#151B26] border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No comments yet. Be the first to ask a question or share feedback.
          </div>
        ) : (
          <div className="space-y-4">
            {product.comments.map((comment) => (
              <div
                key={comment.id}
                className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#21252C] dark:text-white">
                    {comment.author}
                  </p>
                  <p className="text-xs text-slate-400 tabular-nums">{comment.date}</p>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {comment.body}
                </p>

                <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                  <button
                    type="button"
                    onClick={() => toggleCommentLike(product.id, comment.id)}
                    className="inline-flex items-center gap-1 hover:text-[#7A1424] dark:hover:text-[#F8951E] cursor-pointer"
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span className="tabular-nums">{comment.likes}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setReplyTargetId(replyTargetId === comment.id ? null : comment.id)
                    }
                    className="hover:text-[#7A1424] dark:hover:text-[#F8951E] font-medium cursor-pointer"
                  >
                    Reply
                  </button>
                </div>

                {replyTargetId === comment.id && (
                  <form
                    onSubmit={(e) => handleReplySubmit(e, comment.id)}
                    className="pt-2 flex flex-col sm:flex-row gap-2.5"
                  >
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a reply..."
                      aria-label="Write a reply"
                      className="w-full sm:flex-1 h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                    />
                    <button
                      type="submit"
                      className="px-4 h-10 rounded-xl bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold cursor-pointer shrink-0"
                    >
                      Send Reply
                    </button>
                  </form>
                )}

                {comment.replies.length > 0 && (
                  <div className="pl-4 sm:pl-6 pt-2 space-y-3 border-t border-slate-100 dark:border-slate-800/80">
                    {comment.replies.map((reply) => (
                      <div key={reply.id} className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-[#21252C] dark:text-white">
                            {reply.author}
                          </span>
                          <span className="text-[11px] text-slate-400 tabular-nums">
                            {reply.date}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          {reply.body}
                        </p>
                        <button
                          type="button"
                          onClick={() => toggleCommentLike(product.id, comment.id, reply.id)}
                          className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-[#7A1424] dark:hover:text-[#F8951E] cursor-pointer"
                        >
                          <ThumbsUp className="w-3 h-3" />
                          <span className="tabular-nums">{reply.likes}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* More from this Creator */}
      {moreFromCreator.length > 0 && (
        <section className="pt-4 border-t border-slate-200/80 dark:border-slate-800/80 space-y-4">
          <h2 className="text-lg font-bold text-[#21252C] dark:text-white">
            More from this Creator
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {moreFromCreator.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(`/product/${item.id}`)}
                className="text-left p-4 rounded-xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 hover:border-[#7A1424] dark:hover:border-[#F8951E] transition-colors cursor-pointer space-y-1.5"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  {getListingKindShortLabel(item.kind)}
                </p>
                <h3 className="text-sm font-semibold text-[#21252C] dark:text-white line-clamp-1">
                  {item.title}
                </h3>
                <p className="text-xs font-bold text-[#7A1424] dark:text-[#F8951E] tabular-nums">
                  {formatPriceTzs(item)}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {showCheckout && (
        <MobileMoneyModal
          product={product}
          onClose={() => setShowCheckout(false)}
          onSuccess={async (provider, phone) => {
            await recordOrder({ product, provider, phone });
            notify(`Paid via ${provider} (${phone}) — unlocked!`, 'success');
          }}
        />
      )}
    </main>
  );
}
