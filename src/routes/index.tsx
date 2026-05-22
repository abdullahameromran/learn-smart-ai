import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Brain,
  CalendarCheck,
  CheckCircle2,
  FileText,
  GraduationCap,
  History,
  Layers,
  Lightbulb,
  Mail,
  Mic,
  PenLine,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Trophy,
  Zap,
} from "lucide-react";

import { APP_NAME, BRAND_TAGLINE, BrandLogo } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: `${APP_NAME} - ${BRAND_TAGLINE}` },
      {
        name: "description",
        content: `${APP_NAME} is an AI-powered learning platform for students from elementary school through university graduation.`,
      },
    ],
  }),
});

const tools = [
  {
    name: "Homework Helper",
    description: "Step-by-step help for questions and assignments.",
    icon: BookOpen,
  },
  {
    name: "Quiz Generator",
    description: "Create practice quizzes from topics, notes, or files.",
    icon: Brain,
  },
  {
    name: "Writing Assistant",
    description: "Improve grammar, structure, essays, and clarity.",
    icon: PenLine,
  },
  {
    name: "Math Solver",
    description: "Solve problems with clear working and explanations.",
    icon: Target,
  },
  {
    name: "Flashcards",
    description: "Turn study notes into review cards.",
    icon: Layers,
  },
  {
    name: "Study Planner",
    description: "Plan weekly study time and exam preparation.",
    icon: CalendarCheck,
  },
  {
    name: "Saved History",
    description: "Keep generated study work organized and searchable.",
    icon: History,
  },
  {
    name: "Analytics",
    description: "See progress, weak areas, and study activity.",
    icon: BarChart3,
  },
  {
    name: "University Tools",
    description: "Support for papers, citations, exams, and summaries.",
    icon: GraduationCap,
  },
  {
    name: "Parent Dashboard",
    description: "Follow linked student progress from one place.",
    icon: ShieldCheck,
  },
  {
    name: "Oral Practice",
    description: "Presentation and speaking feedback for future releases.",
    icon: Mic,
  },
];

const benefits = [
  {
    title: "Fast AI Help",
    description: "Students move from question to answer without extra clutter.",
    icon: Zap,
  },
  {
    title: "Every Level",
    description: "AI responses adapt from elementary school to university depth.",
    icon: Star,
  },
  {
    title: "Work is Saved",
    description: "History, progress, XP, and tasks stay connected to the account.",
    icon: ShieldCheck,
  },
];

const plans = [
  {
    name: "Free",
    tagline: "Try the platform",
    monthly: "$0",
    yearly: "$0",
    period: "forever",
    icon: Sparkles,
    features: ["Limited daily AI usage", "Basic dashboard", "Saved history", "Multi-device access"],
  },
  {
    name: "Pro Student",
    tagline: "For individual learners",
    monthly: "$9.99",
    yearly: "$79",
    period: "per year",
    icon: BookOpen,
    popular: true,
    features: [
      "Unlimited core AI tools",
      "Full saved history",
      "Study streaks and achievements",
      "Upload notes to quiz and flashcards",
    ],
  },
  {
    name: "Premium AI Coach",
    tagline: "For serious study and exams",
    monthly: "$19.99",
    yearly: "$149",
    period: "per year",
    icon: Trophy,
    features: [
      "Advanced AI coaching",
      "Priority AI responses",
      "Advanced analytics",
      "Weekly progress reports",
    ],
  },
];

function Landing() {
  const [annual, setAnnual] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 h-16 border-b bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto flex h-full max-w-6xl items-center justify-between px-4">
          <Link to="/" className="flex items-center">
            <BrandLogo markClassName="h-10 max-w-[150px]" />
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" size="sm" asChild>
              <Link to="/contact">Contact</Link>
            </Button>
            <Button variant="ghost" size="sm" className="hidden sm:inline-flex" asChild>
              <Link to="/dashboard">Login</Link>
            </Button>
            <Button size="sm" className="rounded-full px-4 shadow-lg shadow-primary/20" asChild>
              <Link to="/dashboard">
                Signup
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="container mx-auto max-w-6xl px-4 py-14 lg:py-22">
          <div className="mx-auto max-w-3xl text-center">
            <div className="learnly-reveal mx-auto mb-5 inline-flex items-center rounded-full border bg-card px-4 py-2 text-sm font-semibold text-muted-foreground">
              <Sparkles className="mr-2 h-4 w-4 text-primary" />
              {BRAND_TAGLINE}
            </div>
            <h1 className="learnly-reveal text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              AI-powered learning for every stage of school.
            </h1>
            <p className="learnly-reveal mx-auto mt-5 max-w-2xl text-base leading-8 text-muted-foreground sm:text-lg">
              {APP_NAME} gives students simple AI tools for homework, quizzes, writing, math,
              flashcards, study planning, and progress tracking. It supports learners from first
              grade through university with level-aware explanations.
            </p>

            <div className="learnly-reveal mx-auto mt-8 flex max-w-xl flex-col gap-3 sm:flex-row sm:justify-center">
              <Button
                size="lg"
                className="h-12 rounded-full px-6 text-base shadow-xl shadow-primary/20"
                asChild
              >
                <Link to="/dashboard">
                  Create Free Account
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="h-12 rounded-full px-6 text-base"
                asChild
              >
                <Link to="/dashboard">Try Free</Link>
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="h-12 rounded-full px-6 text-base"
                asChild
              >
                <Link to="/dashboard">Login</Link>
              </Button>
            </div>

            <div className="learnly-reveal mt-7 flex flex-col items-center justify-center gap-3 text-sm text-muted-foreground sm:flex-row">
              <TrustItem label="No credit card" />
              <TrustItem label="Instant access" />
              <TrustItem label="Save your work" />
            </div>
          </div>
        </section>

        <section className="container mx-auto max-w-6xl px-4 py-14">
          <h2 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">
            Powerful tools, one platform
          </h2>
          <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tools.map((tool) => (
              <ToolCard key={tool.name} tool={tool} />
            ))}
          </div>
        </section>

        <section className="border-y bg-muted/40 py-14">
          <div className="container mx-auto grid max-w-6xl gap-5 px-4 md:grid-cols-3">
            {benefits.map((benefit) => (
              <div key={benefit.title} className="text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-primary shadow-sm">
                  <benefit.icon className="h-5 w-5 stroke-[2.4]" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-lg font-semibold">{benefit.title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-muted-foreground">
                  {benefit.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-muted/30 py-14">
          <div className="container mx-auto max-w-6xl px-4">
            <div className="mx-auto max-w-3xl text-center">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Subscription plans</h2>
              <p className="mt-4 text-base text-muted-foreground sm:text-lg">
                Choose the QIP Study plan that fits the learner.
              </p>
              <p className="mt-2 text-base text-muted-foreground sm:text-lg">
                Annual billing gives better value for committed students and families.
              </p>
            </div>

            <div className="mt-7 flex justify-center">
              <button
                type="button"
                onClick={() => setAnnual((value) => !value)}
                className="flex items-center gap-3 rounded-2xl border bg-card px-4 py-3 shadow-sm"
                aria-pressed={annual}
              >
                <span
                  className={!annual ? "font-semibold text-foreground" : "text-muted-foreground"}
                >
                  Monthly
                </span>
                <span className="relative h-6 w-11 rounded-full bg-muted">
                  <span
                    className={`absolute top-1 h-4 w-4 rounded-full bg-primary transition ${
                      annual ? "left-6" : "left-1"
                    }`}
                  />
                </span>
                <span
                  className={annual ? "font-semibold text-foreground" : "text-muted-foreground"}
                >
                  Yearly
                </span>
              </button>
            </div>

            <div className="mt-9 grid gap-5 lg:grid-cols-3">
              {plans.map((plan) => (
                <PlanCard key={plan.name} plan={plan} annual={annual} />
              ))}
            </div>

            <div className="mx-auto mt-6 max-w-md rounded-2xl border border-dashed bg-card/70 p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-primary">
                <Mail className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold">Enterprise for Schools</h3>
              <p className="mt-2 text-3xl font-bold">Custom Pricing</p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                School, university, tutoring center, academy, and institution licensing.
              </p>
              <Button variant="outline" className="mt-5 w-full rounded-full" asChild>
                <Link to="/contact">Contact Us</Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="container mx-auto max-w-6xl px-4 py-14">
          <div className="rounded-xl bg-gradient-to-br from-blue-600 to-blue-800 p-8 text-center text-white shadow-2xl md:p-12">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Ready to make studying simpler?
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-blue-100">
              Start with one question, one quiz, or one study plan. QIP Study keeps the work
              organized as the learner grows.
            </p>
            <Button
              className="mt-6 rounded-full bg-white px-6 text-blue-700 hover:bg-blue-50"
              size="lg"
              asChild
            >
              <Link to="/dashboard">
                Get Started Free
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        <Link to="/contact" className="font-medium text-foreground hover:text-primary">
          Contact Us
        </Link>
        <div className="mt-2">Copyright 2026 {APP_NAME}. All rights reserved.</div>
      </footer>
    </div>
  );
}

function TrustItem(props: { label: string }) {
  return (
    <div className="flex items-center gap-2">
      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
      <span>{props.label}</span>
    </div>
  );
}

function ToolCard(props: { tool: (typeof tools)[number] }) {
  const Icon = props.tool.icon;

  return (
    <div className="group rounded-2xl border bg-card p-5 transition duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-primary shadow-sm transition group-hover:scale-105 group-hover:bg-primary/10">
        <Icon className="h-5 w-5 stroke-[2.4]" aria-hidden="true" />
      </div>
      <h3 className="mt-5 text-lg font-semibold">{props.tool.name}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{props.tool.description}</p>
    </div>
  );
}

function PlanCard(props: { plan: (typeof plans)[number]; annual: boolean }) {
  const Icon = props.plan.icon;
  const price = props.annual ? props.plan.yearly : props.plan.monthly;
  const period =
    props.plan.monthly === "$0" ? props.plan.period : props.annual ? "per year" : "per month";

  return (
    <div
      className={`relative rounded-2xl border bg-card p-6 shadow-sm ${
        props.plan.popular ? "border-primary ring-2 ring-primary/40" : ""
      }`}
    >
      {props.plan.popular ? (
        <div className="absolute right-5 top-5 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
          MOST POPULAR
        </div>
      ) : null}
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-primary">
        <Icon className="h-5 w-5 stroke-[2.4]" aria-hidden="true" />
      </div>
      <h3 className="mt-5 text-lg font-semibold">{props.plan.name}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{props.plan.tagline}</p>
      <div className="mt-5 flex items-end gap-2">
        <span className="text-3xl font-bold">{price}</span>
        <span className="pb-1 text-sm text-muted-foreground">{period}</span>
      </div>
      <div className="mt-6 space-y-3">
        {props.plan.features.map((feature) => (
          <div key={feature} className="flex items-start gap-2 text-sm">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
            <span>{feature}</span>
          </div>
        ))}
      </div>
      <Button
        className="mt-6 w-full rounded-full"
        variant={props.plan.popular ? "default" : "outline"}
        asChild
      >
        <Link to="/dashboard/pricing">Get Started</Link>
      </Button>
    </div>
  );
}
