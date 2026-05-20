import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: CORS_HEADERS });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonError("Supabase function secrets are missing.", 500);
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return jsonError("Unauthorized", 401);

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);
    if (authError || !user) return jsonError("Unauthorized", 401);

    const { data: parentProfile, error: parentError } = await supabase
      .from("profiles")
      .select("id,role")
      .eq("id", user.id)
      .maybeSingle();
    if (parentError) throw parentError;
    if (parentProfile?.role !== "parent" && parentProfile?.role !== "admin") {
      return jsonError("Only parent accounts can load linked student summaries.", 403);
    }

    const { data: students, error: studentError } = await supabase
      .from("profiles")
      .select("*")
      .eq("parent_id", user.id)
      .eq("role", "student")
      .order("created_at", { ascending: false });
    if (studentError) throw studentError;

    const today = new Date();
    const todayIso = today.toISOString().slice(0, 10);
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - 6);
    const weekStartIso = weekStart.toISOString().slice(0, 10);

    const summaries = await Promise.all(
      (students ?? []).map(async (profile) => {
        const [sessionsResult, statsResult, tasksCountResult, tasksResult, quizCountResult] =
          await Promise.all([
            supabase
              .from("ai_sessions")
              .select("id,type,subject,academic_level,title,xp_earned,created_at", {
                count: "exact",
              })
              .eq("user_id", profile.id)
              .order("created_at", { ascending: false })
              .limit(8),
            supabase
              .from("daily_stats")
              .select(
                "stat_date,sessions_count,minutes_studied,xp_earned,tasks_completed,quizzes_taken,avg_quiz_score",
              )
              .eq("user_id", profile.id)
              .gte("stat_date", weekStartIso),
            supabase
              .from("study_tasks")
              .select("id", { count: "exact", head: true })
              .eq("user_id", profile.id)
              .eq("completed", false)
              .or(`due_date.is.null,due_date.gte.${todayIso}`),
            supabase
              .from("study_tasks")
              .select(
                "id,title,description,subject,due_date,due_time,duration_min,completed,priority",
              )
              .eq("user_id", profile.id)
              .eq("completed", false)
              .or(`due_date.is.null,due_date.gte.${todayIso}`)
              .order("due_date", { ascending: true, nullsFirst: false })
              .order("priority", { ascending: false })
              .limit(8),
            supabase
              .from("quiz_attempts")
              .select("id", { count: "exact", head: true })
              .eq("user_id", profile.id),
          ]);

        const recentSessions = sessionsResult.data ?? [];
        const weekStats = statsResult.data ?? [];
        const sessionXpTotal = recentSessions.reduce(
          (sum, session) => sum + Number(session.xp_earned ?? 0),
          0,
        );
        const weekMinutes = weekStats.reduce(
          (sum, row) => sum + Number(row.minutes_studied ?? 0),
          0,
        );
        const weekSessions = weekStats.reduce(
          (sum, row) => sum + Number(row.sessions_count ?? 0),
          0,
        );

        return {
          profile,
          sessionCount: sessionsResult.count ?? recentSessions.length,
          xpTotal: Math.max(Number(profile.xp_total ?? 0), sessionXpTotal),
          minutesThisWeek: weekMinutes,
          sessionsThisWeek: weekSessions,
          quizzesTaken: quizCountResult.count ?? 0,
          tasksDue: tasksCountResult.count ?? 0,
          lastActiveAt: recentSessions[0]?.created_at ?? null,
          recentSessions,
          upcomingTasks: tasksResult.data ?? [],
        };
      }),
    );

    return json({ students: summaries });
  } catch (error) {
    console.error(error);
    return jsonError(error instanceof Error ? error.message : "Internal server error.", 500);
  }
});

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

function jsonError(message: string, status: number) {
  return json({ error: message }, status);
}
