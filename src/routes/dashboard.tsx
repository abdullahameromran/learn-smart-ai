import { createFileRoute } from "@tanstack/react-router";

import { DashboardPage } from "@/components/ai-workspace";

export const Route = createFileRoute("/dashboard")({
  component: DashboardPage,
  head: () => ({
    meta: [
      { title: "Dashboard - Lumen" },
      {
        name: "description",
        content:
          "Your Lumen learning dashboard with AI tools, progress, history, plans, and limits.",
      },
    ],
  }),
});
