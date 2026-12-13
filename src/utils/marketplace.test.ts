import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAccessFreeProduct,
  filterProducts,
  filterProductsByTitleOrCategory,
  formatPriceTzs,
  formatVisitors,
  getNextCarouselIndex,
  getPrevCarouselIndex,
  HOME_INITIAL_POST_LIMIT,
  isServiceListingKind,
  LISTING_KIND_OPTIONS,
  matchingMarketplaceCategories,
  MAX_POPULAR_SLOTS,
  mergeMarketplaceCategories,
  paginateHomeFeed,
  POPULAR_RANK_OPTIONS,
  searchCreators,
  selectCarouselProducts,
  selectPopularProducts,
  validateMobileMoneyPhone,
  validateNewListing,
} from './marketplace';
import { CREATORS_BY_HANDLE, INITIAL_CREATORS, INITIAL_PRODUCTS } from '../data/marketplaceData';

test('formatPriceTzs formats paid, free, and negotiable listings', () => {
  assert.equal(formatPriceTzs({ priceTzs: 15000 }), 'TZS 15,000');
  assert.equal(formatPriceTzs({ priceTzs: 0, isFree: true }), 'FREE');
  assert.equal(formatPriceTzs({ priceTzs: null, negotiable: true }), 'Negotiable');
});

test('formatVisitors compresses high view counts cleanly', () => {
  assert.equal(formatVisitors(29), '29');
  assert.equal(formatVisitors(245), '200+');
  assert.equal(formatVisitors(480), '400+');
  assert.equal(formatVisitors(1339), '1K+');
});

test('filterProducts filters by category, kind, and search query', () => {
  const services = filterProducts(INITIAL_PRODUCTS, CREATORS_BY_HANDLE, {
    kind: 'service',
  });
  assert.ok(services.length >= 1);
  assert.ok(services.every((p) => p.kind === 'service'));

  const pythonCourses = filterProducts(INITIAL_PRODUCTS, CREATORS_BY_HANDLE, {
    query: 'telegram bot',
  });
  assert.equal(pythonCourses.length, 2);

  const games = filterProducts(INITIAL_PRODUCTS, CREATORS_BY_HANDLE, {
    category: 'Games',
  });
  assert.ok(games.every((p) => p.category === 'Games'));
});

test('searchCreators matches name and handle case-insensitively', () => {
  const creators = Object.values(CREATORS_BY_HANDLE);
  const res = searchCreators(creators, 'ubunifu');
  assert.equal(res.length, 1);
  assert.equal(res[0].handle, 'ubunifupocket');
  assert.equal(searchCreators(creators, '   ').length, 0);
});

test('validateMobileMoneyPhone accepts valid Tanzania mobile formats and rejects invalid ones', () => {
  assert.deepEqual(validateMobileMoneyPhone('0754 123 456'), {
    valid: true,
    normalized: '+255754123456',
  });
  assert.deepEqual(validateMobileMoneyPhone('+255655987654'), {
    valid: true,
    normalized: '+255655987654',
  });
  assert.equal(validateMobileMoneyPhone('12345').valid, false);
  assert.equal(validateMobileMoneyPhone('').valid, false);
});

test('canAccessFreeProduct requires both sign-in and following creator', () => {
  assert.deepEqual(
    canAccessFreeProduct({ isSignedIn: false, isFollowingCreator: false }),
    { unlocked: false, stepsRemaining: 2 }
  );
  assert.deepEqual(
    canAccessFreeProduct({ isSignedIn: true, isFollowingCreator: false }),
    { unlocked: false, stepsRemaining: 1 }
  );
  assert.deepEqual(
    canAccessFreeProduct({ isSignedIn: true, isFollowingCreator: true }),
    { unlocked: true, stepsRemaining: 0 }
  );
});

test('validateNewListing rejects empty titles or low paid prices without silent fallbacks', () => {
  const invalid = validateNewListing({
    title: 'Hi',
    category: 'Course',
    kind: 'product',
    pricingMode: 'paid',
    priceTzsInput: '100',
    shortDescription: 'Too short',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.title);
  assert.ok(invalid.errors.priceTzsInput);
  assert.ok(invalid.errors.shortDescription);

  const valid = validateNewListing({
    title: 'Swahili UI Design Kit',
    category: 'Templates',
    kind: 'product',
    pricingMode: 'paid',
    priceTzsInput: '12,000',
    shortDescription: 'Complete Figma & Tailwind UI kit tailored for East African businesses.',
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.parsedPrice, 12000);
});

test('carousel helpers wrap slide indices cleanly and select cover-image slides', () => {
  assert.equal(getNextCarouselIndex(0, 4), 1);
  assert.equal(getNextCarouselIndex(3, 4), 0);
  assert.equal(getPrevCarouselIndex(0, 4), 3);
  assert.equal(getPrevCarouselIndex(2, 4), 1);

  const slides = selectCarouselProducts(INITIAL_PRODUCTS, 5);
  assert.ok(slides.length >= 4 && slides.length <= 5);
  assert.ok(slides.every((s) => Boolean(s.coverImage)));
});

test('paginateHomeFeed hides Explore More up to 20 items and paginates when > 20', () => {
  const eighteen = Array.from({ length: 18 }, (_, i) => i + 1);
  const res18 = paginateHomeFeed(eighteen, HOME_INITIAL_POST_LIMIT);
  assert.equal(res18.visibleItems.length, 18);
  assert.equal(res18.hasMore, false);
  assert.equal(res18.remainingCount, 0);

  const twentyFour = Array.from({ length: 24 }, (_, i) => i + 1);
  const page1 = paginateHomeFeed(twentyFour, HOME_INITIAL_POST_LIMIT);
  assert.equal(page1.visibleItems.length, 20);
  assert.equal(page1.hasMore, true);
  assert.equal(page1.remainingCount, 4);

  const page2 = paginateHomeFeed(twentyFour, HOME_INITIAL_POST_LIMIT + 20);
  assert.equal(page2.visibleItems.length, 24);
  assert.equal(page2.hasMore, false);
  assert.equal(page2.remainingCount, 0);
});

test('filterProductsByTitleOrCategory matches titles and categories in real time', () => {
  const byTitle = filterProductsByTitleOrCategory(INITIAL_PRODUCTS, 'capcut');
  assert.equal(byTitle.length, 1);
  assert.equal(byTitle[0].id, 'capcut-pro-unlocked-new');

  const byCategory = filterProductsByTitleOrCategory(INITIAL_PRODUCTS, 'Games');
  assert.ok(byCategory.length >= 2);
  assert.ok(byCategory.every((p) => p.category === 'Games' || p.title.toLowerCase().includes('games')));

  const matchedCats = matchingMarketplaceCategories('book');
  assert.deepEqual(matchedCats, ['E-books & PDFs']);

  assert.equal(filterProductsByTitleOrCategory(INITIAL_PRODUCTS, '   ').length, INITIAL_PRODUCTS.length);
});

test('Ibn rashidy replaces Vinei across creators and products', () => {
  assert.equal(CREATORS_BY_HANDLE['vinei'], undefined);
  assert.equal(CREATORS_BY_HANDLE['ibnrashidy']?.name, 'Ibn rashidy');
  assert.equal(INITIAL_CREATORS.some((c) => c.name.toLowerCase().includes('vinei')), false);
  assert.equal(INITIAL_PRODUCTS.some((p) => p.creatorHandle.toLowerCase().includes('vinei')), false);
});

test('popular slots, dynamic categories, and expanded listing types behave as expected', () => {
  assert.ok(POPULAR_RANK_OPTIONS.length >= 6);
  assert.equal(MAX_POPULAR_SLOTS, 8);
  assert.equal(
    INITIAL_PRODUCTS.filter((p) => p.trendingRank !== undefined).length >= 6,
    true
  );

  assert.ok(LISTING_KIND_OPTIONS.length >= 6);
  assert.equal(isServiceListingKind('service'), true);
  assert.equal(isServiceListingKind('consultation'), true);
  assert.equal(isServiceListingKind('course'), false);
  assert.equal(isServiceListingKind('software'), false);

  const mergedCats = mergeMarketplaceCategories(
    ['Audio Books', 'E-books & PDFs'],
    [{ category: 'Fonts & Icons' }],
    ['E-books & PDFs', 'Videos']
  );
  assert.deepEqual(mergedCats, ['Audio Books', 'E-books & PDFs', 'Videos', 'Fonts & Icons']);

  const mixed = [
    { ...INITIAL_PRODUCTS[0], id: 'k-course', kind: 'course' as const },
    { ...INITIAL_PRODUCTS[0], id: 'k-consult', kind: 'consultation' as const },
  ];
  assert.equal(
    filterProducts(mixed, CREATORS_BY_HANDLE, { kind: 'products_group' }).length,
    1
  );
  assert.equal(
    filterProducts(mixed, CREATORS_BY_HANDLE, { kind: 'services_group' }).length,
    1
  );
  assert.equal(filterProducts(mixed, CREATORS_BY_HANDLE, { kind: 'course' }).length, 1);

  const onlyThreePinned = INITIAL_PRODUCTS.slice(0, 8).map((p, idx) => ({
    ...p,
    trendingRank: idx < 3 ? ((idx + 1) as 1 | 2 | 3) : undefined,
    views: (idx + 1) * 10,
  }));
  const popular = selectPopularProducts(onlyThreePinned, 6, 8);
  assert.equal(popular.length, 6);
  assert.equal(popular[0].trendingRank, 1);
  assert.equal(popular[2].trendingRank, 3);
  assert.equal(popular[3].views, 80);
});

