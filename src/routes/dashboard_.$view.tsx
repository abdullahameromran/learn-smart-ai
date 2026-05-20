import { createFileRoute } from "@tanstack/react-router";

import { APP_NAME } from "@/components/brand";
import { DashboardPage } from "@/components/ai-workspace";

export const Route = createFileRoute("/dashboard_/$view")({
  component: DashboardViewPage,
  head: ({ params }) => ({
    meta: [
      { title: `${formatDashboardViewTitle(params.view)} - ${APP_NAME}` },
      {
        name: "description",
        content: `${APP_NAME} dashboard page for ${formatDashboardViewTitle(params.view).toLowerCase()}.`,
      },
    ],
  }),
});

function DashboardViewPage() {
  const { view } = Route.useParams();
  return <DashboardPage initialViewSlug={view} />;
}

function formatDashboardViewTitle(view: string) {
  return view
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
