-- Digital Soko (Ibnstore) - Initial Supabase Schema, RLS, Storage, and RPCs
-- Compatible with PostgreSQL 15+ on Supabase

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Core Role & User Tables
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  name text NOT NULL DEFAULT 'User',
  role text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'seller', 'admin')),
  is_seller boolean NOT NULL DEFAULT false,
  phone text,
  bio text,
  avatar_url text,
  preferred_network text DEFAULT 'M-Pesa',
  notify_orders boolean NOT NULL DEFAULT true,
  notify_admin_replies boolean NOT NULL DEFAULT true,
  password_updated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_roles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'super_admin' CHECK (role IN ('admin', 'super_admin')),
  display_name text NOT NULL DEFAULT 'Ibn rashidy',
  role_label text NOT NULL DEFAULT 'Super Admin',
  support_bio text NOT NULL DEFAULT 'Super Admin · Direct Ibnstore Support',
  is_active boolean NOT NULL DEFAULT true,
  granted_at timestamptz NOT NULL DEFAULT now()
);

-- Trusted server-side admin verification (never checks client-editable fields or unverified email claims)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT
    EXISTS (
      SELECT 1
      FROM public.admin_roles ar
      WHERE ar.user_id = auth.uid()
        AND ar.is_active = true
        AND ar.role IN ('admin', 'super_admin')
    )
    OR COALESCE(
      (auth.jwt() -> 'app_metadata' ->> 'role') IN ('admin', 'super_admin'),
      false
    );
$$;

-- Trigger helper to keep updated_at fresh
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Automatically create profile for newly signed-up auth users.
-- Never grants admin from public signup metadata; only auto-assigns admin_roles
-- to confirmed primary admin account yuscoreaction4@gmail.com.
CREATE OR REPLACE FUNCTION public.handle_auth_user_sync()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_name text;
  v_is_verified_primary_admin boolean;
BEGIN
  v_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    NULLIF(trim(NEW.raw_user_meta_data ->> 'name'), ''),
    split_part(COALESCE(NEW.email, 'user@ibnstore.store'), '@', 1)
  );

  v_is_verified_primary_admin :=
    lower(COALESCE(NEW.email, '')) = 'yuscoreaction4@gmail.com'
    AND NEW.email_confirmed_at IS NOT NULL;

  INSERT INTO public.profiles (id, email, name, role, is_seller)
  VALUES (
    NEW.id,
    lower(COALESCE(NEW.email, '')),
    v_name,
    CASE WHEN v_is_verified_primary_admin THEN 'admin' ELSE 'customer' END,
    v_is_verified_primary_admin
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    role = CASE
      WHEN v_is_verified_primary_admin THEN 'admin'
      ELSE public.profiles.role
    END,
    is_seller = CASE
      WHEN v_is_verified_primary_admin THEN true
      ELSE public.profiles.is_seller
    END,
    updated_at = now();

  IF v_is_verified_primary_admin THEN
    INSERT INTO public.admin_roles (user_id, role, display_name, role_label, support_bio, is_active)
    VALUES (
      NEW.id,
      'super_admin',
      'Ibn rashidy',
      'Super Admin',
      'Super Admin · Direct Ibnstore Support',
      true
    )
    ON CONFLICT (user_id) DO UPDATE
    SET is_active = true;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_auth_user_sync();

DROP TRIGGER IF EXISTS on_auth_user_confirmed ON auth.users;
CREATE TRIGGER on_auth_user_confirmed
  AFTER UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_auth_user_sync();

-- Idempotent backfill if yuscoreaction4@gmail.com already exists & is confirmed
INSERT INTO public.profiles (id, email, name, role, is_seller)
SELECT
  u.id,
  lower(u.email),
  COALESCE(NULLIF(trim(u.raw_user_meta_data ->> 'name'), ''), 'Ibn rashidy'),
  'admin',
  true
FROM auth.users u
WHERE lower(u.email) = 'yuscoreaction4@gmail.com'
  AND u.email_confirmed_at IS NOT NULL
ON CONFLICT (id) DO UPDATE
SET role = 'admin', is_seller = true, updated_at = now();

INSERT INTO public.admin_roles (user_id, role, display_name, role_label, support_bio, is_active)
SELECT
  u.id,
  'super_admin',
  'Ibn rashidy',
  'Super Admin',
  'Super Admin · Direct Ibnstore Support',
  true
FROM auth.users u
WHERE lower(u.email) = 'yuscoreaction4@gmail.com'
  AND u.email_confirmed_at IS NOT NULL
ON CONFLICT (user_id) DO UPDATE
SET is_active = true;

-- 2. Marketplace Domain Tables
CREATE TABLE IF NOT EXISTS public.categories (
  id text PRIMARY KEY,
  name text UNIQUE NOT NULL,
  slug text UNIQUE NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.creators (
  handle text PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name text NOT NULL,
  tagline text NOT NULL DEFAULT '',
  bio text NOT NULL DEFAULT '',
  initials text NOT NULL DEFAULT 'CR',
  accent_color text NOT NULL DEFAULT '#7A1424',
  verified boolean NOT NULL DEFAULT false,
  followers_count integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'approved' CHECK (status IN ('approved', 'pending', 'suspended')),
  email text,
  phone text,
  business_category text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.creator_requests (
  id text PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  user_email text NOT NULL,
  user_name text NOT NULL,
  handle text NOT NULL,
  tagline text NOT NULL,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.products (
  id text PRIMARY KEY,
  title text NOT NULL,
  category text NOT NULL,
  kind text NOT NULL DEFAULT 'product' CHECK (kind IN ('product', 'service', 'course', 'software', 'template', 'package', 'consultation')),
  price_tzs integer,
  negotiable boolean NOT NULL DEFAULT false,
  is_free boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending', 'hidden')),
  cta_label text,
  short_description text NOT NULL,
  full_description text NOT NULL,
  file_info text,
  creator_handle text NOT NULL REFERENCES public.creators(handle) ON UPDATE CASCADE ON DELETE CASCADE,
  views integer NOT NULL DEFAULT 0,
  trending_rank integer CHECK (trending_rank IS NULL OR (trending_rank >= 1 AND trending_rank <= 8)),
  cover_image text,
  cover_theme jsonb NOT NULL DEFAULT '{}'::jsonb,
  delivered_content jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_comments (
  id text PRIMARY KEY,
  product_id text NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  parent_comment_id text REFERENCES public.product_comments(id) ON DELETE CASCADE,
  author text NOT NULL,
  date_label text NOT NULL,
  body text NOT NULL,
  likes integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.orders (
  id text PRIMARY KEY,
  receipt_code text UNIQUE NOT NULL,
  buyer_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  buyer_email text,
  product_id text NOT NULL,
  product_title text NOT NULL,
  creator_handle text NOT NULL,
  buyer_phone text NOT NULL,
  provider text NOT NULL,
  gross_tzs integer NOT NULL CHECK (gross_tzs >= 0),
  fee_tzs integer NOT NULL CHECK (fee_tzs >= 0),
  net_payout_tzs integer NOT NULL CHECK (net_payout_tzs >= 0),
  payout_status text NOT NULL DEFAULT 'pending' CHECK (payout_status IN ('paid', 'pending', 'refunded')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id text NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  unit_price_tzs integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id text NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  provider text NOT NULL,
  phone text NOT NULL,
  amount_tzs integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('pending', 'confirmed', 'refunded')),
  receipt_code text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.downloads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id text NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  order_id text REFERENCES public.orders(id) ON DELETE SET NULL,
  source text NOT NULL DEFAULT 'purchase' CHECK (source IN ('purchase', 'free_follow', 'admin')),
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);

CREATE TABLE IF NOT EXISTS public.wishlists (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id text NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, product_id)
);

CREATE TABLE IF NOT EXISTS public.creator_follows (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  creator_handle text NOT NULL REFERENCES public.creators(handle) ON UPDATE CASCADE ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, creator_handle)
);

CREATE TABLE IF NOT EXISTS public.posts (
  id text PRIMARY KEY,
  title text NOT NULL,
  category text NOT NULL,
  author_handle text NOT NULL,
  author_name text NOT NULL,
  excerpt text NOT NULL,
  body text NOT NULL,
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft', 'hidden')),
  pinned boolean NOT NULL DEFAULT false,
  published_at text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.carousel_slides (
  id text PRIMARY KEY,
  title text NOT NULL,
  subtitle text,
  category text,
  price_label text,
  cta_label text,
  image_url text NOT NULL,
  product_id text REFERENCES public.products(id) ON DELETE SET NULL,
  author_name text,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.direct_messages (
  id text PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  user_email text NOT NULL,
  user_name text NOT NULL,
  sender text NOT NULL CHECK (sender IN ('user', 'admin')),
  body text NOT NULL,
  read_by_admin boolean NOT NULL DEFAULT false,
  read_by_user boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.site_settings (
  id text PRIMARY KEY DEFAULT 'default',
  site_content jsonb NOT NULL DEFAULT '{}'::jsonb,
  admin_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_creator_handle ON public.products(creator_handle);
CREATE INDEX IF NOT EXISTS idx_products_status ON public.products(status);
CREATE INDEX IF NOT EXISTS idx_product_comments_product_id ON public.product_comments(product_id);
CREATE INDEX IF NOT EXISTS idx_orders_buyer_user_id ON public.orders(buyer_user_id);
CREATE INDEX IF NOT EXISTS idx_orders_creator_handle ON public.orders(creator_handle);
CREATE INDEX IF NOT EXISTS idx_downloads_user_id ON public.downloads(user_id);
CREATE INDEX IF NOT EXISTS idx_direct_messages_user_email ON public.direct_messages(lower(user_email));

DROP TRIGGER IF EXISTS trg_profiles_updated ON public.profiles;
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_creators_updated ON public.creators;
CREATE TRIGGER trg_creators_updated BEFORE UPDATE ON public.creators FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated ON public.products;
CREATE TRIGGER trg_products_updated BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_posts_updated ON public.posts;
CREATE TRIGGER trg_posts_updated BEFORE UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 3. Enable Row Level Security on ALL tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.downloads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carousel_slides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.direct_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies

-- profiles: users read/update own safe fields; admins read all
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "profiles_update_own_safe" ON public.profiles;
CREATE POLICY "profiles_update_own_safe" ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (
      auth.uid() = id
      AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
      AND is_seller = (SELECT p.is_seller FROM public.profiles p WHERE p.id = auth.uid())
    )
  );

-- admin_roles: user can check own admin status; only super_admin/admin manages
DROP POLICY IF EXISTS "admin_roles_read_own_or_admin" ON public.admin_roles;
CREATE POLICY "admin_roles_read_own_or_admin" ON public.admin_roles
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "admin_roles_admin_manage" ON public.admin_roles;
CREATE POLICY "admin_roles_admin_manage" ON public.admin_roles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- categories: public read, admin write
DROP POLICY IF EXISTS "categories_public_read" ON public.categories;
CREATE POLICY "categories_public_read" ON public.categories
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "categories_admin_write" ON public.categories;
CREATE POLICY "categories_admin_write" ON public.categories
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- creators: public read approved (or own/admin); admin manages; user can update own non-status info
DROP POLICY IF EXISTS "creators_select" ON public.creators;
CREATE POLICY "creators_select" ON public.creators
  FOR SELECT USING (status = 'approved' OR user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "creators_admin_write" ON public.creators;
CREATE POLICY "creators_admin_write" ON public.creators
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "creators_owner_update" ON public.creators;
CREATE POLICY "creators_owner_update" ON public.creators
  FOR UPDATE USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid() AND status = (SELECT c.status FROM public.creators c WHERE c.handle = handle));

-- creator_requests: user sees/submits own, admin manages all
DROP POLICY IF EXISTS "creator_requests_select" ON public.creator_requests;
CREATE POLICY "creator_requests_select" ON public.creator_requests
  FOR SELECT USING (
    public.is_admin()
    OR user_id = auth.uid()
    OR (auth.uid() IS NOT NULL AND lower(user_email) = lower(COALESCE(auth.jwt() ->> 'email', '')))
  );

DROP POLICY IF EXISTS "creator_requests_insert_own" ON public.creator_requests;
CREATE POLICY "creator_requests_insert_own" ON public.creator_requests
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL
    AND user_id = auth.uid()
    AND status = 'pending'
  );

DROP POLICY IF EXISTS "creator_requests_admin_all" ON public.creator_requests;
CREATE POLICY "creator_requests_admin_all" ON public.creator_requests
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- products: public reads active products (and approved creator's products), owners see own, admins see & manage all
DROP POLICY IF EXISTS "products_select" ON public.products;
CREATE POLICY "products_select" ON public.products
  FOR SELECT USING (
    status = 'active'
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.creators c
      WHERE c.handle = creator_handle AND c.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "products_creator_insert" ON public.products;
CREATE POLICY "products_creator_insert" ON public.products
  FOR INSERT WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.creators c
      WHERE c.handle = creator_handle
        AND c.user_id = auth.uid()
        AND c.status = 'approved'
    )
  );

DROP POLICY IF EXISTS "products_creator_update" ON public.products;
CREATE POLICY "products_creator_update" ON public.products
  FOR UPDATE USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.creators c
      WHERE c.handle = creator_handle AND c.user_id = auth.uid() AND c.status = 'approved'
    )
  ) WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.creators c
      WHERE c.handle = creator_handle AND c.user_id = auth.uid() AND c.status = 'approved'
    )
  );

DROP POLICY IF EXISTS "products_admin_delete" ON public.products;
CREATE POLICY "products_admin_delete" ON public.products
  FOR DELETE USING (public.is_admin());

-- product_comments: public read, authenticated insert, admin all
DROP POLICY IF EXISTS "product_comments_select" ON public.product_comments;
CREATE POLICY "product_comments_select" ON public.product_comments
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "product_comments_insert" ON public.product_comments;
CREATE POLICY "product_comments_insert" ON public.product_comments
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "product_comments_admin_manage" ON public.product_comments;
CREATE POLICY "product_comments_admin_manage" ON public.product_comments
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- orders, order_items, payments: buyers read their own; creators read orders for their handle; admin reads/updates all.
-- Direct INSERT blocked for clients — use create_checkout_order() RPC so fees/totals are server-authoritative.
DROP POLICY IF EXISTS "orders_select" ON public.orders;
CREATE POLICY "orders_select" ON public.orders
  FOR SELECT USING (
    public.is_admin()
    OR buyer_user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.creators c WHERE c.handle = creator_handle AND c.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "orders_admin_manage" ON public.orders;
CREATE POLICY "orders_admin_manage" ON public.orders
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "order_items_select" ON public.order_items;
CREATE POLICY "order_items_select" ON public.order_items
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.buyer_user_id = auth.uid())
  );

DROP POLICY IF EXISTS "order_items_admin_manage" ON public.order_items;
CREATE POLICY "order_items_admin_manage" ON public.order_items
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "payments_select" ON public.payments;
CREATE POLICY "payments_select" ON public.payments
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.buyer_user_id = auth.uid())
  );

DROP POLICY IF EXISTS "payments_admin_manage" ON public.payments;
CREATE POLICY "payments_admin_manage" ON public.payments
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- downloads: user reads own; admin manages
DROP POLICY IF EXISTS "downloads_select" ON public.downloads;
CREATE POLICY "downloads_select" ON public.downloads
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "downloads_admin_manage" ON public.downloads;
CREATE POLICY "downloads_admin_manage" ON public.downloads
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- wishlists: user manages own
DROP POLICY IF EXISTS "wishlists_own" ON public.wishlists;
CREATE POLICY "wishlists_own" ON public.wishlists
  FOR ALL USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- creator_follows: user manages own
DROP POLICY IF EXISTS "creator_follows_own" ON public.creator_follows;
CREATE POLICY "creator_follows_own" ON public.creator_follows
  FOR ALL USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- posts: public reads published; creator reads/writes own; admin manages all
DROP POLICY IF EXISTS "posts_select" ON public.posts;
CREATE POLICY "posts_select" ON public.posts
  FOR SELECT USING (
    status = 'published'
    OR public.is_admin()
    OR EXISTS (SELECT 1 FROM public.creators c WHERE c.handle = author_handle AND c.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "posts_creator_insert" ON public.posts;
CREATE POLICY "posts_creator_insert" ON public.posts
  FOR INSERT WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.creators c
      WHERE c.handle = author_handle AND c.user_id = auth.uid() AND c.status = 'approved'
    )
  );

DROP POLICY IF EXISTS "posts_admin_manage" ON public.posts;
CREATE POLICY "posts_admin_manage" ON public.posts
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- carousel_slides: public reads active slides; admin manages all
DROP POLICY IF EXISTS "carousel_slides_select" ON public.carousel_slides;
CREATE POLICY "carousel_slides_select" ON public.carousel_slides
  FOR SELECT USING (active = true OR public.is_admin());

DROP POLICY IF EXISTS "carousel_slides_admin_manage" ON public.carousel_slides;
CREATE POLICY "carousel_slides_admin_manage" ON public.carousel_slides
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- direct_messages: users read/insert their own threads; admin reads/replies/marks read on all
DROP POLICY IF EXISTS "direct_messages_select" ON public.direct_messages;
CREATE POLICY "direct_messages_select" ON public.direct_messages
  FOR SELECT USING (
    public.is_admin()
    OR user_id = auth.uid()
    OR (auth.uid() IS NOT NULL AND lower(user_email) = lower(COALESCE(auth.jwt() ->> 'email', '')))
  );

DROP POLICY IF EXISTS "direct_messages_insert_user" ON public.direct_messages;
CREATE POLICY "direct_messages_insert_user" ON public.direct_messages
  FOR INSERT WITH CHECK (
    public.is_admin()
    OR (
      auth.uid() IS NOT NULL
      AND sender = 'user'
      AND (user_id IS NULL OR user_id = auth.uid())
      AND lower(user_email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
    )
  );

DROP POLICY IF EXISTS "direct_messages_update_read" ON public.direct_messages;
CREATE POLICY "direct_messages_update_read" ON public.direct_messages
  FOR UPDATE USING (
    public.is_admin()
    OR user_id = auth.uid()
    OR (auth.uid() IS NOT NULL AND lower(user_email) = lower(COALESCE(auth.jwt() ->> 'email', '')))
  ) WITH CHECK (
    public.is_admin()
    OR user_id = auth.uid()
    OR (auth.uid() IS NOT NULL AND lower(user_email) = lower(COALESCE(auth.jwt() ->> 'email', '')))
  );

-- site_settings: public read (contains no secrets), admin update
DROP POLICY IF EXISTS "site_settings_public_read" ON public.site_settings;
CREATE POLICY "site_settings_public_read" ON public.site_settings
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "site_settings_admin_write" ON public.site_settings;
CREATE POLICY "site_settings_admin_write" ON public.site_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 5. Schema & Table Grants for Supabase PostgREST Data API
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.profiles, public.creator_requests, public.products,
  public.product_comments, public.wishlists, public.creator_follows, public.posts,
  public.direct_messages, public.creators, public.carousel_slides, public.site_settings,
  public.orders, public.order_items, public.payments, public.downloads, public.categories,
  public.admin_roles TO authenticated;

-- 6. Server-Side RPC Functions (authoritative business logic)

CREATE OR REPLACE FUNCTION public.increment_product_views(p_product_id text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.products
  SET views = views + 1
  WHERE id = p_product_id;
$$;

CREATE OR REPLACE FUNCTION public.toggle_comment_like(p_comment_id text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_likes integer;
BEGIN
  UPDATE public.product_comments
  SET likes = likes + 1
  WHERE id = p_comment_id
  RETURNING likes INTO v_likes;
  RETURN COALESCE(v_likes, 0);
END;
$$;

CREATE OR REPLACE FUNCTION public.toggle_follow_creator_rpc(p_creator_handle text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_exists boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to follow creators';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.creator_follows
    WHERE user_id = v_uid AND creator_handle = p_creator_handle
  ) INTO v_exists;

  IF v_exists THEN
    DELETE FROM public.creator_follows
    WHERE user_id = v_uid AND creator_handle = p_creator_handle;
    UPDATE public.creators
    SET followers_count = GREATEST(0, followers_count - 1)
    WHERE handle = p_creator_handle;
    RETURN false;
  ELSE
    INSERT INTO public.creator_follows (user_id, creator_handle)
    VALUES (v_uid, p_creator_handle);
    UPDATE public.creators
    SET followers_count = followers_count + 1
    WHERE handle = p_creator_handle;
    RETURN true;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.unlock_free_product(p_product_id text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_prod public.products%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Sign in required to unlock free content';
  END IF;

  SELECT * INTO v_prod FROM public.products WHERE id = p_product_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product not found';
  END IF;

  IF NOT (v_prod.is_free OR COALESCE(v_prod.price_tzs, 0) = 0) THEN
    RAISE EXCEPTION 'Product requires mobile money payment';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.creator_follows
    WHERE user_id = v_uid AND creator_handle = v_prod.creator_handle
  ) THEN
    RAISE EXCEPTION 'Follow the creator before unlocking free content';
  END IF;

  INSERT INTO public.downloads (user_id, product_id, source)
  VALUES (v_uid, p_product_id, 'free_follow')
  ON CONFLICT (user_id, product_id) DO NOTHING;

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_checkout_order(
  p_product_id text,
  p_provider text,
  p_buyer_phone text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_prod public.products%ROWTYPE;
  v_fee_percent numeric := 10;
  v_gross integer;
  v_fee integer;
  v_net integer;
  v_order_id text;
  v_receipt text;
  v_buyer_email text;
BEGIN
  SELECT * INTO v_prod FROM public.products WHERE id = p_product_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product not found';
  END IF;

  SELECT COALESCE((admin_config ->> 'platformFeePercent')::numeric, 10)
  INTO v_fee_percent
  FROM public.site_settings
  WHERE id = 'default';

  v_fee_percent := LEAST(35, GREATEST(0, COALESCE(v_fee_percent, 10)));
  v_gross := GREATEST(0, COALESCE(v_prod.price_tzs, 10000));
  v_fee := round(v_gross * (v_fee_percent / 100.0))::integer;
  v_net := v_gross - v_fee;

  v_order_id := 'ord-' || to_hex(extract(epoch from now())::bigint) || '-' || substr(md5(random()::text), 1, 5);
  v_receipt := 'DS-' || lpad(((floor(random() * 900000) + 100000)::integer)::text, 6, '0');
  v_buyer_email := auth.jwt() ->> 'email';

  INSERT INTO public.orders (
    id, receipt_code, buyer_user_id, buyer_email, product_id, product_title,
    creator_handle, buyer_phone, provider, gross_tzs, fee_tzs, net_payout_tzs, payout_status
  ) VALUES (
    v_order_id, v_receipt, v_uid, v_buyer_email, v_prod.id, v_prod.title,
    v_prod.creator_handle, trim(p_buyer_phone), p_provider, v_gross, v_fee, v_net, 'pending'
  );

  INSERT INTO public.order_items (order_id, product_id, quantity, unit_price_tzs)
  VALUES (v_order_id, v_prod.id, 1, v_gross);

  INSERT INTO public.payments (order_id, provider, phone, amount_tzs, status, receipt_code)
  VALUES (v_order_id, p_provider, trim(p_buyer_phone), v_gross, 'confirmed', v_receipt);

  IF v_uid IS NOT NULL THEN
    INSERT INTO public.downloads (user_id, product_id, order_id, source)
    VALUES (v_uid, v_prod.id, v_order_id, 'purchase')
    ON CONFLICT (user_id, product_id) DO UPDATE SET order_id = EXCLUDED.order_id;
  END IF;

  RETURN jsonb_build_object(
    'id', v_order_id,
    'receiptCode', v_receipt,
    'productId', v_prod.id,
    'productTitle', v_prod.title,
    'creatorHandle', v_prod.creator_handle,
    'buyerPhone', trim(p_buyer_phone),
    'provider', p_provider,
    'grossTzs', v_gross,
    'feeTzs', v_fee,
    'netPayoutTzs', v_net,
    'payoutStatus', 'pending',
    'createdAt', to_char(now(), 'YYYY-MM-DD HH24:MI')
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.review_creator_request(
  p_request_id text,
  p_decision text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_req public.creator_requests%ROWTYPE;
  v_initials text;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator permission required';
  END IF;

  IF p_decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Decision must be approved or rejected';
  END IF;

  SELECT * INTO v_req FROM public.creator_requests WHERE id = p_request_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Creator request not found';
  END IF;

  UPDATE public.creator_requests
  SET status = p_decision, reviewed_at = now()
  WHERE id = p_request_id;

  IF p_decision = 'approved' THEN
    v_initials := upper(substr(regexp_replace(v_req.user_name, '[^A-Za-z0-9]', '', 'g'), 1, 2));
    IF length(v_initials) < 2 THEN
      v_initials := 'CR';
    END IF;

    INSERT INTO public.creators (
      handle, user_id, name, tagline, bio, initials, accent_color, verified, followers_count, status, email
    ) VALUES (
      v_req.handle,
      v_req.user_id,
      v_req.user_name,
      v_req.tagline,
      v_req.reason,
      v_initials,
      '#7A1424',
      true,
      0,
      'approved',
      v_req.user_email
    )
    ON CONFLICT (handle) DO UPDATE
    SET
      user_id = COALESCE(EXCLUDED.user_id, public.creators.user_id),
      verified = true,
      status = 'approved',
      email = COALESCE(EXCLUDED.email, public.creators.email),
      updated_at = now();

    IF v_req.user_id IS NOT NULL THEN
      UPDATE public.profiles
      SET role = CASE WHEN role = 'admin' THEN 'admin' ELSE 'seller' END,
          is_seller = true
      WHERE id = v_req.user_id;
    END IF;
  ELSE
    UPDATE public.creators
    SET verified = false, status = 'suspended', updated_at = now()
    WHERE handle = v_req.handle;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_update_order_payout(
  p_order_id text,
  p_status text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator permission required';
  END IF;

  IF p_status NOT IN ('paid', 'pending', 'refunded') THEN
    RAISE EXCEPTION 'Invalid payout status';
  END IF;

  UPDATE public.orders SET payout_status = p_status WHERE id = p_order_id;
  UPDATE public.payments
  SET status = CASE WHEN p_status = 'refunded' THEN 'refunded' ELSE 'confirmed' END
  WHERE order_id = p_order_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_product_views(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.toggle_comment_like(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.toggle_follow_creator_rpc(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.unlock_free_product(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_checkout_order(text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.review_creator_request(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_order_payout(text, text) TO authenticated;

-- 7. Supabase Storage Buckets & Access Policies
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('product-covers', 'product-covers', true),
  ('user-avatars', 'user-avatars', true),
  ('product-files', 'product-files', false)
ON CONFLICT (id) DO NOTHING;

-- Public read for product covers and user avatars
DROP POLICY IF EXISTS "public_read_covers_avatars" ON storage.objects;
CREATE POLICY "public_read_covers_avatars" ON storage.objects
  FOR SELECT USING (bucket_id IN ('product-covers', 'user-avatars'));

-- Authenticated users upload avatars into their own user_id folder; admins/approved creators upload covers
DROP POLICY IF EXISTS "auth_upload_avatars" ON storage.objects;
CREATE POLICY "auth_upload_avatars" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'user-avatars'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "creator_or_admin_upload_covers" ON storage.objects;
CREATE POLICY "creator_or_admin_upload_covers" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'product-covers'
    AND (
      public.is_admin()
      OR EXISTS (SELECT 1 FROM public.creators c WHERE c.user_id = auth.uid() AND c.status = 'approved')
    )
  );

DROP POLICY IF EXISTS "creator_or_admin_manage_covers" ON storage.objects;
CREATE POLICY "creator_or_admin_manage_covers" ON storage.objects
  FOR UPDATE USING (bucket_id = 'product-covers' AND public.is_admin());

DROP POLICY IF EXISTS "creator_or_admin_delete_covers" ON storage.objects;
CREATE POLICY "creator_or_admin_delete_covers" ON storage.objects
  FOR DELETE USING (bucket_id = 'product-covers' AND public.is_admin());

-- Private product files: upload by admin or approved creator; download only by admin, owner creator, or buyer in downloads
DROP POLICY IF EXISTS "creator_or_admin_upload_product_files" ON storage.objects;
CREATE POLICY "creator_or_admin_upload_product_files" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'product-files'
    AND (
      public.is_admin()
      OR EXISTS (SELECT 1 FROM public.creators c WHERE c.user_id = auth.uid() AND c.status = 'approved')
    )
  );

DROP POLICY IF EXISTS "authorized_download_product_files" ON storage.objects;
CREATE POLICY "authorized_download_product_files" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'product-files'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.creators c
        WHERE c.user_id = auth.uid()
          AND c.handle = (storage.foldername(name))[1]
      )
      OR EXISTS (
        SELECT 1 FROM public.downloads d
        WHERE d.user_id = auth.uid()
          AND d.product_id = (storage.foldername(name))[2]
      )
    )
  );

DROP POLICY IF EXISTS "admin_manage_product_files" ON storage.objects;
CREATE POLICY "admin_manage_product_files" ON storage.objects
  FOR DELETE USING (bucket_id = 'product-files' AND public.is_admin());

-- 8. Enable Realtime on live-synced tables (safe if publication exists)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.products; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.creators; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.creator_requests; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.orders; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.posts; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.carousel_slides; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.direct_messages; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.site_settings; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.categories; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.product_comments; EXCEPTION WHEN duplicate_object THEN NULL; END;
  END IF;
END;
$$;

NOTIFY pgrst, 'reload schema';
