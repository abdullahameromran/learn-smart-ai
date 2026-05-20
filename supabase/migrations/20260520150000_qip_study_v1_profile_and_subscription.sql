-- QIP Study V1 profile and subscription foundations.
-- Adds academic-level personalization and subscription plan state used by the app.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'academic_level') THEN
    CREATE TYPE public.academic_level AS ENUM (
      'elementary_school',
      'middle_school',
      'high_school',
      'college_university',
      'certification_bootcamp'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'subscription_plan') THEN
    CREATE TYPE public.subscription_plan AS ENUM (
      'free',
      'pro_student',
      'premium_ai_coach',
      'family',
      'enterprise'
    );
  END IF;
END $$;

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS academic_level public.academic_level DEFAULT 'high_school',
ADD COLUMN IF NOT EXISTS subscription_plan public.subscription_plan NOT NULL DEFAULT 'free',
ADD COLUMN IF NOT EXISTS subscription_status TEXT NOT NULL DEFAULT 'inactive',
ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT,
ADD COLUMN IF NOT EXISTS daily_ai_limit INTEGER NOT NULL DEFAULT 5;

UPDATE public.profiles
SET academic_level = CASE
  WHEN grade_level IS NULL THEN COALESCE(academic_level, 'high_school'::public.academic_level)
  WHEN grade_level <= 5 THEN 'elementary_school'::public.academic_level
  WHEN grade_level <= 8 THEN 'middle_school'::public.academic_level
  WHEN grade_level <= 13 THEN 'high_school'::public.academic_level
  ELSE 'college_university'::public.academic_level
END
WHERE academic_level IS NULL;

CREATE TABLE IF NOT EXISTS public.subscription_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  stripe_event_id TEXT UNIQUE,
  plan public.subscription_plan,
  status TEXT,
  payload JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.subscription_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own subscription events" ON public.subscription_events;
CREATE POLICY "Users read own subscription events"
ON public.subscription_events
FOR SELECT
TO authenticated
USING (user_id = auth.uid());
