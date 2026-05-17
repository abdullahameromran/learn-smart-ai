-- ============================================================
-- FUNCTIONS, TRIGGERS & VIEWS
-- Run after 02_rls_policies.sql
-- ============================================================

-- ──────────────────────────────────────────────────────────
-- AUTO-CREATE PROFILE ON SIGNUP
-- ──────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.raw_user_meta_data->>'avatar_url',
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'student')
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ──────────────────────────────────────────────────────────
-- UPDATED_AT TRIGGER  (reusable)
-- ──────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Apply to all tables with updated_at
DO $$ DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles','ai_sessions','writing_sessions',
    'flashcard_decks','study_plans'
  ] LOOP
    EXECUTE format(
      'CREATE TRIGGER trg_updated_at BEFORE UPDATE ON public.%I
       FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()', t);
  END LOOP;
END $$;

-- ──────────────────────────────────────────────────────────
-- AWARD XP  (called by Edge Functions / triggers)
-- ──────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.award_xp(
  p_user_id   UUID,
  p_amount    INTEGER,
  p_reason    TEXT,
  p_session_id UUID DEFAULT NULL
)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  -- log transaction
  INSERT INTO public.xp_transactions (user_id, amount, reason, session_id)
  VALUES (p_user_id, p_amount, p_reason, p_session_id);

  -- update profile total
  UPDATE public.profiles
  SET xp_total = xp_total + p_amount
  WHERE id = p_user_id;

  -- update today's daily_stats
  INSERT INTO public.daily_stats (user_id, stat_date, xp_earned)
  VALUES (p_user_id, CURRENT_DATE, p_amount)
  ON CONFLICT (user_id, stat_date)
  DO UPDATE SET xp_earned = daily_stats.xp_earned + EXCLUDED.xp_earned;
END;
$$;

-- ──────────────────────────────────────────────────────────
-- UPDATE STREAK  (call once per day on first session)
-- ──────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.update_streak(p_user_id UUID)
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_last_date  DATE;
  v_streak     INTEGER;
BEGIN
  SELECT streak_last_date, streak_days
    INTO v_last_date, v_streak
    FROM public.profiles WHERE id = p_user_id;

  IF v_last_date = CURRENT_DATE THEN
    RETURN v_streak;  -- already updated today
  ELSIF v_last_date = CURRENT_DATE - 1 THEN
    v_streak := v_streak + 1;
  ELSE
    v_streak := 1;    -- streak broken
  END IF;

  UPDATE public.profiles
  SET streak_days = v_streak,
      streak_last_date = CURRENT_DATE
  WHERE id = p_user_id;

  RETURN v_streak;
END;
$$;

-- ──────────────────────────────────────────────────────────
-- COMPLETE QUIZ ATTEMPT  (score + XP)
-- ──────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.complete_quiz_attempt(
  p_attempt_id UUID,
  p_answers    JSONB  -- {question_id: "user_answer", ...}
)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_attempt   public.quiz_attempts%ROWTYPE;
  v_quiz      public.quizzes%ROWTYPE;
  v_correct   INTEGER := 0;
  v_total     INTEGER := 0;
  v_score     NUMERIC(5,2);
  v_xp        INTEGER;
  v_q         RECORD;
BEGIN
  SELECT * INTO v_attempt FROM public.quiz_attempts WHERE id = p_attempt_id;
  SELECT * INTO v_quiz    FROM public.quizzes WHERE id = v_attempt.quiz_id;

  FOR v_q IN
    SELECT id, correct_answer, points FROM public.quiz_questions
    WHERE quiz_id = v_quiz.id
  LOOP
    v_total := v_total + v_q.points;
    IF lower(trim(p_answers->>(v_q.id::TEXT))) = lower(trim(v_q.correct_answer)) THEN
      v_correct := v_correct + v_q.points;
    END IF;
  END LOOP;

  v_score := CASE WHEN v_total > 0 THEN (v_correct::NUMERIC / v_total) * 100 ELSE 0 END;
  v_xp    := GREATEST(10, ROUND(v_score / 5)::INTEGER);  -- 10–20 XP

  UPDATE public.quiz_attempts
  SET answers      = p_answers,
      score        = v_score,
      max_score    = v_total,
      completed_at = NOW()
  WHERE id = p_attempt_id;

  -- update daily stats
  INSERT INTO public.daily_stats (user_id, stat_date, quizzes_taken, avg_quiz_score)
  VALUES (v_attempt.user_id, CURRENT_DATE, 1, v_score)
  ON CONFLICT (user_id, stat_date) DO UPDATE
  SET quizzes_taken  = daily_stats.quizzes_taken + 1,
      avg_quiz_score = (daily_stats.avg_quiz_score + EXCLUDED.avg_quiz_score) / 2;

  PERFORM public.award_xp(v_attempt.user_id, v_xp, 'Quiz completed');
  PERFORM public.update_streak(v_attempt.user_id);

  RETURN jsonb_build_object('score', v_score, 'correct', v_correct, 'total', v_total, 'xp', v_xp);
END;
$$;

-- ──────────────────────────────────────────────────────────
-- FLASHCARD REVIEW  (SM-2 spaced repetition)
-- ──────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.review_flashcard(
  p_user_id UUID,
  p_card_id UUID,
  p_quality SMALLINT  -- 0-5 (SM-2 scale)
)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_prog  public.flashcard_progress%ROWTYPE;
  v_ef    NUMERIC(4,2);
  v_int   INTEGER;
  v_reps  INTEGER;
BEGIN
  SELECT * INTO v_prog
  FROM public.flashcard_progress
  WHERE user_id = p_user_id AND card_id = p_card_id;

  IF NOT FOUND THEN
    INSERT INTO public.flashcard_progress (user_id, card_id, last_quality)
    VALUES (p_user_id, p_card_id, p_quality);
    RETURN;
  END IF;

  -- SM-2 algorithm
  v_ef   := GREATEST(1.3, v_prog.ease_factor + (0.1 - (5-p_quality)*(0.08 + (5-p_quality)*0.02)));
  v_reps := CASE WHEN p_quality >= 3 THEN v_prog.repetitions + 1 ELSE 0 END;
  v_int  := CASE
    WHEN p_quality < 3  THEN 1
    WHEN v_reps = 1     THEN 1
    WHEN v_reps = 2     THEN 6
    ELSE ROUND(v_prog.interval_days * v_ef)
  END;

  UPDATE public.flashcard_progress SET
    ease_factor  = v_ef,
    interval_days = v_int,
    repetitions  = v_reps,
    next_review  = CURRENT_DATE + v_int,
    last_quality = p_quality,
    updated_at   = NOW()
  WHERE user_id = p_user_id AND card_id = p_card_id;
END;
$$;

-- ──────────────────────────────────────────────────────────
-- FLASHCARD DECK CARD COUNT TRIGGER
-- ──────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.sync_deck_card_count()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  UPDATE public.flashcard_decks
  SET card_count = (SELECT COUNT(*) FROM public.flashcards WHERE deck_id = COALESCE(NEW.deck_id, OLD.deck_id))
  WHERE id = COALESCE(NEW.deck_id, OLD.deck_id);
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER trg_flashcard_count
  AFTER INSERT OR DELETE ON public.flashcards
  FOR EACH ROW EXECUTE FUNCTION public.sync_deck_card_count();

-- ──────────────────────────────────────────────────────────
-- VIEWS
-- ──────────────────────────────────────────────────────────

-- Student dashboard summary
CREATE OR REPLACE VIEW public.student_summary AS
SELECT
  p.id,
  p.full_name,
  p.grade_level,
  p.xp_total,
  p.streak_days,
  -- last 7 days activity
  (SELECT COALESCE(SUM(minutes_studied),0)
   FROM public.daily_stats ds
   WHERE ds.user_id = p.id AND ds.stat_date >= CURRENT_DATE - 6) AS minutes_last_7d,
  (SELECT COALESCE(SUM(sessions_count),0)
   FROM public.daily_stats ds
   WHERE ds.user_id = p.id AND ds.stat_date >= CURRENT_DATE - 6) AS sessions_last_7d,
  (SELECT COALESCE(AVG(avg_quiz_score),0)
   FROM public.daily_stats ds
   WHERE ds.user_id = p.id AND ds.stat_date >= CURRENT_DATE - 6) AS avg_quiz_last_7d,
  -- counts
  (SELECT COUNT(*) FROM public.flashcard_decks fd WHERE fd.user_id = p.id) AS deck_count,
  (SELECT COUNT(*) FROM public.study_tasks st
   WHERE st.user_id = p.id AND st.due_date = CURRENT_DATE AND NOT st.completed) AS tasks_due_today,
  (SELECT COUNT(*) FROM public.user_badges ub WHERE ub.user_id = p.id) AS badge_count
FROM public.profiles p
WHERE p.role = 'student';

-- Flashcards due for review today
CREATE OR REPLACE VIEW public.cards_due_today AS
SELECT
  fc.id AS card_id,
  fc.deck_id,
  fd.title AS deck_title,
  fc.front,
  fc.back,
  fc.hint,
  fp.user_id,
  fp.ease_factor,
  fp.interval_days,
  fp.last_quality
FROM public.flashcard_progress fp
JOIN public.flashcards fc ON fc.id = fp.card_id
JOIN public.flashcard_decks fd ON fd.id = fc.deck_id
WHERE fp.next_review <= CURRENT_DATE;

-- Leaderboard (top 20 by XP this week)
CREATE OR REPLACE VIEW public.weekly_leaderboard AS
SELECT
  p.id,
  p.full_name,
  p.avatar_url,
  COALESCE(SUM(ds.xp_earned), 0) AS xp_this_week,
  p.streak_days
FROM public.profiles p
LEFT JOIN public.daily_stats ds
  ON ds.user_id = p.id
  AND ds.stat_date >= date_trunc('week', CURRENT_DATE)
WHERE p.role = 'student'
GROUP BY p.id, p.full_name, p.avatar_url, p.streak_days
ORDER BY xp_this_week DESC
LIMIT 20;