import { supabase } from '../lib/supabase';
import type {
  AdminOrder,
  AdminSettingsConfig,
  CarouselSlide,
  Creator,
  CreatorRequest,
  DirectMessage,
  ListingStatus,
  MarketplacePost,
  MobileMoneyProvider,
  PayoutStatus,
  PopularRank,
  Product,
  SellerStatus,
  SiteContentConfig,
  UserSession,
} from '../types/marketplace';
import { formatSupabaseErrorMessage } from '../utils/supabaseEnv';
import { escapeLikePattern, generateSecureId } from '../utils/security';
import {
  buildNestedCommentsByProduct,
  mapCarouselSlideToDbRow,
  mapCreatorToDbRow,
  mapDbCarouselSlide,
  mapDbCreatorRequest,
  mapDbCreatorToCreator,
  mapDbDirectMessage,
  mapDbOrderToOrder,
  mapDbPostToPost,
  mapDbProductToProduct,
  mapDbProfileToUserSession,
  mapDbSiteSettings,
  mapPostToDbRow,
  mapProductToDbRow,
  type DbCarouselSlideRow,
  type DbCommentRow,
  type DbCreatorRequestRow,
  type DbCreatorRow,
  type DbDirectMessageRow,
  type DbOrderRow,
  type DbPostRow,
  type DbProductRow,
  type DbProfileRow,
  type DbSiteSettingsRow,
} from '../utils/supabaseMapper';

export interface MarketplacePublicSnapshot {
  creators: Creator[];
  products: Product[];
  posts: MarketplacePost[];
  categories: string[];
  carouselSlides: CarouselSlide[];
  siteContent: SiteContentConfig;
  adminSettings: AdminSettingsConfig;
  schemaMissing?: boolean;
  syncError?: string;
}

export interface UserPrivateSnapshot {
  profile: UserSession | null;
  unlockedIds: string[];
  savedIds: string[];
  followedHandles: string[];
  creatorRequests: CreatorRequest[];
  directMessages: DirectMessage[];
  orders: AdminOrder[];
}

export interface AdminSnapshot {
  orders: AdminOrder[];
  creatorRequests: CreatorRequest[];
  directMessages: DirectMessage[];
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'file';
}

export function isSchemaNotReadyError(
  error: { code?: string; message?: string } | null | undefined
): boolean {
  if (!error) return false;
  const code = String(error.code ?? '').toUpperCase();
  const msg = String(error.message ?? '').toLowerCase();
  return (
    code === 'PGRST205' ||
    code === 'PGRST202' ||
    code === '42P01' ||
    code === '42883' ||
    msg.includes('schema cache') ||
    (msg.includes('relation') && msg.includes('does not exist'))
  );
}

export async function checkIsCurrentUserAdmin(): Promise<{
  isAdmin: boolean;
  displayName?: string;
  roleLabel?: string;
  schemaMissing?: boolean;
}> {
  if (!supabase) return { isAdmin: false };
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { isAdmin: false };

  const { data: isAdminRpc, error: rpcError } = await supabase.rpc('is_admin');
  if (rpcError) {
    return {
      isAdmin: false,
      schemaMissing: isSchemaNotReadyError(rpcError),
    };
  }
  if (!isAdminRpc) {
    return { isAdmin: false };
  }

  const { data: roleRow } = await supabase
    .from('admin_roles')
    .select('display_name, role_label, is_active')
    .eq('user_id', userData.user.id)
    .maybeSingle();

  if (roleRow && roleRow.is_active === false) {
    return { isAdmin: false };
  }

  return {
    isAdmin: true,
    displayName: typeof roleRow?.display_name === 'string' ? roleRow.display_name : undefined,
    roleLabel: typeof roleRow?.role_label === 'string' ? roleRow.role_label : undefined,
  };
}

export async function fetchMarketplacePublicSnapshot(): Promise<MarketplacePublicSnapshot | null> {
  if (!supabase) return null;

  const [
    creatorsRes,
    productsRes,
    commentsRes,
    postsRes,
    slidesRes,
    settingsRes,
    categoriesRes,
  ] = await Promise.all([
    supabase.from('creators').select('*').order('created_at', { ascending: true }),
    supabase.from('products').select('*').order('created_at', { ascending: false }),
    supabase.from('product_comments').select('*').order('created_at', { ascending: false }),
    supabase
      .from('posts')
      .select('*')
      .order('pinned', { ascending: false })
      .order('published_at', { ascending: false }),
    supabase.from('carousel_slides').select('*').order('sort_order', { ascending: true }),
    supabase.rpc('get_public_site_settings'),
    supabase
      .from('categories')
      .select('name, sort_order')
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true }),
  ]);

  let resolvedSettingsRow: DbSiteSettingsRow | null = null;
  let resolvedSettingsError = settingsRes.error;
  if (settingsRes.error && isSchemaNotReadyError(settingsRes.error)) {
    const fallbackSettings = await supabase
      .from('site_settings')
      .select('*')
      .eq('id', 'default')
      .maybeSingle();
    resolvedSettingsRow = (fallbackSettings.data as DbSiteSettingsRow | null) ?? null;
    resolvedSettingsError = fallbackSettings.error;
  } else if (settingsRes.data && typeof settingsRes.data === 'object') {
    const payload = settingsRes.data as Record<string, unknown>;
    if (payload.id) {
      resolvedSettingsRow = payload as unknown as DbSiteSettingsRow;
    }
  }

  const firstError =
    creatorsRes.error ||
    productsRes.error ||
    commentsRes.error ||
    postsRes.error ||
    slidesRes.error ||
    resolvedSettingsError;

  if (firstError) {
    const { siteContent, adminSettings } = mapDbSiteSettings(null);
    return {
      creators: [],
      products: [],
      posts: [],
      categories: [],
      carouselSlides: [],
      siteContent,
      adminSettings,
      schemaMissing: isSchemaNotReadyError(firstError),
      syncError: formatSupabaseErrorMessage(firstError),
    };
  }

  const commentsByProduct = buildNestedCommentsByProduct(
    (commentsRes.data ?? []) as DbCommentRow[]
  );
  const creators = ((creatorsRes.data ?? []) as DbCreatorRow[]).map(mapDbCreatorToCreator);
  const products = ((productsRes.data ?? []) as DbProductRow[]).map((row) =>
    mapDbProductToProduct(row, commentsByProduct[row.id] ?? [])
  );
  const posts = ((postsRes.data ?? []) as DbPostRow[]).map(mapDbPostToPost);
  const categories = ((categoriesRes.data ?? []) as Array<{ name?: string | null }>)
    .map((row) => (typeof row.name === 'string' ? row.name.trim() : ''))
    .filter((name) => name.length > 0);
  const carouselSlides = ((slidesRes.data ?? []) as DbCarouselSlideRow[]).map(mapDbCarouselSlide);
  const { siteContent, adminSettings } = mapDbSiteSettings(resolvedSettingsRow);

  return {
    creators,
    products,
    posts,
    categories,
    carouselSlides,
    siteContent,
    adminSettings,
    schemaMissing: false,
  };
}

export async function fetchAuthenticatedUserData(
  userId: string
): Promise<UserPrivateSnapshot | null> {
  if (!supabase) return null;

  const [
    profileRes,
    downloadsRes,
    wishlistsRes,
    followsRes,
    requestsRes,
    messagesRes,
    ordersRes,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('downloads').select('product_id').eq('user_id', userId),
    supabase.from('wishlists').select('product_id').eq('user_id', userId),
    supabase.from('creator_follows').select('creator_handle').eq('user_id', userId),
    supabase.from('creator_requests').select('*').order('created_at', { ascending: false }),
    supabase.from('direct_messages').select('*').order('created_at', { ascending: true }),
    supabase.from('orders').select('*').order('created_at', { ascending: false }),
  ]);

  return {
    profile: profileRes.data
      ? mapDbProfileToUserSession(profileRes.data as DbProfileRow)
      : null,
    unlockedIds: (downloadsRes.data ?? []).map((r) => String(r.product_id)),
    savedIds: (wishlistsRes.data ?? []).map((r) => String(r.product_id)),
    followedHandles: (followsRes.data ?? []).map((r) => String(r.creator_handle)),
    creatorRequests: ((requestsRes.data ?? []) as DbCreatorRequestRow[]).map(mapDbCreatorRequest),
    directMessages: ((messagesRes.data ?? []) as DbDirectMessageRow[]).map(mapDbDirectMessage),
    orders: ((ordersRes.data ?? []) as DbOrderRow[]).map(mapDbOrderToOrder),
  };
}

export async function fetchAdminSnapshot(): Promise<AdminSnapshot | null> {
  if (!supabase) return null;

  const [ordersRes, requestsRes, messagesRes] = await Promise.all([
    supabase.from('orders').select('*').order('created_at', { ascending: false }),
    supabase.from('creator_requests').select('*').order('created_at', { ascending: false }),
    supabase.from('direct_messages').select('*').order('created_at', { ascending: true }),
  ]);

  return {
    orders: ((ordersRes.data ?? []) as DbOrderRow[]).map(mapDbOrderToOrder),
    creatorRequests: ((requestsRes.data ?? []) as DbCreatorRequestRow[]).map(mapDbCreatorRequest),
    directMessages: ((messagesRes.data ?? []) as DbDirectMessageRow[]).map(mapDbDirectMessage),
  };
}

export async function upsertProfileRow(
  userId: string,
  updates: {
    name?: string;
    phone?: string;
    bio?: string;
    avatar_url?: string;
    preferred_network?: MobileMoneyProvider;
    notify_orders?: boolean;
    notify_admin_replies?: boolean;
    password_updated_at?: string;
  }
) {
  if (!supabase) return;
  const { error } = await supabase.from('profiles').update(updates).eq('id', userId);
  if (error) throw error;
}

export async function upsertProductRow(product: Product, status?: ListingStatus) {
  if (!supabase) return;
  const row = mapProductToDbRow(product, status);
  const { error } = await supabase.from('products').upsert(row, { onConflict: 'id' });
  if (error) throw error;
}

export async function updateProductStatusRow(productId: string, status: ListingStatus) {
  if (!supabase) return;
  const { error } = await supabase.from('products').update({ status }).eq('id', productId);
  if (error) throw error;
}

export async function updateProductTrendingRankRow(
  productId: string,
  trendingRank: PopularRank | undefined
) {
  if (!supabase) return;
  if (trendingRank) {
    await supabase
      .from('products')
      .update({ trending_rank: null })
      .eq('trending_rank', trendingRank)
      .neq('id', productId);
  }
  const { error } = await supabase
    .from('products')
    .update({ trending_rank: trendingRank ?? null })
    .eq('id', productId);
  if (error) throw error;
}

export async function insertCategoryRow(params: {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
}) {
  if (!supabase) return;
  const { error } = await supabase.from('categories').upsert(
    {
      id: params.id,
      name: params.name,
      slug: params.slug,
      sort_order: params.sortOrder,
    },
    { onConflict: 'slug' }
  );
  if (error) throw error;
}

export async function deleteCategoryRow(name: string) {
  if (!supabase) return;
  const { error } = await supabase.from('categories').delete().eq('name', name);
  if (error) throw error;
}

export async function deleteProductRow(productId: string) {
  if (!supabase) return;
  const { error } = await supabase.from('products').delete().eq('id', productId);
  if (error) throw error;
}

export async function upsertPostRow(post: MarketplacePost) {
  if (!supabase) return;
  const row = mapPostToDbRow(post);
  const { error } = await supabase.from('posts').upsert(row, { onConflict: 'id' });
  if (error) throw error;
}

export async function deletePostRow(postId: string) {
  if (!supabase) return;
  const { error } = await supabase.from('posts').delete().eq('id', postId);
  if (error) throw error;
}

export async function insertCommentRow(params: {
  id: string;
  productId: string;
  userId?: string | null;
  parentCommentId?: string | null;
  author: string;
  dateLabel: string;
  body: string;
}) {
  if (!supabase) return;
  const { error } = await supabase.from('product_comments').insert({
    id: params.id,
    product_id: params.productId,
    user_id: params.userId ?? null,
    parent_comment_id: params.parentCommentId ?? null,
    author: params.author,
    date_label: params.dateLabel,
    body: params.body,
    likes: 0,
  });
  if (error) throw error;
}

export async function updateCommentRow(params: {
  commentId: string;
  author: string;
  body: string;
  likes: number;
}) {
  if (!supabase) return;
  const { error } = await supabase
    .from('product_comments')
    .update({
      author: params.author,
      body: params.body,
      likes: Math.max(0, Math.round(params.likes)),
    })
    .eq('id', params.commentId);
  if (error) throw error;
}

export async function deleteCommentRow(commentId: string) {
  if (!supabase) return;
  const { error } = await supabase.from('product_comments').delete().eq('id', commentId);
  if (error) throw error;
}

export async function toggleCommentLikeRpc(commentId: string) {
  if (!supabase) return;
  const { error } = await supabase.rpc('toggle_comment_like', {
    p_comment_id: commentId,
  });
  if (error) throw error;
}

export async function incrementProductViewsRpc(productId: string) {
  if (!supabase) return;
  await supabase.rpc('increment_product_views', { p_product_id: productId });
}

export async function upsertCreatorRow(
  creator: Creator,
  status?: SellerStatus,
  userId?: string | null
) {
  if (!supabase) return;
  const row = mapCreatorToDbRow(creator, status, userId);
  const { error } = await supabase.from('creators').upsert(row, { onConflict: 'handle' });
  if (error) throw error;
}

export async function updateCreatorStatusRow(handle: string, status: SellerStatus) {
  if (!supabase) return;
  const { error } = await supabase
    .from('creators')
    .update({ status, verified: status === 'approved' })
    .eq('handle', handle);
  if (error) throw error;
}

export async function deleteCreatorRow(handle: string) {
  if (!supabase) return;
  const { error } = await supabase.from('creators').delete().eq('handle', handle);
  if (error) throw error;
}

export async function toggleWishlistRow(
  userId: string,
  productId: string,
  shouldSave: boolean
) {
  if (!supabase) return;
  if (shouldSave) {
    const { error } = await supabase
      .from('wishlists')
      .upsert({ user_id: userId, product_id: productId }, { onConflict: 'user_id,product_id' });
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('wishlists')
      .delete()
      .eq('user_id', userId)
      .eq('product_id', productId);
    if (error) throw error;
  }
}

export async function toggleFollowCreatorRpc(handle: string): Promise<boolean | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('toggle_follow_creator_rpc', {
    p_creator_handle: handle,
  });
  if (error) throw error;
  return Boolean(data);
}

export async function unlockFreeProductRpc(productId: string) {
  if (!supabase) return;
  const { error } = await supabase.rpc('unlock_free_product', {
    p_product_id: productId,
  });
  if (error) throw error;
}

export async function createCheckoutOrderRpc(params: {
  productId: string;
  provider: MobileMoneyProvider;
  buyerPhone: string;
}): Promise<AdminOrder | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('create_checkout_order', {
    p_product_id: params.productId,
    p_provider: params.provider,
    p_buyer_phone: params.buyerPhone,
  });
  if (error) throw error;
  return data as AdminOrder;
}

export async function adminUpdateOrderPayoutRpc(orderId: string, status: PayoutStatus) {
  if (!supabase) return;
  const { error } = await supabase.rpc('admin_update_order_payout', {
    p_order_id: orderId,
    p_status: status,
  });
  if (error) throw error;
}

export async function submitCreatorRequestRow(request: CreatorRequest) {
  if (!supabase) return;
  const { error } = await supabase.from('creator_requests').insert({
    id: request.id,
    user_id: request.userId,
    user_email: request.userEmail,
    user_name: request.userName,
    handle: request.handle,
    tagline: request.tagline,
    reason: request.reason,
    status: 'pending',
    created_at: request.createdAt,
  });
  if (error) throw error;
}

export async function reviewCreatorRequestRpc(
  requestId: string,
  decision: 'approved' | 'rejected'
) {
  if (!supabase) return;
  const { error } = await supabase.rpc('review_creator_request', {
    p_request_id: requestId,
    p_decision: decision,
  });
  if (error) throw error;
}

export async function deleteCreatorRequestRow(requestId: string) {
  if (!supabase) return;
  const { error } = await supabase.from('creator_requests').delete().eq('id', requestId);
  if (error) throw error;
}

export async function insertDirectMessageRow(msg: DirectMessage & { userId?: string | null }) {
  if (!supabase) return;
  const { error } = await supabase.from('direct_messages').insert({
    id: msg.id,
    user_id: msg.userId ?? null,
    user_email: msg.userEmail,
    user_name: msg.userName,
    sender: msg.sender,
    body: msg.body,
    read_by_admin: Boolean(msg.readByAdmin),
    read_by_user: Boolean(msg.readByUser),
    created_at: msg.createdAt,
  });
  if (error) throw error;
}

export async function markThreadReadRows(userEmail: string, reader: 'user' | 'admin') {
  if (!supabase) return;
  const { error: rpcError } = await supabase.rpc('mark_direct_message_thread_read', {
    p_user_email: userEmail,
    p_reader: reader,
  });
  if (!rpcError) return;
  if (!isSchemaNotReadyError(rpcError)) {
    throw rpcError;
  }
  const column = reader === 'admin' ? 'read_by_admin' : 'read_by_user';
  const { error } = await supabase
    .from('direct_messages')
    .update({ [column]: true })
    .ilike('user_email', escapeLikePattern(userEmail));
  if (error) throw error;
}

export async function replaceCarouselSlidesRows(slides: CarouselSlide[]) {
  if (!supabase) return;
  const rows = slides.map((s, idx) => mapCarouselSlideToDbRow(s, idx));
  const { error: delError } = await supabase
    .from('carousel_slides')
    .delete()
    .neq('id', '__never__');
  if (delError) throw delError;
  if (rows.length > 0) {
    const { error: insError } = await supabase.from('carousel_slides').insert(rows);
    if (insError) throw insError;
  }
}

export async function saveSiteSettingsRow(params: {
  siteContent?: SiteContentConfig;
  adminConfig?: AdminSettingsConfig;
}) {
  if (!supabase) return;
  const updatePayload: Record<string, unknown> = { id: 'default' };
  if (params.siteContent) updatePayload.site_content = params.siteContent;
  if (params.adminConfig) updatePayload.admin_config = params.adminConfig;

  const { error } = await supabase
    .from('site_settings')
    .upsert(updatePayload, { onConflict: 'id' });
  if (error) throw error;
}

export async function uploadCoverImage(file: File, prefix = 'covers'): Promise<string | null> {
  if (!supabase) return null;
  const path = `${sanitizeFilename(prefix)}/${generateSecureId('cov')}-${sanitizeFilename(file.name)}`;
  const { error } = await supabase.storage
    .from('product-covers')
    .upload(path, file, { upsert: true, contentType: file.type || undefined });
  if (error) throw error;
  const { data } = supabase.storage.from('product-covers').getPublicUrl(path);
  return data.publicUrl;
}

export async function uploadUserAvatar(file: File, userId: string): Promise<string | null> {
  if (!supabase) return null;
  const path = `${userId}/${generateSecureId('av')}-${sanitizeFilename(file.name)}`;
  const { error } = await supabase.storage
    .from('user-avatars')
    .upload(path, file, { upsert: true, contentType: file.type || undefined });
  if (error) throw error;
  const { data } = supabase.storage.from('user-avatars').getPublicUrl(path);
  return data.publicUrl;
}

export async function uploadProductFile(
  file: File,
  creatorHandle: string,
  productId: string
): Promise<{ storageBucket: string; storagePath: string } | null> {
  if (!supabase) return null;
  const safeHandle = sanitizeFilename(creatorHandle || 'admin');
  const safeProd = sanitizeFilename(productId || 'listing');
  const storagePath = `${safeHandle}/${safeProd}/${generateSecureId('file')}-${sanitizeFilename(file.name)}`;
  const { error } = await supabase.storage
    .from('product-files')
    .upload(storagePath, file, { upsert: true, contentType: file.type || undefined });
  if (error) throw error;
  return {
    storageBucket: 'product-files',
    storagePath,
  };
}

export interface AdminMfaStatus {
  enabled: boolean;
  requiresVerification: boolean;
  factorId?: string;
  currentLevel?: string;
  nextLevel?: string;
}

export async function getAdminMfaStatus(): Promise<AdminMfaStatus> {
  if (!supabase) {
    return { enabled: false, requiresVerification: false };
  }
  const [{ data: factorsData }, { data: aalData }] = await Promise.all([
    supabase.auth.mfa.listFactors(),
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
  ]);
  const verifiedTotp = (factorsData?.totp ?? []).find((f) => f.status === 'verified');
  const currentLevel = aalData?.currentLevel ?? undefined;
  const nextLevel = aalData?.nextLevel ?? undefined;
  const requiresVerification = Boolean(
    verifiedTotp && nextLevel === 'aal2' && currentLevel !== 'aal2'
  );
  return {
    enabled: Boolean(verifiedTotp),
    requiresVerification,
    factorId: verifiedTotp?.id,
    currentLevel,
    nextLevel,
  };
}

export async function enrollAdminTotpFactor(friendlyName = 'Ibnstore Admin Authenticator'): Promise<{
  factorId: string;
  qrCodeSvg: string;
  secret: string;
}> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: existing } = await supabase.auth.mfa.listFactors();
  for (const stale of existing?.totp ?? []) {
    if (stale.status !== 'verified') {
      await supabase.auth.mfa.unenroll({ factorId: stale.id });
    }
  }
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: 'totp',
    friendlyName,
  });
  if (error || !data) throw error ?? new Error('Unable to start authenticator enrollment.');
  return {
    factorId: data.id,
    qrCodeSvg: data.totp.qr_code,
    secret: data.totp.secret,
  };
}

export async function verifyAdminTotpCode(factorId: string, code: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const cleanCode = code.replace(/\s+/g, '').trim();
  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId,
    code: cleanCode,
  });
  if (error) throw error;
}

export async function unenrollAdminTotpFactor(factorId: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) throw error;
}

export async function createSignedProductFileUrl(
  bucket: string,
  path: string
): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 60);
  if (error) throw error;
  return data.signedUrl;
}

export function subscribeToMarketplaceChanges(onUpdate: () => void): () => void {
  if (!supabase) return () => {};
  const channel = supabase
    .channel('marketplace-live-sync')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, onUpdate)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'creators' }, onUpdate)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'creator_requests' }, onUpdate)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, onUpdate)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, onUpdate)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'carousel_slides' }, onUpdate)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'direct_messages' }, onUpdate)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'site_settings' }, onUpdate)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'categories' }, onUpdate)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'product_comments' }, onUpdate)
    .subscribe();

  return () => {
    void supabase?.removeChannel(channel);
  };
}
