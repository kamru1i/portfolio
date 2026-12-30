-- ==============================================================================
-- Migration: 20261230154127_add_analytics_and_inquiry_notes.sql
-- Purpose:
--   1. Adds private `admin_notes` column to `public.contact_inquiries` (P3-E).
--   2. Adds lightweight privacy-friendly `public.portfolio_analytics` table
--      plus a SECURITY DEFINER RPC `increment_portfolio_metric` so public
--      visitors can increment counters without read/write table access (P3-D).
-- ==============================================================================

ALTER TABLE public.contact_inquiries
  ADD COLUMN IF NOT EXISTS admin_notes TEXT;

CREATE TABLE IF NOT EXISTS public.portfolio_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL CHECK (event_type IN ('project_view', 'video_play', 'cv_download')),
  target_key TEXT NOT NULL,
  target_label TEXT,
  target_type TEXT,
  total_count BIGINT NOT NULL DEFAULT 0,
  last_event_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_portfolio_analytics_event_target UNIQUE (event_type, target_key)
);

CREATE INDEX IF NOT EXISTS idx_portfolio_analytics_event_count
  ON public.portfolio_analytics (event_type, total_count DESC);

ALTER TABLE public.portfolio_analytics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can read portfolio analytics" ON public.portfolio_analytics;
CREATE POLICY "Admins can read portfolio analytics"
  ON public.portfolio_analytics
  FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can manage portfolio analytics" ON public.portfolio_analytics;
CREATE POLICY "Admins can manage portfolio analytics"
  ON public.portfolio_analytics
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE OR REPLACE FUNCTION public.increment_portfolio_metric(
  p_event_type TEXT,
  p_target_key TEXT,
  p_target_label TEXT DEFAULT NULL,
  p_target_type TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_clean_key TEXT;
  v_clean_label TEXT;
  v_clean_type TEXT;
BEGIN
  IF p_event_type NOT IN ('project_view', 'video_play', 'cv_download') THEN
    RAISE EXCEPTION 'Invalid analytics event type';
  END IF;

  v_clean_key := left(trim(coalesce(p_target_key, '')), 160);
  IF v_clean_key = '' THEN
    RAISE EXCEPTION 'Analytics target key is required';
  END IF;

  v_clean_label := NULLIF(left(trim(coalesce(p_target_label, '')), 200), '');
  v_clean_type := NULLIF(left(trim(coalesce(p_target_type, '')), 40), '');

  INSERT INTO public.portfolio_analytics (
    event_type,
    target_key,
    target_label,
    target_type,
    total_count,
    last_event_at
  )
  VALUES (
    p_event_type,
    v_clean_key,
    v_clean_label,
    v_clean_type,
    1,
    now()
  )
  ON CONFLICT (event_type, target_key)
  DO UPDATE SET
    total_count = public.portfolio_analytics.total_count + 1,
    target_label = COALESCE(EXCLUDED.target_label, public.portfolio_analytics.target_label),
    target_type = COALESCE(EXCLUDED.target_type, public.portfolio_analytics.target_type),
    last_event_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.increment_portfolio_metric(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_portfolio_metric(TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
