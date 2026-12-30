-- ==============================================================================
-- Migration: 20261230135847_add_case_study_gallery_and_subtype.sql
-- Purpose:   Adds multi-discipline subtype tagging, per-project dynamic case
--            study fields (highlights, challenge, solution, impact), and
--            multi-image gallery URLs to public.projects.
-- ==============================================================================

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS project_subtype TEXT,
  ADD COLUMN IF NOT EXISTS highlights TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
  ADD COLUMN IF NOT EXISTS challenge TEXT,
  ADD COLUMN IF NOT EXISTS solution TEXT,
  ADD COLUMN IF NOT EXISTS impact TEXT,
  ADD COLUMN IF NOT EXISTS gallery_images TEXT[] NOT NULL DEFAULT '{}'::TEXT[];

CREATE INDEX IF NOT EXISTS idx_projects_project_subtype
  ON public.projects (project_subtype)
  WHERE project_subtype IS NOT NULL;
