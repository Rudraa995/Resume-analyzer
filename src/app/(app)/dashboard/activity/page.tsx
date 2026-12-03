import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/lib/auth";
import {
  getActivityFeed,
  type ActivityType,
  type DashboardActivity,
} from "@/lib/dashboard-queries";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "cn";

export const metadata = {
  title: "All activity",
};

const FILTERS: Array<{ key: string; label: string; type?: ActivityType }> = [
  { key: "all", label: "All" },
  { key: "analysis", label: "Analyses", type: "Analysis" },
  { key: "ats", label: "ATS checks", type: "ATS Check" },
  { key: "match", label: "JD matches", type: "JD Match" },
  { key: "builder", label: "Builder", type: "Resume Builder" },
];

function countBy(activities: DashboardActivity[], type?: ActivityType) {
  return type
    ? activities.filter((activity) => activity.type === type).length
    : activities.length;
}

export default async function ActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  const { type: requested } = await searchParams;
  const active = FILTERS.find((filter) => filter.key === requested) ?? FILTERS[0];

  const allActivities = await getActivityFeed(session.user.id);
  const activities = active.type
    ? allActivities.filter((activity) => activity.type === active.type)
    : allActivities;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href="/dashboard"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            <ArrowLeft className="size-4" />
            Dashboard
          </Link>
          <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">
            All activity
          </h1>
          <p className="text-sm text-muted-foreground">
            Every analysis, ATS check, JD match and builder resume you have
            created.
          </p>
        </div>
        <span className="text-sm text-muted-foreground">
          {activities.length} of {allActivities.length} items
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((filter) => {
          const isActive = filter.key === active.key;
          const href =
            filter.key === "all"
              ? "/dashboard/activity"
              : `/dashboard/activity?type=${filter.key}`;
          return (
            <Link
              key={filter.key}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                buttonVariants({
                  variant: isActive ? "secondary" : "outline",
                  size: "sm",
                }),
                "gap-1.5"
              )}
            >
              {filter.label}
              <span className="text-xs tabular-nums text-muted-foreground">
                {countBy(allActivities, filter.type)}
              </span>
            </Link>
          );
        })}
      </div>

      <RecentActivity activities={activities} showViewAll={false} />
    </div>
  );
}
