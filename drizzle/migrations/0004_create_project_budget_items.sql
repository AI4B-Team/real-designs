CREATE TABLE public.project_budget_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  room_name text NOT NULL DEFAULT 'General',
  category text NOT NULL DEFAULT 'Other' CHECK (category IN ('Flooring', 'Paint & Finishes', 'Kitchen', 'Bath', 'Lighting', 'Furniture & Staging', 'Exterior & Curb Appeal', 'Labor & Permits', 'Other')),
  item_name text NOT NULL,
  estimated_cents integer NOT NULL DEFAULT 0 CHECK (estimated_cents >= 0),
  actual_cents integer CHECK (actual_cents IS NULL OR actual_cents >= 0),
  vendor text,
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'quoted', 'approved', 'purchased', 'completed')),
  notes text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX project_budget_items_user_property_sort_idx
  ON public.project_budget_items (user_id, property_id, sort_order);
CREATE INDEX project_budget_items_property_idx
  ON public.project_budget_items (property_id);

REVOKE ALL ON public.project_budget_items FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_budget_items TO authenticated;
GRANT ALL ON public.project_budget_items TO service_role;

ALTER TABLE public.project_budget_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY project_budget_items_select_own ON public.project_budget_items
  FOR SELECT TO authenticated
  USING (
    user_id = (select auth.uid())
    AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (select auth.uid()))
  );

CREATE POLICY project_budget_items_insert_own ON public.project_budget_items
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (select auth.uid()))
  );

CREATE POLICY project_budget_items_update_own ON public.project_budget_items
  FOR UPDATE TO authenticated
  USING (
    user_id = (select auth.uid())
    AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (select auth.uid()))
  )
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (select auth.uid()))
  );

CREATE POLICY project_budget_items_delete_own ON public.project_budget_items
  FOR DELETE TO authenticated
  USING (
    user_id = (select auth.uid())
    AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (select auth.uid()))
  );

CREATE TRIGGER project_budget_items_set_updated_at
  BEFORE UPDATE ON public.project_budget_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();