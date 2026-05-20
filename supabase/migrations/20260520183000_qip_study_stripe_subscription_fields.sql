-- Stripe subscription sync fields for checkout + webhook integration.

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT,
ADD COLUMN IF NOT EXISTS subscription_current_period_end TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS profiles_stripe_customer_id_idx
ON public.profiles (stripe_customer_id);

CREATE INDEX IF NOT EXISTS profiles_stripe_subscription_id_idx
ON public.profiles (stripe_subscription_id);
