import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Brain,
  CalendarCheck,
  Check,
  Flame,
  GraduationCap,
  LayoutDashboard,
  Lightbulb,
  Mic,
  PenLine,
  Play,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  Zap,
} from "lucide-react";

import heroImg from "@/assets/hero.jpg";
import { APP_NAME, BRAND_TAGLINE, QIP_EXPERT_URL, BrandLogo } from "@/components/brand";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: `${APP_NAME} - ${BRAND_TAGLINE}` },
      {
        name: "description",
        content: `${APP_NAME} is an AI-powered learning ecosystem for students from elementary school through university graduation.`,
      },
    ],
  }),
});

const stats = [
  { value: 1240, suffix: "+", label: "XP earned weekly" },
  { value: 92, suffix: "%", label: "students feel more confident" },
  { value: 8, suffix: "", label: "AI learning tools" },
];

const features = [
  {
    icon: BookOpen,
    title: "Homework helper",
    desc: "Guided answers that teach each step, not just the final result.",
  },
  {
    icon: Brain,
    title: "Quiz generator",
    desc: "Instant practice tests with scoring, attempts, and review.",
  },
  {
    icon: PenLine,
    title: "Writing coach",
    desc: "Grammar, clarity, structure, vocabulary, and improved drafts.",
  },
  {
    icon: Sparkles,
    title: "Flashcards",
    desc: "AI-made cards students can review, reveal, and remember.",
  },
  {
    icon: CalendarCheck,
    title: "Study planner",
    desc: "Weekly plans and real saved tasks that keep learning organized.",
  },
  {
    icon: Mic,
    title: "Oral coach",
    desc: "Record, replay, transcribe, and get speaking feedback.",
  },
];

const story = [
  {
    title: "Students feel stuck",
    body: "Homework piles up, quizzes feel random, and studying becomes guesswork.",
    icon: Flame,
  },
  {
    title: `${APP_NAME} turns confusion into a path`,
    body: "Every tool creates a next action: explain, quiz, revise, review, plan.",
    icon: Lightbulb,
  },
  {
    title: "Progress becomes visible",
    body: "XP, streaks, attempts, decks, tasks, and analytics all update from real data.",
    icon: BarChart3,
  },
];

function Landing() {
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [mouse, setMouse] = useState({ x: 50, y: 50 });

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => setIsSignedIn(Boolean(data.session)));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsSignedIn(Boolean(session));
    });

    return () => data.subscription.unsubscribe();
  }, []);

  function updateMouse(event: React.MouseEvent<HTMLElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    setMouse({
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    });
  }

  return (
    <div className="min-h-screen overflow-hidden bg-background text-foreground">
      <header className="fixed left-0 right-0 top-0 z-50 px-4 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between rounded-2xl border border-white/10 bg-background/70 px-4 py-3 shadow-2xl backdrop-blur-2xl">
          <Link to="/" className="group flex items-center gap-3">
            <BrandLogo markClassName="transition group-hover:scale-105" />
          </Link>
          <nav className="hidden items-center gap-7 text-sm text-muted-foreground lg:flex">
            {["Problem", "Solution", "Features", "Results"].map((item) => (
              <a
                key={item}
                href={`#${item.toLowerCase()}`}
                className="relative transition hover:text-foreground after:absolute after:-bottom-1 after:left-0 after:h-px after:w-0 after:bg-primary after:transition-all hover:after:w-full"
              >
                {item}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" className="hidden sm:inline-flex" asChild>
              <Link to="/dashboard">{isSignedIn ? "Dashboard" : "Sign in"}</Link>
            </Button>
            <Button className="group shadow-lg" asChild>
              <Link to="/dashboard">
                {isSignedIn ? "Open dashboard" : "Start free"}
                {isSignedIn ? (
                  <LayoutDashboard className="ml-2 h-4 w-4" />
                ) : (
                  <ArrowRight className="ml-2 h-4 w-4 transition group-hover:translate-x-1" />
                )}
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section
          className="learnly-hero relative flex min-h-screen items-end overflow-hidden px-6 pb-14 pt-32 lg:items-center lg:pb-0"
          onMouseMove={updateMouse}
          style={
            {
              "--mx": `${mouse.x}%`,
              "--my": `${mouse.y}%`,
              backgroundImage: `linear-gradient(90deg, oklch(0.11 0.04 265 / 0.94), oklch(0.12 0.04 265 / 0.72), oklch(0.12 0.04 265 / 0.28)), url(${heroImg})`,
            } as React.CSSProperties
          }
        >
          <ParticleField />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_var(--mx)_var(--my),oklch(0.78_0.16_215_/_0.22),transparent_24rem)]" />
          <FloatingBadge
            className="left-[8%] top-[22%]"
            icon={<Brain className="h-4 w-4" />}
            text="AI tutor online"
          />
          <FloatingBadge
            className="right-[10%] top-[34%]"
            icon={<Flame className="h-4 w-4" />}
            text="14-day streak"
          />
          <FloatingBadge
            className="bottom-[18%] right-[18%]"
            icon={<Trophy className="h-4 w-4" />}
            text="+320 XP this week"
          />

          <div className="relative z-10 mx-auto grid w-full max-w-7xl gap-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-end">
            <div className="max-w-4xl">
              <Badge className="learnly-reveal mb-6 border border-primary/30 bg-primary/15 px-4 py-2 text-primary hover:bg-primary/15">
                <Zap className="mr-2 h-4 w-4" />
                {BRAND_TAGLINE}
              </Badge>
              <h1 className="learnly-reveal text-balance text-5xl font-semibold leading-none text-white md:text-7xl lg:text-8xl">
                AI-powered learning for every stage.
              </h1>
              <p className="learnly-reveal mt-6 max-w-2xl text-lg leading-8 text-white/72 md:text-xl">
                {APP_NAME} supports elementary, middle school, high school, university,
                certification, and bootcamp learners with AI tools, progress tracking, and
                parent-ready visibility.
              </p>
              <div className="learnly-reveal mt-9 flex flex-wrap gap-4">
                <MagneticLink to="/dashboard" primary>
                  {isSignedIn ? "Enter your dashboard" : "Start learning free"}
                </MagneticLink>
                <a
                  href={QIP_EXPERT_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex h-12 items-center justify-center rounded-xl border border-white/15 bg-white/10 px-6 text-sm font-medium text-white backdrop-blur-xl transition hover:-translate-y-0.5 hover:bg-white/15"
                >
                  <Play className="mr-2 h-4 w-4" />
                  Explore QIP Expert
                </a>
              </div>
            </div>

            <div className="learnly-reveal rounded-3xl border border-white/15 bg-white/10 p-5 shadow-2xl backdrop-blur-2xl">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <div className="text-sm text-white/60">Live learner cockpit</div>
                  <div className="text-2xl font-semibold text-white">High school sprint</div>
                </div>
                <Badge className="bg-accent text-accent-foreground hover:bg-accent">Active</Badge>
              </div>
              <div className="grid gap-3">
                {[
                  ["Math solver", "Quadratics", "92%"],
                  ["Writing coach", "Essay clarity", "84%"],
                  ["Flashcards", "12 due today", "Ready"],
                ].map(([tool, label, value]) => (
                  <div
                    key={tool}
                    className="rounded-2xl border border-white/10 bg-black/20 p-4 transition hover:translate-x-1 hover:bg-black/30"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="font-medium text-white">{tool}</div>
                        <div className="mt-1 text-sm text-white/55">{label}</div>
                      </div>
                      <div className="text-sm font-semibold text-primary">{value}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-border/60 bg-card/30">
          <div className="mx-auto grid max-w-7xl gap-4 px-6 py-8 md:grid-cols-3">
            {stats.map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-border/60 bg-card/70 p-6">
                <div className="text-4xl font-semibold">
                  <CountUp end={stat.value} />
                  {stat.suffix}
                </div>
                <div className="mt-2 text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </section>

        <section id="problem" className="mx-auto max-w-7xl px-6 py-24">
          <SectionHeader
            eyebrow="The old way is broken"
            title="Students do not need more tabs. They need a learning command center."
            body={`Scattered tools create scattered habits. ${APP_NAME} makes every action flow into the next one.`}
          />
          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            {story.map((item) => (
              <TiltCard key={item.title}>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/15 text-primary">
                  <item.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-2xl font-semibold">{item.title}</h3>
                <p className="mt-3 leading-7 text-muted-foreground">{item.body}</p>
              </TiltCard>
            ))}
          </div>
        </section>

        <section id="solution" className="relative border-y border-border/60 bg-card/20 px-6 py-24">
          <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
            <div className="sticky top-28 self-start">
              <SectionHeader
                eyebrow="The solution"
                title="A living workspace that learns with the student."
                body="Every answer, quiz, attempt, flashcard, task, and XP point becomes part of the student's learning memory."
              />
              <Button className="mt-8" asChild>
                <Link to="/dashboard">
                  Open the app
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="space-y-5">
              {[
                ["Ask", "Type, paste, record, or generate from any topic."],
                ["Transform", "Turn an explanation into a quiz, deck, deeper lesson, or plan."],
                ["Remember", "Save history, attempts, cards, tasks, XP, and analytics."],
                ["Improve", "Study streaks and feedback loops make progress addictive."],
              ].map(([title, body], index) => (
                <div
                  key={title}
                  className="learnly-scroll-card rounded-3xl border border-border/60 bg-background/70 p-8 shadow-xl backdrop-blur-xl"
                  style={{ animationDelay: `${index * 90}ms` }}
                >
                  <div className="flex items-start gap-5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                      {index + 1}
                    </div>
                    <div>
                      <h3 className="text-2xl font-semibold">{title}</h3>
                      <p className="mt-2 text-muted-foreground">{body}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-7xl px-6 py-24">
          <SectionHeader
            eyebrow="Features"
            title="Eight AI powers, one premium student experience."
            body="Designed to feel calm, fast, and deeply capable, whether the student has five minutes or a full study night."
          />
          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <TiltCard key={feature.title}>
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-primary transition group-hover:scale-110">
                    <feature.icon className="h-5 w-5" />
                  </div>
                  <ArrowRight className="h-5 w-5 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-primary" />
                </div>
                <h3 className="mt-6 text-2xl font-semibold">{feature.title}</h3>
                <p className="mt-3 leading-7 text-muted-foreground">{feature.desc}</p>
              </TiltCard>
            ))}
          </div>
        </section>

        <section id="results" className="border-y border-border/60 bg-card/20 px-6 py-24">
          <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1fr_0.9fr] lg:items-center">
            <div>
              <SectionHeader
                eyebrow="Results"
                title="The dashboard becomes proof that effort is compounding."
                body="Students see what they did, where they improved, and what to do next."
              />
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {[
                  "Real saved history",
                  "Quiz attempts",
                  "XP and streaks",
                  "Parent-ready progress",
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-4"
                  >
                    <Check className="h-5 w-5 text-primary" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-3xl border border-border/60 bg-background p-6 shadow-2xl">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <div className="text-sm text-muted-foreground">Weekly lift</div>
                  <div className="text-3xl font-semibold">Ahmed's progress</div>
                </div>
                <GraduationCap className="h-8 w-8 text-primary" />
              </div>
              {[
                ["Quiz confidence", 86],
                ["Homework clarity", 92],
                ["Study consistency", 78],
                ["Writing quality", 84],
              ].map(([label, value]) => (
                <div key={label} className="mb-5">
                  <div className="mb-2 flex justify-between text-sm">
                    <span>{label}</span>
                    <span className="text-muted-foreground">{value}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 py-24 text-center">
          <div className="mb-5 flex justify-center gap-1">
            {Array.from({ length: 5 }).map((_, index) => (
              <Star key={index} className="h-5 w-5 fill-accent text-accent" />
            ))}
          </div>
          <blockquote className="text-balance text-3xl font-semibold leading-tight md:text-5xl">
            "It feels like one learning platform that grows with the student every year."
          </blockquote>
          <div className="mt-7 text-muted-foreground">Sara Ahmed, High School Learner</div>
        </section>

        <section className="px-6 pb-24">
          <div className="mx-auto max-w-7xl overflow-hidden rounded-[2rem] border border-border/60 bg-card p-10 text-center shadow-2xl md:p-16">
            <Badge className="mb-6 bg-primary/15 text-primary hover:bg-primary/15">
              <ShieldCheck className="mr-2 h-4 w-4" />
              Private, fast, student-first
            </Badge>
            <h2 className="text-balance text-4xl font-semibold md:text-6xl">
              Make studying feel like progress from the first click.
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">
              Start free, open the dashboard, and let {APP_NAME} turn every question into momentum.
            </p>
            <div className="mt-9">
              <MagneticLink to="/dashboard" primary>
                {isSignedIn ? "Open dashboard" : "Create your account"}
              </MagneticLink>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

function CountUp(props: { end: number }) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let frame = 0;
    const totalFrames = 55;
    const timer = window.setInterval(() => {
      frame += 1;
      setValue(Math.round((props.end * frame) / totalFrames));
      if (frame >= totalFrames) window.clearInterval(timer);
    }, 18);
    return () => window.clearInterval(timer);
  }, [props.end]);

  return <>{value.toLocaleString()}</>;
}

function ParticleField() {
  const particles = useMemo(
    () =>
      Array.from({ length: 28 }, (_, index) => ({
        left: `${(index * 37) % 100}%`,
        top: `${(index * 19) % 100}%`,
        delay: `${(index % 8) * 0.4}s`,
      })),
    [],
  );

  return (
    <div className="pointer-events-none absolute inset-0">
      {particles.map((particle, index) => (
        <span
          key={index}
          className="learnly-particle absolute h-1 w-1 rounded-full bg-white/55"
          style={particle}
        />
      ))}
    </div>
  );
}

function FloatingBadge(props: { className: string; icon: React.ReactNode; text: string }) {
  return (
    <div
      className={`learnly-float pointer-events-none absolute z-10 hidden items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm text-white shadow-2xl backdrop-blur-xl lg:flex ${props.className}`}
    >
      {props.icon}
      {props.text}
    </div>
  );
}

function SectionHeader(props: { eyebrow: string; title: string; body: string }) {
  return (
    <div className="max-w-3xl">
      <Badge variant="outline" className="mb-4 border-primary/30 bg-primary/10 text-primary">
        {props.eyebrow}
      </Badge>
      <h2 className="text-balance text-4xl font-semibold leading-tight md:text-6xl">
        {props.title}
      </h2>
      <p className="mt-5 text-lg leading-8 text-muted-foreground">{props.body}</p>
    </div>
  );
}

function MagneticLink(props: { to: string; children: React.ReactNode; primary?: boolean }) {
  return (
    <Button
      asChild
      className={`group h-12 rounded-xl px-7 text-base shadow-xl transition hover:-translate-y-0.5 ${
        props.primary ? "bg-primary text-primary-foreground hover:bg-primary/90" : ""
      }`}
    >
      <Link to={props.to}>
        {props.children}
        <ArrowRight className="ml-2 h-4 w-4 transition group-hover:translate-x-1" />
      </Link>
    </Button>
  );
}

function TiltCard(props: { children: React.ReactNode }) {
  return (
    <div className="group rounded-3xl border border-border/60 bg-card p-6 shadow-lg transition duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-2xl">
      {props.children}
    </div>
  );
}
