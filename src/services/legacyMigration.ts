import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { SiteContentConfig } from '../types/marketplace';
import { stripPrototypePollution } from '../utils/security';
import { normalizeSiteContent } from '../utils/siteContent';
import {
  mapCarouselSlideToDbRow,
  mapCreatorToDbRow,
  mapPostToDbRow,
  mapProductToDbRow,
  prepareLegacyMigrationPlan,
} from '../utils/supabaseMapper';
import { checkIsCurrentUserAdmin } from './supabaseData';

export const LEGACY_STORAGE_KEY = 'ibnstore_marketplace_state_v1';

export interface LegacyMigrationResult {
  ok: boolean;
  error?: string;
  imported: {
    creators: number;
    products: number;
    posts: number;
    requests: number;
    messages: number;
    slides: number;
  };
  skippedDuplicates: number;
}

export function readLegacyLocalStorageJson(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(LEGACY_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function hasLegacyLocalStorageData(): boolean {
  const raw = readLegacyLocalStorageJson();
  return Boolean(raw && raw.trim().length > 2);
}

export function downloadLegacyBackupJson(): boolean {
  const raw = readLegacyLocalStorageJson();
  if (!raw || typeof document === 'undefined') return false;
  const blob = new Blob([raw], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ibnstore-legacy-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

export async function importLegacyBackupToSupabase(
  rawJson: string
): Promise<LegacyMigrationResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error: 'Connect Supabase (VITE_SUPABASE_URL & VITE_SUPABASE_PUBLISHABLE_KEY) before migrating.',
      imported: { creators: 0, products: 0, posts: 0, requests: 0, messages: 0, slides: 0 },
      skippedDuplicates: 0,
    };
  }

  const adminCheck = await checkIsCurrentUserAdmin();
  if (!adminCheck.isAdmin) {
    return {
      ok: false,
      error: 'Administrator authentication is required to import legacy marketplace data.',
      imported: { creators: 0, products: 0, posts: 0, requests: 0, messages: 0, slides: 0 },
      skippedDuplicates: 0,
    };
  }

  const [
    creatorsRes,
    productsRes,
    postsRes,
    requestsRes,
    messagesRes,
    slidesRes,
  ] = await Promise.all([
    supabase.from('creators').select('handle'),
    supabase.from('products').select('id'),
    supabase.from('posts').select('id'),
    supabase.from('creator_requests').select('id'),
    supabase.from('direct_messages').select('id'),
    supabase.from('carousel_slides').select('id'),
  ]);

  const plan = prepareLegacyMigrationPlan(rawJson, {
    creatorHandles: (creatorsRes.data ?? []).map((r) => String(r.handle)),
    productIds: (productsRes.data ?? []).map((r) => String(r.id)),
    postIds: (postsRes.data ?? []).map((r) => String(r.id)),
    requestIds: (requestsRes.data ?? []).map((r) => String(r.id)),
    messageIds: (messagesRes.data ?? []).map((r) => String(r.id)),
    slideIds: (slidesRes.data ?? []).map((r) => String(r.id)),
  });

  if (!plan.valid) {
    return {
      ok: false,
      error: plan.error ?? 'Failed to parse legacy JSON backup.',
      imported: { creators: 0, products: 0, posts: 0, requests: 0, messages: 0, slides: 0 },
      skippedDuplicates: 0,
    };
  }

  if (plan.creatorsToImport.length > 0) {
    const rows = plan.creatorsToImport.map(({ creator, status }) =>
      mapCreatorToDbRow(creator, status)
    );
    const { error } = await supabase.from('creators').upsert(rows, { onConflict: 'handle' });
    if (error) {
      return {
        ok: false,
        error: `Creators import failed: ${error.message}`,
        imported: { creators: 0, products: 0, posts: 0, requests: 0, messages: 0, slides: 0 },
        skippedDuplicates: plan.skippedDuplicates,
      };
    }
  }

  if (plan.productsToImport.length > 0) {
    const rows = plan.productsToImport.map(({ product, status }) =>
      mapProductToDbRow(product, status)
    );
    const { error } = await supabase.from('products').upsert(rows, { onConflict: 'id' });
    if (error) {
      return {
        ok: false,
        error: `Products import failed: ${error.message}`,
        imported: {
          creators: plan.creatorsToImport.length,
          products: 0,
          posts: 0,
          requests: 0,
          messages: 0,
          slides: 0,
        },
        skippedDuplicates: plan.skippedDuplicates,
      };
    }
  }

  if (plan.postsToImport.length > 0) {
    const rows = plan.postsToImport.map(mapPostToDbRow);
    const { error } = await supabase.from('posts').upsert(rows, { onConflict: 'id' });
    if (error) {
      return {
        ok: false,
        error: `Posts import failed: ${error.message}`,
        imported: {
          creators: plan.creatorsToImport.length,
          products: plan.productsToImport.length,
          posts: 0,
          requests: 0,
          messages: 0,
          slides: 0,
        },
        skippedDuplicates: plan.skippedDuplicates,
      };
    }
  }

  if (plan.requestsToImport.length > 0) {
    const rows = plan.requestsToImport.map((req) => ({
      id: req.id,
      user_email: req.userEmail,
      user_name: req.userName,
      handle: req.handle,
      tagline: req.tagline,
      reason: req.reason,
      status: req.status,
      created_at: req.createdAt,
      reviewed_at: req.reviewedAt ?? null,
    }));
    const { error } = await supabase.from('creator_requests').upsert(rows, { onConflict: 'id' });
    if (error) {
      return {
        ok: false,
        error: `Creator requests import failed: ${error.message}`,
        imported: {
          creators: plan.creatorsToImport.length,
          products: plan.productsToImport.length,
          posts: plan.postsToImport.length,
          requests: 0,
          messages: 0,
          slides: 0,
        },
        skippedDuplicates: plan.skippedDuplicates,
      };
    }
  }

  if (plan.messagesToImport.length > 0) {
    const rows = plan.messagesToImport.map((msg) => ({
      id: msg.id,
      user_email: msg.userEmail,
      user_name: msg.userName,
      sender: msg.sender,
      body: msg.body,
      read_by_admin: Boolean(msg.readByAdmin),
      read_by_user: Boolean(msg.readByUser),
      created_at: msg.createdAt,
    }));
    const { error } = await supabase.from('direct_messages').upsert(rows, { onConflict: 'id' });
    if (error) {
      return {
        ok: false,
        error: `Messages import failed: ${error.message}`,
        imported: {
          creators: plan.creatorsToImport.length,
          products: plan.productsToImport.length,
          posts: plan.postsToImport.length,
          requests: plan.requestsToImport.length,
          messages: 0,
          slides: 0,
        },
        skippedDuplicates: plan.skippedDuplicates,
      };
    }
  }

  if (plan.slidesToImport.length > 0) {
    const rows = plan.slidesToImport.map((slide, idx) =>
      mapCarouselSlideToDbRow(slide, idx + 100)
    );
    const { error } = await supabase.from('carousel_slides').upsert(rows, { onConflict: 'id' });
    if (error) {
      return {
        ok: false,
        error: `Carousel slides import failed: ${error.message}`,
        imported: {
          creators: plan.creatorsToImport.length,
          products: plan.productsToImport.length,
          posts: plan.postsToImport.length,
          requests: plan.requestsToImport.length,
          messages: plan.messagesToImport.length,
          slides: 0,
        },
        skippedDuplicates: plan.skippedDuplicates,
      };
    }
  }

  try {
    const parsed = stripPrototypePollution(JSON.parse(rawJson)) as {
      siteContent?: Partial<SiteContentConfig>;
    };
    if (parsed.siteContent) {
      await supabase.from('site_settings').upsert(
        {
          id: 'default',
          site_content: normalizeSiteContent(parsed.siteContent),
        },
        { onConflict: 'id' }
      );
    }
  } catch {
    // Non-fatal optional site content import
  }

  return {
    ok: true,
    imported: {
      creators: plan.creatorsToImport.length,
      products: plan.productsToImport.length,
      posts: plan.postsToImport.length,
      requests: plan.requestsToImport.length,
      messages: plan.messagesToImport.length,
      slides: plan.slidesToImport.length,
    },
    skippedDuplicates: plan.skippedDuplicates,
  };
}
