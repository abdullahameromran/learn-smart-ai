import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.mjs?url";
import {
  BarChart3,
  BookOpen,
  Bot,
  Brain,
  CalendarDays,
  Check,
  ChevronRight,
  CreditCard,
  FileText,
  Flame,
  History,
  Keyboard,
  Languages,
  LayoutDashboard,
  Lightbulb,
  Loader2,
  LogOut,
  Menu,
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
  Upload,
  User,
  Users,
  X,
  Zap,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { AI_NAME, APP_NAME, BrandLogo } from "@/components/brand";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
  CommandSeparator,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { ThemeToggle } from "@/components/theme-toggle";
import { Textarea } from "@/components/ui/textarea";
import {
  callAI,
  createCheckoutSession,
  createEnterpriseRequest,
  createStudyTask,
  getDashboardData,
  getEnterpriseRequests,
  getLinkedStudentSummaries,
  getSessionMessages,
  isSupabaseConfigured,
  linkStudentToParent,
  sendPasswordResetEmail,
  saveQuizAttemptForSession,
  signInWithEmail,
  signInWithGoogle,
  signOut,
  signUpWithEmail,
  supabase,
  updatePassword,
  updateEnterpriseRequestStatus,
  updateProfile,
  updateStudyTaskCompletion,
  uploadLearningFile,
  type AcademicLevel,
  type AiSessionType,
  type BillingInterval,
  type DashboardData,
  type EnterpriseRequest,
  type LearningFile,
  type LinkedStudentSummary,
  type RecentSession,
  type SessionMessage,
  type StudyTask,
  type SubscriptionPlan,
  type SubjectArea,
} from "@/lib/supabase";

type ViewId =
  | "dashboard"
  | "tools"
  | "homework_helper"
  | "quiz_generator"
  | "writing_assistant"
  | "math_solver"
  | "flashcard_generator"
  | "study_planner"
  | "oral_practice"
  | "science_explainer"
  | "analytics"
  | "saved_history"
  | "parent_dashboard"
  | "admin_dashboard"
  | "university_tools"
  | "subscriptions"
  | "leaderboard"
  | "contact"
  | "settings";

const viewSlugs: Record<ViewId, string> = {
  dashboard: "dashboard",
  tools: "tools",
  homework_helper: "homework-helper",
  quiz_generator: "quiz-generator",
  writing_assistant: "writing-assistant",
  math_solver: "math-solver",
  flashcard_generator: "flashcards",
  study_planner: "study-planner",
  oral_practice: "oral-coach",
  science_explainer: "science-explainer",
  analytics: "analytics",
  saved_history: "saved-history",
  parent_dashboard: "parent-dashboard",
  admin_dashboard: "admin-dashboard",
  university_tools: "university-tools",
  subscriptions: "pricing",
  leaderboard: "leaderboard",
  contact: "contact",
  settings: "settings",
};

const viewBySlug = new Map<string, ViewId>(
  Object.entries(viewSlugs).map(([view, slug]) => [slug, view as ViewId]),
);

type ShortcutItem = {
  id: string;
  group: "Global Actions" | "Navigation";
  label: string;
  keys: string[];
  view?: ViewId;
  action?: "help" | "refresh";
};

const navigationShortcuts: Array<ShortcutItem & { view: ViewId; sequenceKey: string }> = [
  {
    id: "nav-dashboard",
    group: "Navigation",
    label: "Go to Dashboard",
    keys: ["G", "H"],
    view: "dashboard",
    sequenceKey: "h",
  },
  {
    id: "nav-tools",
    group: "Navigation",
    label: "Go to Tools",
    keys: ["G", "T"],
    view: "tools",
    sequenceKey: "t",
  },
  {
    id: "nav-homework",
    group: "Navigation",
    label: "Go to Homework Helper",
    keys: ["G", "W"],
    view: "homework_helper",
    sequenceKey: "w",
  },
  {
    id: "nav-quiz",
    group: "Navigation",
    label: "Go to Quiz Generator",
    keys: ["G", "Q"],
    view: "quiz_generator",
    sequenceKey: "q",
  },
  {
    id: "nav-writing",
    group: "Navigation",
    label: "Go to Writing Assistant",
    keys: ["G", "I"],
    view: "writing_assistant",
    sequenceKey: "i",
  },
  {
    id: "nav-math",
    group: "Navigation",
    label: "Go to Math Solver",
    keys: ["G", "M"],
    view: "math_solver",
    sequenceKey: "m",
  },
  {
    id: "nav-flashcards",
    group: "Navigation",
    label: "Go to Flashcards",
    keys: ["G", "F"],
    view: "flashcard_generator",
    sequenceKey: "f",
  },
  {
    id: "nav-planner",
    group: "Navigation",
    label: "Go to Study Planner",
    keys: ["G", "P"],
    view: "study_planner",
    sequenceKey: "p",
  },
  {
    id: "nav-analytics",
    group: "Navigation",
    label: "Go to Analytics",
    keys: ["G", "A"],
    view: "analytics",
    sequenceKey: "a",
  },
  {
    id: "nav-history",
    group: "Navigation",
    label: "Go to Saved History",
    keys: ["G", "S"],
    view: "saved_history",
    sequenceKey: "s",
  },
  {
    id: "nav-parent",
    group: "Navigation",
    label: "Go to Parent Dashboard",
    keys: ["G", "R"],
    view: "parent_dashboard",
    sequenceKey: "r",
  },
  {
    id: "nav-admin",
    group: "Navigation",
    label: "Go to Admin Dashboard",
    keys: ["G", "A"],
    view: "admin_dashboard",
    sequenceKey: "a",
  },
  {
    id: "nav-university",
    group: "Navigation",
    label: "Go to University Tools",
    keys: ["G", "U"],
    view: "university_tools",
    sequenceKey: "u",
  },
  {
    id: "nav-plans",
    group: "Navigation",
    label: "Go to Plans",
    keys: ["G", "B"],
    view: "subscriptions",
    sequenceKey: "b",
  },
  {
    id: "nav-leaderboard",
    group: "Navigation",
    label: "Go to Leaderboard",
    keys: ["G", "L"],
    view: "leaderboard",
    sequenceKey: "l",
  },
  {
    id: "nav-settings",
    group: "Navigation",
    label: "Go to Settings",
    keys: ["G", "E"],
    view: "settings",
    sequenceKey: "e",
  },
  {
    id: "nav-contact",
    group: "Navigation",
    label: "Go to Contact",
    keys: ["G", "C"],
    view: "contact",
    sequenceKey: "c",
  },
];

function viewPath(view: ViewId) {
  return view === "dashboard" ? "/dashboard" : `/dashboard/${viewSlugs[view]}`;
}

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  const tagName = target.tagName.toLowerCase();
  return (
    target.isContentEditable ||
    tagName === "input" ||
    tagName === "textarea" ||
    tagName === "select"
  );
}

function viewFromSlug(slug?: string): ViewId | null {
  if (!slug || slug === "dashboard") return "dashboard";
  const normalized = slug.replace(/_/g, "-").toLowerCase();
  if (normalized === "plans") return "subscriptions";
  return viewBySlug.get(normalized) ?? viewBySlug.get(normalized.replace(/s$/, "")) ?? null;
}

type QuizOption = {
  label: string;
  text: string;
  value: string;
};

type QuizQuestion = {
  question_text: string;
  question_type?: string;
  options?: Array<{ label?: string; text?: string } | string>;
  correct_answer: string;
  explanation?: string;
};

type GeneratedQuiz = {
  title: string;
  questions: QuizQuestion[];
};

type GeneratedFlashcard = {
  front: string;
  back: string;
  hint?: string | null;
};

type GeneratedFlashcardDeck = {
  deck_title: string;
  cards: GeneratedFlashcard[];
};

type GeneratedStudyPlan = {
  plan_title?: string;
  goal?: string;
  weekly_schedule?: Record<
    string,
    Array<{
      time?: string;
      subject?: string;
      duration_min?: number;
      task?: string;
      description?: string;
    }>
  >;
  tips?: string[];
  milestones?: string[];
};

type GeneratedMathStep = {
  step?: number;
  description?: string;
  expression?: string;
};

type GeneratedMathSolution = {
  topic?: string;
  steps?: GeneratedMathStep[];
  final_answer?: string;
  explanation?: string;
};

type WritingScoreBlock = {
  score?: number;
  issues?: string[];
  notes?: string;
};

type WritingAnalysis = {
  improved_text?: string;
  feedback?: {
    overall_score?: number;
    grammar?: WritingScoreBlock;
    structure?: WritingScoreBlock;
    clarity?: WritingScoreBlock;
    vocabulary?: WritingScoreBlock;
    suggestions?: string[];
  };
};

type OralScoreBlock = {
  score?: number;
  issues?: string[];
  notes?: string;
  suggestions?: string[];
};

type OralAnalysis = {
  feedback?: {
    overall_score?: number;
    pronunciation?: OralScoreBlock;
    fluency?: OralScoreBlock;
    grammar?: OralScoreBlock;
    vocabulary?: OralScoreBlock;
  };
  corrected_transcript?: string;
  practice_sentences?: string[];
};

const navItems: Array<{
  id: ViewId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  phase2?: boolean;
  disabled?: boolean;
}> = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "tools", label: "Tools", icon: Sparkles },
  { id: "homework_helper", label: "Homework helper", icon: BookOpen },
  { id: "quiz_generator", label: "Quiz generator", icon: Brain },
  { id: "writing_assistant", label: "Writing assistant", icon: PenLine },
  { id: "math_solver", label: "Math solver", icon: Sigma },
  { id: "flashcard_generator", label: "Flashcards", icon: Sparkles },
  { id: "study_planner", label: "Study planner", icon: CalendarDays },
  { id: "oral_practice", label: "Oral coach", icon: Mic, phase2: true, disabled: true },
  {
    id: "science_explainer",
    label: "Science explainer",
    icon: Lightbulb,
    phase2: true,
    disabled: true,
  },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "saved_history", label: "History", icon: History },
  { id: "parent_dashboard", label: "Parent dashboard", icon: Users },
  { id: "admin_dashboard", label: "Admin dashboard", icon: User },
  { id: "university_tools", label: "University tools", icon: FileText },
  { id: "subscriptions", label: "Subscription", icon: CreditCard },
  { id: "leaderboard", label: "Leaderboard", icon: Trophy },
  { id: "contact", label: "Contact Us", icon: Send },
  { id: "settings", label: "Profile", icon: Settings },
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

const toolGroups: Array<{
  id: string;
  title: string;
  tagline: string;
  icon: React.ComponentType<{ className?: string }>;
  tools: Array<{ view: ViewId; description: string; color: string }>;
}> = [
  {
    id: "learning",
    title: "Learning Tools",
    tagline: "Study smarter",
    icon: BookOpen,
    tools: [
      {
        view: "homework_helper",
        description: "Ask a question and get a clear step-by-step explanation.",
        color: "bg-blue-100 text-blue-700",
      },
      {
        view: "quiz_generator",
        description: "Turn a topic, note, or file into practice questions.",
        color: "bg-emerald-100 text-emerald-700",
      },
      {
        view: "writing_assistant",
        description: "Improve grammar, structure, clarity, and academic writing.",
        color: "bg-violet-100 text-violet-700",
      },
      {
        view: "math_solver",
        description: "Solve math problems with readable steps.",
        color: "bg-orange-100 text-orange-700",
      },
      {
        view: "flashcard_generator",
        description: "Create flashcards from notes or uploaded material.",
        color: "bg-pink-100 text-pink-700",
      },
    ],
  },
  {
    id: "planning",
    title: "Planning & Progress",
    tagline: "Stay on track",
    icon: CalendarDays,
    tools: [
      {
        view: "study_planner",
        description: "Build a simple study plan for exams and weekly goals.",
        color: "bg-cyan-100 text-cyan-700",
      },
      {
        view: "analytics",
        description: "Review progress, study time, and weak areas.",
        color: "bg-slate-100 text-slate-700",
      },
      {
        view: "saved_history",
        description: "Open past AI outputs and saved study sessions.",
        color: "bg-amber-100 text-amber-700",
      },
      {
        view: "university_tools",
        description: "Research, citations, summaries, and presentation support.",
        color: "bg-indigo-100 text-indigo-700",
      },
    ],
  },
];

const subjectButtons: SubjectArea[] = ["math", "science", "english", "history"];

const academicLevels: Array<{ value: AcademicLevel; label: string; note: string }> = [
  {
    value: "elementary_school",
    label: "Elementary School",
    note: "Simple language, examples, confidence building",
  },
  {
    value: "middle_school",
    label: "Middle School",
    note: "Clear steps, vocabulary support, guided practice",
  },
  {
    value: "high_school",
    label: "High School",
    note: "Exam-ready explanations and stronger reasoning",
  },
  {
    value: "college_university",
    label: "College / University",
    note: "Academic depth, research framing, citations",
  },
  {
    value: "certification_bootcamp",
    label: "Certification / Bootcamp",
    note: "Practical mastery, technical drills, career context",
  },
];

const subscriptionPlans: Array<{
  id: SubscriptionPlan;
  name: string;
  monthlyPrice: string;
  annualPrice: string;
  annualSavings: string;
  accounts: string;
  bestFor: string;
  description: string;
  features: string[];
}> = [
  {
    id: "free",
    name: "Free",
    monthlyPrice: "$0",
    annualPrice: "-",
    annualSavings: "",
    accounts: "1",
    bestFor: "Trying the platform",
    description: "Limited daily usage for trying the core tools.",
    features: ["Limited core AI tools", "Basic dashboard", "Multi-device access"],
  },
  {
    id: "pro_student",
    name: "Pro Student",
    monthlyPrice: "$9.99/month",
    annualPrice: "$79/year",
    annualSavings: "Save $40.88/year",
    accounts: "1",
    bestFor: "Individual students",
    description: "Core AI learning tools for independent learners.",
    features: ["Unlimited core tools", "Full saved history", "Study streaks"],
  },
  {
    id: "premium_ai_coach",
    name: "Premium AI Coach",
    monthlyPrice: "$19.99/month",
    annualPrice: "$149/year",
    annualSavings: "Save $90.88/year",
    accounts: "1",
    bestFor: "Serious learners and exam prep",
    description: "Advanced coaching, analytics, and academic support.",
    features: ["Advanced analytics", "Priority AI responses", "Advanced oral feedback"],
  },
  {
    id: "family",
    name: "Family Plan",
    monthlyPrice: "$29.99/month",
    annualPrice: "$249/year",
    annualSavings: "Save $110.88/year",
    accounts: "Up to 5 students",
    bestFor: "Families with multiple children",
    description: "Up to 5 student accounts with parent visibility.",
    features: ["Full parent dashboard", "Family analytics", "Weekly progress reports"],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    monthlyPrice: "Custom",
    annualPrice: "Custom",
    annualSavings: "Custom discount",
    accounts: "School / institution",
    bestFor: "Schools and universities",
    description: "School, university, academy, and tutoring center licensing.",
    features: ["Teacher dashboards", "Classrooms", "Institution analytics"],
  },
];

type StudentBillingPlan = Exclude<SubscriptionPlan, "enterprise">;

const studentPlanIds: StudentBillingPlan[] = ["free", "pro_student", "premium_ai_coach", "family"];

const pricingFeatureRows: Array<{
  feature: string;
  values: Record<StudentBillingPlan, string>;
}> = [
  {
    feature: "Monthly price",
    values: {
      free: "$0",
      pro_student: "$9.99/month",
      premium_ai_coach: "$19.99/month",
      family: "$29.99/month",
    },
  },
  {
    feature: "Annual price",
    values: {
      free: "-",
      pro_student: "$79/year",
      premium_ai_coach: "$149/year",
      family: "$249/year",
    },
  },
  {
    feature: "Number of accounts",
    values: {
      free: "1",
      pro_student: "1",
      premium_ai_coach: "1",
      family: "Up to 5 students",
    },
  },
  {
    feature: "Homework Helper",
    values: {
      free: "Limited daily usage",
      pro_student: "Unlimited",
      premium_ai_coach: "Unlimited",
      family: "Unlimited",
    },
  },
  {
    feature: "Quiz Generator",
    values: {
      free: "Limited",
      pro_student: "Unlimited",
      premium_ai_coach: "Unlimited",
      family: "Unlimited",
    },
  },
  {
    feature: "Writing Assistant",
    values: {
      free: "Limited",
      pro_student: "Unlimited",
      premium_ai_coach: "Unlimited",
      family: "Unlimited",
    },
  },
  {
    feature: "Math Solver",
    values: {
      free: "Limited",
      pro_student: "Unlimited",
      premium_ai_coach: "Unlimited",
      family: "Unlimited",
    },
  },
  {
    feature: "Flashcard Generator",
    values: {
      free: "Limited",
      pro_student: "Unlimited",
      premium_ai_coach: "Unlimited",
      family: "Unlimited",
    },
  },
  {
    feature: "Science Explainer",
    values: {
      free: "Basic",
      pro_student: "Full access",
      premium_ai_coach: "Advanced AI explanations",
      family: "Advanced AI explanations",
    },
  },
  {
    feature: "Study Planner",
    values: {
      free: "Basic",
      pro_student: "Full access",
      premium_ai_coach: "Smart AI planning",
      family: "Smart AI planning",
    },
  },
  {
    feature: "Saved History",
    values: {
      free: "Limited",
      pro_student: "Full history",
      premium_ai_coach: "Full history",
      family: "Full family history",
    },
  },
  {
    feature: "Student Dashboard",
    values: {
      free: "Basic",
      pro_student: "Full dashboard",
      premium_ai_coach: "Advanced dashboard",
      family: "Family dashboard",
    },
  },
  {
    feature: "Oral Practice Coach",
    values: {
      free: "-",
      pro_student: "Basic version",
      premium_ai_coach: "Advanced AI feedback",
      family: "Advanced AI feedback",
    },
  },
  {
    feature: "Explain Simply Mode",
    values: {
      free: "Limited",
      pro_student: "Full access",
      premium_ai_coach: "Full access",
      family: "Full access",
    },
  },
  {
    feature: "Upload Notes -> Quiz/Flashcards",
    values: {
      free: "Limited",
      pro_student: "Full access",
      premium_ai_coach: "Full access",
      family: "Full access",
    },
  },
  {
    feature: "Gamification & Rewards",
    values: {
      free: "-",
      pro_student: "Basic",
      premium_ai_coach: "Advanced",
      family: "Advanced",
    },
  },
  {
    feature: "AI Performance Analytics",
    values: {
      free: "-",
      pro_student: "Basic insights",
      premium_ai_coach: "Advanced analytics",
      family: "Family analytics",
    },
  },
  {
    feature: "Parent Dashboard",
    values: {
      free: "-",
      pro_student: "-",
      premium_ai_coach: "Limited",
      family: "Full parent dashboard",
    },
  },
  {
    feature: "Weekly Progress Reports",
    values: {
      free: "-",
      pro_student: "-",
      premium_ai_coach: "Yes",
      family: "Yes",
    },
  },
  {
    feature: "Study Streaks & Achievements",
    values: {
      free: "-",
      pro_student: "Yes",
      premium_ai_coach: "Yes",
      family: "Yes",
    },
  },
  {
    feature: "Priority AI Responses",
    values: {
      free: "-",
      pro_student: "-",
      premium_ai_coach: "Yes",
      family: "Yes",
    },
  },
  {
    feature: "Multi-device Access",
    values: {
      free: "Yes",
      pro_student: "Yes",
      premium_ai_coach: "Yes",
      family: "Yes",
    },
  },
  {
    feature: "Best for",
    values: {
      free: "Trying the platform",
      pro_student: "Individual students",
      premium_ai_coach: "Serious learners & exam prep",
      family: "Families with multiple children",
    },
  },
];

const universityToolOptions = [
  [
    "Research paper assistant",
    "research_paper",
    "Improve thesis, argument flow, evidence, and academic structure.",
    FileText,
  ],
  [
    "APA / MLA citation support",
    "citation_support",
    "Format references and in-text citation guidance.",
    PenLine,
  ],
  [
    "Study material summarizer",
    "material_summary",
    "Summarize notes into key ideas, definitions, and exam points.",
    BookOpen,
  ],
  [
    "Presentation preparation",
    "presentation_prep",
    "Create outline, speaker notes, and practice prompts.",
    Lightbulb,
  ],
  [
    "University exam prep",
    "university_exam_prep",
    "Build review plans, practice questions, and weak-area drills.",
    Brain,
  ],
  [
    "Technical subject assistance",
    "technical_subject",
    "Explain CS, engineering, data, and technical concepts.",
    Sigma,
  ],
] as const;

export function AIWorkspace(props: { initialView?: ViewId } = {}) {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authMode, setAuthMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [authRole, setAuthRole] = useState<"student" | "parent">("student");
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [activeView, setActiveView] = useState<ViewId>(props.initialView ?? "dashboard");
  const [subject, setSubject] = useState<SubjectArea>("math");
  const [prompt, setPrompt] = useState("");
  const [submittedPrompt, setSubmittedPrompt] = useState("");
  const [response, setResponse] = useState("");
  const [activeMessages, setActiveMessages] = useState<SessionMessage[]>([]);
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [status, setStatus] = useState("");
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [dashboardError, setDashboardError] = useState("");
  const [linkedStudents, setLinkedStudents] = useState<LinkedStudentSummary[]>([]);
  const [localRecentSessions, setLocalRecentSessions] = useState<RecentSession[]>([]);
  const [isBusy, setIsBusy] = useState(false);
  const [isDashboardLoading, setIsDashboardLoading] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [shortcutPrefix, setShortcutPrefix] = useState("");
  const roleDefaultAppliedRef = useRef(Boolean(props.initialView));
  const hasInitialView = Boolean(props.initialView);

  const authDisplayName =
    typeof session?.user.user_metadata?.full_name === "string"
      ? session.user.user_metadata.full_name
      : typeof session?.user.user_metadata?.name === "string"
        ? session.user.user_metadata.name
        : "";
  const studentName = dashboard?.profile?.full_name || authDisplayName || "Learner";
  const isParent = dashboard?.profile?.role === "parent";
  const isAdmin = dashboard?.profile?.role === "admin";
  const canUseShortcuts = isAdmin;
  const initials = getInitials(studentName);
  const grade = dashboard?.profile?.grade_level ?? null;
  const academicLevel = dashboard?.profile?.academic_level ?? academicLevelFromGrade(grade);
  const subscriptionPlan = dashboard?.profile?.subscription_plan ?? "free";
  const totalXp = Math.max(dashboard?.profile?.xp_total ?? 0, dashboard?.sessionXpTotal ?? 0);
  const streak = Math.max(dashboard?.profile?.streak_days ?? 0, dashboard?.sessionStreakDays ?? 0);
  const weekTotals = useMemo(() => {
    const stats = dashboard?.weekStats ?? [];
    const recentSessions = dashboard?.recentSessions ?? [];
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - 6);
    weekStart.setHours(0, 0, 0, 0);
    const weeklySessions = recentSessions.filter(
      (session) => Date.parse(session.created_at) >= weekStart.getTime(),
    );
    const sessionXp = weeklySessions.reduce((sum, session) => sum + (session.xp_earned ?? 0), 0);
    const statXp = stats.reduce((sum, row) => sum + row.xp_earned, 0);
    const statSessions = stats.reduce((sum, row) => sum + row.sessions_count, 0);
    const statQuizzes = stats.reduce((sum, row) => sum + row.quizzes_taken, 0);

    return {
      xp: Math.max(statXp, sessionXp),
      minutes: Math.max(
        stats.reduce((sum, row) => sum + row.minutes_studied, 0),
        weeklySessions.length * 5,
      ),
      sessions: Math.max(statSessions, weeklySessions.length),
      quizzes: Math.max(
        statQuizzes,
        weeklySessions.filter((session) => ["quiz", "quiz_generator"].includes(session.type))
          .length,
      ),
    };
  }, [dashboard]);

  const visibleDashboard = useMemo(() => {
    if (!dashboard && !localRecentSessions.length) return dashboard;

    const serverSessions = dashboard?.recentSessions ?? [];
    const recentSessions = [
      ...localRecentSessions,
      ...serverSessions.filter(
        (serverSession) =>
          !localRecentSessions.some((localSession) => localSession.id === serverSession.id),
      ),
    ];

    if (dashboard) return { ...dashboard, recentSessions };

    return {
      profile: null,
      recentSessions,
      todayTasks: [],
      weekStats: [],
      monthSessionCount: 0,
      todaySessionCount: 0,
      sessionXpTotal: 0,
      sessionStreakDays: 0,
      deckCount: 0,
      badgeCount: 0,
      cardsDueCount: 0,
      leaderboard: [],
      recentDecks: [],
    } satisfies DashboardData;
  }, [dashboard, localRecentSessions]);

  const visibleNavItems = useMemo(() => {
    if (dashboard?.profile?.role === "admin") {
      return navItems.filter((item) =>
        [
          "dashboard",
          "tools",
          "subscriptions",
          "saved_history",
          "contact",
          "admin_dashboard",
          "settings",
        ].includes(item.id),
      );
    }
    if (dashboard?.profile?.role !== "parent") {
      return navItems.filter((item) =>
        ["dashboard", "tools", "subscriptions", "saved_history", "contact", "settings"].includes(
          item.id,
        ),
      );
    }
    return navItems.filter((item) =>
      ["parent_dashboard", "subscriptions", "saved_history", "contact", "settings"].includes(
        item.id,
      ),
    );
  }, [dashboard?.profile?.role]);
  const visibleShortcutItems = useMemo(() => {
    const visibleViews = new Set(
      visibleNavItems.filter((item) => !item.disabled).map((item) => item.id),
    );
    const globalItems: ShortcutItem[] = [
      {
        id: "global-help",
        group: "Global Actions",
        label: "Show all keyboard shortcuts",
        keys: ["Ctrl", "/"],
        action: "help",
      },
      {
        id: "global-refresh",
        group: "Global Actions",
        label: "Refresh dashboard data",
        keys: ["R"],
        action: "refresh",
      },
    ];

    return [...globalItems, ...navigationShortcuts.filter((item) => visibleViews.has(item.view))];
  }, [visibleNavItems]);

  const selectView = useCallback((nextView: ViewId, options?: { replace?: boolean }) => {
    setActiveView(nextView);
    if (typeof window === "undefined") return;
    const nextPath = viewPath(nextView);
    if (window.location.pathname === nextPath) return;
    if (options?.replace) {
      window.history.replaceState({}, "", nextPath);
    } else {
      window.history.pushState({}, "", nextPath);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handlePopState = () => {
      const slug = window.location.pathname.replace(/^\/dashboard\/?/, "").split("/")[0];
      const nextView = viewFromSlug(slug);
      if (nextView) setActiveView(nextView);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === "PASSWORD_RECOVERY") setIsPasswordRecovery(true);
      setAuthReady(true);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  const loadDashboard = useCallback(
    async (userId = session?.user.id) => {
      if (!userId) return;
      setIsDashboardLoading(true);
      setDashboardError("");
      try {
        const nextDashboard = await getDashboardData(userId);
        setDashboard(nextDashboard);
        if (nextDashboard.profile?.role === "parent") {
          setLinkedStudents(await getLinkedStudentSummaries(userId));
        } else {
          setLinkedStudents([]);
        }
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
      setLinkedStudents([]);
      setDashboardError("");
      roleDefaultAppliedRef.current = hasInitialView;
      return;
    }

    void loadDashboard(session.user.id);
  }, [hasInitialView, loadDashboard, session]);

  useEffect(() => {
    if (hasInitialView) return;
    const role = dashboard?.profile?.role;
    if (!role || roleDefaultAppliedRef.current) return;
    roleDefaultAppliedRef.current = true;
    selectView(
      role === "admin" ? "admin_dashboard" : role === "parent" ? "parent_dashboard" : "dashboard",
      { replace: true },
    );
  }, [dashboard?.profile?.role, hasInitialView, selectView]);

  useEffect(() => {
    const role = dashboard?.profile?.role;
    if (
      role === "parent" &&
      !["parent_dashboard", "subscriptions", "saved_history", "contact", "settings"].includes(
        activeView,
      )
    ) {
      selectView("parent_dashboard", { replace: true });
    }
    if (
      role === "admin" &&
      ![
        "dashboard",
        "tools",
        "subscriptions",
        "saved_history",
        "contact",
        "admin_dashboard",
        "settings",
      ].includes(activeView)
    ) {
      selectView("admin_dashboard", { replace: true });
    }
  }, [activeView, dashboard?.profile?.role, selectView]);

  useEffect(() => {
    if (!shortcutPrefix) return;
    const timeout = window.setTimeout(() => setShortcutPrefix(""), 1400);
    return () => window.clearTimeout(timeout);
  }, [shortcutPrefix]);

  useEffect(() => {
    if (!session || !canUseShortcuts) return;

    function handleShortcut(event: KeyboardEvent) {
      if (isEditableTarget(event.target)) return;
      const key = event.key.toLowerCase();

      if ((event.ctrlKey || event.metaKey) && event.key === "/") {
        event.preventDefault();
        setIsShortcutsOpen((open) => !open);
        setShortcutPrefix("");
        return;
      }

      if (isShortcutsOpen) return;

      if (key === "r" && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        void loadDashboard();
        setShortcutPrefix("");
        return;
      }

      if (key === "g" && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        setShortcutPrefix("g");
        return;
      }

      if (shortcutPrefix === "g") {
        const visibleViews = new Set(
          visibleNavItems.filter((item) => !item.disabled).map((item) => item.id),
        );
        const shortcut = navigationShortcuts.find(
          (item) => item.sequenceKey === key && visibleViews.has(item.view),
        );
        if (shortcut) {
          event.preventDefault();
          selectView(shortcut.view);
          resetActiveConversation(isToolView(shortcut.view) ? defaultPrompt(shortcut.view) : "");
        }
        setShortcutPrefix("");
      }
    }

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [
    canUseShortcuts,
    isShortcutsOpen,
    loadDashboard,
    selectView,
    session,
    shortcutPrefix,
    visibleNavItems,
  ]);

  function resetActiveConversation(nextPrompt = "") {
    setSessionId(undefined);
    setResponse("");
    setActiveMessages([]);
    setSubmittedPrompt("");
    setPrompt(nextPrompt);
    setStatus("");
  }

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

  async function handleGoogleSignIn() {
    setStatus("");
    setIsBusy(true);
    try {
      const result = await signInWithGoogle();
      if (result.error) throw result.error;
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Google sign-in failed.");
      setIsBusy(false);
    }
  }

  async function handlePasswordReset() {
    setStatus("");
    if (!email.trim()) {
      setStatus("Enter your email address first.");
      return;
    }

    setIsBusy(true);
    try {
      const result = await sendPasswordResetEmail(email.trim());
      if (result.error) throw result.error;
      setStatus("Password reset email sent. Check your inbox.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not send password reset email.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleUpdatePassword() {
    setStatus("");
    if (password.length < 6) {
      setStatus("Enter a new password with at least 6 characters.");
      return;
    }

    setIsBusy(true);
    try {
      const result = await updatePassword(password);
      if (result.error) throw result.error;
      setIsPasswordRecovery(false);
      setPassword("");
      setStatus("Password updated.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not update password.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleAsk(
    type: AiSessionType = activeView as AiSessionType,
    promptOverride?: string,
    metadataOverride?: Record<string, unknown>,
    sourceFileId?: string,
  ) {
    setStatus("");
    setIsBusy(true);
    const activePrompt = promptOverride ?? prompt;
    if (!activePrompt.trim()) {
      setStatus("Enter a prompt first.");
      setIsBusy(false);
      return;
    }
    const trimmedPrompt = activePrompt.trim();
    const isChatSession = shouldContinueSession(type);
    const tempUserMessageId = `${type}-user-local-${Date.now()}`;
    setSubmittedPrompt(trimmedPrompt);
    setResponse("");
    if (isChatSession) {
      setPrompt("");
      setActiveMessages((current) => [
        ...current,
        {
          id: tempUserMessageId,
          session_id: sessionId ?? "pending",
          role: "user",
          content: trimmedPrompt,
          metadata: null,
          created_at: new Date().toISOString(),
        },
      ]);
    }
    const requestSubject = subjectForTool(type, subject);
    try {
      const result = await callAI({
        type,
        subject: requestSubject,
        prompt: trimmedPrompt,
        source_file_id: sourceFileId,
        session_id: shouldContinueSession(type) ? sessionId : undefined,
        metadata: {
          grade: grade ?? 10,
          academic_level: academicLevel,
          academic_level_label: formatAcademicLevel(academicLevel),
          subscription_plan: subscriptionPlan,
          difficulty: "medium",
          ...metadataOverride,
        },
      });
      setSessionId(result.session_id);
      setResponse(result.response);
      setActiveMessages((current) => {
        const userMessage: SessionMessage = {
          id: `${result.session_id}-user-local-${Date.now()}`,
          session_id: result.session_id,
          role: "user",
          content: trimmedPrompt,
          metadata: null,
          created_at: new Date().toISOString(),
        };
        const assistantMessage: SessionMessage = {
          id: `${result.session_id}-assistant-local-${Date.now()}`,
          session_id: result.session_id,
          role: "assistant",
          content: result.response,
          metadata: null,
          created_at: new Date().toISOString(),
        };

        if (!isChatSession) return [userMessage, assistantMessage];

        const normalizedMessages = current.length
          ? current.map((message) =>
              message.id === tempUserMessageId
                ? { ...message, id: userMessage.id, session_id: result.session_id }
                : message,
            )
          : [userMessage];

        return [...normalizedMessages, assistantMessage];
      });
      setLocalRecentSessions((current) => {
        const existing = current.find((item) => item.id === result.session_id);
        return [
          {
            id: result.session_id,
            type: dbTypeForTool(type),
            subject: requestSubject,
            metadata: metadataOverride ?? null,
            title: existing?.title ?? trimmedPrompt.slice(0, 80),
            xp_earned: result.xp_earned || existing?.xp_earned || 0,
            created_at: new Date().toISOString(),
          },
          ...current.filter((item) => item.id !== result.session_id),
        ];
      });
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

  async function openSessionHistory(selectedSession: RecentSession) {
    setStatus("Loading saved chat...");
    try {
      const messages = await getSessionMessages(selectedSession.id);
      const selectedMessages = selectHistoryMessages(messages);
      selectView(viewForHistorySession(selectedSession, selectedMessages));
      setSessionId(selectedSession.id);
      setActiveMessages(selectedMessages);
      const lastUserMessage = [...selectedMessages]
        .reverse()
        .find((message) => message.role === "user");
      const lastAssistantMessage = [...selectedMessages]
        .reverse()
        .find((message) => message.role === "assistant");
      const targetView = viewForHistorySession(selectedSession, selectedMessages);
      const historyPrompt = cleanHistoryPromptForView(
        targetView,
        lastUserMessage?.content ?? selectedSession.title ?? "",
      );
      setSubmittedPrompt(historyPrompt);
      setPrompt(historyPrompt);
      setResponse(lastAssistantMessage?.content ?? "");
      setStatus(
        selectedMessages.length ? "Loaded saved chat." : "No saved messages found for this item.",
      );
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not open session history.");
    }
  }

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <div className="rounded-2xl border border-border/60 bg-card p-6 text-center shadow-xl">
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
          <p className="mt-3 text-sm text-muted-foreground">Restoring your dashboard...</p>
        </div>
      </div>
    );
  }

  if (isPasswordRecovery) {
    return (
      <PasswordRecoveryWorkspace
        isBusy={isBusy}
        password={password}
        status={status}
        onPasswordChange={setPassword}
        onUpdatePassword={handleUpdatePassword}
      />
    );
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
        onGoogleSignIn={handleGoogleSignIn}
        onPasswordChange={setPassword}
        onPasswordReset={handlePasswordReset}
        role={authRole}
      />
    );
  }

  return (
    <div className="qip-app min-h-screen bg-background text-foreground">
      <div className="min-h-screen lg:block">
        <Button
          variant="outline"
          size="icon"
          className="fixed left-4 top-4 z-50 shadow-lg lg:hidden"
          onClick={() => setIsMobileSidebarOpen(true)}
          title="Open navigation"
        >
          <Menu className="h-4 w-4" />
        </Button>
        {isMobileSidebarOpen && (
          <button
            type="button"
            aria-label="Close navigation"
            className="fixed inset-0 z-40 bg-background/70 backdrop-blur-sm lg:hidden"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
        )}
        <aside
          className={`fixed inset-y-3 left-3 z-50 flex w-[272px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-2xl border border-border/60 bg-card px-4 py-5 shadow-2xl transition-transform duration-200 lg:inset-y-4 lg:left-4 lg:z-40 lg:w-[252px] lg:translate-x-0 lg:shadow-xl ${
            isMobileSidebarOpen ? "translate-x-0" : "-translate-x-[calc(100%+24px)]"
          }`}
        >
          <div className="mb-4 flex items-center justify-between">
            <a
              href="/"
              className="rounded-lg outline-none transition hover:opacity-85 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              aria-label="Go to QIP Study landing page"
            >
              <BrandLogo />
            </a>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Button
                variant="outline"
                size="icon"
                className="lg:hidden"
                onClick={() => setIsMobileSidebarOpen(false)}
                title="Close navigation"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="mb-4 min-w-0 rounded-lg border border-border/60 bg-background/60 p-3">
            <div className="flex items-center gap-3">
              <Avatar initials={initials} />
              <div className="min-w-0">
                <div className="truncate font-medium" title={studentName}>
                  {studentName}
                </div>
                <div className="text-sm text-muted-foreground">
                  {isAdmin
                    ? "Admin account"
                    : isParent
                      ? "Parent account"
                      : grade
                        ? `Grade ${grade}`
                        : "Grade not set"}
                </div>
              </div>
            </div>
          </div>

          <nav className="space-y-0.5">
            {visibleNavItems.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={item.disabled}
                onClick={() => {
                  if (item.disabled) return;
                  selectView(item.id);
                  setIsMobileSidebarOpen(false);
                  resetActiveConversation(isToolView(item.id) ? defaultPrompt(item.id) : "");
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition ${
                  activeView === item.id
                    ? "bg-primary text-primary-foreground"
                    : item.disabled
                      ? "cursor-not-allowed text-muted-foreground/50"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <span className="flex items-center gap-3">
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.phase2 && <span className="text-[10px] opacity-70">Soon</span>}
              </button>
            ))}
          </nav>

          <div className="mt-auto rounded-lg border border-border/60 bg-background/60 p-3">
            <div className="truncate text-sm font-medium" title={session.user.email ?? studentName}>
              {session.user.email ?? studentName}
            </div>
            <Button className="mt-3 w-full" variant="outline" onClick={handleSignOut}>
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </div>
        </aside>

        <main className="min-w-0 pt-16 lg:ml-[284px] lg:pt-0">
          <header className="z-30 m-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/60 bg-card/95 px-5 py-4 shadow-xl backdrop-blur lg:fixed lg:left-[284px] lg:right-4 lg:top-0">
            <div>
              <div className="text-sm text-muted-foreground">
                {isAdmin
                  ? "Platform management"
                  : isParent
                    ? "Family learning overview"
                    : `Good morning, ${studentName}`}
              </div>
              <h1 className="font-display text-3xl font-semibold">{titleForView(activeView)}</h1>
            </div>
            <div className="flex items-center gap-2">
              {dashboardError && (
                <Badge variant="outline" className="border-destructive/40 text-destructive">
                  {dashboardError}
                </Badge>
              )}
              {canUseShortcuts && shortcutPrefix && (
                <Badge variant="outline" className="hidden border-primary/40 text-primary sm:flex">
                  Press next key...
                </Badge>
              )}
              {canUseShortcuts && (
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setIsShortcutsOpen(true)}
                  title="Keyboard shortcuts"
                >
                  <Keyboard className="h-4 w-4" />
                </Button>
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
            <div key={activeView} className="dashboard-view-transition">
              {activeView === "dashboard" && (
                <DashboardOverview
                  dashboard={visibleDashboard}
                  academicLevel={academicLevel}
                  grade={grade}
                  subscriptionPlan={subscriptionPlan}
                  streak={streak}
                  studentName={studentName}
                  totalXp={totalXp}
                  weekTotals={weekTotals}
                  onSelectView={selectView}
                />
              )}
              {activeView === "tools" && <ToolsView onSelectView={selectView} />}
              {activeView === "homework_helper" && (
                <HomeworkView
                  dashboard={visibleDashboard}
                  isBusy={isBusy}
                  messages={activeMessages}
                  prompt={prompt}
                  response={response}
                  status={status}
                  submittedPrompt={submittedPrompt}
                  subject={subject}
                  activeSessionId={sessionId}
                  onAsk={() => handleAsk("homework_helper")}
                  onNewSession={() => {
                    resetActiveConversation("");
                    setStatus("Ready for a new homework chat.");
                  }}
                  onOpenHistory={openSessionHistory}
                  onPromptChange={setPrompt}
                  onSubjectChange={setSubject}
                />
              )}
              {activeView === "quiz_generator" && (
                <QuizView
                  dashboard={visibleDashboard}
                  isBusy={isBusy}
                  response={response}
                  sessionId={sessionId}
                  status={status}
                  activeSessionId={sessionId}
                  userId={session.user.id}
                  onGenerate={(nextPrompt, metadata, sourceFileId) =>
                    handleAsk("quiz_generator", nextPrompt, metadata, sourceFileId)
                  }
                  onNewSession={() => {
                    resetActiveConversation("");
                    setStatus("Ready for a new quiz.");
                  }}
                  onOpenHistory={openSessionHistory}
                />
              )}
              {activeView === "writing_assistant" && (
                <WritingView
                  dashboard={visibleDashboard}
                  isBusy={isBusy}
                  prompt={prompt}
                  response={response}
                  status={status}
                  activeSessionId={sessionId}
                  onAsk={(metadata) => handleAsk("writing_assistant", undefined, metadata)}
                  onNewSession={() => {
                    resetActiveConversation("");
                    setStatus("Ready for a new writing session.");
                  }}
                  onOpenHistory={openSessionHistory}
                  onPromptChange={setPrompt}
                />
              )}
              {activeView === "math_solver" && (
                <MathView
                  dashboard={visibleDashboard}
                  isBusy={isBusy}
                  prompt={prompt}
                  response={response}
                  status={status}
                  activeSessionId={sessionId}
                  onAsk={() => handleAsk("math_solver")}
                  onNewSession={() => {
                    resetActiveConversation("");
                    setStatus("Ready for a new math problem.");
                  }}
                  onOpenHistory={openSessionHistory}
                  onPromptChange={setPrompt}
                />
              )}
              {activeView === "flashcard_generator" && (
                <FlashcardView
                  dashboard={visibleDashboard}
                  isBusy={isBusy}
                  prompt={prompt}
                  response={response}
                  activeSessionId={sessionId}
                  userId={session.user.id}
                  onGenerate={(nextPrompt, metadata, sourceFileId) =>
                    handleAsk("flashcard_generator", nextPrompt, metadata, sourceFileId)
                  }
                  onNewSession={() => {
                    resetActiveConversation("");
                    setStatus("Ready for a new flashcard deck.");
                  }}
                  onOpenHistory={openSessionHistory}
                  onPromptChange={setPrompt}
                />
              )}
              {activeView === "study_planner" && (
                <PlannerView
                  dashboard={visibleDashboard}
                  isBusy={isBusy}
                  prompt={prompt}
                  response={response}
                  activeSessionId={sessionId}
                  userId={session.user.id}
                  onChanged={() => loadDashboard()}
                  onGenerate={(nextPrompt) => handleAsk("study_planner", nextPrompt)}
                  onNewSession={() => {
                    resetActiveConversation("");
                    setStatus("Ready for a new study plan.");
                  }}
                  onOpenHistory={openSessionHistory}
                  onPromptChange={setPrompt}
                />
              )}
              {activeView === "oral_practice" && (
                <OralCoachView
                  dashboard={visibleDashboard}
                  isBusy={isBusy}
                  response={response}
                  activeSessionId={sessionId}
                  userId={session.user.id}
                  onOpenHistory={openSessionHistory}
                  onNewSession={() => {
                    resetActiveConversation("");
                    setStatus("Ready for a new oral practice session.");
                  }}
                  onSubmit={(nextPrompt, metadata, sourceFileId) =>
                    handleAsk("oral_practice", nextPrompt, metadata, sourceFileId)
                  }
                />
              )}
              {activeView === "science_explainer" && (
                <ScienceView
                  dashboard={visibleDashboard}
                  isBusy={isBusy}
                  prompt={prompt}
                  response={response}
                  status={status}
                  activeSessionId={sessionId}
                  onAsk={() => handleAsk("science_explainer")}
                  onGoDeeper={() =>
                    handleAsk(
                      "science_explainer",
                      `${prompt}\n\nGo deeper with a more advanced explanation and examples.`,
                    )
                  }
                  onMakeFlashcards={() => {
                    selectView("flashcard_generator");
                    resetActiveConversation(`Generate flashcards about: ${prompt}`);
                  }}
                  onNewSession={() => {
                    resetActiveConversation("");
                    setStatus("Ready for a new science question.");
                  }}
                  onOpenHistory={openSessionHistory}
                  onPromptChange={setPrompt}
                  onQuizMe={() => {
                    selectView("quiz_generator");
                    resetActiveConversation(`Generate a quiz about: ${prompt}`);
                  }}
                />
              )}
              {activeView === "analytics" && (
                <AnalyticsView weekTotals={weekTotals} dashboard={visibleDashboard} />
              )}
              {activeView === "saved_history" && (
                <SavedHistoryView
                  dashboard={visibleDashboard}
                  activeSessionId={sessionId}
                  onOpenHistory={openSessionHistory}
                  onSelectView={selectView}
                />
              )}
              {activeView === "parent_dashboard" && (
                <ParentDashboardView
                  linkedStudents={linkedStudents}
                  onLinked={() => loadDashboard()}
                />
              )}
              {activeView === "admin_dashboard" && <AdminDashboardView />}
              {activeView === "university_tools" && (
                <UniversityToolsView
                  dashboard={visibleDashboard}
                  isBusy={isBusy}
                  prompt={prompt}
                  response={response}
                  status={status}
                  activeSessionId={sessionId}
                  onAsk={(nextPrompt, metadata) =>
                    handleAsk("writing_assistant", nextPrompt, metadata)
                  }
                  onNewSession={() => {
                    resetActiveConversation("");
                    setStatus("Ready for a new university request.");
                  }}
                  onOpenHistory={openSessionHistory}
                  onPromptChange={setPrompt}
                />
              )}
              {activeView === "subscriptions" && (
                <SubscriptionsView currentPlan={subscriptionPlan} />
              )}
              {activeView === "contact" && <ContactView />}
              {activeView === "leaderboard" && (
                <LeaderboardPanel
                  rows={visibleDashboard?.leaderboard ?? []}
                  currentUserId={session.user.id}
                />
              )}
              {activeView === "settings" && (
                <SettingsView
                  session={session}
                  dashboard={visibleDashboard}
                  onSaved={() => loadDashboard()}
                />
              )}
            </div>
          </div>
        </main>
        {canUseShortcuts && (
          <KeyboardShortcutsDialog
            open={isShortcutsOpen}
            shortcuts={visibleShortcutItems}
            onOpenChange={setIsShortcutsOpen}
            onRunShortcut={(shortcut) => {
              if (shortcut.action === "refresh") {
                void loadDashboard();
                return;
              }
              if (shortcut.view) {
                selectView(shortcut.view);
                resetActiveConversation(
                  isToolView(shortcut.view) ? defaultPrompt(shortcut.view) : "",
                );
              }
            }}
          />
        )}
      </div>
    </div>
  );
}

export function DashboardPage(props: { initialViewSlug?: string }) {
  return <AIWorkspace initialView={viewFromSlug(props.initialViewSlug) ?? "dashboard"} />;
}

function KeyboardShortcutsDialog(props: {
  open: boolean;
  shortcuts: ShortcutItem[];
  onOpenChange: (open: boolean) => void;
  onRunShortcut: (shortcut: ShortcutItem) => void;
}) {
  const groupedShortcuts = props.shortcuts.reduce(
    (groups, shortcut) => {
      groups[shortcut.group].push(shortcut);
      return groups;
    },
    {
      "Global Actions": [] as ShortcutItem[],
      Navigation: [] as ShortcutItem[],
    },
  );

  return (
    <CommandDialog open={props.open} onOpenChange={props.onOpenChange}>
      <div className="border-b px-4 py-4">
        <h2 className="font-display text-2xl font-semibold">Keyboard shortcuts</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Browse and search available keyboard shortcuts.
        </p>
      </div>
      <CommandInput placeholder="Search shortcuts..." />
      <CommandList className="max-h-[60vh]">
        <CommandEmpty>No shortcuts found.</CommandEmpty>
        {groupedShortcuts["Global Actions"].length ? (
          <CommandGroup heading="Global Actions">
            {groupedShortcuts["Global Actions"].map((shortcut) => (
              <KeyboardShortcutItem
                key={shortcut.id}
                shortcut={shortcut}
                onSelect={() => {
                  props.onRunShortcut(shortcut);
                  props.onOpenChange(false);
                }}
              />
            ))}
          </CommandGroup>
        ) : null}
        <CommandSeparator />
        {groupedShortcuts.Navigation.length ? (
          <CommandGroup heading="Navigation">
            {groupedShortcuts.Navigation.map((shortcut) => (
              <KeyboardShortcutItem
                key={shortcut.id}
                shortcut={shortcut}
                onSelect={() => {
                  props.onRunShortcut(shortcut);
                  props.onOpenChange(false);
                }}
              />
            ))}
          </CommandGroup>
        ) : null}
      </CommandList>
    </CommandDialog>
  );
}

function KeyboardShortcutItem(props: { shortcut: ShortcutItem; onSelect: () => void }) {
  return (
    <CommandItem
      value={`${props.shortcut.group} ${props.shortcut.label}`}
      onSelect={props.onSelect}
    >
      <span>{props.shortcut.label}</span>
      <CommandShortcut className="flex items-center gap-1 tracking-normal">
        {props.shortcut.keys.map((key, index) => (
          <span key={`${props.shortcut.id}-${key}-${index}`} className="flex items-center gap-1">
            {index > 0 && <span className="text-muted-foreground/70">then</span>}
            <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[11px] text-foreground shadow-sm">
              {key}
            </kbd>
          </span>
        ))}
      </CommandShortcut>
    </CommandItem>
  );
}

function DashboardOverview(props: {
  dashboard: DashboardData | null;
  academicLevel: AcademicLevel;
  grade: number | null;
  subscriptionPlan: SubscriptionPlan;
  streak: number;
  studentName: string;
  totalXp: number;
  weekTotals: { xp: number; minutes: number; sessions: number; quizzes: number };
  onSelectView: (view: ViewId) => void;
}) {
  const [activeTab, setActiveTab] = useState<"tools" | "plans">("tools");
  const totalGenerations = props.dashboard?.recentSessions.length ?? 0;
  const todayUsed = props.dashboard?.todaySessionCount ?? 0;
  const freeLimit = props.dashboard?.profile?.daily_ai_limit ?? 5;
  const isFreePlan = props.subscriptionPlan === "free";
  const remainingGenerations = isFreePlan ? Math.max(0, freeLimit - todayUsed) : "Unlimited";
  const nextResetDate = new Date();
  nextResetDate.setDate(nextResetDate.getDate() + 1);
  const resetDate = nextResetDate.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
  const showUsageWarning = isFreePlan && todayUsed >= freeLimit - 1;

  return (
    <div className="mx-auto mt-4 w-full max-w-6xl space-y-6 text-[16px] sm:mt-6 sm:text-[17px]">
      {showUsageWarning ? (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-[1.6rem] border border-amber-300 bg-amber-50 px-5 py-4 text-amber-950 shadow-sm">
          <p className="font-medium">
            {remainingGenerations === 0
              ? "You have used all free generations for today."
              : "You are almost at your free daily limit."}
          </p>
          <Button onClick={() => setActiveTab("plans")}>Upgrade</Button>
        </section>
      ) : null}

      <section className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="rounded-[1.8rem] border border-border/60 bg-gradient-to-br from-primary/12 via-card to-accent/10 p-6 shadow-sm">
          <Badge variant="outline" className="mb-4">
            Dashboard
          </Badge>
          <h2 className="font-display text-4xl font-semibold md:text-5xl">
            Hi {firstName(props.studentName)}
          </h2>
          <p className="mt-3 max-w-2xl text-lg leading-8 text-muted-foreground">
            Choose a learning tool, generate help, and keep your study work saved in one place.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button size="lg" onClick={() => props.onSelectView("tools")}>
              Open tools
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => props.onSelectView("homework_helper")}
            >
              Start homework
            </Button>
          </div>
        </div>

        <div className="grid gap-3">
          <SimpleStatCard
            label="Saved generations"
            value={totalGenerations.toLocaleString()}
            note="All saved AI outputs"
          />
          <SimpleStatCard
            label="Current plan"
            value={formatSubscriptionPlan(props.subscriptionPlan)}
            note={isFreePlan ? `${freeLimit} generations per day` : "Active learning plan"}
          />
          <SimpleStatCard
            label="Remaining today"
            value={remainingGenerations}
            note={`Resets ${resetDate}`}
          />
        </div>
      </section>

      <div className="grid rounded-[1.4rem] border border-border/60 bg-card p-1 shadow-sm sm:grid-cols-2">
        {(["tools", "plans"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded-[1.1rem] px-5 py-3 text-base font-semibold capitalize transition ${
              activeTab === tab
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            }`}
          >
            {tab === "tools" ? "Tools" : "Plans"}
          </button>
        ))}
      </div>

      {activeTab === "tools" ? (
        <ToolGroups onSelectView={props.onSelectView} />
      ) : (
        <SubscriptionsView currentPlan={props.subscriptionPlan} compact />
      )}
    </div>
  );
}

function SimpleStatCard(props: { label: string; value: string | number; note: string }) {
  return (
    <div className="rounded-[1.4rem] border border-border/60 bg-card p-5 shadow-sm">
      <div className="text-sm font-medium text-muted-foreground">{props.label}</div>
      <div className="mt-2 text-2xl font-semibold">{props.value}</div>
      <div className="mt-1 text-sm text-muted-foreground">{props.note}</div>
    </div>
  );
}

function ToolGroups(props: { onSelectView: (view: ViewId) => void }) {
  return (
    <div className="space-y-6">
      {toolGroups.map((group) => (
        <section
          key={group.id}
          className="rounded-[1.8rem] border border-border/60 bg-card p-6 shadow-sm"
        >
          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <group.icon className="h-7 w-7" />
            </div>
            <div className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
              {group.tagline}
            </div>
            <h3 className="mt-2 font-display text-4xl font-bold">{group.title}</h3>
          </div>
          <div className="divide-y divide-border/60 overflow-hidden rounded-[1.25rem] border border-border/60">
            {group.tools.map((tool) => {
              const navItem = navItems.find((item) => item.id === tool.view);
              const Icon = navItem?.icon ?? Sparkles;
              return (
                <button
                  key={tool.view}
                  type="button"
                  onClick={() => props.onSelectView(tool.view)}
                  className="flex w-full items-center gap-5 bg-background/50 p-5 text-left transition hover:bg-primary/5"
                >
                  <span
                    className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${tool.color}`}
                  >
                    <Icon className="h-7 w-7" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-2xl font-bold">{navItem?.label}</span>
                    <span className="mt-1 block text-lg font-medium leading-8 text-muted-foreground">
                      {tool.description}
                    </span>
                  </span>
                  <ChevronRight className="h-6 w-6 shrink-0 text-muted-foreground" />
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

function ToolsView(props: { onSelectView: (view: ViewId) => void }) {
  return (
    <div className="mx-auto mt-4 max-w-6xl space-y-6 sm:mt-6">
      <div>
        <h2 className="font-display text-5xl font-bold">Tools</h2>
        <p className="mt-3 max-w-3xl text-xl font-medium leading-9 text-muted-foreground">
          Pick one tool. Each tool opens on its own page with a simple input, generate button, and
          saved output.
        </p>
      </div>
      <ToolGroups onSelectView={props.onSelectView} />
    </div>
  );
}

function ContactView() {
  return (
    <div className="mx-auto mt-4 max-w-3xl sm:mt-6">
      <Section title="Contact Us">
        <div className="space-y-4 text-base leading-7 text-muted-foreground">
          <p>
            Need help with QIP Study, billing, school setup, or a parent account? Send a message to
            the support team.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <InfoRow label="Support email" value="support@qipstudy.com" />
            <InfoRow label="Response time" value="1-2 business days" />
          </div>
          <Button onClick={() => (window.location.href = "mailto:support@qipstudy.com")}>
            Contact support
          </Button>
        </div>
      </Section>
    </div>
  );
}

function HomeworkView(props: {
  dashboard: DashboardData | null;
  activeSessionId?: string;
  isBusy: boolean;
  messages: SessionMessage[];
  prompt: string;
  response: string;
  status: string;
  submittedPrompt: string;
  subject: SubjectArea;
  onAsk: () => void;
  onNewSession: () => void;
  onOpenHistory: (session: RecentSession) => void;
  onPromptChange: (value: string) => void;
  onSubjectChange: (value: SubjectArea) => void;
}) {
  const history = toolHistory(props.dashboard, "homework_helper");

  return (
    <ToolShell
      fixedHeight
      sidebar={
        <div className="flex h-full min-h-0 flex-col">
          <div className="shrink-0">
            <PanelTitle title="Settings" />
            <Label>Subject</Label>
            <div className="mt-3 grid gap-2">
              {subjectButtons.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => props.onSubjectChange(item)}
                  className={`cursor-pointer rounded-lg border px-3 py-2 text-left text-sm capitalize ${
                    props.subject === item ? "border-primary bg-primary/10" : "border-border/60"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
          <PanelTitle className="mt-6 shrink-0" title="History" />
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            <HistoryList
              sessions={history}
              empty="No homework sessions yet."
              selectedSessionId={props.activeSessionId}
              onSelect={props.onOpenHistory}
            />
          </div>
        </div>
      }
    >
      <div className="flex h-full min-h-0 flex-col rounded-lg border border-border/60 bg-card">
        <div className="shrink-0 border-b border-border/60 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="font-display text-3xl font-semibold">Homework helper</h2>
            <Button variant="outline" onClick={props.onNewSession}>
              <Plus className="mr-2 h-4 w-4" />
              New chat
            </Button>
          </div>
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
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          <div className="space-y-4">
            <ChatBubble role={AI_NAME}>
              What homework do you need help with today? Type your question, then send it to{" "}
              {AI_NAME}.
            </ChatBubble>
            {props.messages.length ? (
              props.messages
                .filter((message) => message.role === "user" || message.role === "assistant")
                .map((message) => (
                  <ChatBubble
                    key={message.id}
                    role={message.role === "user" ? "You" : AI_NAME}
                    alignRight={message.role === "user"}
                  >
                    {message.role === "assistant" ? (
                      <FormattedAIResponse text={message.content} />
                    ) : (
                      message.content
                    )}
                  </ChatBubble>
                ))
            ) : props.submittedPrompt ? (
              <>
                <ChatBubble role="You" alignRight>
                  {props.submittedPrompt}
                </ChatBubble>
                {props.response && (
                  <ChatBubble role={AI_NAME}>
                    <FormattedAIResponse text={props.response} />
                  </ChatBubble>
                )}
              </>
            ) : null}
            {props.isBusy && props.submittedPrompt && !props.response ? (
              <ChatBubble role={AI_NAME}>
                <ThinkingBubble />
              </ChatBubble>
            ) : !props.messages.length && !props.submittedPrompt ? (
              <EmptyState
                title="No answer generated yet"
                body="Send a real homework question and the response will be saved in Supabase."
              />
            ) : null}
          </div>
        </div>
        <div className="shrink-0 border-t border-border/60 p-4">
          <div className="flex gap-2">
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
  activeSessionId?: string;
  isBusy: boolean;
  response: string;
  sessionId?: string;
  status: string;
  userId: string;
  onGenerate: (prompt: string, metadata?: Record<string, unknown>, sourceFileId?: string) => void;
  onNewSession: () => void;
  onOpenHistory: (session: RecentSession) => void;
}) {
  const [topic, setTopic] = useState("");
  const [sourceFile, setSourceFile] = useState<LearningFile | null>(null);
  const [fileText, setFileText] = useState("");
  const [fileStatus, setFileStatus] = useState("");
  const [questions, setQuestions] = useState("10");
  const [timeLimit, setTimeLimit] = useState("10");
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [isFinished, setIsFinished] = useState(false);
  const [attemptSaved, setAttemptSaved] = useState(false);
  const [attemptStatus, setAttemptStatus] = useState("");
  const [isSavingAttempt, setIsSavingAttempt] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [types, setTypes] = useState({
    mcq: true,
    trueFalse: false,
    shortAnswer: false,
  });
  const history = toolHistory(props.dashboard, "quiz_generator");
  const quiz = useMemo(() => parseQuizResponse(props.response), [props.response]);
  const activeQuestion = quiz?.questions[currentQuestion];
  const selectedAnswer = answers[currentQuestion] ?? "";
  const score = quiz
    ? quiz.questions.reduce(
        (total, question, index) => total + (isCorrectQuizAnswer(question, answers[index]) ? 1 : 0),
        0,
      )
    : 0;

  async function handleSourceFile(file: File) {
    setFileStatus("Reading file...");
    try {
      const extractedText = await extractStudyFileText(file);
      setFileText(extractedText);
      setFileStatus("Uploading source material...");
      const uploaded = await uploadLearningFile({
        userId: props.userId,
        file,
        fileName: file.name,
        fileType: file.type,
        extractedText,
        purpose: "quiz_source",
      });
      setSourceFile(uploaded);
      setFileStatus(`Uploaded ${file.name}.`);
      if (!topic.trim()) setTopic(file.name.replace(/\.[^.]+$/, ""));
    } catch (error) {
      setFileStatus(error instanceof Error ? error.message : "Could not process file.");
    }
  }

  function startNewQuiz() {
    setTopic("");
    setSourceFile(null);
    setFileText("");
    setFileStatus("");
    setCurrentQuestion(0);
    setAnswers({});
    setIsFinished(false);
    setAttemptSaved(false);
    setAttemptStatus("");
    setSecondsLeft((Number(timeLimit) || 10) * 60);
    props.onNewSession();
  }

  function generateQuiz() {
    const selectedTypes =
      [
        types.mcq && "multiple choice",
        types.trueFalse && "true/false",
        types.shortAnswer && "short answer",
      ]
        .filter(Boolean)
        .join(", ") || "multiple choice";

    const sourceInstruction = fileText
      ? `Use this uploaded study material as the primary source:\n${trimForPrompt(fileText)}`
      : `Use this topic: ${topic}.`;

    props.onGenerate(
      `Generate a ${questions || 10}-question quiz.
Question types: ${selectedTypes}.
Time limit: ${timeLimit || 10} minutes.
${sourceInstruction}
Return only valid JSON with title and questions. Each question must include question_text, question_type, options, correct_answer, and explanation.`,
      sourceFile
        ? {
            source_file_id: sourceFile.id,
            source_file_name: sourceFile.file_name,
            source_file_type: sourceFile.file_type,
          }
        : undefined,
      sourceFile?.id,
    );
  }

  useEffect(() => {
    setCurrentQuestion(0);
    setAnswers({});
    setIsFinished(false);
    setAttemptSaved(false);
    setAttemptStatus("");
    setSecondsLeft((Number(timeLimit) || 10) * 60);
  }, [props.response, timeLimit]);

  useEffect(() => {
    if (!quiz || isFinished || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((value) => {
        if (value <= 1) {
          setIsFinished(true);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isFinished, quiz, secondsLeft]);

  function chooseAnswer(value: string) {
    setAnswers((current) => ({ ...current, [currentQuestion]: value }));
  }

  function goNext() {
    if (!quiz) return;
    if (currentQuestion >= quiz.questions.length - 1) {
      setIsFinished(true);
      return;
    }
    setCurrentQuestion((value) => value + 1);
  }

  async function saveAttempt() {
    if (!quiz || !props.sessionId || attemptSaved || isSavingAttempt) return;
    setIsSavingAttempt(true);
    setAttemptStatus("");
    try {
      await saveQuizAttemptForSession({
        sessionId: props.sessionId,
        userId: props.userId,
        answers: buildQuizAttemptAnswers(quiz, answers),
        score,
        maxScore: quiz.questions.length,
        timeTakenSec: Math.max(0, (Number(timeLimit) || 10) * 60 - secondsLeft),
      });
      setAttemptSaved(true);
      setAttemptStatus("Attempt saved.");
    } catch (error) {
      setAttemptStatus(error instanceof Error ? error.message : "Could not save attempt.");
    } finally {
      setIsSavingAttempt(false);
    }
  }

  useEffect(() => {
    if (!isFinished || !quiz || !props.sessionId || attemptSaved) return;
    void saveAttempt();
    // saveAttempt intentionally reads current answers/score/timer at finish time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFinished, quiz, props.sessionId, attemptSaved]);

  return (
    <ToolShell
      fixedHeight
      sidebar={
        <div className="flex h-full min-h-0 flex-col">
          <PanelTitle title="My quizzes" />
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            <HistoryList
              sessions={history}
              empty="No generated quizzes yet."
              selectedSessionId={props.activeSessionId}
              onSelect={props.onOpenHistory}
            />
          </div>
        </div>
      }
    >
      <div className="grid h-full min-h-0 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Section
          title="Quiz generator"
          className="flex h-full min-h-0 flex-col"
          contentClassName="flex min-h-0 flex-1 flex-col"
        >
          <NewChatButton className="mb-4" label="New quiz" onClick={startNewQuiz} />
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            {quiz && activeQuestion ? (
              isFinished ? (
                <QuizResults
                  attemptStatus={attemptStatus}
                  answers={answers}
                  isSavingAttempt={isSavingAttempt}
                  onRetake={() => {
                    setAnswers({});
                    setCurrentQuestion(0);
                    setIsFinished(false);
                    setAttemptSaved(false);
                    setAttemptStatus("");
                    setSecondsLeft((Number(timeLimit) || 10) * 60);
                  }}
                  quiz={quiz}
                  score={score}
                />
              ) : (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <Badge variant="outline">
                        Question {currentQuestion + 1} of {quiz.questions.length}
                      </Badge>
                      <h3 className="mt-4 text-2xl font-semibold">
                        {activeQuestion.question_text}
                      </h3>
                    </div>
                    <Badge>{formatSeconds(secondsLeft)} left</Badge>
                  </div>

                  <div className="space-y-3">
                    {quizOptions(activeQuestion).map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => chooseAnswer(option.value)}
                        className={`flex w-full cursor-pointer items-start gap-3 rounded-lg border p-4 text-left transition hover:border-primary/50 hover:bg-primary/5 ${
                          selectedAnswer === option.value
                            ? "border-primary bg-primary/10"
                            : "border-border/60 bg-background/40"
                        }`}
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-secondary font-medium">
                          {option.label}
                        </span>
                        <span>{option.text}</span>
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap justify-between gap-3">
                    <Button
                      variant="outline"
                      disabled={currentQuestion === 0}
                      onClick={() => setCurrentQuestion((value) => Math.max(0, value - 1))}
                    >
                      Previous
                    </Button>
                    <Button disabled={!selectedAnswer} onClick={goNext}>
                      {currentQuestion >= quiz.questions.length - 1
                        ? "Finish quiz"
                        : "Next question"}
                    </Button>
                  </div>
                </div>
              )
            ) : props.response ? (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4">
                <div className="font-medium">Quiz format issue</div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {AI_NAME} returned a response that could not be turned into an interactive quiz.
                  Generate it again and it will ask for strict quiz JSON.
                </p>
              </div>
            ) : (
              <EmptyState
                title="No active quiz"
                body="Generate a quiz from the form. It will be saved as a real AI session."
              />
            )}
            {props.status && <p className="mt-4 text-sm text-muted-foreground">{props.status}</p>}
          </div>
        </Section>
        <Section
          title="Generate new quiz"
          className="flex h-full min-h-0 flex-col"
          contentClassName="min-h-0 flex-1 overflow-y-auto pr-1"
        >
          <Label>Topic</Label>
          <Input
            className="mt-2"
            placeholder="e.g. Algebra Basics"
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
          />
          <Label className="mt-4 block">Questions</Label>
          <Input
            className="mt-2"
            value={questions}
            onChange={(event) => setQuestions(event.target.value)}
          />
          <Label className="mt-4 block">Time limit (minutes)</Label>
          <Input
            className="mt-2"
            type="number"
            min="1"
            value={timeLimit}
            onChange={(event) => setTimeLimit(event.target.value)}
          />
          <FileUploadControl
            className="mt-4"
            label="Upload notes or PDF"
            status={fileStatus}
            selectedName={sourceFile?.file_name}
            onFile={handleSourceFile}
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
            disabled={props.isBusy || (!topic.trim() && !fileText.trim())}
            onClick={generateQuiz}
          >
            {props.isBusy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Generate quiz
          </Button>
        </Section>
      </div>
    </ToolShell>
  );
}

function QuizResults(props: {
  attemptStatus: string;
  answers: Record<number, string>;
  isSavingAttempt: boolean;
  onRetake: () => void;
  quiz: GeneratedQuiz;
  score: number;
}) {
  const percent = Math.round((props.score / props.quiz.questions.length) * 100);

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-primary/30 bg-primary/10 p-5">
        <div className="text-sm text-muted-foreground">Quiz complete</div>
        <h3 className="mt-1 text-3xl font-semibold">
          {props.score} / {props.quiz.questions.length}
        </h3>
        <p className="mt-2 text-sm text-muted-foreground">{percent}% correct</p>
        <Progress className="mt-4" value={percent} />
        <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          {props.isSavingAttempt && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
          <span>{props.attemptStatus || "Saving attempt..."}</span>
        </div>
      </div>

      <div className="space-y-3">
        {props.quiz.questions.map((question, index) => {
          const userAnswer = props.answers[index];
          const correct = isCorrectQuizAnswer(question, userAnswer);
          const chosen = quizOptions(question).find((option) => option.value === userAnswer);
          const correctOption = quizOptions(question).find(
            (option) => option.value === normalizeQuizAnswer(question.correct_answer),
          );

          return (
            <div
              key={`${question.question_text}-${index}`}
              className={`rounded-lg border p-4 ${
                correct
                  ? "border-primary/40 bg-primary/10"
                  : "border-destructive/40 bg-destructive/10"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="font-medium">{question.question_text}</div>
                <Badge variant={correct ? "default" : "outline"}>
                  {correct ? "Correct" : "Review"}
                </Badge>
              </div>
              <div className="mt-3 text-sm text-muted-foreground">
                Your answer: {chosen?.text ?? userAnswer ?? "No answer"}
              </div>
              {!correct && (
                <div className="mt-1 text-sm text-muted-foreground">
                  Correct answer: {correctOption?.text ?? question.correct_answer}
                </div>
              )}
              {question.explanation && (
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {question.explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <Button onClick={props.onRetake}>Retake quiz</Button>
    </div>
  );
}

function WritingView(props: {
  dashboard: DashboardData | null;
  activeSessionId?: string;
  isBusy: boolean;
  prompt: string;
  response: string;
  status: string;
  onAsk: (metadata: Record<string, unknown>) => void;
  onNewSession: () => void;
  onOpenHistory: (session: RecentSession) => void;
  onPromptChange: (value: string) => void;
}) {
  const [documentType, setDocumentType] = useState("Essay");
  const history = toolHistory(props.dashboard, "writing_assistant");
  const analysis = useMemo(() => parseWritingResponse(props.response), [props.response]);
  const documentTypes = ["Essay", "Report", "Story", "Email / letter"];

  return (
    <ToolShell
      fixedHeight
      sidebar={
        <div className="flex h-full min-h-0 flex-col">
          <PanelTitle title="Document type" />
          <div className="grid shrink-0 gap-2">
            {documentTypes.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setDocumentType(item)}
                className={`cursor-pointer rounded-lg border px-3 py-2 text-left text-sm transition hover:border-primary/50 hover:bg-primary/5 ${
                  documentType === item ? "border-primary bg-primary/10" : "border-border/60"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
          <PanelTitle className="mt-6 shrink-0" title="My documents" />
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            <HistoryList
              sessions={history}
              empty="No writing sessions yet."
              selectedSessionId={props.activeSessionId}
              onSelect={props.onOpenHistory}
            />
          </div>
        </div>
      }
    >
      <div className="grid h-full min-h-0 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(360px,0.95fr)]">
        <Section
          title="Your draft"
          className="flex h-full min-h-0 flex-col"
          contentClassName="flex min-h-0 flex-1 flex-col"
        >
          <NewChatButton className="mb-4" label="New writing" onClick={props.onNewSession} />
          <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <Badge variant="outline">{documentType}</Badge>
            <span>{countWords(props.prompt)} words</span>
          </div>
          <Textarea
            className="min-h-0 flex-1 resize-none"
            placeholder={`${AI_NAME} will improve grammar, structure, clarity, and vocabulary.`}
            value={props.prompt}
            onChange={(event) => props.onPromptChange(event.target.value)}
          />
          <Button
            className="mt-4 text-[0px] after:text-sm after:content-['Analyse']"
            onClick={() =>
              props.onAsk({
                document_type: documentType.toLowerCase().replaceAll(" / ", "_"),
                title: props.prompt.trim().slice(0, 80) || documentType,
              })
            }
            disabled={props.isBusy || !props.prompt.trim()}
          >
            Analyse ↗
          </Button>
          {props.status && <p className="mt-3 text-sm text-muted-foreground">{props.status}</p>}
        </Section>
        <Section
          title="AI feedback"
          className="flex h-full min-h-0 flex-col"
          contentClassName="min-h-0 flex-1 overflow-y-auto pr-1"
        >
          <div className="min-h-0">
            {props.isBusy ? (
              <ChatBubble role={AI_NAME}>
                <ThinkingBubble />
              </ChatBubble>
            ) : analysis ? (
              <WritingFeedback analysis={analysis} />
            ) : props.response ? (
              <div className="rounded-lg border border-border/60 bg-background/50 p-4">
                <FormattedAIResponse text={props.response} />
              </div>
            ) : (
              <EmptyState
                title="No writing feedback yet"
                body="Paste your draft and analyse it to create a real saved writing session."
              />
            )}
          </div>
        </Section>
      </div>
    </ToolShell>
  );
}

function WritingFeedback(props: { analysis: WritingAnalysis }) {
  const feedback = props.analysis.feedback ?? {};
  const scoreCards = [
    ["Overall", feedback.overall_score],
    ["Grammar", feedback.grammar?.score],
    ["Structure", feedback.structure?.score],
    ["Clarity", feedback.clarity?.score],
    ["Vocabulary", feedback.vocabulary?.score],
  ].filter((item): item is [string, number] => typeof item[1] === "number");
  const suggestions = [
    ...(feedback.suggestions ?? []),
    ...(feedback.grammar?.issues ?? []),
    ...(feedback.structure?.issues ?? []),
    ...(feedback.clarity?.issues ?? []),
    ...(feedback.vocabulary?.issues ?? []),
  ].filter(Boolean);

  return (
    <div className="space-y-5">
      {scoreCards.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {scoreCards.map(([label, score]) => (
            <div key={label} className="rounded-lg border border-border/60 bg-background/50 p-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-muted-foreground">{label}</span>
                <span className="font-semibold">{score}/100</span>
              </div>
              <Progress className="mt-3" value={score} />
            </div>
          ))}
        </div>
      ) : null}

      {props.analysis.improved_text ? (
        <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
          <div className="mb-3 flex items-center gap-2 font-semibold">
            <Sparkles className="h-4 w-4 text-primary" />
            Improved version
          </div>
          <div className="whitespace-pre-wrap text-sm leading-7">
            {props.analysis.improved_text}
          </div>
        </div>
      ) : null}

      {suggestions.length ? (
        <div className="rounded-lg border border-border/60 bg-background/50 p-4">
          <div className="mb-3 font-semibold">Suggestions</div>
          <div className="space-y-2">
            {suggestions.slice(0, 8).map((suggestion, index) => (
              <div key={`${suggestion}-${index}`} className="flex gap-2 text-sm leading-relaxed">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{suggestion}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function MathView(props: {
  dashboard: DashboardData | null;
  activeSessionId?: string;
  isBusy: boolean;
  prompt: string;
  response: string;
  status: string;
  onAsk: () => void;
  onNewSession: () => void;
  onOpenHistory: (session: RecentSession) => void;
  onPromptChange: (value: string) => void;
}) {
  const history = toolHistory(props.dashboard, "math_solver");
  const solution = useMemo(() => parseMathResponse(props.response), [props.response]);
  const topics = ["Algebra", "Geometry", "Calculus", "Statistics"];

  return (
    <ToolShell
      fixedHeight
      sidebar={
        <div className="flex h-full min-h-0 flex-col">
          <PanelTitle title="Topic filter" />
          <div className="grid shrink-0 gap-2">
            {topics.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() =>
                  props.onPromptChange(props.prompt.trim() ? props.prompt : `${item} problem: `)
                }
                className="w-full cursor-pointer rounded-lg border border-border/60 bg-card/70 px-3 py-2 text-left text-sm font-medium transition hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
              >
                {item}
              </button>
            ))}
          </div>
          <PanelTitle className="mt-6" title="Recent" />
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            <HistoryList
              sessions={history}
              empty="No math problems yet."
              selectedSessionId={props.activeSessionId}
              onSelect={props.onOpenHistory}
            />
          </div>
        </div>
      }
    >
      <Section
        title="Math solver"
        className="flex h-full min-h-0 flex-col"
        contentClassName="flex min-h-0 flex-1 flex-col"
      >
        <NewChatButton className="mb-4" label="New problem" onClick={props.onNewSession} />
        <div className="mb-5 flex shrink-0 gap-2">
          <Input
            value={props.prompt}
            onChange={(event) => props.onPromptChange(event.target.value)}
          />
          <Button onClick={props.onAsk} disabled={props.isBusy || !props.prompt.trim()}>
            {props.isBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Solve
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {props.isBusy && !props.response ? (
            <div className="rounded-lg border border-border/60 bg-background/50 p-5">
              <ThinkingBubble />
            </div>
          ) : solution ? (
            <MathSolutionResult solution={solution} />
          ) : props.response ? (
            <div className="rounded-lg border border-border/60 bg-background/50 p-5">
              <h3 className="mb-4 text-xl font-semibold">Step-by-step solution</h3>
              <FormattedAIResponse text={formatReadableMathNotation(props.response)} />
            </div>
          ) : (
            <EmptyState
              title="No solution generated yet"
              body={`Enter a real math problem and solve it with ${AI_NAME}.`}
            />
          )}
          {props.status && <p className="mt-4 text-sm text-muted-foreground">{props.status}</p>}
        </div>
      </Section>
    </ToolShell>
  );
}

function MathSolutionResult(props: { solution: GeneratedMathSolution }) {
  const steps = props.solution.steps ?? [];

  return (
    <div className="rounded-lg border border-border/60 bg-background/50 p-5">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xl font-semibold">Step-by-step solution</h3>
        {props.solution.topic ? (
          <Badge variant="secondary" className="capitalize">
            {props.solution.topic.replace(/_/g, " ")}
          </Badge>
        ) : null}
      </div>

      {steps.length ? (
        <div className="space-y-3">
          {steps.map((step, index) => (
            <div
              key={`${step.step ?? index}-${step.description ?? step.expression ?? "math-step"}`}
              className="rounded-lg border border-border/60 bg-card/80 p-4"
            >
              <div className="mb-2 flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                  {step.step ?? index + 1}
                </span>
                <span className="font-semibold">Step {step.step ?? index + 1}</span>
              </div>
              {step.description ? (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  <InlineMarkdown text={formatReadableMathNotation(step.description)} />
                </p>
              ) : null}
              {step.expression ? (
                <div className="mt-3 overflow-x-auto rounded-lg border border-primary/15 bg-primary/10 px-3 py-2 font-mono text-sm font-semibold text-primary">
                  {formatReadableMathNotation(step.expression)}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      {props.solution.final_answer ? (
        <div className="mt-4 rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-4">
          <div className="mb-1 flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-300">
            <Check className="h-4 w-4" />
            Final answer
          </div>
          <div className="text-sm text-foreground">
            <InlineMarkdown text={formatReadableMathNotation(props.solution.final_answer)} />
          </div>
        </div>
      ) : null}

      {props.solution.explanation ? (
        <div className="mt-4 rounded-lg border border-border/60 bg-card/60 p-4">
          <h4 className="mb-2 font-semibold">Explanation</h4>
          <p className="text-sm leading-relaxed text-muted-foreground">
            <InlineMarkdown text={formatReadableMathNotation(props.solution.explanation)} />
          </p>
        </div>
      ) : null}
    </div>
  );
}

function FlashcardView(props: {
  dashboard: DashboardData | null;
  activeSessionId?: string;
  isBusy: boolean;
  prompt: string;
  response: string;
  userId: string;
  onGenerate: (prompt?: string, metadata?: Record<string, unknown>, sourceFileId?: string) => void;
  onNewSession: () => void;
  onOpenHistory: (session: RecentSession) => void;
  onPromptChange: (value: string) => void;
}) {
  const decks = props.dashboard?.recentDecks ?? [];
  const history = toolHistory(props.dashboard, "flashcard_generator");
  const generatedDeck = useMemo(() => parseFlashcardResponse(props.response), [props.response]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [knownCards, setKnownCards] = useState<Set<number>>(() => new Set());
  const [learningCards, setLearningCards] = useState<Set<number>>(() => new Set());
  const [deckFinished, setDeckFinished] = useState(false);
  const [sourceFile, setSourceFile] = useState<LearningFile | null>(null);
  const [fileText, setFileText] = useState("");
  const [fileStatus, setFileStatus] = useState("");

  useEffect(() => {
    setActiveIndex(0);
    setRevealed(false);
    setKnownCards(new Set());
    setLearningCards(new Set());
    setDeckFinished(false);
  }, [props.response]);

  const activeCard = generatedDeck?.cards[activeIndex];

  useEffect(() => {
    if (!generatedDeck || props.isBusy) return;

    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select")) return;

      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        setRevealed((value) => !value);
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        goToCard(Math.min(generatedDeck.cards.length - 1, activeIndex + 1));
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goToCard(Math.max(0, activeIndex - 1));
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, generatedDeck, props.isBusy]);

  async function handleSourceFile(file: File) {
    setFileStatus("Reading file...");
    try {
      const extractedText = await extractStudyFileText(file);
      setFileText(extractedText);
      setFileStatus("Uploading source material...");
      const uploaded = await uploadLearningFile({
        userId: props.userId,
        file,
        fileName: file.name,
        fileType: file.type,
        extractedText,
        purpose: "flashcard_source",
      });
      setSourceFile(uploaded);
      setFileStatus(`Uploaded ${file.name}.`);
      if (!props.prompt.trim()) props.onPromptChange(file.name.replace(/\.[^.]+$/, ""));
    } catch (error) {
      setFileStatus(error instanceof Error ? error.message : "Could not process file.");
    }
  }

  function startNewDeck() {
    setActiveIndex(0);
    setRevealed(false);
    setKnownCards(new Set());
    setLearningCards(new Set());
    setDeckFinished(false);
    setSourceFile(null);
    setFileText("");
    setFileStatus("");
    props.onNewSession();
  }

  function goToCard(index: number) {
    setActiveIndex(index);
    setRevealed(false);
    setDeckFinished(false);
  }

  function restartReview() {
    setActiveIndex(0);
    setRevealed(false);
    setKnownCards(new Set());
    setLearningCards(new Set());
    setDeckFinished(false);
  }

  function markCard(result: "known" | "learning") {
    if (!generatedDeck) return;

    setKnownCards((current) => {
      const next = new Set(current);
      if (result === "known") next.add(activeIndex);
      else next.delete(activeIndex);
      return next;
    });
    setLearningCards((current) => {
      const next = new Set(current);
      if (result === "learning") next.add(activeIndex);
      else next.delete(activeIndex);
      return next;
    });

    if (activeIndex >= generatedDeck.cards.length - 1) {
      setDeckFinished(true);
      setRevealed(false);
      return;
    }

    goToCard(activeIndex + 1);
  }

  function generateDeck() {
    const prompt = fileText
      ? `Create a study flashcard deck from this uploaded material:\n${trimForPrompt(fileText)}`
      : props.prompt;
    props.onGenerate(
      prompt,
      sourceFile
        ? {
            source_file_id: sourceFile.id,
            source_file_name: sourceFile.file_name,
            source_file_type: sourceFile.file_type,
          }
        : undefined,
      sourceFile?.id,
    );
  }

  return (
    <ToolShell
      fixedHeight
      sidebar={
        <div className="flex h-full min-h-0 flex-col">
          <PanelTitle title="My decks" />
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            {history.length ? (
              <HistoryList
                sessions={history}
                empty="No flashcard decks yet."
                selectedSessionId={props.activeSessionId}
                onSelect={props.onOpenHistory}
              />
            ) : decks.length ? (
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
          </div>
          <Button
            className="mt-4 w-full shrink-0"
            onClick={generateDeck}
            disabled={props.isBusy || (!props.prompt.trim() && !fileText.trim())}
          >
            <Plus className="mr-2 h-4 w-4" />
            Generate new deck
          </Button>
        </div>
      }
    >
      <div className="grid h-full min-h-0 gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(420px,1fr)]">
        <Section title="Generate new deck">
          <NewChatButton className="mb-4" label="New deck" onClick={startNewDeck} />
          <Label>Topic</Label>
          <Textarea
            className="mt-2 min-h-32"
            value={props.prompt}
            placeholder="Make 10 history flashcards about Ancient Egypt..."
            onChange={(event) => props.onPromptChange(event.target.value)}
          />
          <FileUploadControl
            className="mt-4"
            label="Upload notes or PDF"
            status={fileStatus}
            selectedName={sourceFile?.file_name}
            onFile={handleSourceFile}
          />
          <Button
            className="mt-4"
            onClick={generateDeck}
            disabled={props.isBusy || (!props.prompt.trim() && !fileText.trim())}
          >
            {props.isBusy ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="mr-2 h-4 w-4" />
            )}
            Generate and save
          </Button>
        </Section>

        <Section title={generatedDeck?.deck_title ?? "Review cards"}>
          <div className="h-full min-h-0 overflow-y-auto pr-1">
            {props.isBusy ? (
              <ChatBubble role={AI_NAME}>
                <ThinkingBubble />
              </ChatBubble>
            ) : generatedDeck && activeCard ? (
              <FlashcardStudyMode
                activeCard={activeCard}
                activeIndex={activeIndex}
                deck={generatedDeck}
                deckFinished={deckFinished}
                knownCards={knownCards}
                learningCards={learningCards}
                revealed={revealed}
                onFlip={() => setRevealed((value) => !value)}
                onGoToCard={goToCard}
                onMark={markCard}
                onRestart={restartReview}
              />
            ) : props.response ? (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4">
                <div className="font-medium">Flashcard format issue</div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {AI_NAME} returned content that could not be turned into cards. Generate again and
                  it will ask for strict flashcard JSON.
                </p>
              </div>
            ) : (
              <EmptyState
                title={decks.length ? "Choose a deck or make a new one" : "No flashcards to review"}
                body="Generated decks are stored in Supabase and appear in My decks."
              />
            )}
          </div>
        </Section>
      </div>
    </ToolShell>
  );
}

function FlashcardStudyMode(props: {
  activeCard: GeneratedFlashcard;
  activeIndex: number;
  deck: GeneratedFlashcardDeck;
  deckFinished: boolean;
  knownCards: Set<number>;
  learningCards: Set<number>;
  revealed: boolean;
  onFlip: () => void;
  onGoToCard: (index: number) => void;
  onMark: (result: "known" | "learning") => void;
  onRestart: () => void;
}) {
  const completedCount = props.knownCards.size + props.learningCards.size;
  const progress = Math.round((completedCount / props.deck.cards.length) * 100);
  const successRate = Math.round((props.knownCards.size / props.deck.cards.length) * 100);

  if (props.deckFinished) {
    return (
      <div className="mx-auto flex min-h-[520px] max-w-2xl flex-col items-center justify-center rounded-2xl border border-primary/20 bg-primary/5 p-8 text-center shadow-xl">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <Trophy className="h-8 w-8" />
        </div>
        <h3 className="mt-6 font-display text-3xl font-semibold">Deck complete</h3>
        <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
          Great work. Review the cards marked still learning, then run the deck again when ready.
        </p>
        <div className="mt-8 grid w-full gap-3 sm:grid-cols-3">
          <StatCard label="Got it" value={props.knownCards.size} note="Confident cards" />
          <StatCard label="Still learning" value={props.learningCards.size} note="Needs review" />
          <StatCard label="Score" value={`${successRate}%`} note="This round" />
        </div>
        <Button className="mt-8" onClick={props.onRestart}>
          Restart deck
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <div className="rounded-xl border border-border/60 bg-background/40 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-medium">
              Card {props.activeIndex + 1} of {props.deck.cards.length}
            </div>
            <div className="text-xs text-muted-foreground">
              {completedCount} completed - Space or Enter flips the card
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline">{props.knownCards.size} got it</Badge>
            <Badge variant="outline">{props.learningCards.size} learning</Badge>
          </div>
        </div>
        <Progress value={progress} />
      </div>

      <button
        type="button"
        aria-label={props.revealed ? "Show flashcard question" : "Show flashcard answer"}
        aria-pressed={props.revealed}
        onClick={props.onFlip}
        className="flashcard-perspective min-h-[340px] w-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <div className="flashcard-inner min-h-[340px]" data-flipped={props.revealed}>
          <div className="flashcard-face border-primary/20 bg-card p-8 shadow-2xl">
            <div className="mb-5 flex items-center justify-between gap-3">
              <Badge variant="secondary">Question</Badge>
              {props.activeCard.hint ? <Badge variant="outline">Hint available</Badge> : null}
            </div>
            <div className="flex min-h-[180px] items-center justify-center">
              <p className="max-w-full whitespace-pre-wrap break-words text-center text-2xl font-semibold leading-9 md:text-3xl">
                {props.activeCard.front}
              </p>
            </div>
            {props.activeCard.hint ? (
              <div className="mt-6 max-h-28 overflow-y-auto overflow-x-hidden whitespace-pre-wrap break-words rounded-lg border border-border/60 bg-background/70 p-3 text-left text-sm leading-6 text-muted-foreground">
                Hint: {props.activeCard.hint}
              </div>
            ) : null}
          </div>
          <div className="flashcard-face flashcard-back border-accent/30 bg-accent/10 p-8 shadow-2xl">
            <div className="mb-5 flex items-center justify-between gap-3">
              <Badge>Answer</Badge>
              <span className="text-xs font-medium text-muted-foreground">Rate your memory</span>
            </div>
            <div className="flex min-h-[220px] items-center justify-center">
              <p className="max-w-full whitespace-pre-wrap break-words text-center text-xl font-semibold leading-8 md:text-2xl">
                {props.activeCard.back}
              </p>
            </div>
          </div>
        </div>
      </button>

      {props.revealed ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Button
            className="border-emerald-500/30 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-200"
            variant="outline"
            onClick={() => props.onMark("known")}
          >
            <Check className="mr-2 h-4 w-4" />I got it
          </Button>
          <Button
            className="border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/15"
            variant="outline"
            onClick={() => props.onMark("learning")}
          >
            <X className="mr-2 h-4 w-4" />
            Still learning
          </Button>
        </div>
      ) : (
        <Button variant="outline" onClick={props.onFlip}>
          Reveal answer
        </Button>
      )}

      <div className="flex flex-wrap justify-between gap-3">
        <Button
          variant="outline"
          disabled={props.activeIndex === 0}
          onClick={() => props.onGoToCard(Math.max(0, props.activeIndex - 1))}
        >
          Previous
        </Button>
        <Button
          disabled={props.activeIndex >= props.deck.cards.length - 1}
          onClick={() =>
            props.onGoToCard(Math.min(props.deck.cards.length - 1, props.activeIndex + 1))
          }
        >
          Next
        </Button>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {props.deck.cards.map((card, index) => {
          const isKnown = props.knownCards.has(index);
          const isLearning = props.learningCards.has(index);
          return (
            <button
              key={`${card.front}-${index}`}
              type="button"
              onClick={() => props.onGoToCard(index)}
              className={`cursor-pointer rounded-lg border p-3 text-left text-sm transition hover:border-primary/50 hover:bg-primary/5 ${
                index === props.activeIndex
                  ? "border-primary bg-primary/10"
                  : isKnown
                    ? "border-emerald-500/30 bg-emerald-500/10"
                    : isLearning
                      ? "border-destructive/30 bg-destructive/10"
                      : "border-border/60"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="line-clamp-2">{card.front}</span>
                {isKnown ? <Check className="h-4 w-4 text-emerald-500" /> : null}
                {isLearning ? <X className="h-4 w-4 text-destructive" /> : null}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function PlannerView(props: {
  dashboard: DashboardData | null;
  activeSessionId?: string;
  isBusy: boolean;
  prompt: string;
  response: string;
  userId: string;
  onChanged: () => Promise<void> | void;
  onGenerate: (prompt: string) => void;
  onNewSession: () => void;
  onOpenHistory: (session: RecentSession) => void;
  onPromptChange: (value: string) => void;
}) {
  const [newTask, setNewTask] = useState("");
  const [newDueTime, setNewDueTime] = useState("16:00");
  const [newDuration, setNewDuration] = useState("30");
  const [newSubject, setNewSubject] = useState<SubjectArea>("math");
  const [weeklyHours, setWeeklyHours] = useState("8");
  const [plannerStatus, setPlannerStatus] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const tasks = props.dashboard?.todayTasks ?? [];
  const history = toolHistory(props.dashboard, "study_planner");
  const completedCount = tasks.filter((task) => task.completed).length;
  const totalMinutes = tasks.reduce((sum, task) => sum + (task.duration_min ?? 0), 0);
  const plan = useMemo(() => parseStudyPlanResponse(props.response), [props.response]);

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
        subject: newSubject,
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

  function generatePlan() {
    if (!props.prompt.trim()) {
      setPlannerStatus(`Tell ${AI_NAME} what you are preparing for first.`);
      return;
    }
    setPlannerStatus("");
    props.onGenerate(
      `Create a practical 7-day study plan for: ${props.prompt.trim()}.
Available study time: ${weeklyHours || 8} hours this week.
Return only valid JSON with plan_title, goal, weekly_schedule, tips, and milestones.`,
    );
  }

  function startNewPlan() {
    setWeeklyHours("8");
    setPlannerStatus("");
    props.onNewSession();
  }

  return (
    <ToolShell
      fixedHeight
      sidebar={
        <div className="flex h-full min-h-0 flex-col">
          <div className="shrink-0 space-y-3">
            <PanelTitle title="My plans" />
            <InfoRow label="Active tasks" value={tasks.length} />
            <InfoRow label="Completed today" value={completedCount} />
            <InfoRow label="Remaining" value={Math.max(tasks.length - completedCount, 0)} />
            <InfoRow
              label="Study time"
              value={`${Math.round(totalMinutes / 60)}h ${totalMinutes % 60}m`}
            />
          </div>
          <PanelTitle className="mt-6 shrink-0" title="AI plan history" />
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            <HistoryList
              sessions={history}
              empty="Generated AI study plans will appear here."
              selectedSessionId={props.activeSessionId}
              onSelect={props.onOpenHistory}
            />
          </div>
        </div>
      }
    >
      <div className="grid h-full min-h-0 gap-6 xl:grid-cols-[minmax(360px,0.8fr)_minmax(0,1fr)]">
        <div className="min-h-0 space-y-6 overflow-y-auto pr-1">
          <Section title="Build a plan">
            <NewChatButton className="mb-4" label="New plan" onClick={startNewPlan} />
            <Label>What are you preparing for?</Label>
            <Textarea
              className="mt-2 min-h-28"
              value={props.prompt}
              placeholder="Example: Grade 10 biology exam in 3 weeks, chapters 4-6..."
              onChange={(event) => props.onPromptChange(event.target.value)}
            />
            <Label className="mt-4 block">Available hours this week</Label>
            <Input
              className="mt-2"
              type="number"
              min="1"
              value={weeklyHours}
              onChange={(event) => setWeeklyHours(event.target.value)}
            />
            <Button
              className="mt-4 w-full"
              disabled={props.isBusy || !props.prompt.trim()}
              onClick={generatePlan}
            >
              {props.isBusy ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="mr-2 h-4 w-4" />
              )}
              Generate plan with {AI_NAME}
            </Button>
            {plannerStatus && <p className="mt-3 text-sm text-muted-foreground">{plannerStatus}</p>}
          </Section>

          <Section title="Add task">
            <div className="grid gap-3">
              <Input
                value={newTask}
                placeholder="Algebra worksheet"
                onChange={(event) => setNewTask(event.target.value)}
              />
              <div className="grid gap-3 sm:grid-cols-3">
                <select
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                  value={newSubject}
                  onChange={(event) => setNewSubject(event.target.value as SubjectArea)}
                >
                  {subjectButtons.map((item) => (
                    <option key={item} value={item}>
                      {formatToolName(item)}
                    </option>
                  ))}
                </select>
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
              </div>
              <Button onClick={addTask} disabled={isSaving || !newTask.trim()}>
                {isSaving ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="mr-2 h-4 w-4" />
                )}
                Save task
              </Button>
            </div>
          </Section>
        </div>

        <Section
          title="This week"
          className="flex h-full min-h-0 flex-col"
          contentClassName="min-h-0 flex-1 overflow-y-auto pr-1"
        >
          <div className="min-h-0">
            <div className="mb-5 grid gap-4 md:grid-cols-3">
              <StatCard label="Tasks" value={`${completedCount} / ${tasks.length}`} note="saved" />
              <StatCard label="Study time" value={`${totalMinutes}m`} note="scheduled" />
              <StatCard
                label="Next focus"
                value={tasks.find((task) => !task.completed)?.subject ?? "None"}
                note="from upcoming task"
              />
            </div>

            {props.isBusy ? (
              <ChatBubble role={AI_NAME}>
                <ThinkingBubble />
              </ChatBubble>
            ) : plan ? (
              <StudyPlanPreview plan={plan} />
            ) : null}

            <div className="mt-5 grid gap-3">
              {tasks.length ? (
                tasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-background/50 p-4"
                  >
                    <div className="min-w-0">
                      <div
                        className={`font-medium ${task.completed ? "text-muted-foreground line-through" : ""}`}
                      >
                        {task.title}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-2 text-sm text-muted-foreground">
                        <Badge variant="outline">{task.subject ?? "study"}</Badge>
                        <span>{formatTaskTime(task)}</span>
                      </div>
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
                ))
              ) : !plan ? (
                <EmptyState
                  title="No tasks yet"
                  body="Add a task or generate a weekly plan. Saved tasks appear here."
                />
              ) : null}
            </div>
          </div>
        </Section>
      </div>
    </ToolShell>
  );
}

function StudyPlanPreview(props: { plan: GeneratedStudyPlan }) {
  const schedule = Object.entries(props.plan.weekly_schedule ?? {}).filter(([, slots]) =>
    Array.isArray(slots),
  );

  return (
    <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
      <div className="font-semibold">{props.plan.plan_title ?? "Generated study plan"}</div>
      {props.plan.goal && <p className="mt-1 text-sm text-muted-foreground">{props.plan.goal}</p>}
      <div className="mt-4 grid gap-3">
        {schedule.slice(0, 7).map(([day, slots]) => (
          <div key={day} className="rounded-lg border border-border/60 bg-background/70 p-3">
            <div className="mb-2 text-sm font-semibold capitalize">{day}</div>
            <div className="space-y-2">
              {slots.length ? (
                slots.map((slot, index) => (
                  <div key={`${day}-${index}`} className="flex gap-3 text-sm">
                    <Badge variant="outline">{slot.time ?? "Any time"}</Badge>
                    <span>
                      {slot.task ?? slot.subject ?? "Study session"}
                      {slot.duration_min ? ` - ${slot.duration_min}m` : ""}
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-sm text-muted-foreground">Rest or light review</div>
              )}
            </div>
          </div>
        ))}
      </div>
      {props.plan.tips?.length ? (
        <div className="mt-4 space-y-2">
          {props.plan.tips.slice(0, 3).map((tip, index) => (
            <div key={`${tip}-${index}`} className="flex gap-2 text-sm">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>{tip}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
function OralCoachView(props: {
  dashboard: DashboardData | null;
  activeSessionId?: string;
  isBusy: boolean;
  response: string;
  userId: string;
  onOpenHistory: (session: RecentSession) => void;
  onNewSession: () => void;
  onSubmit: (prompt: string, metadata: Record<string, unknown>, sourceFileId?: string) => void;
}) {
  const [language, setLanguage] = useState("French");
  const [oralPrompt, setOralPrompt] = useState("");
  const [transcript, setTranscript] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState("");
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [uploadedAudio, setUploadedAudio] = useState<LearningFile | null>(null);
  const [recordingStatus, setRecordingStatus] = useState("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const history = toolHistory(props.dashboard, "oral_practice");
  const analysis = useMemo(() => parseOralResponse(props.response), [props.response]);
  const practiceTopics = ["French conversation", "English presentation", "History oral exam"];

  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  async function startRecording() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setRecordingStatus("Audio recording is not supported in this browser.");
      return;
    }

    try {
      setRecordingStatus("");
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
        setAudioUrl("");
      }
      setAudioBlob(null);
      setUploadedAudio(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        setAudioUrl(URL.createObjectURL(audioBlob));
        setAudioBlob(audioBlob);
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setRecordingStatus("Recording ready. Play it back and type what you said for feedback.");
      };

      recorder.start();
      setSeconds(0);
      setIsRecording(true);
      setRecordingStatus("Recording your voice...");
    } catch (error) {
      setRecordingStatus(
        error instanceof Error ? error.message : "Could not access your microphone.",
      );
    }
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current = null;
    setIsRecording(false);
  }

  function startNewOralSession() {
    if (isRecording) stopRecording();
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setOralPrompt("");
    setTranscript("");
    setSeconds(0);
    setAudioUrl("");
    setAudioBlob(null);
    setUploadedAudio(null);
    setRecordingStatus("");
    props.onNewSession();
  }

  async function submitForFeedback() {
    try {
      let audioFile = uploadedAudio;
      if (audioBlob && !audioFile) {
        setRecordingStatus("Uploading recording...");
        audioFile = await uploadLearningFile({
          userId: props.userId,
          file: audioBlob,
          fileName: `oral-practice-${Date.now()}.webm`,
          fileType: audioBlob.type || "audio/webm",
          purpose: "oral_recording",
          bucket: "oral-recordings",
        });
        setUploadedAudio(audioFile);
        setRecordingStatus("Recording uploaded.");
      }

      props.onSubmit(
        `Oral practice feedback request.
Language: ${language}
Prompt: ${oralPrompt}
Transcript: ${transcript || oralPrompt}`,
        {
          language: language.toLowerCase(),
          topic: oralPrompt,
          transcript: transcript || oralPrompt,
          audio_storage_path: audioFile?.storage_path,
          duration_sec: seconds || undefined,
          self_reviewed: Boolean(audioUrl),
        },
        audioFile?.id,
      );
    } catch (error) {
      setRecordingStatus(error instanceof Error ? error.message : "Could not upload recording.");
    }
  }

  return (
    <ToolShell
      fixedHeight
      sidebar={
        <div className="flex h-full min-h-0 flex-col">
          <div className="shrink-0">
            <PanelTitle title="Practice topics" />
            <div className="grid gap-2">
              {practiceTopics.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setOralPrompt(topic)}
                  className="cursor-pointer rounded-lg border border-border/60 px-3 py-2 text-left text-sm transition hover:border-primary/50 hover:bg-primary/5"
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>
          <PanelTitle className="mt-6 shrink-0" title="Past sessions" />
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            <HistoryList
              sessions={history}
              empty="No oral sessions yet."
              selectedSessionId={props.activeSessionId}
              onSelect={props.onOpenHistory}
            />
          </div>
        </div>
      }
    >
      <div className="grid h-full min-h-0 gap-6 xl:grid-cols-[minmax(360px,0.85fr)_minmax(0,1fr)]">
        <Section title="Oral practice coach">
          <NewChatButton className="mb-4" label="New practice" onClick={startNewOralSession} />
          <div className="mb-4 flex flex-wrap gap-2">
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
          <Label>Topic prompt</Label>
          <Textarea
            className="mt-3 min-h-24"
            value={oralPrompt}
            placeholder="Paste the oral prompt or speaking topic..."
            onChange={(event) => setOralPrompt(event.target.value)}
          />
          <Label className="mt-4 block">What you said</Label>
          <Textarea
            className="mt-3 min-h-36"
            value={transcript}
            placeholder={`Paste your transcript, or write what you plan to say. ${AI_NAME} will coach pronunciation, fluency, grammar, and vocabulary.`}
            onChange={(event) => setTranscript(event.target.value)}
          />
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {isRecording && (
              <Badge className="bg-destructive/15 text-destructive hover:bg-destructive/15">
                Recording... {seconds}s
              </Badge>
            )}
            <Button
              variant="outline"
              onClick={() => (isRecording ? stopRecording() : void startRecording())}
            >
              {isRecording ? "Stop recording" : "Record my voice"}
            </Button>
            <Button
              onClick={() => void submitForFeedback()}
              disabled={props.isBusy || (!oralPrompt.trim() && !transcript.trim())}
            >
              {props.isBusy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit for feedback
            </Button>
          </div>
          {audioUrl && (
            <div className="mt-4 rounded-lg border border-border/60 bg-background/50 p-4">
              <div className="mb-2 text-sm font-medium">Listen to your recording</div>
              <audio className="w-full" controls src={audioUrl}>
                Your browser does not support audio playback.
              </audio>
            </div>
          )}
          {recordingStatus && (
            <p className="mt-3 text-sm text-muted-foreground">{recordingStatus}</p>
          )}
          <p className="mt-3 text-sm text-muted-foreground">
            Record and listen to yourself first. Then type what you said above and submit it for
            {AI_NAME} feedback.
          </p>
        </Section>

        <Section title="Speech feedback">
          <div className="h-full min-h-0 overflow-y-auto pr-1">
            {props.isBusy ? (
              <ChatBubble role={AI_NAME}>
                <ThinkingBubble />
              </ChatBubble>
            ) : analysis ? (
              <OralFeedback analysis={analysis} />
            ) : props.response ? (
              <div className="rounded-lg border border-border/60 bg-background/50 p-4">
                <FormattedAIResponse text={props.response} />
              </div>
            ) : (
              <EmptyState
                title="No speech feedback yet"
                body={`Add a topic and transcript, then submit for real ${AI_NAME} coaching saved in Supabase.`}
              />
            )}
          </div>
        </Section>
      </div>
    </ToolShell>
  );
}

function OralFeedback(props: { analysis: OralAnalysis }) {
  const feedback = props.analysis.feedback ?? {};
  const scoreCards = [
    ["Overall", feedback.overall_score],
    ["Pronunciation", feedback.pronunciation?.score],
    ["Fluency", feedback.fluency?.score],
    ["Grammar", feedback.grammar?.score],
    ["Vocabulary", feedback.vocabulary?.score],
  ].filter((item): item is [string, number] => typeof item[1] === "number");
  const notes = [
    ...(feedback.pronunciation?.issues ?? []),
    feedback.fluency?.notes,
    ...(feedback.grammar?.issues ?? []),
    ...(feedback.vocabulary?.suggestions ?? []),
  ].filter(Boolean);

  return (
    <div className="space-y-5">
      {scoreCards.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {scoreCards.map(([label, score]) => (
            <div key={label} className="rounded-lg border border-border/60 bg-background/50 p-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-muted-foreground">{label}</span>
                <span className="font-semibold">{score}/100</span>
              </div>
              <Progress className="mt-3" value={score} />
            </div>
          ))}
        </div>
      ) : null}

      {props.analysis.corrected_transcript ? (
        <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
          <div className="mb-3 font-semibold">Polished version</div>
          <div className="whitespace-pre-wrap text-sm leading-7">
            {props.analysis.corrected_transcript}
          </div>
        </div>
      ) : null}

      {notes.length ? (
        <div className="rounded-lg border border-border/60 bg-background/50 p-4">
          <div className="mb-3 font-semibold">Coach notes</div>
          <div className="space-y-2">
            {notes.slice(0, 8).map((note, index) => (
              <div key={`${note}-${index}`} className="flex gap-2 text-sm leading-relaxed">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{note}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {props.analysis.practice_sentences?.length ? (
        <div className="rounded-lg border border-border/60 bg-background/50 p-4">
          <div className="mb-3 font-semibold">Practice sentences</div>
          <div className="space-y-2 text-sm">
            {props.analysis.practice_sentences.slice(0, 5).map((sentence, index) => (
              <div key={`${sentence}-${index}`}>{sentence}</div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ScienceView(props: {
  dashboard: DashboardData | null;
  activeSessionId?: string;
  isBusy: boolean;
  prompt: string;
  response: string;
  status: string;
  onAsk: () => void;
  onGoDeeper: () => void;
  onMakeFlashcards: () => void;
  onNewSession: () => void;
  onOpenHistory: (session: RecentSession) => void;
  onPromptChange: (value: string) => void;
  onQuizMe: () => void;
}) {
  const [scienceSubject, setScienceSubject] = useState("Biology");
  const history = toolHistory(props.dashboard, "science_explainer");
  const subjects = ["Biology", "Chemistry", "Physics", "Earth science"];

  return (
    <ToolShell
      fixedHeight
      sidebar={
        <div className="flex h-full min-h-0 flex-col">
          <PanelTitle title="Subject" />
          <div className="grid shrink-0 gap-2">
            {subjects.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setScienceSubject(item)}
                className={`cursor-pointer rounded-lg border px-3 py-2 text-left text-sm transition hover:border-primary/50 hover:bg-primary/5 ${
                  scienceSubject === item ? "border-primary bg-primary/10" : "border-border/60"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
          <PanelTitle className="mt-6 shrink-0" title="Recent topics" />
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            <HistoryList
              sessions={history}
              empty="No science explanations yet."
              selectedSessionId={props.activeSessionId}
              onSelect={props.onOpenHistory}
            />
          </div>
        </div>
      }
    >
      <Section title="Science explainer">
        <NewChatButton className="mb-4" label="New question" onClick={props.onNewSession} />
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
                body={`Ask a real science question and ${AI_NAME} will save the session.`}
              />
            </div>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button variant="outline" disabled={!props.response} onClick={props.onQuizMe}>
              Quiz me on this
            </Button>
            <Button variant="outline" disabled={!props.response} onClick={props.onMakeFlashcards}>
              Make flashcards
            </Button>
            <Button disabled={!props.response || props.isBusy} onClick={props.onGoDeeper}>
              Go deeper
            </Button>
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
  const xp = Math.max(
    props.dashboard?.profile?.xp_total ?? 0,
    props.dashboard?.sessionXpTotal ?? 0,
  );
  const level = Math.floor(xp / 150) + 1;
  const levelProgress = Math.min(100, Math.round(((xp % 150) / 150) * 100));
  const recentSessions = props.dashboard?.recentSessions ?? [];
  const completedTasks = (props.dashboard?.todayTasks ?? []).filter(
    (task) => task.completed,
  ).length;
  const topTools = Object.entries(
    recentSessions.reduce<Record<string, number>>((totals, session) => {
      const label = formatToolName(viewForSessionType(session.type));
      totals[label] = (totals[label] ?? 0) + 1;
      return totals;
    }, {}),
  )
    .sort((left, right) => right[1] - left[1])
    .slice(0, 4);
  const subjectCounts = Object.entries(
    recentSessions.reduce<Record<string, number>>((totals, session) => {
      const subject = session.subject ?? "other";
      totals[subject] = (totals[subject] ?? 0) + 1;
      return totals;
    }, {}),
  ).sort((left, right) => left[1] - right[1]);
  const weakSignals = [
    ...subjectCounts.slice(0, 3).map(([subject, count]) => ({
      label: formatToolName(subject),
      note: `${count} saved session${count === 1 ? "" : "s"} recently`,
    })),
    ...(props.weekTotals.minutes < 120
      ? [{ label: "Study consistency", note: "Less than 2 hours logged this week" }]
      : []),
    ...(props.weekTotals.quizzes < 2
      ? [{ label: "Retrieval practice", note: "Fewer than 2 quizzes this week" }]
      : []),
  ].slice(0, 5);

  return (
    <div className="grid gap-6 lg:grid-cols-4">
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
        <InfoRow label="Completed tasks" value={completedTasks} />
        <InfoRow label="Saved sessions" value={recentSessions.length} />
        <InfoRow label="Cards due" value={props.dashboard?.cardsDueCount ?? 0} />
      </Section>
      <Section title="Level">
        <div className="text-4xl font-semibold">Level {level}</div>
        <p className="mt-2 text-sm text-muted-foreground">{xp.toLocaleString()} XP</p>
        <Progress className="mt-5" value={levelProgress} />
        <div className="mt-5 space-y-3">
          <div className="text-sm font-medium">Most used tools</div>
          {topTools.length ? (
            topTools.map(([tool, count]) => (
              <div key={tool} className="flex items-center justify-between text-sm">
                <span className="capitalize text-muted-foreground">{tool}</span>
                <span>{count}</span>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">Use {AI_NAME} tools to build analytics.</p>
          )}
        </div>
      </Section>
      <Section title="Weak-area signals">
        {weakSignals.length ? (
          <div className="space-y-3">
            {weakSignals.map((signal) => (
              <div
                key={`${signal.label}-${signal.note}`}
                className="rounded-lg border border-border/60 bg-background/40 p-3"
              >
                <div className="font-medium capitalize">{signal.label}</div>
                <p className="mt-1 text-sm text-muted-foreground">{signal.note}</p>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No weak signals"
            body="Keep studying to build stronger subject-level analytics."
          />
        )}
      </Section>
    </div>
  );
}

function SavedHistoryView(props: {
  dashboard: DashboardData | null;
  activeSessionId?: string;
  onOpenHistory: (session: RecentSession) => void;
  onSelectView: (view: ViewId) => void;
}) {
  const [query, setQuery] = useState("");
  const [toolFilter, setToolFilter] = useState("all");
  const [levelFilter, setLevelFilter] = useState<"all" | AcademicLevel>("all");
  const sessions = props.dashboard?.recentSessions ?? [];
  const toolOptions = Array.from(
    new Set(sessions.map((session) => viewForSessionType(session.type))),
  );
  const filteredSessions = sessions.filter((session) => {
    const matchesTool = toolFilter === "all" || viewForSessionType(session.type) === toolFilter;
    const matchesLevel = levelFilter === "all" || session.academic_level === levelFilter;
    const haystack =
      `${session.title ?? ""} ${session.type} ${session.subject ?? ""}`.toLowerCase();
    return matchesTool && matchesLevel && haystack.includes(query.toLowerCase());
  });

  return (
    <div className="mt-4 grid gap-6 sm:mt-6 xl:grid-cols-[320px_1fr]">
      <Section title="Filters">
        <div className="space-y-4">
          <Field label="Search history" value={query} onChange={setQuery} />
          <div>
            <Label>Tool</Label>
            <div className="mt-3 grid gap-2">
              {["all", ...toolOptions].map((tool) => (
                <button
                  key={tool}
                  type="button"
                  onClick={() => setToolFilter(tool)}
                  className={`rounded-lg border px-3 py-2 text-left text-sm capitalize ${
                    toolFilter === tool ? "border-primary bg-primary/10" : "border-border/60"
                  }`}
                >
                  {tool === "all" ? "All tools" : formatToolName(tool)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <Label>Academic level</Label>
            <div className="mt-3 grid gap-2">
              {(
                ["all", ...academicLevels.map((level) => level.value)] as Array<
                  "all" | AcademicLevel
                >
              ).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setLevelFilter(level)}
                  className={`rounded-lg border px-3 py-2 text-left text-sm ${
                    levelFilter === level ? "border-primary bg-primary/10" : "border-border/60"
                  }`}
                >
                  {level === "all" ? "All levels" : formatAcademicLevel(level)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Section>
      <Section title="Saved outputs">
        {filteredSessions.length ? (
          <div className="space-y-3">
            {filteredSessions.map((session) => (
              <button
                key={`${session.id}-${session.created_at}`}
                type="button"
                onClick={() => props.onOpenHistory(session)}
                className={`block w-full rounded-lg border p-4 text-left transition hover:border-primary/50 hover:bg-primary/5 ${
                  props.activeSessionId === session.id
                    ? "border-primary bg-primary/10 shadow-[0_0_0_1px_var(--color-primary)]"
                    : "border-border/60 bg-background/40"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-medium">
                      {session.title || formatToolName(session.type)}
                    </div>
                    <div className="mt-1 text-sm text-muted-foreground">
                      {formatToolName(viewForSessionType(session.type))} -{" "}
                      {session.subject ? formatToolName(session.subject) : "General"} -{" "}
                      {session.academic_level
                        ? `${formatAcademicLevel(session.academic_level)} - `
                        : ""}
                      {new Date(session.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {props.activeSessionId === session.id && <Badge>Open</Badge>}
                    <Badge variant="outline">+{session.xp_earned} XP</Badge>
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No matching history"
            body="Generated outputs will be searchable by tool, date, subject, and title."
          />
        )}
      </Section>
    </div>
  );
}

function ParentDashboardView(props: {
  linkedStudents: LinkedStudentSummary[];
  onLinked: () => Promise<void> | void;
}) {
  const [studentEmail, setStudentEmail] = useState("");
  const [linkStatus, setLinkStatus] = useState("");
  const [isLinking, setIsLinking] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState("all");
  const selectedStudent =
    selectedStudentId === "all"
      ? null
      : (props.linkedStudents.find((student) => student.profile.id === selectedStudentId) ?? null);
  const scopedStudents = selectedStudent ? [selectedStudent] : props.linkedStudents;
  const focusLabel = selectedStudent?.profile.full_name ?? "All students";
  const activity = scopedStudents
    .flatMap((student) =>
      student.recentSessions.map((session) => ({
        ...session,
        studentName: student.profile.full_name ?? "Student",
        studentId: student.profile.id,
      })),
    )
    .sort((left, right) => Date.parse(right.created_at) - Date.parse(left.created_at));
  const upcomingTasks = props.linkedStudents
    .flatMap((student) =>
      student.upcomingTasks.map((task) => ({
        ...task,
        studentName: student.profile.full_name ?? "Student",
        studentId: student.profile.id,
      })),
    )
    .sort((left, right) => {
      const leftDate = left.due_date ? Date.parse(left.due_date) : Number.MAX_SAFE_INTEGER;
      const rightDate = right.due_date ? Date.parse(right.due_date) : Number.MAX_SAFE_INTEGER;
      return leftDate - rightDate || right.priority - left.priority;
    });
  const totalSessions = scopedStudents.reduce((sum, student) => sum + student.sessionCount, 0);
  const familyXp = props.linkedStudents.reduce((sum, student) => sum + student.xpTotal, 0);
  const totalXp = scopedStudents.reduce((sum, student) => sum + student.xpTotal, 0);
  const minutesThisWeek = scopedStudents.reduce((sum, student) => sum + student.minutesThisWeek, 0);
  const sessionsThisWeek = scopedStudents.reduce(
    (sum, student) => sum + (student.sessionsThisWeek ?? 0),
    0,
  );
  const quizzesTaken = scopedStudents.reduce(
    (sum, student) => sum + (student.quizzesTaken ?? 0),
    0,
  );
  const tasksDue = scopedStudents.reduce((sum, student) => sum + student.tasksDue, 0);
  const toolBreakdown = Object.entries(
    activity.reduce<Record<string, number>>((totals, session) => {
      const tool = formatToolName(viewForSessionType(session.type));
      totals[tool] = (totals[tool] ?? 0) + 1;
      return totals;
    }, {}),
  ).sort((left, right) => right[1] - left[1]);
  const weakSubjects = Object.entries(
    activity.reduce<Record<string, number>>((totals, session) => {
      const subject = session.subject ?? "other";
      totals[subject] = (totals[subject] ?? 0) + 1;
      return totals;
    }, {}),
  )
    .sort((left, right) => left[1] - right[1])
    .slice(0, 3);
  const subjectBreakdown = Object.entries(
    activity.reduce<Record<string, number>>((totals, session) => {
      const subject = session.subject ?? "other";
      totals[subject] = (totals[subject] ?? 0) + 1;
      return totals;
    }, {}),
  ).sort((left, right) => right[1] - left[1]);

  useEffect(() => {
    if (
      selectedStudentId !== "all" &&
      !props.linkedStudents.some((student) => student.profile.id === selectedStudentId)
    ) {
      setSelectedStudentId("all");
    }
  }, [props.linkedStudents, selectedStudentId]);

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-border/60 bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Badge variant="outline" className="mb-3">
              Parent dashboard
            </Badge>
            <h2 className="font-display text-4xl font-semibold">
              Follow every student from one place
            </h2>
            <p className="mt-2 max-w-3xl text-muted-foreground">
              Link student accounts by email, then monitor their AI sessions, study tasks, weak
              subjects, activity, and progress without changing their learning workspace.
            </p>
          </div>
          <div className="rounded-lg bg-primary px-4 py-3 text-primary-foreground">
            <div className="text-sm opacity-80">Family XP</div>
            <div className="text-2xl font-semibold">{familyXp.toLocaleString()}</div>
          </div>
        </div>
      </section>

      <Section title="Student focus">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedStudentId("all")}
            className={`rounded-lg border px-4 py-2 text-sm transition hover:border-primary/50 hover:bg-primary/5 ${
              selectedStudentId === "all" ? "border-primary bg-primary/10" : "border-border/60"
            }`}
          >
            All students
          </button>
          {props.linkedStudents.map((student) => (
            <button
              key={student.profile.id}
              type="button"
              onClick={() => setSelectedStudentId(student.profile.id)}
              className={`rounded-lg border px-4 py-2 text-sm transition hover:border-primary/50 hover:bg-primary/5 ${
                selectedStudentId === student.profile.id
                  ? "border-primary bg-primary/10"
                  : "border-border/60"
              }`}
            >
              {student.profile.full_name ?? "Student"}
            </button>
          ))}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Showing dashboard data for {focusLabel}. Select one student to separate their activity
          from the family overview.
        </p>
      </Section>

      <div className="grid gap-4 md:grid-cols-6">
        <MetricCard
          icon={Users}
          label="Linked students"
          value={props.linkedStudents.length}
          note={selectedStudent ? "Family total" : "Parent follow-up"}
        />
        <MetricCard icon={History} label="Total sessions" value={totalSessions} note="All time" />
        <MetricCard
          icon={CalendarDays}
          label="Study time"
          value={`${(minutesThisWeek / 60).toFixed(1)} hrs`}
          note="This week"
        />
        <MetricCard icon={Zap} label="Week sessions" value={sessionsThisWeek} note="This week" />
        <MetricCard icon={Brain} label="Quizzes" value={quizzesTaken} note="Attempts" />
        <MetricCard icon={Check} label="Tasks due" value={tasksDue} note="Needs follow-up" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
        <div className="space-y-6">
          {selectedStudent && (
            <Section title="Selected student">
              <div className="space-y-3">
                <InfoRow label="Name" value={selectedStudent.profile.full_name ?? "Student"} />
                <InfoRow
                  label="Academic level"
                  value={formatAcademicLevel(
                    selectedStudent.profile.academic_level ?? "high_school",
                  )}
                />
                <InfoRow
                  label="Grade"
                  value={
                    selectedStudent.profile.grade_level
                      ? `Grade ${selectedStudent.profile.grade_level}`
                      : "Not set"
                  }
                />
                <InfoRow label="XP" value={selectedStudent.xpTotal.toLocaleString()} />
                <InfoRow
                  label="Last active"
                  value={
                    selectedStudent.lastActiveAt
                      ? new Date(selectedStudent.lastActiveAt).toLocaleString()
                      : "No sessions"
                  }
                />
              </div>
            </Section>
          )}

          <Section title="Link student">
            <p className="mb-4 text-sm leading-6 text-muted-foreground">
              Enter the email of an existing student account. QIP Study verifies the account and
              connects it to this parent dashboard.
            </p>
            <Field label="Student email" value={studentEmail} onChange={setStudentEmail} />
            <Button
              className="mt-4 w-full"
              disabled={isLinking || !studentEmail.trim()}
              onClick={async () => {
                setIsLinking(true);
                setLinkStatus("");
                try {
                  const linked = await linkStudentToParent(studentEmail.trim());
                  setStudentEmail("");
                  setLinkStatus(`Linked ${linked.full_name ?? "student"} to this parent account.`);
                  await props.onLinked();
                } catch (error) {
                  setLinkStatus(error instanceof Error ? error.message : "Could not link student.");
                } finally {
                  setIsLinking(false);
                }
              }}
            >
              {isLinking && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Link student
            </Button>
            {linkStatus && <p className="mt-3 text-sm text-muted-foreground">{linkStatus}</p>}
          </Section>

          <Section title="Areas to watch">
            {weakSubjects.length ? (
              <div className="space-y-3">
                {weakSubjects.map(([subject, count]) => (
                  <div
                    key={subject}
                    className="flex items-center justify-between rounded-lg border border-border/60 bg-background/40 p-3 text-sm"
                  >
                    <span className="capitalize text-muted-foreground">
                      {formatToolName(subject)}
                    </span>
                    <span>{count} recent sessions</span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No signals yet"
                body="Weak-area signals appear after linked students save AI sessions."
              />
            )}
          </Section>

          <Section title="Tool usage">
            {toolBreakdown.length ? (
              <div className="space-y-3">
                {toolBreakdown.slice(0, 6).map(([tool, count]) => (
                  <div
                    key={tool}
                    className="flex items-center justify-between rounded-lg border border-border/60 bg-background/40 p-3 text-sm"
                  >
                    <span>{tool}</span>
                    <Badge variant="outline">{count}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No tool usage yet"
                body="Tool usage appears after linked students save sessions."
              />
            )}
          </Section>
        </div>

        <div className="space-y-6">
          <Section title="Linked students">
            {props.linkedStudents.length ? (
              <div className="grid gap-3 lg:grid-cols-2">
                {props.linkedStudents.map((student) => (
                  <div
                    key={student.profile.id}
                    className="rounded-lg border border-border/60 bg-background/40 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate font-medium">
                          {student.profile.full_name ?? "Student"}
                        </div>
                        <div className="mt-1 text-sm text-muted-foreground">
                          {student.profile.grade_level
                            ? `Grade ${student.profile.grade_level}`
                            : formatAcademicLevel(
                                student.profile.academic_level ?? "high_school",
                              )}{" "}
                          - {student.xpTotal.toLocaleString()} XP
                        </div>
                      </div>
                      <Badge variant="outline">{student.sessionCount} sessions</Badge>
                    </div>
                    <div className="mt-4 grid gap-2 sm:grid-cols-3">
                      <InfoRow label="Week minutes" value={student.minutesThisWeek} />
                      <InfoRow label="Tasks due" value={student.tasksDue} />
                      <InfoRow
                        label="Last active"
                        value={
                          student.lastActiveAt
                            ? new Date(student.lastActiveAt).toLocaleDateString()
                            : "No sessions"
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No students linked"
                body="Link a student account by email to start monitoring progress."
              />
            )}
          </Section>

          <div className="grid gap-6 xl:grid-cols-2">
            <Section title="Subject activity">
              {subjectBreakdown.length ? (
                <div className="space-y-3">
                  {subjectBreakdown.map(([subject, count]) => (
                    <div
                      key={subject}
                      className="flex items-center justify-between rounded-lg border border-border/60 bg-background/40 p-3 text-sm"
                    >
                      <span className="capitalize">{formatToolName(subject)}</span>
                      <Badge variant="outline">{count} sessions</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No subject data"
                  body="Subject activity appears after saved student sessions."
                />
              )}
            </Section>

            <Section title="Follow-up summary">
              <div className="grid gap-3 sm:grid-cols-2">
                <InfoRow label="Focus" value={focusLabel} />
                <InfoRow label="XP" value={totalXp.toLocaleString()} />
                <InfoRow label="Sessions" value={totalSessions} />
                <InfoRow label="Minutes this week" value={minutesThisWeek} />
                <InfoRow label="Quizzes" value={quizzesTaken} />
                <InfoRow label="Tasks due" value={tasksDue} />
              </div>
            </Section>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <Section title="Recent student activity">
              {activity.length ? (
                <div className="space-y-3">
                  {activity.slice(0, 8).map((session, index) => (
                    <div
                      key={`${session.studentId}-${session.id}-${index}`}
                      className="rounded-lg border border-border/60 bg-background/40 p-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="break-words font-medium">
                            {session.title ?? formatToolName(session.type)}
                          </div>
                          <div className="mt-1 text-sm text-muted-foreground">
                            {session.studentName} - {formatToolName(session.type)}
                          </div>
                        </div>
                        <Badge variant="outline">+{session.xp_earned} XP</Badge>
                      </div>
                      <div className="mt-2 text-sm text-muted-foreground">
                        {new Date(session.created_at).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No student activity yet"
                  body="Recent saved AI sessions from linked students will appear here."
                />
              )}
            </Section>

            <Section title="Upcoming follow-up">
              {upcomingTasks.length ? (
                <div className="space-y-3">
                  {upcomingTasks.slice(0, 8).map((task) => (
                    <div
                      key={`${task.studentId}-${task.id}`}
                      className="rounded-lg border border-border/60 bg-background/40 p-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-medium">{task.title}</div>
                          <div className="mt-1 text-sm text-muted-foreground">
                            {task.studentName} - {formatTaskTime(task)}
                          </div>
                        </div>
                        <Badge variant={task.priority > 2 ? "default" : "outline"}>
                          {task.priority > 2 ? "High" : "Due"}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No upcoming tasks"
                  body="Student planner tasks will appear here when they are due."
                />
              )}
            </Section>
          </div>
        </div>
      </div>
    </div>
  );
}

function UniversityToolsView(props: {
  dashboard: DashboardData | null;
  activeSessionId?: string;
  isBusy: boolean;
  prompt: string;
  response: string;
  status: string;
  onAsk: (prompt: string, metadata: Record<string, unknown>) => void;
  onNewSession: () => void;
  onOpenHistory: (session: RecentSession) => void;
  onPromptChange: (value: string) => void;
}) {
  const [selectedToolKey, setSelectedToolKey] = useState(universityToolOptions[0][1]);
  const selectedTool =
    universityToolOptions.find((tool) => tool[1] === selectedToolKey) ?? universityToolOptions[0];
  const history = (props.dashboard?.recentSessions ?? []).filter(
    (session) =>
      session.type === "university_tools" ||
      (session.type === "writing_assistant" && session.metadata?.university_tool === true),
  );
  const activeHistory = history.find((session) => session.id === props.activeSessionId);
  const activeDocumentType = activeHistory?.metadata?.document_type;
  const cleanedPrompt = cleanHistoryPromptForView("university_tools", props.prompt);

  useEffect(() => {
    if (
      typeof activeDocumentType === "string" &&
      universityToolOptions.some((tool) => tool[1] === activeDocumentType)
    ) {
      setSelectedToolKey(activeDocumentType);
    }
  }, [activeDocumentType]);

  useEffect(() => {
    if (props.prompt && cleanedPrompt !== props.prompt) {
      props.onPromptChange(cleanedPrompt);
    }
  }, [cleanedPrompt, props]);

  function submit(tool: (typeof universityToolOptions)[number]) {
    const material = cleanHistoryPromptForView("university_tools", props.prompt);
    props.onAsk(
      `${tool[0]}:\n${material}\n\nProvide university-level academic support in clear markdown sections. Do not return JSON.`,
      {
        document_type: tool[1],
        title: tool[0],
        academic_level: "college_university",
        university_tool: true,
        output_format: "markdown",
      },
    );
  }

  return (
    <div className="mt-4 grid h-[calc(100dvh-10rem)] min-h-0 overflow-hidden gap-6 sm:mt-6 xl:grid-cols-[420px_1fr]">
      <div className="min-h-0 space-y-6 overflow-y-auto pr-1">
        <Section title="University tools">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <NewChatButton label="New request" onClick={props.onNewSession} />
            <Badge variant="outline">College / University</Badge>
          </div>
          <Label>Academic material</Label>
          <Textarea
            value={cleanedPrompt}
            onChange={(event) => props.onPromptChange(event.target.value)}
            placeholder="Paste your topic, requirements, research notes, citation needs, exam topics, or presentation brief..."
            className="mt-2 min-h-56"
          />
          <div className="mt-5">
            <Label>Choose support type</Label>
          </div>
          <div className="mt-3 grid gap-2">
            {universityToolOptions.map((tool) => (
              <UniversityToolOption
                key={tool[1]}
                tool={tool}
                selected={selectedToolKey === tool[1]}
                onClick={() => setSelectedToolKey(tool[1])}
              />
            ))}
          </div>
          <Button
            className="mt-5 w-full"
            disabled={props.isBusy || !cleanedPrompt.trim()}
            onClick={() => submit(selectedTool)}
          >
            {props.isBusy ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="mr-2 h-4 w-4" />
            )}
            Generate {selectedTool[0].toLowerCase()}
          </Button>
          {props.status && <p className="mt-4 text-sm text-muted-foreground">{props.status}</p>}
        </Section>
        <Section title="University history">
          <HistoryList
            sessions={history}
            empty="No university outputs yet."
            selectedSessionId={props.activeSessionId}
            onSelect={props.onOpenHistory}
          />
        </Section>
      </div>
      <Section
        title="Academic output"
        className="flex h-full min-h-0 flex-col"
        contentClassName="min-h-0 flex-1 overflow-y-auto pr-1"
      >
        <div className="min-h-0">
          {props.isBusy ? (
            <div className="flex min-h-[360px] items-center justify-center rounded-lg border border-border/60 bg-background/40 p-6">
              <div className="text-center">
                <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
                <div className="mt-4 font-medium">Generating academic output</div>
                <p className="mt-2 text-sm text-muted-foreground">
                  QIP Study AI is preparing the {selectedTool[0].toLowerCase()}.
                </p>
              </div>
            </div>
          ) : props.response ? (
            <FormattedAIResponse text={props.response} />
          ) : (
            <EmptyState
              title="No university output yet"
              body="Paste your academic material, choose a support type, then generate."
            />
          )}
        </div>
      </Section>
    </div>
  );
}

function UniversityToolOption(props: {
  tool: (typeof universityToolOptions)[number];
  selected: boolean;
  onClick: () => void;
}) {
  const Icon = props.tool[3];

  return (
    <button
      type="button"
      onClick={props.onClick}
      className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-left transition hover:border-primary/50 hover:bg-primary/5 ${
        props.selected ? "border-primary bg-primary/10" : "border-border/60"
      }`}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary shadow-sm">
        <Icon className="h-5 w-5 stroke-[2.4]" aria-hidden="true" />
      </span>
      <span>
        <span className="block font-medium">{props.tool[0]}</span>
        <span className="mt-1 block text-sm leading-6 text-muted-foreground">{props.tool[2]}</span>
      </span>
    </button>
  );
}

function SubscriptionsView(props: { currentPlan: SubscriptionPlan; compact?: boolean }) {
  const [billingStatus, setBillingStatus] = useState("");
  const [billingInterval, setBillingInterval] = useState<BillingInterval>("monthly");
  const [checkoutPlan, setCheckoutPlan] = useState<SubscriptionPlan | null>(null);
  const [showEnterpriseForm, setShowEnterpriseForm] = useState(false);
  const studentPlans = subscriptionPlans.filter((plan) =>
    studentPlanIds.includes(plan.id as StudentBillingPlan),
  );

  async function handleUpgrade(plan: SubscriptionPlan) {
    if (plan === "free") {
      setBillingStatus("You are already on the free plan.");
      return;
    }

    if (plan === "enterprise") {
      setShowEnterpriseForm(true);
      setBillingStatus("");
      return;
    }

    setCheckoutPlan(plan);
    setBillingStatus(`Creating Stripe checkout for ${formatSubscriptionPlan(plan)}...`);
    try {
      const checkout = await createCheckoutSession({
        plan,
        interval: billingInterval,
      });
      window.location.href = checkout.url;
    } catch (error) {
      setBillingStatus(
        error instanceof Error ? error.message : "Could not create Stripe checkout session.",
      );
    } finally {
      setCheckoutPlan(null);
    }
  }

  return (
    <div className={`${props.compact ? "" : "mt-4 sm:mt-6"} space-y-6`}>
      <Section title="Subscription plans">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">
              Choose the QIP Study plan that fits the learner. Upgrade buttons are ready for Stripe
              checkout wiring.
            </p>
          </div>
          <div className="grid min-w-[420px] grid-cols-[auto_minmax(180px,1fr)_auto] items-center gap-2">
            <div className="rounded-lg border border-border/60 p-1">
              {(["monthly", "annual"] as BillingInterval[]).map((interval) => (
                <button
                  key={interval}
                  type="button"
                  onClick={() => setBillingInterval(interval)}
                  className={`rounded-md px-3 py-1.5 text-sm capitalize transition ${
                    billingInterval === interval
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  {interval}
                </button>
              ))}
            </div>
            <div className="min-h-6">
              <Badge
                className={`bg-primary/15 text-primary hover:bg-primary/15 ${
                  billingInterval === "annual" ? "opacity-100" : "opacity-0"
                }`}
              >
                Annual saves up to $110.88/year
              </Badge>
            </div>
            <Badge variant="outline">Current: {formatSubscriptionPlan(props.currentPlan)}</Badge>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {studentPlans.map((plan) => {
            const isCurrent = props.currentPlan === plan.id;
            return (
              <div
                key={plan.id}
                className={`flex min-h-full flex-col rounded-lg border p-4 ${
                  isCurrent ? "border-primary bg-primary/10" : "border-border/60 bg-background/40"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold">{plan.name}</div>
                    <div className="mt-1 text-2xl font-semibold">
                      {billingInterval === "annual" ? plan.annualPrice : plan.monthlyPrice}
                    </div>
                    <div className="mt-1 text-sm text-muted-foreground">
                      {billingInterval === "annual"
                        ? `Monthly: ${plan.monthlyPrice}`
                        : `Annual: ${plan.annualPrice}`}
                    </div>
                    {billingInterval === "annual" && plan.annualSavings && (
                      <Badge
                        variant="outline"
                        className="mt-2 border-primary/40 bg-primary/10 text-primary"
                      >
                        {plan.annualSavings}
                      </Badge>
                    )}
                  </div>
                  {isCurrent && <Badge>Current</Badge>}
                </div>
                <p className="mt-3 text-sm text-muted-foreground">{plan.description}</p>
                <div className="mt-4 grid gap-2 text-sm">
                  <InfoRow label="Accounts" value={plan.accounts} />
                  <InfoRow label="Best for" value={plan.bestFor} />
                </div>
                <div className="mt-4 space-y-2">
                  <div className="text-sm font-medium">All plan details</div>
                  {planFeatureDetails(plan.id as StudentBillingPlan).map((feature) => (
                    <div key={feature} className="flex gap-2 text-sm">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>
                <Button
                  className="mt-auto w-full"
                  variant={isCurrent ? "outline" : "default"}
                  disabled={isCurrent || checkoutPlan === plan.id}
                  onClick={() => void handleUpgrade(plan.id)}
                >
                  {checkoutPlan === plan.id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {isCurrent ? "Current plan" : `Upgrade to ${plan.name}`}
                </Button>
              </div>
            );
          })}
        </div>
        {billingStatus && <p className="mt-4 text-sm text-muted-foreground">{billingStatus}</p>}
      </Section>

      <Section title="Feature comparison">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border/60">
                <th className="sticky left-0 bg-card px-3 py-3 text-left font-semibold">
                  Features
                </th>
                {studentPlans.map((plan) => (
                  <th key={plan.id} className="px-3 py-3 text-left font-semibold">
                    <div className="flex items-center gap-2">
                      {plan.name}
                      {props.currentPlan === plan.id && <Badge>Current</Badge>}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pricingFeatureRows.map((row) => (
                <tr key={row.feature} className="border-b border-border/40">
                  <td className="sticky left-0 bg-card px-3 py-3 font-medium">{row.feature}</td>
                  {studentPlans.map((plan) => (
                    <td
                      key={`${row.feature}-${plan.id}`}
                      className="px-3 py-3 text-muted-foreground"
                    >
                      {row.values[plan.id as StudentBillingPlan]}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <td className="sticky left-0 bg-card px-3 py-4 font-medium">Action</td>
                {studentPlans.map((plan) => {
                  const isCurrent = props.currentPlan === plan.id;
                  return (
                    <td key={`action-${plan.id}`} className="px-3 py-4">
                      <Button
                        size="sm"
                        variant={isCurrent ? "outline" : "default"}
                        disabled={isCurrent || checkoutPlan === plan.id}
                        onClick={() => void handleUpgrade(plan.id)}
                      >
                        {checkoutPlan === plan.id && (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        {isCurrent ? "Current plan" : "Upgrade"}
                      </Button>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Enterprise for schools">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="font-semibold">Enterprise</div>
            <p className="mt-2 max-w-3xl text-sm leading-7 text-muted-foreground">
              Custom pricing for schools, universities, academies, tutoring centers, classroom
              management, teacher dashboards, and institution analytics.
            </p>
          </div>
          <Button variant="outline" onClick={() => void handleUpgrade("enterprise")}>
            Contact sales
          </Button>
        </div>
      </Section>
      {showEnterpriseForm && (
        <EnterpriseRequestModal
          onClose={() => setShowEnterpriseForm(false)}
          onSaved={() => {
            setShowEnterpriseForm(false);
            setBillingStatus(
              "Enterprise request saved. Our team can review it in Admin dashboard.",
            );
          }}
        />
      )}
    </div>
  );
}

function EnterpriseRequestModal(props: { onClose: () => void; onSaved: () => void }) {
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [organizationType, setOrganizationType] = useState("School");
  const [roleTitle, setRoleTitle] = useState("");
  const [studentCount, setStudentCount] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function saveRequest() {
    setStatus("");
    const parsedStudentCount = studentCount.trim() ? Number(studentCount.trim()) : null;
    if (
      !contactName.trim() ||
      !contactEmail.trim() ||
      !organizationName.trim() ||
      !message.trim()
    ) {
      setStatus("Please add contact name, email, organization, and request details.");
      return;
    }
    if (
      parsedStudentCount !== null &&
      (!Number.isInteger(parsedStudentCount) || parsedStudentCount < 1)
    ) {
      setStatus("Estimated students must be a whole number.");
      return;
    }

    const {
      data: { user },
    } = await supabase!.auth.getUser();
    if (!user) {
      setStatus("Please sign in before sending an enterprise request.");
      return;
    }

    setIsSaving(true);
    try {
      await createEnterpriseRequest({
        userId: user.id,
        contactName: contactName.trim(),
        contactEmail: contactEmail.trim(),
        phone: phone.trim() || null,
        organizationName: organizationName.trim(),
        organizationType: organizationType.trim() || null,
        roleTitle: roleTitle.trim() || null,
        studentCount: parsedStudentCount,
        message: message.trim(),
      });
      props.onSaved();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not save enterprise request.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-lg border border-border/60 bg-card p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-semibold">Enterprise request</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Tell us what your school, university, academy, or tutoring center needs.
            </p>
          </div>
          <Button variant="outline" onClick={props.onClose}>
            Close
          </Button>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <Field label="Contact name" value={contactName} onChange={setContactName} />
          <Field label="Contact email" value={contactEmail} onChange={setContactEmail} />
          <Field label="Phone" value={phone} onChange={setPhone} />
          <Field
            label="Organization name"
            value={organizationName}
            onChange={setOrganizationName}
          />
          <div className="space-y-2">
            <Label>Organization type</Label>
            <select
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={organizationType}
              onChange={(event) => setOrganizationType(event.target.value)}
            >
              {["School", "University", "Tutoring center", "Academy", "District", "Other"].map(
                (item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ),
              )}
            </select>
          </div>
          <Field label="Your role/title" value={roleTitle} onChange={setRoleTitle} />
          <Field
            label="Estimated students"
            type="number"
            value={studentCount}
            onChange={setStudentCount}
          />
        </div>

        <div className="mt-4 space-y-2">
          <Label>Needs and details</Label>
          <Textarea
            className="min-h-36"
            value={message}
            placeholder="Example: number of classes, teacher dashboard needs, parent reports, Google Classroom/Microsoft Teams, custom analytics, onboarding timeline..."
            onChange={(event) => setMessage(event.target.value)}
          />
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          {status ? <p className="text-sm text-muted-foreground">{status}</p> : <span />}
          <Button onClick={() => void saveRequest()} disabled={isSaving}>
            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save request
          </Button>
        </div>
      </div>
    </div>
  );
}

function AdminDashboardView() {
  const [requests, setRequests] = useState<EnterpriseRequest[]>([]);
  const [status, setStatus] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const loadRequests = useCallback(async () => {
    setIsLoading(true);
    setStatus("");
    try {
      setRequests(await getEnterpriseRequests());
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not load enterprise requests.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  async function changeStatus(request: EnterpriseRequest, nextStatus: string) {
    setStatus("");
    try {
      const updated = await updateEnterpriseRequestStatus(request.id, nextStatus);
      setRequests((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not update request.");
    }
  }

  return (
    <div className="space-y-6">
      <Section title="Super admin dashboard">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge variant="outline">{requests.length} enterprise requests</Badge>
            {status && <p className="mt-3 text-sm text-muted-foreground">{status}</p>}
          </div>
          <Button variant="outline" onClick={() => void loadRequests()} disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Refresh requests
          </Button>
        </div>
      </Section>

      <Section title="Enterprise requests">
        {requests.length ? (
          <div className="space-y-3">
            {requests.map((request) => (
              <div
                key={request.id}
                className="rounded-lg border border-border/60 bg-background/40 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold">{request.organization_name}</div>
                    <div className="mt-1 text-sm text-muted-foreground">
                      {request.contact_name} - {request.contact_email}
                      {request.phone ? ` - ${request.phone}` : ""}
                    </div>
                  </div>
                  <Badge>{request.status}</Badge>
                </div>
                <div className="mt-3 grid gap-2 md:grid-cols-4">
                  <InfoRow label="Type" value={request.organization_type ?? "Not set"} />
                  <InfoRow label="Role" value={request.role_title ?? "Not set"} />
                  <InfoRow label="Students" value={request.student_count ?? "Not set"} />
                  <InfoRow
                    label="Created"
                    value={new Date(request.created_at).toLocaleDateString()}
                  />
                </div>
                <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
                  {request.message}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {["new", "contacted", "qualified", "closed"].map((item) => (
                    <Button
                      key={item}
                      size="sm"
                      variant={request.status === item ? "default" : "outline"}
                      onClick={() => void changeStatus(request, item)}
                    >
                      {item}
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No enterprise requests"
            body="Contact-sales form submissions will appear here for admin users."
          />
        )}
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
  const [academicLevel, setAcademicLevel] = useState<AcademicLevel>(
    profile?.academic_level ?? academicLevelFromGrade(profile?.grade_level ?? null),
  );
  const [school, setSchool] = useState(profile?.school_name ?? "");
  const [timezone, setTimezone] = useState(profile?.timezone ?? "UTC");
  const [settingsStatus, setSettingsStatus] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setName(profile?.full_name ?? "");
    setGrade(profile?.grade_level ? String(profile.grade_level) : "");
    setAcademicLevel(
      profile?.academic_level ?? academicLevelFromGrade(profile?.grade_level ?? null),
    );
    setSchool(profile?.school_name ?? "");
    setTimezone(profile?.timezone ?? "UTC");
  }, [
    profile?.academic_level,
    profile?.full_name,
    profile?.grade_level,
    profile?.school_name,
    profile?.timezone,
  ]);

  async function saveSettings() {
    setIsSaving(true);
    setSettingsStatus("");
    try {
      await updateProfile(props.session.user.id, {
        full_name: name.trim() || null,
        grade_level: grade ? Number(grade) : null,
        academic_level: academicLevel,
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
    <div className="mx-auto mt-4 max-w-6xl sm:mt-6">
      <Section title="Settings">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Email" value={props.session.user.email ?? ""} onChange={() => undefined} />
          <Field label="Full name" value={name} onChange={setName} />
          <Field label="Grade" type="number" value={grade} onChange={setGrade} />
          <Field label="School" value={school} onChange={setSchool} />
          <Field label="Timezone" value={timezone} onChange={setTimezone} />
          <InfoRow
            label="Plan"
            value={formatSubscriptionPlan(profile?.subscription_plan ?? "free")}
          />
        </div>
        <div className="mt-5">
          <Label>Academic level</Label>
          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {academicLevels.map((level) => (
              <button
                key={level.value}
                type="button"
                onClick={() => setAcademicLevel(level.value)}
                className={`rounded-lg border p-3 text-left transition hover:border-primary/50 hover:bg-primary/5 ${
                  academicLevel === level.value
                    ? "border-primary bg-primary/10"
                    : "border-border/60"
                }`}
              >
                <div className="font-medium">{level.label}</div>
                <p className="mt-1 text-sm text-muted-foreground">{level.note}</p>
              </button>
            ))}
          </div>
        </div>
        <Button className="mt-5" onClick={saveSettings} disabled={isSaving}>
          {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save profile
        </Button>
        {settingsStatus && <p className="mt-3 text-sm text-muted-foreground">{settingsStatus}</p>}
      </Section>
    </div>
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
  onGoogleSignIn: () => void;
  onPasswordChange: (value: string) => void;
  onPasswordReset: () => void;
}) {
  const [step, setStep] = useState(1);
  const [grade, setGrade] = useState("Grade 9 (age 14-15)");
  const [subjects, setSubjects] = useState(["Math", "Science", "English"]);
  const isStudentSignup = props.authMode === "sign-up" && props.role === "student";
  const isStudentPersonalizationStep = isStudentSignup && step === 2;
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
            <Sparkles className="mr-1.5 h-3 w-3" /> {APP_NAME}
          </Badge>
          <h1 className="font-display text-5xl font-semibold">From first grade to graduation</h1>
          <p className="mt-4 max-w-md text-lg text-muted-foreground">
            Homework help, quizzes, flashcards, writing support, study planning, university tools,
            and progress tracking in one connected learning workspace.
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
                        : props.role === "student"
                          ? "Personalise your learning"
                          : "Set up parent access"
                      : "Welcome back"}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {isStudentPersonalizationStep
                      ? "We'll tailor content to your level."
                      : props.authMode === "sign-up" && props.role === "parent"
                        ? "Parents can link student accounts after signup."
                        : `Use your ${APP_NAME} account to continue.`}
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

              {isStudentPersonalizationStep ? (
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
                  {props.authMode === "sign-in" && (
                    <button
                      type="button"
                      onClick={props.onPasswordReset}
                      disabled={props.isBusy}
                      className="text-left text-sm font-medium text-primary transition hover:text-primary/80 disabled:opacity-60"
                    >
                      Forgot password?
                    </button>
                  )}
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

              {(props.authMode === "sign-in" || step === 1) && (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="h-px flex-1 bg-border" />
                    <span className="text-xs uppercase tracking-wide text-muted-foreground">
                      or
                    </span>
                    <div className="h-px flex-1 bg-border" />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={props.onGoogleSignIn}
                    disabled={props.isBusy}
                  >
                    <GoogleIcon className="mr-2 h-5 w-5" />
                    Continue with Google
                  </Button>
                </div>
              )}

              <Button
                className="w-full"
                disabled={props.isBusy || !canContinue}
                onClick={() => {
                  if (isStudentSignup && step === 1) {
                    setStep(2);
                    return;
                  }
                  props.onAuth();
                }}
              >
                {props.isBusy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {props.authMode === "sign-in"
                  ? "Sign in"
                  : isStudentSignup && step === 1
                    ? "Create account"
                    : props.role === "parent"
                      ? "Create parent account"
                      : "Start learning"}
              </Button>
              {isStudentSignup && (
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

function GoogleIcon(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06L5.84 9.9C6.71 7.3 9.14 5.38 12 5.38z"
      />
    </svg>
  );
}

function PasswordRecoveryWorkspace(props: {
  isBusy: boolean;
  password: string;
  status: string;
  onPasswordChange: (value: string) => void;
  onUpdatePassword: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 py-12 text-foreground">
      <div className="w-full max-w-md rounded-lg border border-border/60 bg-card p-6 shadow-xl">
        <BrandLogo />
        <h1 className="mt-8 font-display text-3xl font-semibold">Set a new password</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Enter a new password for your {APP_NAME} account.
        </p>
        <div className="mt-6 space-y-4">
          <Field
            label="New password"
            type="password"
            value={props.password}
            onChange={props.onPasswordChange}
          />
          <Button
            className="w-full"
            onClick={props.onUpdatePassword}
            disabled={props.isBusy || props.password.length < 6}
          >
            {props.isBusy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Update password
          </Button>
          {props.status && <p className="text-sm text-muted-foreground">{props.status}</p>}
        </div>
      </div>
    </div>
  );
}

function ToolShell(props: {
  sidebar: React.ReactNode;
  children: React.ReactNode;
  fixedHeight?: boolean;
}) {
  return (
    <div
      className={`grid gap-6 xl:grid-cols-[280px_1fr] ${props.fixedHeight ? "h-[calc(100dvh-9rem)] min-h-0 overflow-hidden" : ""}`}
    >
      <aside className="min-h-0 overflow-hidden rounded-lg border border-border/60 bg-card p-4">
        {props.sidebar}
      </aside>
      <div className="min-h-0 min-w-0">{props.children}</div>
    </div>
  );
}

function Section(props: {
  title: string;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  return (
    <section className={`rounded-lg border border-border/60 bg-card p-5 ${props.className ?? ""}`}>
      <h2 className="mb-5 font-display text-2xl font-semibold">{props.title}</h2>
      <div className={props.contentClassName}>{props.children}</div>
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
      <p className="mb-4 text-sm text-muted-foreground">
        Rankings use XP earned this week. Your sidebar/profile XP is lifetime total XP.
      </p>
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
                <Badge variant="outline">{row.xp_this_week} XP this week</Badge>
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

function HistoryRow(props: { title: string; meta: string; selected?: boolean }) {
  return (
    <div
      className={`mb-2 rounded-lg border p-3 transition ${
        props.selected
          ? "border-primary bg-primary/10 shadow-[0_0_0_1px_var(--color-primary)]"
          : "border-border/60 bg-background/40"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="line-clamp-2 text-sm font-medium">{props.title}</div>
        {props.selected && (
          <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
            Open
          </span>
        )}
      </div>
      <div className="mt-1 text-xs text-muted-foreground">{props.meta}</div>
    </div>
  );
}

function HistoryList(props: {
  sessions: DashboardData["recentSessions"];
  empty: string;
  selectedSessionId?: string;
  onSelect?: (session: RecentSession) => void;
}) {
  if (!props.sessions.length) {
    return <EmptyState title="Nothing saved yet" body={props.empty} />;
  }

  return (
    <div className="space-y-2">
      {props.sessions.map((session) => (
        <button
          key={`${session.id}-${session.type}-${session.created_at}-${session.title ?? ""}`}
          type="button"
          onClick={() => props.onSelect?.(session)}
          className="block w-full cursor-pointer rounded-lg text-left transition hover:-translate-y-0.5 hover:bg-primary/5"
        >
          <HistoryRow
            selected={props.selectedSessionId === session.id}
            title={shortHistoryTitle(session)}
            meta={`${session.subject ? formatToolName(session.subject) : formatToolName(session.type)} - ${new Date(session.created_at).toLocaleDateString()} - +${session.xp_earned} XP`}
          />
        </button>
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
  const blocks = parseResponseBlocks(props.text);

  return (
    <div className="space-y-3 text-sm leading-relaxed">
      {blocks.map((block, index) => {
        if (block.type === "table") {
          return <MarkdownTable key={index} rows={block.rows} />;
        }

        const line = block.text;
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
              {formatReadableMathNotation(line.replaceAll("$$", ""))}
            </div>
          );
        }

        if (isFormulaLine(cleanLine)) {
          return (
            <div
              key={index}
              className="overflow-x-auto rounded-lg border border-primary/20 bg-primary/10 px-4 py-3 font-mono text-sm font-semibold text-primary"
            >
              {formatReadableMathNotation(cleanLine)}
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

type ResponseBlock = { type: "text"; text: string } | { type: "table"; rows: string[][] };

function parseResponseBlocks(text: string): ResponseBlock[] {
  const lines = text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const blocks: ResponseBlock[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const nextLine = lines[index + 1];

    if (isMarkdownTableRow(line) && nextLine && isMarkdownTableDivider(nextLine)) {
      const rows: string[][] = [parseMarkdownTableRow(line)];
      index += 2;

      while (index < lines.length && isMarkdownTableRow(lines[index])) {
        rows.push(parseMarkdownTableRow(lines[index]));
        index += 1;
      }

      blocks.push({ type: "table", rows });
      index -= 1;
      continue;
    }

    blocks.push({ type: "text", text: line });
  }

  return blocks;
}

function isMarkdownTableRow(line: string) {
  return line.startsWith("|") && line.endsWith("|") && line.split("|").length >= 4;
}

function isMarkdownTableDivider(line: string) {
  if (!isMarkdownTableRow(line)) return false;
  return parseMarkdownTableRow(line).every((cell) => /^:?-{3,}:?$/.test(cell));
}

function parseMarkdownTableRow(line: string) {
  return line
    .slice(1, -1)
    .split("|")
    .map((cell) => cell.trim());
}

function MarkdownTable(props: { rows: string[][] }) {
  const [headers, ...bodyRows] = props.rows;

  return (
    <div className="overflow-x-auto rounded-lg border border-border/60 bg-card/80">
      <table className="w-full min-w-[420px] border-collapse text-sm">
        <thead className="bg-secondary/80 text-foreground">
          <tr>
            {headers.map((header, index) => (
              <th
                key={`${header}-${index}`}
                className="border-b border-border/60 px-4 py-3 text-left font-semibold"
              >
                <InlineMarkdown text={header} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {bodyRows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-b border-border/40 last:border-0">
              {headers.map((_, cellIndex) => (
                <td key={cellIndex} className="px-4 py-3 align-top text-muted-foreground">
                  <InlineMarkdown text={row[cellIndex] ?? ""} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ThinkingBubble() {
  return (
    <div className="flex items-center gap-3 text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin text-primary" />
      <span>{AI_NAME} is thinking...</span>
      <span className="flex gap-1">
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.2s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.1s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary" />
      </span>
    </div>
  );
}

function InlineMarkdown(props: { text: string }) {
  const formattedText = formatReadableMathNotation(props.text);
  const parts = formattedText.split(/(\*\*[^*]+\*\*)/g);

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

function formatReadableMathNotation(value: string) {
  return value
    .replace(/\\(?:mathbf|text|mathrm|operatorname)\{([^{}]+)\}/g, "$1")
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "($1)/($2)")
    .replace(/\\sqrt\{([^{}]+)\}/g, "sqrt($1)")
    .replace(/\\log\b/g, "log")
    .replace(/\\ln\b/g, "ln")
    .replace(/\\exp\b/g, "exp")
    .replace(/\\sin\b/g, "sin")
    .replace(/\\cos\b/g, "cos")
    .replace(/\\tan\b/g, "tan")
    .replace(/\\(?:Rightarrow|Longrightarrow|rightarrow|to)\b/g, " so ")
    .replace(/\\(?:quad|qquad|,|;|:|!)/g, " ")
    .replace(/\\(?:left|right)\b/g, "")
    .replace(/\\times\b/g, " x ")
    .replace(/\\div\b/g, " / ")
    .replace(/\\cdot\b/g, " * ")
    .replace(/\\pm\b/g, "+/-")
    .replace(/\\leq\b/g, "<=")
    .replace(/\\geq\b/g, ">=")
    .replace(/\\neq\b/g, "!=")
    .replace(/\\approx\b/g, "about")
    .replace(/\^\{([^{}]+)\}/g, "^($1)")
    .replace(/_\{([^{}]+)\}/g, "_($1)")
    .replace(/\^\+/g, "+")
    .replace(/\^-/g, "-")
    .replace(/\[H\+\]/g, "[H+]")
    .replace(/([=+\-*/])\s+/g, "$1 ")
    .replace(/\s+([=+\-*/])/g, " $1")
    .replace(/\s+,/g, ",")
    .replace(/,\s+so\b/g, ", so")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function isFormulaLine(value: string) {
  const line = value.trim();
  if (line.length > 140) return false;
  return (
    /\\(?:log|times|frac|sqrt|mathbf|left|right|quad|cdot|leq|geq)/.test(line) ||
    /\b(?:pH|log|sin|cos|tan)\b.*=/.test(line) ||
    /\[[A-Za-z0-9^+-]+\]/.test(line) ||
    /\d+\s*\\times\s*10\^\{?-?\d+\}?/.test(line)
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

function NewChatButton(props: { className?: string; label?: string; onClick: () => void }) {
  return (
    <Button variant="outline" className={props.className} onClick={props.onClick}>
      <Plus className="mr-2 h-4 w-4" />
      {props.label ?? "New chat"}
    </Button>
  );
}

function FileUploadControl(props: {
  className?: string;
  label: string;
  selectedName?: string;
  status?: string;
  onFile: (file: File) => void;
}) {
  const inputId = useMemo(() => `file-upload-${Math.random().toString(36).slice(2)}`, []);

  return (
    <div className={props.className}>
      <Label htmlFor={inputId}>{props.label}</Label>
      <label
        htmlFor={inputId}
        className="mt-2 flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-border/70 bg-background/50 p-3 text-sm transition hover:border-primary/60 hover:bg-primary/5"
      >
        <Upload className="h-4 w-4 text-primary" />
        <span className="min-w-0 flex-1 truncate">
          {props.selectedName ?? "Choose PDF, TXT, Markdown, or notes file"}
        </span>
      </label>
      <input
        id={inputId}
        className="sr-only"
        type="file"
        accept=".pdf,.txt,.md,.markdown,text/plain,application/pdf"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) props.onFile(file);
          event.currentTarget.value = "";
        }}
      />
      {props.status && <p className="mt-2 text-xs text-muted-foreground">{props.status}</p>}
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

function selectHistoryMessages(messages: SessionMessage[]) {
  return messages.filter((message) => message.role === "user" || message.role === "assistant");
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

function academicLevelFromGrade(grade: number | null): AcademicLevel {
  if (!grade) return "high_school";
  if (grade <= 5) return "elementary_school";
  if (grade <= 8) return "middle_school";
  if (grade <= 13) return "high_school";
  return "college_university";
}

function formatAcademicLevel(level: AcademicLevel) {
  return academicLevels.find((item) => item.value === level)?.label ?? "High School";
}

function formatSubscriptionPlan(plan: SubscriptionPlan) {
  return subscriptionPlans.find((item) => item.id === plan)?.name ?? "Free";
}

function planFeatureDetails(planId: StudentBillingPlan) {
  const skippedRows = new Set(["Monthly price", "Annual price", "Number of accounts", "Best for"]);
  return pricingFeatureRows
    .filter((row) => !skippedRows.has(row.feature))
    .map((row) => `${row.feature}: ${row.values[planId]}`);
}

function buildRecommendations(
  dashboard: DashboardData | null,
  weekTotals: { xp: number; minutes: number; sessions: number; quizzes: number },
) {
  const tasksDue = (dashboard?.todayTasks ?? []).filter((task) => !task.completed).length;
  const cardsDue = dashboard?.cardsDueCount ?? 0;
  const recentSessions = dashboard?.recentSessions ?? [];
  const usedQuiz = recentSessions.some(
    (session) => viewForSessionType(session.type) === "quiz_generator",
  );

  if (tasksDue > 0) {
    return [
      {
        icon: CalendarDays,
        title: "Finish today's plan",
        body: `${tasksDue} study task${tasksDue === 1 ? "" : "s"} need attention today.`,
        view: "study_planner" as ViewId,
      },
      {
        icon: Sparkles,
        title: "Review flashcards",
        body: `${cardsDue} card${cardsDue === 1 ? "" : "s"} are due for memory practice.`,
        view: "flashcard_generator" as ViewId,
      },
      {
        icon: Brain,
        title: "Check understanding",
        body: "Generate a short quiz from your latest topic.",
        view: "quiz_generator" as ViewId,
      },
    ];
  }

  if (!usedQuiz || weekTotals.quizzes === 0) {
    return [
      {
        icon: Brain,
        title: "Create your first quiz",
        body: "Turn a topic or uploaded notes into an interactive quiz.",
        view: "quiz_generator" as ViewId,
      },
      {
        icon: BookOpen,
        title: "Ask homework help",
        body: "Start with one problem and get step-by-step guidance.",
        view: "homework_helper" as ViewId,
      },
      {
        icon: BarChart3,
        title: "Build analytics",
        body: "Complete more sessions to unlock stronger progress signals.",
        view: "analytics" as ViewId,
      },
    ];
  }

  return [
    {
      icon: FileText,
      title: "Improve writing",
      body: "Paste a draft for grammar, structure, and academic feedback.",
      view: "writing_assistant" as ViewId,
    },
    {
      icon: Sparkles,
      title: "Make flashcards",
      body: "Turn your latest notes into a review deck.",
      view: "flashcard_generator" as ViewId,
    },
    {
      icon: BarChart3,
      title: "Review progress",
      body: "Check your study time, engagement, and tool usage.",
      view: "analytics" as ViewId,
    },
  ];
}

async function extractStudyFileText(file: File) {
  if (file.size > 12 * 1024 * 1024) {
    throw new Error("File is too large. Please upload a file under 12MB.");
  }

  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
    const pdfjsLib = await import("pdfjs-dist");
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
    const data = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data }).promise;
    const pageTexts = await Promise.all(
      Array.from({ length: Math.min(pdf.numPages, 30) }, async (_, index) => {
        const page = await pdf.getPage(index + 1);
        const textContent = await page.getTextContent();
        return textContent.items
          .map((item) => ("str" in item ? item.str : ""))
          .filter(Boolean)
          .join(" ");
      }),
    );
    const text = pageTexts.join("\n\n").trim();
    if (!text) throw new Error("Could not extract readable text from this PDF.");
    return text;
  }

  const text = await file.text();
  if (!text.trim()) throw new Error("This file does not contain readable text.");
  return text;
}

function trimForPrompt(value: string, maxLength = 14000) {
  const normalized = value.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength)}\n\n[Source material trimmed for AI context.]`;
}

function toolHistory(dashboard: DashboardData | null, type: AiSessionType) {
  const acceptedTypes = new Set([type, dbTypeForTool(type)]);
  return (dashboard?.recentSessions ?? []).filter((session) => acceptedTypes.has(session.type));
}

function shortHistoryTitle(session: RecentSession) {
  const title = session.title || formatToolName(session.type);
  const cleaned = title
    .replace(/^([^:\n]{1,80}):\s*/, "$1")
    .replace(/\s*Provide university-level academic support.*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length <= 96) return cleaned;
  return `${cleaned.slice(0, 93)}...`;
}

function dbTypeForTool(type: AiSessionType) {
  if (type === "quiz_generator") return "quiz";
  if (type === "flashcard_generator") return "flashcard";
  return type;
}

function subjectForTool(type: AiSessionType, currentSubject: SubjectArea): SubjectArea {
  if (type === "writing_assistant") return "english";
  if (type === "math_solver") return "math";
  if (type === "oral_practice") return "language";
  return currentSubject;
}

function shouldContinueSession(type: AiSessionType) {
  return type === "homework_helper" || type === "science_explainer";
}

function viewForSessionType(type: string): ViewId {
  if (type === "quiz") return "quiz_generator";
  if (type === "flashcard") return "flashcard_generator";
  if (isToolView(type as ViewId)) return type as ViewId;
  return "dashboard";
}

function viewForHistorySession(session: RecentSession, messages: SessionMessage[] = []): ViewId {
  const messageMetadata = messages.find((message) => message.metadata)?.metadata ?? null;
  const metadata = session.metadata ?? messageMetadata;

  if (
    session.type === "university_tools" ||
    metadata?.university_tool === true ||
    (session.type === "writing_assistant" && typeof metadata?.document_type === "string")
  ) {
    return "university_tools";
  }

  return viewForSessionType(session.type);
}

function cleanHistoryPromptForView(view: ViewId, value: string) {
  if (view !== "university_tools") return value;

  const toolNames = universityToolOptions
    .map(([name]) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");

  return value
    .replace(new RegExp(`^(${toolNames}):\\s*`, "i"), "")
    .replace(
      /\s*Provide university-level academic support in clear markdown sections\. Do not return JSON\.?\s*$/i,
      "",
    )
    .trim();
}

function countWords(value: string) {
  return value.trim().split(/\s+/).filter(Boolean).length;
}

function parseJsonObject<T>(response: string): T | null {
  if (!response.trim()) return null;
  const cleaned = response
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) return null;

  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as T;
  } catch {
    return null;
  }
}

function parseWritingResponse(response: string): WritingAnalysis | null {
  const parsed = parseJsonObject<WritingAnalysis>(response);
  if (!parsed) return null;
  if (!parsed.improved_text && !parsed.feedback) return null;
  return parsed;
}

function parseFlashcardResponse(response: string): GeneratedFlashcardDeck | null {
  const parsed = parseJsonObject<Partial<GeneratedFlashcardDeck>>(response);
  if (!parsed?.deck_title || !Array.isArray(parsed.cards)) return null;
  const cards = parsed.cards.filter((card): card is GeneratedFlashcard =>
    Boolean(card?.front && card?.back),
  );
  if (!cards.length) return null;
  return { deck_title: parsed.deck_title, cards };
}

function parseStudyPlanResponse(response: string): GeneratedStudyPlan | null {
  const parsed = parseJsonObject<GeneratedStudyPlan>(response);
  if (!parsed) return null;
  if (!parsed.weekly_schedule && !parsed.tips?.length && !parsed.milestones?.length) return null;
  return parsed;
}

function parseMathResponse(response: string): GeneratedMathSolution | null {
  const parsed = parseJsonObject<GeneratedMathSolution>(response);
  if (!parsed) return null;
  if (!parsed.steps?.length && !parsed.final_answer && !parsed.explanation) return null;
  return parsed;
}

function formatMathNotation(value: string) {
  return value
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "($1)/($2)")
    .replace(/\\sqrt\{([^{}]+)\}/g, "√($1)")
    .replace(/\\(?:Rightarrow|Longrightarrow|rightarrow|to)\b/g, " so ")
    .replace(/\\(?:quad|qquad|,|;|:|!)/g, " ")
    .replace(/\\(?:left|right)\b/g, "")
    .replace(/\\times\b/g, "×")
    .replace(/\\div\b/g, "÷")
    .replace(/\\cdot\b/g, "·")
    .replace(/\\pm\b/g, "±")
    .replace(/\\leq\b/g, "≤")
    .replace(/\\geq\b/g, "≥")
    .replace(/\\neq\b/g, "≠")
    .replace(/\\approx\b/g, "≈")
    .replace(/\^2\b/g, "²")
    .replace(/\^3\b/g, "³")
    .replace(/\s+,/g, ",")
    .replace(/,\s+so\b/g, ", so")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function parseOralResponse(response: string): OralAnalysis | null {
  const parsed = parseJsonObject<OralAnalysis>(response);
  if (!parsed?.feedback && !parsed?.corrected_transcript && !parsed?.practice_sentences?.length) {
    return null;
  }
  return parsed;
}

function parseQuizResponse(response: string): GeneratedQuiz | null {
  const parsed = parseJsonObject<Partial<GeneratedQuiz>>(response);
  if (!parsed?.title || !Array.isArray(parsed.questions)) return null;
  const questions = parsed.questions.filter((question): question is QuizQuestion =>
    Boolean(question?.question_text && question?.correct_answer),
  );
  if (!questions.length) return null;
  return { title: parsed.title, questions };
}

function quizOptions(question: QuizQuestion): QuizOption[] {
  if (question.options?.length) {
    return question.options.map((option, index) => {
      if (typeof option === "string") {
        const label = String.fromCharCode(65 + index);
        return { label, text: option, value: label };
      }
      const label = option.label || String.fromCharCode(65 + index);
      return { label, text: option.text || label, value: label };
    });
  }

  if (question.question_type === "true_false") {
    return [
      { label: "A", text: "True", value: "True" },
      { label: "B", text: "False", value: "False" },
    ];
  }

  return [];
}

function normalizeQuizAnswer(answer?: string) {
  return (answer ?? "").trim();
}

function isCorrectQuizAnswer(question: QuizQuestion, answer?: string) {
  if (!answer) return false;
  const normalizedAnswer = normalizeQuizAnswer(answer).toLowerCase();
  const correct = normalizeQuizAnswer(question.correct_answer).toLowerCase();
  const correctOption = quizOptions(question).find(
    (option) =>
      option.value.toLowerCase() === correct || option.text.trim().toLowerCase() === correct,
  );
  return normalizedAnswer === correct || normalizedAnswer === correctOption?.value.toLowerCase();
}

function buildQuizAttemptAnswers(quiz: GeneratedQuiz, answers: Record<number, string>) {
  return {
    title: quiz.title,
    questions: quiz.questions.map((question, index) => {
      const selected = answers[index] ?? null;
      const selectedOption = quizOptions(question).find((option) => option.value === selected);
      const correctOption = quizOptions(question).find(
        (option) => option.value === normalizeQuizAnswer(question.correct_answer),
      );

      return {
        index,
        question_text: question.question_text,
        selected_answer: selected,
        selected_text: selectedOption?.text ?? null,
        correct_answer: question.correct_answer,
        correct_text: correctOption?.text ?? null,
        is_correct: isCorrectQuizAnswer(question, selected ?? undefined),
        explanation: question.explanation ?? null,
      };
    }),
  };
}

function formatSeconds(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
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
