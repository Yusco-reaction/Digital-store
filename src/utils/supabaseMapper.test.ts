import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_CREATORS, INITIAL_POSTS, INITIAL_PRODUCTS } from '../data/marketplaceData';
import {
  buildNestedCommentsByProduct,
  mapCreatorToDbRow,
  mapDbCarouselSlide,
  mapDbCreatorToCreator,
  mapDbOrderToOrder,
  mapDbPostToPost,
  mapDbProductToProduct,
  mapDbSiteSettings,
  mapProductToDbRow,
  prepareLegacyMigrationPlan,
} from './supabaseMapper';

test('creator and product DB row mappers round-trip cleanly with storage metadata', () => {
  const creator = INITIAL_CREATORS[0];
  const creatorRow = mapCreatorToDbRow(creator, 'approved');
  const roundCreator = mapDbCreatorToCreator(creatorRow);
  assert.equal(roundCreator.handle, creator.handle);
  assert.equal(roundCreator.name, creator.name);
  assert.equal(roundCreator.initialStatus, 'approved');

  const product = {
    ...INITIAL_PRODUCTS[1],
    deliveredContent: {
      ...INITIAL_PRODUCTS[1].deliveredContent,
      files: [
        {
          name: 'Book.pdf',
          size: '14 MB',
          format: 'PDF',
          storageBucket: 'product-files',
          storagePath: 'ustadhimaalim/sirr/book.pdf',
        },
      ],
    },
  };
  const productRow = mapProductToDbRow(product, 'active');
  const roundProduct = mapDbProductToProduct(productRow, []);
  assert.equal(roundProduct.id, product.id);
  assert.equal(roundProduct.priceTzs, 3000);
  assert.equal(
    roundProduct.deliveredContent.files[0].storagePath,
    'ustadhimaalim/sirr/book.pdf'
  );
});

test('buildNestedCommentsByProduct nests replies under parent comment IDs', () => {
  const map = buildNestedCommentsByProduct([
    {
      id: 'c1',
      product_id: 'p1',
      parent_comment_id: null,
      author: 'Amina',
      date_label: '12/07/2026',
      body: 'Hongera!',
      likes: 2,
    },
    {
      id: 'r1',
      product_id: 'p1',
      parent_comment_id: 'c1',
      author: 'Ibn rashidy',
      date_label: '12/07/2026',
      body: 'Asante sana.',
      likes: 1,
    },
  ]);

  assert.equal(map.p1.length, 1);
  assert.equal(map.p1[0].replies.length, 1);
  assert.equal(map.p1[0].replies[0].author, 'Ibn rashidy');
});

test('order, post, carousel, and site settings mappers preserve fields and defaults', () => {
  const order = mapDbOrderToOrder({
    id: 'ord-1',
    receipt_code: 'DS-123456',
    product_id: 'p1',
    product_title: 'Guide',
    creator_handle: 'ibnrashidy',
    buyer_phone: '+255712345678',
    provider: 'M-Pesa',
    gross_tzs: 10000,
    fee_tzs: 1000,
    net_payout_tzs: 9000,
    payout_status: 'pending',
    created_at: '2026-12-07T08:15:00Z',
  });
  assert.equal(order.createdAt, '2026-12-07 08:15');
  assert.equal(order.netPayoutTzs, 9000);

  const post = mapDbPostToPost({
    id: INITIAL_POSTS[0].id,
    title: INITIAL_POSTS[0].title,
    category: INITIAL_POSTS[0].category,
    author_handle: INITIAL_POSTS[0].authorHandle,
    author_name: INITIAL_POSTS[0].authorName,
    excerpt: INITIAL_POSTS[0].excerpt,
    body: INITIAL_POSTS[0].body,
    status: INITIAL_POSTS[0].status,
    pinned: true,
    published_at: INITIAL_POSTS[0].publishedAt,
  });
  assert.equal(post.pinned, true);

  const slide = mapDbCarouselSlide({
    id: 's1',
    title: 'Featured Deal',
    image_url: '/img.jpg',
    active: true,
  });
  assert.equal(slide.imageUrl, '/img.jpg');

  const settings = mapDbSiteSettings(null);
  assert.equal(settings.adminSettings.platformFeePercent, 10);
  assert.ok(settings.siteContent.footerLinks.length > 0);
});

test('prepareLegacyMigrationPlan deduplicates records and validates JSON input', () => {
  assert.equal(
    prepareLegacyMigrationPlan('not json', {
      creatorHandles: [],
      productIds: [],
      postIds: [],
      requestIds: [],
      messageIds: [],
      slideIds: [],
    }).valid,
    false
  );

  const payload = JSON.stringify({
    customCreators: [INITIAL_CREATORS[0], { ...INITIAL_CREATORS[0], handle: 'newcreator' }],
    customProducts: [INITIAL_PRODUCTS[0], { ...INITIAL_PRODUCTS[0], id: 'new-prod-1' }],
    customPosts: [INITIAL_POSTS[0]],
    creatorRequests: [],
    directMessages: [],
    carouselSlides: [],
  });

  const plan = prepareLegacyMigrationPlan(payload, {
    creatorHandles: [INITIAL_CREATORS[0].handle],
    productIds: [INITIAL_PRODUCTS[0].id],
    postIds: [],
    requestIds: [],
    messageIds: [],
    slideIds: [],
  });

  assert.equal(plan.valid, true);
  assert.equal(plan.creatorsToImport.length, 1);
  assert.equal(plan.creatorsToImport[0].creator.handle, 'newcreator');
  assert.equal(plan.productsToImport.length, 1);
  assert.equal(plan.productsToImport[0].product.id, 'new-prod-1');
  assert.equal(plan.postsToImport.length, 1);
  assert.equal(plan.skippedDuplicates, 2);
});
