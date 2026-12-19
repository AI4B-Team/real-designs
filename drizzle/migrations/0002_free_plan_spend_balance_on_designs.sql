CREATE OR REPLACE FUNCTION public.spend_credits(_user_id uuid, _action public.credit_action, _note text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  acct public.credit_accounts;
  cost integer;
BEGIN
  PERFORM public.ensure_credit_account(_user_id);
  cost := public.credit_cost(_action);

  -- The row lock makes concurrent calls queue here, so neither the daily
  -- allowance nor the balance can be overspent.
  SELECT * INTO acct FROM public.credit_accounts WHERE user_id = _user_id FOR UPDATE;

  IF acct.plan = 'free' THEN
    IF _action <> 'design' THEN
      RETURN jsonb_build_object('ok', false, 'reason', 'plan_required', 'cost', cost, 'balance', acct.balance);
    END IF;

    IF acct.free_used_today < 5 THEN
      UPDATE public.credit_accounts
         SET free_used_today = free_used_today + 1
       WHERE user_id = _user_id
      RETURNING * INTO acct;

      INSERT INTO public.credit_ledger (user_id, action, delta, balance_after, note)
      VALUES (_user_id, _action, 0, acct.balance, COALESCE(_note, 'free daily allowance'));

      RETURN jsonb_build_object('ok', true, 'charged', 0, 'balance', acct.balance,
                                'remaining_today', 5 - acct.free_used_today);
    END IF;

    -- Daily allowance used up: the design is paid for from the credit balance.
    IF acct.balance < cost THEN
      RETURN jsonb_build_object('ok', false, 'reason', 'insufficient_credits', 'cost', cost,
                                'balance', acct.balance, 'remaining_today', 0);
    END IF;

    UPDATE public.credit_accounts SET balance = balance - cost
     WHERE user_id = _user_id RETURNING * INTO acct;

    INSERT INTO public.credit_ledger (user_id, action, delta, balance_after, note)
    VALUES (_user_id, _action, -cost, acct.balance, _note);

    RETURN jsonb_build_object('ok', true, 'charged', cost, 'balance', acct.balance, 'remaining_today', 0);
  END IF;

  IF acct.balance < cost THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'insufficient_credits', 'cost', cost, 'balance', acct.balance);
  END IF;

  UPDATE public.credit_accounts SET balance = balance - cost
   WHERE user_id = _user_id RETURNING * INTO acct;

  INSERT INTO public.credit_ledger (user_id, action, delta, balance_after, note)
  VALUES (_user_id, _action, -cost, acct.balance, _note);

  RETURN jsonb_build_object('ok', true, 'charged', cost, 'balance', acct.balance);
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.spend_credits(uuid, public.credit_action, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.spend_credits(uuid, public.credit_action, text) TO service_role;