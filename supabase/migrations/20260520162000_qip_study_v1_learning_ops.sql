-- QIP Study V1 learning operations:
-- uploads, academic-level history, parent linking, badges, usage limits, and oral audio.

ALTER TABLE public.ai_sessions
ADD COLUMN IF NOT EXISTS academic_level public.academic_level,
ADD COLUMN IF NOT EXISTS source_file_id UUID;

CREATE TABLE IF NOT EXISTS public.learning_files (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  bucket_id TEXT NOT NULL DEFAULT 'study-materials',
  storage_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT,
  file_size INTEGER,
  extracted_text TEXT,
  purpose TEXT NOT NULL DEFAULT 'study_material',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.learning_files ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own learning files" ON public.learning_files;
CREATE POLICY "Users manage own learning files"
ON public.learning_files
FOR ALL
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

ALTER TABLE public.oral_sessions
ADD COLUMN IF NOT EXISTS learning_file_id UUID REFERENCES public.learning_files(id),
ADD COLUMN IF NOT EXISTS audio_storage_path TEXT,
ADD COLUMN IF NOT EXISTS self_reviewed BOOLEAN NOT NULL DEFAULT FALSE;

CREATE OR REPLACE FUNCTION public.link_student_to_parent(p_student_email TEXT)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_parent public.profiles%ROWTYPE;
  v_student_id UUID;
  v_student public.profiles%ROWTYPE;
BEGIN
  SELECT * INTO v_parent FROM public.profiles WHERE id = auth.uid();
  IF NOT FOUND OR v_parent.role <> 'parent' THEN
    RAISE EXCEPTION 'Only parent accounts can link students.';
  END IF;

  SELECT id INTO v_student_id
  FROM auth.users
  WHERE lower(email) = lower(trim(p_student_email))
  LIMIT 1;

  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'No student account found for that email.';
  END IF;

  UPDATE public.profiles
  SET parent_id = auth.uid(), updated_at = NOW()
  WHERE id = v_student_id
    AND role = 'student'
  RETURNING * INTO v_student;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'That account is not a student account.';
  END IF;

  RETURN v_student;
END;
$$;

GRANT EXECUTE ON FUNCTION public.link_student_to_parent(TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.award_eligible_badges(p_user_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_awarded INTEGER := 0;
  v_rows INTEGER := 0;
BEGIN
  INSERT INTO public.user_badges (user_id, badge_id)
  SELECT p_user_id, b.id
  FROM public.badges b
  JOIN public.profiles p ON p.id = p_user_id
  WHERE b.condition->>'type' = 'streak'
    AND p.streak_days >= COALESCE((b.condition->>'value')::INTEGER, 0)
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  v_awarded := v_awarded + v_rows;

  INSERT INTO public.user_badges (user_id, badge_id)
  SELECT p_user_id, b.id
  FROM public.badges b
  JOIN public.profiles p ON p.id = p_user_id
  WHERE b.condition->>'type' = 'xp_total'
    AND p.xp_total >= COALESCE((b.condition->>'value')::INTEGER, 0)
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  v_awarded := v_awarded + v_rows;

  INSERT INTO public.user_badges (user_id, badge_id)
  SELECT p_user_id, b.id
  FROM public.badges b
  WHERE b.condition->>'type' = 'quizzes_total'
    AND (
      SELECT COUNT(*) FROM public.quiz_attempts qa WHERE qa.user_id = p_user_id
    ) >= COALESCE((b.condition->>'value')::INTEGER, 0)
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  v_awarded := v_awarded + v_rows;

  INSERT INTO public.user_badges (user_id, badge_id)
  SELECT p_user_id, b.id
  FROM public.badges b
  WHERE b.condition->>'type' = 'math_total'
    AND (
      SELECT COUNT(*) FROM public.math_problems mp WHERE mp.user_id = p_user_id
    ) >= COALESCE((b.condition->>'value')::INTEGER, 0)
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  v_awarded := v_awarded + v_rows;

  INSERT INTO public.user_badges (user_id, badge_id)
  SELECT p_user_id, b.id
  FROM public.badges b
  WHERE b.condition->>'type' = 'writing_total'
    AND (
      SELECT COUNT(*) FROM public.writing_sessions ws WHERE ws.user_id = p_user_id
    ) >= COALESCE((b.condition->>'value')::INTEGER, 0)
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  v_awarded := v_awarded + v_rows;

  RETURN v_awarded;
END;
$$;

GRANT EXECUTE ON FUNCTION public.award_eligible_badges(UUID) TO authenticated, service_role;

INSERT INTO storage.buckets (id, name, public)
VALUES
  ('study-materials', 'study-materials', false),
  ('oral-recordings', 'oral-recordings', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Users upload own study materials" ON storage.objects;
CREATE POLICY "Users upload own study materials"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'study-materials'
  AND auth.uid()::TEXT = (storage.foldername(name))[1]
);

DROP POLICY IF EXISTS "Users read own study materials" ON storage.objects;
CREATE POLICY "Users read own study materials"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'study-materials'
  AND auth.uid()::TEXT = (storage.foldername(name))[1]
);

DROP POLICY IF EXISTS "Users upload own oral recordings" ON storage.objects;
CREATE POLICY "Users upload own oral recordings"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'oral-recordings'
  AND auth.uid()::TEXT = (storage.foldername(name))[1]
);

DROP POLICY IF EXISTS "Users read own oral recordings" ON storage.objects;
CREATE POLICY "Users read own oral recordings"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'oral-recordings'
  AND auth.uid()::TEXT = (storage.foldername(name))[1]
);
