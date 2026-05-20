-- Enterprise/contact-sales requests for QIP Study.

CREATE TABLE IF NOT EXISTS public.enterprise_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  contact_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  phone TEXT,
  organization_name TEXT NOT NULL,
  organization_type TEXT,
  role_title TEXT,
  student_count INTEGER,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role::text = 'admin'
  );
$$;

ALTER TABLE public.enterprise_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users create enterprise requests" ON public.enterprise_requests;
CREATE POLICY "Users create enterprise requests"
ON public.enterprise_requests
FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Admins read enterprise requests" ON public.enterprise_requests;
CREATE POLICY "Admins read enterprise requests"
ON public.enterprise_requests
FOR SELECT
TO authenticated
USING (public.is_current_user_admin());

DROP POLICY IF EXISTS "Admins update enterprise requests" ON public.enterprise_requests;
CREATE POLICY "Admins update enterprise requests"
ON public.enterprise_requests
FOR UPDATE
TO authenticated
USING (public.is_current_user_admin())
WITH CHECK (public.is_current_user_admin());

CREATE INDEX IF NOT EXISTS enterprise_requests_status_created_idx
ON public.enterprise_requests (status, created_at DESC);
