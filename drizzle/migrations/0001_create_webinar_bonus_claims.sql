CREATE TABLE public.webinar_bonus_claims (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  credits integer NOT NULL,
  claimed_at timestamptz NOT NULL DEFAULT now()
);

REVOKE ALL ON public.webinar_bonus_claims FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.webinar_bonus_claims TO service_role;
ALTER TABLE public.webinar_bonus_claims ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.claim_webinar_bonus(_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _bonus constant integer := 25;
  _inserted integer;
  _result jsonb;
  _acct public.credit_accounts;
BEGIN
  IF _user_id IS NULL THEN
    RAISE EXCEPTION 'claim_webinar_bonus: user id is required';
  END IF;

  -- The primary key decides the winner: a concurrent second call waits here,
  -- then inserts nothing once the first call commits.
  INSERT INTO public.webinar_bonus_claims (user_id, credits)
  VALUES (_user_id, _bonus)
  ON CONFLICT (user_id) DO NOTHING;
  GET DIAGNOSTICS _inserted = ROW_COUNT;

  IF _inserted = 1 THEN
    _result := public.grant_credits(_user_id, _bonus, 'grant'::public.credit_action, 'webinar_bonus');
    IF COALESCE((_result->>'ok')::boolean, false) IS NOT TRUE THEN
      -- Roll the claim row back with the failed grant so it can be retried.
      RAISE EXCEPTION 'claim_webinar_bonus: credit grant failed';
    END IF;
    RETURN jsonb_build_object('granted', true, 'already_claimed', false, 'balance', (_result->>'balance')::integer);
  END IF;

  _acct := public.ensure_credit_account(_user_id);
  RETURN jsonb_build_object('granted', false, 'already_claimed', true, 'balance', _acct.balance);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.claim_webinar_bonus(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_webinar_bonus(uuid) TO service_role;