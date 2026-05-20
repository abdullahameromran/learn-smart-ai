-- Reliable parent dashboard summaries for linked students.
-- Uses SECURITY DEFINER so parents can see the linked child's aggregate learning data
-- without depending on every table's individual parent RLS policy being present.

CREATE OR REPLACE FUNCTION public.get_linked_student_summaries()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result JSONB;
BEGIN
  SELECT COALESCE(
    JSONB_AGG(
      JSONB_BUILD_OBJECT(
        'profile', TO_JSONB(p),
        'sessionCount', (
          SELECT COUNT(*)
          FROM public.ai_sessions s
          WHERE s.user_id = p.id
        ),
        'xpTotal', GREATEST(
          COALESCE(p.xp_total, 0),
          COALESCE((
            SELECT SUM(s.xp_earned)
            FROM public.ai_sessions s
            WHERE s.user_id = p.id
          ), 0)
        ),
        'minutesThisWeek', COALESCE((
          SELECT SUM(ds.minutes_studied)
          FROM public.daily_stats ds
          WHERE ds.user_id = p.id
            AND ds.stat_date >= CURRENT_DATE - INTERVAL '6 days'
        ), 0),
        'tasksDue', (
          SELECT COUNT(*)
          FROM public.study_tasks t
          WHERE t.user_id = p.id
            AND t.completed = FALSE
            AND (t.due_date IS NULL OR t.due_date >= CURRENT_DATE)
        ),
        'lastActiveAt', (
          SELECT MAX(s.created_at)
          FROM public.ai_sessions s
          WHERE s.user_id = p.id
        ),
        'recentSessions', COALESCE((
          SELECT JSONB_AGG(TO_JSONB(recent_session))
          FROM (
            SELECT id, type, subject, academic_level, title, xp_earned, created_at
            FROM public.ai_sessions s
            WHERE s.user_id = p.id
            ORDER BY created_at DESC
            LIMIT 6
          ) recent_session
        ), '[]'::JSONB),
        'upcomingTasks', COALESCE((
          SELECT JSONB_AGG(TO_JSONB(upcoming_task))
          FROM (
            SELECT id, title, description, subject, due_date, due_time, duration_min, completed, priority
            FROM public.study_tasks t
            WHERE t.user_id = p.id
              AND t.completed = FALSE
              AND (t.due_date IS NULL OR t.due_date >= CURRENT_DATE)
            ORDER BY due_date ASC NULLS LAST, priority DESC
            LIMIT 6
          ) upcoming_task
        ), '[]'::JSONB)
      )
      ORDER BY p.created_at DESC
    ),
    '[]'::JSONB
  )
  INTO v_result
  FROM public.profiles p
  WHERE p.parent_id = auth.uid()
    AND p.role::TEXT = 'student';

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_linked_student_summaries() TO authenticated;
