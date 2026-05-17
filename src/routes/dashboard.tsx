import { createFileRoute } from "@tanstack/react-router";

import { APP_NAME } from "@/components/brand";
import { DashboardPage } from "@/components/ai-workspace";

export const Route = createFileRoute("/dashboard")({
  component: DashboardPage,
  head: () => ({
    meta: [
      { title: `Dashboard - ${APP_NAME}` },
      {
        name: "description",
        content: `Your ${APP_NAME} learning dashboard with AI tools, progress, history, plans, and limits.`,
      },
    ],
  }),
});
