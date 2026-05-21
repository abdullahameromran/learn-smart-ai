import { createClient } from "@supabase/supabase-js";

export type SubjectArea =
  | "math"
  | "science"
  | "english"
  | "history"
  | "geography"
  | "language"
  | "cs"
  | "art"
  | "other";

export type AcademicLevel =
  | "elementary_school"
  | "middle_school"
  | "high_school"
  | "college_university"
  | "certification_bootcamp";

export type SubscriptionPlan =
  | "free"
  | "pro_student"
  | "premium_ai_coach"
  | "family"
  | "enterprise";

export type AiSessionType =
  | "homework_helper"
  | "quiz_generator"
  | "writing_assistant"
  | "math_solver"
  | "flashcard_generator"
  | "study_planner"
  | "oral_practice"
  | "science_explainer";

export type AiRequest = {
  type: AiSessionType;
  prompt: string;
  session_id?: string;
  subject?: SubjectArea;
  topic_id?: string;
  source_file_id?: string;
  metadata?: Record<string, unknown>;
};

export type AiResponse = {
  session_id: string;
  response: string;
  xp_earned: number;
  provider?: "anthropic" | "openai";
  model?: string;
};

export type Profile = {
  id: string;
  role: "student" | "parent" | "admin";
  full_name: string | null;
  avatar_url: string | null;
  grade_level: number | null;
  school_name: string | null;
  timezone: string | null;
  academic_level: AcademicLevel | null;
  subscription_plan: SubscriptionPlan;
  daily_ai_limit: number;
  xp_total: number;
  streak_days: number;
  onboarded: boolean;
};

export type RecentSession = {
  id: string;
  type: string;
  subject: SubjectArea | null;
  academic_level?: AcademicLevel | null;
  metadata?: Record<string, unknown> | null;
  title: string | null;
  xp_earned: number;
  created_at: string;
};

export type LearningFile = {
  id: string;
  user_id: string;
  bucket_id: string;
  storage_path: string;
  file_name: string;
  file_type: string | null;
  file_size: number | null;
  extracted_text: string | null;
  purpose: string;
  created_at: string;
};

export type SessionMessage = {
  id: string;
  session_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
};

export type StudyTask = {
  id: string;
  title: string;
  description: string | null;
  subject: SubjectArea | null;
  due_date: string | null;
  due_time: string | null;
  duration_min: number | null;
  completed: boolean;
  priority: number;
};

export type DailyStat = {
  stat_date: string;
  sessions_count: number;
  minutes_studied: number;
  xp_earned: number;
  tasks_completed: number;
  quizzes_taken: number;
  avg_quiz_score: number | null;
};

export type LeaderboardRow = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  xp_this_week: number;
  streak_days: number;
};

export type FlashcardDeck = {
  id: string;
  title: string;
  subject: SubjectArea | null;
  card_count: number;
  created_at: string;
};

export type DashboardData = {
  profile: Profile | null;
  recentSessions: RecentSession[];
  todayTasks: StudyTask[];
  weekStats: DailyStat[];
  sessionXpTotal: number;
  sessionStreakDays: number;
  monthSessionCount: number;
  todaySessionCount: number;
  deckCount: number;
  badgeCount: number;
  cardsDueCount: number;
  leaderboard: LeaderboardRow[];
  recentDecks: FlashcardDeck[];
};

export type LinkedStudentSummary = {
  profile: Profile;
  sessionCount: number;
  xpTotal: number;
  minutesThisWeek: number;
  sessionsThisWeek?: number;
  quizzesTaken?: number;
  tasksDue: number;
  lastActiveAt: string | null;
  recentSessions: RecentSession[];
  upcomingTasks: StudyTask[];
};

export type EnterpriseRequest = {
  id: string;
  user_id: string | null;
  contact_name: string;
  contact_email: string;
  phone: string | null;
  organization_name: string;
  organization_type: string | null;
  role_title: string | null;
  student_count: number | null;
  message: string;
  status: "new" | "contacted" | "qualified" | "closed" | string;
  created_at: string;
  updated_at: string;
};

export type CreateEnterpriseRequestInput = {
  userId: string;
  contactName: string;
  contactEmail: string;
  phone?: string | null;
  organizationName: string;
  organizationType?: string | null;
  roleTitle?: string | null;
  studentCount?: number | null;
  message: string;
};

export type UploadLearningFileInput = {
  userId: string;
  file: File | Blob;
  fileName: string;
  fileType?: string | null;
  extractedText?: string | null;
  purpose: "quiz_source" | "flashcard_source" | "oral_recording" | "study_material";
  bucket?: "study-materials" | "oral-recordings";
};

export type CreateStudyTaskInput = {
  userId: string;
  title: string;
  description?: string | null;
  subject?: SubjectArea | null;
  dueDate?: string | null;
  dueTime?: string | null;
  durationMin?: number | null;
  priority?: number;
};

export type SaveQuizAttemptInput = {
  sessionId: string;
  userId: string;
  answers: Record<string, unknown>;
  score: number;
  maxScore: number;
  timeTakenSec: number;
};

export type BillingInterval = "monthly" | "annual";

export type CheckoutSessionInput = {
  plan: Exclude<SubscriptionPlan, "free" | "enterprise">;
  interval: BillingInterval;
};

export type CheckoutSessionResponse = {
  url: string;
  session_id: string;
  customer_id: string;
};

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

const supabaseGlobal = globalThis as typeof globalThis & {
  __qipStudySupabase?: ReturnType<typeof createClient>;
};

export const supabase = isSupabaseConfigured
  ? (supabaseGlobal.__qipStudySupabase ??= createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    }))
  : null;

export async function callAI(input: AiRequest): Promise<AiResponse> {
  if (!supabase) {
    throw new Error(
      "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.",
    );
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    throw new Error("Please sign in before starting an AI session.");
  }

  const { data, error } = await supabase.functions.invoke<AiResponse>("ai-session", {
    body: input,
  });

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    throw new Error("The AI function returned an empty response.");
  }

  return data;
}

export async function createCheckoutSession(
  input: CheckoutSessionInput,
): Promise<CheckoutSessionResponse> {
  if (!supabase) throw new Error("Supabase is not configured.");

  const { data, error } = await supabase.functions.invoke<CheckoutSessionResponse>(
    "create-checkout-session",
    {
      body: input,
    },
  );

  if (error) throw new Error(error.message);
  if (!data?.url) throw new Error("Stripe checkout did not return a redirect URL.");
  return data;
}

export async function getSessionMessages(sessionId: string): Promise<SessionMessage[]> {
  if (!supabase) throw new Error("Supabase is not configured.");

  const { data, error } = await supabase
    .from("messages")
    .select("id,session_id,role,content,metadata,created_at")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: true });

  if (error) throw error;
  const messages = (data ?? []) as SessionMessage[];
  if (messages.some((message) => message.role === "assistant")) return messages;

  const fallback = await getSavedToolMessages(sessionId);
  if (!fallback.length) return messages;

  const hasUserMessage = messages.some((message) => message.role === "user");
  const hasAssistantMessage = messages.some((message) => message.role === "assistant");

  return [
    ...messages,
    ...fallback.filter(
      (message) =>
        (message.role === "user" && !hasUserMessage) ||
        (message.role === "assistant" && !hasAssistantMessage),
    ),
  ].sort((left, right) => Date.parse(left.created_at) - Date.parse(right.created_at));
}

async function getSavedToolMessages(sessionId: string): Promise<SessionMessage[]> {
  if (!supabase) return [];

  const [
    homeworkResult,
    quizResult,
    flashcardDeckResult,
    studyPlanResult,
    mathResult,
    writingResult,
    oralResult,
  ] = await Promise.all([
    supabase
      .from("homework_sessions")
      .select("question,answer,created_at")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("quizzes")
      .select("id,title,created_at")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("flashcard_decks")
      .select("id,title,created_at")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("study_plans")
      .select("title,goal,ai_schedule,created_at")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("math_problems")
      .select("problem_text,final_answer,created_at")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("writing_sessions")
      .select("original_text,improved_text,feedback,created_at")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("oral_sessions")
      .select("topic,transcript,feedback,created_at")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);

  if (homeworkResult.data) {
    return synthesizeMessages(
      sessionId,
      homeworkResult.data.question,
      homeworkResult.data.answer,
      homeworkResult.data.created_at,
    );
  }

  if (quizResult.data) {
    const { data: questions } = await supabase
      .from("quiz_questions")
      .select("question_text,question_type,options,correct_answer,explanation,points,position")
      .eq("quiz_id", quizResult.data.id)
      .order("position", { ascending: true });

    if (questions?.length) {
      return synthesizeMessages(
        sessionId,
        quizResult.data.title,
        JSON.stringify(
          {
            title: quizResult.data.title,
            questions: questions.map((question) => ({
              question_text: question.question_text,
              question_type: question.question_type,
              options: question.options ?? [],
              correct_answer: question.correct_answer,
              explanation: question.explanation,
              points: question.points ?? 1,
            })),
          },
          null,
          2,
        ),
        quizResult.data.created_at,
      );
    }
  }

  if (flashcardDeckResult.data) {
    const { data: cards } = await supabase
      .from("flashcards")
      .select("front,back,hint,position")
      .eq("deck_id", flashcardDeckResult.data.id)
      .order("position", { ascending: true });

    if (cards?.length) {
      return synthesizeMessages(
        sessionId,
        flashcardDeckResult.data.title,
        JSON.stringify(
          {
            deck_title: flashcardDeckResult.data.title,
            cards: cards.map((card) => ({
              front: card.front,
              back: card.back,
              hint: card.hint,
            })),
          },
          null,
          2,
        ),
        flashcardDeckResult.data.created_at,
      );
    }
  }

  if (studyPlanResult.data) {
    return synthesizeMessages(
      sessionId,
      studyPlanResult.data.goal || studyPlanResult.data.title,
      JSON.stringify(
        {
          plan_title: studyPlanResult.data.title,
          goal: studyPlanResult.data.goal,
          weekly_schedule: studyPlanResult.data.ai_schedule ?? {},
        },
        null,
        2,
      ),
      studyPlanResult.data.created_at,
    );
  }

  if (mathResult.data) {
    return synthesizeMessages(
      sessionId,
      mathResult.data.problem_text,
      mathResult.data.final_answer,
      mathResult.data.created_at,
    );
  }

  if (writingResult.data) {
    return synthesizeMessages(
      sessionId,
      writingResult.data.original_text,
      JSON.stringify(
        {
          improved_text: writingResult.data.improved_text,
          feedback: writingResult.data.feedback ?? {},
        },
        null,
        2,
      ),
      writingResult.data.created_at,
    );
  }

  if (oralResult.data) {
    return synthesizeMessages(
      sessionId,
      oralResult.data.transcript || oralResult.data.topic,
      JSON.stringify(
        {
          feedback: oralResult.data.feedback ?? {},
          corrected_transcript: oralResult.data.transcript,
          practice_sentences: [],
        },
        null,
        2,
      ),
      oralResult.data.created_at,
    );
  }

  return [];
}

function synthesizeMessages(
  sessionId: string,
  userContent: string | null,
  assistantContent: string | null,
  createdAt: string,
): SessionMessage[] {
  return [
    userContent
      ? {
          id: `${sessionId}-saved-user`,
          session_id: sessionId,
          role: "user" as const,
          content: userContent,
          metadata: null,
          created_at: createdAt,
        }
      : null,
    assistantContent
      ? {
          id: `${sessionId}-saved-assistant`,
          session_id: sessionId,
          role: "assistant" as const,
          content: assistantContent,
          metadata: null,
          created_at: createdAt,
        }
      : null,
  ].filter((message): message is SessionMessage => Boolean(message));
}

export async function signInWithEmail(email: string, password: string) {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase.auth.signInWithPassword({ email, password });
}

export async function signInWithGoogle() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/dashboard`,
    },
  });
}

export async function sendPasswordResetEmail(email: string) {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/dashboard`,
  });
}

export async function updatePassword(password: string) {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase.auth.updateUser({ password });
}

export async function signUpWithEmail(
  email: string,
  password: string,
  fullName?: string,
  role: "student" | "parent" = "student",
) {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName || email.split("@")[0],
        role,
      },
    },
  });
}

export async function signOut() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase.auth.signOut();
}

export async function getDashboardData(userId: string): Promise<DashboardData> {
  if (!supabase) throw new Error("Supabase is not configured.");

  const today = new Date();
  const todayIso = today.toISOString().slice(0, 10);
  const dayStart = new Date(today);
  dayStart.setHours(0, 0, 0, 0);
  const dayStartIso = dayStart.toISOString();
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - 6);
  const weekStartIso = weekStart.toISOString().slice(0, 10);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1).toISOString();

  const [
    profileResult,
    sessionsResult,
    tasksResult,
    statsResult,
    xpSummaryResult,
    todayCountResult,
    monthCountResult,
    deckCountResult,
    cardsDueCountResult,
    leaderboardResult,
    recentDecksResult,
    badgeCountResult,
    homeworkHistoryResult,
    mathHistoryResult,
    writingHistoryResult,
    studyPlanHistoryResult,
    oralHistoryResult,
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    supabase
      .from("ai_sessions")
      .select("id,type,subject,academic_level,title,xp_earned,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(250),
    supabase
      .from("study_tasks")
      .select("id,title,description,subject,due_date,due_time,duration_min,completed,priority")
      .eq("user_id", userId)
      .gte("due_date", todayIso)
      .order("due_date", { ascending: true })
      .order("due_time", { ascending: true })
      .limit(8),
    supabase
      .from("daily_stats")
      .select(
        "stat_date,sessions_count,minutes_studied,xp_earned,tasks_completed,quizzes_taken,avg_quiz_score",
      )
      .eq("user_id", userId)
      .gte("stat_date", weekStartIso)
      .order("stat_date", { ascending: true }),
    supabase
      .from("ai_sessions")
      .select("xp_earned,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("ai_sessions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("created_at", dayStartIso),
    supabase
      .from("ai_sessions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("created_at", monthStart),
    supabase
      .from("flashcard_decks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId),
    supabase
      .from("cards_due_today")
      .select("card_id", { count: "exact", head: true })
      .eq("user_id", userId),
    supabase
      .from("weekly_leaderboard")
      .select("id,full_name,avatar_url,xp_this_week,streak_days")
      .limit(20),
    supabase
      .from("flashcard_decks")
      .select("id,title,subject,card_count,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(8),
    supabase.from("user_badges").select("id", { count: "exact", head: true }).eq("user_id", userId),
    supabase
      .from("homework_sessions")
      .select("session_id,subject,question,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("math_problems")
      .select("session_id,problem_text,topic,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("writing_sessions")
      .select("session_id,title,document_type,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("study_plans")
      .select("session_id,title,goal,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("oral_sessions")
      .select("session_id,topic,language,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const queryWarnings = [
    ["profiles", profileResult.error],
    ["ai_sessions", sessionsResult.error],
    ["study_tasks", tasksResult.error],
    ["daily_stats", statsResult.error],
    ["xp_summary", xpSummaryResult.error],
    ["today_session_count", todayCountResult.error],
    ["month_session_count", monthCountResult.error],
    ["flashcard_decks_count", deckCountResult.error],
    ["cards_due_today", cardsDueCountResult.error],
    ["weekly_leaderboard", leaderboardResult.error],
    ["recent_decks", recentDecksResult.error],
    ["user_badges", badgeCountResult.error],
    ["homework_sessions", homeworkHistoryResult.error],
    ["math_problems", mathHistoryResult.error],
    ["writing_sessions", writingHistoryResult.error],
    ["study_plans", studyPlanHistoryResult.error],
    ["oral_sessions", oralHistoryResult.error],
  ].filter(([, error]) => error);

  queryWarnings.forEach(([name, error]) => {
    console.warn(`Dashboard query failed: ${name}`, error);
  });

  if (sessionsResult.error) {
    throw sessionsResult.error;
  }

  if (cardsDueCountResult.error) {
    console.warn("cards_due_today unavailable", cardsDueCountResult.error.message);
  }
  if (leaderboardResult.error) {
    console.warn("weekly_leaderboard unavailable", leaderboardResult.error.message);
  }

  const rawSessions = (sessionsResult.data ?? []) as RecentSession[];
  const sessionIds = rawSessions.map((session) => session.id);
  const writingMessageRows = sessionIds.length
    ? await supabase
        .from("messages")
        .select("session_id,content,metadata,created_at")
        .in("session_id", sessionIds)
        .eq("role", "user")
        .order("created_at", { ascending: false })
        .limit(150)
    : { data: [], error: null };

  if (writingMessageRows.error) {
    console.warn("writing message history unavailable", writingMessageRows.error.message);
  }

  const rawSessionById = new Map(rawSessions.map((session) => [session.id, session]));
  const writingMessageHistory = (writingMessageRows.data ?? [])
    .filter((row) => {
      const metadata = row.metadata as Record<string, unknown> | null;
      const parentSession = rawSessionById.get(row.session_id);
      return Boolean(metadata?.document_type || parentSession?.type === "writing_assistant");
    })
    .map((row) => {
      const metadata = row.metadata as Record<string, unknown> | null;
      const parentSession = rawSessionById.get(row.session_id);
      return {
        id: row.session_id,
        type: metadata?.university_tool ? "university_tools" : "writing_assistant",
        subject: "english" as SubjectArea,
        academic_level: parentSession?.academic_level ?? null,
        metadata,
        title:
          metadata?.university_tool && metadata.title
            ? String(metadata.title)
            : cleanHistoryTitle(row.content),
        xp_earned: parentSession?.xp_earned ?? 15,
        created_at: row.created_at,
      };
    });

  const toolHistory: RecentSession[] = [
    ...(homeworkHistoryResult.data ?? []).map((row) => ({
      id: row.session_id,
      type: "homework_helper",
      subject: row.subject,
      academic_level: rawSessionById.get(row.session_id)?.academic_level ?? null,
      title: rawSessionById.get(row.session_id)?.title || row.question,
      xp_earned: rawSessionById.get(row.session_id)?.xp_earned ?? 15,
      created_at: row.created_at,
    })),
    ...(mathHistoryResult.data ?? []).map((row) => ({
      id: row.session_id,
      type: "math_solver",
      subject: "math" as SubjectArea,
      academic_level: rawSessionById.get(row.session_id)?.academic_level ?? null,
      title: rawSessionById.get(row.session_id)?.title || row.problem_text,
      xp_earned: rawSessionById.get(row.session_id)?.xp_earned ?? 15,
      created_at: row.created_at,
    })),
    ...(writingHistoryResult.data ?? []).map((row) => ({
      id: row.session_id,
      type: "writing_assistant",
      subject: "english" as SubjectArea,
      academic_level: rawSessionById.get(row.session_id)?.academic_level ?? null,
      title: rawSessionById.get(row.session_id)?.title || row.title || row.document_type,
      xp_earned: rawSessionById.get(row.session_id)?.xp_earned ?? 15,
      created_at: row.created_at,
    })),
    ...writingMessageHistory,
    ...(studyPlanHistoryResult.data ?? []).map((row) => ({
      id: row.session_id,
      type: "study_planner",
      subject: null,
      academic_level: rawSessionById.get(row.session_id)?.academic_level ?? null,
      title: rawSessionById.get(row.session_id)?.title || row.title || row.goal || "Study plan",
      xp_earned: rawSessionById.get(row.session_id)?.xp_earned ?? 10,
      created_at: row.created_at,
    })),
    ...(oralHistoryResult.data ?? []).map((row) => ({
      id: row.session_id,
      type: "oral_practice",
      subject: "language" as SubjectArea,
      academic_level: rawSessionById.get(row.session_id)?.academic_level ?? null,
      title: rawSessionById.get(row.session_id)?.title || row.topic || row.language,
      xp_earned: rawSessionById.get(row.session_id)?.xp_earned ?? 25,
      created_at: row.created_at,
    })),
  ] as RecentSession[];

  const recentSessions = mergeRecentSessionsById([...toolHistory, ...rawSessions]);
  const xpRows = (xpSummaryResult.data ?? []) as Array<{
    xp_earned: number | null;
    created_at: string;
  }>;
  const sessionXpTotal = xpRows.reduce((sum, row) => sum + (row.xp_earned ?? 0), 0);

  return {
    profile: profileResult.data as Profile | null,
    recentSessions,
    todayTasks: (tasksResult.data ?? []) as StudyTask[],
    weekStats: (statsResult.data ?? []) as DailyStat[],
    sessionXpTotal,
    sessionStreakDays: calculateSessionStreak(xpRows.map((row) => row.created_at)),
    monthSessionCount: monthCountResult.count ?? 0,
    todaySessionCount: todayCountResult.count ?? 0,
    deckCount: deckCountResult.count ?? 0,
    badgeCount: badgeCountResult.count ?? 0,
    cardsDueCount: cardsDueCountResult.count ?? 0,
    leaderboard: (leaderboardResult.data ?? []) as LeaderboardRow[],
    recentDecks: (recentDecksResult.data ?? []) as FlashcardDeck[],
  };
}

export async function createStudyTask(input: CreateStudyTaskInput): Promise<StudyTask> {
  if (!supabase) throw new Error("Supabase is not configured.");

  const { data: existingPlan, error: planSelectError } = await supabase
    .from("study_plans")
    .select("id")
    .eq("user_id", input.userId)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (planSelectError) throw planSelectError;

  let planId = existingPlan?.id as string | undefined;

  if (!planId) {
    const { data: newPlan, error: planInsertError } = await supabase
      .from("study_plans")
      .insert({
        user_id: input.userId,
        title: "My study plan",
        goal: "Organize weekly learning tasks",
        status: "active",
      })
      .select("id")
      .single();

    if (planInsertError) throw planInsertError;
    planId = newPlan.id as string;
  }

  const { data, error } = await supabase
    .from("study_tasks")
    .insert({
      plan_id: planId,
      user_id: input.userId,
      title: input.title,
      description: input.description,
      subject: input.subject,
      due_date: input.dueDate,
      due_time: input.dueTime,
      duration_min: input.durationMin ?? 30,
      priority: input.priority ?? 2,
    })
    .select("id,title,description,subject,due_date,due_time,duration_min,completed,priority")
    .single();

  if (error) throw error;
  return data as StudyTask;
}

function mergeRecentSessionsById(sessions: RecentSession[]) {
  const merged = new Map<string, RecentSession>();

  sessions.forEach((session) => {
    const existing = merged.get(session.id);
    if (!existing) {
      merged.set(session.id, session);
      return;
    }

    const sessionTime = Date.parse(session.created_at);
    const existingTime = Date.parse(existing.created_at);
    merged.set(session.id, {
      ...existing,
      subject: existing.subject ?? session.subject,
      academic_level: existing.academic_level ?? session.academic_level,
      metadata: existing.metadata ?? session.metadata,
      title: existing.title || session.title,
      xp_earned: Math.max(existing.xp_earned ?? 0, session.xp_earned ?? 0),
      created_at: sessionTime > existingTime ? session.created_at : existing.created_at,
    });
  });

  return Array.from(merged.values()).sort(
    (left, right) => Date.parse(right.created_at) - Date.parse(left.created_at),
  );
}

export async function uploadLearningFile(input: UploadLearningFileInput): Promise<LearningFile> {
  if (!supabase) throw new Error("Supabase is not configured.");

  const bucket = input.bucket ?? "study-materials";
  const safeName = input.fileName.replace(/[^\w.-]+/g, "-").slice(-120);
  const storagePath = `${input.userId}/${Date.now()}-${safeName}`;
  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(storagePath, input.file, {
      contentType: input.fileType ?? undefined,
      upsert: false,
    });

  if (uploadError) throw uploadError;

  const { data, error } = await supabase
    .from("learning_files")
    .insert({
      user_id: input.userId,
      bucket_id: bucket,
      storage_path: storagePath,
      file_name: input.fileName,
      file_type: input.fileType,
      file_size: input.file.size,
      extracted_text: input.extractedText,
      purpose: input.purpose,
    })
    .select("*")
    .single();

  if (error) throw error;
  return data as LearningFile;
}

export async function createEnterpriseRequest(
  input: CreateEnterpriseRequestInput,
): Promise<EnterpriseRequest> {
  if (!supabase) throw new Error("Supabase is not configured.");

  const { data, error } = await supabase
    .rpc("submit_enterprise_request", {
      p_contact_name: input.contactName,
      p_contact_email: input.contactEmail,
      p_phone: input.phone ?? null,
      p_organization_name: input.organizationName,
      p_organization_type: input.organizationType ?? null,
      p_role_title: input.roleTitle ?? null,
      p_student_count: input.studentCount ?? null,
      p_message: input.message,
    })
    .single();

  if (error) throw error;
  return data as EnterpriseRequest;
}

export async function getEnterpriseRequests(): Promise<EnterpriseRequest[]> {
  if (!supabase) throw new Error("Supabase is not configured.");

  const { data, error } = await supabase
    .from("enterprise_requests")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) throw error;
  return (data ?? []) as EnterpriseRequest[];
}

export async function updateEnterpriseRequestStatus(id: string, status: string) {
  if (!supabase) throw new Error("Supabase is not configured.");

  const { data, error } = await supabase
    .from("enterprise_requests")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw error;
  return data as EnterpriseRequest;
}

export async function linkStudentToParent(studentEmail: string): Promise<Profile> {
  if (!supabase) throw new Error("Supabase is not configured.");

  const { data, error } = await supabase.rpc("link_student_to_parent", {
    p_student_email: studentEmail,
  });

  if (error) throw error;
  return data as Profile;
}

export async function getLinkedStudentSummaries(parentId: string): Promise<LinkedStudentSummary[]> {
  if (!supabase) throw new Error("Supabase is not configured.");

  const { data: functionData, error: functionError } = await supabase.functions.invoke<{
    students: unknown[];
  }>("parent-student-summary", { body: {} });
  if (!functionError && Array.isArray(functionData?.students)) {
    return functionData.students.map(normalizeLinkedStudentSummary);
  }

  if (functionError) {
    console.warn("Parent summary function unavailable, trying RPC fallback.", functionError);
  }

  const { data: rpcData, error: rpcError } = await supabase.rpc("get_linked_student_summaries");
  if (!rpcError && Array.isArray(rpcData)) {
    return rpcData.map(normalizeLinkedStudentSummary);
  }

  if (rpcError) {
    console.warn("Parent summary RPC unavailable, falling back to client queries.", rpcError);
  }

  const { data: students, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("parent_id", parentId)
    .eq("role", "student")
    .order("created_at", { ascending: false });

  if (error) throw error;

  const today = new Date();
  const todayIso = today.toISOString().slice(0, 10);
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - 6);
  const weekStartIso = weekStart.toISOString().slice(0, 10);

  return Promise.all(
    ((students ?? []) as Profile[]).map(async (profile) => {
      const [sessionResult, statsResult, tasksCountResult, tasksResult] = await Promise.all([
        supabase
          .from("ai_sessions")
          .select("id,type,subject,academic_level,title,xp_earned,created_at", { count: "exact" })
          .eq("user_id", profile.id)
          .order("created_at", { ascending: false })
          .limit(6),
        supabase
          .from("daily_stats")
          .select("minutes_studied")
          .eq("user_id", profile.id)
          .gte("stat_date", weekStartIso),
        supabase
          .from("study_tasks")
          .select("id", { count: "exact", head: true })
          .eq("user_id", profile.id)
          .gte("due_date", todayIso)
          .eq("completed", false),
        supabase
          .from("study_tasks")
          .select("id,title,description,subject,due_date,due_time,duration_min,completed,priority")
          .eq("user_id", profile.id)
          .gte("due_date", todayIso)
          .eq("completed", false)
          .order("due_date", { ascending: true })
          .order("priority", { ascending: false })
          .limit(6),
      ]);

      return {
        profile,
        sessionCount: sessionResult.count ?? 0,
        xpTotal: Math.max(
          profile.xp_total ?? 0,
          (sessionResult.data ?? []).reduce((sum, session) => sum + (session.xp_earned ?? 0), 0),
        ),
        minutesThisWeek: (statsResult.data ?? []).reduce(
          (sum, row) => sum + (row.minutes_studied ?? 0),
          0,
        ),
        tasksDue: tasksCountResult.count ?? 0,
        lastActiveAt: sessionResult.data?.[0]?.created_at ?? null,
        recentSessions: (sessionResult.data ?? []) as RecentSession[],
        upcomingTasks: (tasksResult.data ?? []) as StudyTask[],
      };
    }),
  );
}

function normalizeLinkedStudentSummary(value: unknown): LinkedStudentSummary {
  const row = value as Partial<LinkedStudentSummary> & {
    sessioncount?: number;
    xptotal?: number;
    minutesthisweek?: number;
    tasksdue?: number;
    lastactiveat?: string | null;
    recentSessions?: RecentSession[];
    recent_sessions?: RecentSession[];
    upcomingTasks?: StudyTask[];
    upcoming_tasks?: StudyTask[];
    sessionsThisWeek?: number;
    sessionsthisweek?: number;
    quizzesTaken?: number;
    quizzestaken?: number;
  };

  return {
    profile: row.profile as Profile,
    sessionCount: Number(row.sessionCount ?? row.sessioncount ?? 0),
    xpTotal: Number(row.xpTotal ?? row.xptotal ?? row.profile?.xp_total ?? 0),
    minutesThisWeek: Number(row.minutesThisWeek ?? row.minutesthisweek ?? 0),
    sessionsThisWeek: Number(row.sessionsThisWeek ?? row.sessionsthisweek ?? 0),
    quizzesTaken: Number(row.quizzesTaken ?? row.quizzestaken ?? 0),
    tasksDue: Number(row.tasksDue ?? row.tasksdue ?? 0),
    lastActiveAt: row.lastActiveAt ?? row.lastactiveat ?? null,
    recentSessions: (row.recentSessions ?? row.recent_sessions ?? []) as RecentSession[],
    upcomingTasks: (row.upcomingTasks ?? row.upcoming_tasks ?? []) as StudyTask[],
  };
}

export async function awardEligibleBadges(userId: string): Promise<number> {
  if (!supabase) throw new Error("Supabase is not configured.");

  const { data, error } = await supabase.rpc("award_eligible_badges", {
    p_user_id: userId,
  });

  if (error) throw error;
  return Number(data ?? 0);
}

function cleanHistoryTitle(value: string | null | undefined) {
  const text = (value ?? "").replace(/\s+/g, " ").trim();
  if (text.length <= 96) return text;
  return `${text.slice(0, 93)}...`;
}

export async function saveQuizAttemptForSession(input: SaveQuizAttemptInput) {
  if (!supabase) throw new Error("Supabase is not configured.");

  const { data: quiz, error: quizError } = await supabase
    .from("quizzes")
    .select("id")
    .eq("session_id", input.sessionId)
    .eq("user_id", input.userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (quizError) throw quizError;
  if (!quiz?.id) throw new Error("Could not find the saved quiz for this session.");

  const { data, error } = await supabase
    .from("quiz_attempts")
    .insert({
      quiz_id: quiz.id,
      user_id: input.userId,
      answers: input.answers,
      score: input.score,
      max_score: input.maxScore,
      time_taken_sec: input.timeTakenSec,
      completed_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (error) throw error;
  await awardEligibleBadges(input.userId).catch((badgeError) =>
    console.warn("Badge awarding failed", badgeError),
  );
  return data as { id: string };
}

export async function updateStudyTaskCompletion(taskId: string, completed: boolean) {
  if (!supabase) throw new Error("Supabase is not configured.");

  const { error } = await supabase
    .from("study_tasks")
    .update({
      completed,
      completed_at: completed ? new Date().toISOString() : null,
    })
    .eq("id", taskId);

  if (error) throw error;
}

export async function updateProfile(
  userId: string,
  values: Partial<
    Pick<Profile, "full_name" | "grade_level" | "school_name" | "timezone" | "academic_level">
  >,
) {
  if (!supabase) throw new Error("Supabase is not configured.");

  const { error } = await supabase
    .from("profiles")
    .upsert(
      {
        id: userId,
        ...values,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    )
    .select("id")
    .single();

  if (error) throw error;
}

function calculateSessionStreak(createdAtValues: string[]) {
  const activeDays = new Set(createdAtValues.map((value) => value.slice(0, 10)));
  if (!activeDays.size) return 0;

  const cursor = new Date();
  let streak = 0;

  while (true) {
    const day = cursor.toISOString().slice(0, 10);
    if (!activeDays.has(day)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}
