import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  BookOpen,
  Brain,
  PenLine,
  Calculator,
  Layers,
  CalendarCheck,
  Mic,
  Sparkles,
  ArrowRight,
  Trophy,
  Flame,
  ShieldCheck,
  Star,
} from "lucide-react";
import heroImg from "@/assets/hero.jpg";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "Lumen - AI Tutor for Ambitious Students" },
      {
        name: "description",
        content:
          "Lumen is the AI study companion built for ambitious students. Homework help, smart quizzes, writing feedback, flashcards and study plans.",
      },
    ],
  }),
});

const features = [
  {
    icon: BookOpen,
    title: "Homework Helper",
    desc: "Step-by-step explanations that teach, not just answer.",
    xp: 15,
  },
  {
    icon: Brain,
    title: "Smart Quizzes",
    desc: "Auto-generated quizzes calibrated to your grade and goals.",
    xp: 20,
  },
  {
    icon: PenLine,
    title: "Writing Coach",
    desc: "Real-time feedback on grammar, structure and clarity.",
    xp: 15,
  },
  {
    icon: Calculator,
    title: "Math Solver",
    desc: "Detailed worked solutions across algebra, geometry, calculus.",
    xp: 15,
  },
  {
    icon: Layers,
    title: "Flashcards (SM-2)",
    desc: "Spaced repetition that locks knowledge into long-term memory.",
    xp: 10,
  },
  {
    icon: CalendarCheck,
    title: "Study Planner",
    desc: "AI-built schedules that adapt to your week and exams.",
    xp: 10,
  },
  {
    icon: Mic,
    title: "Oral Practice",
    desc: "Speak, get feedback on fluency, pronunciation and confidence.",
    xp: 25,
  },
  {
    icon: Sparkles,
    title: "Science Explainer",
    desc: "Complex concepts broken down into intuitive analogies.",
    xp: 15,
  },
];

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Nav */}
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-xl"
              style={{ background: "var(--gradient-primary)" }}
            >
              <Sparkles className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display text-xl font-semibold">Lumen</span>
          </Link>
          <nav className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
            <a href="#features" className="transition hover:text-foreground">
              Features
            </a>
            <a href="#how" className="transition hover:text-foreground">
              How it works
            </a>
            <a href="#pricing" className="transition hover:text-foreground">
              Pricing
            </a>
            <a href="#parents" className="transition hover:text-foreground">
              For parents
            </a>
            <Link to="/dashboard" className="transition hover:text-foreground">
              Try it
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Button variant="ghost" size="sm" className="hidden sm:inline-flex" asChild>
              <Link to="/dashboard">Sign in</Link>
            </Button>
            <Button
              size="sm"
              className="bg-primary text-primary-foreground hover:bg-primary/90"
              asChild
            >
              <Link to="/dashboard">Start free</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden" style={{ background: "var(--gradient-hero)" }}>
        <div className="mx-auto grid max-w-7xl gap-12 px-6 py-24 lg:grid-cols-2 lg:py-32">
          <div className="flex flex-col justify-center">
            <Badge
              variant="outline"
              className="mb-6 w-fit border-primary/30 bg-primary/10 text-primary"
            >
              <Star className="mr-1.5 h-3 w-3 fill-primary" /> Built for ambitious students
            </Badge>
            <h1 className="font-display text-5xl font-semibold leading-[1.05] tracking-tight md:text-7xl">
              Your personal{" "}
              <span
                className="bg-clip-text text-transparent"
                style={{ backgroundImage: "var(--gradient-primary)" }}
              >
                AI tutor
              </span>
              ,<br /> available at 2 AM.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted-foreground md:text-xl">
              Lumen helps you understand homework, ace quizzes, write better essays and build study
              habits that actually stick - all in one beautifully simple workspace.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Button
                size="lg"
                className="h-12 bg-primary px-8 text-base text-primary-foreground hover:bg-primary/90"
                style={{ boxShadow: "var(--shadow-glow)" }}
                asChild
              >
                <Link to="/dashboard">
                  Start learning free
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-12 border-border bg-card/50 px-8 text-base hover:bg-card"
                asChild
              >
                <a href="#features">Explore tools</a>
              </Button>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" /> Parent-approved
              </div>
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-accent" /> 50k+ students
              </div>
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-accent" /> 4.9 average rating
              </div>
            </div>
          </div>

          <div className="relative">
            <div
              className="absolute inset-0 -z-10 rounded-3xl blur-3xl"
              style={{ background: "var(--gradient-primary)", opacity: 0.25 }}
            />
            <div
              className="overflow-hidden rounded-3xl border border-border/60 bg-card/40 backdrop-blur"
              style={{ boxShadow: "var(--shadow-elegant)" }}
            >
              <img
                src={heroImg}
                alt="Lumen AI tutor visualization"
                width={1536}
                height={1024}
                className="w-full"
              />
            </div>
            {/* Floating stat cards */}
            <div className="absolute -bottom-6 -left-6 hidden rounded-2xl border border-border/60 bg-card p-4 shadow-xl md:block">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15">
                  <Flame className="h-5 w-5 text-accent" />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Streak</div>
                  <div className="font-display text-lg font-semibold">28 days</div>
                </div>
              </div>
            </div>
            <div className="absolute -right-4 top-8 hidden rounded-2xl border border-border/60 bg-card p-4 shadow-xl md:block">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15">
                  <Trophy className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">XP earned</div>
                  <div className="font-display text-lg font-semibold">+1,240</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Logos / proof */}
      <section className="border-y border-border/50 bg-card/30">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-12 gap-y-4 px-6 py-8 text-sm uppercase tracking-[0.2em] text-muted-foreground">
          <span>Trusted by students at</span>
          <span className="font-display text-base text-foreground/80">Stanford</span>
          <span className="font-display text-base text-foreground/80">MIT</span>
          <span className="font-display text-base text-foreground/80">Oxford</span>
          <span className="font-display text-base text-foreground/80">ETH Zurich</span>
          <span className="font-display text-base text-foreground/80">NUS</span>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl px-6 py-24">
        <div className="mb-16 max-w-3xl">
          <Badge variant="outline" className="mb-4 border-accent/30 bg-accent/10 text-accent">
            Everything you need
          </Badge>
          <h2 className="font-display text-4xl font-semibold leading-tight md:text-5xl">
            One tutor. <span className="text-muted-foreground">Eight superpowers.</span>
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            From the first homework question to your final exam - Lumen meets you wherever the work
            is.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div
              key={f.title}
              className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card p-6 transition hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"
            >
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition group-hover:scale-110">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
              <div className="mt-5 flex items-center justify-between border-t border-border/50 pt-4 text-xs">
                <span className="text-muted-foreground">Earn XP</span>
                <span className="font-medium text-accent">+{f.xp} XP</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="border-t border-border/50 bg-card/20">
        <div className="mx-auto max-w-7xl px-6 py-24">
          <div className="mb-16 text-center">
            <h2 className="font-display text-4xl font-semibold md:text-5xl">
              Mastery in three steps
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
              Designed with learning scientists. Loved by students who used to dread studying.
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                n: "01",
                t: "Ask anything",
                d: "Snap a photo, paste a question, or speak it aloud. Lumen understands context across every subject.",
              },
              {
                n: "02",
                t: "Learn the way",
                d: "Get walkthroughs, generate flashcards, or run a quiz. You choose how deep to go.",
              },
              {
                n: "03",
                t: "Build the habit",
                d: "Daily streaks, XP and a smart planner turn study into momentum, not pressure.",
              },
            ].map((s) => (
              <div key={s.n} className="rounded-2xl border border-border/60 bg-card p-8">
                <div className="font-display text-5xl font-semibold text-primary/40">{s.n}</div>
                <h3 className="mt-4 font-display text-2xl font-semibold">{s.t}</h3>
                <p className="mt-3 text-muted-foreground">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonial */}
      <section className="mx-auto max-w-5xl px-6 py-24 text-center">
        <div className="mb-6 flex justify-center gap-1">
          {[...Array(5)].map((_, i) => (
            <Star key={i} className="h-5 w-5 fill-accent text-accent" />
          ))}
        </div>
        <blockquote className="font-display text-3xl font-medium leading-snug md:text-4xl">
          "I went from scraping by in chemistry to topping my class. Lumen doesn't just hand me
          answers - it makes me <em className="text-primary not-italic">understand</em>."
        </blockquote>
        <div className="mt-8 text-sm text-muted-foreground">
          <div className="font-medium text-foreground">Maya Chen</div>
          <div>Grade 11 / Singapore</div>
        </div>
      </section>

      {/* Parents */}
      <section id="parents" className="border-t border-border/50">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 py-24 lg:grid-cols-2 lg:items-center">
          <div>
            <Badge variant="outline" className="mb-4 border-primary/30 bg-primary/10 text-primary">
              For parents
            </Badge>
            <h2 className="font-display text-4xl font-semibold md:text-5xl">
              Visibility without the nagging.
            </h2>
            <p className="mt-5 text-lg text-muted-foreground">
              Weekly progress reports, smart alerts when your child is stuck, and zero guilt-trips.
              Lumen keeps you informed and them in flow.
            </p>
            <ul className="mt-8 space-y-4">
              {[
                "Private by design - your child's data stays theirs",
                "Smart alerts only when it matters",
                "Track XP, streaks and subject mastery",
              ].map((i) => (
                <li key={i} className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" />
                  <span>{i}</span>
                </li>
              ))}
            </ul>
          </div>
          <div
            className="rounded-3xl border border-border/60 bg-card p-8"
            style={{ boxShadow: "var(--shadow-elegant)" }}
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">
                  This week
                </div>
                <div className="font-display text-2xl font-semibold">Maya's progress</div>
              </div>
              <Badge className="bg-accent/15 text-accent hover:bg-accent/15">On track</Badge>
            </div>
            <div className="space-y-5">
              {[
                { s: "Mathematics", v: 86 },
                { s: "Chemistry", v: 72 },
                { s: "Literature", v: 91 },
                { s: "History", v: 64 },
              ].map((row) => (
                <div key={row.s}>
                  <div className="mb-2 flex justify-between text-sm">
                    <span>{row.s}</span>
                    <span className="text-muted-foreground">{row.v}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${row.v}%`, background: "var(--gradient-primary)" }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="border-t border-border/50 bg-card/20">
        <div className="mx-auto max-w-7xl px-6 py-24">
          <div className="mb-16 text-center">
            <h2 className="font-display text-4xl font-semibold md:text-5xl">
              Simple, student-friendly pricing
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Start free. Upgrade when you're ready.
            </p>
          </div>
          <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-3">
            {[
              {
                name: "Free",
                price: "$0",
                desc: "Try every tool, forever.",
                features: [
                  "20 AI sessions / month",
                  "Flashcards & planner",
                  "Basic progress tracking",
                ],
                cta: "Get started",
              },
              {
                name: "Scholar",
                price: "$12",
                desc: "For serious students.",
                features: [
                  "Unlimited AI sessions",
                  "Oral practice & writing coach",
                  "Advanced analytics",
                  "Priority response",
                ],
                cta: "Start 14-day trial",
                featured: true,
              },
              {
                name: "Family",
                price: "$24",
                desc: "Up to 4 learners.",
                features: [
                  "Everything in Scholar",
                  "Parent dashboard",
                  "Weekly reports",
                  "Shared planner",
                ],
                cta: "Choose Family",
              },
            ].map((p) => (
              <div
                key={p.name}
                className={`relative rounded-2xl border p-8 ${
                  p.featured ? "border-primary/50 bg-card" : "border-border/60 bg-card/60"
                }`}
                style={p.featured ? { boxShadow: "var(--shadow-glow)" } : {}}
              >
                {p.featured && (
                  <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground hover:bg-primary">
                    Most popular
                  </Badge>
                )}
                <div className="font-display text-xl font-semibold">{p.name}</div>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="font-display text-5xl font-semibold">{p.price}</span>
                  <span className="text-muted-foreground">/mo</span>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{p.desc}</p>
                <ul className="mt-6 space-y-3 text-sm">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <span className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-primary" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Button
                  className={`mt-8 w-full ${
                    p.featured
                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                      : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                  }`}
                >
                  {p.cta}
                </Button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-6 py-24">
        <div
          className="relative overflow-hidden rounded-3xl border border-border/60 p-12 text-center md:p-20"
          style={{ background: "var(--gradient-hero)" }}
        >
          <h2 className="font-display text-4xl font-semibold md:text-6xl">
            Ready to learn smarter?
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground">
            Join thousands of students who study less and remember more with Lumen.
          </p>
          <Button
            size="lg"
            className="mt-10 h-12 bg-primary px-10 text-base text-primary-foreground hover:bg-primary/90"
            style={{ boxShadow: "var(--shadow-glow)" }}
            asChild
          >
            <Link to="/dashboard">
              Create your free account
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/50 bg-card/30">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-10 text-sm text-muted-foreground md:flex-row">
          <div className="flex items-center gap-2">
            <div
              className="flex h-7 w-7 items-center justify-center rounded-lg"
              style={{ background: "var(--gradient-primary)" }}
            >
              <Sparkles className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-display text-base text-foreground">Lumen</span>
          </div>
          <div>(c) 2026 Lumen Learning. Made with care for curious minds.</div>
          <div className="flex gap-6">
            <a href="#" className="hover:text-foreground">
              Privacy
            </a>
            <a href="#" className="hover:text-foreground">
              Terms
            </a>
            <a href="#" className="hover:text-foreground">
              Contact
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
