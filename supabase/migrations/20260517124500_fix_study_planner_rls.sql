-- Allow authenticated students to create and manage their own study plans/tasks.
-- This fixes manual task creation failing with:
-- new row violates row-level security policy for table "study_plans"

ALTER TABLE public.study_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own study plans" ON public.study_plans;
DROP POLICY IF EXISTS "Users insert own study plans" ON public.study_plans;
DROP POLICY IF EXISTS "Users update own study plans" ON public.study_plans;
DROP POLICY IF EXISTS "Users delete own study plans" ON public.study_plans;

CREATE POLICY "Users read own study plans"
ON public.study_plans
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Users insert own study plans"
ON public.study_plans
FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users update own study plans"
ON public.study_plans
FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users delete own study plans"
ON public.study_plans
FOR DELETE
TO authenticated
USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users read own study tasks" ON public.study_tasks;
DROP POLICY IF EXISTS "Users insert own study tasks" ON public.study_tasks;
DROP POLICY IF EXISTS "Users update own study tasks" ON public.study_tasks;
DROP POLICY IF EXISTS "Users delete own study tasks" ON public.study_tasks;

CREATE POLICY "Users read own study tasks"
ON public.study_tasks
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Users insert own study tasks"
ON public.study_tasks
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM public.study_plans p
    WHERE p.id = study_tasks.plan_id
      AND p.user_id = auth.uid()
  )
);

CREATE POLICY "Users update own study tasks"
ON public.study_tasks
FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users delete own study tasks"
ON public.study_tasks
FOR DELETE
TO authenticated
USING (user_id = auth.uid());
