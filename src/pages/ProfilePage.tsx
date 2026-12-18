import {
  Camera,
  CheckCircle2,
  Clock,
  Heart,
  MessageCircle,
  Package,
  PlusCircle,
  Share2,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { ProductCard } from '../components/ProductCard';
import { useMarketplace } from '../context/MarketplaceContext';
import { isSupabaseConfigured } from '../lib/supabase';
import { uploadUserAvatar } from '../services/supabaseData';
import { deriveUserHandle, validateCreatorRequestForm } from '../utils/account';
import { isServiceListingKind } from '../utils/marketplace';
import { isSafePublicAssetUrl, validateImageUploadFile } from '../utils/security';

export function ProfilePage() {
  const {
    user,
    navigate,
    products,
    posts,
    savedIds,
    creatorsByHandle,
    userCreatorStatus,
    submitCreatorRequest,
    updateUserAccount,
    setAdminChatOpen,
    adminSettings,
    notify,
  } = useMarketplace();

  const [activeTab, setActiveTab] = useState<'all' | 'products' | 'services' | 'wishlist'>('all');
  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState(user?.bio ?? '');
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [reqTagline, setReqTagline] = useState('');
  const [reqReason, setReqReason] = useState('');
  const [reqErrors, setReqErrors] = useState<{ tagline?: string; reason?: string }>({});
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  if (!user) {
    return (
      <main className="max-w-xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 mx-auto flex items-center justify-center text-slate-400">
          <User className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold text-[#21252C] dark:text-white">
          Sign in to view your profile
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Create your Ibnstore account to manage your profile, request creator publishing rights, and chat directly with Admin Ibn rashidy.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/auth?mode=signin&next=%2Fprofile')}
            className="px-5 py-2.5 rounded-[10px] border border-slate-200 dark:border-slate-700 text-sm font-semibold text-[#21252C] dark:text-white cursor-pointer"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => navigate('/auth?mode=signup&next=%2Fprofile')}
            className="px-5 py-2.5 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold cursor-pointer"
          >
            Create Account
          </button>
        </div>
      </main>
    );
  }

  const handle = deriveUserHandle(user.email);
  const creatorProfile = creatorsByHandle[handle];
  const userListings = useMemo(
    () => products.filter((p) => p.creatorHandle === handle),
    [products, handle]
  );
  const userPosts = useMemo(
    () => posts.filter((p) => p.authorHandle === handle),
    [posts, handle]
  );

  const productItems = userListings.filter((p) => !isServiceListingKind(p.kind));
  const serviceItems = userListings.filter((p) => isServiceListingKind(p.kind));
  const wishlistProducts = useMemo(
    () => products.filter((p) => savedIds.includes(p.id)),
    [products, savedIds]
  );
  const displayedListings =
    activeTab === 'products'
      ? productItems
      : activeTab === 'services'
        ? serviceItems
        : activeTab === 'wishlist'
          ? wishlistProducts
          : userListings;

  const followersCount = creatorProfile?.followersCount ?? 0;

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const check = await validateImageUploadFile(file);
    if (!check.valid) {
      notify(check.error || 'Unsupported image file.', 'error');
      return;
    }
    if (isSupabaseConfigured) {
      try {
        const publicUrl = await uploadUserAvatar(file, user.id);
        if (publicUrl && isSafePublicAssetUrl(publicUrl)) {
          await updateUserAccount({ avatarDataUrl: publicUrl });
          return;
        }
      } catch {
        notify('Unable to upload profile photo.', 'error');
        return;
      }
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && isSafePublicAssetUrl(reader.result)) {
        void updateUserAccount({ avatarDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveBio = () => {
    updateUserAccount({ bio: bioDraft.trim() });
    setEditingBio(false);
  };

  const handleShareProfile = async () => {
    const shareUrl = `${window.location.origin}/creator/${handle}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      notify('Profile link copied to clipboard', 'success');
    } catch {
      notify(`Profile: @${handle}`, 'info');
    }
  };

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateCreatorRequestForm({ tagline: reqTagline, reason: reqReason });
    if (!check.valid) {
      setReqErrors(check.errors);
      return;
    }
    setReqErrors({});
    submitCreatorRequest({ tagline: reqTagline, reason: reqReason });
    setRequestModalOpen(false);
  };

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Profile Header Card matching Screenshot 1 */}
      <section className="bg-white dark:bg-[#151B26] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4 sm:gap-5 min-w-0">
            {/* Avatar with Camera Button */}
            <div className="relative shrink-0">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center overflow-hidden">
                {user.avatarDataUrl && isSafePublicAssetUrl(user.avatarDataUrl) ? (
                  <img
                    src={user.avatarDataUrl}
                    alt={user.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-9 h-9 text-slate-400" strokeWidth={1.6} />
                )}
              </div>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => void handleAvatarUpload(e)}
                className="hidden"
                aria-label="Upload profile photo"
              />
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                aria-label="Change profile photo"
                className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-[#7A1424] hover:bg-[#5E0E1B] text-white border-2 border-white dark:border-[#151B26] flex items-center justify-center shadow-xs cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Name, Bio, Stats */}
            <div className="min-w-0 pt-0.5 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-[#21252C] dark:text-white truncate">
                  {user.name}
                </h1>
                {userCreatorStatus === 'approved' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Creator</span>
                  </span>
                )}
              </div>

              {editingBio ? (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={bioDraft}
                    onChange={(e) => setBioDraft(e.target.value)}
                    placeholder="Write a short bio..."
                    aria-label="Edit profile bio"
                    className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                  />
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleSaveBio}
                      className="px-3 h-9 rounded-lg bg-[#7A1424] text-white text-xs font-semibold cursor-pointer"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBioDraft(user.bio ?? '');
                        setEditingBio(false);
                      }}
                      className="px-2.5 h-9 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setBioDraft(user.bio ?? '');
                    setEditingBio(true);
                  }}
                  className="block text-left text-sm text-slate-500 dark:text-slate-400 hover:text-[#7A1424] dark:hover:text-[#F8951E] cursor-pointer"
                >
                  {user.bio && user.bio.trim().length > 0 ? user.bio : 'Tap to add a bio...'}
                </button>
              )}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400 tabular-nums">
                <span className="whitespace-nowrap">
                  <strong className="font-bold text-[#21252C] dark:text-white">
                    {userListings.length}
                  </strong>{' '}
                  listings
                </span>
                <span className="whitespace-nowrap">
                  <strong className="font-bold text-[#21252C] dark:text-white">
                    {followersCount}
                  </strong>{' '}
                  followers
                </span>
              </div>
            </div>
          </div>

          {/* Top-right Message & Share icons matching Screenshot 1 */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setAdminChatOpen(true)}
              aria-label="Open direct chat with Admin"
              className="w-9 h-9 rounded-full inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <MessageCircle className="w-[18px] h-[18px]" />
            </button>
            <button
              type="button"
              onClick={handleShareProfile}
              aria-label="Share profile link"
              className="w-9 h-9 rounded-full inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Share2 className="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>

        {/* Requested Side-by-Side Action Buttons: Request Creator Access + Message Admin */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-2 gap-2.5 sm:gap-3">
          {userCreatorStatus === 'approved' ? (
            <button
              type="button"
              onClick={() => navigate('/sell')}
              className="h-11 px-3 sm:px-4 rounded-xl bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap transition-colors cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span className="truncate">Publish Product / Post</span>
            </button>
          ) : userCreatorStatus === 'pending' ? (
            <button
              type="button"
              disabled
              className="h-11 px-3 sm:px-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-default"
            >
              <Clock className="w-4 h-4 shrink-0" />
              <span className="truncate">Creator Request Pending</span>
            </button>
          ) : !adminSettings.allowCreatorRequests ? (
            <button
              type="button"
              disabled
              className="h-11 px-3 sm:px-4 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-not-allowed"
            >
              <Clock className="w-4 h-4 shrink-0" />
              <span className="truncate">Creator Intake Paused</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setReqErrors({});
                setRequestModalOpen(true);
              }}
              className="h-11 px-3 sm:px-4 rounded-xl bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#F8951E] shrink-0" />
              <span className="truncate">
                {userCreatorStatus === 'rejected'
                  ? 'Re-apply as Creator'
                  : 'Request Creator Access'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setAdminChatOpen(true)}
            className="h-11 px-3 sm:px-4 rounded-xl border border-[#7A1424]/25 dark:border-[#F8951E]/40 bg-[#7A1424]/5 dark:bg-[#F8951E]/10 hover:bg-[#7A1424]/10 dark:hover:bg-[#F8951E]/20 text-[#7A1424] dark:text-[#F8951E] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap transition-colors cursor-pointer"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>Message Admin</span>
          </button>
        </div>
      </section>

      {/* Segmented Tabs including My Wishlist */}
      <div className="flex sm:inline-flex items-center justify-between sm:justify-start gap-0.5 sm:gap-1 p-1 rounded-xl bg-white dark:bg-[#151B26] border border-slate-200/80 dark:border-slate-800 max-w-full">
        {(
          [
            { id: 'all', label: `All (${userListings.length})` },
            { id: 'products', label: `Products (${productItems.length})` },
            { id: 'services', label: `Services (${serviceItems.length})` },
            { id: 'wishlist', label: `My Wishlist (${wishlistProducts.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-2 sm:px-4 py-1.5 rounded-lg text-[11px] sm:text-sm font-semibold inline-flex items-center justify-center gap-1 sm:gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#7A1424] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#21252C] dark:hover:text-white'
            }`}
          >
            {tab.id === 'wishlist' && (
              <Heart className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${activeTab === 'wishlist' ? 'fill-current' : ''}`} />
            )}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Listings / My Wishlist Grid or Empty State */}
      {displayedListings.length === 0 ? (
        activeTab === 'wishlist' ? (
          <div className="bg-white dark:bg-[#151B26] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-xl bg-[#7A1424]/10 dark:bg-[#F8951E]/15 flex items-center justify-center text-[#7A1424] dark:text-[#F8951E]">
              <Heart className="w-6 h-6" strokeWidth={1.8} />
            </div>
            <h2 className="text-base font-bold text-[#21252C] dark:text-white">
              My Wishlist is empty
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Tap the heart icon on any product card to save items you are interested in here.
            </p>
            <button
              type="button"
              onClick={() => navigate('/browse')}
              className="mt-2 px-4 py-2.5 rounded-xl bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold cursor-pointer"
            >
              Browse Marketplace
            </button>
          </div>
        ) : (
          <div className="bg-white dark:bg-[#151B26] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-xl bg-slate-50 dark:bg-slate-900 flex items-center justify-center text-slate-400">
              <Package className="w-7 h-7" strokeWidth={1.6} />
            </div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              No listings yet
            </p>
            {userCreatorStatus === 'approved' && (
              <button
                type="button"
                onClick={() => navigate('/sell')}
                className="mt-2 px-4 py-2 rounded-xl bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold cursor-pointer"
              >
                Publish your first product or post
              </button>
            )}
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayedListings.map((product) => (
            <ProductCard key={product.id} product={product} variant="browse" />
          ))}
        </div>
      )}

      {/* User's Published Website Posts (shown when approved and they have posts) */}
      {userPosts.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-[#21252C] dark:text-white">
            Your Published Posts ({userPosts.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {userPosts.map((post) => (
              <article
                key={post.id}
                className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1.5"
              >
                <p className="text-xs font-semibold text-[#7A1424] dark:text-[#F8951E]">
                  {post.category} · {post.publishedAt}
                </p>
                <h3 className="text-sm font-bold text-[#21252C] dark:text-white">
                  {post.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                  {post.excerpt}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Creator Access Request Modal */}
      {requestModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="creator-req-title"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <h2
                id="creator-req-title"
                className="text-lg font-bold text-[#21252C] dark:text-white"
              >
                Request Creator Publishing Access
              </h2>
              <button
                type="button"
                onClick={() => setRequestModalOpen(false)}
                aria-label="Close creator request modal"
                className="w-8 h-8 rounded-full inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Submit your creator details to Admin <strong className="text-[#7A1424] dark:text-[#F8951E]">{adminSettings.displayName}</strong>. Once approved, you can publish digital products, services, and posts on Ibnstore.
            </p>

            <form onSubmit={handleRequestSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="req-tagline"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Your Specialty / Niche
                </label>
                <input
                  id="req-tagline"
                  type="text"
                  value={reqTagline}
                  onChange={(e) => setReqTagline(e.target.value)}
                  placeholder="e.g. Digital Courses, E-books & Design"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                />
                {reqErrors.tagline && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {reqErrors.tagline}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="req-reason"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  What do you want to publish on Ibnstore?
                </label>
                <textarea
                  id="req-reason"
                  rows={3}
                  value={reqReason}
                  onChange={(e) => setReqReason(e.target.value)}
                  placeholder="Describe the digital products, guides, or posts you plan to share..."
                  className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                />
                {reqErrors.reason && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {reqErrors.reason}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setRequestModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold cursor-pointer"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
