-- Allow enterprise/contact-sales requests to be submitted from the app while
-- keeping read/update access limited to admins.

ALTER TABLE public.enterprise_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users create enterprise requests" ON public.enterprise_requests;
DROP POLICY IF EXISTS "Anyone can create enterprise requests" ON public.enterprise_requests;

CREATE POLICY "Anyone can create enterprise requests"
ON public.enterprise_requests
FOR INSERT
TO anon, authenticated
WITH CHECK (
  contact_name IS NOT NULL
  AND contact_email IS NOT NULL
  AND organization_name IS NOT NULL
  AND message IS NOT NULL
  AND (user_id IS NULL OR user_id = auth.uid())
);
