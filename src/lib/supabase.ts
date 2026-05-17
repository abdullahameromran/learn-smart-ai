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
  xp_total: number;
  streak_days: number;
  onboarded: boolean;
};

export type RecentSession = {
  id: string;
  type: string;
  subject: SubjectArea | null;
  title: string | null;
  xp_earned: number;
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
  monthSessionCount: number;
  deckCount: number;
  badgeCount: number;
  cardsDueCount: number;
  leaderboard: LeaderboardRow[];
  recentDecks: FlashcardDeck[];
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

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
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

export async function signInWithEmail(email: string, password: string) {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase.auth.signInWithPassword({ email, password });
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
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - 6);
  const weekStartIso = weekStart.toISOString().slice(0, 10);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1).toISOString();

  const [
    profileResult,
    sessionsResult,
    tasksResult,
    statsResult,
    monthCountResult,
    deckCountResult,
    cardsDueCountResult,
    leaderboardResult,
    recentDecksResult,
    badgeCountResult,
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    supabase
      .from("ai_sessions")
      .select("id,type,subject,title,xp_earned,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50),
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
  ]);

  const firstError =
    profileResult.error ??
    sessionsResult.error ??
    tasksResult.error ??
    statsResult.error ??
    monthCountResult.error ??
    deckCountResult.error ??
    cardsDueCountResult.error ??
    leaderboardResult.error ??
    recentDecksResult.error ??
    badgeCountResult.error;

  if (firstError) throw firstError;

  return {
    profile: profileResult.data as Profile | null,
    recentSessions: (sessionsResult.data ?? []) as RecentSession[],
    todayTasks: (tasksResult.data ?? []) as StudyTask[],
    weekStats: (statsResult.data ?? []) as DailyStat[],
    monthSessionCount: monthCountResult.count ?? 0,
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
  values: Partial<Pick<Profile, "full_name" | "grade_level" | "school_name" | "timezone">>,
) {
  if (!supabase) throw new Error("Supabase is not configured.");

  const { error } = await supabase
    .from("profiles")
    .update({ ...values, updated_at: new Date().toISOString() })
    .eq("id", userId);

  if (error) throw error;
}
