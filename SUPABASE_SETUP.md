# Supabase setup

This repo now has the frontend client, SQL migrations, and the `ai-session` Edge Function wired for the Lumen MVP.

## 1. Frontend environment

Create `.env.local`:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Restart `npm run dev` after changing env values.

## 2. Database

Run the SQL in `supabase/migrations` in filename order, or use the Supabase CLI after linking the project.

Important tables covered:

- profiles, topics
- ai_sessions, messages
- homework_sessions, quizzes, quiz_questions, quiz_attempts
- writing_sessions, math_problems
- flashcard_decks, flashcards, flashcard_progress
- study_plans, study_tasks
- badges, xp_transactions, daily_stats, parent_alerts

## 3. Edge Function secrets

Set at least one AI provider key:

```bash
supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
supabase secrets set OPENAI_API_KEY=sk-...
```

Optional:

```bash
supabase secrets set AI_PROVIDER=anthropic
supabase secrets set ANTHROPIC_MODEL=claude-sonnet-4-20250514
supabase secrets set OPENAI_MODEL=gpt-4.1
```

If `AI_PROVIDER` is not set, the function uses Anthropic first when available, then OpenAI.

## 4. Deploy function

```bash
supabase functions deploy ai-session
```

## 5. Try it

Run:

```bash
npm run dev
```

Open the page, scroll to `Try it`, create/sign in with email and password, then run an AI study session.
