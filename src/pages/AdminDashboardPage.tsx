import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  EyeOff,
  FileText,
  Images,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  MessageSquare,
  Moon,
  Package,
  Pencil,
  Phone,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { BrandLogo } from '../components/BrandLogo';
import { AdminCarouselModal } from '../components/admin/AdminCarouselModal';
import { AdminCommentModal } from '../components/admin/AdminCommentModal';
import {
  AdminPagesSection,
  type PageEditorTab,
} from '../components/admin/AdminPagesSection';
import { AdminPostModal } from '../components/admin/AdminPostModal';
import { AdminProductModal } from '../components/admin/AdminProductModal';
import { AdminSellerModal } from '../components/admin/AdminSellerModal';
import { AdminSellersSection } from '../components/admin/AdminSellersSection';
import { AdminSettingsSection } from '../components/admin/AdminSettingsSection';
import { useMarketplace } from '../context/MarketplaceContext';
import type {
  AdminDashboardTabId,
  CarouselSlide,
  Creator,
  CreatorRequest,
  ListingStatus,
  MarketplacePost,
  MobileMoneyProvider,
  PayoutStatus,
  PopularRank,
  PostStatus,
  Product,
  ProductCategory,
  ProductComment,
} from '../types/marketplace';
import {
  buildAdminDirectContactRecipients,
  groupDirectMessageThreads,
} from '../utils/account';
import {
  PRIMARY_ADMIN_EMAIL,
  computeAdminMetrics,
  computeProviderBreakdown,
  filterAdminListings,
  filterAdminOrders,
  filterAdminPosts,
  filterAdminSellers,
  getDeliverySummaryLabel,
  getEffectiveProductStatus,
  getEffectiveSellerStatus,
} from '../utils/admin';
import {
  formatPriceTzs,
  getListingKindShortLabel,
  POPULAR_RANK_OPTIONS,
} from '../utils/marketplace';
import { validateStrongPassword } from '../utils/security';

type AdminTab = AdminDashboardTabId;
type PostsSubTab = 'marketplace' | 'comments';

type ConfirmDeleteState =
  | { kind: 'product'; id: string; label: string }
  | { kind: 'post'; id: string; label: string }
  | { kind: 'comment'; productId: string; commentId: string; label: string }
  | { kind: 'seller'; handle: string; label: string }
  | { kind: 'creatorRequest'; id: string; label: string }
  | { kind: 'carousel'; id: string; label: string }
  | null;

function ListingStatusLabel({ status }: { status: ListingStatus }) {
  if (status === 'active') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span>Active</span>
      </span>
    );
  }
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
        <Clock className="w-3.5 h-3.5" />
        <span>Pending</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
      <EyeOff className="w-3.5 h-3.5" />
      <span>Hidden</span>
    </span>
  );
}

function PostStatusLabel({ status }: { status: PostStatus }) {
  if (status === 'published') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span>Published</span>
      </span>
    );
  }
  if (status === 'draft') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
        <Clock className="w-3.5 h-3.5" />
        <span>Draft</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
      <EyeOff className="w-3.5 h-3.5" />
      <span>Hidden</span>
    </span>
  );
}

function PayoutStatusLabel({ status }: { status: PayoutStatus }) {
  if (status === 'paid') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span>Paid</span>
      </span>
    );
  }
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
        <Clock className="w-3.5 h-3.5" />
        <span>Pending</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-400">
      <RotateCcw className="w-3.5 h-3.5" />
      <span>Refunded</span>
    </span>
  );
}

function AdminSignInScreen() {
  const {
    adminSignIn,
    adminMfaChallenge,
    verifyAdminMfa,
    cancelAdminMfa,
    sendPasswordReset,
    passwordRecoveryMode,
    completePasswordRecovery,
    authCallbackError,
    clearAuthCallbackError,
    adminSettings,
    theme,
    toggleTheme,
    navigateToPortal,
    supabaseConfigError,
  } = useMarketplace();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [newRecoveryPassword, setNewRecoveryPassword] = useState('');
  const [confirmRecoveryPassword, setConfirmRecoveryPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthCallbackError();
    setError('');
    setInfoMessage('');
    setSubmitting(true);
    try {
      const res = await adminSignIn(email, password);
      if (!res.valid && res.error) {
        setError(res.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async () => {
    clearAuthCallbackError();
    setError('');
    setInfoMessage('');
    const res = await sendPasswordReset(email);
    if (!res.valid && res.error) {
      setError(res.error);
    } else if (res.valid) {
      setInfoMessage('Password reset email sent if an admin account exists for that email.');
    }
  };

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await verifyAdminMfa(mfaCode);
      if (!res.valid && res.error) {
        setError(res.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthCallbackError();
    setError('');
    const strength = validateStrongPassword(newRecoveryPassword);
    if (!strength.valid) {
      setError(strength.error || 'Use a stronger password.');
      return;
    }
    if (newRecoveryPassword !== confirmRecoveryPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await completePasswordRecovery(newRecoveryPassword);
      if (!res.valid && res.error) {
        setError(res.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F8] dark:bg-[#0B0F17] text-[#21252C] dark:text-[#F1F5F9]">
      <header className="h-16 bg-white/95 dark:bg-[#0F141F]/95 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
            <BrandLogo />
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Admin Portal
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>
            <button
              type="button"
              onClick={() => navigateToPortal('user', '/')}
              className="px-3.5 py-2 rounded-[10px] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#21252C] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <span>Storefront</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-7 space-y-6">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-[#21252C] dark:text-white">
              Ibnstore Admin Sign In
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Protected administration portal for <span className="font-semibold text-[#7A1424] dark:text-[#F8951E]">{adminSettings.displayName}</span> to manage products, posts, comments, verified sellers, and mobile money payouts.
            </p>
          </div>

          {supabaseConfigError && (
            <div
              role="status"
              className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-800 dark:text-amber-300"
            >
              {supabaseConfigError}
            </div>
          )}

          {passwordRecoveryMode ? (
            <form onSubmit={handleCompleteRecovery} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-recovery-password"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  New Admin Password
                </label>
                <input
                  id="admin-recovery-password"
                  type="password"
                  value={newRecoveryPassword}
                  onChange={(e) => setNewRecoveryPassword(e.target.value)}
                  placeholder="At least 8 characters (letters + numbers)"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-recovery-confirm"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Confirm Admin Password
                </label>
                <input
                  id="admin-recovery-confirm"
                  type="password"
                  value={confirmRecoveryPassword}
                  onChange={(e) => setConfirmRecoveryPassword(e.target.value)}
                  placeholder="Repeat new password"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                />
              </div>

              {(error || authCallbackError) && (
                <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                  {error || authCallbackError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>{submitting ? 'Saving Password...' : 'Save New Admin Password'}</span>
              </button>
            </form>
          ) : adminMfaChallenge ? (
            <form onSubmit={handleVerifyMfa} className="space-y-4">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                Two-factor verification required for <span className="font-mono font-semibold">{adminMfaChallenge.email}</span>. Enter the 6-digit code from your authenticator app.
              </div>
              <div>
                <label
                  htmlFor="admin-mfa-code"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Authenticator 6-Digit Code
                </label>
                <input
                  id="admin-mfa-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={8}
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  placeholder="123456"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-mono tracking-widest text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || mfaCode.trim().length < 6}
                className="w-full h-11 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{submitting ? 'Verifying 2FA Code...' : 'Verify & Open Admin Portal'}</span>
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => void cancelAdminMfa()}
                  className="text-xs text-slate-500 dark:text-slate-400 hover:text-[#7A1424] dark:hover:text-[#F8951E] cursor-pointer"
                >
                  Cancel &amp; switch account
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-login-email"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Admin Email
                </label>
                <input
                  id="admin-login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@yourdomain.com"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-login-passcode"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Admin Password
                </label>
                <div className="relative">
                  <input
                    id="admin-login-passcode"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter administrator password"
                    className="w-full h-11 pl-3.5 pr-10 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide admin password' : 'Show admin password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {(error || authCallbackError) && (error || authCallbackError) !== supabaseConfigError && (
                <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                  {error || authCallbackError}
                </p>
              )}

              {infoMessage && (
                <p role="status" className="text-xs text-emerald-700 dark:text-emerald-400">
                  {infoMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>{submitting ? 'Verifying Admin Role...' : 'Sign In to Admin Portal'}</span>
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={handleResetPassword}
                  className="text-xs text-slate-500 dark:text-slate-400 hover:text-[#7A1424] dark:hover:text-[#F8951E] cursor-pointer"
                >
                  Forgot or need to set password? Send reset email
                </button>
              </div>
            </form>
          )}

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            Role verification runs server-side via Supabase Authentication &amp; <span className="font-mono">admin_roles</span>.
          </div>
        </div>
      </main>
    </div>
  );
}

export function AdminDashboardPage() {
  const {
    adminSession,
    adminSignOut,
    allProducts,
    allPosts,
    categories,
    addMarketplaceCategory,
    deleteMarketplaceCategory,
    creators,
    creatorsByHandle,
    orders,
    productStatuses,
    sellerStatuses,
    adminCreateProduct,
    updateProductListing,
    setProductStatus,
    deleteProductListing,
    createPost,
    updatePost,
    setPostStatus,
    togglePinPost,
    deletePost,
    adminAddProductComment,
    adminUpdateProductComment,
    adminDeleteProductComment,
    adminDeleteProductReply,
    adminCreateSeller,
    adminUpdateSeller,
    adminDeleteSeller,
    setSellerStatus,
    settleOrderPayout,
    refundOrder,
    creatorRequests,
    reviewCreatorRequest,
    deleteCreatorRequest,
    directMessages,
    sendDirectMessage,
    markThreadRead,
    carouselSlides,
    hasCustomCarousel,
    adminSaveCarouselSlide,
    adminDeleteCarouselSlide,
    adminToggleCarouselSlide,
    adminMoveCarouselSlide,
    adminResetCarouselSlides,
    adminSetProductTrendingRank,
    siteContent,
    resetSiteContent,
    adminSettings,
    user,
    savedIds,
    theme,
    toggleTheme,
    navigateToPortal,
  } = useMarketplace();

  const [activeTab, setActiveTab] = useState<AdminTab>(adminSettings.defaultAdminTab);
  const [postsSubTab, setPostsSubTab] = useState<PostsSubTab>('marketplace');
  const [requestedPagesSubTab, setRequestedPagesSubTab] = useState<{
    tab: PageEditorTab;
    nonce: number;
  } | null>(null);

  const openPagesSubTab = (tab: PageEditorTab) => {
    setActiveTab('pages');
    setRequestedPagesSubTab({ tab, nonce: Date.now() });
  };

  // Listings & Categories filters
  const [listingQuery, setListingQuery] = useState('');
  const [listingStatusFilter, setListingStatusFilter] = useState<'all' | ListingStatus>('all');
  const [listingCategoryFilter, setListingCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryError, setNewCategoryError] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);

  // Posts filters
  const [postQuery, setPostQuery] = useState('');
  const [postStatusFilter, setPostStatusFilter] = useState<'all' | PostStatus>('all');
  const [commentQuery, setCommentQuery] = useState('');

  // Orders filters
  const [orderQuery, setOrderQuery] = useState('');
  const [providerFilter, setProviderFilter] = useState<'all' | MobileMoneyProvider>('all');
  const [payoutFilter, setPayoutFilter] = useState<'all' | PayoutStatus>('all');

  // Direct Messages inbox state
  const [messageQuery, setMessageQuery] = useState('');
  const [selectedThreadEmail, setSelectedThreadEmail] = useState<string | null>(null);
  const [composedApplicant, setComposedApplicant] = useState<{
    email: string;
    name: string;
  } | null>(null);
  const [adminReplyDraft, setAdminReplyDraft] = useState('');
  const [newMsgOpen, setNewMsgOpen] = useState(false);
  const [newMsgRecipientKey, setNewMsgRecipientKey] = useState('custom');
  const [newMsgName, setNewMsgName] = useState('');
  const [newMsgEmail, setNewMsgEmail] = useState('');
  const [newMsgError, setNewMsgError] = useState('');

  // Modals
  const [productModalState, setProductModalState] = useState<
    { mode: 'create' } | { mode: 'edit'; product: Product } | null
  >(null);
  const [postModalState, setPostModalState] = useState<
    { mode: 'create' } | { mode: 'edit'; post: MarketplacePost } | null
  >(null);
  const [commentModalState, setCommentModalState] = useState<
    | { mode: 'create'; productId?: string }
    | { mode: 'edit'; productId: string; comment: ProductComment }
    | null
  >(null);
  const [sellerModalState, setSellerModalState] = useState<
    { mode: 'create' } | { mode: 'edit'; seller: Creator } | null
  >(null);
  const [carouselModalState, setCarouselModalState] = useState<
    { mode: 'create' } | { mode: 'edit'; slide: CarouselSlide } | null
  >(null);
  const [confirmDelete, setConfirmDelete] = useState<ConfirmDeleteState>(null);

  const metrics = useMemo(
    () =>
      computeAdminMetrics({
        products: allProducts,
        creators,
        orders,
        posts: allPosts,
        productStatuses,
        sellerStatuses,
      }),
    [allProducts, creators, orders, allPosts, productStatuses, sellerStatuses]
  );

  const pendingSellers = useMemo(
    () => filterAdminSellers(creators, sellerStatuses, { status: 'pending' }),
    [creators, sellerStatuses]
  );

  const pendingListings = useMemo(
    () => filterAdminListings(allProducts, productStatuses, creatorsByHandle, { status: 'pending' }),
    [allProducts, productStatuses, creatorsByHandle]
  );

  const filteredListings = useMemo(
    () =>
      filterAdminListings(allProducts, productStatuses, creatorsByHandle, {
        query: listingQuery,
        status: listingStatusFilter,
        category: listingCategoryFilter,
      }),
    [allProducts, productStatuses, creatorsByHandle, listingQuery, listingStatusFilter, listingCategoryFilter]
  );

  const filteredPosts = useMemo(
    () =>
      filterAdminPosts(allPosts, {
        query: postQuery,
        status: postStatusFilter,
      }),
    [allPosts, postQuery, postStatusFilter]
  );

  const allProductComments = useMemo(() => {
    const q = commentQuery.trim().toLowerCase();
    const flattened: Array<{ product: Product; comment: ProductComment }> = [];
    for (const product of allProducts) {
      for (const comment of product.comments) {
        if (q) {
          const hay = `${product.title} ${comment.author} ${comment.body}`.toLowerCase();
          if (!hay.includes(q)) continue;
        }
        flattened.push({ product, comment });
      }
    }
    return flattened;
  }, [allProducts, commentQuery]);

  const filteredOrders = useMemo(
    () =>
      filterAdminOrders(orders, {
        query: orderQuery,
        provider: providerFilter,
        payoutStatus: payoutFilter,
      }),
    [orders, orderQuery, providerFilter, payoutFilter]
  );

  const pendingCreatorRequests = useMemo(
    () => creatorRequests.filter((r) => r.status === 'pending'),
    [creatorRequests]
  );

  const messageThreads = useMemo(
    () => groupDirectMessageThreads(directMessages, messageQuery),
    [directMessages, messageQuery]
  );

  const unreadMessagesCount = useMemo(
    () => messageThreads.reduce((sum, t) => sum + t.unreadForAdmin, 0),
    [messageThreads]
  );

  const activeThread = useMemo(() => {
    if (messageThreads.length === 0) return null;
    if (selectedThreadEmail) {
      const found = messageThreads.find(
        (t) => t.userEmail.toLowerCase() === selectedThreadEmail.toLowerCase()
      );
      if (found) return found;
    }
    return messageThreads[0];
  }, [messageThreads, selectedThreadEmail]);

  const directRecipients = useMemo(
    () =>
      buildAdminDirectContactRecipients(
        creators,
        creatorRequests,
        messageThreads,
        user
      ),
    [creators, creatorRequests, messageThreads, user]
  );

  const providerBreakdown = useMemo(() => computeProviderBreakdown(orders), [orders]);

  const popularCount = useMemo(
    () => allProducts.filter((p) => p.trendingRank !== undefined).length,
    [allProducts]
  );

  if (!adminSession) {
    return <AdminSignInScreen />;
  }

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: typeof LayoutDashboard;
    count?: number;
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    {
      id: 'listings',
      label: 'Products',
      icon: Package,
      count: allProducts.length,
    },
    {
      id: 'posts',
      label: 'Posts',
      icon: FileText,
      count: allPosts.length,
    },
    {
      id: 'carousel',
      label: 'Carousel',
      icon: Images,
      count: carouselSlides.filter((s) => s.active).length,
    },
    {
      id: 'pages',
      label: 'More & Pages',
      icon: BookOpen,
      count: siteContent.footerLinks.filter((l) => l.visible).length,
    },
    {
      id: 'sellers',
      label: 'Sellers',
      icon: Users,
      count:
        metrics.pendingSellersCount + pendingCreatorRequests.length > 0
          ? Math.max(metrics.pendingSellersCount, pendingCreatorRequests.length)
          : undefined,
    },
    {
      id: 'orders',
      label: 'Orders',
      icon: CreditCard,
      count: orders.filter((o) => o.payoutStatus === 'pending').length || undefined,
    },
    {
      id: 'messages',
      label: 'Messages',
      icon: MessageSquare,
      count: unreadMessagesCount || messageThreads.length || undefined,
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings,
    },
  ];

  const handleConfirmDelete = () => {
    if (!confirmDelete) return;
    if (confirmDelete.kind === 'product') {
      deleteProductListing(confirmDelete.id);
    } else if (confirmDelete.kind === 'post') {
      deletePost(confirmDelete.id);
    } else if (confirmDelete.kind === 'comment') {
      adminDeleteProductComment(confirmDelete.productId, confirmDelete.commentId);
    } else if (confirmDelete.kind === 'seller') {
      adminDeleteSeller(confirmDelete.handle);
    } else if (confirmDelete.kind === 'creatorRequest') {
      deleteCreatorRequest(confirmDelete.id);
    } else if (confirmDelete.kind === 'carousel') {
      adminDeleteCarouselSlide(confirmDelete.id);
    }
    setConfirmDelete(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F8] dark:bg-[#0B0F17] text-[#21252C] dark:text-[#F1F5F9]">
      {/* Dedicated Separate Admin Header */}
      <header className="sticky top-0 z-40 h-16 bg-white/95 dark:bg-[#0F141F]/95 backdrop-blur border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-6">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="flex items-center gap-2 sm:gap-3 text-left cursor-pointer whitespace-nowrap shrink-0"
          >
            <BrandLogo />
            <span className="hidden sm:inline text-xs font-semibold text-slate-500 dark:text-slate-400">
              Admin Portal
            </span>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-2 text-xs">
              <span className="font-semibold text-[#7A1424] dark:text-[#F8951E]">
                {adminSession.name}
              </span>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">|</span>
              <span className="text-slate-500 dark:text-slate-400 font-mono">
                {adminSession.email}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              aria-label="Admin settings"
              className={`hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-lg transition-colors cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-[#7A1424]/10 text-[#7A1424] dark:bg-[#F8951E]/15 dark:text-[#F8951E]'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Settings className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>

            <button
              type="button"
              onClick={() => navigateToPortal('user', '/')}
              className="px-2.5 sm:px-3.5 py-2 rounded-[10px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151B26] text-xs font-semibold text-[#21252C] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Storefront</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={adminSignOut}
              aria-label="Sign out of Admin Portal"
              className="px-2.5 sm:px-3.5 py-2 rounded-[10px] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-8">
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
          {/* Sidebar Navigation (240px desktop, compact grid on mobile) */}
          <aside className="w-full lg:w-60 shrink-0 space-y-4">
            <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl p-2">
              <nav aria-label="Admin sections" className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full px-3 py-2.5 rounded-lg text-sm font-medium flex items-center justify-between gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#7A1424] text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.count !== undefined && (
                        <span
                          className={`text-xs font-mono tabular-nums ${
                            active ? 'text-white/90' : 'text-slate-400'
                          }`}
                        >
                          {item.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="hidden lg:block bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
              <p className="text-xs font-semibold text-[#21252C] dark:text-white">
                Settlement Summary
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pending creator payouts
              </p>
              <p className="text-lg font-bold font-mono tabular-nums text-[#21252C] dark:text-white">
                TZS {metrics.pendingPayoutTzs.toLocaleString('en-US')}
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className="text-xs font-semibold text-[#7A1424] dark:text-[#F8951E] hover:underline cursor-pointer"
              >
                Review payout queue
              </button>
            </div>
          </aside>

          {/* Main Admin Content */}
          <div className="flex-1 min-w-0 w-full space-y-6">
            {/* Breadcrumb & Primary Action Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Ibnstore Admin ({adminSession.name}) /{' '}
                  {activeTab === 'overview'
                    ? 'Overview'
                    : activeTab === 'listings'
                      ? 'Products & Services'
                      : activeTab === 'posts'
                        ? 'Posts & Discussions'
                        : activeTab === 'carousel'
                          ? 'Home Image Carousel'
                          : activeTab === 'pages'
                            ? 'More Page, Contact & Footer'
                            : activeTab === 'sellers'
                              ? 'Sellers & Requests'
                              : activeTab === 'messages'
                                ? 'Customer Messages'
                                : activeTab === 'settings'
                                  ? 'Admin Settings'
                                  : 'Orders'}
                </p>
                <h1 className="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-[#21252C] dark:text-white">
                  {activeTab === 'overview'
                    ? 'Marketplace Control Center'
                    : activeTab === 'listings'
                      ? 'Products & Services Manager'
                      : activeTab === 'posts'
                        ? 'Posts & Product Comments'
                        : activeTab === 'carousel'
                          ? 'Home Image Carousel Manager'
                          : activeTab === 'pages'
                            ? 'More Page, Contact & Directory Manager'
                            : activeTab === 'sellers'
                              ? 'Seller Requests & Business Management'
                              : activeTab === 'messages'
                                ? 'Direct Customer Messages'
                                : activeTab === 'settings'
                                  ? 'Admin Security & Dashboard Settings'
                                  : 'Orders & Mobile Money Payouts'}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {(activeTab === 'overview' || activeTab === 'listings') && (
                  <button
                    type="button"
                    onClick={() => setProductModalState({ mode: 'create' })}
                    className="px-4 py-2 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Product</span>
                  </button>
                )}
                {(activeTab === 'overview' || activeTab === 'posts') && (
                  <button
                    type="button"
                    onClick={() =>
                      postsSubTab === 'comments' && activeTab === 'posts'
                        ? setCommentModalState({ mode: 'create' })
                        : setPostModalState({ mode: 'create' })
                    }
                    className={`px-4 py-2 rounded-[10px] text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                      activeTab === 'posts'
                        ? 'bg-[#7A1424] hover:bg-[#5E0E1B] text-white'
                        : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151B26] text-[#21252C] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                    <span>
                      {postsSubTab === 'comments' && activeTab === 'posts'
                        ? 'Add Comment'
                        : 'New Post'}
                    </span>
                  </button>
                )}
                {activeTab === 'carousel' && (
                  <>
                    {hasCustomCarousel && (
                      <button
                        type="button"
                        onClick={adminResetCarouselSlides}
                        className="px-3.5 py-2 rounded-[10px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151B26] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset Defaults</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setCarouselModalState({ mode: 'create' })}
                      className="px-4 py-2 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Slide</span>
                    </button>
                  </>
                )}
                {activeTab === 'pages' && (
                  <>
                    <button
                      type="button"
                      onClick={resetSiteContent}
                      className="px-3.5 py-2 rounded-[10px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151B26] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Defaults</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateToPortal('user', '/more')}
                      className="px-3.5 py-2 rounded-[10px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151B26] text-xs font-semibold text-[#21252C] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <span>Preview More</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateToPortal('user', '/')}
                      className="px-4 py-2 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <span>Preview Home</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  </>
                )}
                {activeTab === 'sellers' && (
                  <button
                    type="button"
                    onClick={() => setSellerModalState({ mode: 'create' })}
                    className="px-4 py-2 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Seller</span>
                  </button>
                )}
              </div>
            </div>

            {/* OVERVIEW TAB */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Gross Volume
                    </p>
                    <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#21252C] dark:text-white">
                      TZS {metrics.grossVolumeTzs.toLocaleString('en-US')}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      M-Pesa, Airtel Money, Mixx by Yas, Halotel
                    </p>
                  </div>

                  <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Platform Revenue ({adminSettings.platformFeePercent}%)
                    </p>
                    <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#7A1424] dark:text-[#F8951E]">
                      TZS {metrics.platformRevenueTzs.toLocaleString('en-US')}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Net settled &amp; pending orders
                    </p>
                  </div>

                  <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Active Products
                    </p>
                    <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#21252C] dark:text-white">
                      {metrics.activeListingsCount}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {metrics.pendingListingsCount} pending · {metrics.publishedPostsCount} published posts
                    </p>
                  </div>

                  <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Verified Sellers
                    </p>
                    <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#21252C] dark:text-white">
                      {metrics.approvedSellersCount}
                    </p>
                    <p className="mt-1 text-xs text-amber-700 dark:text-amber-400 tabular-nums font-medium">
                      {metrics.pendingSellersCount} awaiting review
                    </p>
                  </div>
                </div>

                {/* Storefront Feature Controls Synced with User Portal */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                  <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Home Image Carousel
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-[#21252C] dark:text-white tabular-nums">
                        {carouselSlides.filter((s) => s.active).length} Active Slides
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('carousel')}
                      className="px-3 py-1.5 rounded-lg bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Manage Carousel
                    </button>
                  </div>

                  <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Browse &ldquo;Most Popular Post&rdquo;
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-[#21252C] dark:text-white tabular-nums">
                        {popularCount} Featured · {savedIds.length} Saved
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('listings')}
                      className="px-3 py-1.5 rounded-lg bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Assign Slots
                    </button>
                  </div>

                  <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Profile Direct Chat &amp; Requests
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-[#21252C] dark:text-white tabular-nums">
                        {unreadMessagesCount} Unread · {pendingCreatorRequests.length} Requests
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveTab(unreadMessagesCount > 0 ? 'messages' : pendingCreatorRequests.length > 0 ? 'sellers' : 'messages')
                      }
                      className="px-3 py-1.5 rounded-lg bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Open Inbox
                    </button>
                  </div>

                  <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        More Page, Contact &amp; Links
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-[#21252C] dark:text-white tabular-nums">
                        {siteContent.footerLinks.filter((l) => l.visible).length} Links · {siteContent.socialLinks.filter((s) => s.visible).length} Socials
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('pages')}
                      className="px-3 py-1.5 rounded-lg bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Manage Pages
                    </button>
                  </div>
                </div>

                {/* Queues */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  <section className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                      <div>
                        <h2 className="text-sm font-bold text-[#21252C] dark:text-white">
                          Pending Seller Requests &amp; Reviews
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Approve, reject, or manage applicant business profiles
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('sellers')}
                        className="text-xs font-semibold text-[#7A1424] dark:text-[#F8951E] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        Manage requests &amp; sellers
                      </button>
                    </div>

                    {pendingCreatorRequests.length === 0 && pendingSellers.length === 0 ? (
                      <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                        All seller applications have been reviewed.
                      </div>
                    ) : pendingCreatorRequests.length > 0 ? (
                      <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
                        {pendingCreatorRequests.slice(0, 4).map((req) => (
                          <div
                            key={req.id}
                            className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#21252C] dark:text-white truncate">
                                {req.userName}{' '}
                                <span className="text-xs font-normal text-slate-500">
                                  ({req.userEmail})
                                </span>
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                @{req.handle} · {req.tagline}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => reviewCreatorRequest(req.id, 'approved')}
                                className="px-3 py-1.5 rounded-lg bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => reviewCreatorRequest(req.id, 'rejected')}
                                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
                        {pendingSellers.map((seller) => (
                          <div
                            key={seller.handle}
                            className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#21252C] dark:text-white truncate">
                                {seller.name}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                @{seller.handle} · {seller.tagline}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => setSellerStatus(seller.handle, 'approved')}
                                className="px-3 py-1.5 rounded-lg bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => setSellerStatus(seller.handle, 'suspended')}
                                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  <section className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                      <div>
                        <h2 className="text-sm font-bold text-[#21252C] dark:text-white">
                          Pending Product Approvals
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Review, edit, or publish submitted items
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('listings')}
                        className="text-xs font-semibold text-[#7A1424] dark:text-[#F8951E] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        All products
                      </button>
                    </div>

                    {pendingListings.length === 0 ? (
                      <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                        No products waiting for approval.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
                        {pendingListings.map((item) => (
                          <div
                            key={item.id}
                            className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#21252C] dark:text-white truncate">
                                {item.title}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                                {item.category} · {formatPriceTzs(item)} · @{item.creatorHandle}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => setProductModalState({ mode: 'edit', product: item })}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => setProductStatus(item.id, 'active')}
                                className="px-3 py-1.5 rounded-lg bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                              >
                                Approve
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>

                {/* Recent Mobile Money Transactions */}
                <section className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                    <h2 className="text-sm font-bold text-[#21252C] dark:text-white">
                      Recent Mobile Money Transactions
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="text-xs font-semibold text-[#7A1424] dark:text-[#F8951E] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Open full ledger
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          <th className="py-3 px-5">Receipt</th>
                          <th className="py-3 px-4">Product</th>
                          <th className="py-3 px-4">Method</th>
                          <th className="py-3 px-4 text-right">Amount</th>
                          <th className="py-3 px-5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-sm">
                        {orders.slice(0, 5).map((order) => (
                          <tr key={order.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                            <td className="py-3 px-5 font-mono text-xs font-semibold text-[#21252C] dark:text-white whitespace-nowrap">
                              {order.receiptCode}
                            </td>
                            <td className="py-3 px-4 text-[#21252C] dark:text-slate-200 max-w-xs truncate">
                              {order.productTitle}
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                              {order.provider}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums text-xs font-semibold text-[#21252C] dark:text-white whitespace-nowrap">
                              TZS {order.grossTzs.toLocaleString('en-US')}
                            </td>
                            <td className="py-3 px-5 whitespace-nowrap">
                              <PayoutStatusLabel status={order.payoutStatus} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}

            {/* PRODUCTS & SERVICES TAB */}
            {activeTab === 'listings' && (
              <div className="space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={listingQuery}
                      onChange={(e) => setListingQuery(e.target.value)}
                      placeholder="Search products by title, category, or creator..."
                      aria-label="Search admin products"
                      className="w-full h-10 pl-10 pr-4 rounded-xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Filter products by category"
                      value={listingCategoryFilter}
                      onChange={(e) =>
                        setListingCategoryFilter(e.target.value as 'all' | ProductCategory)
                      }
                      className="h-10 px-3 rounded-xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-xs font-semibold text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E] cursor-pointer"
                    >
                      <option value="all">All Categories</option>
                      {categories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>

                    <div className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 w-fit">
                      {(['all', 'active', 'pending', 'hidden'] as const).map((statusOpt) => (
                        <button
                          key={statusOpt}
                          type="button"
                          onClick={() => setListingStatusFilter(statusOpt)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors whitespace-nowrap cursor-pointer ${
                            listingStatusFilter === statusOpt
                              ? 'bg-[#21252C] text-white dark:bg-white dark:text-[#21252C]'
                              : 'text-slate-600 dark:text-slate-400 hover:text-[#21252C] dark:hover:text-white'
                          }`}
                        >
                          {statusOpt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Categories Manager */}
                <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Categories Manager ({categories.length})
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Add custom categories anytime. Categories appear automatically when posting &amp; filtering on the storefront.
                      </p>
                    </div>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setNewCategoryError('');
                        setAddingCategory(true);
                        try {
                          const res = await addMarketplaceCategory(newCategoryName);
                          if (!res.valid) {
                            setNewCategoryError(res.error || 'Could not add category.');
                          } else {
                            setNewCategoryName('');
                          }
                        } finally {
                          setAddingCategory(false);
                        }
                      }}
                      className="flex items-center gap-2 shrink-0"
                    >
                      <input
                        type="text"
                        value={newCategoryName}
                        onChange={(e) => {
                          setNewCategoryName(e.target.value);
                          setNewCategoryError('');
                        }}
                        placeholder="Add new category..."
                        aria-label="New marketplace category"
                        className="h-9 w-44 sm:w-52 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                      />
                      <button
                        type="submit"
                        disabled={addingCategory}
                        className="h-9 px-3.5 rounded-lg bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-60 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{addingCategory ? 'Adding...' : 'Add Category'}</span>
                      </button>
                    </form>
                  </div>

                  {newCategoryError && (
                    <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                      {newCategoryError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5">
                    {categories.map((cat) => {
                      const usageCount = allProducts.filter(
                        (p) => p.category.toLowerCase() === cat.toLowerCase()
                      ).length;
                      return (
                        <span
                          key={cat}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-[#21252C] dark:text-slate-200"
                        >
                          <span>{cat}</span>
                          <span className="text-[10px] font-mono tabular-nums text-slate-400">
                            ({usageCount})
                          </span>
                          {usageCount === 0 && (
                            <button
                              type="button"
                              onClick={() => void deleteMarketplaceCategory(cat)}
                              aria-label={`Remove unused category ${cat}`}
                              className="text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {filteredListings.length === 0 ? (
                    <div className="p-10 text-center space-y-3">
                      <p className="text-sm font-semibold text-[#21252C] dark:text-white">
                        No products match this filter
                      </p>
                      <button
                        type="button"
                        onClick={() => setProductModalState({ mode: 'create' })}
                        className="px-4 py-2 rounded-lg bg-[#7A1424] text-white text-xs font-semibold cursor-pointer"
                      >
                        Add First Product
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            <th className="py-3 px-4">Product / Service</th>
                            <th className="py-3 px-3">Creator</th>
                            <th className="py-3 px-3 text-right">Price</th>
                            <th className="py-3 px-3">Popular</th>
                            <th className="py-3 px-3">Status</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-sm">
                          {filteredListings.map((item) => {
                            const effStatus = getEffectiveProductStatus(item, productStatuses);
                            const creatorName =
                              creatorsByHandle[item.creatorHandle]?.name ?? item.creatorHandle;
                            return (
                              <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                                <td className="py-3 px-4 max-w-[240px]">
                                  <button
                                    type="button"
                                    onClick={() => setProductModalState({ mode: 'edit', product: item })}
                                    className="font-semibold text-[#21252C] dark:text-white hover:text-[#7A1424] dark:hover:text-[#F8951E] text-left truncate block max-w-full cursor-pointer"
                                  >
                                    {item.title}
                                  </button>
                                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                    {item.category} · {getListingKindShortLabel(item.kind)} · {getDeliverySummaryLabel(item.deliveredContent)}
                                  </p>
                                </td>
                                <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                  {creatorName}
                                </td>
                                <td className="py-3 px-3 text-right font-mono tabular-nums text-xs font-semibold text-[#21252C] dark:text-white whitespace-nowrap">
                                  {formatPriceTzs(item)}
                                </td>
                                <td className="py-3 px-3 whitespace-nowrap">
                                  <select
                                    aria-label={`Most popular slot for ${item.title}`}
                                    value={item.trendingRank ? String(item.trendingRank) : 'none'}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      adminSetProductTrendingRank(
                                        item.id,
                                        val === 'none' ? undefined : (Number(val) as PopularRank)
                                      );
                                    }}
                                    className={`h-8 px-2 rounded-lg border text-xs font-semibold cursor-pointer focus:outline-none ${
                                      item.trendingRank
                                        ? 'bg-[#7A1424]/10 dark:bg-[#F8951E]/15 border-[#7A1424]/30 dark:border-[#F8951E]/40 text-[#7A1424] dark:text-[#F8951E]'
                                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                                    }`}
                                  >
                                    <option value="none">Standard</option>
                                    {POPULAR_RANK_OPTIONS.map((rank) => (
                                      <option key={rank} value={String(rank)}>
                                        Popular #{rank}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td className="py-3 px-3 whitespace-nowrap">
                                  <ListingStatusLabel status={effStatus} />
                                </td>
                                <td className="py-3 px-4 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setProductModalState({ mode: 'edit', product: item })
                                      }
                                      aria-label={`Edit ${item.title}`}
                                      className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#21252C] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Pencil className="w-3 h-3" />
                                      <span>Edit</span>
                                    </button>
                                    {effStatus !== 'active' ? (
                                      <button
                                        type="button"
                                        onClick={() => setProductStatus(item.id, 'active')}
                                        className="px-2.5 py-1 rounded-lg bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold cursor-pointer"
                                      >
                                        {effStatus === 'pending' ? 'Approve' : 'Restore'}
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setProductStatus(item.id, 'hidden')}
                                        className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <Eye className="w-3 h-3" />
                                        <span>Hide</span>
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setConfirmDelete({
                                          kind: 'product',
                                          id: item.id,
                                          label: item.title,
                                        })
                                      }
                                      aria-label={`Delete ${item.title}`}
                                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* POSTS & COMMENTS TAB */}
            {activeTab === 'posts' && (
              <div className="space-y-4">
                <div className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 w-fit">
                  <button
                    type="button"
                    onClick={() => setPostsSubTab('marketplace')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                      postsSubTab === 'marketplace'
                        ? 'bg-[#21252C] text-white dark:bg-white dark:text-[#21252C]'
                        : 'text-slate-600 dark:text-slate-400 hover:text-[#21252C] dark:hover:text-white'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Marketplace Posts ({allPosts.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPostsSubTab('comments')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                      postsSubTab === 'comments'
                        ? 'bg-[#21252C] text-white dark:bg-white dark:text-[#21252C]'
                        : 'text-slate-600 dark:text-slate-400 hover:text-[#21252C] dark:hover:text-white'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>
                      Product Comments (
                      {allProducts.reduce((acc, p) => acc + p.comments.length, 0)})
                    </span>
                  </button>
                </div>

                {postsSubTab === 'marketplace' ? (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="relative flex-1 max-w-md">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="search"
                          value={postQuery}
                          onChange={(e) => setPostQuery(e.target.value)}
                          placeholder="Search posts by title, author, or category..."
                          aria-label="Search marketplace posts"
                          className="w-full h-10 pl-10 pr-4 rounded-xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                        />
                      </div>

                      <div className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 w-fit">
                        {(['all', 'published', 'draft', 'hidden'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setPostStatusFilter(st)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                              postStatusFilter === st
                                ? 'bg-[#21252C] text-white dark:bg-white dark:text-[#21252C]'
                                : 'text-slate-600 dark:text-slate-400 hover:text-[#21252C] dark:hover:text-white'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                      {filteredPosts.length === 0 ? (
                        <div className="p-10 text-center space-y-3">
                          <p className="text-sm font-semibold text-[#21252C] dark:text-white">
                            No posts found
                          </p>
                          <button
                            type="button"
                            onClick={() => setPostModalState({ mode: 'create' })}
                            className="px-4 py-2 rounded-lg bg-[#7A1424] text-white text-xs font-semibold cursor-pointer"
                          >
                            Create First Post
                          </button>
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
                          {filteredPosts.map((post) => (
                            <div
                              key={post.id}
                              className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/60 dark:hover:bg-slate-800/30"
                            >
                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                  <span className="font-semibold text-[#7A1424] dark:text-[#F8951E]">
                                    {post.category}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>{post.authorName}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums">{post.publishedAt}</span>
                                  <span aria-hidden="true">·</span>
                                  <PostStatusLabel status={post.status} />
                                  {post.pinned && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-semibold text-amber-700 dark:text-amber-400">
                                        Pinned
                                      </span>
                                    </>
                                  )}
                                </div>
                                <h3 className="text-sm font-bold text-[#21252C] dark:text-white">
                                  {post.title}
                                </h3>
                                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                                  {post.excerpt}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setPostModalState({ mode: 'edit', post })}
                                  aria-label={`Edit ${post.title}`}
                                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#21252C] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Pencil className="w-3 h-3" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => togglePinPost(post.id)}
                                  aria-label={`${post.pinned ? 'Unpin' : 'Pin'} ${post.title}`}
                                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Pin className="w-3 h-3" />
                                  <span>{post.pinned ? 'Unpin' : 'Pin'}</span>
                                </button>
                                {post.status !== 'published' ? (
                                  <button
                                    type="button"
                                    onClick={() => setPostStatus(post.id, 'published')}
                                    className="px-2.5 py-1 rounded-lg bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold cursor-pointer"
                                  >
                                    Publish
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setPostStatus(post.id, 'hidden')}
                                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                  >
                                    Hide
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDelete({
                                      kind: 'post',
                                      id: post.id,
                                      label: post.title,
                                    })
                                  }
                                  aria-label={`Delete ${post.title}`}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="relative max-w-md">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={commentQuery}
                        onChange={(e) => setCommentQuery(e.target.value)}
                        placeholder="Search product comments by author, product, or text..."
                        aria-label="Search product comments"
                        className="w-full h-10 pl-10 pr-4 rounded-xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                      />
                    </div>

                    <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                      {allProductComments.length === 0 ? (
                        <div className="p-10 text-center space-y-3">
                          <p className="text-sm font-semibold text-[#21252C] dark:text-white">
                            No product comments match this query
                          </p>
                          <button
                            type="button"
                            onClick={() => setCommentModalState({ mode: 'create' })}
                            className="px-4 py-2 rounded-lg bg-[#7A1424] text-white text-xs font-semibold cursor-pointer"
                          >
                            Add Product Comment
                          </button>
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
                          {allProductComments.map(({ product, comment }) => (
                            <div key={`${product.id}-${comment.id}`} className="p-5 space-y-3">
                              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                <div className="space-y-1 min-w-0">
                                  <p className="text-xs text-slate-500 dark:text-slate-400">
                                    On{' '}
                                    <span className="font-semibold text-[#21252C] dark:text-slate-200">
                                      {product.title}
                                    </span>{' '}
                                    · <span className="font-mono">{comment.date}</span> ·{' '}
                                    <span className="font-mono tabular-nums">{comment.likes} likes</span>
                                  </p>
                                  <p className="text-sm font-semibold text-[#21252C] dark:text-white">
                                    {comment.author}
                                  </p>
                                  <p className="text-sm text-slate-600 dark:text-slate-300">
                                    {comment.body}
                                  </p>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setCommentModalState({
                                        mode: 'edit',
                                        productId: product.id,
                                        comment,
                                      })
                                    }
                                    aria-label={`Edit comment by ${comment.author}`}
                                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#21252C] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Pencil className="w-3 h-3" />
                                    <span>Edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmDelete({
                                        kind: 'comment',
                                        productId: product.id,
                                        commentId: comment.id,
                                        label: `comment by ${comment.author}`,
                                      })
                                    }
                                    aria-label={`Delete comment by ${comment.author}`}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              {comment.replies.length > 0 && (
                                <div className="pl-4 border-l border-slate-200 dark:border-slate-700 space-y-2">
                                  {comment.replies.map((reply) => (
                                    <div
                                      key={reply.id}
                                      className="flex items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400"
                                    >
                                      <div>
                                        <span className="font-semibold text-[#21252C] dark:text-slate-200">
                                          {reply.author}:
                                        </span>{' '}
                                        <span>{reply.body}</span>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          adminDeleteProductReply(product.id, comment.id, reply.id)
                                        }
                                        aria-label={`Delete reply by ${reply.author}`}
                                        className="text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* HOME IMAGE CAROUSEL TAB */}
            {activeTab === 'carousel' && (
              <div className="space-y-4">
                <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#7A1424] dark:text-[#F8951E]" />
                      <h2 className="text-sm font-bold text-[#21252C] dark:text-white">
                        Live Storefront Carousel Slides ({carouselSlides.filter((s) => s.active).length} active / {carouselSlides.length} total)
                      </h2>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Add new promo images, reorder slides, temporarily hide slides, or remove them from the top of the Home page.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateToPortal('user', '/')}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#21252C] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
                  >
                    <span>Preview Home</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {carouselSlides.length === 0 ? (
                  <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
                    <Images className="w-9 h-9 mx-auto text-slate-400" />
                    <p className="text-sm font-bold text-[#21252C] dark:text-white">
                      No slides in Home Image Carousel
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                      Add a custom banner image or restore the default featured product slides.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setCarouselModalState({ mode: 'create' })}
                        className="px-4 py-2 rounded-lg bg-[#7A1424] text-white text-xs font-semibold cursor-pointer"
                      >
                        Add Slide
                      </button>
                      <button
                        type="button"
                        onClick={adminResetCarouselSlides}
                        className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#21252C] dark:text-white cursor-pointer"
                      >
                        Restore Defaults
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {carouselSlides.map((slide, index) => (
                      <article
                        key={slide.id}
                        className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col"
                      >
                        <div className="relative aspect-[16/9] bg-slate-900 overflow-hidden">
                          {slide.imageUrl ? (
                            <img
                              src={slide.imageUrl}
                              alt={slide.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-[#7A1424] to-[#2B060C]" />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
                          <div className="absolute top-3 left-3 flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-full bg-slate-950/80 text-white text-[11px] font-bold font-mono">
                              Slide #{index + 1}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                slide.active
                                  ? 'bg-emerald-500/90 text-white'
                                  : 'bg-slate-600/90 text-white'
                              }`}
                            >
                              {slide.active ? 'Visible' : 'Hidden'}
                            </span>
                          </div>
                          <div className="absolute bottom-3 left-3 right-3 text-white">
                            <p className="text-[11px] text-white/80 truncate">
                              {[slide.category, slide.priceLabel].filter(Boolean).join(' · ') || 'Featured Banner'}
                            </p>
                            <h3 className="text-sm font-bold leading-snug line-clamp-1">
                              {slide.title}
                            </h3>
                          </div>
                        </div>

                        <div className="p-3.5 flex flex-wrap items-center justify-between gap-2 mt-auto border-t border-slate-200/80 dark:border-slate-800">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={index === 0}
                              onClick={() => adminMoveCarouselSlide(slide.id, 'up')}
                              aria-label={`Move ${slide.title} earlier`}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={index === carouselSlides.length - 1}
                              onClick={() => adminMoveCarouselSlide(slide.id, 'down')}
                              aria-label={`Move ${slide.title} later`}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => adminToggleCarouselSlide(slide.id)}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                            >
                              {slide.active ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                              <span>{slide.active ? 'Hide' : 'Show'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setCarouselModalState({ mode: 'edit', slide })}
                              aria-label={`Edit slide ${slide.title}`}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#21252C] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDelete({
                                  kind: 'carousel',
                                  id: slide.id,
                                  label: slide.title,
                                })
                              }
                              aria-label={`Remove slide ${slide.title}`}
                              className="px-2.5 py-1 rounded-lg border border-red-200 dark:border-red-900/50 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* SELLERS & REQUESTS TAB */}
            {activeTab === 'sellers' && (
              <AdminSellersSection
                onAddSeller={() => setSellerModalState({ mode: 'create' })}
                onEditSeller={(seller) => setSellerModalState({ mode: 'edit', seller })}
                onRequestDeleteSeller={(seller) =>
                  setConfirmDelete({
                    kind: 'seller',
                    handle: seller.handle,
                    label: seller.name,
                  })
                }
                onRequestDeleteRequest={(req: CreatorRequest) =>
                  setConfirmDelete({
                    kind: 'creatorRequest',
                    id: req.id,
                    label: `seller request from ${req.userName}`,
                  })
                }
                onMessageApplicant={(email, name) => {
                  setSelectedThreadEmail(email);
                  setComposedApplicant({ email, name });
                  setActiveTab('messages');
                }}
              />
            )}

            {/* ORDERS & PAYOUTS TAB */}
            {activeTab === 'orders' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {providerBreakdown.map((item) => {
                    const selected = providerFilter === item.provider;
                    return (
                      <button
                        key={item.provider}
                        type="button"
                        onClick={() =>
                          setProviderFilter((prev) =>
                            prev === item.provider ? 'all' : item.provider
                          )
                        }
                        className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#7A1424] text-white border-transparent'
                            : 'bg-white dark:bg-[#151B26] border-slate-200 dark:border-slate-800 hover:border-[#7A1424]/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-bold ${
                              selected ? 'text-white' : 'text-[#21252C] dark:text-white'
                            }`}
                          >
                            {item.provider}
                          </span>
                          <span
                            className={`text-[11px] font-mono tabular-nums ${
                              selected ? 'text-white/85' : 'text-slate-400'
                            }`}
                          >
                            {item.count} {item.count === 1 ? 'order' : 'orders'}
                          </span>
                        </div>
                        <p
                          className={`mt-1.5 text-sm font-bold font-mono tabular-nums ${
                            selected ? 'text-[#F8951E]' : 'text-[#7A1424] dark:text-[#F8951E]'
                          }`}
                        >
                          TZS {item.volumeTzs.toLocaleString('en-US')}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={orderQuery}
                      onChange={(e) => setOrderQuery(e.target.value)}
                      placeholder="Search receipt DS-..., phone, or product..."
                      aria-label="Search orders and receipts"
                      className="w-full h-10 pl-10 pr-4 rounded-xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Filter by payment provider"
                      value={providerFilter}
                      onChange={(e) =>
                        setProviderFilter(e.target.value as 'all' | MobileMoneyProvider)
                      }
                      className="h-10 px-3 rounded-xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-xs font-semibold text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E] cursor-pointer"
                    >
                      <option value="all">All Networks</option>
                      <option value="M-Pesa">M-Pesa</option>
                      <option value="Airtel Money">Airtel Money</option>
                      <option value="Mixx by Yas">Mixx by Yas</option>
                      <option value="Halotel">Halotel</option>
                    </select>

                    <select
                      aria-label="Filter by payout status"
                      value={payoutFilter}
                      onChange={(e) => setPayoutFilter(e.target.value as 'all' | PayoutStatus)}
                      className="h-10 px-3 rounded-xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-xs font-semibold text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E] cursor-pointer"
                    >
                      <option value="all">All Statuses</option>
                      <option value="pending">Pending Payout</option>
                      <option value="paid">Paid</option>
                      <option value="refunded">Refunded</option>
                    </select>
                  </div>
                </div>

                <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {filteredOrders.length === 0 ? (
                    <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                      No mobile money transactions match these filters.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            <th className="py-3 px-4">Receipt</th>
                            <th className="py-3 px-3">Product</th>
                            <th className="py-3 px-3">Mobile Money</th>
                            <th className="py-3 px-3 text-right">Amount</th>
                            <th className="py-3 px-3">Status</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-sm">
                          {filteredOrders.map((order) => (
                            <tr key={order.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                              <td className="py-3 px-4 whitespace-nowrap">
                                <p className="font-mono text-xs font-semibold text-[#21252C] dark:text-white">
                                  {order.receiptCode}
                                </p>
                                <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                                  {order.createdAt}
                                </p>
                              </td>
                              <td className="py-3 px-3 max-w-[220px]">
                                <p className="text-xs font-semibold text-[#21252C] dark:text-slate-200 truncate">
                                  {order.productTitle}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                  @{order.creatorHandle}
                                </p>
                              </td>
                              <td className="py-3 px-3 whitespace-nowrap">
                                <p className="text-xs font-medium text-[#21252C] dark:text-slate-200">
                                  {order.provider}
                                </p>
                                <p className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                                  {order.buyerPhone}
                                </p>
                              </td>
                              <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                                <p className="text-xs font-semibold text-[#21252C] dark:text-white">
                                  TZS {order.grossTzs.toLocaleString('en-US')}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                  Net TZS {order.netPayoutTzs.toLocaleString('en-US')}
                                </p>
                              </td>
                              <td className="py-3 px-3 whitespace-nowrap">
                                <PayoutStatusLabel status={order.payoutStatus} />
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                {order.payoutStatus === 'pending' && (
                                  <div className="inline-flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => settleOrderPayout(order.id)}
                                      className="px-2.5 py-1 rounded-lg bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold cursor-pointer"
                                    >
                                      Settle Payout
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => refundOrder(order.id)}
                                      className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                    >
                                      Refund
                                    </button>
                                  </div>
                                )}
                                {order.payoutStatus === 'paid' && (
                                  <span className="text-xs text-slate-400">Settled</span>
                                )}
                                {order.payoutStatus === 'refunded' && (
                                  <span className="text-xs text-slate-400">Closed</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* DIRECT MESSAGES TAB */}
            {activeTab === 'messages' && (
              <div className="space-y-4">
                {/* Active Support Channels synced with User Portal (/more & /contact) */}
                <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#7A1424] dark:text-[#F8951E]">
                      Active User Portal Support Channels (/more &amp; /contact)
                    </p>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-mono">{siteContent.contactEmail}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-mono">{siteContent.supportPhone}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MessageCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span className="font-mono">WhatsApp: {siteContent.whatsappNumber}</span>
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        Hours: {siteContent.supportHours}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openPagesSubTab('contact')}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-[#21252C] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                    >
                      Edit Contact &amp; Socials
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateToPortal('user', '/more')}
                      className="px-3 py-1.5 rounded-lg bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                    >
                      <span>Preview /more</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* Thread List + New Conversation Composer */}
                  <div className="lg:col-span-5 bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            value={messageQuery}
                            onChange={(e) => setMessageQuery(e.target.value)}
                            placeholder="Search customer messages..."
                            aria-label="Search customer messages"
                            className="w-full h-9 pl-9 pr-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setNewMsgOpen((prev) => !prev);
                            setNewMsgError('');
                          }}
                          className="h-9 px-3 rounded-lg bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {newMsgOpen ? (
                            <>
                              <X className="w-3.5 h-3.5" />
                              <span>Close</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              <span>New Message</span>
                            </>
                          )}
                        </button>
                      </div>

                      {newMsgOpen && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const cleanName = newMsgName.trim();
                            const cleanEmail = newMsgEmail.trim().toLowerCase();
                            if (!cleanName || !cleanEmail.includes('@')) {
                              setNewMsgError(
                                'Enter a recipient name and valid email address.'
                              );
                              return;
                            }
                            setNewMsgError('');
                            setSelectedThreadEmail(cleanEmail);
                            setComposedApplicant({ email: cleanEmail, name: cleanName });
                            setNewMsgOpen(false);
                            setNewMsgRecipientKey('custom');
                            setNewMsgName('');
                            setNewMsgEmail('');
                          }}
                          className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2.5"
                        >
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Start Conversation with User or Seller
                          </p>
                          <select
                            aria-label="Choose existing recipient"
                            value={newMsgRecipientKey}
                            onChange={(e) => {
                              const val = e.target.value;
                              setNewMsgRecipientKey(val);
                              setNewMsgError('');
                              if (val === 'custom') {
                                setNewMsgName('');
                                setNewMsgEmail('');
                                return;
                              }
                              const matched = directRecipients.find(
                                (r) => r.email.toLowerCase() === val.toLowerCase()
                              );
                              if (matched) {
                                setNewMsgName(matched.name);
                                setNewMsgEmail(matched.email);
                              }
                            }}
                            className="w-full h-9 px-2.5 rounded-lg bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-700 text-xs text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                          >
                            <option value="custom">Enter custom customer email...</option>
                            {directRecipients.map((recipient) => (
                              <option key={recipient.email} value={recipient.email}>
                                {recipient.name} — {recipient.roleLabel} ({recipient.email})
                              </option>
                            ))}
                          </select>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={newMsgName}
                              onChange={(e) => setNewMsgName(e.target.value)}
                              placeholder="Customer name"
                              aria-label="Recipient name"
                              className="h-9 px-2.5 rounded-lg bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-700 text-xs text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                            />
                            <input
                              type="email"
                              value={newMsgEmail}
                              onChange={(e) => setNewMsgEmail(e.target.value)}
                              placeholder="customer@email.com"
                              aria-label="Recipient email"
                              className="h-9 px-2.5 rounded-lg bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-700 text-xs text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                            />
                          </div>
                          {newMsgError && (
                            <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                              {newMsgError}
                            </p>
                          )}
                          <div className="flex justify-end">
                            <button
                              type="submit"
                              className="px-3 py-1.5 rounded-lg bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold cursor-pointer"
                            >
                              Open Thread
                            </button>
                          </div>
                        </form>
                      )}
                    </div>

                    {messageThreads.length === 0 ? (
                      <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                        No direct customer messages yet. Messages sent from User Portal (/more or /contact) appear here.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-200/70 dark:divide-slate-800/70 max-h-[480px] overflow-y-auto">
                        {messageThreads.map((thread) => {
                          const selected =
                            !composedApplicant &&
                            activeThread?.userEmail.toLowerCase() ===
                              thread.userEmail.toLowerCase();
                          return (
                            <button
                              key={thread.userEmail}
                              type="button"
                              onClick={() => {
                                setComposedApplicant(null);
                                setSelectedThreadEmail(thread.userEmail);
                                markThreadRead(thread.userEmail, 'admin');
                              }}
                              className={`w-full p-4 text-left transition-colors cursor-pointer ${
                                selected
                                  ? 'bg-[#7A1424]/8 dark:bg-[#F8951E]/10'
                                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-bold text-[#21252C] dark:text-white truncate">
                                  {thread.userName}
                                </span>
                                {thread.unreadForAdmin > 0 && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#7A1424] text-white text-[10px] font-bold tabular-nums shrink-0">
                                    {thread.unreadForAdmin} new
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-400 truncate">
                                {thread.userEmail}
                              </p>
                              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 truncate">
                                {thread.lastMessage.sender === 'admin' ? 'You: ' : ''}
                                {thread.lastMessage.body}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Conversation Thread & Admin Reply */}
                  <div className="lg:col-span-7 bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col min-h-[440px]">
                    {(() => {
                      const matchedApplicant =
                        composedApplicant &&
                        (!activeThread ||
                          activeThread.userEmail.toLowerCase() !==
                            composedApplicant.email.toLowerCase())
                          ? composedApplicant
                          : null;
                      const targetEmail =
                        matchedApplicant?.email ?? activeThread?.userEmail ?? null;
                      const targetName =
                        matchedApplicant?.name ?? activeThread?.userName ?? null;
                      const threadMessages = matchedApplicant
                        ? []
                        : activeThread?.messages ?? [];

                      if (!targetEmail || !targetName) {
                        return (
                          <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-sm text-slate-500 dark:text-slate-400 gap-2">
                            <p>Select a customer thread to read messages and reply directly.</p>
                            <p className="text-xs text-slate-400">
                              Or click &ldquo;New Message&rdquo; to initiate a direct message to any customer or seller.
                            </p>
                          </div>
                        );
                      }

                      return (
                        <>
                          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <h2 className="text-sm font-bold text-[#21252C] dark:text-white truncate">
                                {targetName}
                              </h2>
                              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                {targetEmail}
                              </p>
                            </div>
                            <span className="text-xs font-semibold text-[#7A1424] dark:text-[#F8951E] shrink-0">
                              Replying as {adminSettings.displayName}
                            </span>
                          </div>

                          <div className="flex-1 p-4 sm:p-5 space-y-3 overflow-y-auto max-h-[340px] bg-slate-50/70 dark:bg-[#0B0F17]/60">
                            {threadMessages.length === 0 ? (
                              <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-8">
                                Start a direct conversation with {targetName}. Your message will appear immediately in their User Portal inbox and on the More page.
                              </p>
                            ) : (
                              threadMessages.map((msg) => {
                                const isAdmin = msg.sender === 'admin';
                                const shortTime = msg.createdAt
                                  ? msg.createdAt.slice(0, 16).replace('T', ' ')
                                  : '';
                                return (
                                  <div
                                    key={msg.id}
                                    className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                                  >
                                    <span className="text-[10px] text-slate-400 mb-1 px-1">
                                      {isAdmin
                                        ? `${adminSettings.displayName} (Admin)`
                                        : targetName}
                                      {shortTime ? ` · ${shortTime}` : ''}
                                    </span>
                                    <div
                                      className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-line ${
                                        isAdmin
                                          ? 'bg-[#7A1424] text-white rounded-br-sm'
                                          : 'bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-[#21252C] dark:text-slate-100 rounded-bl-sm'
                                      }`}
                                    >
                                      {msg.body}
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>

                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              if (!adminReplyDraft.trim()) return;
                              sendDirectMessage(adminReplyDraft, {
                                asAdminToEmail: targetEmail,
                                asAdminToName: targetName,
                              });
                              markThreadRead(targetEmail, 'admin');
                              setSelectedThreadEmail(targetEmail);
                              setComposedApplicant(null);
                              setAdminReplyDraft('');
                            }}
                            className="p-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
                          >
                            <input
                              type="text"
                              value={adminReplyDraft}
                              onChange={(e) => setAdminReplyDraft(e.target.value)}
                              placeholder={`Message ${targetName}...`}
                              aria-label="Admin reply message"
                              className="flex-1 h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                            />
                            <button
                              type="submit"
                              disabled={!adminReplyDraft.trim()}
                              className="h-10 px-4 rounded-xl bg-[#7A1424] hover:bg-[#5E0E1B] disabled:opacity-45 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Send Reply</span>
                            </button>
                          </form>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>
            )}

            {/* SITE PAGES & FOOTER TAB */}
            {activeTab === 'pages' && (
              <AdminPagesSection
                onOpenPostsTab={() => setActiveTab('posts')}
                onOpenMessagesTab={() => setActiveTab('messages')}
                onPreviewPath={(path) => navigateToPortal('user', path === '/store' ? '/' : path)}
                requestedSubTab={requestedPagesSubTab}
              />
            )}

            {/* ADMIN SETTINGS & SECURITY TAB */}
            {activeTab === 'settings' && (
              <AdminSettingsSection
                onOpenContactSettings={() => openPagesSubTab('contact')}
              />
            )}
          </div>
        </div>
      </main>

      {/* Product Add/Edit Modal */}
      {productModalState && (
        <AdminProductModal
          mode={productModalState.mode}
          initialProduct={
            productModalState.mode === 'edit' ? productModalState.product : undefined
          }
          initialStatus={
            productModalState.mode === 'edit'
              ? getEffectiveProductStatus(productModalState.product, productStatuses)
              : 'active'
          }
          creators={creators}
          categories={categories}
          onAddCategory={addMarketplaceCategory}
          onClose={() => setProductModalState(null)}
          onSave={(product, status) => {
            if (productModalState.mode === 'create') {
              adminCreateProduct(product, status);
            } else {
              updateProductListing(product.id, product, status);
            }
            setProductModalState(null);
          }}
        />
      )}

      {/* Post Add/Edit Modal */}
      {postModalState && (
        <AdminPostModal
          mode={postModalState.mode}
          initialPost={postModalState.mode === 'edit' ? postModalState.post : undefined}
          creators={creators}
          onClose={() => setPostModalState(null)}
          onSave={(post) => {
            if (postModalState.mode === 'create') {
              createPost(post);
            } else {
              updatePost(post.id, post);
            }
            setPostModalState(null);
          }}
        />
      )}

      {/* Comment Add/Edit Modal */}
      {commentModalState && (
        <AdminCommentModal
          mode={commentModalState.mode}
          products={allProducts}
          initialProductId={commentModalState.productId}
          initialComment={
            commentModalState.mode === 'edit' ? commentModalState.comment : undefined
          }
          onClose={() => setCommentModalState(null)}
          onSave={({ productId, commentId, author, body, likes }) => {
            if (commentModalState.mode === 'create') {
              adminAddProductComment({ productId, author, body });
            } else if (commentId) {
              adminUpdateProductComment({ productId, commentId, author, body, likes });
            }
            setCommentModalState(null);
          }}
        />
      )}

      {/* Seller Add/Edit Modal */}
      {sellerModalState && (
        <AdminSellerModal
          mode={sellerModalState.mode}
          initialSeller={sellerModalState.mode === 'edit' ? sellerModalState.seller : undefined}
          initialStatus={
            sellerModalState.mode === 'edit'
              ? getEffectiveSellerStatus(sellerModalState.seller, sellerStatuses)
              : 'approved'
          }
          existingHandles={creators.map((c) => c.handle)}
          onClose={() => setSellerModalState(null)}
          onSave={(seller, status) => {
            if (sellerModalState.mode === 'create') {
              adminCreateSeller(seller, status);
            } else {
              adminUpdateSeller(seller.handle, seller, status);
            }
            setSellerModalState(null);
          }}
        />
      )}

      {/* Carousel Slide Add/Edit Modal */}
      {carouselModalState && (
        <AdminCarouselModal
          mode={carouselModalState.mode}
          initialSlide={
            carouselModalState.mode === 'edit' ? carouselModalState.slide : undefined
          }
          products={allProducts}
          creatorsByHandle={creatorsByHandle}
          onClose={() => setCarouselModalState(null)}
          onSave={(slide) => {
            adminSaveCarouselSlide(slide);
            setCarouselModalState(null);
          }}
        />
      )}

      {/* Delete Confirmation Dialog */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-title"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
            <h2
              id="confirm-delete-title"
              className="text-lg font-bold text-[#21252C] dark:text-white"
            >
              Confirm Permanent Removal
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Remove <span className="font-semibold text-[#21252C] dark:text-white">{confirmDelete.label}</span> from Ibnstore? This action updates the live storefront immediately.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 rounded-[10px] border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-[10px] bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
