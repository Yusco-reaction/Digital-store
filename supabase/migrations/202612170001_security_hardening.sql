-- Ibnstore / Digital Soko — Security Hardening Migration
-- Fixes BOLA/IDOR, mass-assignment, RLS email-verification bypass, spam rate limits,
-- CSPRNG order/receipt generation, storage MIME/size restrictions, and public settings filtering.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Fix creators_owner_update unqualified handle comparison and prevent privilege/counter tampering
DROP POLICY IF EXISTS "creators_owner_update" ON public.creators;
CREATE POLICY "creators_owner_update" ON public.creators
  FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (
    user_id = auth.uid()
    AND handle = (SELECT c.handle FROM public.creators c WHERE c.user_id = auth.uid() AND c.handle = public.creators.handle)
    AND status = (SELECT c.status FROM public.creators c WHERE c.user_id = auth.uid() AND c.handle = public.creators.handle)
  );

CREATE OR REPLACE FUNCTION public.guard_creators_owner_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    IF NEW.handle IS DISTINCT FROM OLD.handle
      OR NEW.user_id IS DISTINCT FROM OLD.user_id
      OR NEW.status IS DISTINCT FROM OLD.status
      OR NEW.verified IS DISTINCT FROM OLD.verified
      OR NEW.followers_count IS DISTINCT FROM OLD.followers_count
      OR NEW.email IS DISTINCT FROM OLD.email
    THEN
      RAISE EXCEPTION 'Only administrators may modify verified status, handle, email, or follower counters';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_creators_owner_update ON public.creators;
CREATE TRIGGER trg_guard_creators_owner_update
  BEFORE UPDATE ON public.creators
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_creators_owner_update();

-- 2. Require verified email claim for email-matched RLS rows (creator_requests & direct_messages)
DROP POLICY IF EXISTS "creator_requests_select" ON public.creator_requests;
CREATE POLICY "creator_requests_select" ON public.creator_requests
  FOR SELECT USING (
    public.is_admin()
    OR user_id = auth.uid()
    OR (
      auth.uid() IS NOT NULL
      AND COALESCE((auth.jwt() ->> 'email_verified')::boolean, false) = true
      AND lower(user_email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
    )
  );

DROP POLICY IF EXISTS "direct_messages_select" ON public.direct_messages;
CREATE POLICY "direct_messages_select" ON public.direct_messages
  FOR SELECT USING (
    public.is_admin()
    OR user_id = auth.uid()
    OR (
      auth.uid() IS NOT NULL
      AND COALESCE((auth.jwt() ->> 'email_verified')::boolean, false) = true
      AND lower(user_email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
    )
  );

DROP POLICY IF EXISTS "direct_messages_insert_user" ON public.direct_messages;
CREATE POLICY "direct_messages_insert_user" ON public.direct_messages
  FOR INSERT WITH CHECK (
    public.is_admin()
    OR (
      auth.uid() IS NOT NULL
      AND sender = 'user'
      AND user_id = auth.uid()
      AND lower(user_email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
    )
  );

-- 3. Prevent buyers from altering direct_messages body/sender/email when marking messages as read
DROP POLICY IF EXISTS "direct_messages_update_read" ON public.direct_messages;
CREATE POLICY "direct_messages_update_read" ON public.direct_messages
  FOR UPDATE USING (
    public.is_admin()
    OR user_id = auth.uid()
    OR (
      auth.uid() IS NOT NULL
      AND COALESCE((auth.jwt() ->> 'email_verified')::boolean, false) = true
      AND lower(user_email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
    )
  ) WITH CHECK (
    public.is_admin()
    OR user_id = auth.uid()
    OR (
      auth.uid() IS NOT NULL
      AND COALESCE((auth.jwt() ->> 'email_verified')::boolean, false) = true
      AND lower(user_email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
    )
  );

CREATE OR REPLACE FUNCTION public.guard_direct_messages_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    IF NEW.id IS DISTINCT FROM OLD.id
      OR NEW.user_id IS DISTINCT FROM OLD.user_id
      OR NEW.user_email IS DISTINCT FROM OLD.user_email
      OR NEW.user_name IS DISTINCT FROM OLD.user_name
      OR NEW.sender IS DISTINCT FROM OLD.sender
      OR NEW.body IS DISTINCT FROM OLD.body
      OR NEW.read_by_admin IS DISTINCT FROM OLD.read_by_admin
      OR NEW.created_at IS DISTINCT FROM OLD.created_at
    THEN
      RAISE EXCEPTION 'Buyers may only update read status on their messages';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_direct_messages_update ON public.direct_messages;
CREATE TRIGGER trg_guard_direct_messages_update
  BEFORE UPDATE ON public.direct_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_direct_messages_update();

-- Dedicated exact-match RPC to avoid client LIKE wildcard matching on user_email
CREATE OR REPLACE FUNCTION public.mark_direct_message_thread_read(
  p_user_email text,
  p_reader text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_jwt_email text := lower(COALESCE(auth.jwt() ->> 'email', ''));
  v_target_email text := lower(trim(COALESCE(p_user_email, '')));
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_reader = 'admin' THEN
    IF NOT public.is_admin() THEN
      RAISE EXCEPTION 'Administrator permission required';
    END IF;
    UPDATE public.direct_messages
    SET read_by_admin = true
    WHERE lower(user_email) = v_target_email;
  ELSIF p_reader = 'user' THEN
    UPDATE public.direct_messages
    SET read_by_user = true
    WHERE (
      user_id = v_uid
      OR (
        COALESCE((auth.jwt() ->> 'email_verified')::boolean, false) = true
        AND v_jwt_email <> ''
        AND lower(user_email) = v_jwt_email
      )
    )
    AND (v_target_email = '' OR lower(user_email) = v_target_email);
  ELSE
    RAISE EXCEPTION 'Invalid reader type';
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.mark_direct_message_thread_read(text, text) TO authenticated;

-- 4. Prevent comment user_id spoofing & enforce basic DB spam throttling
DROP POLICY IF EXISTS "product_comments_insert" ON public.product_comments;
CREATE POLICY "product_comments_insert" ON public.product_comments
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL
    AND user_id = auth.uid()
  );

CREATE OR REPLACE FUNCTION public.guard_comment_and_dm_rate_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_recent_count integer := 0;
BEGIN
  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_TABLE_NAME = 'product_comments' THEN
    SELECT count(*) INTO v_recent_count
    FROM public.product_comments
    WHERE user_id = NEW.user_id
      AND created_at > now() - interval '1 minute';
    IF v_recent_count >= 5 THEN
      RAISE EXCEPTION 'Too many comments submitted. Please wait a minute and try again.';
    END IF;
  ELSIF TG_TABLE_NAME = 'direct_messages' THEN
    SELECT count(*) INTO v_recent_count
    FROM public.direct_messages
    WHERE user_id = NEW.user_id
      AND created_at > now() - interval '1 minute';
    IF v_recent_count >= 8 THEN
      RAISE EXCEPTION 'Message rate limit reached. Please wait a moment before sending another message.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_comment_rate_limit ON public.product_comments;
CREATE TRIGGER trg_guard_comment_rate_limit
  BEFORE INSERT ON public.product_comments
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_comment_and_dm_rate_limit();

DROP TRIGGER IF EXISTS trg_guard_dm_rate_limit ON public.direct_messages;
CREATE TRIGGER trg_guard_dm_rate_limit
  BEFORE INSERT ON public.direct_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_comment_and_dm_rate_limit();

-- 5. Hide private admin_config.email from anonymous reads via restricted policy + sanitized RPC
DROP POLICY IF EXISTS "site_settings_public_read" ON public.site_settings;
CREATE POLICY "site_settings_public_read" ON public.site_settings
  FOR SELECT USING (public.is_admin());

CREATE OR REPLACE FUNCTION public.get_public_site_settings()
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (
      SELECT jsonb_build_object(
        'id', s.id,
        'site_content', s.site_content,
        'admin_config', (COALESCE(s.admin_config, '{}'::jsonb) - 'email')
      )
      FROM public.site_settings s
      WHERE s.id = 'default'
      LIMIT 1
    ),
    '{}'::jsonb
  );
$$;

GRANT EXECUTE ON FUNCTION public.get_public_site_settings() TO anon, authenticated;

-- 6. Harden increment_product_views and create_checkout_order (CSPRNG IDs, active check, input & flood validation)
CREATE OR REPLACE FUNCTION public.increment_product_views(p_product_id text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.products
  SET views = views + 1
  WHERE id = p_product_id
    AND status = 'active';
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
  v_clean_phone text;
  v_rand_bytes bytea;
  v_rand_num bigint;
  v_recent_orders integer := 0;
BEGIN
  IF p_provider NOT IN ('M-Pesa', 'Airtel Money', 'Mixx by Yas', 'Halotel') THEN
    RAISE EXCEPTION 'Unsupported mobile money provider';
  END IF;

  v_clean_phone := regexp_replace(trim(COALESCE(p_buyer_phone, '')), '[\s\-]+', '', 'g');
  IF v_clean_phone !~ '^(\+?255|0)[67]\d{8}$' THEN
    RAISE EXCEPTION 'Enter a valid Tanzanian mobile money phone number';
  END IF;

  SELECT * INTO v_prod FROM public.products WHERE id = p_product_id AND status = 'active';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product not available for purchase';
  END IF;

  -- Rapid duplicate/flood prevention per user or phone (10 seconds window)
  SELECT count(*) INTO v_recent_orders
  FROM public.orders
  WHERE product_id = p_product_id
    AND created_at > now() - interval '10 seconds'
    AND (
      (v_uid IS NOT NULL AND buyer_user_id = v_uid)
      OR buyer_phone = v_clean_phone
    );
  IF v_recent_orders > 0 THEN
    RAISE EXCEPTION 'Please wait a few seconds before submitting another checkout for this item.';
  END IF;

  SELECT COALESCE((admin_config ->> 'platformFeePercent')::numeric, 10)
  INTO v_fee_percent
  FROM public.site_settings
  WHERE id = 'default';

  v_fee_percent := LEAST(35, GREATEST(0, COALESCE(v_fee_percent, 10)));
  v_gross := GREATEST(0, COALESCE(v_prod.price_tzs, 10000));
  v_fee := round(v_gross * (v_fee_percent / 100.0))::integer;
  v_net := v_gross - v_fee;

  v_order_id := 'ord-' || replace(gen_random_uuid()::text, '-', '');
  v_rand_bytes := extensions.gen_random_bytes(4);
  v_rand_num := (
    (get_byte(v_rand_bytes, 0)::bigint << 24) |
    (get_byte(v_rand_bytes, 1)::bigint << 16) |
    (get_byte(v_rand_bytes, 2)::bigint << 8) |
    get_byte(v_rand_bytes, 3)::bigint
  ) % 90000000 + 10000000;
  v_receipt := 'DS-' || v_rand_num::text;
  v_buyer_email := auth.jwt() ->> 'email';

  INSERT INTO public.orders (
    id, receipt_code, buyer_user_id, buyer_email, product_id, product_title,
    creator_handle, buyer_phone, provider, gross_tzs, fee_tzs, net_payout_tzs, payout_status
  ) VALUES (
    v_order_id, v_receipt, v_uid, v_buyer_email, v_prod.id, v_prod.title,
    v_prod.creator_handle, v_clean_phone, p_provider, v_gross, v_fee, v_net, 'pending'
  );

  INSERT INTO public.order_items (order_id, product_id, quantity, unit_price_tzs)
  VALUES (v_order_id, v_prod.id, 1, v_gross);

  INSERT INTO public.payments (order_id, provider, phone, amount_tzs, status, receipt_code)
  VALUES (v_order_id, p_provider, v_clean_phone, v_gross, 'confirmed', v_receipt);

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
    'buyerPhone', v_clean_phone,
    'provider', p_provider,
    'grossTzs', v_gross,
    'feeTzs', v_fee,
    'netPayoutTzs', v_net,
    'payoutStatus', 'pending',
    'createdAt', to_char(now(), 'YYYY-MM-DD HH24:MI')
  );
END;
$$;

-- 7. Storage Bucket Restrictions (file size limits & allowed MIME types — blocks SVG/HTML/executables)
UPDATE storage.buckets
SET
  file_size_limit = 5242880, -- 5 MB
  allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif']
WHERE id IN ('product-covers', 'user-avatars');

UPDATE storage.buckets
SET
  file_size_limit = 52428800, -- 50 MB
  allowed_mime_types = ARRAY[
    'application/pdf',
    'application/zip',
    'application/x-zip-compressed',
    'application/octet-stream',
    'text/plain',
    'text/csv',
    'application/json',
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif',
    'audio/mpeg',
    'audio/mp4',
    'video/mp4'
  ]
WHERE id = 'product-files';

-- Allow users to update/delete their own uploaded avatar cleanly
DROP POLICY IF EXISTS "auth_manage_own_avatars" ON storage.objects;
CREATE POLICY "auth_manage_own_avatars" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'user-avatars'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "auth_delete_own_avatars" ON storage.objects;
CREATE POLICY "auth_delete_own_avatars" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'user-avatars'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
