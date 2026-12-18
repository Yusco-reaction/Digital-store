import type {
  AdminOrder,
  AdminSettingsConfig,
  CarouselSlide,
  Creator,
  CreatorRequest,
  DeliveredFile,
  DirectMessage,
  ListingKind,
  ListingStatus,
  MarketplacePost,
  MobileMoneyProvider,
  PayoutStatus,
  PopularRank,
  PostCategory,
  PostStatus,
  Product,
  ProductCategory,
  ProductComment,
  ProductReply,
  SellerStatus,
  SiteContentConfig,
  UserSession,
} from '../types/marketplace';
import { normalizeAdminSettings } from './admin';
import { stripPrototypePollution } from './security';
import { normalizeSiteContent } from './siteContent';

export interface DbCreatorRow {
  handle: string;
  user_id?: string | null;
  name: string;
  tagline: string;
  bio: string;
  initials: string;
  accent_color: string;
  verified: boolean;
  followers_count: number;
  status: SellerStatus;
  email?: string | null;
  phone?: string | null;
  business_category?: string | null;
}

export interface DbCommentRow {
  id: string;
  product_id: string;
  user_id?: string | null;
  parent_comment_id?: string | null;
  author: string;
  date_label: string;
  body: string;
  likes: number;
  created_at?: string;
}

export interface DbProductRow {
  id: string;
  title: string;
  category: ProductCategory;
  kind: ListingKind;
  price_tzs: number | null;
  negotiable: boolean;
  is_free: boolean;
  status: ListingStatus;
  cta_label?: string | null;
  short_description: string;
  full_description: string;
  file_info?: string | null;
  creator_handle: string;
  views: number;
  trending_rank?: number | null;
  cover_image?: string | null;
  cover_theme?: Partial<Product['coverTheme']> | null;
  delivered_content?: Partial<Product['deliveredContent']> | null;
}

export interface DbPostRow {
  id: string;
  title: string;
  category: PostCategory;
  author_handle: string;
  author_name: string;
  excerpt: string;
  body: string;
  status: PostStatus;
  pinned?: boolean;
  published_at: string;
  updated_at?: string | null;
}

export interface DbOrderRow {
  id: string;
  receipt_code: string;
  product_id: string;
  product_title: string;
  creator_handle: string;
  buyer_phone: string;
  provider: MobileMoneyProvider;
  gross_tzs: number;
  fee_tzs: number;
  net_payout_tzs: number;
  payout_status: PayoutStatus;
  created_at: string;
}

export interface DbCreatorRequestRow {
  id: string;
  user_id?: string | null;
  user_email: string;
  user_name: string;
  handle: string;
  tagline: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  reviewed_at?: string | null;
}

export interface DbDirectMessageRow {
  id: string;
  user_id?: string | null;
  user_email: string;
  user_name: string;
  sender: 'user' | 'admin';
  body: string;
  read_by_admin?: boolean;
  read_by_user?: boolean;
  created_at: string;
}

export interface DbCarouselSlideRow {
  id: string;
  title: string;
  subtitle?: string | null;
  category?: string | null;
  price_label?: string | null;
  cta_label?: string | null;
  image_url: string;
  product_id?: string | null;
  author_name?: string | null;
  active: boolean;
  sort_order?: number;
}

export interface DbProfileRow {
  id: string;
  email: string;
  name: string;
  role?: string;
  is_seller: boolean;
  phone?: string | null;
  bio?: string | null;
  avatar_url?: string | null;
  preferred_network?: MobileMoneyProvider | null;
  notify_orders?: boolean | null;
  notify_admin_replies?: boolean | null;
  password_updated_at?: string | null;
}

export interface DbSiteSettingsRow {
  id: string;
  site_content: Partial<SiteContentConfig> | null;
  admin_config: Partial<AdminSettingsConfig> | null;
}

export function mapDbCreatorToCreator(row: DbCreatorRow): Creator {
  return {
    handle: row.handle,
    name: row.name,
    tagline: row.tagline ?? '',
    bio: row.bio ?? '',
    initials: row.initials || row.name.slice(0, 2).toUpperCase(),
    accentColor: row.accent_color || '#7A1424',
    verified: Boolean(row.verified),
    followersCount: Number(row.followers_count ?? 0),
    initialStatus: row.status,
    email: row.email ?? undefined,
    phone: row.phone ?? undefined,
    businessCategory: row.business_category ?? undefined,
  };
}

export function mapCreatorToDbRow(
  creator: Creator,
  status?: SellerStatus,
  userId?: string | null
): DbCreatorRow {
  return {
    handle: creator.handle,
    user_id: userId ?? undefined,
    name: creator.name,
    tagline: creator.tagline,
    bio: creator.bio,
    initials: creator.initials,
    accent_color: creator.accentColor,
    verified: creator.verified,
    followers_count: creator.followersCount,
    status: status ?? creator.initialStatus ?? 'approved',
    email: creator.email ?? null,
    phone: creator.phone ?? null,
    business_category: creator.businessCategory ?? null,
  };
}

export function buildNestedCommentsByProduct(
  rows: DbCommentRow[]
): Record<string, ProductComment[]> {
  const byProduct = new Map<string, DbCommentRow[]>();
  for (const row of rows) {
    const list = byProduct.get(row.product_id) ?? [];
    list.push(row);
    byProduct.set(row.product_id, list);
  }

  const result: Record<string, ProductComment[]> = {};
  for (const [productId, list] of byProduct.entries()) {
    const repliesMap = new Map<string, ProductReply[]>();
    const topLevel: ProductComment[] = [];

    for (const row of list) {
      if (row.parent_comment_id) {
        const arr = repliesMap.get(row.parent_comment_id) ?? [];
        arr.push({
          id: row.id,
          author: row.author,
          date: row.date_label,
          body: row.body,
          likes: Number(row.likes ?? 0),
        });
        repliesMap.set(row.parent_comment_id, arr);
      }
    }

    for (const row of list) {
      if (!row.parent_comment_id) {
        topLevel.push({
          id: row.id,
          author: row.author,
          date: row.date_label,
          body: row.body,
          likes: Number(row.likes ?? 0),
          replies: repliesMap.get(row.id) ?? [],
        });
      }
    }

    result[productId] = topLevel;
  }

  return result;
}

export function mapDbProductToProduct(
  row: DbProductRow,
  comments: ProductComment[] = []
): Product {
  const theme = row.cover_theme ?? {};
  const delivered = row.delivered_content ?? {};
  const files: DeliveredFile[] = Array.isArray(delivered.files) ? delivered.files : [];
  const rawRank = Number(row.trending_rank);
  const rank: PopularRank | undefined =
    Number.isInteger(rawRank) && rawRank >= 1 && rawRank <= 8
      ? (rawRank as PopularRank)
      : undefined;

  return {
    id: row.id,
    title: row.title,
    category: row.category,
    kind: row.kind,
    priceTzs: row.price_tzs,
    negotiable: Boolean(row.negotiable),
    isFree: Boolean(row.is_free),
    initialStatus: row.status,
    ctaLabel: row.cta_label ?? undefined,
    shortDescription: row.short_description,
    fullDescription: row.full_description,
    fileInfo: row.file_info ?? undefined,
    creatorHandle: row.creator_handle,
    views: Number(row.views ?? 0),
    trendingRank: rank,
    coverImage: row.cover_image ?? undefined,
    coverTheme: {
      bgFrom: theme.bgFrom ?? '#7A1424',
      bgTo: theme.bgTo ?? '#3D0811',
      accent: theme.accent ?? '#F8951E',
      label: theme.label ?? row.category,
      motif: theme.motif ?? 'package',
    },
    deliveredContent: {
      headline: delivered.headline ?? `${row.title} — Ready`,
      summary: delivered.summary ?? 'Unlocked and ready for access.',
      deliveryType: delivered.deliveryType,
      externalUrl: delivered.externalUrl,
      externalLinkLabel: delivered.externalLinkLabel,
      files,
    },
    comments,
  };
}

export function mapProductToDbRow(
  product: Product,
  status?: ListingStatus
): DbProductRow {
  return {
    id: product.id,
    title: product.title,
    category: product.category,
    kind: product.kind,
    price_tzs: product.priceTzs,
    negotiable: Boolean(product.negotiable),
    is_free: Boolean(product.isFree),
    status: status ?? product.initialStatus ?? 'active',
    cta_label: product.ctaLabel ?? null,
    short_description: product.shortDescription,
    full_description: product.fullDescription,
    file_info: product.fileInfo ?? null,
    creator_handle: product.creatorHandle,
    views: product.views,
    trending_rank: product.trendingRank ?? null,
    cover_image: product.coverImage ?? null,
    cover_theme: product.coverTheme,
    delivered_content: product.deliveredContent,
  };
}

export function mapDbPostToPost(row: DbPostRow): MarketplacePost {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    authorHandle: row.author_handle,
    authorName: row.author_name,
    excerpt: row.excerpt,
    body: row.body,
    status: row.status,
    pinned: Boolean(row.pinned),
    publishedAt: row.published_at,
    updatedAt: row.updated_at ?? undefined,
  };
}

export function mapPostToDbRow(post: MarketplacePost): DbPostRow {
  return {
    id: post.id,
    title: post.title,
    category: post.category,
    author_handle: post.authorHandle,
    author_name: post.authorName,
    excerpt: post.excerpt,
    body: post.body,
    status: post.status,
    pinned: Boolean(post.pinned),
    published_at: post.publishedAt,
    updated_at: post.updatedAt ?? null,
  };
}

export function mapDbOrderToOrder(row: DbOrderRow): AdminOrder {
  const formattedDate =
    typeof row.created_at === 'string' && row.created_at.includes('T')
      ? row.created_at.slice(0, 16).replace('T', ' ')
      : row.created_at;
  return {
    id: row.id,
    receiptCode: row.receipt_code,
    productId: row.product_id,
    productTitle: row.product_title,
    creatorHandle: row.creator_handle,
    buyerPhone: row.buyer_phone,
    provider: row.provider,
    grossTzs: Number(row.gross_tzs),
    feeTzs: Number(row.fee_tzs),
    netPayoutTzs: Number(row.net_payout_tzs),
    payoutStatus: row.payout_status,
    createdAt: formattedDate,
  };
}

export function mapDbCreatorRequest(row: DbCreatorRequestRow): CreatorRequest {
  return {
    id: row.id,
    userId: row.user_id ?? '',
    userEmail: row.user_email,
    userName: row.user_name,
    handle: row.handle,
    tagline: row.tagline,
    reason: row.reason,
    status: row.status,
    createdAt: row.created_at,
    reviewedAt: row.reviewed_at ?? undefined,
  };
}

export function mapDbDirectMessage(row: DbDirectMessageRow): DirectMessage {
  return {
    id: row.id,
    userEmail: row.user_email,
    userName: row.user_name,
    sender: row.sender,
    body: row.body,
    createdAt: row.created_at,
    readByAdmin: Boolean(row.read_by_admin),
    readByUser: Boolean(row.read_by_user),
  };
}

export function mapDbCarouselSlide(row: DbCarouselSlideRow): CarouselSlide {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle ?? undefined,
    category: row.category ?? undefined,
    priceLabel: row.price_label ?? undefined,
    ctaLabel: row.cta_label ?? undefined,
    imageUrl: row.image_url,
    productId: row.product_id ?? undefined,
    authorName: row.author_name ?? undefined,
    active: Boolean(row.active),
  };
}

export function mapCarouselSlideToDbRow(
  slide: CarouselSlide,
  sortOrder: number
): DbCarouselSlideRow {
  return {
    id: slide.id,
    title: slide.title,
    subtitle: slide.subtitle ?? null,
    category: slide.category ?? null,
    price_label: slide.priceLabel ?? null,
    cta_label: slide.ctaLabel ?? null,
    image_url: slide.imageUrl,
    product_id: slide.productId || null,
    author_name: slide.authorName ?? null,
    active: slide.active,
    sort_order: sortOrder,
  };
}

export function mapDbProfileToUserSession(row: DbProfileRow): UserSession {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    isSeller: Boolean(row.is_seller),
    phone: row.phone ?? undefined,
    bio: row.bio ?? undefined,
    avatarDataUrl: row.avatar_url ?? undefined,
    preferredNetwork: row.preferred_network ?? undefined,
    notifyOrders: row.notify_orders ?? true,
    notifyAdminReplies: row.notify_admin_replies ?? true,
    passwordUpdatedAt: row.password_updated_at ?? undefined,
  };
}

export function mapDbSiteSettings(row?: DbSiteSettingsRow | null): {
  siteContent: SiteContentConfig;
  adminSettings: AdminSettingsConfig;
} {
  return {
    siteContent: normalizeSiteContent(row?.site_content ?? undefined),
    adminSettings: normalizeAdminSettings(row?.admin_config ?? undefined),
  };
}

export interface LegacyMarketplaceBackup {
  creators: Creator[];
  products: Product[];
  posts: MarketplacePost[];
  creatorRequests: CreatorRequest[];
  directMessages: DirectMessage[];
  carouselSlides: CarouselSlide[];
  orders: AdminOrder[];
  siteContent?: Partial<SiteContentConfig>;
  adminSettings?: Partial<AdminSettingsConfig>;
  productStatuses?: Record<string, ListingStatus>;
  sellerStatuses?: Record<string, SellerStatus>;
}

export interface LegacyMigrationPlan {
  valid: boolean;
  error?: string;
  creatorsToImport: Array<{ creator: Creator; status: SellerStatus }>;
  productsToImport: Array<{ product: Product; status: ListingStatus }>;
  postsToImport: MarketplacePost[];
  requestsToImport: CreatorRequest[];
  messagesToImport: DirectMessage[];
  slidesToImport: CarouselSlide[];
  skippedDuplicates: number;
}

export function prepareLegacyMigrationPlan(
  rawJson: string,
  existing: {
    creatorHandles: string[];
    productIds: string[];
    postIds: string[];
    requestIds: string[];
    messageIds: string[];
    slideIds: string[];
  }
): LegacyMigrationPlan {
  let parsed: Record<string, unknown>;
  try {
    const val = JSON.parse(rawJson);
    if (!val || typeof val !== 'object' || Array.isArray(val)) {
      return {
        valid: false,
        error: 'Legacy backup JSON must be an object.',
        creatorsToImport: [],
        productsToImport: [],
        postsToImport: [],
        requestsToImport: [],
        messagesToImport: [],
        slidesToImport: [],
        skippedDuplicates: 0,
      };
    }
    parsed = stripPrototypePollution(val) as Record<string, unknown>;
  } catch {
    return {
      valid: false,
      error: 'Invalid JSON syntax in legacy backup.',
      creatorsToImport: [],
      productsToImport: [],
      postsToImport: [],
      requestsToImport: [],
      messagesToImport: [],
      slidesToImport: [],
      skippedDuplicates: 0,
    };
  }

  const creatorSet = new Set(existing.creatorHandles);
  const productSet = new Set(existing.productIds);
  const postSet = new Set(existing.postIds);
  const requestSet = new Set(existing.requestIds);
  const messageSet = new Set(existing.messageIds);
  const slideSet = new Set(existing.slideIds);

  let skippedDuplicates = 0;

  const sellerStatuses =
    (parsed.sellerStatuses as Record<string, SellerStatus> | undefined) ?? {};
  const productStatuses =
    (parsed.productStatuses as Record<string, ListingStatus> | undefined) ?? {};

  const rawCreators = Array.isArray(parsed.customCreators)
    ? (parsed.customCreators as Creator[])
    : Array.isArray(parsed.creators)
      ? (parsed.creators as Creator[])
      : [];

  const creatorsToImport: Array<{ creator: Creator; status: SellerStatus }> = [];
  for (const c of rawCreators) {
    if (!c || typeof c.handle !== 'string' || typeof c.name !== 'string') continue;
    if (creatorSet.has(c.handle)) {
      skippedDuplicates += 1;
      continue;
    }
    creatorSet.add(c.handle);
    creatorsToImport.push({
      creator: c,
      status: sellerStatuses[c.handle] ?? c.initialStatus ?? 'approved',
    });
  }

  const rawProducts = Array.isArray(parsed.customProducts)
    ? (parsed.customProducts as Product[])
    : Array.isArray(parsed.products)
      ? (parsed.products as Product[])
      : [];

  const productsToImport: Array<{ product: Product; status: ListingStatus }> = [];
  for (const p of rawProducts) {
    if (!p || typeof p.id !== 'string' || typeof p.title !== 'string') continue;
    if (productSet.has(p.id)) {
      skippedDuplicates += 1;
      continue;
    }
    productSet.add(p.id);
    productsToImport.push({
      product: p,
      status: productStatuses[p.id] ?? p.initialStatus ?? 'active',
    });
  }

  const rawPosts = Array.isArray(parsed.customPosts)
    ? (parsed.customPosts as MarketplacePost[])
    : Array.isArray(parsed.posts)
      ? (parsed.posts as MarketplacePost[])
      : [];

  const postsToImport: MarketplacePost[] = [];
  for (const post of rawPosts) {
    if (!post || typeof post.id !== 'string' || typeof post.title !== 'string') continue;
    if (postSet.has(post.id)) {
      skippedDuplicates += 1;
      continue;
    }
    postSet.add(post.id);
    postsToImport.push(post);
  }

  const rawRequests = Array.isArray(parsed.creatorRequests)
    ? (parsed.creatorRequests as CreatorRequest[])
    : [];
  const requestsToImport: CreatorRequest[] = [];
  for (const req of rawRequests) {
    if (!req || typeof req.id !== 'string' || typeof req.handle !== 'string') continue;
    if (requestSet.has(req.id)) {
      skippedDuplicates += 1;
      continue;
    }
    requestSet.add(req.id);
    requestsToImport.push(req);
  }

  const rawMessages = Array.isArray(parsed.directMessages)
    ? (parsed.directMessages as DirectMessage[])
    : [];
  const messagesToImport: DirectMessage[] = [];
  for (const msg of rawMessages) {
    if (!msg || typeof msg.id !== 'string' || typeof msg.body !== 'string') continue;
    if (messageSet.has(msg.id)) {
      skippedDuplicates += 1;
      continue;
    }
    messageSet.add(msg.id);
    messagesToImport.push(msg);
  }

  const rawSlides = Array.isArray(parsed.carouselSlides)
    ? (parsed.carouselSlides as CarouselSlide[])
    : [];
  const slidesToImport: CarouselSlide[] = [];
  for (const slide of rawSlides) {
    if (!slide || typeof slide.id !== 'string' || typeof slide.imageUrl !== 'string') continue;
    if (slideSet.has(slide.id)) {
      skippedDuplicates += 1;
      continue;
    }
    slideSet.add(slide.id);
    slidesToImport.push(slide);
  }

  return {
    valid: true,
    creatorsToImport,
    productsToImport,
    postsToImport,
    requestsToImport,
    messagesToImport,
    slidesToImport,
    skippedDuplicates,
  };
}
