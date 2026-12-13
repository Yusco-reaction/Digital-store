-- Expand Most Popular Post slots (#1 - #8), Listing Types (7 kinds), and Realtime Categories sync

ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_kind_check;
ALTER TABLE public.products
  ADD CONSTRAINT products_kind_check
  CHECK (kind IN ('product', 'service', 'course', 'software', 'template', 'package', 'consultation'));

ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_trending_rank_check;
ALTER TABLE public.products
  ADD CONSTRAINT products_trending_rank_check
  CHECK (trending_rank IS NULL OR (trending_rank >= 1 AND trending_rank <= 8));

-- Populate slots #4, #5, #6 when still vacant so desktop displays 6 Most Popular items right away
UPDATE public.products
SET trending_rank = 4
WHERE id = 'turnitin-plagiarism-ai-checker'
  AND trending_rank IS NULL
  AND NOT EXISTS (SELECT 1 FROM public.products WHERE trending_rank = 4);

UPDATE public.products
SET trending_rank = 5
WHERE id = 'smartphone-graphics-design-course'
  AND trending_rank IS NULL
  AND NOT EXISTS (SELECT 1 FROM public.products WHERE trending_rank = 5);

UPDATE public.products
SET trending_rank = 6
WHERE id = 'mbinu-za-kuuza-zaidi'
  AND trending_rank IS NULL
  AND NOT EXISTS (SELECT 1 FROM public.products WHERE trending_rank = 6);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.categories; EXCEPTION WHEN duplicate_object THEN NULL; END;
  END IF;
END;
$$;

NOTIFY pgrst, 'reload schema';
