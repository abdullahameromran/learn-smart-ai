-- Backfill usage limits for accounts created before daily_ai_limit existed.

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS daily_ai_limit INTEGER NOT NULL DEFAULT 5;

UPDATE public.profiles
SET daily_ai_limit = 5
WHERE daily_ai_limit IS NULL
  OR daily_ai_limit < 1;

ALTER TABLE public.profiles
ALTER COLUMN daily_ai_limit SET DEFAULT 5,
ALTER COLUMN daily_ai_limit SET NOT NULL;
