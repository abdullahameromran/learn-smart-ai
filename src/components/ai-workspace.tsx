import { useCallback, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  BarChart3,
  BookOpen,
  Bot,
  Brain,
  Camera,
  CalendarDays,
  Check,
  ChevronRight,
  Flame,
  History,
  Home,
  Languages,
  LayoutDashboard,
  Lightbulb,
  Loader2,
  LogOut,
  Mic,
  Moon,
  PenLine,
  Plus,
  Send,
  Settings,
  Sigma,
  Sparkles,
  Star,
  Sun,
  Trophy,
  User,
  Zap,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { ThemeToggle } from "@/components/theme-toggle";
import { Textarea } from "@/components/ui/textarea";
import {
  callAI,
  createStudyTask,
  getDashboardData,
  isSupabaseConfigured,
  signInWithEmail,
  signOut,
  signUpWithEmail,
  supabase,
  updateProfile,
  updateStudyTaskCompletion,
  type AiSessionType,
  type DashboardData,
  type StudyTask,
  type SubjectArea,
} from "@/lib/supabase";

type ViewId =
  | "dashboard"
  | "homework_helper"
  | "quiz_generator"
  | "writing_assistant"
  | "math_solver"
  | "flashcard_generator"
  | "study_planner"
  | "oral_practice"
  | "science_explainer"
  | "analytics"
  | "leaderboard"
  | "settings";

const navItems: Array<{
  id: ViewId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  phase2?: boolean;
}> = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "homework_helper", label: "Homework helper", icon: BookOpen },
  { id: "quiz_generator", label: "Quiz generator", icon: Brain },
  { id: "writing_assistant", label: "Writing assistant", icon: PenLine },
  { id: "math_solver", label: "Math solver", icon: Sigma },
  { id: "flashcard_generator", label: "Flashcards", icon: Sparkles },
  { id: "study_planner", label: "Study planner", icon: CalendarDays },
  { id: "oral_practice", label: "Oral coach", icon: Mic, phase2: true },
  { id: "science_explainer", label: "Science explainer", icon: Lightbulb, phase2: true },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "leaderboard", label: "Leaderboard", icon: Trophy },
  { id: "settings", label: "Settings", icon: Settings },
];

const toolCards = navItems.filter((item) =>
  [
    "homework_helper",
    "quiz_generator",
    "writing_assistant",
    "math_solver",
    "flashcard_generator",
    "study_planner",
  ].includes(item.id),
);

const subjectButtons: SubjectArea[] = ["math", "science", "english", "history"];

export function AIWorkspace() {
  const [session, setSession] = useState<Session | null>(null);
  const [authMode, setAuthMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [authRole, setAuthRole] = useState<"student" | "parent">("student");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [activeView, setActiveView] = useState<ViewId>("dashboard");
  const [subject, setSubject] = useState<SubjectArea>("math");
  const [prompt, setPrompt] = useState("");
  const [submittedPrompt, setSubmittedPrompt] = useState("");
  const [response, setResponse] = useState("");
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [status, setStatus] = useState("");
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [dashboardError, setDashboardError] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [isDashboardLoading, setIsDashboardLoading] = useState(false);

  const studentName = dashboard?.profile?.full_name || session?.user.email || "Student";
  const initials = getInitials(studentName);
  const grade = dashboard?.profile?.grade_level ?? null;
  const totalXp = dashboard?.profile?.xp_total ?? 0;
  const streak = dashboard?.profile?.streak_days ?? 0;

  const weekTotals = useMemo(() => {
    const stats = dashboard?.weekStats ?? [];
    return {
      xp: stats.reduce((sum, row) => sum + row.xp_earned, 0),
      minutes: stats.reduce((sum, row) => sum + row.minutes_studied, 0),
      sessions: stats.reduce((sum, row) => sum + row.sessions_count, 0),
      quizzes: stats.reduce((sum, row) => sum + row.quizzes_taken, 0),
    };
  }, [dashboard]);

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  const loadDashboard = useCallback(
    async (userId = session?.user.id) => {
      if (!userId) return;
      setIsDashboardLoading(true);
      setDashboardError("");
      try {
        setDashboard(await getDashboardData(userId));
      } catch (error) {
        setDashboardError(error instanceof Error ? error.message : "Could not load dashboard.");
      } finally {
        setIsDashboardLoading(false);
      }
    },
    [session?.user.id],
  );

  useEffect(() => {
    if (!session) {
      setDashboard(null);
      setDashboardError("");
      return;
    }

    void loadDashboard(session.user.id);
  }, [loadDashboard, session]);

  async function handleAuth() {
    setStatus("");
    setIsBusy(true);
    try {
      const result =
        authMode === "sign-in"
          ? await signInWithEmail(email, password)
          : await signUpWithEmail(email, password, fullName, authRole);

      if (result.error) throw result.error;
      setStatus(
        authMode === "sign-in"
          ? "Signed in."
          : "Account created. Check your email if confirmation is enabled.",
      );
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Authentication failed.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleAsk(
    type: AiSessionType = activeView as AiSessionType,
    promptOverride?: string,
  ) {
    setStatus("");
    setIsBusy(true);
    const activePrompt = promptOverride ?? prompt;
    if (!activePrompt.trim()) {
      setStatus("Enter a prompt first.");
      setIsBusy(false);
      return;
    }
    setSubmittedPrompt(activePrompt.trim());
    try {
      const result = await callAI({
        type,
        subject,
        prompt: activePrompt,
        session_id: sessionId,
        metadata: {
          grade: grade ?? 10,
          difficulty: "medium",
        },
      });
      setSessionId(result.session_id);
      setResponse(result.response);
      setStatus(`Saved session. +${result.xp_earned} XP via ${result.provider ?? "AI"}.`);
      await loadDashboard();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "AI request failed.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleSignOut() {
    setStatus("");
    await signOut();
    setSessionId(undefined);
    setResponse("");
  }

  if (!session) {
    return (
      <SignedOutWorkspace
        authMode={authMode}
        email={email}
        fullName={fullName}
        isBusy={isBusy}
        password={password}
        status={status}
        onAuth={handleAuth}
        onAuthModeChange={setAuthMode}
        onAuthRoleChange={setAuthRole}
        onEmailChange={setEmail}
        onFullNameChange={setFullName}
        onPasswordChange={setPassword}
        role={authRole}
      />
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="min-h-screen lg:block">
        <aside className="bg-card px-4 py-5 lg:fixed lg:inset-y-4 lg:left-4 lg:z-40 lg:flex lg:w-[252px] lg:flex-col lg:overflow-hidden lg:rounded-2xl lg:border lg:border-border/60 lg:shadow-xl">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="font-display text-2xl font-semibold">EduAI</div>
            </div>
            <ThemeToggle />
          </div>

          <div className="mb-4 min-w-0 rounded-lg border border-border/60 bg-background/60 p-3">
            <div className="flex items-center gap-3">
              <Avatar initials={initials} />
              <div className="min-w-0">
                <div className="truncate font-medium" title={studentName}>
                  {studentName}
                </div>
                <div className="text-sm text-muted-foreground">
                  {grade ? `Grade ${grade}` : "Grade not set"}
                </div>
              </div>
            </div>
          </div>

          <nav className="space-y-0.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveView(item.id);
                  setResponse("");
                  setSessionId(undefined);
                  if (isToolView(item.id)) setPrompt(defaultPrompt(item.id));
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition ${
                  activeView === item.id
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <span className="flex items-center gap-3">
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.phase2 && <span className="text-[10px] opacity-70">Phase 2</span>}
              </button>
            ))}
          </nav>

          <div className="mt-auto rounded-lg border border-border/60 bg-background/60 p-3">
            <div className="text-sm text-muted-foreground">
              Level {Math.floor(totalXp / 500) + 1}
            </div>
            <div className="mt-1 text-2xl font-semibold">{totalXp.toLocaleString()} XP</div>
            <div className="mt-3 flex items-center gap-2 text-sm text-accent">
              <Flame className="h-4 w-4" /> {streak}-day streak
            </div>
            <Progress className="mt-4" value={Math.min(100, ((totalXp % 500) / 500) * 100)} />
          </div>
        </aside>

        <main className="min-w-0 lg:ml-[284px]">
          <header className="z-30 m-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/60 bg-card/95 px-5 py-4 shadow-xl backdrop-blur lg:fixed lg:left-[284px] lg:right-4 lg:top-0">
            <div>
              <div className="text-sm text-muted-foreground">Good morning, {studentName}</div>
              <h1 className="font-display text-3xl font-semibold">{titleForView(activeView)}</h1>
            </div>
            <div className="flex items-center gap-2">
              {dashboardError && (
                <Badge variant="outline" className="border-destructive/40 text-destructive">
                  {dashboardError}
                </Badge>
              )}
              <Button
                variant="outline"
                onClick={() => loadDashboard()}
                disabled={isDashboardLoading}
              >
                {isDashboardLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <BarChart3 className="mr-2 h-4 w-4" />
                )}
                Refresh
              </Button>
              <Button variant="outline" size="icon" onClick={handleSignOut} title="Sign out">
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </header>

          <div className="p-6 lg:pt-28">
            {activeView === "dashboard" && (
              <DashboardOverview
                dashboard={dashboard}
                grade={grade}
                streak={streak}
                studentName={studentName}
                totalXp={totalXp}
                weekTotals={weekTotals}
                onSelectView={setActiveView}
              />
            )}
            {activeView === "homework_helper" && (
              <HomeworkView
                dashboard={dashboard}
                isBusy={isBusy}
                prompt={prompt}
                response={response}
                status={status}
                submittedPrompt={submittedPrompt}
                subject={subject}
                onAsk={() => handleAsk("homework_helper")}
                onPromptChange={setPrompt}
                onSubjectChange={setSubject}
              />
            )}
            {activeView === "quiz_generator" && (
              <QuizView
                dashboard={dashboard}
                isBusy={isBusy}
                response={response}
                status={status}
                onGenerate={(nextPrompt) => handleAsk("quiz_generator", nextPrompt)}
              />
            )}
            {activeView === "writing_assistant" && (
              <WritingView
                dashboard={dashboard}
                isBusy={isBusy}
                prompt={prompt}
                response={response}
                status={status}
                onAsk={() => handleAsk("writing_assistant")}
                onPromptChange={setPrompt}
              />
            )}
            {activeView === "math_solver" && (
              <MathView
                dashboard={dashboard}
                isBusy={isBusy}
                prompt={prompt}
                response={response}
                status={status}
                onAsk={() => handleAsk("math_solver")}
                onPromptChange={setPrompt}
              />
            )}
            {activeView === "flashcard_generator" && (
              <FlashcardView
                dashboard={dashboard}
                isBusy={isBusy}
                prompt={prompt}
                response={response}
                onGenerate={() => handleAsk("flashcard_generator")}
                onPromptChange={setPrompt}
              />
            )}
            {activeView === "study_planner" && (
              <PlannerView
                dashboard={dashboard}
                userId={session.user.id}
                onChanged={() => loadDashboard()}
              />
            )}
            {activeView === "oral_practice" && (
              <OralCoachView
                dashboard={dashboard}
                isBusy={isBusy}
                onSubmit={(nextPrompt) => handleAsk("oral_practice", nextPrompt)}
              />
            )}
            {activeView === "science_explainer" && (
              <ScienceView
                dashboard={dashboard}
                isBusy={isBusy}
                prompt={prompt}
                response={response}
                status={status}
                onAsk={() => handleAsk("science_explainer")}
                onGoDeeper={() =>
                  handleAsk(
                    "science_explainer",
                    `${prompt}\n\nGo deeper with a more advanced explanation and examples.`,
                  )
                }
                onMakeFlashcards={() => {
                  setActiveView("flashcard_generator");
                  setPrompt(`Generate flashcards about: ${prompt}`);
                }}
                onPromptChange={setPrompt}
                onQuizMe={() => {
                  setActiveView("quiz_generator");
                  setPrompt(`Generate a quiz about: ${prompt}`);
                }}
              />
            )}
            {activeView === "analytics" && (
              <AnalyticsView weekTotals={weekTotals} dashboard={dashboard} />
            )}
            {activeView === "leaderboard" && (
              <LeaderboardPanel
                rows={dashboard?.leaderboard ?? []}
                currentUserId={session.user.id}
              />
            )}
            {activeView === "settings" && (
              <SettingsView
                session={session}
                dashboard={dashboard}
                onSaved={() => loadDashboard()}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export function DashboardPage() {
  return <AIWorkspace />;
}

function DashboardOverview(props: {
  dashboard: DashboardData | null;
  grade: number | null;
  streak: number;
  studentName: string;
  totalXp: number;
  weekTotals: { xp: number; minutes: number; sessions: number; quizzes: number };
  onSelectView: (view: ViewId) => void;
}) {
  const recent = (props.dashboard?.recentSessions ?? []).map((item) => [
    item.title ?? formatToolName(item.type),
    item.subject ?? formatToolName(item.type),
    new Date(item.created_at).toLocaleDateString(),
    `+${item.xp_earned} XP`,
  ]);
  const quizScores = (props.dashboard?.weekStats ?? [])
    .map((item) => item.avg_quiz_score)
    .filter((score): score is number => score !== null);
  const averageQuizScore = quizScores.length
    ? `${Math.round(quizScores.reduce((sum, score) => sum + score, 0) / quizScores.length)}%`
    : "0%";
  const tasks = props.dashboard?.todayTasks ?? [];
  const dueTasks = tasks.filter((task) => !task.completed);
  const level = Math.floor(props.totalXp / 500) + 1;
  const nextLevelXp = level * 500;
  const levelStartXp = (level - 1) * 500;
  const levelProgress = Math.min(
    100,
    Math.round(((props.totalXp - levelStartXp) / (nextLevelXp - levelStartXp)) * 100),
  );

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <section className="rounded-lg border border-border/60 bg-card p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <Badge variant="outline" className="mb-3">
                Student dashboard
              </Badge>
              <h2 className="font-display text-4xl font-semibold">
                Good morning, {firstName(props.studentName)}
              </h2>
              <p className="mt-2 text-muted-foreground">
                You have {dueTasks.length} tasks due today and {props.dashboard?.cardsDueCount ?? 0}{" "}
                flashcards to review.
              </p>
            </div>
            <div className="rounded-lg bg-primary px-4 py-3 text-primary-foreground">
              <div className="text-sm opacity-80">Total XP</div>
              <div className="text-2xl font-semibold">{props.totalXp.toLocaleString()}</div>
            </div>
          </div>
        </section>

        <div className="grid gap-4 md:grid-cols-4">
          <MetricCard
            icon={Flame}
            label="Streak"
            value={`${props.streak} days`}
            note="Personal best"
          />
          <MetricCard
            icon={Zap}
            label="XP this week"
            value={props.weekTotals.xp}
            note="From sessions"
          />
          <MetricCard
            icon={CalendarDays}
            label="Study time"
            value={`${(props.weekTotals.minutes / 60).toFixed(1)} hrs`}
            note="This week"
          />
          <MetricCard icon={Brain} label="Quiz avg" value={averageQuizScore} note="This week" />
        </div>

        <Section title="Jump back in">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {toolCards.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => props.onSelectView(tool.id)}
                className="group rounded-lg border border-border/60 bg-background/50 p-4 text-left transition hover:-translate-y-0.5 hover:border-primary/50 hover:bg-primary/5"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <tool.icon className="h-5 w-5" />
                </div>
                <div className="truncate font-medium">{tool.label}</div>
                <p className="mt-1 text-sm text-muted-foreground">{toolDescription(tool.id)}</p>
              </button>
            ))}
          </div>
        </Section>

        <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
          <Section title="Today's tasks">
            {tasks.length ? (
              <div className="space-y-3">
                {tasks.slice(0, 4).map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between rounded-lg border border-border/60 bg-background/40 p-3"
                  >
                    <div>
                      <div
                        className={
                          task.completed ? "font-medium line-through opacity-60" : "font-medium"
                        }
                      >
                        {task.title}
                      </div>
                      <div className="text-sm text-muted-foreground">{formatTaskTime(task)}</div>
                    </div>
                    <Badge variant={task.completed ? "default" : "outline"}>
                      {task.completed ? "Done" : "Due"}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState title="No tasks today" body="Add real study tasks from Planner." />
            )}
          </Section>

          <Section title="XP to next level">
            <div className="text-2xl font-semibold">
              {props.totalXp.toLocaleString()} / {nextLevelXp.toLocaleString()} XP
            </div>
            <p className="mt-1 text-sm text-muted-foreground">Level {level}</p>
            <Progress className="mt-5" value={levelProgress} />
            <div className="mt-5 grid grid-cols-3 gap-2 text-center text-sm">
              <BadgeIcon icon="W" label="Week warrior" />
              <BadgeIcon icon="Q" label="Quiz ace" />
              <BadgeIcon icon="X" label="XP pro" />
            </div>
          </Section>
        </div>

        <Section title="Recent activity">
          {recent.length ? (
            <div className="space-y-2">
              {recent.map(([title, meta, time, xp]) => (
                <div
                  key={`${title}-${time}`}
                  className="flex items-center justify-between gap-4 rounded-lg border border-border/60 bg-background/40 p-3"
                >
                  <div>
                    <div className="break-words font-medium">{title}</div>
                    <div className="text-sm text-muted-foreground">
                      {meta} - {time}
                    </div>
                  </div>
                  <Badge variant="outline">{xp}</Badge>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No sessions yet"
              body="Start any AI tool and your real history will appear here."
            />
          )}
        </Section>
      </div>

      <div className="space-y-6">
        <LeaderboardPanel rows={props.dashboard?.leaderboard ?? []} />
        <Section title="Profile">
          <InfoRow label="Name" value={props.studentName} />
          <InfoRow label="Grade" value={props.grade ? `Grade ${props.grade}` : "Not set"} />
          <InfoRow label="Sessions this month" value={props.dashboard?.monthSessionCount ?? 0} />
        </Section>
      </div>
    </div>
  );
}

function HomeworkView(props: {
  dashboard: DashboardData | null;
  isBusy: boolean;
  prompt: string;
  response: string;
  status: string;
  submittedPrompt: string;
  subject: SubjectArea;
  onAsk: () => void;
  onPromptChange: (value: string) => void;
  onSubjectChange: (value: SubjectArea) => void;
}) {
  const history = toolHistory(props.dashboard, "homework_helper");

  return (
    <ToolShell
      sidebar={
        <>
          <PanelTitle title="Settings" />
          <Label>Subject</Label>
          <div className="mt-3 grid gap-2">
            {subjectButtons.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => props.onSubjectChange(item)}
                className={`rounded-lg border px-3 py-2 text-left text-sm capitalize ${
                  props.subject === item ? "border-primary bg-primary/10" : "border-border/60"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
          <PanelTitle className="mt-6" title="History" />
          <HistoryList sessions={history} empty="No homework sessions yet." />
        </>
      }
    >
      <div className="rounded-lg border border-border/60 bg-card">
        <div className="border-b border-border/60 p-5">
          <h2 className="font-display text-3xl font-semibold">Homework helper</h2>
          <div className="mt-3 flex gap-2">
            {subjectButtons.map((item) => (
              <Badge
                key={item}
                variant={props.subject === item ? "default" : "outline"}
                className="capitalize"
              >
                {item}
              </Badge>
            ))}
          </div>
        </div>
        <div className="space-y-4 p-5">
          <ChatBubble role="Learnly AI">
            What homework do you need help with today? Type your question, then send it to EduAI.
          </ChatBubble>
          {props.submittedPrompt && (
            <ChatBubble role="You" alignRight>
              {props.submittedPrompt}
            </ChatBubble>
          )}
          {props.response ? (
            <ChatBubble role="EduAI">
              <FormattedAIResponse text={props.response} />
            </ChatBubble>
          ) : props.isBusy && props.submittedPrompt ? (
            <ChatBubble role="EduAI">
              <ThinkingBubble />
            </ChatBubble>
          ) : (
            <EmptyState
              title="No answer generated yet"
              body="Send a real homework question and the response will be saved in Supabase."
            />
          )}
          <div className="flex gap-2">
            <Button variant="outline" size="icon">
              <Camera className="h-4 w-4" />
            </Button>
            <Textarea
              rows={2}
              value={props.prompt}
              placeholder="Type your question or paste your homework..."
              onChange={(event) => props.onPromptChange(event.target.value)}
            />
            <Button onClick={props.onAsk} disabled={props.isBusy || !props.prompt.trim()}>
              {props.isBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
          {props.status && <p className="text-sm text-muted-foreground">{props.status}</p>}
        </div>
      </div>
    </ToolShell>
  );
}

function QuizView(props: {
  dashboard: DashboardData | null;
  isBusy: boolean;
  response: string;
  status: string;
  onGenerate: (prompt: string) => void;
}) {
  const [topic, setTopic] = useState("");
  const [questions, setQuestions] = useState("10");
  const [types, setTypes] = useState({
    mcq: true,
    trueFalse: false,
    shortAnswer: false,
  });
  const history = toolHistory(props.dashboard, "quiz_generator");

  return (
    <ToolShell
      sidebar={
        <>
          <PanelTitle title="My quizzes" />
          <HistoryList sessions={history} empty="No generated quizzes yet." />
        </>
      }
    >
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <Section title="Quiz generator">
          {props.response ? (
            <div className="max-h-[560px] overflow-auto rounded-lg border border-border/60 bg-background/50 p-4">
              <FormattedAIResponse text={props.response} />
            </div>
          ) : (
            <EmptyState
              title="No active quiz"
              body="Generate a quiz from the form. It will be saved as a real AI session."
            />
          )}
          {props.status && <p className="mt-4 text-sm text-muted-foreground">{props.status}</p>}
        </Section>
        <Section title="Generate new quiz">
          <Label>Topic</Label>
          <Input
            className="mt-2"
            placeholder="e.g. Photosynthesis"
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
          />
          <Label className="mt-4 block">Questions</Label>
          <Input
            className="mt-2"
            value={questions}
            onChange={(event) => setQuestions(event.target.value)}
          />
          <div className="mt-4 space-y-2 text-sm">
            <label className="flex gap-2">
              <input
                checked={types.mcq}
                type="checkbox"
                onChange={(event) =>
                  setTypes((current) => ({ ...current, mcq: event.target.checked }))
                }
              />{" "}
              Multiple choice
            </label>
            <label className="flex gap-2">
              <input
                checked={types.trueFalse}
                type="checkbox"
                onChange={(event) =>
                  setTypes((current) => ({ ...current, trueFalse: event.target.checked }))
                }
              />{" "}
              True / false
            </label>
            <label className="flex gap-2">
              <input
                checked={types.shortAnswer}
                type="checkbox"
                onChange={(event) =>
                  setTypes((current) => ({ ...current, shortAnswer: event.target.checked }))
                }
              />{" "}
              Short answer
            </label>
          </div>
          <Button
            className="mt-5 w-full"
            disabled={props.isBusy || !topic.trim()}
            onClick={() =>
              props.onGenerate(
                `Generate a ${questions || 10}-question quiz on ${topic}. Include: ${
                  [
                    types.mcq && "multiple choice",
                    types.trueFalse && "true/false",
                    types.shortAnswer && "short answer",
                  ]
                    .filter(Boolean)
                    .join(", ") || "multiple choice"
                }.`,
              )
            }
          >
            {props.isBusy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Generate quiz ↗
          </Button>
        </Section>
      </div>
    </ToolShell>
  );
}

function WritingView(props: {
  dashboard: DashboardData | null;
  isBusy: boolean;
  prompt: string;
  response: string;
  status: string;
  onAsk: () => void;
  onGoDeeper: () => void;
  onMakeFlashcards: () => void;
  onPromptChange: (value: string) => void;
  onQuizMe: () => void;
}) {
  const [documentType, setDocumentType] = useState("Essay");
  const history = toolHistory(props.dashboard, "writing_assistant");

  return (
    <ToolShell
      sidebar={
        <>
          <PanelTitle title="Document type" />
          {["Essay", "Report", "Story", "Email / letter"].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setDocumentType(item)}
              className={`mb-2 w-full rounded-lg border px-3 py-2 text-left text-sm ${
                documentType === item ? "border-primary bg-primary/10" : "border-border/60"
              }`}
            >
              {item}
            </button>
          ))}
          <PanelTitle className="mt-6" title="My documents" />
          <HistoryList sessions={history} empty="No writing sessions yet." />
        </>
      }
    >
      <div className="grid gap-6 xl:grid-cols-2">
        <Section title="Your draft">
          <div className="mb-3 text-sm text-muted-foreground">{countWords(props.prompt)} words</div>
          <Textarea
            rows={12}
            value={props.prompt}
            onChange={(event) => props.onPromptChange(event.target.value)}
          />
          <Button
            className="mt-4"
            onClick={props.onAsk}
            disabled={props.isBusy || !props.prompt.trim()}
          >
            Analyse ↗
          </Button>
          {props.status && <p className="mt-3 text-sm text-muted-foreground">{props.status}</p>}
        </Section>
        <Section title="AI feedback">
          {props.response ? (
            <div className="max-h-[560px] overflow-auto rounded-lg border border-border/60 bg-background/50 p-4">
              <FormattedAIResponse text={props.response} />
            </div>
          ) : (
            <EmptyState
              title="No writing feedback yet"
              body="Paste your draft and analyse it to create a real saved writing session."
            />
          )}
        </Section>
      </div>
    </ToolShell>
  );
}

function MathView(props: {
  dashboard: DashboardData | null;
  isBusy: boolean;
  prompt: string;
  response: string;
  status: string;
  onAsk: () => void;
  onPromptChange: (value: string) => void;
}) {
  const history = toolHistory(props.dashboard, "math_solver");

  return (
    <ToolShell
      sidebar={
        <>
          <PanelTitle title="Topic filter" />
          {["Algebra", "Geometry", "Calculus", "Statistics"].map((item) => (
            <button
              key={item}
              className="mb-2 w-full rounded-lg border border-border/60 px-3 py-2 text-left text-sm"
            >
              {item}
            </button>
          ))}
          <PanelTitle className="mt-6" title="Recent" />
          <HistoryList sessions={history} empty="No math problems yet." />
        </>
      }
    >
      <Section title="Math solver">
        <div className="mb-5 flex gap-2">
          <Input
            value={props.prompt}
            onChange={(event) => props.onPromptChange(event.target.value)}
          />
          <Button onClick={props.onAsk} disabled={props.isBusy || !props.prompt.trim()}>
            Solve ↗
          </Button>
        </div>
        {props.response ? (
          <div className="rounded-lg border border-border/60 bg-background/50 p-5">
            <h3 className="mb-4 text-xl font-semibold">Step-by-step solution</h3>
            <FormattedAIResponse text={props.response} />
          </div>
        ) : (
          <EmptyState
            title="No solution generated yet"
            body="Enter a real math problem and solve it with EduAI."
          />
        )}
        {props.status && <p className="mt-4 text-sm text-muted-foreground">{props.status}</p>}
      </Section>
    </ToolShell>
  );
}

function FlashcardView(props: {
  dashboard: DashboardData | null;
  isBusy: boolean;
  prompt: string;
  response: string;
  onGenerate: () => void;
  onPromptChange: (value: string) => void;
}) {
  const decks = props.dashboard?.recentDecks ?? [];

  return (
    <ToolShell
      sidebar={
        <>
          <PanelTitle title="My decks" />
          {decks.length ? (
            decks.map((deck) => (
              <DeckRow
                key={deck.id}
                title={deck.title}
                count={String(deck.card_count)}
                note={deck.subject ? formatToolName(deck.subject) : "Deck"}
              />
            ))
          ) : (
            <EmptyState
              title="No decks yet"
              body="Generate a flashcard deck and it will be saved here."
            />
          )}
          <Button className="mt-4 w-full" onClick={props.onGenerate} disabled={props.isBusy}>
            <Plus className="mr-2 h-4 w-4" />
            Generate new deck
          </Button>
        </>
      }
    >
      <Section title="Flashcard generator">
        <Label>Topic</Label>
        <Textarea
          className="mt-2 min-h-32"
          value={props.prompt}
          placeholder="Generate 20 biology flashcards about cell organelles..."
          onChange={(event) => props.onPromptChange(event.target.value)}
        />
        <Button
          className="mt-4"
          onClick={props.onGenerate}
          disabled={props.isBusy || !props.prompt.trim()}
        >
          {props.isBusy ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="mr-2 h-4 w-4" />
          )}
          Generate and save
        </Button>
        {props.response ? (
          <div className="mt-5 max-h-[420px] overflow-auto rounded-lg border border-border/60 bg-background/50 p-4">
            <FormattedAIResponse text={props.response} />
          </div>
        ) : (
          <div className="mt-5">
            <EmptyState
              title={decks.length ? "Ready to make another deck" : "No flashcards to review"}
              body="Generated decks are stored in Supabase and will appear in My decks."
            />
          </div>
        )}
      </Section>
    </ToolShell>
  );
}
function PlannerView(props: {
  dashboard: DashboardData | null;
  userId: string;
  onChanged: () => Promise<void> | void;
}) {
  const [newTask, setNewTask] = useState("");
  const [newDueTime, setNewDueTime] = useState("16:00");
  const [newDuration, setNewDuration] = useState("30");
  const [plannerStatus, setPlannerStatus] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const tasks = props.dashboard?.todayTasks ?? [];
  const completedCount = tasks.filter((task) => task.completed).length;

  async function addTask() {
    if (!newTask.trim()) return;
    setIsSaving(true);
    setPlannerStatus("");
    try {
      await createStudyTask({
        userId: props.userId,
        title: newTask.trim(),
        dueDate: new Date().toISOString().slice(0, 10),
        dueTime: newDueTime || null,
        durationMin: Number(newDuration) || 30,
      });
      setNewTask("");
      await props.onChanged();
      setPlannerStatus("Task saved to Supabase.");
    } catch (error) {
      setPlannerStatus(error instanceof Error ? error.message : "Could not save task.");
    } finally {
      setIsSaving(false);
    }
  }

  async function toggleTask(task: StudyTask) {
    setIsSaving(true);
    setPlannerStatus("");
    try {
      await updateStudyTaskCompletion(task.id, !task.completed);
      await props.onChanged();
    } catch (error) {
      setPlannerStatus(error instanceof Error ? error.message : "Could not update task.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <ToolShell
      sidebar={
        <>
          <PanelTitle title="My plans" />
          <InfoRow label="Active tasks" value={tasks.length} />
          <InfoRow label="Completed today" value={completedCount} />
          <InfoRow label="Remaining" value={Math.max(tasks.length - completedCount, 0)} />
        </>
      }
    >
      <Section title="Study planner">
        <div className="mb-5 grid gap-4 md:grid-cols-3">
          <StatCard
            label="Tasks"
            value={`${completedCount} / ${tasks.length}`}
            note="real saved tasks"
          />
          <StatCard
            label="Study minutes"
            value={tasks.reduce((sum, task) => sum + (task.duration_min ?? 0), 0)}
            note="scheduled today"
          />
          <StatCard label="Focus" value={tasks[0]?.subject ?? "None"} note="from next task" />
        </div>
        <div className="mb-4 grid gap-2 md:grid-cols-[1fr_120px_100px_auto]">
          <Input
            value={newTask}
            placeholder="Add a task..."
            onChange={(event) => setNewTask(event.target.value)}
          />
          <Input
            type="time"
            value={newDueTime}
            onChange={(event) => setNewDueTime(event.target.value)}
          />
          <Input
            type="number"
            min="5"
            value={newDuration}
            onChange={(event) => setNewDuration(event.target.value)}
          />
          <Button onClick={addTask} disabled={isSaving || !newTask.trim()}>
            {isSaving ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Plus className="mr-2 h-4 w-4" />
            )}
            Add
          </Button>
        </div>
        {plannerStatus && <p className="mb-4 text-sm text-muted-foreground">{plannerStatus}</p>}
        {tasks.length ? (
          <div className="grid gap-3">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between rounded-lg border border-border/60 bg-background/50 p-4"
              >
                <div>
                  <div
                    className={`font-medium ${task.completed ? "text-muted-foreground line-through" : ""}`}
                  >
                    {task.title}
                  </div>
                  <div className="text-sm text-muted-foreground">{formatTaskTime(task)}</div>
                </div>
                <Button
                  variant={task.completed ? "default" : "outline"}
                  size="icon"
                  disabled={isSaving}
                  onClick={() => toggleTask(task)}
                >
                  <Check className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No tasks yet"
            body="Add a study task and it will be stored in Supabase."
          />
        )}
      </Section>
    </ToolShell>
  );
}
function OralCoachView(props: {
  dashboard: DashboardData | null;
  isBusy: boolean;
  onSubmit: (prompt: string) => void;
}) {
  const [language, setLanguage] = useState("French");
  const [oralPrompt, setOralPrompt] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const history = toolHistory(props.dashboard, "oral_practice");

  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  return (
    <ToolShell
      sidebar={
        <>
          <PanelTitle title="Practice topics" />
          {["French conversation", "English presentation", "History oral exam"].map((topic) => (
            <button
              key={topic}
              className="mb-2 w-full rounded-lg border border-border/60 px-3 py-2 text-left text-sm"
            >
              {topic}
            </button>
          ))}
          <PanelTitle className="mt-6" title="Past sessions" />
          <HistoryList sessions={history} empty="No oral sessions yet." />
        </>
      }
    >
      <Section title="Oral practice coach">
        <div className="mb-4 flex gap-2">
          {["French", "English", "Arabic"].map((item) => (
            <Badge
              key={item}
              variant={language === item ? "default" : "outline"}
              className="cursor-pointer"
              onClick={() => setLanguage(item)}
            >
              {item}
            </Badge>
          ))}
        </div>
        <div className="rounded-lg border border-border/60 bg-background/50 p-5">
          <Label>Topic prompt</Label>
          <Textarea
            className="mt-3 min-h-28"
            value={oralPrompt}
            placeholder="Paste the oral prompt or speaking topic..."
            onChange={(event) => setOralPrompt(event.target.value)}
          />
          <div className="mt-5 flex items-center gap-3">
            {isRecording && (
              <Badge className="bg-destructive/15 text-destructive hover:bg-destructive/15">
                Recording... {seconds}s
              </Badge>
            )}
            <Button variant="outline" onClick={() => setIsRecording((value) => !value)}>
              {isRecording ? "Stop" : "Record"}
            </Button>
            <Button
              onClick={() =>
                props.onSubmit(
                  `Oral practice feedback request. Language: ${language}. Prompt: ${oralPrompt}`,
                )
              }
              disabled={props.isBusy || !oralPrompt.trim()}
            >
              {props.isBusy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit for feedback
            </Button>
          </div>
        </div>
        <div className="mt-6">
          <EmptyState
            title="Speech analysis needs audio upload"
            body="The session list is live. Recording upload/transcription can be wired once the storage/audio endpoint is enabled."
          />
        </div>
      </Section>
    </ToolShell>
  );
}

function ScienceView(props: {
  dashboard: DashboardData | null;
  isBusy: boolean;
  prompt: string;
  response: string;
  status: string;
  onAsk: () => void;
  onPromptChange: (value: string) => void;
}) {
  const [scienceSubject, setScienceSubject] = useState("Biology");
  const history = toolHistory(props.dashboard, "science_explainer");

  return (
    <ToolShell
      sidebar={
        <>
          <PanelTitle title="Subject" />
          {["Biology", "Chemistry", "Physics", "Earth science"].map((item) => (
            <button
              key={item}
              onClick={() => setScienceSubject(item)}
              className={`mb-2 w-full rounded-lg border px-3 py-2 text-left text-sm ${
                scienceSubject === item ? "border-primary bg-primary/10" : "border-border/60"
              }`}
            >
              {item}
            </button>
          ))}
          <PanelTitle className="mt-6" title="Recent topics" />
          <HistoryList sessions={history} empty="No science explanations yet." />
        </>
      }
    >
      <Section title="Science explainer">
        <div className="mb-5 flex gap-2">
          <Input
            value={props.prompt}
            onChange={(event) => props.onPromptChange(event.target.value)}
          />
          <Button onClick={props.onAsk} disabled={props.isBusy || !props.prompt.trim()}>
            Explain ↗
          </Button>
        </div>
        <div className="rounded-lg border border-border/60 bg-background/50 p-6">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-3xl font-semibold">Explanation</h2>
            <Badge>{scienceSubject}</Badge>
          </div>
          {props.response ? (
            <div className="mt-5 max-h-[520px] overflow-auto">
              <FormattedAIResponse text={props.response} />
            </div>
          ) : (
            <div className="mt-5">
              <EmptyState
                title="No explanation generated yet"
                body="Ask a real science question and EduAI will save the session."
              />
            </div>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button variant="outline" disabled={!props.response}>
              Quiz me on this
            </Button>
            <Button variant="outline" disabled={!props.response}>
              Make flashcards
            </Button>
            <Button disabled={!props.response}>Go deeper</Button>
          </div>
        </div>
        {props.status && <p className="mt-4 text-sm text-muted-foreground">{props.status}</p>}
      </Section>
    </ToolShell>
  );
}

function AnalyticsView(props: {
  weekTotals: { xp: number; minutes: number; sessions: number; quizzes: number };
  dashboard: DashboardData | null;
}) {
  const xp = props.dashboard?.profile?.xp_total ?? 0;
  const level = Math.floor(xp / 150) + 1;
  const levelProgress = Math.min(100, Math.round(((xp % 150) / 150) * 100));

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Section title="Weekly analytics">
        <ProgressRow label="XP earned" value={props.weekTotals.xp} max={500} />
        <ProgressRow label="Study minutes" value={props.weekTotals.minutes} max={500} />
        <ProgressRow label="AI sessions" value={props.weekTotals.sessions} max={30} />
        <ProgressRow label="Quizzes" value={props.weekTotals.quizzes} max={10} />
      </Section>
      <Section title="Learning assets">
        <InfoRow label="Flashcard decks" value={props.dashboard?.deckCount ?? 0} />
        <InfoRow label="Badges earned" value={props.dashboard?.badgeCount ?? 0} />
        <InfoRow label="Upcoming tasks" value={props.dashboard?.todayTasks.length ?? 0} />
      </Section>
      <Section title="Level">
        <div className="text-4xl font-semibold">Level {level}</div>
        <p className="mt-2 text-sm text-muted-foreground">{xp.toLocaleString()} XP</p>
        <Progress className="mt-5" value={levelProgress} />
      </Section>
    </div>
  );
}

function SettingsView(props: {
  session: Session;
  dashboard: DashboardData | null;
  onSaved: () => Promise<void> | void;
}) {
  const profile = props.dashboard?.profile;
  const [name, setName] = useState(profile?.full_name ?? "");
  const [grade, setGrade] = useState(profile?.grade_level ? String(profile.grade_level) : "");
  const [school, setSchool] = useState(profile?.school_name ?? "");
  const [timezone, setTimezone] = useState(profile?.timezone ?? "UTC");
  const [settingsStatus, setSettingsStatus] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setName(profile?.full_name ?? "");
    setGrade(profile?.grade_level ? String(profile.grade_level) : "");
    setSchool(profile?.school_name ?? "");
    setTimezone(profile?.timezone ?? "UTC");
  }, [profile?.full_name, profile?.grade_level, profile?.school_name, profile?.timezone]);

  async function saveSettings() {
    setIsSaving(true);
    setSettingsStatus("");
    try {
      await updateProfile(props.session.user.id, {
        full_name: name.trim() || null,
        grade_level: grade ? Number(grade) : null,
        school_name: school.trim() || null,
        timezone: timezone.trim() || "UTC",
      });
      await props.onSaved();
      setSettingsStatus("Profile saved.");
    } catch (error) {
      setSettingsStatus(error instanceof Error ? error.message : "Could not save profile.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Section title="Settings">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Email" value={props.session.user.email ?? ""} onChange={() => undefined} />
        <Field label="Full name" value={name} onChange={setName} />
        <Field label="Grade" type="number" value={grade} onChange={setGrade} />
        <Field label="School" value={school} onChange={setSchool} />
        <Field label="Timezone" value={timezone} onChange={setTimezone} />
        <InfoRow label="Plan" value="Free" />
      </div>
      <Button className="mt-5" onClick={saveSettings} disabled={isSaving}>
        {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Save profile
      </Button>
      {settingsStatus && <p className="mt-3 text-sm text-muted-foreground">{settingsStatus}</p>}
    </Section>
  );
}
function SignedOutWorkspace(props: {
  authMode: "sign-in" | "sign-up";
  email: string;
  fullName: string;
  isBusy: boolean;
  password: string;
  role: "student" | "parent";
  status: string;
  onAuth: () => void;
  onAuthModeChange: (mode: "sign-in" | "sign-up") => void;
  onAuthRoleChange: (role: "student" | "parent") => void;
  onEmailChange: (value: string) => void;
  onFullNameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
}) {
  const [step, setStep] = useState(1);
  const [grade, setGrade] = useState("Grade 9 (age 14-15)");
  const [subjects, setSubjects] = useState(["Math", "Science", "English"]);
  const canContinue =
    props.email && props.password && (props.authMode === "sign-in" || props.fullName);

  function toggleSubject(subject: string) {
    setSubjects((current) =>
      current.includes(subject)
        ? current.filter((item) => item !== subject)
        : [...current, subject],
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 py-12 text-foreground">
      <div className="grid w-full max-w-6xl gap-8 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="flex flex-col justify-center">
          <Badge
            variant="outline"
            className="mb-4 w-fit border-primary/30 bg-primary/10 text-primary"
          >
            <Sparkles className="mr-1.5 h-3 w-3" /> EduAI
          </Badge>
          <h1 className="font-display text-5xl font-semibold">Start learning smarter today</h1>
          <p className="mt-4 max-w-md text-lg text-muted-foreground">
            Homework help, quizzes, flashcards, study planning, and progress tracking in one clean
            student workspace.
          </p>
          <div className="mt-8 grid max-w-md gap-3 sm:grid-cols-3">
            <MiniFeature icon={BookOpen} label="Homework" />
            <MiniFeature icon={Brain} label="Quizzes" />
            <MiniFeature icon={Flame} label="Streaks" />
          </div>
        </div>
        <div className="rounded-lg border border-border/60 bg-card p-6 shadow-xl">
          {!isSupabaseConfigured ? (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm">
              Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to `.env.local`, then restart
              Vite.
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-3xl font-semibold">
                    {props.authMode === "sign-up"
                      ? step === 1
                        ? "Create your account"
                        : "Personalise your learning"
                      : "Welcome back"}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {props.authMode === "sign-up" && step === 2
                      ? "We'll tailor content to your level."
                      : "Use your EduAI account to continue."}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setStep(1);
                    props.onAuthModeChange(props.authMode === "sign-in" ? "sign-up" : "sign-in");
                  }}
                >
                  {props.authMode === "sign-in" ? "Create account" : "Sign in"}
                </Button>
              </div>

              {props.authMode === "sign-up" && step === 2 ? (
                <>
                  <Field label="Grade / year" value={grade} onChange={setGrade} />
                  <div>
                    <Label>Subjects you study</Label>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {["Math", "Science", "English", "History", "CS"].map((subject) => (
                        <button
                          key={subject}
                          type="button"
                          onClick={() => toggleSubject(subject)}
                          className={`rounded-lg border px-3 py-2 text-sm ${
                            subjects.includes(subject)
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border/60 bg-background/50"
                          }`}
                        >
                          {subject}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {props.authMode === "sign-up" && (
                    <Field
                      label="Full name"
                      value={props.fullName}
                      onChange={props.onFullNameChange}
                    />
                  )}
                  <Field
                    label="Email address"
                    type="email"
                    value={props.email}
                    onChange={props.onEmailChange}
                  />
                  <Field
                    label="Password"
                    type="password"
                    value={props.password}
                    onChange={props.onPasswordChange}
                  />
                  {props.authMode === "sign-up" && (
                    <div>
                      <Label>I am a</Label>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        {(["student", "parent"] as const).map((role) => (
                          <button
                            key={role}
                            type="button"
                            onClick={() => props.onAuthRoleChange(role)}
                            className={`rounded-lg border px-3 py-3 text-sm capitalize ${
                              props.role === role
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border/60 bg-background/50"
                            }`}
                          >
                            {role}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              <Button
                className="w-full"
                disabled={props.isBusy || !canContinue}
                onClick={() => {
                  if (props.authMode === "sign-up" && step === 1) {
                    setStep(2);
                    return;
                  }
                  props.onAuth();
                }}
              >
                {props.isBusy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {props.authMode === "sign-in"
                  ? "Sign in"
                  : step === 1
                    ? "Create account"
                    : "Start learning"}
              </Button>
              {props.authMode === "sign-up" && (
                <div className="text-center text-sm text-muted-foreground">Step {step} of 2</div>
              )}
            </div>
          )}
          {props.status && <p className="mt-4 text-sm text-muted-foreground">{props.status}</p>}
        </div>
      </div>
    </div>
  );
}

function ToolShell(props: { sidebar: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid gap-6 xl:grid-cols-[280px_1fr]">
      <aside className="rounded-lg border border-border/60 bg-card p-4">{props.sidebar}</aside>
      <div className="min-w-0">{props.children}</div>
    </div>
  );
}

function Section(props: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-border/60 bg-card p-5">
      <h2 className="mb-5 font-display text-2xl font-semibold">{props.title}</h2>
      {props.children}
    </section>
  );
}

function MetricCard(props: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  note: string;
  value: string | number;
}) {
  return (
    <div className="rounded-lg border border-border/60 bg-card p-4">
      <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <props.icon className="h-5 w-5" />
      </div>
      <div className="text-sm text-muted-foreground">{props.label}</div>
      <div className="mt-1 text-2xl font-semibold">{props.value}</div>
      <div className="mt-1 text-sm text-muted-foreground">{props.note}</div>
    </div>
  );
}

function BadgeIcon(props: { icon: string; label: string }) {
  return (
    <div className="rounded-lg border border-border/60 bg-background/50 p-2">
      <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg bg-accent/15 font-semibold text-accent">
        {props.icon}
      </div>
      <div className="mt-2 text-xs text-muted-foreground">{props.label}</div>
    </div>
  );
}

function MiniFeature(props: { icon: React.ComponentType<{ className?: string }>; label: string }) {
  return (
    <div className="rounded-lg border border-border/60 bg-card/80 p-3">
      <props.icon className="mb-3 h-5 w-5 text-primary" />
      <div className="text-sm font-medium">{props.label}</div>
    </div>
  );
}

function PanelTitle(props: { title: string; className?: string }) {
  return (
    <h3
      className={`mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground ${props.className ?? ""}`}
    >
      {props.title}
    </h3>
  );
}

function StatCard(props: { label: string; value: string | number; note: string }) {
  return (
    <div className="rounded-lg border border-border/60 bg-card p-4">
      <div className="text-sm text-muted-foreground">{props.label}</div>
      <div className="mt-2 text-3xl font-semibold">{props.value}</div>
      <div className="mt-1 text-sm text-muted-foreground">{props.note}</div>
    </div>
  );
}

function LeaderboardPanel(props: { rows: DashboardData["leaderboard"]; currentUserId?: string }) {
  return (
    <Section title="Weekly leaderboard">
      {props.rows.length ? (
        <div className="space-y-3">
          {props.rows.map((row, index) => {
            const name = row.full_name || "Student";
            return (
              <div
                key={row.id}
                className="flex items-center gap-3 rounded-lg border border-border/60 bg-background/40 p-3"
              >
                <div className="w-5 text-sm text-muted-foreground">{index + 1}</div>
                <Avatar initials={getInitials(name)} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium" title={name}>
                    {name}
                    {row.id === props.currentUserId ? " (you)" : ""}
                  </div>
                  <div className="text-sm text-muted-foreground">{row.streak_days}-day streak</div>
                </div>
                <Badge variant="outline">{row.xp_this_week} XP</Badge>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="No leaderboard data"
          body="Weekly XP rows will appear after students earn XP."
        />
      )}
    </Section>
  );
}

function EmptyState(props: { title: string; body: string }) {
  return (
    <div className="rounded-lg border border-dashed border-border/70 bg-background/40 p-5 text-sm">
      <div className="font-medium">{props.title}</div>
      <p className="mt-1 text-muted-foreground">{props.body}</p>
    </div>
  );
}
function Avatar(props: { initials: string; size?: "sm" | "md" }) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-lg bg-primary/15 font-semibold text-primary ${
        props.size === "sm" ? "h-9 w-9 text-sm" : "h-11 w-11"
      }`}
    >
      {props.initials}
    </div>
  );
}

function HistoryRow(props: { title: string; meta: string }) {
  return (
    <div className="mb-2 rounded-lg border border-border/60 bg-background/40 p-3">
      <div className="text-sm font-medium">{props.title}</div>
      <div className="mt-1 text-xs text-muted-foreground">{props.meta}</div>
    </div>
  );
}

function HistoryList(props: { sessions: DashboardData["recentSessions"]; empty: string }) {
  if (!props.sessions.length) {
    return <EmptyState title="Nothing saved yet" body={props.empty} />;
  }

  return (
    <div className="space-y-2">
      {props.sessions.map((session) => (
        <HistoryRow
          key={session.id}
          title={session.title || formatToolName(session.type)}
          meta={`${session.subject ? formatToolName(session.subject) : formatToolName(session.type)} - ${new Date(session.created_at).toLocaleDateString()} - +${session.xp_earned} XP`}
        />
      ))}
    </div>
  );
}

function ChatBubble(props: { role: string; children: React.ReactNode; alignRight?: boolean }) {
  return (
    <div className={`flex ${props.alignRight ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[88%] rounded-lg border border-border/60 p-4 ${props.alignRight ? "bg-primary text-primary-foreground" : "bg-background/60"}`}
      >
        <div className="mb-2 text-xs font-semibold opacity-75">{props.role}</div>
        <div className="text-sm leading-relaxed">{props.children}</div>
      </div>
    </div>
  );
}

function FormattedAIResponse(props: { text: string }) {
  const lines = props.text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="space-y-3 text-sm leading-relaxed">
      {lines.map((line, index) => {
        const cleanLine = line.replace(/^[-*]\s+/, "");

        if (/^---+$/.test(line)) {
          return <div key={index} className="h-px bg-border/70" />;
        }

        if (line.startsWith("###")) {
          return (
            <h4 key={index} className="pt-2 text-base font-semibold text-foreground">
              <InlineMarkdown text={line.replace(/^###\s*/, "")} />
            </h4>
          );
        }

        if (line.startsWith("##")) {
          return (
            <h3 key={index} className="pt-2 text-lg font-semibold text-foreground">
              <InlineMarkdown text={line.replace(/^##\s*/, "")} />
            </h3>
          );
        }

        if (line.startsWith("#")) {
          return (
            <h2 key={index} className="font-display text-2xl font-semibold text-foreground">
              <InlineMarkdown text={line.replace(/^#\s*/, "")} />
            </h2>
          );
        }

        if (/^\$\$.*\$\$$/.test(line)) {
          return (
            <div
              key={index}
              className="overflow-x-auto rounded-lg border border-primary/20 bg-primary/10 px-4 py-3 text-center font-mono text-base font-semibold text-primary"
            >
              {line.replaceAll("$$", "")}
            </div>
          );
        }

        if (
          /^(Step\s+\d+|Quick Check|Check your answer|The Big Idea|Answer|Solution)/i.test(
            cleanLine,
          )
        ) {
          return (
            <div key={index} className="rounded-lg border border-border/60 bg-card/70 p-3">
              <div className="font-semibold text-foreground">
                <InlineMarkdown text={cleanLine} />
              </div>
            </div>
          );
        }

        return (
          <p key={index} className="text-muted-foreground">
            <InlineMarkdown text={cleanLine} />
          </p>
        );
      })}
    </div>
  );
}

function ThinkingBubble() {
  return (
    <div className="flex items-center gap-3 text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin text-primary" />
      <span>EduAI is thinking...</span>
      <span className="flex gap-1">
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.2s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.1s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary" />
      </span>
    </div>
  );
}

function InlineMarkdown(props: { text: string }) {
  const parts = props.text.split(/(\*\*[^*]+\*\*)/g);

  return (
    <>
      {parts.map((part, index) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={index} className="font-semibold text-foreground">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={index}>{part.replaceAll("`", "")}</span>
        ),
      )}
    </>
  );
}

function DeckRow(props: { title: string; count: string; note: string }) {
  return (
    <div className="mb-2 flex items-center justify-between rounded-lg border border-border/60 bg-background/40 p-3">
      <div>
        <div className="text-sm font-medium">{props.title}</div>
        <div className="text-xs text-muted-foreground">{props.note}</div>
      </div>
      <div className="text-xl font-semibold">{props.count}</div>
    </div>
  );
}

function Field(props: {
  label: string;
  type?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="min-w-0 space-y-2">
      <Label>{props.label}</Label>
      <Input
        className="min-w-0"
        type={props.type}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
      />
    </div>
  );
}

function ProgressRow(props: { label: string; value: number; max: number }) {
  const percent = Math.min(100, Math.round((props.value / props.max) * 100));
  return (
    <div className="mb-4">
      <div className="mb-2 flex justify-between text-sm">
        <span>{props.label}</span>
        <span className="text-muted-foreground">{props.value}</span>
      </div>
      <Progress value={percent} />
    </div>
  );
}

function InfoRow(props: { label: string; value: string | number }) {
  return (
    <div className="min-w-0 rounded-lg border border-border/60 bg-background/40 p-3">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{props.label}</div>
      <div className="mt-1 break-words font-medium">{props.value}</div>
    </div>
  );
}

function isToolView(id: ViewId): id is AiSessionType {
  return [
    "homework_helper",
    "quiz_generator",
    "writing_assistant",
    "math_solver",
    "flashcard_generator",
    "study_planner",
    "oral_practice",
    "science_explainer",
  ].includes(id);
}

function defaultPrompt(id: ViewId) {
  const prompts: Partial<Record<ViewId, string>> = {
    homework_helper: "",
    writing_assistant: "",
    math_solver: "",
    science_explainer: "",
    quiz_generator: "",
    flashcard_generator: "",
    study_planner: "",
    oral_practice: "",
  };
  return prompts[id] ?? "";
}

function titleForView(view: ViewId) {
  return navItems.find((item) => item.id === view)?.label ?? "Dashboard";
}

function toolDescription(id: ViewId) {
  const descriptions: Partial<Record<ViewId, string>> = {
    homework_helper: "Step-by-step guidance for any subject",
    quiz_generator: "Auto-generate quizzes from any topic",
    writing_assistant: "Improve essays, grammar, structure",
    math_solver: "Solve with full step-by-step working",
    flashcard_generator: "AI-made cards with spaced repetition",
    study_planner: "Smart weekly schedule with tasks",
  };
  return descriptions[id] ?? "Learning tool";
}

function formatToolName(type: string) {
  return type.replaceAll("_", " ");
}

function toolHistory(dashboard: DashboardData | null, type: AiSessionType) {
  return (dashboard?.recentSessions ?? []).filter((session) => session.type === type);
}

function countWords(value: string) {
  return value.trim().split(/\s+/).filter(Boolean).length;
}

function firstName(name: string) {
  return name.split(/\s+/).filter(Boolean)[0] ?? "Student";
}

function formatTaskTime(task: StudyTask) {
  const time = task.due_time?.slice(0, 5) ?? "Any time";
  const duration = task.duration_min ? `${task.duration_min}m` : "No duration";
  const dueDate = task.due_date ? new Date(task.due_date).toLocaleDateString() : "No date";
  return `${dueDate} - ${time} - ${duration}`;
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}
