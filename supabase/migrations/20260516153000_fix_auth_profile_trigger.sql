-- Fix Auth signup failures caused by fragile profile trigger logic.
-- Run this in Supabase SQL Editor if signup returns:
-- {"code":"unexpected_failure","message":"Database error saving new user"}

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  requested_role text;
  safe_role public.user_role;
BEGIN
  requested_role := NEW.raw_user_meta_data->>'role';

  safe_role := CASE
    WHEN requested_role IN ('student', 'parent', 'admin')
      THEN requested_role::public.user_role
    ELSE 'student'::public.user_role
  END;

  INSERT INTO public.profiles (id, full_name, avatar_url, role)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name', ''), NEW.email),
    NULLIF(NEW.raw_user_meta_data->>'avatar_url', ''),
    safe_role
  )
  ON CONFLICT (id) DO UPDATE
  SET
    full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
    avatar_url = COALESCE(EXCLUDED.avatar_url, public.profiles.avatar_url),
    updated_at = now();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;
