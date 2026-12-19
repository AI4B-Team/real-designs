CREATE TABLE public.brand_presets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  company_name text NOT NULL,
  logo_url text,
  primary_color text NOT NULL DEFAULT '#C8102E' CHECK (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  accent_color text CHECK (accent_color IS NULL OR accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  contact_name text,
  contact_email text,
  contact_phone text,
  website_url text,
  hide_realdesigns_branding boolean NOT NULL DEFAULT false,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX brand_presets_user_default_created_idx
  ON public.brand_presets (user_id, is_default DESC, created_at DESC);

REVOKE ALL ON public.brand_presets FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.brand_presets TO authenticated;
GRANT ALL ON public.brand_presets TO service_role;

ALTER TABLE public.brand_presets ENABLE ROW LEVEL SECURITY;

CREATE POLICY brand_presets_select_own ON public.brand_presets
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY brand_presets_insert_own ON public.brand_presets
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY brand_presets_update_own ON public.brand_presets
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY brand_presets_delete_own ON public.brand_presets
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

CREATE TRIGGER brand_presets_set_updated_at
  BEFORE UPDATE ON public.brand_presets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.presentation_packages
  ADD COLUMN brand_preset_id uuid REFERENCES public.brand_presets(id) ON DELETE SET NULL;
CREATE INDEX presentation_packages_brand_preset_id_idx
  ON public.presentation_packages (brand_preset_id);

ALTER TABLE public.presentations
  ADD COLUMN brand_preset_id uuid REFERENCES public.brand_presets(id) ON DELETE SET NULL;
CREATE INDEX presentations_brand_preset_id_idx
  ON public.presentations (brand_preset_id);