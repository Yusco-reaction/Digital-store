import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_DISPLAY_NAME,
  buildDefaultCarouselSlides,
  calculatePlatformFee,
  computeAdminMetrics,
  computeProviderBreakdown,
  computeSellerBusinessMetrics,
  DEFAULT_ADMIN_SETTINGS,
  extractFileFormat,
  filterAdminListings,
  filterAdminOrders,
  filterAdminPosts,
  filterAdminSellers,
  filterCreatorRequests,
  formatFileSize,
  getDeliverySummaryLabel,
  isValidExternalUrl,
  mergePostsWithOverrides,
  mergeProductsWithOverrides,
  moveCarouselSlide,
  normalizeAdminSettings,
  PRIMARY_ADMIN_EMAIL,
  validateAdminPasswordChange,
  validateAdminPostForm,
  validateAdminProductForm,
  validateAdminProfileSettings,
  validateAdminSellerForm,
  validateAdminSignInInput,
  validateCarouselSlideForm,
  validateDeliveryConfig,
} from './admin';
import {
  CREATORS_BY_HANDLE,
  INITIAL_CREATOR_REQUESTS,
  INITIAL_CREATORS,
  INITIAL_ORDERS,
  INITIAL_POSTS,
  INITIAL_PRODUCTS,
} from '../data/marketplaceData';

test('validateAdminSignInInput validates email and password format without hardcoded credentials', () => {
  assert.equal(ADMIN_DISPLAY_NAME, 'Ibn rashidy');
  assert.equal(PRIMARY_ADMIN_EMAIL, 'yuscoreaction4@gmail.com');
  assert.equal(validateAdminSignInInput(PRIMARY_ADMIN_EMAIL, 'StrongPass123').valid, true);
  assert.equal(validateAdminSignInInput('invalid-email', 'StrongPass123').valid, false);
  assert.equal(validateAdminSignInInput(PRIMARY_ADMIN_EMAIL, '123').valid, false);
});

test('calculatePlatformFee splits gross TZS into 10% platform fee and 90% creator payout', () => {
  assert.deepEqual(calculatePlatformFee(15000), {
    feeTzs: 1500,
    netPayoutTzs: 13500,
  });
  assert.deepEqual(calculatePlatformFee(0), {
    feeTzs: 0,
    netPayoutTzs: 0,
  });
});

test('computeAdminMetrics aggregates non-refunded volume, active/pending listings, and sellers', () => {
  const metrics = computeAdminMetrics({
    products: INITIAL_PRODUCTS,
    creators: INITIAL_CREATORS,
    orders: INITIAL_ORDERS,
    posts: INITIAL_POSTS,
    productStatuses: {},
    sellerStatuses: {},
  });

  assert.ok(metrics.grossVolumeTzs > 0);
  assert.ok(metrics.platformRevenueTzs > 0);
  assert.ok(metrics.pendingPayoutTzs > 0);
  assert.ok(metrics.activeListingsCount >= 10);
  assert.equal(metrics.pendingListingsCount, 1);
  assert.equal(metrics.pendingSellersCount, 2);
  assert.ok(metrics.publishedPostsCount >= 1);
});

test('mergeProductsWithOverrides edits existing products, adds new ones, and removes deleted ones', () => {
  const baseFirst = INITIAL_PRODUCTS[0];
  const editedFirst = { ...baseFirst, title: 'Updated Turnitin Check Pro', priceTzs: 12000 };
  const addedProduct = { ...baseFirst, id: 'custom-new-1', title: 'New Custom Bundle' };

  const merged = mergeProductsWithOverrides({
    baseProducts: INITIAL_PRODUCTS,
    customProducts: [addedProduct],
    productOverrides: { [baseFirst.id]: editedFirst },
    deletedProductIds: [INITIAL_PRODUCTS[1].id],
    commentsByProduct: {},
  });

  assert.equal(merged[0].id, 'custom-new-1');
  assert.equal(merged.find((p) => p.id === baseFirst.id)?.title, 'Updated Turnitin Check Pro');
  assert.equal(merged.find((p) => p.id === INITIAL_PRODUCTS[1].id), undefined);
});

test('mergePostsWithOverrides prioritizes pinned posts and removes deleted posts', () => {
  const firstPost = INITIAL_POSTS[0];
  const edited = { ...firstPost, title: 'Edited Announcement', pinned: true };
  const merged = mergePostsWithOverrides({
    basePosts: INITIAL_POSTS,
    customPosts: [],
    postOverrides: { [firstPost.id]: edited },
    deletedPostIds: [INITIAL_POSTS[1].id],
  });

  assert.equal(merged[0].title, 'Edited Announcement');
  assert.equal(merged.find((p) => p.id === INITIAL_POSTS[1].id), undefined);
});

test('filterAdminListings filters by override status and search query', () => {
  const firstId = INITIAL_PRODUCTS[0].id;
  const hiddenOnly = filterAdminListings(
    INITIAL_PRODUCTS,
    { [firstId]: 'hidden' },
    CREATORS_BY_HANDLE,
    { status: 'hidden' }
  );
  assert.equal(hiddenOnly.length, 1);
  assert.equal(hiddenOnly[0].id, firstId);
});

test('filterAdminPosts filters posts by status and query', () => {
  const published = filterAdminPosts(INITIAL_POSTS, { status: 'published' });
  assert.ok(published.every((p) => p.status === 'published'));
});

test('filterAdminSellers filters pending seller applicants', () => {
  const pending = filterAdminSellers(INITIAL_CREATORS, {}, { status: 'pending' });
  assert.equal(pending.length, 2);
});

test('filterAdminOrders filters by mobile money provider (including Halotel) and payout status', () => {
  const mpesaPending = filterAdminOrders(INITIAL_ORDERS, {
    provider: 'M-Pesa',
    payoutStatus: 'pending',
  });
  assert.ok(mpesaPending.every((o) => o.provider === 'M-Pesa' && o.payoutStatus === 'pending'));

  const halotelOrders = filterAdminOrders(INITIAL_ORDERS, {
    provider: 'Halotel',
  });
  assert.ok(halotelOrders.length >= 1);
  assert.ok(halotelOrders.every((o) => o.provider === 'Halotel'));
});

test('computeProviderBreakdown returns all 4 Tanzania mobile money networks with totals', () => {
  const breakdown = computeProviderBreakdown(INITIAL_ORDERS);
  assert.deepEqual(
    breakdown.map((b) => b.provider),
    ['M-Pesa', 'Airtel Money', 'Mixx by Yas', 'Halotel']
  );
  const halotel = breakdown.find((b) => b.provider === 'Halotel');
  assert.ok(halotel && halotel.count >= 1 && halotel.volumeTzs > 0);
});

test('carousel slide builder, validator, and reorder helpers behave cleanly', () => {
  const slides = buildDefaultCarouselSlides(INITIAL_PRODUCTS, CREATORS_BY_HANDLE, 5);
  assert.ok(slides.length >= 4 && slides.length <= 5);
  assert.ok(slides.every((s) => s.active && Boolean(s.imageUrl)));

  const reordered = moveCarouselSlide(slides, slides[1].id, 'up');
  assert.equal(reordered[0].id, slides[1].id);
  assert.equal(reordered[1].id, slides[0].id);

  assert.equal(validateCarouselSlideForm({ title: 'Hi', imageUrl: '' }).valid, false);
  assert.equal(
    validateCarouselSlideForm({
      title: 'Ibnstore Featured Deal',
      imageUrl: 'data:image/png;base64,AAA',
    }).valid,
    true
  );
});

test('validateAdminProductForm and validateAdminPostForm enforce required fields', () => {
  const badProduct = validateAdminProductForm({
    title: 'Hi',
    creatorHandle: '',
    category: 'E-books & PDFs',
    kind: 'product',
    pricingMode: 'paid',
    priceTzsInput: '100',
    shortDescription: 'short',
    fullDescription: 'short',
  });
  assert.equal(badProduct.valid, false);
  assert.ok(badProduct.errors.title);
  assert.ok(badProduct.errors.priceTzsInput);

  const badPost = validateAdminPostForm({
    title: 'No',
    excerpt: 'Too',
    body: 'Too short',
  });
  assert.equal(badPost.valid, false);
  assert.ok(badPost.errors.title);
  assert.ok(badPost.errors.body);

  const missingCatProduct = validateAdminProductForm({
    title: 'Audio Course Bundle',
    creatorHandle: 'ibnrashidy',
    category: '   ',
    kind: 'software',
    pricingMode: 'paid',
    priceTzsInput: '5000',
    shortDescription: 'Complete audio course and software utility bundle.',
    fullDescription: 'Complete audio course and software utility bundle.',
  });
  assert.equal(missingCatProduct.valid, false);

  const customCatSoftware = validateAdminProductForm({
    title: 'Swahili POS Desktop App',
    creatorHandle: 'ibnrashidy',
    category: 'Business Software',
    kind: 'software',
    pricingMode: 'paid',
    priceTzsInput: '25000',
    shortDescription: 'Offline-ready retail POS package for Tanzanian shops.',
    fullDescription: 'Offline-ready retail POS package for Tanzanian shops.',
  });
  assert.equal(customCatSoftware.valid, true);
  assert.equal(customCatSoftware.parsedPrice, 25000);
});

test('delivery helpers format file metadata, validate external URLs, and validate file/link modes', () => {
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2 KB');
  assert.equal(formatFileSize(2 * 1024 * 1024), '2.0 MB');
  assert.equal(extractFileFormat('course-pack.zip'), 'ZIP');
  assert.equal(extractFileFormat('noextension'), 'FILE');

  assert.equal(isValidExternalUrl('https://drive.google.com/file/d/abc'), true);
  assert.equal(isValidExternalUrl('ftp://invalid.example.com'), false);
  assert.equal(isValidExternalUrl('not-a-url'), false);

  const badLink = validateDeliveryConfig({
    deliveryType: 'link',
    externalUrl: 'bad-link',
    files: [],
  });
  assert.equal(badLink.valid, false);
  assert.ok(badLink.errors.externalUrl);

  const goodBoth = validateDeliveryConfig({
    deliveryType: 'both',
    externalUrl: 'https://ibnstore.store/files/guide',
    files: [{ name: 'guide.pdf', size: '2.0 MB', format: 'PDF', dataUrl: 'data:application/pdf;base64,AAA' }],
  });
  assert.equal(goodBoth.valid, true);

  assert.equal(
    getDeliverySummaryLabel({
      headline: 'Ready',
      summary: 'Access',
      deliveryType: 'both',
      externalUrl: 'https://example.com',
      files: [{ name: 'guide.pdf', size: '2.0 MB', format: 'PDF' }],
    }),
    'File + Link'
  );
  assert.equal(
    getDeliverySummaryLabel({
      headline: 'Ready',
      summary: 'Access',
      deliveryType: 'link',
      externalUrl: 'https://example.com',
      files: [],
    }),
    'External Link'
  );
});

test('admin settings normalization, profile validation, and password change validation work cleanly', () => {
  const normalized = normalizeAdminSettings({
    displayName: 'Ibn Rashidy Pro',
    email: 'PRO@IBNSTORE.STORE',
    platformFeePercent: 50,
    defaultAdminTab: 'settings',
  });
  assert.equal(normalized.displayName, 'Ibn Rashidy Pro');
  assert.equal(normalized.email, 'pro@ibnstore.store');
  assert.equal(normalized.platformFeePercent, 35);
  assert.equal(normalized.defaultAdminTab, 'settings');
  assert.equal(normalized.roleLabel, DEFAULT_ADMIN_SETTINGS.roleLabel);

  const badProfile = validateAdminProfileSettings({
    displayName: 'A',
    email: 'invalid-email',
    roleLabel: 'X',
    platformFeePercent: 40,
  });
  assert.equal(badProfile.valid, false);
  assert.ok(badProfile.errors.displayName);
  assert.ok(badProfile.errors.email);
  assert.ok(badProfile.errors.roleLabel);
  assert.ok(badProfile.errors.platformFeePercent);

  const badPassword = validateAdminPasswordChange({
    currentPasscode: '12',
    newPasscode: '123',
    confirmPasscode: '456',
  });
  assert.equal(badPassword.valid, false);
  assert.ok(badPassword.errors.currentPasscode);
  assert.ok(badPassword.errors.newPasscode);
  assert.ok(badPassword.errors.confirmPasscode);

  const samePassword = validateAdminPasswordChange({
    currentPasscode: 'Salama#2026',
    newPasscode: 'Salama#2026',
    confirmPasscode: 'Salama#2026',
  });
  assert.equal(samePassword.valid, false);
  assert.ok(samePassword.errors.newPasscode);

  const goodPassword = validateAdminPasswordChange({
    currentPasscode: 'OldSecret#2025',
    newPasscode: 'Salama#2026',
    confirmPasscode: 'Salama#2026',
  });
  assert.equal(goodPassword.valid, true);
});

test('filterCreatorRequests, computeSellerBusinessMetrics, and validateAdminSellerForm work accurately', () => {
  const pendingReqs = filterCreatorRequests(INITIAL_CREATOR_REQUESTS, { status: 'pending' });
  assert.equal(pendingReqs.length, 2);

  const searchReqs = filterCreatorRequests(INITIAL_CREATOR_REQUESTS, { query: 'Zara' });
  assert.equal(searchReqs.length, 1);
  assert.equal(searchReqs[0].handle, 'zaradesigns');

  const ibnMetrics = computeSellerBusinessMetrics(
    'ibnrashidy',
    INITIAL_PRODUCTS,
    INITIAL_ORDERS,
    {},
    10
  );
  assert.ok(ibnMetrics.totalListings >= 1);
  assert.ok(ibnMetrics.grossRevenueTzs > 0);
  assert.equal(ibnMetrics.grossRevenueTzs, ibnMetrics.platformFeeTzs + ibnMetrics.netEarningsTzs);

  const dupHandle = validateAdminSellerForm({
    name: 'Another Seller',
    handle: 'ibnrashidy',
    mode: 'create',
    existingHandles: ['ibnrashidy'],
  });
  assert.equal(dupHandle.valid, false);
  assert.ok(dupHandle.error);

  const badEmail = validateAdminSellerForm({
    name: 'Soko Bora',
    handle: 'sokobora',
    email: 'invalid-email',
    mode: 'create',
    existingHandles: ['ibnrashidy'],
  });
  assert.equal(badEmail.valid, false);

  const goodSeller = validateAdminSellerForm({
    name: 'Soko Bora Studio',
    handle: 'Soko_Bora!',
    email: 'team@sokobora.tz',
    mode: 'create',
    existingHandles: ['ibnrashidy'],
  });
  assert.equal(goodSeller.valid, true);
  assert.equal(goodSeller.cleanHandle, 'sokobora');
});


