import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  INITIAL_CREATOR_REQUESTS,
  INITIAL_CREATORS,
  INITIAL_ORDERS,
  INITIAL_POSTS,
  INITIAL_PRODUCTS,
} from '../data/marketplaceData';
import type {
  AdminOrder,
  AdminSession,
  AdminSettingsConfig,
  CarouselSlide,
  Creator,
  CreatorRequest,
  CreatorRequestStatus,
  DirectMessage,
  ListingStatus,
  MarketplacePost,
  MobileMoneyProvider,
  PostStatus,
  Product,
  SellerStatus,
  SiteContentConfig,
  UserSession,
} from '../types/marketplace';
import {
  deriveUserHandle,
  getCreatorRequestStatusForUser,
} from '../utils/account';
import {
  ADMIN_DEMO_EMAIL,
  ADMIN_DISPLAY_NAME,
  authenticateAdmin,
  buildDefaultCarouselSlides,
  calculatePlatformFee,
  DEFAULT_ADMIN_SETTINGS,
  getEffectiveProductStatus,
  getEffectiveSellerStatus,
  mergeCreatorsWithOverrides,
  mergePostsWithOverrides,
  mergeProductsWithOverrides,
  moveCarouselSlide,
  normalizeAdminSettings,
  validateAdminPasswordChange,
} from '../utils/admin';
import { setupAndroidHardwareBackButton, syncAndroidStatusBar } from '../utils/android';
import { isAdminRoutePath, normalizePortalPath, type PortalMode } from '../utils/portal';
import { DEFAULT_SITE_CONTENT, normalizeSiteContent } from '../utils/siteContent';

interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'error';
}

interface StoredState {
  theme: 'light' | 'dark';
  user: UserSession | null;
  adminSession: AdminSession | null;
  adminExplicitlySignedOut: boolean;
  unlockedIds: string[];
  savedIds: string[];
  followedHandles: string[];
  customProducts: Product[];
  productOverrides: Record<string, Product>;
  commentsByProduct: Record<string, Product['comments']>;
  productStatuses: Record<string, ListingStatus>;
  deletedProductIds: string[];
  customCreators: Creator[];
  creatorOverrides: Record<string, Creator>;
  deletedCreatorHandles: string[];
  sellerStatuses: Record<string, SellerStatus>;
  customPosts: MarketplacePost[];
  postOverrides: Record<string, MarketplacePost>;
  deletedPostIds: string[];
  orders: AdminOrder[];
  creatorRequests: CreatorRequest[];
  directMessages: DirectMessage[];
  carouselSlides: CarouselSlide[] | null;
  siteContent: SiteContentConfig;
  adminSettings: AdminSettingsConfig;
}

const STORAGE_KEY = 'ibnstore_marketplace_state_v1';

const DEFAULT_ADMIN_SESSION: AdminSession = {
  email: ADMIN_DEMO_EMAIL,
  name: ADMIN_DISPLAY_NAME,
  role: 'Super Admin',
  signedInAt: '2026-11-29T00:00:00.000Z',
};

const DEFAULT_STORED_STATE: StoredState = {
  theme: 'light',
  user: null,
  adminSession: DEFAULT_ADMIN_SESSION,
  adminExplicitlySignedOut: false,
  unlockedIds: [],
  savedIds: [],
  followedHandles: [],
  customProducts: [],
  productOverrides: {},
  commentsByProduct: {},
  productStatuses: {},
  deletedProductIds: [],
  customCreators: [],
  creatorOverrides: {},
  deletedCreatorHandles: [],
  sellerStatuses: {},
  customPosts: [],
  postOverrides: {},
  deletedPostIds: [],
  orders: INITIAL_ORDERS,
  creatorRequests: INITIAL_CREATOR_REQUESTS,
  directMessages: [],
  carouselSlides: null,
  siteContent: DEFAULT_SITE_CONTENT,
  adminSettings: DEFAULT_ADMIN_SETTINGS,
};

function loadStoredState(): StoredState {
  if (typeof window === 'undefined') {
    return DEFAULT_STORED_STATE;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STORED_STATE;
    const parsed = JSON.parse(raw) as Partial<StoredState>;
    const adminSettings = normalizeAdminSettings(parsed.adminSettings);
    const explicitlySignedOut =
      Boolean(parsed.adminExplicitlySignedOut) || adminSettings.requireSignInOnVisit;
    const fallbackSession: AdminSession = {
      email: adminSettings.email,
      name: adminSettings.displayName,
      role: 'Super Admin',
      signedInAt: parsed.adminSession?.signedInAt ?? DEFAULT_ADMIN_SESSION.signedInAt,
    };
    return {
      ...DEFAULT_STORED_STATE,
      ...parsed,
      adminSettings,
      adminExplicitlySignedOut: Boolean(parsed.adminExplicitlySignedOut),
      adminSession: explicitlySignedOut
        ? null
        : {
            ...fallbackSession,
            ...(parsed.adminSession ?? {}),
            name: adminSettings.displayName,
            email: adminSettings.email,
          },
      unlockedIds: Array.isArray(parsed.unlockedIds) ? parsed.unlockedIds : [],
      savedIds: Array.isArray(parsed.savedIds) ? parsed.savedIds : [],
      followedHandles: Array.isArray(parsed.followedHandles)
        ? parsed.followedHandles.map((h) => (h === 'vinei' ? 'ibnrashidy' : h))
        : [],
      customProducts: Array.isArray(parsed.customProducts)
        ? parsed.customProducts.map((p) =>
            p.creatorHandle === 'vinei' ? { ...p, creatorHandle: 'ibnrashidy' } : p
          )
        : [],
      productOverrides: parsed.productOverrides ?? {},
      commentsByProduct: parsed.commentsByProduct ?? {},
      productStatuses: parsed.productStatuses ?? {},
      deletedProductIds: Array.isArray(parsed.deletedProductIds) ? parsed.deletedProductIds : [],
      customCreators: Array.isArray(parsed.customCreators) ? parsed.customCreators : [],
      creatorOverrides: parsed.creatorOverrides ?? {},
      deletedCreatorHandles: Array.isArray(parsed.deletedCreatorHandles)
        ? parsed.deletedCreatorHandles.filter((h) => h !== 'vinei')
        : [],
      sellerStatuses: parsed.sellerStatuses ?? {},
      customPosts: Array.isArray(parsed.customPosts) ? parsed.customPosts : [],
      postOverrides: parsed.postOverrides ?? {},
      deletedPostIds: Array.isArray(parsed.deletedPostIds) ? parsed.deletedPostIds : [],
      orders:
        Array.isArray(parsed.orders) && parsed.orders.length > 0
          ? parsed.orders.map((o) =>
              o.creatorHandle === 'vinei' ? { ...o, creatorHandle: 'ibnrashidy' } : o
            )
          : INITIAL_ORDERS,
      creatorRequests: Array.isArray(parsed.creatorRequests)
        ? parsed.creatorRequests
        : INITIAL_CREATOR_REQUESTS,
      directMessages: Array.isArray(parsed.directMessages) ? parsed.directMessages : [],
      carouselSlides: Array.isArray(parsed.carouselSlides) ? parsed.carouselSlides : null,
      siteContent: normalizeSiteContent(parsed.siteContent),
    };
  } catch {
    return DEFAULT_STORED_STATE;
  }
}

interface MarketplaceContextValue {
  currentPath: string;
  navigate: (to: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  user: UserSession | null;
  signIn: (email: string, name?: string) => void;
  signOut: () => void;
  adminSession: AdminSession | null;
  adminSignIn: (email: string, passcode: string) => { valid: boolean; error?: string };
  adminSignOut: () => void;
  creators: Creator[];
  creatorsByHandle: Record<string, Creator>;
  allProducts: Product[];
  products: Product[];
  allPosts: MarketplacePost[];
  posts: MarketplacePost[];
  unlockedIds: string[];
  savedIds: string[];
  followedHandles: string[];
  productStatuses: Record<string, ListingStatus>;
  sellerStatuses: Record<string, SellerStatus>;
  orders: AdminOrder[];
  unlockProduct: (productId: string) => void;
  recordOrder: (params: { product: Product; provider: MobileMoneyProvider; phone: string }) => void;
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
    passwordUpdated?: boolean;
  }) => void;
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
  adminSetProductTrendingRank: (productId: string, rank: 1 | 2 | 3 | undefined) => void;
  siteContent: SiteContentConfig;
  updateSiteContent: (
    updater: (prev: SiteContentConfig) => SiteContentConfig,
    toastMessage?: string
  ) => void;
  resetSiteContent: () => void;
  submitContactMessage: (input: { name: string; email: string; message: string }) => void;
  adminSettings: AdminSettingsConfig;
  updateAdminSettings: (
    updates: Partial<Omit<AdminSettingsConfig, 'passcode' | 'passwordUpdatedAt'>>,
    toastMessage?: string
  ) => void;
  changeAdminPassword: (input: {
    currentPasscode: string;
    newPasscode: string;
    confirmPasscode: string;
  }) => {
    valid: boolean;
    errors: { currentPasscode?: string; newPasscode?: string; confirmPasscode?: string };
  };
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
  const [stored, setStored] = useState<StoredState>(() => loadStoredState());
  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (typeof window === 'undefined') return normalizePortalPath('/', portalMode);
    return normalizePortalPath(
      `${window.location.pathname}${window.location.search}`,
      portalMode
    );
  });
  const currentPathRef = useRef(currentPath);
  currentPathRef.current = currentPath;
  const [searchQuery, setSearchQuery] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('q') ?? '';
  });
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [adminChatOpen, setAdminChatOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    } catch {
      // Ignore storage quota errors
    }
  }, [stored]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setStored(loadStoredState());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (stored.theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
    void syncAndroidStatusBar(stored.theme);
  }, [stored.theme]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(
        normalizePortalPath(`${window.location.pathname}${window.location.search}`, portalMode)
      );
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [portalMode]);

  useEffect(() => {
    return setupAndroidHardwareBackButton(
      () => portalMode,
      () => currentPathRef.current
    );
  }, [portalMode]);

  const navigate = (to: string) => {
    if (portalMode === 'admin' && !isAdminRoutePath(to)) {
      notify('Customer storefront pages open in the DigitalSoko User Portal app.', 'info');
      return;
    }
    const targetPath = normalizePortalPath(to, portalMode);
    if (targetPath === currentPath) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState({}, '', targetPath);
    setCurrentPath(targetPath);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const notify = (message: string, tone: ToastItem['tone'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const toggleTheme = () => {
    setStored((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  };

  const signIn = (email: string, name?: string) => {
    const cleanEmail = email.trim();
    const displayName =
      name && name.trim().length > 0
        ? name.trim()
        : cleanEmail.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const handle = deriveUserHandle(cleanEmail);
    setStored((prev) => {
      const existingApproved =
        prev.sellerStatuses[handle] === 'approved' ||
        INITIAL_CREATORS.some((c) => c.handle === handle && c.initialStatus !== 'pending');
      const existingReqApproved = prev.creatorRequests.some(
        (r) => r.userEmail.toLowerCase() === cleanEmail.toLowerCase() && r.status === 'approved'
      );
      const isExistingUser = prev.user?.email.toLowerCase() === cleanEmail.toLowerCase();
      return {
        ...prev,
        user: {
          ...(isExistingUser ? prev.user : {}),
          id: `usr-${cleanEmail.toLowerCase()}`,
          name: displayName,
          email: cleanEmail,
          isSeller: existingApproved || existingReqApproved,
          preferredNetwork: isExistingUser ? prev.user?.preferredNetwork : 'M-Pesa',
          notifyOrders: isExistingUser ? prev.user?.notifyOrders : true,
          notifyAdminReplies: isExistingUser ? prev.user?.notifyAdminReplies : true,
        },
      };
    });
    notify(`Signed in as ${displayName}`, 'success');
  };

  const signOut = () => {
    setAccountModalOpen(false);
    setAdminChatOpen(false);
    setStored((prev) => ({ ...prev, user: null }));
    notify('Signed out', 'info');
  };

  const adminSignIn = (email: string, passcode: string) => {
    const result = authenticateAdmin(email, passcode, {
      email: stored.adminSettings.email,
      passcode: stored.adminSettings.passcode,
    });
    if (!result.valid) {
      return result;
    }
    setStored((prev) => ({
      ...prev,
      adminExplicitlySignedOut: false,
      adminSession: {
        email: prev.adminSettings.email,
        name: prev.adminSettings.displayName,
        role: 'Super Admin',
        signedInAt: new Date().toISOString(),
      },
    }));
    notify(`Signed in to Ibnstore Admin Portal (${stored.adminSettings.displayName})`, 'success');
    return { valid: true };
  };

  const adminSignOut = () => {
    setStored((prev) => ({ ...prev, adminExplicitlySignedOut: true, adminSession: null }));
    notify('Signed out of Admin Portal', 'info');
  };

  const unlockProduct = (productId: string) => {
    setStored((prev) => {
      if (prev.unlockedIds.includes(productId)) return prev;
      return {
        ...prev,
        unlockedIds: [productId, ...prev.unlockedIds],
      };
    });
  };

  const recordOrder = (params: {
    product: Product;
    provider: MobileMoneyProvider;
    phone: string;
  }) => {
    const grossTzs = params.product.negotiable ? 5000 : params.product.priceTzs ?? 0;
    const feeRate = Math.min(0.35, Math.max(0, stored.adminSettings.platformFeePercent / 100));
    const { feeTzs, netPayoutTzs } = calculatePlatformFee(grossTzs, feeRate);
    const now = new Date();
    const createdAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    const newOrder: AdminOrder = {
      id: `ord-${Date.now()}`,
      receiptCode: `DS-${Math.floor(100000 + Math.random() * 900000)}`,
      productId: params.product.id,
      productTitle: params.product.title,
      creatorHandle: params.product.creatorHandle,
      buyerPhone: params.phone,
      provider: params.provider,
      grossTzs,
      feeTzs,
      netPayoutTzs,
      payoutStatus: 'pending',
      createdAt,
    };
    setStored((prev) => ({
      ...prev,
      orders: [newOrder, ...prev.orders],
    }));
  };

  const toggleSaveProduct = (productId: string) => {
    setStored((prev) => {
      const exists = prev.savedIds.includes(productId);
      const next = exists
        ? prev.savedIds.filter((id) => id !== productId)
        : [productId, ...prev.savedIds];
      notify(exists ? 'Removed from your wishlist' : 'Added to your wishlist', 'info');
      return { ...prev, savedIds: next };
    });
  };

  const toggleFollowCreator = (handle: string) => {
    if (!stored.user) {
      notify('Sign in first to follow creators.', 'error');
      return;
    }
    setStored((prev) => {
      const exists = prev.followedHandles.includes(handle);
      const next = exists
        ? prev.followedHandles.filter((h) => h !== handle)
        : [...prev.followedHandles, handle];
      const creatorName = creatorsByHandle[handle]?.name ?? handle;
      notify(exists ? `Unfollowed ${creatorName}` : `Following ${creatorName}`, 'success');
      return { ...prev, followedHandles: next };
    });
  };

  const creators = useMemo(() => {
    const mergedBase = mergeCreatorsWithOverrides({
      baseCreators: INITIAL_CREATORS,
      customCreators: stored.customCreators,
      creatorOverrides: stored.creatorOverrides,
      deletedCreatorHandles: stored.deletedCreatorHandles,
    });

    if (!stored.user) return mergedBase;
    const handle = deriveUserHandle(stored.user.email);
    const reqStatus = getCreatorRequestStatusForUser(
      stored.user,
      stored.creatorRequests,
      stored.sellerStatuses
    );
    if (
      reqStatus === 'none' ||
      mergedBase.some((c) => c.handle === handle) ||
      stored.deletedCreatorHandles.includes(handle)
    ) {
      return mergedBase;
    }
    const userCreator: Creator = {
      handle,
      name: stored.user.name,
      tagline: 'Digital Creator on Ibnstore',
      bio:
        stored.user.bio ||
        'Independent East African creator sharing digital downloads, guides, and services.',
      initials: stored.user.name.slice(0, 2).toUpperCase(),
      accentColor: '#7A1424',
      verified: reqStatus === 'approved',
      followersCount: 0,
      initialStatus: reqStatus === 'approved' ? 'approved' : 'pending',
    };
    return [...mergedBase, userCreator];
  }, [
    stored.user,
    stored.customCreators,
    stored.creatorOverrides,
    stored.deletedCreatorHandles,
    stored.creatorRequests,
    stored.sellerStatuses,
  ]);

  const creatorsByHandle = useMemo(
    () => Object.fromEntries(creators.map((c) => [c.handle, c])),
    [creators]
  );

  const allProducts = useMemo(
    () =>
      mergeProductsWithOverrides({
        baseProducts: INITIAL_PRODUCTS,
        customProducts: stored.customProducts,
        productOverrides: stored.productOverrides,
        deletedProductIds: stored.deletedProductIds,
        commentsByProduct: stored.commentsByProduct,
      }),
    [stored.customProducts, stored.productOverrides, stored.deletedProductIds, stored.commentsByProduct]
  );

  const products = useMemo(() => {
    return allProducts.filter((p) => {
      const status = getEffectiveProductStatus(p, stored.productStatuses);
      if (status !== 'active') return false;
      const creator = creatorsByHandle[p.creatorHandle];
      if (creator) {
        const sellerStatus = getEffectiveSellerStatus(creator, stored.sellerStatuses);
        if (sellerStatus === 'suspended') return false;
      }
      return true;
    });
  }, [allProducts, stored.productStatuses, stored.sellerStatuses, creatorsByHandle]);

  const allPosts = useMemo(
    () =>
      mergePostsWithOverrides({
        basePosts: INITIAL_POSTS,
        customPosts: stored.customPosts,
        postOverrides: stored.postOverrides,
        deletedPostIds: stored.deletedPostIds,
      }),
    [stored.customPosts, stored.postOverrides, stored.deletedPostIds]
  );

  const posts = useMemo(
    () => allPosts.filter((p) => p.status === 'published'),
    [allPosts]
  );

  const carouselSlides = useMemo(() => {
    if (stored.carouselSlides !== null) {
      return stored.carouselSlides;
    }
    return buildDefaultCarouselSlides(products, creatorsByHandle, 6);
  }, [stored.carouselSlides, products, creatorsByHandle]);

  const hasCustomCarousel = stored.carouselSlides !== null;

  const addComment = (productId: string, body: string, parentCommentId?: string) => {
    if (!stored.user) {
      notify('Please sign in to post a comment.', 'error');
      return;
    }
    const trimmed = body.trim();
    if (!trimmed) return;
    const now = new Date();
    const dateStr = `${now.getMonth() + 1}/${now.getDate()}/${now.getFullYear()}`;
    const targetProduct = allProducts.find((p) => p.id === productId);
    const baseComments = targetProduct ? targetProduct.comments : [];

    let updatedComments: Product['comments'];
    if (parentCommentId) {
      updatedComments = baseComments.map((c) =>
        c.id === parentCommentId
          ? {
              ...c,
              replies: [
                ...c.replies,
                {
                  id: `r-${Date.now()}`,
                  author: stored.user!.name,
                  date: dateStr,
                  body: trimmed,
                  likes: 0,
                },
              ],
            }
          : c
      );
    } else {
      updatedComments = [
        {
          id: `c-${Date.now()}`,
          author: stored.user.name,
          date: dateStr,
          body: trimmed,
          likes: 0,
          replies: [],
        },
        ...baseComments,
      ];
    }

    setStored((prev) => ({
      ...prev,
      commentsByProduct: {
        ...prev.commentsByProduct,
        [productId]: updatedComments,
      },
    }));
    notify(parentCommentId ? 'Reply posted' : 'Comment posted', 'success');
  };

  const toggleCommentLike = (productId: string, commentId: string, replyId?: string) => {
    const targetProduct = allProducts.find((p) => p.id === productId);
    if (!targetProduct) return;
    const updated = targetProduct.comments.map((c) => {
      if (c.id !== commentId) return c;
      if (replyId) {
        return {
          ...c,
          replies: c.replies.map((r) => (r.id === replyId ? { ...r, likes: r.likes + 1 } : r)),
        };
      }
      return { ...c, likes: c.likes + 1 };
    });
    setStored((prev) => ({
      ...prev,
      commentsByProduct: {
        ...prev.commentsByProduct,
        [productId]: updated,
      },
    }));
  };

  const publishProduct = (product: Product) => {
    const needsReview = stored.adminSettings.requireListingApproval;
    setStored((prev) => ({
      ...prev,
      customProducts: [product, ...prev.customProducts],
      productStatuses: needsReview
        ? { ...prev.productStatuses, [product.id]: 'pending' }
        : prev.productStatuses,
    }));
    notify(
      needsReview
        ? `Submitted "${product.title}" for Admin approval`
        : `Published "${product.title}" to Ibnstore`,
      'success'
    );
  };

  const clearConflictingRank = (
    list: Product[],
    overrides: Record<string, Product>,
    targetId: string,
    targetRank?: 1 | 2 | 3
  ) => {
    if (!targetRank) return { customProducts: list, productOverrides: overrides };
    const nextCustom = list.map((p) =>
      p.id !== targetId && p.trendingRank === targetRank ? { ...p, trendingRank: undefined } : p
    );
    const nextOverrides: Record<string, Product> = { ...overrides };
    for (const prod of allProducts) {
      if (prod.id !== targetId && prod.trendingRank === targetRank) {
        nextOverrides[prod.id] = {
          ...(nextOverrides[prod.id] ?? prod),
          trendingRank: undefined,
        };
      }
    }
    return { customProducts: nextCustom, productOverrides: nextOverrides };
  };

  const adminCreateProduct = (product: Product, status: ListingStatus = 'active') => {
    setStored((prev) => {
      const cleaned = clearConflictingRank(
        prev.customProducts,
        prev.productOverrides,
        product.id,
        product.trendingRank
      );
      return {
        ...prev,
        customProducts: [product, ...cleaned.customProducts],
        productOverrides: cleaned.productOverrides,
        productStatuses: {
          ...prev.productStatuses,
          [product.id]: status,
        },
      };
    });
    notify(`Added product "${product.title}"`, 'success');
  };

  const updateProductListing = (
    productId: string,
    updated: Product,
    status?: ListingStatus
  ) => {
    setStored((prev) => {
      const cleaned = clearConflictingRank(
        prev.customProducts,
        prev.productOverrides,
        productId,
        updated.trendingRank
      );
      return {
        ...prev,
        customProducts: cleaned.customProducts.map((p) => (p.id === productId ? updated : p)),
        productOverrides: {
          ...cleaned.productOverrides,
          [productId]: updated,
        },
        productStatuses: status
          ? {
              ...prev.productStatuses,
              [productId]: status,
            }
          : prev.productStatuses,
      };
    });
    notify(`Updated "${updated.title}"`, 'success');
  };

  const adminSetProductTrendingRank = (productId: string, rank: 1 | 2 | 3 | undefined) => {
    const existing = allProducts.find((p) => p.id === productId);
    if (!existing) return;
    const updated: Product = { ...existing, trendingRank: rank };
    setStored((prev) => {
      const cleaned = clearConflictingRank(
        prev.customProducts,
        prev.productOverrides,
        productId,
        rank
      );
      return {
        ...prev,
        customProducts: cleaned.customProducts.map((p) => (p.id === productId ? updated : p)),
        productOverrides: {
          ...cleaned.productOverrides,
          [productId]: updated,
        },
      };
    });
    notify(
      rank ? `Assigned "${existing.title}" as Most Popular #${rank}` : `Removed "${existing.title}" from Most Popular`,
      rank ? 'success' : 'info'
    );
  };

  const setProductStatus = (productId: string, status: ListingStatus) => {
    setStored((prev) => ({
      ...prev,
      productStatuses: {
        ...prev.productStatuses,
        [productId]: status,
      },
    }));
    const label =
      status === 'active'
        ? 'Listing approved & published'
        : status === 'hidden'
          ? 'Listing hidden from storefront'
          : 'Listing moved to pending';
    notify(label, status === 'hidden' ? 'info' : 'success');
  };

  const deleteProductListing = (productId: string) => {
    setStored((prev) => ({
      ...prev,
      deletedProductIds: prev.deletedProductIds.includes(productId)
        ? prev.deletedProductIds
        : [...prev.deletedProductIds, productId],
    }));
    notify('Listing permanently removed', 'info');
  };

  const createPost = (post: MarketplacePost) => {
    setStored((prev) => ({
      ...prev,
      customPosts: [post, ...prev.customPosts],
    }));
    notify(`Added post "${post.title}"`, 'success');
  };

  const updatePost = (postId: string, updated: MarketplacePost) => {
    setStored((prev) => ({
      ...prev,
      customPosts: prev.customPosts.map((p) => (p.id === postId ? updated : p)),
      postOverrides: {
        ...prev.postOverrides,
        [postId]: updated,
      },
    }));
    notify(`Updated post "${updated.title}"`, 'success');
  };

  const setPostStatus = (postId: string, status: PostStatus) => {
    const existing = allPosts.find((p) => p.id === postId);
    if (!existing) return;
    const updated: MarketplacePost = {
      ...existing,
      status,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setStored((prev) => ({
      ...prev,
      customPosts: prev.customPosts.map((p) => (p.id === postId ? updated : p)),
      postOverrides: {
        ...prev.postOverrides,
        [postId]: updated,
      },
    }));
    const msg =
      status === 'published'
        ? 'Post published to storefront'
        : status === 'draft'
          ? 'Post moved to drafts'
          : 'Post hidden from storefront';
    notify(msg, status === 'hidden' ? 'info' : 'success');
  };

  const togglePinPost = (postId: string) => {
    const existing = allPosts.find((p) => p.id === postId);
    if (!existing) return;
    const updated: MarketplacePost = {
      ...existing,
      pinned: !existing.pinned,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setStored((prev) => ({
      ...prev,
      customPosts: prev.customPosts.map((p) => (p.id === postId ? updated : p)),
      postOverrides: {
        ...prev.postOverrides,
        [postId]: updated,
      },
    }));
    notify(updated.pinned ? 'Post pinned to top' : 'Post unpinned', 'info');
  };

  const deletePost = (postId: string) => {
    setStored((prev) => ({
      ...prev,
      deletedPostIds: prev.deletedPostIds.includes(postId)
        ? prev.deletedPostIds
        : [...prev.deletedPostIds, postId],
    }));
    notify('Post permanently removed', 'info');
  };

  const adminAddProductComment = (params: {
    productId: string;
    author: string;
    body: string;
  }) => {
    const targetProduct = allProducts.find((p) => p.id === params.productId);
    if (!targetProduct) return;
    const now = new Date();
    const dateStr = `${now.getMonth() + 1}/${now.getDate()}/${now.getFullYear()}`;
    const newComment = {
      id: `c-admin-${Date.now()}`,
      author: params.author.trim() || stored.adminSettings.displayName,
      date: dateStr,
      body: params.body.trim(),
      likes: 0,
      replies: [],
    };
    setStored((prev) => ({
      ...prev,
      commentsByProduct: {
        ...prev.commentsByProduct,
        [params.productId]: [newComment, ...targetProduct.comments],
      },
    }));
    notify('Comment added to product listing', 'success');
  };

  const adminUpdateProductComment = (params: {
    productId: string;
    commentId: string;
    author: string;
    body: string;
    likes: number;
  }) => {
    const targetProduct = allProducts.find((p) => p.id === params.productId);
    if (!targetProduct) return;
    const updatedComments = targetProduct.comments.map((c) =>
      c.id === params.commentId
        ? {
            ...c,
            author: params.author.trim() || c.author,
            body: params.body.trim() || c.body,
            likes: Math.max(0, Math.round(params.likes)),
          }
        : c
    );
    setStored((prev) => ({
      ...prev,
      commentsByProduct: {
        ...prev.commentsByProduct,
        [params.productId]: updatedComments,
      },
    }));
    notify('Product comment updated', 'success');
  };

  const adminDeleteProductComment = (productId: string, commentId: string) => {
    const targetProduct = allProducts.find((p) => p.id === productId);
    if (!targetProduct) return;
    const updatedComments = targetProduct.comments.filter((c) => c.id !== commentId);
    setStored((prev) => ({
      ...prev,
      commentsByProduct: {
        ...prev.commentsByProduct,
        [productId]: updatedComments,
      },
    }));
    notify('Product comment deleted', 'info');
  };

  const adminDeleteProductReply = (productId: string, commentId: string, replyId: string) => {
    const targetProduct = allProducts.find((p) => p.id === productId);
    if (!targetProduct) return;
    const updatedComments = targetProduct.comments.map((c) =>
      c.id === commentId
        ? { ...c, replies: c.replies.filter((r) => r.id !== replyId) }
        : c
    );
    setStored((prev) => ({
      ...prev,
      commentsByProduct: {
        ...prev.commentsByProduct,
        [productId]: updatedComments,
      },
    }));
    notify('Comment reply deleted', 'info');
  };

  const adminCreateSeller = (creator: Creator, status: SellerStatus = 'approved') => {
    setStored((prev) => ({
      ...prev,
      deletedCreatorHandles: prev.deletedCreatorHandles.filter((h) => h !== creator.handle),
      customCreators: [
        creator,
        ...prev.customCreators.filter((c) => c.handle !== creator.handle),
      ],
      creatorOverrides: {
        ...prev.creatorOverrides,
        [creator.handle]: creator,
      },
      sellerStatuses: {
        ...prev.sellerStatuses,
        [creator.handle]: status,
      },
    }));
    notify(`Added business seller "${creator.name}"`, 'success');
  };

  const adminUpdateSeller = (handle: string, updated: Creator, status?: SellerStatus) => {
    setStored((prev) => ({
      ...prev,
      customCreators: prev.customCreators.map((c) => (c.handle === handle ? updated : c)),
      creatorOverrides: {
        ...prev.creatorOverrides,
        [handle]: updated,
      },
      sellerStatuses: status
        ? {
            ...prev.sellerStatuses,
            [handle]: status,
          }
        : prev.sellerStatuses,
      user:
        status && prev.user && deriveUserHandle(prev.user.email) === handle
          ? { ...prev.user, isSeller: status === 'approved' }
          : prev.user,
    }));
    notify(`Updated seller "${updated.name}"`, 'success');
  };

  const adminDeleteSeller = (handle: string) => {
    setStored((prev) => {
      const nextStatuses = { ...prev.sellerStatuses };
      delete nextStatuses[handle];
      const nextOverrides = { ...prev.creatorOverrides };
      delete nextOverrides[handle];
      return {
        ...prev,
        deletedCreatorHandles: prev.deletedCreatorHandles.includes(handle)
          ? prev.deletedCreatorHandles
          : [...prev.deletedCreatorHandles, handle],
        customCreators: prev.customCreators.filter((c) => c.handle !== handle),
        creatorOverrides: nextOverrides,
        sellerStatuses: nextStatuses,
        creatorRequests: prev.creatorRequests.filter((r) => r.handle !== handle),
        user:
          prev.user && deriveUserHandle(prev.user.email) === handle
            ? { ...prev.user, isSeller: false }
            : prev.user,
      };
    });
    notify(`Removed seller @${handle}`, 'info');
  };

  const setSellerStatus = (handle: string, status: SellerStatus) => {
    setStored((prev) => ({
      ...prev,
      sellerStatuses: {
        ...prev.sellerStatuses,
        [handle]: status,
      },
      creatorRequests: prev.creatorRequests.map((req) =>
        req.handle === handle
          ? {
              ...req,
              status: status === 'approved' ? 'approved' : status === 'suspended' ? 'rejected' : 'pending',
              reviewedAt: new Date().toISOString(),
            }
          : req
      ),
      user:
        prev.user && deriveUserHandle(prev.user.email) === handle
          ? { ...prev.user, isSeller: status === 'approved' }
          : prev.user,
    }));
    const name = creatorsByHandle[handle]?.name ?? handle;
    const verb =
      status === 'approved' ? 'approved' : status === 'suspended' ? 'suspended' : 'moved to review';
    notify(`Seller ${name} ${verb}`, status === 'suspended' ? 'info' : 'success');
  };

  const toggleSellerVerified = (handle: string) => {
    const current = creatorsByHandle[handle];
    if (!current) return;
    const nextVerified = !current.verified;
    const updated: Creator = { ...current, verified: nextVerified };
    setStored((prev) => ({
      ...prev,
      customCreators: prev.customCreators.map((c) => (c.handle === handle ? updated : c)),
      creatorOverrides: {
        ...prev.creatorOverrides,
        [handle]: updated,
      },
    }));
    notify(
      nextVerified
        ? `Verified badge enabled for ${current.name}`
        : `Verified badge removed for ${current.name}`,
      'success'
    );
  };

  const settleOrderPayout = (orderId: string) => {
    setStored((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === orderId ? { ...o, payoutStatus: 'paid' } : o)),
    }));
    notify('Creator mobile money payout settled', 'success');
  };

  const refundOrder = (orderId: string) => {
    setStored((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === orderId ? { ...o, payoutStatus: 'refunded' } : o)),
    }));
    notify('Order marked as refunded', 'info');
  };

  const userCreatorStatus = useMemo(
    () =>
      getCreatorRequestStatusForUser(
        stored.user,
        stored.creatorRequests,
        stored.sellerStatuses
      ),
    [stored.user, stored.creatorRequests, stored.sellerStatuses]
  );

  const updateUserAccount = (updates: {
    name?: string;
    phone?: string;
    bio?: string;
    avatarDataUrl?: string;
    preferredNetwork?: MobileMoneyProvider;
    notifyOrders?: boolean;
    notifyAdminReplies?: boolean;
    passwordUpdated?: boolean;
  }) => {
    if (!stored.user) return;
    const handle = deriveUserHandle(stored.user.email);
    setStored((prev) => {
      if (!prev.user) return prev;
      const nextUser: UserSession = {
        ...prev.user,
        name: updates.name !== undefined ? updates.name.trim() : prev.user.name,
        phone: updates.phone !== undefined ? updates.phone.trim() : prev.user.phone,
        bio: updates.bio !== undefined ? updates.bio : prev.user.bio,
        avatarDataUrl:
          updates.avatarDataUrl !== undefined ? updates.avatarDataUrl : prev.user.avatarDataUrl,
        preferredNetwork:
          updates.preferredNetwork !== undefined
            ? updates.preferredNetwork
            : prev.user.preferredNetwork,
        notifyOrders:
          updates.notifyOrders !== undefined ? updates.notifyOrders : prev.user.notifyOrders,
        notifyAdminReplies:
          updates.notifyAdminReplies !== undefined
            ? updates.notifyAdminReplies
            : prev.user.notifyAdminReplies,
        passwordUpdatedAt: updates.passwordUpdated
          ? new Date().toISOString()
          : prev.user.passwordUpdatedAt,
      };
      const existingCreator = prev.customCreators.find((c) => c.handle === handle);
      const updatedCustomCreators = existingCreator
        ? prev.customCreators.map((c) =>
            c.handle === handle
              ? {
                  ...c,
                  name: nextUser.name,
                  bio: nextUser.bio || c.bio,
                  initials: nextUser.name.slice(0, 2).toUpperCase(),
                }
              : c
          )
        : prev.customCreators;

      return {
        ...prev,
        user: nextUser,
        customCreators: updatedCustomCreators,
      };
    });
    notify(
      updates.passwordUpdated ? 'Password updated securely' : 'Account settings saved',
      'success'
    );
  };

  const submitCreatorRequest = (input: { tagline: string; reason: string }) => {
    if (!stored.user) return;
    const user = stored.user;
    const handle = deriveUserHandle(user.email);
    const now = new Date().toISOString();
    const request: CreatorRequest = {
      id: `creq-${Date.now()}`,
      userId: user.id,
      userEmail: user.email,
      userName: user.name,
      handle,
      tagline: input.tagline.trim(),
      reason: input.reason.trim(),
      status: 'pending',
      createdAt: now,
    };

    const applicantCreator: Creator = {
      handle,
      name: user.name,
      tagline: input.tagline.trim(),
      bio: input.reason.trim(),
      initials: user.name.slice(0, 2).toUpperCase(),
      accentColor: '#7A1424',
      verified: false,
      followersCount: 0,
      initialStatus: 'pending',
    };

    setStored((prev) => {
      const otherRequests = prev.creatorRequests.filter(
        (r) => r.userEmail.toLowerCase() !== user.email.toLowerCase()
      );
      const hasCreator = prev.customCreators.some((c) => c.handle === handle);
      return {
        ...prev,
        creatorRequests: [request, ...otherRequests],
        customCreators: hasCreator
          ? prev.customCreators.map((c) => (c.handle === handle ? applicantCreator : c))
          : [applicantCreator, ...prev.customCreators],
        sellerStatuses: {
          ...prev.sellerStatuses,
          [handle]: 'pending',
        },
      };
    });
    notify('Creator access request sent to Admin Ibn rashidy', 'success');
  };

  const reviewCreatorRequest = (requestId: string, decision: 'approved' | 'rejected') => {
    const target = stored.creatorRequests.find((r) => r.id === requestId);
    if (!target) return;
    const sellerStatus: SellerStatus = decision === 'approved' ? 'approved' : 'suspended';
    setStored((prev) => ({
      ...prev,
      creatorRequests: prev.creatorRequests.map((r) =>
        r.id === requestId ? { ...r, status: decision, reviewedAt: new Date().toISOString() } : r
      ),
      sellerStatuses: {
        ...prev.sellerStatuses,
        [target.handle]: sellerStatus,
      },
      customCreators: prev.customCreators.map((c) =>
        c.handle === target.handle
          ? {
              ...c,
              verified: decision === 'approved',
              initialStatus: sellerStatus,
            }
          : c
      ),
      user:
        prev.user && prev.user.email.toLowerCase() === target.userEmail.toLowerCase()
          ? { ...prev.user, isSeller: decision === 'approved' }
          : prev.user,
    }));
    notify(
      decision === 'approved'
        ? `${target.userName} approved as Ibnstore Seller`
        : `Seller request for ${target.userName} rejected`,
      decision === 'approved' ? 'success' : 'info'
    );
  };

  const deleteCreatorRequest = (requestId: string) => {
    const target = stored.creatorRequests.find((r) => r.id === requestId);
    if (!target) return;
    setStored((prev) => {
      const nextRequests = prev.creatorRequests.filter((r) => r.id !== requestId);
      const isAlreadyApproved = prev.sellerStatuses[target.handle] === 'approved';
      const nextStatuses = { ...prev.sellerStatuses };
      if (!isAlreadyApproved) {
        delete nextStatuses[target.handle];
      }
      const hasProducts = allProducts.some((p) => p.creatorHandle === target.handle);
      const isSeedCreator = INITIAL_CREATORS.some((c) => c.handle === target.handle);
      const nextDeleted =
        !isAlreadyApproved && !hasProducts && isSeedCreator && !prev.deletedCreatorHandles.includes(target.handle)
          ? [...prev.deletedCreatorHandles, target.handle]
          : prev.deletedCreatorHandles;

      return {
        ...prev,
        creatorRequests: nextRequests,
        sellerStatuses: nextStatuses,
        customCreators:
          !isAlreadyApproved && !hasProducts
            ? prev.customCreators.filter((c) => c.handle !== target.handle)
            : prev.customCreators,
        deletedCreatorHandles: nextDeleted,
        user:
          !isAlreadyApproved &&
          prev.user &&
          prev.user.email.toLowerCase() === target.userEmail.toLowerCase()
            ? { ...prev.user, isSeller: false }
            : prev.user,
      };
    });
    notify(`Deleted seller request from ${target.userName}`, 'info');
  };

  const sendDirectMessage = (
    body: string,
    options?: { asAdminToEmail?: string; asAdminToName?: string }
  ) => {
    const trimmed = body.trim();
    if (!trimmed) return;

    const isAdminReply = Boolean(options?.asAdminToEmail);
    const targetEmail = options?.asAdminToEmail ?? stored.user?.email;
    const targetName =
      options?.asAdminToName ??
      (isAdminReply ? stored.adminSettings.displayName : stored.user?.name ?? 'Customer');
    if (!targetEmail) return;

    const newMsg: DirectMessage = {
      id: `dm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userEmail: targetEmail,
      userName: targetName,
      sender: isAdminReply ? 'admin' : 'user',
      body: trimmed,
      createdAt: new Date().toISOString(),
      readByAdmin: isAdminReply,
      readByUser: !isAdminReply,
    };

    setStored((prev) => ({
      ...prev,
      directMessages: [...prev.directMessages, newMsg],
    }));
    if (isAdminReply) {
      notify(`Reply sent to ${targetEmail}`, 'success');
    } else {
      notify(`Message sent to ${stored.adminSettings.displayName}`, 'success');
    }
  };

  const markThreadRead = (userEmail: string, reader: 'user' | 'admin') => {
    const target = userEmail.toLowerCase();
    setStored((prev) => ({
      ...prev,
      directMessages: prev.directMessages.map((m) => {
        if (m.userEmail.toLowerCase() !== target) return m;
        return reader === 'admin'
          ? { ...m, readByAdmin: true }
          : { ...m, readByUser: true };
      }),
    }));
  };

  const adminSaveCarouselSlide = (slide: CarouselSlide) => {
    setStored((prev) => {
      const baseSlides =
        prev.carouselSlides ?? buildDefaultCarouselSlides(products, creatorsByHandle, 6);
      const exists = baseSlides.some((s) => s.id === slide.id);
      const nextSlides = exists
        ? baseSlides.map((s) => (s.id === slide.id ? slide : s))
        : [slide, ...baseSlides];
      return {
        ...prev,
        carouselSlides: nextSlides,
      };
    });
    notify(`Carousel slide "${slide.title}" saved`, 'success');
  };

  const adminDeleteCarouselSlide = (slideId: string) => {
    setStored((prev) => {
      const baseSlides =
        prev.carouselSlides ?? buildDefaultCarouselSlides(products, creatorsByHandle, 6);
      return {
        ...prev,
        carouselSlides: baseSlides.filter((s) => s.id !== slideId),
      };
    });
    notify('Carousel slide removed from Home', 'info');
  };

  const adminToggleCarouselSlide = (slideId: string) => {
    setStored((prev) => {
      const baseSlides =
        prev.carouselSlides ?? buildDefaultCarouselSlides(products, creatorsByHandle, 6);
      return {
        ...prev,
        carouselSlides: baseSlides.map((s) =>
          s.id === slideId ? { ...s, active: !s.active } : s
        ),
      };
    });
    notify('Carousel slide visibility updated', 'info');
  };

  const adminMoveCarouselSlide = (slideId: string, direction: 'up' | 'down') => {
    setStored((prev) => {
      const baseSlides =
        prev.carouselSlides ?? buildDefaultCarouselSlides(products, creatorsByHandle, 6);
      return {
        ...prev,
        carouselSlides: moveCarouselSlide(baseSlides, slideId, direction),
      };
    });
  };

  const adminResetCarouselSlides = () => {
    setStored((prev) => ({
      ...prev,
      carouselSlides: null,
    }));
    notify('Home carousel reset to default featured products', 'info');
  };

  const updateSiteContent = (
    updater: (prev: SiteContentConfig) => SiteContentConfig,
    toastMessage = 'Site pages & footer settings updated'
  ) => {
    setStored((prev) => ({
      ...prev,
      siteContent: normalizeSiteContent(updater(prev.siteContent)),
    }));
    notify(toastMessage, 'success');
  };

  const resetSiteContent = () => {
    setStored((prev) => ({
      ...prev,
      siteContent: DEFAULT_SITE_CONTENT,
    }));
    notify('Site pages & footer links restored to defaults', 'info');
  };

  const submitContactMessage = (input: { name: string; email: string; message: string }) => {
    const newMsg: DirectMessage = {
      id: `contact-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userEmail: input.email.trim(),
      userName: input.name.trim(),
      sender: 'user',
      body: `[Contact Form] ${input.message.trim()}`,
      createdAt: new Date().toISOString(),
      readByAdmin: false,
      readByUser: true,
    };
    setStored((prev) => ({
      ...prev,
      directMessages: [...prev.directMessages, newMsg],
    }));
  };

  const updateAdminSettings = (
    updates: Partial<Omit<AdminSettingsConfig, 'passcode' | 'passwordUpdatedAt'>>,
    toastMessage = 'Admin settings updated'
  ) => {
    setStored((prev) => {
      const nextSettings = normalizeAdminSettings({
        ...prev.adminSettings,
        ...updates,
      });
      const baseAdminCreator = INITIAL_CREATORS.find((c) => c.handle === 'ibnrashidy');
      const existingAdminOverride = prev.creatorOverrides['ibnrashidy'] ?? baseAdminCreator;
      const nextCreatorOverrides =
        existingAdminOverride && nextSettings.displayName !== prev.adminSettings.displayName
          ? {
              ...prev.creatorOverrides,
              ibnrashidy: {
                ...existingAdminOverride,
                name: nextSettings.displayName,
                initials:
                  nextSettings.displayName
                    .split(/\s+/)
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase() ?? '')
                    .join('') || 'IR',
              },
            }
          : prev.creatorOverrides;

      return {
        ...prev,
        adminSettings: nextSettings,
        creatorOverrides: nextCreatorOverrides,
        adminSession: prev.adminSession
          ? {
              ...prev.adminSession,
              name: nextSettings.displayName,
              email: nextSettings.email,
            }
          : null,
      };
    });
    notify(toastMessage, 'success');
  };

  const changeAdminPassword = (input: {
    currentPasscode: string;
    newPasscode: string;
    confirmPasscode: string;
  }) => {
    const check = validateAdminPasswordChange({
      currentPasscode: input.currentPasscode,
      expectedPasscode: stored.adminSettings.passcode,
      newPasscode: input.newPasscode,
      confirmPasscode: input.confirmPasscode,
    });
    if (!check.valid) {
      return check;
    }
    setStored((prev) => ({
      ...prev,
      adminSettings: {
        ...prev.adminSettings,
        passcode: input.newPasscode.trim(),
        passwordUpdatedAt: new Date().toISOString(),
      },
    }));
    notify('Admin password updated securely', 'success');
    return check;
  };

  const resetAdminPreferences = () => {
    setStored((prev) => ({
      ...prev,
      adminSettings: {
        ...DEFAULT_ADMIN_SETTINGS,
        displayName: prev.adminSettings.displayName,
        email: prev.adminSettings.email,
        passcode: prev.adminSettings.passcode,
        passwordUpdatedAt: prev.adminSettings.passwordUpdatedAt,
      },
    }));
    notify('Admin dashboard preferences restored to defaults', 'info');
  };

  return (
    <MarketplaceContext.Provider
      value={{
        currentPath,
        navigate,
        searchQuery,
        setSearchQuery,
        theme: stored.theme,
        toggleTheme,
        user: stored.user,
        signIn,
        signOut,
        adminSession: stored.adminSession,
        adminSignIn,
        adminSignOut,
        creators,
        creatorsByHandle,
        allProducts,
        products,
        allPosts,
        posts,
        unlockedIds: stored.unlockedIds,
        savedIds: stored.savedIds,
        followedHandles: stored.followedHandles,
        productStatuses: stored.productStatuses,
        sellerStatuses: stored.sellerStatuses,
        orders: stored.orders,
        unlockProduct,
        recordOrder,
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
        creatorRequests: stored.creatorRequests,
        userCreatorStatus,
        submitCreatorRequest,
        reviewCreatorRequest,
        deleteCreatorRequest,
        updateUserAccount,
        directMessages: stored.directMessages,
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
        siteContent: stored.siteContent,
        updateSiteContent,
        resetSiteContent,
        submitContactMessage,
        adminSettings: stored.adminSettings,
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
