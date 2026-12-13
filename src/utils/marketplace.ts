import type {
  Creator,
  ListingKind,
  PopularRank,
  Product,
  ProductCategory,
} from '../types/marketplace';

export const MARKETPLACE_CATEGORIES: ProductCategory[] = [
  'E-books & PDFs',
  'Videos',
  'Templates',
  'Courses',
  'Package',
  'Games',
  'Course',
  'Prompt',
  'Program',
  'Other',
];

export const POPULAR_RANK_OPTIONS: readonly PopularRank[] = [1, 2, 3, 4, 5, 6, 7, 8] as const;
export const MAX_POPULAR_SLOTS = 8;

export function selectPopularProducts(
  products: Product[],
  minFillCount = 6,
  maxSlots = MAX_POPULAR_SLOTS
): Product[] {
  const pinned = products
    .filter((p) => p.trendingRank !== undefined)
    .sort((a, b) => (a.trendingRank ?? 99) - (b.trendingRank ?? 99))
    .slice(0, maxSlots);

  if (pinned.length >= minFillCount) {
    return pinned;
  }

  const pinnedIds = new Set(pinned.map((p) => p.id));
  const fallbackByViews = [...products]
    .filter((p) => !pinnedIds.has(p.id))
    .sort((a, b) => b.views - a.views)
    .slice(0, Math.max(0, minFillCount - pinned.length));

  return [...pinned, ...fallbackByViews];
}

export const LISTING_KIND_OPTIONS: ReadonlyArray<{
  id: ListingKind;
  label: string;
  shortLabel: string;
}> = [
  { id: 'product', label: 'Digital Product', shortLabel: 'Product' },
  { id: 'service', label: 'Digital Service', shortLabel: 'Service' },
  { id: 'course', label: 'Course / Training', shortLabel: 'Course' },
  { id: 'software', label: 'Software / App', shortLabel: 'Software' },
  { id: 'template', label: 'Template / Asset', shortLabel: 'Template' },
  { id: 'package', label: 'Bundle / Package', shortLabel: 'Package' },
  { id: 'consultation', label: 'Consultation', shortLabel: 'Consultation' },
];

export function isServiceListingKind(kind: ListingKind): boolean {
  return kind === 'service' || kind === 'consultation';
}

export function getListingKindLabel(kind: ListingKind): string {
  return (
    LISTING_KIND_OPTIONS.find((opt) => opt.id === kind)?.label ?? 'Digital Product'
  );
}

export function getListingKindShortLabel(kind: ListingKind): string {
  return (
    LISTING_KIND_OPTIONS.find((opt) => opt.id === kind)?.shortLabel ?? 'Product'
  );
}

export function normalizeCategoryName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

export function slugifyCategoryName(raw: string): string {
  return (
    normalizeCategoryName(raw)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'category'
  );
}

export function mergeMarketplaceCategories(
  dbCategories: string[],
  products: Array<Pick<Product, 'category'>> = [],
  fallbackDefaults: string[] = MARKETPLACE_CATEGORIES
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  const pushUnique = (name: string) => {
    const clean = normalizeCategoryName(name);
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    result.push(clean);
  };

  for (const cat of dbCategories) pushUnique(cat);
  for (const cat of fallbackDefaults) pushUnique(cat);
  for (const product of products) pushUnique(product.category);

  return result;
}

export function formatPriceTzs(product: Pick<Product, 'priceTzs' | 'negotiable' | 'isFree'>): string {
  if (product.negotiable) {
    return 'Negotiable';
  }
  if (product.isFree || product.priceTzs === 0 || product.priceTzs === null) {
    return 'FREE';
  }
  return `TZS ${product.priceTzs.toLocaleString('en-US')}`;
}

export function formatVisitors(views: number): string {
  if (views >= 1000) {
    return `${Math.floor(views / 1000)}K+`;
  }
  if (views >= 400) {
    return '400+';
  }
  if (views >= 200) {
    return '200+';
  }
  return String(views);
}

export interface ProductFilterOptions {
  query?: string;
  category?: ProductCategory | 'All';
  kind?: 'all' | 'products_group' | 'services_group' | ListingKind;
  creatorHandle?: string;
}

export function filterProducts(
  products: Product[],
  creatorsByHandle: Record<string, Creator>,
  options: ProductFilterOptions
): Product[] {
  const q = (options.query ?? '').trim().toLowerCase();
  const category = options.category ?? 'All';
  const kind = options.kind ?? 'all';
  const creatorHandle = options.creatorHandle;

  return products.filter((item) => {
    if (creatorHandle && item.creatorHandle !== creatorHandle) {
      return false;
    }
    if (kind === 'products_group') {
      if (isServiceListingKind(item.kind)) return false;
    } else if (kind === 'services_group') {
      if (!isServiceListingKind(item.kind)) return false;
    } else if (kind !== 'all' && item.kind !== kind) {
      return false;
    }
    if (category !== 'All' && item.category !== category) {
      return false;
    }
    if (q.length > 0) {
      const creatorName = creatorsByHandle[item.creatorHandle]?.name.toLowerCase() ?? '';
      const haystack = `${item.title} ${item.shortDescription} ${item.category} ${creatorName}`.toLowerCase();
      if (!haystack.includes(q)) {
        return false;
      }
    }
    return true;
  });
}

export function filterProductsByTitleOrCategory(products: Product[], query: string): Product[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return products;
  }
  return products.filter(
    (item) =>
      item.title.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
  );
}

export function matchingMarketplaceCategories(
  query: string,
  categories: string[] = MARKETPLACE_CATEGORIES
): ProductCategory[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return [];
  }
  return categories.filter((category) => category.toLowerCase().includes(q));
}

export function searchCreators(creators: Creator[], query: string): Creator[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return [];
  }
  return creators.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.handle.toLowerCase().includes(q) ||
      c.tagline.toLowerCase().includes(q)
  );
}

export function validateMobileMoneyPhone(phone: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const digits = phone.replace(/[\s\-()]/g, '');
  if (!digits) {
    return { valid: false, normalized: '', error: 'Enter your mobile money phone number.' };
  }
  if (/^0[67]\d{8}$/.test(digits)) {
    return { valid: true, normalized: `+255${digits.slice(1)}` };
  }
  if (/^\+255[67]\d{8}$/.test(digits)) {
    return { valid: true, normalized: digits };
  }
  if (/^255[67]\d{8}$/.test(digits)) {
    return { valid: true, normalized: `+${digits}` };
  }
  return {
    valid: false,
    normalized: '',
    error: 'Use a valid Tanzanian mobile number (e.g. 0754 123 456 or +255754123456).',
  };
}

export function canAccessFreeProduct(params: {
  isSignedIn: boolean;
  isFollowingCreator: boolean;
}): {
  unlocked: boolean;
  stepsRemaining: number;
} {
  const remaining =
    (params.isSignedIn ? 0 : 1) + (params.isFollowingCreator ? 0 : 1);
  return {
    unlocked: remaining === 0,
    stepsRemaining: remaining,
  };
}

export interface NewListingInput {
  title: string;
  category: ProductCategory;
  kind: ListingKind;
  pricingMode: 'paid' | 'free' | 'negotiable';
  priceTzsInput: string;
  shortDescription: string;
}

export function validateNewListing(input: NewListingInput): {
  valid: boolean;
  errors: Partial<Record<keyof NewListingInput, string>>;
  parsedPrice: number | null;
} {
  const errors: Partial<Record<keyof NewListingInput, string>> = {};
  if (input.title.trim().length < 3) {
    errors.title = 'Title must be at least 3 characters.';
  }
  if (input.shortDescription.trim().length < 10) {
    errors.shortDescription = 'Provide at least 10 characters describing your product or service.';
  }

  let parsedPrice: number | null = null;
  if (input.pricingMode === 'paid') {
    const num = Number(input.priceTzsInput.replace(/,/g, '').trim());
    if (!Number.isFinite(num) || num < 500) {
      errors.priceTzsInput = 'Enter a valid price of at least TZS 500.';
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

export function getNextCarouselIndex(current: number, total: number): number {
  if (total <= 1) return 0;
  return (current + 1) % total;
}

export function getPrevCarouselIndex(current: number, total: number): number {
  if (total <= 1) return 0;
  return (current - 1 + total) % total;
}

export const HOME_INITIAL_POST_LIMIT = 20;

export function paginateHomeFeed<T>(
  items: T[],
  visibleLimit: number = HOME_INITIAL_POST_LIMIT,
  threshold: number = HOME_INITIAL_POST_LIMIT
): {
  visibleItems: T[];
  hasMore: boolean;
  remainingCount: number;
} {
  if (items.length <= threshold) {
    return {
      visibleItems: items,
      hasMore: false,
      remainingCount: 0,
    };
  }
  const safeLimit = Math.max(threshold, visibleLimit);
  const visibleItems = items.slice(0, safeLimit);
  const remainingCount = Math.max(0, items.length - visibleItems.length);
  return {
    visibleItems,
    hasMore: remainingCount > 0,
    remainingCount,
  };
}

export function selectCarouselProducts(products: Product[], limit = 6): Product[] {
  const withImages = products.filter((p) => Boolean(p.coverImage));
  if (withImages.length >= 2) {
    // Prefer rich editorial scenes first so Slide 1 opens cleanly before poster-style flyers
    const preferredOrder = ['kutengeneza-animation-kwa-ai', 'mbinu-za-kuuza-zaidi'];
    const ordered = [...withImages].sort((a, b) => {
      const aRank = preferredOrder.indexOf(a.id);
      const bRank = preferredOrder.indexOf(b.id);
      if (aRank !== -1 && bRank !== -1) return aRank - bRank;
      if (aRank !== -1) return -1;
      if (bRank !== -1) return 1;
      return 0;
    });
    return ordered.slice(0, limit);
  }
  return products.slice(0, limit);
}

