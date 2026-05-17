-- ============================================================
-- EDTECH LEARNING PLATFORM — SUPABASE SCHEMA
-- Phase 1 (MVP) + Phase 2 (Advanced) tables included
-- Run this in: Supabase Dashboard → SQL Editor
-- ============================================================

-- ──────────────────────────────────────────────────────────
-- EXTENSIONS
-- ──────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ──────────────────────────────────────────────────────────
-- ENUMS
-- ──────────────────────────────────────────────────────────
CREATE TYPE user_role       AS ENUM ('student', 'parent', 'admin');
CREATE TYPE difficulty_level AS ENUM ('easy', 'medium', 'hard');
CREATE TYPE subject_area    AS ENUM (
  'math', 'science', 'english', 'history',
  'geography', 'language', 'cs', 'art', 'other'
);
CREATE TYPE session_type    AS ENUM (
  'homework_helper', 'quiz', 'writing_assistant',
  'math_solver', 'flashcard', 'study_planner',
  'oral_practice', 'science_explainer'
);
CREATE TYPE quiz_status     AS ENUM ('draft', 'active', 'completed');
CREATE TYPE plan_status     AS ENUM ('active', 'paused', 'completed');
CREATE TYPE badge_category  AS ENUM ('streak', 'mastery', 'speed', 'social', 'milestone');

-- ──────────────────────────────────────────────────────────
-- PROFILES  (extends auth.users)
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.profiles (
  id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role            user_role   NOT NULL DEFAULT 'student',
  full_name       TEXT,
  avatar_url      TEXT,
  grade_level     SMALLINT    CHECK (grade_level BETWEEN 1 AND 13),
  school_name     TEXT,
  timezone        TEXT        DEFAULT 'UTC',
  -- Phase 2: parent links
  parent_id       UUID        REFERENCES public.profiles(id),
  -- gamification
  xp_total        INTEGER     NOT NULL DEFAULT 0,
  streak_days     INTEGER     NOT NULL DEFAULT 0,
  streak_last_date DATE,
  -- metadata
  onboarded       BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ──────────────────────────────────────────────────────────
-- SUBJECTS & TOPICS  (lookup / reference)
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.topics (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  subject     subject_area NOT NULL,
  name        TEXT        NOT NULL,
  description TEXT,
  grade_min   SMALLINT,
  grade_max   SMALLINT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ──────────────────────────────────────────────────────────
-- AI SESSIONS  (core audit log for every AI interaction)
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.ai_sessions (
  id            UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID          NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type          session_type  NOT NULL,
  topic_id      UUID          REFERENCES public.topics(id),
  subject       subject_area,
  title         TEXT,
  -- tokens / cost tracking
  input_tokens  INTEGER       DEFAULT 0,
  output_tokens INTEGER       DEFAULT 0,
  -- Phase 2 analytics
  duration_sec  INTEGER,
  satisfaction  SMALLINT      CHECK (satisfaction BETWEEN 1 AND 5),
  xp_earned     INTEGER       NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ──────────────────────────────────────────────────────────
-- MESSAGES  (turn-by-turn history per session)
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.messages (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id  UUID        NOT NULL REFERENCES public.ai_sessions(id) ON DELETE CASCADE,
  role        TEXT        NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content     TEXT        NOT NULL,
  metadata    JSONB       DEFAULT '{}',   -- images, files, citations, etc.
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_messages_session ON public.messages(session_id, created_at);

-- ──────────────────────────────────────────────────────────
-- HOMEWORK HELPER
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.homework_sessions (
  id          UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id  UUID          NOT NULL REFERENCES public.ai_sessions(id) ON DELETE CASCADE,
  user_id     UUID          NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject     subject_area,
  question    TEXT          NOT NULL,
  answer      TEXT,
  steps       JSONB         DEFAULT '[]',  -- step-by-step breakdown
  image_url   TEXT,                        -- uploaded image of hw problem
  solved      BOOLEAN       NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ──────────────────────────────────────────────────────────
-- QUIZ GENERATOR
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.quizzes (
  id            UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID            NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_id    UUID            REFERENCES public.ai_sessions(id),
  title         TEXT            NOT NULL,
  subject       subject_area,
  topic_id      UUID            REFERENCES public.topics(id),
  difficulty    difficulty_level NOT NULL DEFAULT 'medium',
  question_count SMALLINT       NOT NULL DEFAULT 10,
  time_limit_sec INTEGER,
  status        quiz_status     NOT NULL DEFAULT 'draft',
  created_at    TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE TABLE public.quiz_questions (
  id              UUID      PRIMARY KEY DEFAULT uuid_generate_v4(),
  quiz_id         UUID      NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  position        SMALLINT  NOT NULL,
  question_text   TEXT      NOT NULL,
  question_type   TEXT      NOT NULL CHECK (question_type IN ('mcq', 'true_false', 'short_answer', 'fill_blank')),
  options         JSONB     DEFAULT '[]',  -- [{label:"A", text:"..."}]
  correct_answer  TEXT      NOT NULL,
  explanation     TEXT,
  points          SMALLINT  NOT NULL DEFAULT 1
);

CREATE TABLE public.quiz_attempts (
  id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  quiz_id         UUID        NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  user_id         UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  answers         JSONB       NOT NULL DEFAULT '{}',  -- {question_id: answer}
  score           NUMERIC(5,2),
  max_score       INTEGER,
  time_taken_sec  INTEGER,
  completed_at    TIMESTAMPTZ,
  started_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ──────────────────────────────────────────────────────────
-- WRITING ASSISTANT
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.writing_sessions (
  id            UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id    UUID        NOT NULL REFERENCES public.ai_sessions(id) ON DELETE CASCADE,
  user_id       UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  document_type TEXT        NOT NULL DEFAULT 'essay',  -- essay, report, story, email
  title         TEXT,
  original_text TEXT,
  improved_text TEXT,
  feedback      JSONB       DEFAULT '{}',  -- {grammar, structure, clarity, suggestions:[]}
  word_count    INTEGER,
  grade_target  SMALLINT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.writing_revisions (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  writing_id  UUID        NOT NULL REFERENCES public.writing_sessions(id) ON DELETE CASCADE,
  version     SMALLINT    NOT NULL DEFAULT 1,
  content     TEXT        NOT NULL,
  notes       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ──────────────────────────────────────────────────────────
-- MATH SOLVER
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.math_problems (
  id            UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id    UUID          NOT NULL REFERENCES public.ai_sessions(id) ON DELETE CASCADE,
  user_id       UUID          NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  problem_text  TEXT          NOT NULL,
  latex_input   TEXT,
  image_url     TEXT,
  topic         TEXT,         -- algebra, calculus, geometry, etc.
  difficulty    difficulty_level,
  steps         JSONB         DEFAULT '[]',  -- [{step:1, description:"...", latex:"..."}]
  final_answer  TEXT,
  verified      BOOLEAN       NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ──────────────────────────────────────────────────────────
-- FLASHCARD GENERATOR
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.flashcard_decks (
  id          UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID          NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_id  UUID          REFERENCES public.ai_sessions(id),
  title       TEXT          NOT NULL,
  subject     subject_area,
  topic_id    UUID          REFERENCES public.topics(id),
  is_public   BOOLEAN       NOT NULL DEFAULT FALSE,
  card_count  INTEGER       NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE public.flashcards (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  deck_id     UUID        NOT NULL REFERENCES public.flashcard_decks(id) ON DELETE CASCADE,
  position    SMALLINT    NOT NULL DEFAULT 0,
  front       TEXT        NOT NULL,
  back        TEXT        NOT NULL,
  hint        TEXT,
  image_url   TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Spaced repetition state per user per card
CREATE TABLE public.flashcard_progress (
  id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  card_id         UUID        NOT NULL REFERENCES public.flashcards(id) ON DELETE CASCADE,
  ease_factor     NUMERIC(4,2) NOT NULL DEFAULT 2.5,  -- SM-2 algorithm
  interval_days   INTEGER     NOT NULL DEFAULT 1,
  repetitions     INTEGER     NOT NULL DEFAULT 0,
  next_review     DATE        NOT NULL DEFAULT CURRENT_DATE,
  last_quality    SMALLINT    CHECK (last_quality BETWEEN 0 AND 5),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, card_id)
);

-- ──────────────────────────────────────────────────────────
-- STUDY PLANNER
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.study_plans (
  id            UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_id    UUID        REFERENCES public.ai_sessions(id),
  title         TEXT        NOT NULL,
  goal          TEXT,
  start_date    DATE        NOT NULL DEFAULT CURRENT_DATE,
  end_date      DATE,
  weekly_hours  NUMERIC(4,1),
  status        plan_status NOT NULL DEFAULT 'active',
  ai_schedule   JSONB       DEFAULT '{}',  -- AI-generated weekly plan
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.study_tasks (
  id            UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  plan_id       UUID        NOT NULL REFERENCES public.study_plans(id) ON DELETE CASCADE,
  user_id       UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title         TEXT        NOT NULL,
  description   TEXT,
  subject       subject_area,
  due_date      DATE,
  due_time      TIME,
  duration_min  INTEGER,
  completed     BOOLEAN     NOT NULL DEFAULT FALSE,
  completed_at  TIMESTAMPTZ,
  priority      SMALLINT    NOT NULL DEFAULT 2 CHECK (priority BETWEEN 1 AND 3),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ──────────────────────────────────────────────────────────
-- PHASE 2 — ORAL PRACTICE COACH
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.oral_sessions (
  id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id      UUID        NOT NULL REFERENCES public.ai_sessions(id) ON DELETE CASCADE,
  user_id         UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  topic           TEXT        NOT NULL,
  language        TEXT        NOT NULL DEFAULT 'en',
  audio_url       TEXT,                     -- stored in Supabase Storage
  transcript      TEXT,
  feedback        JSONB       DEFAULT '{}', -- {pronunciation, fluency, grammar, score}
  duration_sec    INTEGER,
  wpm             INTEGER,                  -- words per minute
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ──────────────────────────────────────────────────────────
-- PHASE 2 — GAMIFICATION
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.badges (
  id          UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT            NOT NULL UNIQUE,
  description TEXT,
  icon_url    TEXT,
  category    badge_category  NOT NULL,
  xp_reward   INTEGER         NOT NULL DEFAULT 50,
  condition   JSONB           NOT NULL DEFAULT '{}'  -- {type:"streak", value:7}
);

CREATE TABLE public.user_badges (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  badge_id    UUID        NOT NULL REFERENCES public.badges(id),
  earned_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, badge_id)
);

CREATE TABLE public.xp_transactions (
  id          UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID          NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount      INTEGER       NOT NULL,
  reason      TEXT          NOT NULL,
  session_id  UUID          REFERENCES public.ai_sessions(id),
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ──────────────────────────────────────────────────────────
-- PHASE 2 — PERFORMANCE ANALYTICS
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.daily_stats (
  id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID          NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  stat_date       DATE          NOT NULL DEFAULT CURRENT_DATE,
  sessions_count  INTEGER       NOT NULL DEFAULT 0,
  minutes_studied INTEGER       NOT NULL DEFAULT 0,
  xp_earned       INTEGER       NOT NULL DEFAULT 0,
  tasks_completed INTEGER       NOT NULL DEFAULT 0,
  quizzes_taken   INTEGER       NOT NULL DEFAULT 0,
  avg_quiz_score  NUMERIC(5,2),
  UNIQUE (user_id, stat_date)
);

-- ──────────────────────────────────────────────────────────
-- PHASE 2 — PARENT DASHBOARD
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.parent_alerts (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  parent_id   UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_id  UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  alert_type  TEXT        NOT NULL,  -- 'missed_goal', 'great_week', 'streak_broken'
  message     TEXT        NOT NULL,
  read        BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ──────────────────────────────────────────────────────────
-- SAVED / BOOKMARKED SESSIONS
-- ──────────────────────────────────────────────────────────
CREATE TABLE public.saved_sessions (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_id  UUID        NOT NULL REFERENCES public.ai_sessions(id) ON DELETE CASCADE,
  notes       TEXT,
  tags        TEXT[]      DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, session_id)
);

-- ──────────────────────────────────────────────────────────
-- INDEXES (performance)
-- ──────────────────────────────────────────────────────────
CREATE INDEX idx_ai_sessions_user    ON public.ai_sessions(user_id, created_at DESC);
CREATE INDEX idx_ai_sessions_type    ON public.ai_sessions(type);
CREATE INDEX idx_homework_user       ON public.homework_sessions(user_id, created_at DESC);
CREATE INDEX idx_quizzes_user        ON public.quizzes(user_id);
CREATE INDEX idx_quiz_attempts_user  ON public.quiz_attempts(user_id, quiz_id);
CREATE INDEX idx_writing_user        ON public.writing_sessions(user_id, created_at DESC);
CREATE INDEX idx_math_user           ON public.math_problems(user_id, created_at DESC);
CREATE INDEX idx_decks_user          ON public.flashcard_decks(user_id);
CREATE INDEX idx_flashcards_deck     ON public.flashcards(deck_id, position);
CREATE INDEX idx_fp_user_next        ON public.flashcard_progress(user_id, next_review);
CREATE INDEX idx_study_tasks_user    ON public.study_tasks(user_id, due_date);
CREATE INDEX idx_daily_stats_user    ON public.daily_stats(user_id, stat_date DESC);
CREATE INDEX idx_xp_user             ON public.xp_transactions(user_id, created_at DESC);