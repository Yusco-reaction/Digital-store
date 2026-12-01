import type {
  AdminDashboardTabId,
  AdminOrder,
  AdminSettingsConfig,
  CarouselSlide,
  Creator,
  CreatorRequest,
  CreatorRequestStatus,
  DeliveredFile,
  ListingKind,
  ListingStatus,
  MarketplacePost,
  MobileMoneyProvider,
  PayoutStatus,
  PostCategory,
  PostStatus,
  Product,
  ProductCategory,
  SellerStatus,
} from '../types/marketplace';
import { formatPriceTzs, selectCarouselProducts } from './marketplace';

export const ADMIN_DISPLAY_NAME = 'Ibn rashidy';
export const ADMIN_DEMO_EMAIL = 'admin@ibnstore.store';
export const ADMIN_DEMO_PASSCODE = 'Ibnstore@2026';

export const DEFAULT_ADMIN_SETTINGS: AdminSettingsConfig = {
  displayName: ADMIN_DISPLAY_NAME,
  email: ADMIN_DEMO_EMAIL,
  passcode: ADMIN_DEMO_PASSCODE,
  roleLabel: 'Super Admin',
  supportBio: 'Super Admin · Direct Ibnstore Support',
  platformFeePercent: 10,
  requireListingApproval: false,
  allowCreatorRequests: true,
  allowProductComments: true,
  requireSignInOnVisit: false,
  defaultAdminTab: 'overview',
};

const VALID_ADMIN_TABS: AdminDashboardTabId[] = [
  'overview',
  'listings',
  'posts',
  'carousel',
  'pages',
  'sellers',
  'orders',
  'messages',
  'settings',
];

export function normalizeAdminSettings(
  raw?: Partial<AdminSettingsConfig> | null
): AdminSettingsConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_ADMIN_SETTINGS };
  }
  const fee =
    typeof raw.platformFeePercent === 'number' && Number.isFinite(raw.platformFeePercent)
      ? Math.min(35, Math.max(0, Math.round(raw.platformFeePercent)))
      : DEFAULT_ADMIN_SETTINGS.platformFeePercent;
  const tab =
    raw.defaultAdminTab && VALID_ADMIN_TABS.includes(raw.defaultAdminTab)
      ? raw.defaultAdminTab
      : DEFAULT_ADMIN_SETTINGS.defaultAdminTab;

  return {
    displayName:
      typeof raw.displayName === 'string' && raw.displayName.trim().length >= 2
        ? raw.displayName.trim()
        : DEFAULT_ADMIN_SETTINGS.displayName,
    email:
      typeof raw.email === 'string' && raw.email.trim().includes('@')
        ? raw.email.trim().toLowerCase()
        : DEFAULT_ADMIN_SETTINGS.email,
    passcode:
      typeof raw.passcode === 'string' && raw.passcode.trim().length >= 6
        ? raw.passcode
        : DEFAULT_ADMIN_SETTINGS.passcode,
    roleLabel:
      typeof raw.roleLabel === 'string' && raw.roleLabel.trim().length >= 2
        ? raw.roleLabel.trim()
        : DEFAULT_ADMIN_SETTINGS.roleLabel,
    supportBio:
      typeof raw.supportBio === 'string' && raw.supportBio.trim().length > 0
        ? raw.supportBio.trim()
        : DEFAULT_ADMIN_SETTINGS.supportBio,
    platformFeePercent: fee,
    requireListingApproval:
      typeof raw.requireListingApproval === 'boolean'
        ? raw.requireListingApproval
        : DEFAULT_ADMIN_SETTINGS.requireListingApproval,
    allowCreatorRequests:
      typeof raw.allowCreatorRequests === 'boolean'
        ? raw.allowCreatorRequests
        : DEFAULT_ADMIN_SETTINGS.allowCreatorRequests,
    allowProductComments:
      typeof raw.allowProductComments === 'boolean'
        ? raw.allowProductComments
        : DEFAULT_ADMIN_SETTINGS.allowProductComments,
    requireSignInOnVisit:
      typeof raw.requireSignInOnVisit === 'boolean'
        ? raw.requireSignInOnVisit
        : DEFAULT_ADMIN_SETTINGS.requireSignInOnVisit,
    defaultAdminTab: tab,
    passwordUpdatedAt:
      typeof raw.passwordUpdatedAt === 'string' && raw.passwordUpdatedAt
        ? raw.passwordUpdatedAt
        : undefined,
  };
}

export const MOBILE_MONEY_PROVIDERS: MobileMoneyProvider[] = [
  'M-Pesa',
  'Airtel Money',
  'Mixx by Yas',
  'Halotel',
];

export function authenticateAdmin(
  email: string,
  passcode: string,
  expected?: { email: string; passcode: string }
): { valid: boolean; error?: string } {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    return { valid: false, error: 'Enter a valid administrator email address.' };
  }
  if (!passcode.trim()) {
    return { valid: false, error: 'Enter your administrator password.' };
  }
  const targetEmail = (expected?.email ?? ADMIN_DEMO_EMAIL).trim().toLowerCase();
  const targetPasscode = (expected?.passcode ?? ADMIN_DEMO_PASSCODE).trim();

  if (normalizedEmail !== targetEmail || passcode.trim() !== targetPasscode) {
    return {
      valid: false,
      error:
        targetEmail === ADMIN_DEMO_EMAIL && targetPasscode === ADMIN_DEMO_PASSCODE
          ? 'Invalid admin credentials. Use admin@ibnstore.store and Ibnstore@2026.'
          : 'Invalid admin email or password.',
    };
  }
  return { valid: true };
}

export function calculatePlatformFee(grossTzs: number, rate = 0.1): {
  feeTzs: number;
  netPayoutTzs: number;
} {
  const safeGross = Math.max(0, Math.round(grossTzs));
  const feeTzs = Math.round(safeGross * rate);
  return {
    feeTzs,
    netPayoutTzs: safeGross - feeTzs,
  };
}

export function getEffectiveProductStatus(
  product: Product,
  overrides: Record<string, ListingStatus>
): ListingStatus {
  return overrides[product.id] ?? product.initialStatus ?? 'active';
}

export function getEffectiveSellerStatus(
  creator: Creator,
  overrides: Record<string, SellerStatus>
): SellerStatus {
  return overrides[creator.handle] ?? creator.initialStatus ?? 'approved';
}

export function mergeProductsWithOverrides(params: {
  baseProducts: Product[];
  customProducts: Product[];
  productOverrides: Record<string, Product>;
  deletedProductIds: string[];
  commentsByProduct: Record<string, Product['comments']>;
}): Product[] {
  const seen = new Set<string>();
  const combined: Product[] = [];

  for (const item of [...params.customProducts, ...params.baseProducts]) {
    if (seen.has(item.id) || params.deletedProductIds.includes(item.id)) continue;
    seen.add(item.id);
    const overridden = params.productOverrides[item.id] ?? item;
    combined.push({
      ...overridden,
      comments: params.commentsByProduct[item.id] ?? overridden.comments,
    });
  }

  return combined;
}

export function mergePostsWithOverrides(params: {
  basePosts: MarketplacePost[];
  customPosts: MarketplacePost[];
  postOverrides: Record<string, MarketplacePost>;
  deletedPostIds: string[];
}): MarketplacePost[] {
  const seen = new Set<string>();
  const combined: MarketplacePost[] = [];

  for (const post of [...params.customPosts, ...params.basePosts]) {
    if (seen.has(post.id) || params.deletedPostIds.includes(post.id)) continue;
    seen.add(post.id);
    combined.push(params.postOverrides[post.id] ?? post);
  }

  return combined.sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) {
      return a.pinned ? -1 : 1;
    }
    return b.publishedAt.localeCompare(a.publishedAt);
  });
}

export function mergeCreatorsWithOverrides(params: {
  baseCreators: Creator[];
  customCreators: Creator[];
  creatorOverrides: Record<string, Creator>;
  deletedCreatorHandles: string[];
}): Creator[] {
  const seen = new Set<string>();
  const combined: Creator[] = [];

  for (const c of [...params.baseCreators, ...params.customCreators]) {
    if (seen.has(c.handle) || params.deletedCreatorHandles.includes(c.handle)) continue;
    seen.add(c.handle);
    combined.push(params.creatorOverrides[c.handle] ?? c);
  }

  return combined;
}

export interface AdminDashboardMetrics {
  grossVolumeTzs: number;
  platformRevenueTzs: number;
  pendingPayoutTzs: number;
  activeListingsCount: number;
  pendingListingsCount: number;
  approvedSellersCount: number;
  pendingSellersCount: number;
  publishedPostsCount: number;
}

export function computeAdminMetrics(params: {
  products: Product[];
  creators: Creator[];
  orders: AdminOrder[];
  posts?: MarketplacePost[];
  productStatuses: Record<string, ListingStatus>;
  sellerStatuses: Record<string, SellerStatus>;
}): AdminDashboardMetrics {
  let grossVolumeTzs = 0;
  let platformRevenueTzs = 0;
  let pendingPayoutTzs = 0;

  for (const order of params.orders) {
    if (order.payoutStatus === 'refunded') continue;
    grossVolumeTzs += order.grossTzs;
    platformRevenueTzs += order.feeTzs;
    if (order.payoutStatus === 'pending') {
      pendingPayoutTzs += order.netPayoutTzs;
    }
  }

  let activeListingsCount = 0;
  let pendingListingsCount = 0;
  for (const product of params.products) {
    const status = getEffectiveProductStatus(product, params.productStatuses);
    if (status === 'active') activeListingsCount += 1;
    if (status === 'pending') pendingListingsCount += 1;
  }

  let approvedSellersCount = 0;
  let pendingSellersCount = 0;
  for (const creator of params.creators) {
    const status = getEffectiveSellerStatus(creator, params.sellerStatuses);
    if (status === 'approved') approvedSellersCount += 1;
    if (status === 'pending') pendingSellersCount += 1;
  }

  const publishedPostsCount = (params.posts ?? []).filter((p) => p.status === 'published').length;

  return {
    grossVolumeTzs,
    platformRevenueTzs,
    pendingPayoutTzs,
    activeListingsCount,
    pendingListingsCount,
    approvedSellersCount,
    pendingSellersCount,
    publishedPostsCount,
  };
}

export interface ProviderOrderSummary {
  provider: MobileMoneyProvider;
  count: number;
  volumeTzs: number;
}

export function computeProviderBreakdown(orders: AdminOrder[]): ProviderOrderSummary[] {
  const summaryMap = new Map<MobileMoneyProvider, ProviderOrderSummary>(
    MOBILE_MONEY_PROVIDERS.map((provider) => [
      provider,
      { provider, count: 0, volumeTzs: 0 },
    ])
  );

  for (const order of orders) {
    if (order.payoutStatus === 'refunded') continue;
    const entry = summaryMap.get(order.provider);
    if (!entry) continue;
    entry.count += 1;
    entry.volumeTzs += order.grossTzs;
  }

  return MOBILE_MONEY_PROVIDERS.map((provider) => summaryMap.get(provider)!);
}

export function filterAdminListings(
  products: Product[],
  productStatuses: Record<string, ListingStatus>,
  creatorsByHandle: Record<string, Creator>,
  filters: { query?: string; status?: 'all' | ListingStatus; category?: 'all' | ProductCategory }
): Product[] {
  const q = (filters.query ?? '').trim().toLowerCase();
  const statusFilter = filters.status ?? 'all';
  const categoryFilter = filters.category ?? 'all';

  return products.filter((p) => {
    const status = getEffectiveProductStatus(p, productStatuses);
    if (statusFilter !== 'all' && status !== statusFilter) return false;
    if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
    if (q) {
      const creatorName = creatorsByHandle[p.creatorHandle]?.name.toLowerCase() ?? '';
      const haystack = `${p.title} ${p.category} ${creatorName} ${p.creatorHandle}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function filterAdminPosts(
  posts: MarketplacePost[],
  filters: { query?: string; status?: 'all' | PostStatus; category?: 'all' | PostCategory }
): MarketplacePost[] {
  const q = (filters.query ?? '').trim().toLowerCase();
  const statusFilter = filters.status ?? 'all';
  const categoryFilter = filters.category ?? 'all';

  return posts.filter((post) => {
    if (statusFilter !== 'all' && post.status !== statusFilter) return false;
    if (categoryFilter !== 'all' && post.category !== categoryFilter) return false;
    if (q) {
      const haystack = `${post.title} ${post.excerpt} ${post.authorName} ${post.category}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function filterAdminSellers(
  creators: Creator[],
  sellerStatuses: Record<string, SellerStatus>,
  filters: { query?: string; status?: 'all' | SellerStatus }
): Creator[] {
  const q = (filters.query ?? '').trim().toLowerCase();
  const statusFilter = filters.status ?? 'all';

  return creators.filter((c) => {
    const status = getEffectiveSellerStatus(c, sellerStatuses);
    if (statusFilter !== 'all' && status !== statusFilter) return false;
    if (q) {
      const haystack = `${c.name} ${c.handle} ${c.tagline} ${c.email ?? ''} ${c.phone ?? ''} ${c.businessCategory ?? ''}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function filterCreatorRequests(
  requests: CreatorRequest[],
  filters: { query?: string; status?: 'all' | Exclude<CreatorRequestStatus, 'none'> }
): CreatorRequest[] {
  const q = (filters.query ?? '').trim().toLowerCase();
  const statusFilter = filters.status ?? 'all';

  return [...requests]
    .filter((req) => {
      if (statusFilter !== 'all' && req.status !== statusFilter) return false;
      if (q) {
        const haystack = `${req.userName} ${req.userEmail} ${req.handle} ${req.tagline} ${req.reason}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export interface SellerBusinessMetrics {
  totalListings: number;
  activeListings: number;
  pendingListings: number;
  ordersCount: number;
  paidOrdersCount: number;
  grossRevenueTzs: number;
  netEarningsTzs: number;
  platformFeeTzs: number;
}

export function computeSellerBusinessMetrics(
  sellerHandle: string,
  products: Product[],
  orders: AdminOrder[],
  productStatuses: Record<string, ListingStatus> = {},
  platformFeePercent = 10
): SellerBusinessMetrics {
  let totalListings = 0;
  let activeListings = 0;
  let pendingListings = 0;

  for (const p of products) {
    if (p.creatorHandle !== sellerHandle) continue;
    totalListings += 1;
    const status = getEffectiveProductStatus(p, productStatuses);
    if (status === 'active') activeListings += 1;
    if (status === 'pending') pendingListings += 1;
  }

  let ordersCount = 0;
  let paidOrdersCount = 0;
  let grossRevenueTzs = 0;
  let netEarningsTzs = 0;
  let platformFeeTzs = 0;
  const safeRate = Math.min(35, Math.max(0, platformFeePercent)) / 100;

  for (const order of orders) {
    if (order.creatorHandle !== sellerHandle || order.payoutStatus === 'refunded') continue;
    ordersCount += 1;
    if (order.payoutStatus === 'paid') paidOrdersCount += 1;
    grossRevenueTzs += order.grossTzs;
    const { feeTzs, netPayoutTzs } =
      order.feeTzs + order.netPayoutTzs === order.grossTzs
        ? { feeTzs: order.feeTzs, netPayoutTzs: order.netPayoutTzs }
        : calculatePlatformFee(order.grossTzs, safeRate);
    platformFeeTzs += feeTzs;
    netEarningsTzs += netPayoutTzs;
  }

  return {
    totalListings,
    activeListings,
    pendingListings,
    ordersCount,
    paidOrdersCount,
    grossRevenueTzs,
    netEarningsTzs,
    platformFeeTzs,
  };
}

export function validateAdminSellerForm(input: {
  name: string;
  handle: string;
  email?: string;
  mode: 'create' | 'edit';
  existingHandles: string[];
}): { valid: boolean; cleanHandle: string; error?: string } {
  const cleanHandle = input.handle.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (input.name.trim().length < 2 || cleanHandle.length < 2) {
    return {
      valid: false,
      cleanHandle,
      error: 'Provide a seller display name and handle (letters/numbers only, min 2 characters).',
    };
  }
  if (input.mode === 'create' && input.existingHandles.includes(cleanHandle)) {
    return {
      valid: false,
      cleanHandle,
      error: `Seller handle @${cleanHandle} already exists. Choose a different handle.`,
    };
  }
  const cleanEmail = (input.email ?? '').trim();
  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return {
      valid: false,
      cleanHandle,
      error: 'Enter a valid business email address or leave it blank.',
    };
  }
  return { valid: true, cleanHandle };
}

export function filterAdminOrders(
  orders: AdminOrder[],
  filters: {
    query?: string;
    provider?: 'all' | MobileMoneyProvider;
    payoutStatus?: 'all' | PayoutStatus;
  }
): AdminOrder[] {
  const q = (filters.query ?? '').trim().toLowerCase();
  const provider = filters.provider ?? 'all';
  const payoutStatus = filters.payoutStatus ?? 'all';

  return orders.filter((o) => {
    if (provider !== 'all' && o.provider !== provider) return false;
    if (payoutStatus !== 'all' && o.payoutStatus !== payoutStatus) return false;
    if (q) {
      const haystack = `${o.receiptCode} ${o.productTitle} ${o.buyerPhone} ${o.creatorHandle}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export interface AdminProductFormValues {
  title: string;
  creatorHandle: string;
  category: ProductCategory;
  kind: ListingKind;
  pricingMode: 'paid' | 'free' | 'negotiable';
  priceTzsInput: string;
  shortDescription: string;
  fullDescription: string;
}

export function validateAdminProductForm(input: AdminProductFormValues): {
  valid: boolean;
  errors: Partial<Record<keyof AdminProductFormValues, string>>;
  parsedPrice: number | null;
} {
  const errors: Partial<Record<keyof AdminProductFormValues, string>> = {};
  if (input.title.trim().length < 3) {
    errors.title = 'Product title must be at least 3 characters.';
  }
  if (!input.creatorHandle.trim()) {
    errors.creatorHandle = 'Select or assign a creator.';
  }
  if (input.shortDescription.trim().length < 10) {
    errors.shortDescription = 'Short description must be at least 10 characters.';
  }
  if (input.fullDescription.trim().length < 10) {
    errors.fullDescription = 'Full description must be at least 10 characters.';
  }

  let parsedPrice: number | null = null;
  if (input.pricingMode === 'paid') {
    const num = Number(input.priceTzsInput.replace(/,/g, '').trim());
    if (!Number.isFinite(num) || num < 500) {
      errors.priceTzsInput = 'Paid price must be at least TZS 500.';
    } else {
      parsedPrice = Math.round(num);
    }
  } else if (input.pricingMode === 'free') {
    parsedPrice = 0;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    parsedPrice,
  };
}

export interface AdminPostFormValues {
  title: string;
  excerpt: string;
  body: string;
}

export function validateAdminPostForm(input: AdminPostFormValues): {
  valid: boolean;
  errors: Partial<Record<keyof AdminPostFormValues, string>>;
} {
  const errors: Partial<Record<keyof AdminPostFormValues, string>> = {};
  if (input.title.trim().length < 3) {
    errors.title = 'Post title must be at least 3 characters.';
  }
  if (input.excerpt.trim().length < 8) {
    errors.excerpt = 'Summary must be at least 8 characters.';
  }
  if (input.body.trim().length < 15) {
    errors.body = 'Post content must be at least 15 characters.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function buildDefaultCarouselSlides(
  products: Product[],
  creatorsByHandle: Record<string, Creator>,
  limit = 6
): CarouselSlide[] {
  return selectCarouselProducts(products, limit).map((product) => ({
    id: `slide-${product.id}`,
    title: product.title,
    subtitle: product.shortDescription,
    category: product.category,
    priceLabel: formatPriceTzs(product),
    ctaLabel: product.ctaLabel || 'Explore Item',
    imageUrl: product.coverImage || '',
    productId: product.id,
    authorName: creatorsByHandle[product.creatorHandle]?.name ?? ADMIN_DISPLAY_NAME,
    active: true,
  }));
}

export interface CarouselSlideFormValues {
  title: string;
  imageUrl: string;
}

export function validateCarouselSlideForm(input: CarouselSlideFormValues): {
  valid: boolean;
  errors: Partial<Record<keyof CarouselSlideFormValues, string>>;
} {
  const errors: Partial<Record<keyof CarouselSlideFormValues, string>> = {};
  if (input.title.trim().length < 3) {
    errors.title = 'Slide title must be at least 3 characters.';
  }
  const url = input.imageUrl.trim();
  const looksValidImage =
    url.startsWith('/') ||
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('data:image/');
  if (!url || !looksValidImage) {
    errors.imageUrl = 'Upload an image or provide a valid image URL or path.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function moveCarouselSlide(
  slides: CarouselSlide[],
  slideId: string,
  direction: 'up' | 'down'
): CarouselSlide[] {
  const idx = slides.findIndex((s) => s.id === slideId);
  if (idx === -1) return slides;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= slides.length) return slides;
  const copy = [...slides];
  const [moved] = copy.splice(idx, 1);
  copy.splice(targetIdx, 0, moved);
  return copy;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '1 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function extractFileFormat(fileName: string): string {
  const parts = fileName.trim().split('.');
  if (parts.length < 2) return 'FILE';
  const ext = parts[parts.length - 1].trim().toUpperCase();
  return ext ? ext.slice(0, 8) : 'FILE';
}

export function isValidExternalUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateDeliveryConfig(params: {
  deliveryType: 'file' | 'link' | 'both';
  externalUrl: string;
  files: DeliveredFile[];
}): { valid: boolean; errors: { externalUrl?: string; files?: string } } {
  const errors: { externalUrl?: string; files?: string } = {};
  const needsLink = params.deliveryType === 'link' || params.deliveryType === 'both';
  const needsFile = params.deliveryType === 'file' || params.deliveryType === 'both';

  if (needsLink && !isValidExternalUrl(params.externalUrl)) {
    errors.externalUrl = 'Enter a valid link starting with https:// or http://';
  }

  const validFiles = params.files.filter((f) => f.name.trim().length > 0);
  if (needsFile && validFiles.length === 0) {
    errors.files = 'Upload a product file or add at least one downloadable file entry.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function getDeliverySummaryLabel(delivered: Product['deliveredContent']): string {
  const hasFiles = delivered.files.length > 0;
  const hasLink = Boolean(delivered.externalUrl && delivered.externalUrl.trim());
  const hasUploadedBinary = delivered.files.some((f) => Boolean(f.dataUrl));

  if (hasFiles && hasLink) return 'File + Link';
  if (hasLink) return 'External Link';
  if (hasUploadedBinary) return 'Uploaded File';
  if (hasFiles) return `${delivered.files.length} ${delivered.files.length === 1 ? 'File' : 'Files'}`;
  return 'Instant Access';
}

export function triggerDeliveredFileDownload(
  file: DeliveredFile,
  productTitle: string
): 'downloaded' | 'external' | 'bundle' {
  if (typeof document === 'undefined') return 'bundle';

  if (file.dataUrl) {
    const a = document.createElement('a');
    a.href = file.dataUrl;
    a.download = file.name || 'ibnstore-download';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return 'downloaded';
  }

  if (file.externalUrl && isValidExternalUrl(file.externalUrl)) {
    const a = document.createElement('a');
    a.href = file.externalUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return 'external';
  }

  const note = [
    `Ibnstore Digital Delivery`,
    `Product: ${productTitle}`,
    `File: ${file.name} (${file.format}, ${file.size})`,
    `Status: Unlocked & Verified`,
  ].join('\n');
  const blob = new Blob([note], { type: 'text/plain;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = file.name.includes('.') ? `${file.name}.txt` : `${file.name}-access.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  return 'bundle';
}

export function validateAdminProfileSettings(input: {
  displayName: string;
  email: string;
  roleLabel: string;
  platformFeePercent: number;
}): {
  valid: boolean;
  errors: {
    displayName?: string;
    email?: string;
    roleLabel?: string;
    platformFeePercent?: string;
  };
} {
  const errors: {
    displayName?: string;
    email?: string;
    roleLabel?: string;
    platformFeePercent?: string;
  } = {};

  if (input.displayName.trim().length < 2) {
    errors.displayName = 'Admin display name must be at least 2 characters.';
  }
  const cleanEmail = input.email.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    errors.email = 'Enter a valid administrator email address.';
  }
  if (input.roleLabel.trim().length < 2) {
    errors.roleLabel = 'Role title must be at least 2 characters.';
  }
  if (
    !Number.isFinite(input.platformFeePercent) ||
    input.platformFeePercent < 0 ||
    input.platformFeePercent > 35
  ) {
    errors.platformFeePercent = 'Platform commission must be between 0% and 35%.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateAdminPasswordChange(input: {
  currentPasscode: string;
  expectedPasscode: string;
  newPasscode: string;
  confirmPasscode: string;
}): {
  valid: boolean;
  errors: {
    currentPasscode?: string;
    newPasscode?: string;
    confirmPasscode?: string;
  };
} {
  const errors: {
    currentPasscode?: string;
    newPasscode?: string;
    confirmPasscode?: string;
  } = {};

  if (input.currentPasscode.trim() !== input.expectedPasscode.trim()) {
    errors.currentPasscode = 'Current admin password is incorrect.';
  }
  if (input.newPasscode.trim().length < 6) {
    errors.newPasscode = 'New password must be at least 6 characters.';
  } else if (input.newPasscode.trim() === input.expectedPasscode.trim()) {
    errors.newPasscode = 'Choose a new password different from the current one.';
  }
  if (input.confirmPasscode.trim() !== input.newPasscode.trim()) {
    errors.confirmPasscode = 'Confirmation password does not match.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

