-- Migration: 2026-05-14 — add branding fields to lab_config
--
-- New columns:
--   logo_url   text  NULL  — public URL of the lab logo (PNG/JPG/SVG)
--   short_name text  NULL  — short brand name shown in the sidebar
--
-- Apply via Supabase Dashboard → SQL Editor → paste this block → Run.
-- Safe to re-run: each statement uses IF NOT EXISTS.

ALTER TABLE lab_config ADD COLUMN IF NOT EXISTS logo_url text;
ALTER TABLE lab_config ADD COLUMN IF NOT EXISTS short_name text;
