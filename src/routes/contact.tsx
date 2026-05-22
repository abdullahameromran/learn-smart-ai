import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Mail, MapPin, Phone } from "lucide-react";

import { APP_NAME, BrandLogo } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

export const Route = createFileRoute("/contact")({
  component: ContactPage,
  head: () => ({
    meta: [
      { title: `Contact Us - ${APP_NAME}` },
      {
        name: "description",
        content: "Contact QIP Expert for product, partnership, pricing, or business questions.",
      },
    ],
  }),
});

function ContactPage() {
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
              <Link to="/">Home</Link>
            </Button>
            <Button size="sm" className="rounded-full px-4" asChild>
              <Link to="/dashboard">Login</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-6xl px-4 py-14">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to landing page
        </Link>

        <section className="mt-8 grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <div>
            <div className="inline-flex rounded-full border bg-card px-4 py-2 text-sm font-semibold text-muted-foreground">
              Contact Us
            </div>
            <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Reach the QIP Expert team.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-muted-foreground sm:text-lg">
              Reach the QIP Expert team for product, partnership, pricing, or business questions.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" className="rounded-full" asChild>
                <a href="mailto:info@qipexpert.com">
                  <Mail className="h-4 w-4" />
                  Email QIP Expert
                </a>
              </Button>
              <Button variant="outline" size="lg" className="rounded-full" asChild>
                <a href="tel:+13476667575">
                  <Phone className="h-4 w-4" />
                  Call 347.666.7575
                </a>
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border bg-card p-6 shadow-xl">
            <div className="grid gap-4 sm:grid-cols-2">
              <ContactDetail label="Company" value="ASO International Group Inc" />
              <ContactDetail label="Product" value="QIP Expert" />
              <ContactDetail label="Phone" value="347.666.7575" href="tel:+13476667575" />
              <ContactDetail label="Fax" value="631.230.0920" />
              <ContactDetail
                label="Email"
                value="info@qipexpert.com"
                href="mailto:info@qipexpert.com"
              />
              <div className="rounded-2xl border bg-background/60 p-5 sm:col-span-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                  <MapPin className="h-4 w-4 text-primary" />
                  Address
                </div>
                <div className="mt-2 text-lg font-semibold">
                  161 Fort Evans Road NE, STE 325, Leesburg, VA 20176
                </div>
              </div>
            </div>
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

function ContactDetail(props: { label: string; value: string; href?: string }) {
  const content = (
    <>
      <div className="text-sm font-semibold text-muted-foreground">{props.label}</div>
      <div className="mt-2 text-lg font-semibold">{props.value}</div>
    </>
  );

  if (props.href) {
    return (
      <a
        href={props.href}
        className="rounded-2xl border bg-background/60 p-5 transition hover:border-primary/40 hover:shadow-lg"
      >
        {content}
      </a>
    );
  }

  return <div className="rounded-2xl border bg-background/60 p-5">{content}</div>;
}
