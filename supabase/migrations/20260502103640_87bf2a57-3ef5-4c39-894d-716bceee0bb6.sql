-- ============================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Run after 01_schema.sql
-- ============================================================

-- ──────────────────────────────────────────────────────────
-- HELPERS
-- ──────────────────────────────────────────────────────────
-- Convenience function: get current user's role
CREATE OR REPLACE FUNCTION auth.user_role()
RETURNS user_role LANGUAGE sql STABLE AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid()
$$;

-- Is current user the parent of a given student?
CREATE OR REPLACE FUNCTION auth.is_parent_of(student_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = student_id AND parent_id = auth.uid()
  )
$$;

-- ──────────────────────────────────────────────────────────
-- ENABLE RLS ON ALL TABLES
-- ──────────────────────────────────────────────────────────
ALTER TABLE public.profiles           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topics             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_sessions        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homework_sessions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.writing_sessions   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.writing_revisions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.math_problems      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcard_decks    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcards         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcard_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_plans        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_tasks        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.oral_sessions      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.badges             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_badges        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xp_transactions    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_stats        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_alerts      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_sessions     ENABLE ROW LEVEL SECURITY;

-- ──────────────────────────────────────────────────────────
-- PROFILES
-- ──────────────────────────────────────────────────────────
CREATE POLICY "Users read own profile"
  ON public.profiles FOR SELECT
  USING (id = auth.uid() OR auth.is_parent_of(id) OR auth.user_role() = 'admin');

CREATE POLICY "Users update own profile"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid());

CREATE POLICY "Users insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (id = auth.uid());

-- ──────────────────────────────────────────────────────────
-- TOPICS  (public read, admin write)
-- ──────────────────────────────────────────────────────────
CREATE POLICY "Topics are publicly readable"
  ON public.topics FOR SELECT USING (TRUE);

CREATE POLICY "Admins manage topics"
  ON public.topics FOR ALL
  USING (auth.user_role() = 'admin');

-- ──────────────────────────────────────────────────────────
-- AI SESSIONS
-- ──────────────────────────────────────────────────────────
CREATE POLICY "Users manage own sessions"
  ON public.ai_sessions FOR ALL
  USING (user_id = auth.uid());

CREATE POLICY "Parents read child sessions"
  ON public.ai_sessions FOR SELECT
  USING (auth.is_parent_of(user_id));

CREATE POLICY "Admins read all sessions"
  ON public.ai_sessions FOR SELECT
  USING (auth.user_role() = 'admin');

-- ──────────────────────────────────────────────────────────
-- MESSAGES
-- ──────────────────────────────────────────────────────────
CREATE POLICY "Users manage messages in own sessions"
  ON public.messages FOR ALL
  USING (
    session_id IN (
      SELECT id FROM public.ai_sessions WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Parents read child messages"
  ON public.messages FOR SELECT
  USING (
    session_id IN (
      SELECT id FROM public.ai_sessions WHERE auth.is_parent_of(user_id)
    )
  );

-- ──────────────────────────────────────────────────────────
-- HOMEWORK SESSIONS
-- ──────────────────────────────────────────────────────────
CREATE POLICY "Users manage own homework"
  ON public.homework_sessions FOR ALL
  USING (user_id = auth.uid());

CREATE POLICY "Parents read child homework"
  ON public.homework_sessions FOR SELECT
  USING (auth.is_parent_of(user_id));

-- ──────────────────────────────────────────────────────────
-- QUIZZES
-- ──────────────────────────────────────────────────────────
CREATE POLICY "Users manage own quizzes"
  ON public.quizzes FOR ALL
  USING (user_id = auth.uid());

CREATE POLICY "Users read public quizzes"
  ON public.quizzes FOR SELECT
  USING (TRUE);  -- All quizzes readable; restrict via app logic if needed

-- ──────────────────────────────────────────────────────────
-- QUIZ QUESTIONS  (accessible if you can access the quiz)
-- ──────────────────────────────────────────────────────────
CREATE POLICY "Quiz questions readable by quiz owner"
  ON public.quiz_questions FOR ALL
  USING (
    quiz_id IN (SELECT id FROM public.quizzes WHERE user_id = auth.uid())
  );

-- ──────────────────────────────────────────────────────────
-- QUIZ ATTEMPTS
-- ──────────────────────────────────────────────────────────
CREATE POLICY "Users manage own attempts"
  ON public.quiz_attempts FOR ALL
  USING (user_id = auth.uid());

CREATE POLICY "Parents read child attempts"
  ON public.quiz_attempts FOR SELECT
  USING (auth.is_parent_of(user_id));

-- ──────────────────────────────────────────────────────────
-- WRITING SESSIONS
-- ──────────────────────────────────────────────────────────
CREATE POLICY "Users manage own writing"
  ON public.writing_sessions FOR ALL
  USING (user_id = auth.uid());

CREATE POLICY "Parents read child writing"
  ON public.writing_sessions FOR SELECT
  USING (auth.is_parent_of(user_id));

-- ──────────────────────────────────────────────────────────
-- WRITING REVISIONS
-- ──────────────────────────────────────────────────────────
CREATE POLICY "Users manage own revisions"
  ON public.writing_revisions FOR ALL
  USING (
    writing_id IN (SELECT id FROM public.writing_sessions WHERE user_id = auth.uid())
  );

-- ──────────────────────────────────────────────────────────
-- MATH PROBLEMS
-- ──────────────────────────────────────────────────────────
CREATE POLICY "Users manage own math problems"
  ON public.math_problems FOR ALL
  USING (user_id = auth.uid());

CREATE POLICY "Parents read child math"
  ON public.math_problems FOR SELECT
  USING (auth.is_parent_of(user_id));

-- ──────────────────────────────────────────────────────────
-- FLASHCARD DECKS
-- ──────────────────────────────────────────────────────────
CREATE POLICY "Users manage own decks"
  ON public.flashcard_decks FOR ALL
  USING (user_id = auth.uid());

CREATE POLICY "Public decks readable by everyone"
  ON public.flashcard_decks FOR SELECT
  USING (is_public = TRUE OR user_id = auth.uid());

-- ──────────────────────────────────────────────────────────
-- FLASHCARDS
-- ──────────────────────────────────────────────────────────
CREATE POLICY "Cards readable if deck is accessible"
  ON public.flashcards FOR SELECT
  USING (
    deck_id IN (
      SELECT id FROM public.flashcard_decks
      WHERE user_id = auth.uid() OR is_public = TRUE
    )
  );

CREATE POLICY "Users insert cards in own decks"
  ON public.flashcards FOR INSERT
  WITH CHECK (
    deck_id IN (SELECT id FROM public.flashcard_decks WHERE user_id = auth.uid())
  );

CREATE POLICY "Users update cards in own decks"
  ON public.flashcards FOR UPDATE
  USING (
    deck_id IN (SELECT id FROM public.flashcard_decks WHERE user_id = auth.uid())
  )
  WITH CHECK (
    deck_id IN (SELECT id FROM public.flashcard_decks WHERE user_id = auth.uid())
  );

CREATE POLICY "Users delete cards in own decks"
  ON public.flashcards FOR DELETE
  USING (
    deck_id IN (SELECT id FROM public.flashcard_decks WHERE user_id = auth.uid())
  );

-- ──────────────────────────────────────────────────────────
-- FLASHCARD PROGRESS
-- ──────────────────────────────────────────────────────────
CREATE POLICY "Users manage own progress"
  ON public.flashcard_progress FOR ALL
  USING (user_id = auth.uid());

-- ──────────────────────────────────────────────────────────
-- STUDY PLANS & TASKS
-- ──────────────────────────────────────────────────────────
CREATE POLICY "Users manage own study plans"
  ON public.study_plans FOR ALL
  USING (user_id = auth.uid());

CREATE POLICY "Parents read child study plans"
  ON public.study_plans FOR SELECT
  USING (auth.is_parent_of(user_id));

CREATE POLICY "Users manage own tasks"
  ON public.study_tasks FOR ALL
  USING (user_id = auth.uid());

CREATE POLICY "Parents read child tasks"
  ON public.study_tasks FOR SELECT
  USING (auth.is_parent_of(user_id));

-- ──────────────────────────────────────────────────────────
-- ORAL SESSIONS
-- ──────────────────────────────────────────────────────────
CREATE POLICY "Users manage own oral sessions"
  ON public.oral_sessions FOR ALL
  USING (user_id = auth.uid());

-- ──────────────────────────────────────────────────────────
-- BADGES  (public read)
-- ──────────────────────────────────────────────────────────
CREATE POLICY "Badges publicly readable"
  ON public.badges FOR SELECT USING (TRUE);

CREATE POLICY "Admins manage badges"
  ON public.badges FOR ALL
  USING (auth.user_role() = 'admin');

-- ──────────────────────────────────────────────────────────
-- USER BADGES
-- ──────────────────────────────────────────────────────────
CREATE POLICY "Users read own badges"
  ON public.user_badges FOR SELECT
  USING (user_id = auth.uid() OR auth.is_parent_of(user_id));

CREATE POLICY "System inserts badges"
  ON public.user_badges FOR INSERT
  WITH CHECK (TRUE);  -- controlled via service_role in Edge Functions

-- ──────────────────────────────────────────────────────────
-- XP TRANSACTIONS
-- ──────────────────────────────────────────────────────────
CREATE POLICY "Users read own XP"
  ON public.xp_transactions FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Parents read child XP"
  ON public.xp_transactions FOR SELECT
  USING (auth.is_parent_of(user_id));

-- ──────────────────────────────────────────────────────────
-- DAILY STATS
-- ──────────────────────────────────────────────────────────
CREATE POLICY "Users read own stats"
  ON public.daily_stats FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Parents read child stats"
  ON public.daily_stats FOR SELECT
  USING (auth.is_parent_of(user_id));

-- ──────────────────────────────────────────────────────────
-- PARENT ALERTS
-- ──────────────────────────────────────────────────────────
CREATE POLICY "Parents manage own alerts"
  ON public.parent_alerts FOR ALL
  USING (parent_id = auth.uid());

-- ──────────────────────────────────────────────────────────
-- SAVED SESSIONS
-- ──────────────────────────────────────────────────────────
CREATE POLICY "Users manage own saved sessions"
  ON public.saved_sessions FOR ALL
  USING (user_id = auth.uid());
