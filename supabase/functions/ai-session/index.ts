import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type Provider = "anthropic" | "openai";

type AiRequest = {
  type: string;
  prompt: string;
  session_id?: string;
  subject?: string;
  topic_id?: string;
  source_file_id?: string;
  metadata?: Record<string, unknown>;
};

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const XP_MAP: Record<string, number> = {
  homework_helper: 15,
  quiz: 20,
  quiz_generator: 20,
  writing_assistant: 15,
  math_solver: 15,
  flashcard: 10,
  flashcard_generator: 10,
  study_planner: 10,
  oral_practice: 25,
  science_explainer: 15,
};

const DB_TYPE_MAP: Record<string, string> = {
  quiz_generator: "quiz",
  flashcard_generator: "flashcard",
};

class UsageLimitError extends Error {
  status = 429;
}

const SYSTEM_PROMPTS: Record<string, string> = {
  homework_helper: `You are a friendly homework tutor. Give step-by-step help that teaches the student how to think. Do not just dump the answer. Use age-appropriate language and end with a quick comprehension check.`,
  quiz_generator: `Generate a student quiz. Return only valid JSON:
{"title":"Quiz title","questions":[{"question_text":"...","question_type":"mcq","options":[{"label":"A","text":"..."},{"label":"B","text":"..."},{"label":"C","text":"..."},{"label":"D","text":"..."}],"correct_answer":"A","explanation":"..."}]}`,
  writing_assistant: `You are a student writing coach. Return only valid JSON:
{"improved_text":"...","feedback":{"overall_score":85,"grammar":{"score":90,"issues":[]},"structure":{"score":80,"issues":[]},"clarity":{"score":85,"issues":[]},"suggestions":[]}}`,
  math_solver: `You are a math tutor. Return only valid JSON:
{"topic":"algebra","steps":[{"step":1,"description":"...","expression":"..."}],"final_answer":"...","explanation":"..."}`,
  flashcard_generator: `Create useful study flashcards. Return only valid JSON:
{"deck_title":"Topic name","cards":[{"front":"Question or term","back":"Answer or definition","hint":"Optional hint"}]}`,
  study_planner: `Create a practical study plan. Return only valid JSON:
{"plan_title":"...","goal":"...","weekly_schedule":{"monday":[{"time":"16:00","subject":"Math","duration_min":45,"task":"..."}],"tuesday":[],"wednesday":[],"thursday":[],"friday":[],"saturday":[],"sunday":[]},"tips":[],"milestones":[]}`,
  oral_practice: `You are a speech coach. Analyze the provided transcript or prompt. Return only valid JSON:
{"feedback":{"pronunciation":{"score":85,"issues":[]},"fluency":{"score":80,"notes":"..."},"grammar":{"score":90,"issues":[]},"vocabulary":{"score":75,"suggestions":[]},"overall_score":82},"corrected_transcript":"...","practice_sentences":[]}`,
  science_explainer: `You are a science teacher who makes complex ideas simple. Use analogies, examples, and clear structure. Encourage curiosity.`,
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

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return jsonError("Unauthorized", 401);

    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);
    if (authError || !user) return jsonError("Unauthorized", 401);

    const body = (await req.json()) as AiRequest;
    const { type, prompt, session_id, subject, topic_id, source_file_id, metadata = {} } = body;
    if (!type || !prompt) return jsonError("type and prompt are required", 400);

    const normalizedType = DB_TYPE_MAP[type] ?? type;
    const xpEarned = XP_MAP[type] ?? 10;
    const startedAt = Date.now();
    if (session_id) {
      await assertSessionOwner(supabase, session_id, user.id);
    } else {
      await assertWithinUsageLimit(supabase, user.id);
    }

    const history = session_id ? await loadMessageHistory(supabase, session_id) : [];
    const provider = chooseProvider();
    const aiResult = await runModel(
      provider,
      type,
      [...history, { role: "user", content: prompt }],
      metadata,
    );

    const activeSessionId =
      session_id ??
      (await createSession(supabase, {
        userId: user.id,
        type: normalizedType,
        subject,
        topicId: topic_id,
        sourceFileId: source_file_id,
        academicLevel: String(metadata.academic_level ?? "") || undefined,
        title: prompt.slice(0, 80),
        xpEarned,
        inputTokens: aiResult.inputTokens,
        outputTokens: aiResult.outputTokens,
        durationSec: Math.ceil((Date.now() - startedAt) / 1000),
      }));

    if (session_id) {
      await appendSessionUsage(supabase, session_id, aiResult.inputTokens, aiResult.outputTokens);
    } else {
      await supabase.rpc("update_streak", { p_user_id: user.id });
      await supabase.rpc("award_xp", {
        p_user_id: user.id,
        p_amount: xpEarned,
        p_reason: `${type.replaceAll("_", " ")} session`,
        p_session_id: activeSessionId,
      });
      await supabase.rpc("award_eligible_badges", { p_user_id: user.id });
      await incrementDailyStats(supabase, user.id);
    }

    await supabase.from("messages").insert([
      { session_id: activeSessionId, role: "user", content: prompt, metadata },
      {
        session_id: activeSessionId,
        role: "assistant",
        content: aiResult.text,
        metadata: { provider, model: aiResult.model },
      },
    ]);

    await persistToolData(
      supabase,
      user.id,
      activeSessionId,
      type,
      subject,
      prompt,
      aiResult.text,
      metadata,
      source_file_id,
    );

    return json({
      session_id: activeSessionId,
      response: aiResult.text,
      xp_earned: session_id ? 0 : xpEarned,
      provider,
      model: aiResult.model,
    });
  } catch (error) {
    console.error(error);
    if (error instanceof UsageLimitError) {
      return jsonError(error.message, error.status);
    }
    return jsonError(error instanceof Error ? error.message : "Internal server error", 500);
  }
});

function chooseProvider(): Provider {
  const explicit = Deno.env.get("AI_PROVIDER")?.toLowerCase();
  if (explicit === "openai") return "openai";
  if (explicit === "anthropic") return "anthropic";
  if (Deno.env.get("ANTHROPIC_API_KEY")) return "anthropic";
  if (Deno.env.get("OPENAI_API_KEY")) return "openai";
  throw new Error("Set ANTHROPIC_API_KEY or OPENAI_API_KEY for the ai-session function.");
}

async function assertWithinUsageLimit(supabase: ReturnType<typeof createClient>, userId: string) {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("subscription_plan,daily_ai_limit")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;

  const planLimits: Record<string, number> = {
    free: Number(profile?.daily_ai_limit ?? Number(Deno.env.get("FREE_DAILY_AI_LIMIT") ?? 5)),
    pro_student: 80,
    premium_ai_coach: 200,
    family: 300,
    enterprise: 1000,
  };
  const plan = String(profile?.subscription_plan ?? "free");
  const limit = planLimits[plan] ?? 5;
  const today = new Date().toISOString().slice(0, 10);
  const { count, error: countError } = await supabase
    .from("ai_sessions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", `${today}T00:00:00.000Z`);
  if (countError) throw countError;
  if ((count ?? 0) >= limit) {
    throw new UsageLimitError(`Daily AI limit reached for your ${plan.replaceAll("_", " ")} plan.`);
  }
}

async function runModel(
  provider: Provider,
  type: string,
  messages: Array<{ role: string; content: string }>,
  metadata: Record<string, unknown>,
) {
  const system = buildSystemPrompt(type, metadata);
  return provider === "anthropic" ? runAnthropic(system, messages) : runOpenAI(system, messages);
}

async function runAnthropic(system: string, messages: Array<{ role: string; content: string }>) {
  const model = "claude-sonnet-4-6";
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": Deno.env.get("ANTHROPIC_API_KEY") ?? "",
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 2048,
      system,
      messages: messages.map(({ role, content }) => ({
        role: role === "assistant" ? "assistant" : "user",
        content,
      })),
    }),
  });

  if (!res.ok) throw new Error(`Anthropic error: ${await res.text()}`);
  const data = await res.json();
  return {
    text: (data.content ?? [])
      .filter((block: { type: string }) => block.type === "text")
      .map((block: { text: string }) => block.text)
      .join(""),
    inputTokens: data.usage?.input_tokens ?? 0,
    outputTokens: data.usage?.output_tokens ?? 0,
    model,
  };
}

async function runOpenAI(system: string, messages: Array<{ role: string; content: string }>) {
  const model = Deno.env.get("OPENAI_MODEL") ?? "gpt-4.1";
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${Deno.env.get("OPENAI_API_KEY") ?? ""}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: system },
        ...messages.map(({ role, content }) => ({
          role: role === "assistant" ? "assistant" : "user",
          content,
        })),
      ],
      temperature: 0.4,
    }),
  });

  if (!res.ok) throw new Error(`OpenAI error: ${await res.text()}`);
  const data = await res.json();
  return {
    text: data.choices?.[0]?.message?.content ?? "",
    inputTokens: data.usage?.prompt_tokens ?? 0,
    outputTokens: data.usage?.completion_tokens ?? 0,
    model,
  };
}

function buildSystemPrompt(type: string, metadata: Record<string, unknown>) {
  const isUniversityTool = type === "writing_assistant" && metadata.university_tool === true;
  const base = isUniversityTool
    ? `You are a university academic support coach for QIP Study. Help with research papers, citations, presentations, study material summaries, exam preparation, and technical subjects. Return polished markdown with headings, bullets, examples, and concrete next steps. Do not return JSON unless the user explicitly asks for JSON.`
    : (SYSTEM_PROMPTS[type] ?? SYSTEM_PROMPTS.homework_helper);
  const academicLevel = String(
    metadata.academic_level_label ?? metadata.academic_level ?? "High School",
  );
  const levelGuidance: Record<string, string> = {
    elementary_school:
      "Use very simple language, short steps, familiar examples, and encouragement. Avoid advanced jargon unless you define it.",
    middle_school:
      "Use clear explanations, guided practice, vocabulary support, and concrete examples.",
    high_school:
      "Use exam-ready reasoning, structured steps, practice checks, and subject vocabulary.",
    college_university:
      "Use deeper academic reasoning, discipline-specific terminology, evidence framing, citations guidance when relevant, and concise rigor.",
    certification_bootcamp:
      "Use practical, skills-based explanations, checklists, drills, technical examples, and career-ready framing.",
  };
  const guidance = levelGuidance[String(metadata.academic_level)] ?? levelGuidance.high_school;
  return `${base}\n\nAcademic level: ${academicLevel}\nLevel adaptation: ${guidance}\nStudent context: ${JSON.stringify(metadata)}\nKeep responses safe, educational, and encouraging.`;
}

async function loadMessageHistory(supabase: ReturnType<typeof createClient>, sessionId: string) {
  const { data } = await supabase
    .from("messages")
    .select("role, content")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: true })
    .limit(20);

  return (data ?? []).filter(
    (message: { role: string }) => message.role === "user" || message.role === "assistant",
  );
}

async function assertSessionOwner(
  supabase: ReturnType<typeof createClient>,
  sessionId: string,
  userId: string,
) {
  const { data, error } = await supabase
    .from("ai_sessions")
    .select("id")
    .eq("id", sessionId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new Error("Session not found for this user.");
}

async function createSession(
  supabase: ReturnType<typeof createClient>,
  input: {
    userId: string;
    type: string;
    subject?: string;
    topicId?: string;
    sourceFileId?: string;
    academicLevel?: string;
    title: string;
    xpEarned: number;
    inputTokens: number;
    outputTokens: number;
    durationSec: number;
  },
) {
  const { data, error } = await supabase
    .from("ai_sessions")
    .insert({
      user_id: input.userId,
      type: input.type,
      subject: input.subject,
      topic_id: input.topicId,
      source_file_id: input.sourceFileId,
      academic_level: input.academicLevel || null,
      title: input.title,
      xp_earned: input.xpEarned,
      input_tokens: input.inputTokens,
      output_tokens: input.outputTokens,
      duration_sec: input.durationSec,
    })
    .select("id")
    .single();

  if (error) throw error;
  return data.id as string;
}

async function appendSessionUsage(
  supabase: ReturnType<typeof createClient>,
  sessionId: string,
  inputTokens: number,
  outputTokens: number,
) {
  const { data } = await supabase
    .from("ai_sessions")
    .select("input_tokens, output_tokens")
    .eq("id", sessionId)
    .single();

  await supabase
    .from("ai_sessions")
    .update({
      input_tokens: (data?.input_tokens ?? 0) + inputTokens,
      output_tokens: (data?.output_tokens ?? 0) + outputTokens,
    })
    .eq("id", sessionId);
}

async function incrementDailyStats(supabase: ReturnType<typeof createClient>, userId: string) {
  const today = new Date().toISOString().slice(0, 10);
  const { data } = await supabase
    .from("daily_stats")
    .select("sessions_count, minutes_studied")
    .eq("user_id", userId)
    .eq("stat_date", today)
    .maybeSingle();

  await supabase.from("daily_stats").upsert(
    {
      user_id: userId,
      stat_date: today,
      sessions_count: (data?.sessions_count ?? 0) + 1,
      minutes_studied: (data?.minutes_studied ?? 0) + 5,
    },
    { onConflict: "user_id,stat_date" },
  );
}

async function persistToolData(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  sessionId: string,
  type: string,
  subject: string | undefined,
  prompt: string,
  response: string,
  metadata: Record<string, unknown>,
  sourceFileId?: string,
) {
  try {
    switch (type) {
      case "homework_helper":
        await supabase.from("homework_sessions").insert({
          session_id: sessionId,
          user_id: userId,
          subject,
          question: prompt,
          answer: response,
          steps: parseJson(response)?.steps ?? [],
          solved: true,
        });
        break;
      case "quiz_generator":
      case "quiz":
        await persistQuiz(supabase, userId, sessionId, subject, response, metadata);
        break;
      case "writing_assistant": {
        const parsed = parseJson(response);
        await supabase.from("writing_sessions").insert({
          session_id: sessionId,
          user_id: userId,
          document_type: metadata.document_type ?? "essay",
          title: metadata.title,
          original_text: prompt,
          improved_text: parsed?.improved_text ?? response,
          feedback: parsed?.feedback ?? {},
          word_count: prompt.trim().split(/\s+/).filter(Boolean).length,
          grade_target: metadata.grade,
        });
        break;
      }
      case "math_solver": {
        const parsed = parseJson(response);
        await supabase.from("math_problems").insert({
          session_id: sessionId,
          user_id: userId,
          problem_text: prompt,
          topic: parsed?.topic,
          difficulty: metadata.difficulty,
          steps: parsed?.steps ?? [],
          final_answer: parsed?.final_answer ?? response,
          verified: false,
        });
        break;
      }
      case "flashcard_generator":
      case "flashcard":
        await persistFlashcards(supabase, userId, sessionId, subject, response);
        break;
      case "study_planner":
        await persistStudyPlan(supabase, userId, sessionId, response);
        break;
      case "oral_practice":
        await supabase.from("oral_sessions").insert({
          session_id: sessionId,
          user_id: userId,
          topic: String(metadata.topic ?? prompt.slice(0, 80)),
          language: String(metadata.language ?? "en"),
          learning_file_id: sourceFileId,
          audio_storage_path: metadata.audio_storage_path,
          duration_sec: metadata.duration_sec,
          transcript: String(metadata.transcript ?? prompt),
          feedback: parseJson(response)?.feedback ?? {},
        });
        break;
    }
  } catch (error) {
    console.warn("Tool persistence failed", error);
  }
}

async function persistQuiz(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  sessionId: string,
  subject: string | undefined,
  response: string,
  metadata: Record<string, unknown>,
) {
  const quiz = parseJson(response);
  if (!quiz?.questions?.length) return;

  const { data } = await supabase
    .from("quizzes")
    .insert({
      user_id: userId,
      session_id: sessionId,
      title: quiz.title ?? "Generated quiz",
      subject,
      difficulty: metadata.difficulty ?? "medium",
      question_count: quiz.questions.length,
      status: "active",
    })
    .select("id")
    .single();

  if (!data) return;

  await supabase.from("quiz_questions").insert(
    quiz.questions.map((q: Record<string, unknown>, index: number) => ({
      quiz_id: data.id,
      position: index + 1,
      question_text: q.question_text,
      question_type: q.question_type ?? "mcq",
      options: q.options ?? [],
      correct_answer: q.correct_answer,
      explanation: q.explanation,
      points: q.points ?? 1,
    })),
  );
}

async function persistFlashcards(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  sessionId: string,
  subject: string | undefined,
  response: string,
) {
  const deck = parseJson(response);
  if (!deck?.cards?.length) return;

  const { data } = await supabase
    .from("flashcard_decks")
    .insert({
      user_id: userId,
      session_id: sessionId,
      title: deck.deck_title ?? "Generated flashcards",
      subject,
    })
    .select("id")
    .single();

  if (!data) return;

  await supabase.from("flashcards").insert(
    deck.cards.map((card: Record<string, string>, index: number) => ({
      deck_id: data.id,
      position: index,
      front: card.front,
      back: card.back,
      hint: card.hint,
    })),
  );
}

async function persistStudyPlan(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  sessionId: string,
  response: string,
) {
  const plan = parseJson(response);
  if (!plan) return;

  const { data } = await supabase
    .from("study_plans")
    .insert({
      user_id: userId,
      session_id: sessionId,
      title: plan.plan_title ?? "Study plan",
      goal: plan.goal,
      ai_schedule: plan.weekly_schedule ?? {},
    })
    .select("id")
    .single();

  if (!data || !plan.weekly_schedule) return;

  const dayMap: Record<string, number> = {
    sunday: 0,
    monday: 1,
    tuesday: 2,
    wednesday: 3,
    thursday: 4,
    friday: 5,
    saturday: 6,
  };
  const today = new Date();
  const tasks: Record<string, unknown>[] = [];

  for (const [day, slots] of Object.entries(plan.weekly_schedule)) {
    const targetDay = dayMap[day.toLowerCase()];
    if (targetDay === undefined || !Array.isArray(slots)) continue;
    const dueDate = new Date(today);
    dueDate.setDate(today.getDate() + ((targetDay - today.getDay() + 7) % 7));

    for (const slot of slots as Record<string, unknown>[]) {
      tasks.push({
        plan_id: data.id,
        user_id: userId,
        title: slot.task ?? slot.subject ?? "Study task",
        description: slot.description,
        subject: String(slot.subject ?? "").toLowerCase() || undefined,
        due_date: dueDate.toISOString().slice(0, 10),
        due_time: slot.time,
        duration_min: slot.duration_min,
      });
    }
  }

  if (tasks.length) await supabase.from("study_tasks").insert(tasks);
}

function parseJson(text: string): Record<string, unknown> | undefined {
  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return undefined;
    try {
      return JSON.parse(match[0]);
    } catch {
      return undefined;
    }
  }
}

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

function jsonError(message: string, status = 400) {
  return json({ error: message }, status);
}
