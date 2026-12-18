import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_CREATOR_REQUESTS,
  INITIAL_CREATORS,
  INITIAL_ORDERS,
  INITIAL_POSTS,
  INITIAL_PRODUCTS,
} from '../data/marketplaceData';
import {
  isSupabaseConfigured,
  SUPABASE_URL,
  supabase,
  supabaseConfigError,
} from '../lib/supabase';
import { formatSupabaseErrorMessage } from '../utils/supabaseEnv';
import {
  adminUpdateOrderPayoutRpc,
  checkIsCurrentUserAdmin,
  createCheckoutOrderRpc,
  createSignedProductFileUrl,
  deleteCommentRow,
  deleteCreatorRequestRow,
  deleteCreatorRow,
  deletePostRow,
  deleteProductRow,
  deleteCategoryRow,
  fetchAdminSnapshot,
  fetchAuthenticatedUserData,
  fetchMarketplacePublicSnapshot,
  getAdminMfaStatus,
  incrementProductViewsRpc,
  insertCategoryRow,
  insertCommentRow,
  insertDirectMessageRow,
  markThreadReadRows,
  replaceCarouselSlidesRows,
  reviewCreatorRequestRpc,
  saveSiteSettingsRow,
  submitCreatorRequestRow,
  subscribeToMarketplaceChanges,
  toggleCommentLikeRpc,
  toggleFollowCreatorRpc,
  toggleWishlistRow,
  unlockFreeProductRpc,
  updateCommentRow,
  updateCreatorStatusRow,
  updateProductStatusRow,
  updateProductTrendingRankRow,
  upsertCreatorRow,
  upsertPostRow,
  upsertProductRow,
  upsertProfileRow,
  verifyAdminTotpCode,
} from '../services/supabaseData';
import type {
  AdminOrder,
  AdminSession,
  AdminSettingsConfig,
  CarouselSlide,
  Creator,
  CreatorRequest,
  CreatorRequestStatus,
  DeliveredFile,
  DirectMessage,
  ListingStatus,
  MarketplacePost,
  MobileMoneyProvider,
  PopularRank,
  PostStatus,
  Product,
  SellerStatus,
  SiteContentConfig,
  UserSession,
} from '../types/marketplace';
import { deriveUserHandle, getCreatorRequestStatusForUser } from '../utils/account';
import {
  buildDefaultCarouselSlides,
  DEFAULT_ADMIN_SETTINGS,
  getEffectiveProductStatus,
  getEffectiveSellerStatus,
  moveCarouselSlide,
  normalizeAdminSettings,
  PRIMARY_ADMIN_EMAIL,
  triggerDeliveredFileDownload,
  validateAdminPasswordChange,
  validateAdminSignInInput,
} from '../utils/admin';
import {
  buildAuthRedirectUrl,
  buildCrossPortalUrl,
  getEnvPortalConfig,
  parseAuthCallbackUrl,
  resolvePortalPath,
  type PortalMode,
} from '../utils/portal';
import {
  MARKETPLACE_CATEGORIES,
  mergeMarketplaceCategories,
  normalizeCategoryName,
  slugifyCategoryName,
} from '../utils/marketplace';
import { DEFAULT_SITE_CONTENT, normalizeSiteContent } from '../utils/siteContent';
import {
  consumeRateLimit,
  generateSecureId,
  resetRateLimit,
  validateStrongPassword,
} from '../utils/security';

interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'error';
}

const THEME_STORAGE_KEY = 'ibnstore_theme';

function loadThemePreference(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

interface MarketplaceContextValue {
  portalMode: PortalMode;
  navigateToPortal: (targetPortal: 'user' | 'admin', path?: string) => void;
  supabaseConfigured: boolean;
  supabaseConfigError: string | null;
  isLoadingMarketplace: boolean;
  refreshMarketplaceData: () => Promise<void>;
  currentPath: string;
  navigate: (to: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  user: UserSession | null;
  signIn: (email: string, password: string) => Promise<{ valid: boolean; error?: string }>;
  signUp: (input: {
    name: string;
    email: string;
    password: string;
  }) => Promise<{ valid: boolean; needsConfirmation?: boolean; error?: string }>;
  resendConfirmationEmail: (email: string) => Promise<{ valid: boolean; error?: string }>;
  signInWithGoogle: () => Promise<{ valid: boolean; error?: string }>;
  sendPasswordReset: (email: string) => Promise<{ valid: boolean; error?: string }>;
  passwordRecoveryMode: boolean;
  completePasswordRecovery: (newPassword: string) => Promise<{ valid: boolean; error?: string }>;
  authCallbackError: string | null;
  clearAuthCallbackError: () => void;
  signOut: () => Promise<void>;
  adminSession: AdminSession | null;
  adminMfaChallenge: { factorId: string; email: string } | null;
  adminSignIn: (email: string, password: string) => Promise<{ valid: boolean; error?: string }>;
  verifyAdminMfa: (code: string) => Promise<{ valid: boolean; error?: string }>;
  cancelAdminMfa: () => Promise<void>;
  adminSignOut: () => Promise<void>;
  creators: Creator[];
  creatorsByHandle: Record<string, Creator>;
  allProducts: Product[];
  products: Product[];
  categories: string[];
  addMarketplaceCategory: (name: string) => Promise<{ valid: boolean; error?: string }>;
  deleteMarketplaceCategory: (name: string) => Promise<void>;
  allPosts: MarketplacePost[];
  posts: MarketplacePost[];
  unlockedIds: string[];
  savedIds: string[];
  followedHandles: string[];
  productStatuses: Record<string, ListingStatus>;
  sellerStatuses: Record<string, SellerStatus>;
  orders: AdminOrder[];
  unlockProduct: (productId: string) => Promise<void>;
  recordOrder: (params: {
    product: Product;
    provider: MobileMoneyProvider;
    phone: string;
  }) => Promise<AdminOrder | null>;
  downloadProductFile: (product: Product, file: DeliveredFile) => Promise<void>;
  incrementProductView: (productId: string) => void;
  toggleSaveProduct: (productId: string) => void;
  toggleFollowCreator: (handle: string) => void;
  addComment: (productId: string, body: string, parentCommentId?: string) => void;
  toggleCommentLike: (productId: string, commentId: string, replyId?: string) => void;
  publishProduct: (product: Product) => void;
  adminCreateProduct: (product: Product, status?: ListingStatus) => void;
  updateProductListing: (productId: string, updated: Product, status?: ListingStatus) => void;
  setProductStatus: (productId: string, status: ListingStatus) => void;
  deleteProductListing: (productId: string) => void;
  createPost: (post: MarketplacePost) => void;
  updatePost: (postId: string, updated: MarketplacePost) => void;
  setPostStatus: (postId: string, status: PostStatus) => void;
  togglePinPost: (postId: string) => void;
  deletePost: (postId: string) => void;
  adminAddProductComment: (params: {
    productId: string;
    author: string;
    body: string;
  }) => void;
  adminUpdateProductComment: (params: {
    productId: string;
    commentId: string;
    author: string;
    body: string;
    likes: number;
  }) => void;
  adminDeleteProductComment: (productId: string, commentId: string) => void;
  adminDeleteProductReply: (productId: string, commentId: string, replyId: string) => void;
  adminCreateSeller: (creator: Creator, status?: SellerStatus) => void;
  adminUpdateSeller: (handle: string, updated: Creator, status?: SellerStatus) => void;
  adminDeleteSeller: (handle: string) => void;
  setSellerStatus: (handle: string, status: SellerStatus) => void;
  toggleSellerVerified: (handle: string) => void;
  settleOrderPayout: (orderId: string) => void;
  refundOrder: (orderId: string) => void;
  toasts: ToastItem[];
  notify: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  accountModalOpen: boolean;
  setAccountModalOpen: (open: boolean) => void;
  adminChatOpen: boolean;
  setAdminChatOpen: (open: boolean) => void;
  creatorRequests: CreatorRequest[];
  userCreatorStatus: CreatorRequestStatus;
  submitCreatorRequest: (input: { tagline: string; reason: string }) => void;
  reviewCreatorRequest: (requestId: string, decision: 'approved' | 'rejected') => void;
  deleteCreatorRequest: (requestId: string) => void;
  updateUserAccount: (updates: {
    name?: string;
    phone?: string;
    bio?: string;
    avatarDataUrl?: string;
    preferredNetwork?: MobileMoneyProvider;
    notifyOrders?: boolean;
    notifyAdminReplies?: boolean;
    newPassword?: string;
  }) => Promise<{ valid: boolean; error?: string }>;
  directMessages: DirectMessage[];
  sendDirectMessage: (
    body: string,
    options?: { asAdminToEmail?: string; asAdminToName?: string }
  ) => void;
  markThreadRead: (userEmail: string, reader: 'user' | 'admin') => void;
  carouselSlides: CarouselSlide[];
  hasCustomCarousel: boolean;
  adminSaveCarouselSlide: (slide: CarouselSlide) => void;
  adminDeleteCarouselSlide: (slideId: string) => void;
  adminToggleCarouselSlide: (slideId: string) => void;
  adminMoveCarouselSlide: (slideId: string, direction: 'up' | 'down') => void;
  adminResetCarouselSlides: () => void;
  adminSetProductTrendingRank: (productId: string, rank: PopularRank | undefined) => void;
  siteContent: SiteContentConfig;
  updateSiteContent: (
    updater: (prev: SiteContentConfig) => SiteContentConfig,
    toastMessage?: string
  ) => void;
  resetSiteContent: () => void;
  submitContactMessage: (input: { name: string; email: string; message: string }) => void;
  adminSettings: AdminSettingsConfig;
  updateAdminSettings: (
    updates: Partial<Omit<AdminSettingsConfig, 'passwordUpdatedAt'>>,
    toastMessage?: string
  ) => void;
  changeAdminPassword: (input: {
    currentPasscode: string;
    newPasscode: string;
    confirmPasscode: string;
  }) => Promise<{
    valid: boolean;
    errors: { currentPasscode?: string; newPasscode?: string; confirmPasscode?: string };
  }>;
  resetAdminPreferences: () => void;
}

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

export function MarketplaceProvider({
  children,
  portalMode = 'combined',
}: {
  children: React.ReactNode;
  portalMode?: PortalMode;
}) {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadThemePreference());
  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (typeof window === 'undefined') return '/';
    return `${window.location.pathname}${window.location.search}`;
  });
  const [searchQuery, setSearchQuery] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('q') ?? '';
  });

  const [isLoadingMarketplace, setIsLoadingMarketplace] = useState<boolean>(isSupabaseConfigured);
  const [supabaseSchemaWarning, setSupabaseSchemaWarning] = useState<string | null>(null);
  const [passwordRecoveryMode, setPasswordRecoveryMode] = useState<boolean>(false);
  const [authCallbackError, setAuthCallbackError] = useState<string | null>(null);
  const [user, setUser] = useState<UserSession | null>(null);
  const [adminSession, setAdminSession] = useState<AdminSession | null>(null);
  const [adminMfaChallenge, setAdminMfaChallenge] = useState<{
    factorId: string;
    email: string;
  } | null>(null);

  const [creatorsState, setCreatorsState] = useState<Creator[]>(() =>
    isSupabaseConfigured ? [] : INITIAL_CREATORS
  );
  const [productsState, setProductsState] = useState<Product[]>(() =>
    isSupabaseConfigured ? [] : INITIAL_PRODUCTS
  );
  const [postsState, setPostsState] = useState<MarketplacePost[]>(() =>
    isSupabaseConfigured ? [] : INITIAL_POSTS
  );
  const [dbCategories, setDbCategories] = useState<string[]>(() =>
    isSupabaseConfigured ? [] : MARKETPLACE_CATEGORIES
  );
  const [orders, setOrders] = useState<AdminOrder[]>(() =>
    isSupabaseConfigured ? [] : INITIAL_ORDERS
  );
  const [creatorRequests, setCreatorRequests] = useState<CreatorRequest[]>(() =>
    isSupabaseConfigured ? [] : INITIAL_CREATOR_REQUESTS
  );
  const [directMessages, setDirectMessages] = useState<DirectMessage[]>([]);
  const [storedCarouselSlides, setStoredCarouselSlides] = useState<CarouselSlide[] | null>(null);
  const [siteContent, setSiteContent] = useState<SiteContentConfig>(DEFAULT_SITE_CONTENT);
  const [adminSettings, setAdminSettings] = useState<AdminSettingsConfig>(DEFAULT_ADMIN_SETTINGS);

  const [unlockedIds, setUnlockedIds] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [followedHandles, setFollowedHandles] = useState<string[]>([]);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [adminChatOpen, setAdminChatOpen] = useState(false);

  const notify = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = generateSecureId('toast');
    setToasts((prev) => [...prev, { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage preference errors
    }
  }, [theme]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(`${window.location.pathname}${window.location.search}`);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshMarketplaceData = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setIsLoadingMarketplace(false);
      return;
    }

    try {
      const publicData = await fetchMarketplacePublicSnapshot();
      if (publicData) {
        if (publicData.schemaMissing || publicData.syncError) {
          setCreatorsState((prev) => (prev.length > 0 ? prev : INITIAL_CREATORS));
          setProductsState((prev) => (prev.length > 0 ? prev : INITIAL_PRODUCTS));
          setPostsState((prev) => (prev.length > 0 ? prev : INITIAL_POSTS));
          setSupabaseSchemaWarning(
            publicData.schemaMissing
              ? import.meta.env.PROD
                ? 'Marketplace data service is temporarily unavailable. Please try again shortly.'
                : "Supabase database tables are not set up yet (or schema cache needs reload). Run 202612070001_initial_schema.sql and 202612070002_seed_catalog.sql in Supabase SQL Editor, then run: NOTIFY pgrst, 'reload schema';"
              : `Supabase sync warning: ${formatSupabaseErrorMessage(publicData.syncError, SUPABASE_URL)}`
          );
        } else {
          setSupabaseSchemaWarning(null);
          setCreatorsState(publicData.creators);
          setProductsState(publicData.products);
          setPostsState(publicData.posts);
          setDbCategories(publicData.categories);
          setStoredCarouselSlides(
            publicData.carouselSlides.length > 0 ? publicData.carouselSlides : null
          );
          setSiteContent(publicData.siteContent);
          setAdminSettings(publicData.adminSettings);
        }
      }

      const { data: sessionData } = await supabase.auth.getSession();
      const authUser = sessionData.session?.user;

      if (authUser && !publicData?.schemaMissing) {
        const [privateData, adminCheck] = await Promise.all([
          fetchAuthenticatedUserData(authUser.id),
          checkIsCurrentUserAdmin(),
        ]);

        if (privateData) {
          const fallbackName =
            String(authUser.user_metadata?.full_name || authUser.user_metadata?.name || '')
              .trim() ||
            (authUser.email?.split('@')[0] ?? 'User');
          setUser(
            privateData.profile ?? {
              id: authUser.id,
              email: authUser.email ?? '',
              name: fallbackName,
              isSeller: false,
            }
          );
          setUnlockedIds(privateData.unlockedIds);
          setSavedIds(privateData.savedIds);
          setFollowedHandles(privateData.followedHandles);
          setCreatorRequests(privateData.creatorRequests);
          setDirectMessages(privateData.directMessages);
          setOrders(privateData.orders);
        }

        if (adminCheck.isAdmin) {
          const mfaStatus = await getAdminMfaStatus().catch(() => ({
            enabled: false,
            requiresVerification: false,
          }));
          if (mfaStatus.requiresVerification && 'factorId' in mfaStatus && mfaStatus.factorId) {
            setAdminSession(null);
            setAdminMfaChallenge({
              factorId: mfaStatus.factorId,
              email: authUser.email ?? PRIMARY_ADMIN_EMAIL,
            });
          } else {
            setAdminMfaChallenge(null);
            const adminSnap = await fetchAdminSnapshot();
            if (adminSnap) {
              setOrders(adminSnap.orders);
              setCreatorRequests(adminSnap.creatorRequests);
              setDirectMessages(adminSnap.directMessages);
            }
            setAdminSession({
              userId: authUser.id,
              email: authUser.email ?? PRIMARY_ADMIN_EMAIL,
              name: adminCheck.displayName ?? publicData?.adminSettings.displayName ?? 'Ibn rashidy',
              role: 'Super Admin',
              signedInAt: authUser.last_sign_in_at ?? new Date().toISOString(),
            });
          }
        } else {
          setAdminSession(null);
          setAdminMfaChallenge(null);
        }
      } else {
        setUser(null);
        setAdminSession(null);
        setAdminMfaChallenge(null);
        setUnlockedIds([]);
        setSavedIds([]);
        setFollowedHandles([]);
        setCreatorRequests(publicData?.schemaMissing ? INITIAL_CREATOR_REQUESTS : []);
        setDirectMessages([]);
        setOrders(publicData?.schemaMissing ? INITIAL_ORDERS : []);
      }
    } catch (err) {
      setCreatorsState((prev) => (prev.length > 0 ? prev : INITIAL_CREATORS));
      setProductsState((prev) => (prev.length > 0 ? prev : INITIAL_PRODUCTS));
      setPostsState((prev) => (prev.length > 0 ? prev : INITIAL_POSTS));
      setSupabaseSchemaWarning(
        err instanceof Error
          ? formatSupabaseErrorMessage(err, SUPABASE_URL)
          : 'Unable to reach Supabase marketplace tables.'
      );
    } finally {
      setIsLoadingMarketplace(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const cb = parseAuthCallbackUrl(window.location.search, window.location.hash);
      if (cb.errorMessage) {
        setAuthCallbackError(cb.errorMessage);
        notify(cb.errorMessage, 'error');
        window.history.replaceState({}, '', window.location.pathname);
        setCurrentPath(window.location.pathname);
      } else if (cb.isRecovery) {
        setPasswordRecoveryMode(true);
      }
    }

    if (!isSupabaseConfigured || !supabase) {
      setIsLoadingMarketplace(false);
      return;
    }

    void refreshMarketplaceData();

    const { data: authSub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecoveryMode(true);
      } else if (event === 'SIGNED_IN' && typeof window !== 'undefined') {
        const cb = parseAuthCallbackUrl(window.location.search, window.location.hash);
        if (cb.hasAuthTokens && !cb.errorMessage) {
          window.history.replaceState({}, '', window.location.pathname);
          setCurrentPath(window.location.pathname);
          if (cb.isRecovery) {
            setPasswordRecoveryMode(true);
          } else {
            notify('Email verified! You are now signed in.', 'success');
          }
        }
      }
      void refreshMarketplaceData();
    });

    const unsubscribeRealtime = subscribeToMarketplaceChanges(() => {
      void refreshMarketplaceData();
    });

    return () => {
      authSub.subscription.unsubscribe();
      unsubscribeRealtime();
    };
  }, [refreshMarketplaceData, notify]);

  const navigate = (to: string) => {
    const resolvedTo = resolvePortalPath(to, portalMode);
    if (resolvedTo === currentPath) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState({}, '', resolvedTo);
    setCurrentPath(resolvedTo);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const navigateToPortal = (targetPortal: 'user' | 'admin', path = '/') => {
    const resolved = buildCrossPortalUrl(targetPortal, path, portalMode, getEnvPortalConfig());
    if (resolved.external) {
      window.location.assign(resolved.url);
    } else {
      navigate(resolved.url);
    }
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const requireSupabaseForWrite = (): boolean => {
    if (!isSupabaseConfigured || !supabase) {
      notify(
        supabaseConfigError ||
          'Connect Supabase environment variables to persist marketplace actions.',
        'error'
      );
      return false;
    }
    return true;
  };

  const requireAdminForWrite = (): boolean => {
    if (!requireSupabaseForWrite()) return false;
    if (!adminSession) {
      notify('Administrator authentication is required for this action.', 'error');
      return false;
    }
    return true;
  };

  const signIn = async (email: string, password: string) => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        valid: false,
        error:
          supabaseConfigError ||
          'Supabase environment variables are not configured in this environment.',
      };
    }

    const cleanEmail = email.trim().toLowerCase();
    const rl = consumeRateLimit(`signin:${cleanEmail}`, 5, 60_000);
    if (!rl.allowed) {
      return {
        valid: false,
        error: `Too many sign-in attempts. Please wait ${rl.retryAfterSec}s before trying again.`,
      };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error || !data.user) {
      return {
        valid: false,
        error: error ? formatSupabaseErrorMessage(error, SUPABASE_URL) : 'Invalid email or password.',
      };
    }

    resetRateLimit(`signin:${cleanEmail}`);
    await refreshMarketplaceData();
    const displayName =
      String(data.user.user_metadata?.full_name || data.user.user_metadata?.name || '').trim() ||
      data.user.email?.split('@')[0] ||
      'Account';
    notify(`Signed in as ${displayName}`, 'success');
    return { valid: true };
  };

  const signUp = async (input: { name: string; email: string; password: string }) => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        valid: false,
        error:
          supabaseConfigError ||
          'Supabase environment variables are not configured in this environment.',
      };
    }

    const strength = validateStrongPassword(input.password);
    if (!strength.valid) {
      return { valid: false, error: strength.error };
    }

    const rl = consumeRateLimit('signup', 4, 120_000);
    if (!rl.allowed) {
      return {
        valid: false,
        error: `Too many registration attempts. Please try again in ${rl.retryAfterSec}s.`,
      };
    }

    const cleanName = input.name.trim();
    const cleanEmail = input.email.trim().toLowerCase();
    const currentOrigin = typeof window !== 'undefined' ? window.location.origin : undefined;
    const redirectUrl = buildAuthRedirectUrl(
      portalMode === 'admin' ? '/' : '/auth',
      portalMode,
      currentOrigin,
      getEnvPortalConfig()
    );

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password: input.password,
      options: {
        data: {
          full_name: cleanName,
          name: cleanName,
        },
        emailRedirectTo: redirectUrl,
      },
    });

    if (error) {
      return { valid: false, error: formatSupabaseErrorMessage(error, SUPABASE_URL) };
    }

    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return {
        valid: false,
        error: 'An account with this email already exists. Try signing in or resetting your password.',
      };
    }

    if (data.session) {
      await refreshMarketplaceData();
      notify(`Welcome to Ibnstore, ${cleanName}!`, 'success');
      return { valid: true, needsConfirmation: false };
    }

    notify('Confirmation link sent to your email. Confirm to complete sign up.', 'info');
    return { valid: true, needsConfirmation: true };
  };

  const resendConfirmationEmail = async (email: string) => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        valid: false,
        error:
          supabaseConfigError ||
          'Supabase environment variables are not configured in this environment.',
      };
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { valid: false, error: 'Enter your email address first.' };
    }

    const rl = consumeRateLimit(`resend:${cleanEmail}`, 3, 120_000);
    if (!rl.allowed) {
      return {
        valid: false,
        error: `Please wait ${rl.retryAfterSec}s before requesting another verification email.`,
      };
    }

    const currentOrigin = typeof window !== 'undefined' ? window.location.origin : undefined;
    const redirectUrl = buildAuthRedirectUrl(
      portalMode === 'admin' ? '/' : '/auth',
      portalMode,
      currentOrigin,
      getEnvPortalConfig()
    );

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: cleanEmail,
      options: {
        emailRedirectTo: redirectUrl,
      },
    });

    if (error) {
      return { valid: false, error: formatSupabaseErrorMessage(error, SUPABASE_URL) };
    }

    notify('Verification link re-sent. Check your inbox or spam folder.', 'success');
    return { valid: true };
  };

  const signInWithGoogle = async () => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        valid: false,
        error:
          supabaseConfigError ||
          'Supabase environment variables are not configured in this environment.',
      };
    }

    const currentOrigin = typeof window !== 'undefined' ? window.location.origin : undefined;
    const redirectUrl = buildAuthRedirectUrl(
      portalMode === 'admin' ? '/' : '/profile',
      portalMode,
      currentOrigin,
      getEnvPortalConfig()
    );

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUrl,
      },
    });

    if (error) {
      return { valid: false, error: formatSupabaseErrorMessage(error, SUPABASE_URL) };
    }
    return { valid: true };
  };

  const sendPasswordReset = async (email: string) => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        valid: false,
        error:
          supabaseConfigError ||
          'Supabase environment variables are not configured in this environment.',
      };
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { valid: false, error: 'Enter your account email first to reset password.' };
    }

    const rl = consumeRateLimit(`reset:${cleanEmail}`, 3, 120_000);
    if (!rl.allowed) {
      return {
        valid: false,
        error: `Please wait ${rl.retryAfterSec}s before requesting another password reset email.`,
      };
    }

    const currentOrigin = typeof window !== 'undefined' ? window.location.origin : undefined;
    const redirectUrl = buildAuthRedirectUrl(
      portalMode === 'admin' ? '/' : '/auth',
      portalMode,
      currentOrigin,
      getEnvPortalConfig()
    );

    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: redirectUrl,
    });

    if (error) {
      return { valid: false, error: formatSupabaseErrorMessage(error, SUPABASE_URL) };
    }
    notify('Password reset instructions sent if the account exists.', 'info');
    return { valid: true };
  };

  const completePasswordRecovery = async (newPassword: string) => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        valid: false,
        error:
          supabaseConfigError ||
          'Supabase environment variables are not configured in this environment.',
      };
    }
    const strength = validateStrongPassword(newPassword);
    if (!strength.valid) {
      return { valid: false, error: strength.error };
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      return { valid: false, error: formatSupabaseErrorMessage(error, SUPABASE_URL) };
    }

    setPasswordRecoveryMode(false);
    await refreshMarketplaceData();
    notify('Password updated successfully!', 'success');
    return { valid: true };
  };

  const clearAuthCallbackError = () => {
    setAuthCallbackError(null);
  };

  const signOut = async () => {
    setAccountModalOpen(false);
    setAdminChatOpen(false);
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setAdminSession(null);
    setAdminMfaChallenge(null);
    setUnlockedIds([]);
    setSavedIds([]);
    setFollowedHandles([]);
    notify('Signed out', 'info');
  };

  const adminSignIn = async (email: string, password: string) => {
    const check = validateAdminSignInInput(email, password);
    if (!check.valid) {
      return check;
    }
    if (!isSupabaseConfigured || !supabase) {
      return {
        valid: false,
        error:
          supabaseConfigError ||
          'Configure VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to sign in to Admin.',
      };
    }

    const cleanEmail = email.trim().toLowerCase();
    const rl = consumeRateLimit(`admin-signin:${cleanEmail}`, 5, 120_000);
    if (!rl.allowed) {
      return {
        valid: false,
        error: `Too many admin sign-in attempts. Wait ${rl.retryAfterSec}s before trying again.`,
      };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error || !data.user) {
      return {
        valid: false,
        error: error
          ? formatSupabaseErrorMessage(error, SUPABASE_URL)
          : 'Invalid administrator email or password.',
      };
    }

    const adminCheck = await checkIsCurrentUserAdmin();
    if (adminCheck.schemaMissing) {
      await supabase.auth.signOut();
      return {
        valid: false,
        error: import.meta.env.PROD
          ? 'Admin service is temporarily unavailable.'
          : "Database tables/functions are not set up yet. Run 202612070001_initial_schema.sql in Supabase SQL Editor, then run: NOTIFY pgrst, 'reload schema';",
      };
    }
    if (!adminCheck.isAdmin) {
      await supabase.auth.signOut();
      return {
        valid: false,
        error:
          'Access denied: this account does not hold verified Super Admin privileges in Supabase.',
      };
    }

    const mfaStatus = await getAdminMfaStatus().catch(() => ({
      enabled: false,
      requiresVerification: false,
    }));
    if (mfaStatus.requiresVerification && 'factorId' in mfaStatus && mfaStatus.factorId) {
      setAdminSession(null);
      setAdminMfaChallenge({
        factorId: mfaStatus.factorId,
        email: data.user.email ?? cleanEmail,
      });
      notify('Enter the 6-digit code from your authenticator app to finish Admin sign-in.', 'info');
      return { valid: true };
    }

    resetRateLimit(`admin-signin:${cleanEmail}`);
    await refreshMarketplaceData();
    notify(
      `Signed in to Ibnstore Admin Portal (${adminCheck.displayName ?? adminSettings.displayName})`,
      'success'
    );
    return { valid: true };
  };

  const verifyAdminMfa = async (code: string) => {
    if (!adminMfaChallenge || !supabase) {
      return { valid: false, error: 'No active 2FA verification challenge.' };
    }
    const rl = consumeRateLimit('admin-mfa', 5, 120_000);
    if (!rl.allowed) {
      return {
        valid: false,
        error: `Too many 2FA attempts. Wait ${rl.retryAfterSec}s before trying again.`,
      };
    }
    try {
      await verifyAdminTotpCode(adminMfaChallenge.factorId, code);
      resetRateLimit('admin-mfa');
      resetRateLimit(`admin-signin:${adminMfaChallenge.email.toLowerCase()}`);
      setAdminMfaChallenge(null);
      await refreshMarketplaceData();
      notify('Two-factor authentication verified.', 'success');
      return { valid: true };
    } catch (err) {
      return {
        valid: false,
        error: err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Invalid authenticator code.',
      };
    }
  };

  const cancelAdminMfa = async () => {
    setAdminMfaChallenge(null);
    setAdminSession(null);
    setUser(null);
    if (supabase) {
      await supabase.auth.signOut();
    }
  };

  const adminSignOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAdminSession(null);
    setAdminMfaChallenge(null);
    setUser(null);
    notify('Signed out of Admin Portal', 'info');
  };

  const productStatuses = useMemo(
    () =>
      Object.fromEntries(
        productsState.map((p) => [p.id, p.initialStatus ?? 'active'])
      ) as Record<string, ListingStatus>,
    [productsState]
  );

  const sellerStatuses = useMemo(
    () =>
      Object.fromEntries(
        creatorsState.map((c) => [c.handle, c.initialStatus ?? 'approved'])
      ) as Record<string, SellerStatus>,
    [creatorsState]
  );

  const creators = creatorsState;
  const creatorsByHandle = useMemo(
    () => Object.fromEntries(creators.map((c) => [c.handle, c])),
    [creators]
  );

  const allProducts = productsState;
  const categories = useMemo(
    () => mergeMarketplaceCategories(dbCategories, allProducts),
    [dbCategories, allProducts]
  );
  const products = useMemo(
    () =>
      allProducts.filter((p) => {
        const status = getEffectiveProductStatus(p, productStatuses);
        if (status !== 'active') return false;
        const creator = creatorsByHandle[p.creatorHandle];
        if (creator && getEffectiveSellerStatus(creator, sellerStatuses) === 'suspended') {
          return false;
        }
        return true;
      }),
    [allProducts, productStatuses, sellerStatuses, creatorsByHandle]
  );

  const allPosts = postsState;
  const posts = useMemo(
    () => allPosts.filter((p) => p.status === 'published'),
    [allPosts]
  );

  const carouselSlides = useMemo(() => {
    if (storedCarouselSlides && storedCarouselSlides.length > 0) {
      return storedCarouselSlides;
    }
    return buildDefaultCarouselSlides(products, creatorsByHandle, 6);
  }, [storedCarouselSlides, products, creatorsByHandle]);

  const hasCustomCarousel = Boolean(storedCarouselSlides && storedCarouselSlides.length > 0);

  const unlockProduct = async (productId: string) => {
    if (!requireSupabaseForWrite()) return;
    if (!user) {
      notify('Please sign in to unlock free content.', 'error');
      return;
    }
    try {
      await unlockFreeProductRpc(productId);
      setUnlockedIds((prev) => (prev.includes(productId) ? prev : [productId, ...prev]));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to unlock product.', 'error');
    }
  };

  const recordOrder = async (params: {
    product: Product;
    provider: MobileMoneyProvider;
    phone: string;
  }): Promise<AdminOrder | null> => {
    if (!requireSupabaseForWrite()) return null;
    const rl = consumeRateLimit(`order:${params.product.id}`, 4, 30_000);
    if (!rl.allowed) {
      notify(`Please wait ${rl.retryAfterSec}s before submitting another order.`, 'error');
      return null;
    }
    try {
      const order = await createCheckoutOrderRpc({
        productId: params.product.id,
        provider: params.provider,
        buyerPhone: params.phone,
      });
      if (order) {
        setOrders((prev) => [order, ...prev]);
        setUnlockedIds((prev) =>
          prev.includes(params.product.id) ? prev : [params.product.id, ...prev]
        );
      }
      return order;
    } catch (err) {
      notify(
        err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Checkout order failed.',
        'error'
      );
      return null;
    }
  };

  const downloadProductFile = async (product: Product, file: DeliveredFile) => {
    try {
      let signedUrl: string | undefined;
      if (file.storageBucket && file.storagePath && isSupabaseConfigured) {
        const resolved = await createSignedProductFileUrl(file.storageBucket, file.storagePath);
        if (resolved) signedUrl = resolved;
      }
      triggerDeliveredFileDownload(file, product.title, signedUrl);
      notify(`Downloading ${file.name} (${file.size})`, 'success');
    } catch (err) {
      notify(
        err instanceof Error
          ? err.message
          : 'Unable to generate download URL. Sign in and verify purchase access.',
        'error'
      );
    }
  };

  const incrementProductView = (productId: string) => {
    if (!isSupabaseConfigured) return;
    void incrementProductViewsRpc(productId);
  };

  const toggleSaveProduct = (productId: string) => {
    const exists = savedIds.includes(productId);
    const next = exists ? savedIds.filter((id) => id !== productId) : [productId, ...savedIds];
    setSavedIds(next);

    if (!user || !isSupabaseConfigured) {
      notify(
        user
          ? supabaseConfigError || 'Connect Supabase to save wishlist items.'
          : 'Sign in to save items to your persistent wishlist.',
        user ? 'error' : 'info'
      );
      if (!user) setSavedIds(savedIds);
      return;
    }

    void toggleWishlistRow(user.id, productId, !exists)
      .then(() => notify(exists ? 'Removed from your wishlist' : 'Added to your wishlist', 'info'))
      .catch((err) => {
        setSavedIds(savedIds);
        notify(err instanceof Error ? err.message : 'Wishlist update failed.', 'error');
      });
  };

  const toggleFollowCreator = (handle: string) => {
    if (!user) {
      notify('Sign in first to follow creators.', 'error');
      return;
    }
    if (!requireSupabaseForWrite()) return;

    const creatorName = creatorsByHandle[handle]?.name ?? handle;
    void toggleFollowCreatorRpc(handle)
      .then((followingNow) => {
        setFollowedHandles((prev) =>
          followingNow
            ? prev.includes(handle)
              ? prev
              : [...prev, handle]
            : prev.filter((h) => h !== handle)
        );
        setCreatorsState((prev) =>
          prev.map((c) =>
            c.handle === handle
              ? {
                  ...c,
                  followersCount: Math.max(0, c.followersCount + (followingNow ? 1 : -1)),
                }
              : c
          )
        );
        notify(
          followingNow ? `Following ${creatorName}` : `Unfollowed ${creatorName}`,
          'success'
        );
      })
      .catch((err) => notify(err instanceof Error ? err.message : 'Follow action failed.', 'error'));
  };

  const addComment = (productId: string, body: string, parentCommentId?: string) => {
    if (!user) {
      notify('Please sign in to post a comment.', 'error');
      return;
    }
    if (!requireSupabaseForWrite()) return;
    const rl = consumeRateLimit(`comment:${user.id}`, 5, 60_000);
    if (!rl.allowed) {
      notify(`You are posting too quickly. Try again in ${rl.retryAfterSec}s.`, 'error');
      return;
    }
    const trimmed = body.trim();
    if (!trimmed) return;

    const now = new Date();
    const dateStr = `${now.getMonth() + 1}/${now.getDate()}/${now.getFullYear()}`;
    const commentId = generateSecureId(parentCommentId ? 'r' : 'c');

    void insertCommentRow({
      id: commentId,
      productId,
      userId: user.id,
      parentCommentId: parentCommentId ?? null,
      author: user.name,
      dateLabel: dateStr,
      body: trimmed,
    })
      .then(() => {
        void refreshMarketplaceData();
        notify(parentCommentId ? 'Reply posted' : 'Comment posted', 'success');
      })
      .catch((err) =>
        notify(
          err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Failed to post comment.',
          'error'
        )
      );
  };

  const toggleCommentLike = (_productId: string, commentId: string, replyId?: string) => {
    if (!requireSupabaseForWrite()) return;
    const targetId = replyId ?? commentId;
    void toggleCommentLikeRpc(targetId)
      .then(() => refreshMarketplaceData())
      .catch(() => {});
  };

  const publishProduct = (product: Product) => {
    if (!user) {
      notify('Please sign in as an approved creator to publish.', 'error');
      return;
    }
    if (!requireSupabaseForWrite()) return;
    const status: ListingStatus = adminSettings.requireListingApproval ? 'pending' : 'active';
    const nextProduct: Product = { ...product, initialStatus: status };
    void upsertProductRow(nextProduct, status)
      .then(() => {
        setProductsState((prev) => [nextProduct, ...prev.filter((p) => p.id !== nextProduct.id)]);
        notify(
          status === 'pending'
            ? `Submitted "${product.title}" for Admin approval`
            : `Published "${product.title}" to Ibnstore`,
          'success'
        );
      })
      .catch((err) =>
        notify(
          err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Publish failed.',
          'error'
        )
      );
  };

  const adminCreateProduct = (product: Product, status: ListingStatus = 'active') => {
    if (!requireAdminForWrite()) return;
    const nextProduct: Product = { ...product, initialStatus: status };
    void (async () => {
      if (nextProduct.trendingRank) {
        await updateProductTrendingRankRow(nextProduct.id, nextProduct.trendingRank);
      }
      await upsertProductRow(nextProduct, status);
      await refreshMarketplaceData();
      notify(`Added product "${product.title}"`, 'success');
    })().catch((err) =>
      notify(
        err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Create product failed.',
        'error'
      )
    );
  };

  const updateProductListing = (
    productId: string,
    updated: Product,
    status?: ListingStatus
  ) => {
    if (!requireAdminForWrite()) return;
    const nextStatus = status ?? updated.initialStatus ?? productStatuses[productId] ?? 'active';
    const nextProduct: Product = { ...updated, initialStatus: nextStatus };
    void (async () => {
      await upsertProductRow(nextProduct, nextStatus);
      await updateProductTrendingRankRow(productId, nextProduct.trendingRank);
      await refreshMarketplaceData();
      notify(`Updated "${updated.title}"`, 'success');
    })().catch((err) =>
      notify(
        err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Update product failed.',
        'error'
      )
    );
  };

  const adminSetProductTrendingRank = (productId: string, rank: PopularRank | undefined) => {
    if (!requireAdminForWrite()) return;
    const existing = allProducts.find((p) => p.id === productId);
    if (!existing) return;
    void updateProductTrendingRankRow(productId, rank)
      .then(() => refreshMarketplaceData())
      .then(() =>
        notify(
          rank
            ? `Assigned "${existing.title}" as Most Popular #${rank}`
            : `Removed "${existing.title}" from Most Popular`,
          rank ? 'success' : 'info'
        )
      )
      .catch((err) => {
        const msg = err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Failed to update slot.';
        notify(msg, 'error');
      });
  };

  const addMarketplaceCategory = async (
    rawName: string
  ): Promise<{ valid: boolean; error?: string }> => {
    const cleanName = normalizeCategoryName(rawName);
    if (cleanName.length < 2) {
      return { valid: false, error: 'Category name must be at least 2 characters.' };
    }
    if (categories.some((c) => c.toLowerCase() === cleanName.toLowerCase())) {
      return { valid: false, error: `Category "${cleanName}" already exists.` };
    }
    if (!requireAdminForWrite()) {
      return { valid: false, error: 'Administrator authentication is required.' };
    }
    try {
      const slug = slugifyCategoryName(cleanName);
      await insertCategoryRow({
        id: slug,
        name: cleanName,
        slug,
        sortOrder: categories.length + 1,
      });
      setDbCategories((prev) =>
        mergeMarketplaceCategories([...prev, cleanName], allProducts)
      );
      await refreshMarketplaceData();
      notify(`Added category "${cleanName}"`, 'success');
      return { valid: true };
    } catch (err) {
      const msg = err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Failed to add category.';
      notify(msg, 'error');
      return { valid: false, error: msg };
    }
  };

  const deleteMarketplaceCategory = async (name: string): Promise<void> => {
    if (!requireAdminForWrite()) return;
    const inUseCount = allProducts.filter(
      (p) => p.category.toLowerCase() === name.toLowerCase()
    ).length;
    if (inUseCount > 0) {
      notify(
        `Cannot delete "${name}" because ${inUseCount} listing(s) use this category.`,
        'error'
      );
      return;
    }
    try {
      await deleteCategoryRow(name);
      setDbCategories((prev) =>
        prev.filter((c) => c.toLowerCase() !== name.toLowerCase())
      );
      await refreshMarketplaceData();
      notify(`Removed category "${name}"`, 'info');
    } catch (err) {
      notify(
        err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Failed to remove category.',
        'error'
      );
    }
  };

  const setProductStatus = (productId: string, status: ListingStatus) => {
    if (!requireAdminForWrite()) return;
    void updateProductStatusRow(productId, status)
      .then(() => {
        setProductsState((prev) =>
          prev.map((p) => (p.id === productId ? { ...p, initialStatus: status } : p))
        );
        const label =
          status === 'active'
            ? 'Listing approved & published'
            : status === 'hidden'
              ? 'Listing hidden from storefront'
              : 'Listing moved to pending';
        notify(label, status === 'hidden' ? 'info' : 'success');
      })
      .catch((err) => notify(err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Status update failed.', 'error'));
  };

  const deleteProductListing = (productId: string) => {
    if (!requireAdminForWrite()) return;
    void deleteProductRow(productId)
      .then(() => {
        setProductsState((prev) => prev.filter((p) => p.id !== productId));
        notify('Listing permanently removed', 'info');
      })
      .catch((err) => notify(err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Delete failed.', 'error'));
  };

  const createPost = (post: MarketplacePost) => {
    if (!user && !adminSession) {
      notify('Sign in first to create a post.', 'error');
      return;
    }
    if (!requireSupabaseForWrite()) return;
    void upsertPostRow(post)
      .then(() => {
        setPostsState((prev) => [post, ...prev.filter((p) => p.id !== post.id)]);
        notify(`Added post "${post.title}"`, 'success');
      })
      .catch((err) => notify(err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Failed to publish post.', 'error'));
  };

  const updatePost = (postId: string, updated: MarketplacePost) => {
    if (!requireAdminForWrite()) return;
    void upsertPostRow({ ...updated, id: postId })
      .then(() => {
        setPostsState((prev) => prev.map((p) => (p.id === postId ? updated : p)));
        notify(`Updated post "${updated.title}"`, 'success');
      })
      .catch((err) => notify(err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Update post failed.', 'error'));
  };

  const setPostStatus = (postId: string, status: PostStatus) => {
    if (!requireAdminForWrite()) return;
    const existing = allPosts.find((p) => p.id === postId);
    if (!existing) return;
    const updated: MarketplacePost = {
      ...existing,
      status,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    void upsertPostRow(updated)
      .then(() => {
        setPostsState((prev) => prev.map((p) => (p.id === postId ? updated : p)));
        const msg =
          status === 'published'
            ? 'Post published to storefront'
            : status === 'draft'
              ? 'Post moved to drafts'
              : 'Post hidden from storefront';
        notify(msg, status === 'hidden' ? 'info' : 'success');
      })
      .catch((err) => notify(err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Post status update failed.', 'error'));
  };

  const togglePinPost = (postId: string) => {
    if (!requireAdminForWrite()) return;
    const existing = allPosts.find((p) => p.id === postId);
    if (!existing) return;
    const updated: MarketplacePost = {
      ...existing,
      pinned: !existing.pinned,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    void upsertPostRow(updated)
      .then(() => refreshMarketplaceData())
      .then(() => notify(updated.pinned ? 'Post pinned to top' : 'Post unpinned', 'info'))
      .catch((err) => notify(err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Pin toggle failed.', 'error'));
  };

  const deletePost = (postId: string) => {
    if (!requireAdminForWrite()) return;
    void deletePostRow(postId)
      .then(() => {
        setPostsState((prev) => prev.filter((p) => p.id !== postId));
        notify('Post permanently removed', 'info');
      })
      .catch((err) => notify(err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Delete post failed.', 'error'));
  };

  const adminAddProductComment = (params: {
    productId: string;
    author: string;
    body: string;
  }) => {
    if (!requireAdminForWrite()) return;
    const now = new Date();
    const dateStr = `${now.getMonth() + 1}/${now.getDate()}/${now.getFullYear()}`;
    void insertCommentRow({
      id: generateSecureId('c-admin'),
      productId: params.productId,
      userId: adminSession?.userId ?? user?.id ?? null,
      author: params.author.trim() || adminSettings.displayName,
      dateLabel: dateStr,
      body: params.body.trim(),
    })
      .then(() => refreshMarketplaceData())
      .then(() => notify('Comment added to product listing', 'success'))
      .catch((err) => notify(err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Failed to add comment.', 'error'));
  };

  const adminUpdateProductComment = (params: {
    productId: string;
    commentId: string;
    author: string;
    body: string;
    likes: number;
  }) => {
    if (!requireAdminForWrite()) return;
    void updateCommentRow({
      commentId: params.commentId,
      author: params.author.trim() || adminSettings.displayName,
      body: params.body.trim(),
      likes: params.likes,
    })
      .then(() => refreshMarketplaceData())
      .then(() => notify('Product comment updated', 'success'))
      .catch((err) => notify(err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Comment update failed.', 'error'));
  };

  const adminDeleteProductComment = (_productId: string, commentId: string) => {
    if (!requireAdminForWrite()) return;
    void deleteCommentRow(commentId)
      .then(() => refreshMarketplaceData())
      .then(() => notify('Product comment deleted', 'info'))
      .catch((err) => notify(err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Comment delete failed.', 'error'));
  };

  const adminDeleteProductReply = (_productId: string, _commentId: string, replyId: string) => {
    if (!requireAdminForWrite()) return;
    void deleteCommentRow(replyId)
      .then(() => refreshMarketplaceData())
      .then(() => notify('Comment reply deleted', 'info'))
      .catch((err) => notify(err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Reply delete failed.', 'error'));
  };

  const adminCreateSeller = (creator: Creator, status: SellerStatus = 'approved') => {
    if (!requireAdminForWrite()) return;
    const nextCreator: Creator = { ...creator, initialStatus: status };
    void upsertCreatorRow(nextCreator, status)
      .then(() => {
        setCreatorsState((prev) => [
          ...prev.filter((c) => c.handle !== nextCreator.handle),
          nextCreator,
        ]);
        notify(`Added business seller "${creator.name}"`, 'success');
      })
      .catch((err) => notify(err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Add seller failed.', 'error'));
  };

  const adminUpdateSeller = (handle: string, updated: Creator, status?: SellerStatus) => {
    if (!requireAdminForWrite()) return;
    const nextStatus = status ?? updated.initialStatus ?? sellerStatuses[handle] ?? 'approved';
    const nextCreator: Creator = { ...updated, initialStatus: nextStatus };
    void upsertCreatorRow(nextCreator, nextStatus)
      .then(() => {
        setCreatorsState((prev) => prev.map((c) => (c.handle === handle ? nextCreator : c)));
        notify(`Updated seller "${updated.name}"`, 'success');
      })
      .catch((err) => notify(err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Update seller failed.', 'error'));
  };

  const adminDeleteSeller = (handle: string) => {
    if (!requireAdminForWrite()) return;
    void deleteCreatorRow(handle)
      .then(() => {
        setCreatorsState((prev) => prev.filter((c) => c.handle !== handle));
        notify(`Removed seller @${handle}`, 'info');
      })
      .catch((err) => notify(err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Remove seller failed.', 'error'));
  };

  const setSellerStatus = (handle: string, status: SellerStatus) => {
    if (!requireAdminForWrite()) return;
    const name = creatorsByHandle[handle]?.name ?? handle;
    void updateCreatorStatusRow(handle, status)
      .then(() => refreshMarketplaceData())
      .then(() => {
        const verb =
          status === 'approved' ? 'approved' : status === 'suspended' ? 'suspended' : 'moved to review';
        notify(`Seller ${name} ${verb}`, status === 'suspended' ? 'info' : 'success');
      })
      .catch((err) => notify(err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Seller status failed.', 'error'));
  };

  const toggleSellerVerified = (handle: string) => {
    if (!requireAdminForWrite()) return;
    const current = creatorsByHandle[handle];
    if (!current) return;
    const updated: Creator = { ...current, verified: !current.verified };
    void upsertCreatorRow(updated, updated.initialStatus ?? 'approved')
      .then(() => refreshMarketplaceData())
      .then(() =>
        notify(
          updated.verified
            ? `Verified badge enabled for ${current.name}`
            : `Verified badge removed for ${current.name}`,
          'success'
        )
      )
      .catch((err) => notify(err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Toggle failed.', 'error'));
  };

  const settleOrderPayout = (orderId: string) => {
    if (!requireAdminForWrite()) return;
    void adminUpdateOrderPayoutRpc(orderId, 'paid')
      .then(() => {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, payoutStatus: 'paid' } : o))
        );
        notify('Creator mobile money payout settled', 'success');
      })
      .catch((err) => notify(err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Settlement failed.', 'error'));
  };

  const refundOrder = (orderId: string) => {
    if (!requireAdminForWrite()) return;
    void adminUpdateOrderPayoutRpc(orderId, 'refunded')
      .then(() => {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, payoutStatus: 'refunded' } : o))
        );
        notify('Order marked as refunded', 'info');
      })
      .catch((err) => notify(err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Refund failed.', 'error'));
  };

  const userCreatorStatus = useMemo(
    () => getCreatorRequestStatusForUser(user, creatorRequests, sellerStatuses),
    [user, creatorRequests, sellerStatuses]
  );

  const updateUserAccount = async (updates: {
    name?: string;
    phone?: string;
    bio?: string;
    avatarDataUrl?: string;
    preferredNetwork?: MobileMoneyProvider;
    notifyOrders?: boolean;
    notifyAdminReplies?: boolean;
    newPassword?: string;
  }) => {
    if (!user || !isSupabaseConfigured || !supabase) {
      return {
        valid: false,
        error: supabaseConfigError || 'Sign in first to update your account.',
      };
    }

    try {
      let passwordTimestamp: string | undefined;
      if (updates.newPassword !== undefined && updates.newPassword.trim().length > 0) {
        const cleanPassword = updates.newPassword.trim();
        const strength = validateStrongPassword(cleanPassword);
        if (!strength.valid) {
          return { valid: false, error: strength.error };
        }
        const { error: passErr } = await supabase.auth.updateUser({
          password: cleanPassword,
        });
        if (passErr) {
          return { valid: false, error: formatSupabaseErrorMessage(passErr, SUPABASE_URL) };
        }
        passwordTimestamp = new Date().toISOString();
      }

      const profilePatch: Parameters<typeof upsertProfileRow>[1] = {};
      if (updates.name !== undefined) profilePatch.name = updates.name.trim();
      if (updates.phone !== undefined) profilePatch.phone = updates.phone.trim();
      if (updates.bio !== undefined) profilePatch.bio = updates.bio;
      if (updates.avatarDataUrl !== undefined) profilePatch.avatar_url = updates.avatarDataUrl;
      if (updates.preferredNetwork !== undefined) {
        profilePatch.preferred_network = updates.preferredNetwork;
      }
      if (updates.notifyOrders !== undefined) profilePatch.notify_orders = updates.notifyOrders;
      if (updates.notifyAdminReplies !== undefined) {
        profilePatch.notify_admin_replies = updates.notifyAdminReplies;
      }
      if (passwordTimestamp) profilePatch.password_updated_at = passwordTimestamp;

      if (Object.keys(profilePatch).length > 0) {
        await upsertProfileRow(user.id, profilePatch);
      }

      setUser((prev) =>
        prev
          ? {
              ...prev,
              name: updates.name !== undefined ? updates.name.trim() : prev.name,
              phone: updates.phone !== undefined ? updates.phone.trim() : prev.phone,
              bio: updates.bio !== undefined ? updates.bio : prev.bio,
              avatarDataUrl:
                updates.avatarDataUrl !== undefined ? updates.avatarDataUrl : prev.avatarDataUrl,
              preferredNetwork:
                updates.preferredNetwork !== undefined
                  ? updates.preferredNetwork
                  : prev.preferredNetwork,
              notifyOrders:
                updates.notifyOrders !== undefined ? updates.notifyOrders : prev.notifyOrders,
              notifyAdminReplies:
                updates.notifyAdminReplies !== undefined
                  ? updates.notifyAdminReplies
                  : prev.notifyAdminReplies,
              passwordUpdatedAt: passwordTimestamp ?? prev.passwordUpdatedAt,
            }
          : prev
      );

      notify(passwordTimestamp ? 'Password updated securely' : 'Account settings saved', 'success');
      return { valid: true };
    } catch (err) {
      const msg =
        err instanceof Error
          ? formatSupabaseErrorMessage(err, SUPABASE_URL)
          : 'Unable to save account settings.';
      notify(msg, 'error');
      return { valid: false, error: msg };
    }
  };

  const submitCreatorRequest = (input: { tagline: string; reason: string }) => {
    if (!user) return;
    if (!requireSupabaseForWrite()) return;
    const rl = consumeRateLimit(`creator-req:${user.id}`, 2, 120_000);
    if (!rl.allowed) {
      notify(`Please wait ${rl.retryAfterSec}s before submitting another request.`, 'error');
      return;
    }

    const handle = deriveUserHandle(user.email);
    const request: CreatorRequest = {
      id: generateSecureId('creq'),
      userId: user.id,
      userEmail: user.email,
      userName: user.name,
      handle,
      tagline: input.tagline.trim(),
      reason: input.reason.trim(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    void submitCreatorRequestRow(request)
      .then(() => {
        setCreatorRequests((prev) => [request, ...prev]);
        notify(`Creator access request sent to Admin ${adminSettings.displayName}`, 'success');
      })
      .catch((err) =>
        notify(
          err instanceof Error
            ? formatSupabaseErrorMessage(err, SUPABASE_URL)
            : 'Unable to send request.',
          'error'
        )
      );
  };

  const reviewCreatorRequest = (requestId: string, decision: 'approved' | 'rejected') => {
    if (!requireAdminForWrite()) return;
    const target = creatorRequests.find((r) => r.id === requestId);
    void reviewCreatorRequestRpc(requestId, decision)
      .then(() => refreshMarketplaceData())
      .then(() => {
        if (target) {
          notify(
            decision === 'approved'
              ? `${target.userName} approved as Ibnstore Seller`
              : `Seller request for ${target.userName} rejected`,
            decision === 'approved' ? 'success' : 'info'
          );
        }
      })
      .catch((err) =>
        notify(
          err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Review action failed.',
          'error'
        )
      );
  };

  const deleteCreatorRequest = (requestId: string) => {
    if (!requireAdminForWrite()) return;
    const target = creatorRequests.find((r) => r.id === requestId);
    void deleteCreatorRequestRow(requestId)
      .then(() => {
        setCreatorRequests((prev) => prev.filter((r) => r.id !== requestId));
        if (target) {
          notify(`Deleted seller request from ${target.userName}`, 'info');
        }
      })
      .catch((err) =>
        notify(
          err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Delete failed.',
          'error'
        )
      );
  };

  const sendDirectMessage = (
    body: string,
    options?: { asAdminToEmail?: string; asAdminToName?: string }
  ) => {
    if (!requireSupabaseForWrite()) return;
    const trimmed = body.trim();
    if (!trimmed) return;

    const isAdminReply = Boolean(options?.asAdminToEmail);
    if (isAdminReply && !adminSession) {
      notify('Administrator authentication is required to send Admin replies.', 'error');
      return;
    }
    const rl = consumeRateLimit(`dm:${user?.id ?? 'guest'}`, 8, 60_000);
    if (!rl.allowed) {
      notify(`Please wait ${rl.retryAfterSec}s before sending more messages.`, 'error');
      return;
    }
    const targetEmail = options?.asAdminToEmail ?? user?.email;
    const targetName =
      options?.asAdminToName ??
      (isAdminReply ? adminSettings.displayName : user?.name ?? 'Customer');
    if (!targetEmail) return;

    const newMsg: DirectMessage = {
      id: generateSecureId('dm'),
      userEmail: targetEmail,
      userName: targetName,
      sender: isAdminReply ? 'admin' : 'user',
      body: trimmed,
      createdAt: new Date().toISOString(),
      readByAdmin: isAdminReply,
      readByUser: !isAdminReply,
    };

    void insertDirectMessageRow({
      ...newMsg,
      userId: isAdminReply ? null : user?.id ?? null,
    })
      .then(() => {
        setDirectMessages((prev) => [...prev, newMsg]);
        notify(
          isAdminReply
            ? `Reply sent to ${targetEmail}`
            : `Message sent to ${adminSettings.displayName}`,
          'success'
        );
      })
      .catch((err) =>
        notify(
          err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Message send failed.',
          'error'
        )
      );
  };

  const markThreadRead = (userEmail: string, reader: 'user' | 'admin') => {
    if (!isSupabaseConfigured) return;
    const target = userEmail.toLowerCase();
    setDirectMessages((prev) =>
      prev.map((m) =>
        m.userEmail.toLowerCase() === target
          ? reader === 'admin'
            ? { ...m, readByAdmin: true }
            : { ...m, readByUser: true }
          : m
      )
    );
    void markThreadReadRows(userEmail, reader);
  };

  const adminSaveCarouselSlide = (slide: CarouselSlide) => {
    if (!requireAdminForWrite()) return;
    const baseSlides = storedCarouselSlides ?? carouselSlides;
    const exists = baseSlides.some((s) => s.id === slide.id);
    const nextSlides = exists
      ? baseSlides.map((s) => (s.id === slide.id ? slide : s))
      : [slide, ...baseSlides];
    void replaceCarouselSlidesRows(nextSlides)
      .then(() => {
        setStoredCarouselSlides(nextSlides);
        notify(`Carousel slide "${slide.title}" saved`, 'success');
      })
      .catch((err) =>
        notify(
          err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Failed to save slide.',
          'error'
        )
      );
  };

  const adminDeleteCarouselSlide = (slideId: string) => {
    if (!requireAdminForWrite()) return;
    const nextSlides = (storedCarouselSlides ?? carouselSlides).filter((s) => s.id !== slideId);
    void replaceCarouselSlidesRows(nextSlides)
      .then(() => {
        setStoredCarouselSlides(nextSlides);
        notify('Carousel slide removed from Home', 'info');
      })
      .catch((err) =>
        notify(
          err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Failed to delete slide.',
          'error'
        )
      );
  };

  const adminToggleCarouselSlide = (slideId: string) => {
    if (!requireAdminForWrite()) return;
    const nextSlides = (storedCarouselSlides ?? carouselSlides).map((s) =>
      s.id === slideId ? { ...s, active: !s.active } : s
    );
    void replaceCarouselSlidesRows(nextSlides)
      .then(() => {
        setStoredCarouselSlides(nextSlides);
        notify('Carousel slide visibility updated', 'info');
      })
      .catch((err) =>
        notify(
          err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Failed to update slide.',
          'error'
        )
      );
  };

  const adminMoveCarouselSlide = (slideId: string, direction: 'up' | 'down') => {
    if (!requireAdminForWrite()) return;
    const nextSlides = moveCarouselSlide(storedCarouselSlides ?? carouselSlides, slideId, direction);
    void replaceCarouselSlidesRows(nextSlides)
      .then(() => setStoredCarouselSlides(nextSlides))
      .catch((err) =>
        notify(
          err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Failed to reorder slides.',
          'error'
        )
      );
  };

  const adminResetCarouselSlides = () => {
    if (!requireAdminForWrite()) return;
    void replaceCarouselSlidesRows([])
      .then(() => {
        setStoredCarouselSlides(null);
        notify('Home carousel reset to default featured products', 'info');
      })
      .catch((err) =>
        notify(
          err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Failed to reset carousel.',
          'error'
        )
      );
  };

  const updateSiteContent = (
    updater: (prev: SiteContentConfig) => SiteContentConfig,
    toastMessage = 'Site pages & footer settings updated'
  ) => {
    if (!requireAdminForWrite()) return;
    const nextContent = normalizeSiteContent(updater(siteContent));
    void saveSiteSettingsRow({ siteContent: nextContent })
      .then(() => {
        setSiteContent(nextContent);
        notify(toastMessage, 'success');
      })
      .catch((err) =>
        notify(
          err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Failed to save site pages.',
          'error'
        )
      );
  };

  const resetSiteContent = () => {
    if (!requireAdminForWrite()) return;
    void saveSiteSettingsRow({ siteContent: DEFAULT_SITE_CONTENT })
      .then(() => {
        setSiteContent(DEFAULT_SITE_CONTENT);
        notify('Site pages & footer links restored to defaults', 'info');
      })
      .catch((err) =>
        notify(
          err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Failed to restore defaults.',
          'error'
        )
      );
  };

  const submitContactMessage = (input: { name: string; email: string; message: string }) => {
    if (!requireSupabaseForWrite()) return;
    const rl = consumeRateLimit(`contact:${input.email.trim().toLowerCase()}`, 3, 120_000);
    if (!rl.allowed) {
      notify(`Please wait ${rl.retryAfterSec}s before sending another message.`, 'error');
      return;
    }
    const newMsg: DirectMessage = {
      id: generateSecureId('contact'),
      userEmail: input.email.trim(),
      userName: input.name.trim(),
      sender: 'user',
      body: `[Contact Form] ${input.message.trim()}`,
      createdAt: new Date().toISOString(),
      readByAdmin: false,
      readByUser: true,
    };
    void insertDirectMessageRow({
      ...newMsg,
      userId: user?.id ?? null,
    })
      .then(() => setDirectMessages((prev) => [...prev, newMsg]))
      .catch((err) =>
        notify(
          err instanceof Error
            ? formatSupabaseErrorMessage(err, SUPABASE_URL)
            : 'Failed to submit contact form.',
          'error'
        )
      );
  };

  const updateAdminSettings = (
    updates: Partial<Omit<AdminSettingsConfig, 'passwordUpdatedAt'>>,
    toastMessage = 'Admin settings updated'
  ) => {
    if (!requireAdminForWrite()) return;
    const nextSettings = normalizeAdminSettings({
      ...adminSettings,
      ...updates,
    });
    void (async () => {
      await saveSiteSettingsRow({ adminConfig: nextSettings });
      if (supabase && adminSession) {
        await supabase
          .from('admin_roles')
          .update({
            display_name: nextSettings.displayName,
            role_label: nextSettings.roleLabel,
            support_bio: nextSettings.supportBio,
          })
          .eq('user_id', adminSession.userId);
      }
      setAdminSettings(nextSettings);
      setAdminSession((prev) =>
        prev
          ? {
              ...prev,
              name: nextSettings.displayName,
              email: nextSettings.email,
            }
          : null
      );
      notify(toastMessage, 'success');
    })().catch((err) =>
      notify(
        err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Save settings failed.',
        'error'
      )
    );
  };

  const changeAdminPassword = async (input: {
    currentPasscode: string;
    newPasscode: string;
    confirmPasscode: string;
  }) => {
    const check = validateAdminPasswordChange(input);
    if (!check.valid) {
      return check;
    }

    if (!isSupabaseConfigured || !supabase || !adminSession) {
      return {
        valid: false,
        errors: { currentPasscode: 'Active authenticated Admin session required.' },
      };
    }

    const { error: verifyErr } = await supabase.auth.signInWithPassword({
      email: adminSession.email,
      password: input.currentPasscode,
    });
    if (verifyErr) {
      return {
        valid: false,
        errors: { currentPasscode: 'Current administrator password is incorrect.' },
      };
    }

    const { error: updateErr } = await supabase.auth.updateUser({
      password: input.newPasscode.trim(),
    });
    if (updateErr) {
      return {
        valid: false,
        errors: { newPasscode: formatSupabaseErrorMessage(updateErr, SUPABASE_URL) },
      };
    }

    const nextSettings: AdminSettingsConfig = {
      ...adminSettings,
      passwordUpdatedAt: new Date().toISOString(),
    };
    await saveSiteSettingsRow({ adminConfig: nextSettings });
    setAdminSettings(nextSettings);
    notify('Admin password updated securely', 'success');
    return { valid: true, errors: {} };
  };

  const resetAdminPreferences = () => {
    if (!requireAdminForWrite()) return;
    const nextSettings: AdminSettingsConfig = {
      ...DEFAULT_ADMIN_SETTINGS,
      displayName: adminSettings.displayName,
      email: adminSettings.email,
      passwordUpdatedAt: adminSettings.passwordUpdatedAt,
    };
    void saveSiteSettingsRow({ adminConfig: nextSettings })
      .then(() => {
        setAdminSettings(nextSettings);
        notify('Admin dashboard preferences restored to defaults', 'info');
      })
      .catch((err) =>
        notify(
          err instanceof Error ? formatSupabaseErrorMessage(err, SUPABASE_URL) : 'Reset failed.',
          'error'
        )
      );
  };

  return (
    <MarketplaceContext.Provider
      value={{
        portalMode,
        navigateToPortal,
        supabaseConfigured: isSupabaseConfigured,
        supabaseConfigError: supabaseConfigError ?? supabaseSchemaWarning,
        isLoadingMarketplace,
        refreshMarketplaceData,
        currentPath,
        navigate,
        searchQuery,
        setSearchQuery,
        theme,
        toggleTheme,
        user,
        signIn,
        signUp,
        resendConfirmationEmail,
        signInWithGoogle,
        sendPasswordReset,
        passwordRecoveryMode,
        completePasswordRecovery,
        authCallbackError,
        clearAuthCallbackError,
        signOut,
        adminSession,
        adminMfaChallenge,
        adminSignIn,
        verifyAdminMfa,
        cancelAdminMfa,
        adminSignOut,
        creators,
        creatorsByHandle,
        allProducts,
        products,
        categories,
        addMarketplaceCategory,
        deleteMarketplaceCategory,
        allPosts,
        posts,
        unlockedIds,
        savedIds,
        followedHandles,
        productStatuses,
        sellerStatuses,
        orders,
        unlockProduct,
        recordOrder,
        downloadProductFile,
        incrementProductView,
        toggleSaveProduct,
        toggleFollowCreator,
        addComment,
        toggleCommentLike,
        publishProduct,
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
        toggleSellerVerified,
        settleOrderPayout,
        refundOrder,
        toasts,
        notify,
        dismissToast,
        accountModalOpen,
        setAccountModalOpen,
        adminChatOpen,
        setAdminChatOpen,
        creatorRequests,
        userCreatorStatus,
        submitCreatorRequest,
        reviewCreatorRequest,
        deleteCreatorRequest,
        updateUserAccount,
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
        updateSiteContent,
        resetSiteContent,
        submitContactMessage,
        adminSettings,
        updateAdminSettings,
        changeAdminPassword,
        resetAdminPreferences,
      }}
    >
      {children}
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace() {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) {
    throw new Error('useMarketplace must be used within MarketplaceProvider');
  }
  return ctx;
}
