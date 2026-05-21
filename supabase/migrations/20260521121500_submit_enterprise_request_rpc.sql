-- Submit enterprise/contact-sales requests through a narrow RPC so the browser
-- does not depend on direct table INSERT policies.

CREATE OR REPLACE FUNCTION public.submit_enterprise_request(
  p_contact_name TEXT,
  p_contact_email TEXT,
  p_phone TEXT,
  p_organization_name TEXT,
  p_organization_type TEXT,
  p_role_title TEXT,
  p_student_count INTEGER,
  p_message TEXT
)
RETURNS public.enterprise_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_request public.enterprise_requests;
BEGIN
  IF NULLIF(TRIM(p_contact_name), '') IS NULL
    OR NULLIF(TRIM(p_contact_email), '') IS NULL
    OR NULLIF(TRIM(p_organization_name), '') IS NULL
    OR NULLIF(TRIM(p_message), '') IS NULL
  THEN
    RAISE EXCEPTION 'Contact name, email, organization, and request details are required.';
  END IF;

  INSERT INTO public.enterprise_requests (
    user_id,
    contact_name,
    contact_email,
    phone,
    organization_name,
    organization_type,
    role_title,
    student_count,
    message
  )
  VALUES (
    auth.uid(),
    TRIM(p_contact_name),
    TRIM(p_contact_email),
    NULLIF(TRIM(COALESCE(p_phone, '')), ''),
    TRIM(p_organization_name),
    NULLIF(TRIM(COALESCE(p_organization_type, '')), ''),
    NULLIF(TRIM(COALESCE(p_role_title, '')), ''),
    p_student_count,
    TRIM(p_message)
  )
  RETURNING * INTO new_request;

  RETURN new_request;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_enterprise_request(
  TEXT,
  TEXT,
  TEXT,
  TEXT,
  TEXT,
  TEXT,
  INTEGER,
  TEXT
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.submit_enterprise_request(
  TEXT,
  TEXT,
  TEXT,
  TEXT,
  TEXT,
  TEXT,
  INTEGER,
  TEXT
) TO anon, authenticated;
