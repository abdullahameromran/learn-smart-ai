-- ============================================================
-- SEED DATA + STORAGE SETUP
-- Run after 03_functions_triggers.sql
--
-- NOTE: Create storage buckets manually in Supabase Dashboard:
--   Dashboard -> Storage -> New Bucket
--   1. "homework-images"   (private)
--   2. "audio-recordings"  (private)
--   3. "avatars"           (public)
-- ============================================================

-- ──────────────────────────────────────────────────────────
-- TOPICS (sample curriculum)
-- ──────────────────────────────────────────────────────────
INSERT INTO public.topics (subject, name, description, grade_min, grade_max) VALUES
('math', 'Basic Arithmetic',         'Addition, subtraction, multiplication, division', 1, 4),
('math', 'Fractions',                'Fractions, decimals, percentages',                3, 6),
('math', 'Algebra',                  'Linear equations, variables, expressions',        6, 10),
('math', 'Geometry',                 'Shapes, angles, area, volume',                    5, 10),
('math', 'Calculus',                 'Derivatives, integrals, limits',                  11, 13),
('math', 'Statistics',               'Probability, data analysis, graphs',              7, 13),
('science', 'Biology Basics',        'Cells, organisms, ecosystems',                    4, 8),
('science', 'Chemistry',             'Atoms, molecules, reactions',                     8, 13),
('science', 'Physics',               'Forces, energy, motion, waves',                   8, 13),
('science', 'Earth Science',         'Geology, weather, environment',                   4, 8),
('english', 'Reading Comprehension', 'Understanding texts, inference, analysis',        1, 13),
('english', 'Essay Writing',         'Paragraphs, structure, argumentation',            5, 13),
('english', 'Grammar',               'Punctuation, syntax, parts of speech',            2, 10),
('english', 'Literature',            'Novels, poetry, drama analysis',                  8, 13),
('history', 'Ancient History',       'Egypt, Greece, Rome',                             4, 9),
('history', 'Modern History',        'WW1, WW2, Cold War, 20th century',               9, 13),
('history', 'Local History',         'National and regional history',                   3, 8),
('cs', 'Scratch & Coding Basics',    'Block-based programming introduction',            3, 7),
('cs', 'Python Programming',         'Variables, loops, functions',                     8, 13),
('cs', 'Algorithms & Data',          'Sorting, searching, complexity',                  10, 13);

-- ──────────────────────────────────────────────────────────
-- BADGES (gamification)
-- ──────────────────────────────────────────────────────────
INSERT INTO public.badges (name, description, icon_url, category, xp_reward, condition) VALUES
('First Day',      'Study for the first time',      '/badges/first-day.svg',  'streak',    10,  '{"type":"streak","value":1}'),
('3-Day Streak',   'Study 3 days in a row',         '/badges/streak-3.svg',   'streak',    25,  '{"type":"streak","value":3}'),
('Week Warrior',   'Study 7 days in a row',         '/badges/streak-7.svg',   'streak',    75,  '{"type":"streak","value":7}'),
('Month Master',   'Study 30 days in a row',        '/badges/streak-30.svg',  'streak',   300,  '{"type":"streak","value":30}'),
('First Quiz',     'Complete your first quiz',      '/badges/quiz-1.svg',     'mastery',   20,  '{"type":"quizzes_total","value":1}'),
('Quiz Ace',       'Score 100% on a quiz',          '/badges/quiz-ace.svg',   'mastery',   50,  '{"type":"quiz_perfect","value":1}'),
('Quiz Champion',  'Complete 25 quizzes',           '/badges/quiz-25.svg',    'mastery',  100,  '{"type":"quizzes_total","value":25}'),
('Problem Solver', 'Solve 10 math problems',        '/badges/math-10.svg',    'mastery',   30,  '{"type":"math_total","value":10}'),
('Word Wizard',    'Write 5 essays with AI help',   '/badges/writing-5.svg',  'mastery',   30,  '{"type":"writing_total","value":5}'),
('Flashcard Fan',  'Review 50 flashcards',          '/badges/flash-50.svg',   'mastery',   40,  '{"type":"cards_reviewed","value":50}'),
('XP Beginner',    'Earn 100 XP',                   '/badges/xp-100.svg',     'milestone',  0,  '{"type":"xp_total","value":100}'),
('XP Pro',         'Earn 1000 XP',                  '/badges/xp-1000.svg',    'milestone',  0,  '{"type":"xp_total","value":1000}'),
('XP Legend',      'Earn 10000 XP',                 '/badges/xp-10000.svg',   'milestone',  0,  '{"type":"xp_total","value":10000}');

-- ──────────────────────────────────────────────────────────
-- STORAGE RLS POLICIES
-- Run AFTER creating the 3 buckets in the Supabase Dashboard
-- ──────────────────────────────────────────────────────────

CREATE POLICY "Users upload own homework images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'homework-images'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users read own homework images"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'homework-images'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users upload own audio"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'audio-recordings'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users read own audio"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'audio-recordings'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Avatars are public"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

CREATE POLICY "Users upload own avatar"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );