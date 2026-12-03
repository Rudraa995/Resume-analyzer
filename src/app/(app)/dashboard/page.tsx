import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Plus, Sparkles } from "lucide-react";
import { auth } from "@/lib/auth";
import { getDashboardData } from "@/lib/dashboard-queries";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { StatCards } from "@/components/dashboard/stat-cards";
import { ScoreCharts } from "@/components/dashboard/score-charts";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { ProfileCompleteness } from "@/components/dashboard/profile-completeness";

export const metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  // Single read of one source of truth: the stat cards, charts, activity feed
  // and insights are all derived from the same records.
  const data = await getDashboardData(session.user.id);
  const name = session.user.name || "there";

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-balance font-heading text-3xl font-bold leading-tight tracking-tight md:text-4xl">
            Welcome back, {name}
          </h1>
        </div>
        <Link
          href="/analyzer"
          className={buttonVariants({ size: "lg", className: "w-fit" })}
        >
          <Plus className="size-4" />
          Analyze new resume
        </Link>
      </header>

      {!data.hasData ? (
        <>
          <QuickActions />

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="rounded-xl lg:col-span-2">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <span className="flex size-14 items-center justify-center rounded-full bg-primary/10">
                  <Sparkles className="size-7 text-primary" />
                </span>
                <h2 className="mt-4 font-heading text-lg font-semibold">
                  Your dashboard is ready
                </h2>
                <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                  Run your first analysis to unlock score trends, insights and a
                  combined activity feed across every tool.
                </p>
                <Link
                  href="/analyzer"
                  className={buttonVariants({ className: "mt-6" })}
                >
                  Analyze your first resume
                </Link>
              </CardContent>
            </Card>

            <ProfileCompleteness tools={data.tools} />
          </div>
        </>
      ) : (
        <>
          <StatCards stats={data.stats} trends={data.trends} />

          <ScoreCharts analyses={data.analyses} />

          <QuickActions />

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <RecentActivity activities={data.activities} />
            </div>
            <ProfileCompleteness tools={data.tools} />
          </div>
        </>
      )}
    </div>
  );
}
