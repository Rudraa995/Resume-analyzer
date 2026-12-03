import Link from "next/link";
import {
  FilePlus2,
  FileText,
  Minus,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "cn";
import type { DashboardStats, StatTrend } from "@/lib/dashboard-queries";

interface StatCard {
  title: string;
  value: string;
  icon: React.ElementType;
  trend: StatTrend | null;
  iconClass: string;
  chipClass: string;
  href: string;
  hint?: string;
}

function TrendLabel({ trend }: { trend: StatTrend | null }) {
  if (!trend) {
    return (
      <div className="mt-3 flex items-center gap-1 text-xs text-muted-foreground">
        <Minus className="size-3" />
        <span>No previous data</span>
      </div>
    );
  }

  if (trend.direction === "neutral") {
    return (
      <div className="mt-3 flex items-center gap-1 text-xs text-muted-foreground">
        <Minus className="size-3" />
        <span>No change</span>
        <span className="text-muted-foreground/70">{trend.label}</span>
      </div>
    );
  }

  const isUp = trend.direction === "up";
  const Icon = isUp ? TrendingUp : TrendingDown;

  return (
    <div className="mt-3 flex items-center gap-1 text-xs font-medium">
      <Icon
        className={cn(
          "size-3",
          isUp
            ? "text-green-600 dark:text-green-400"
            : "text-red-600 dark:text-red-400"
        )}
      />
      <span
        className={cn(
          isUp
            ? "text-green-600 dark:text-green-400"
            : "text-red-600 dark:text-red-400"
        )}
      >
        {trend.diff > 0 ? "+" : ""}
        {trend.diff}
      </span>
      <span className="font-normal text-muted-foreground">{trend.label}</span>
    </div>
  );
}

export function StatCards({
  stats,
  trends,
}: {
  stats: DashboardStats;
  trends: {
    resumesAnalyzed: StatTrend;
    avgResumeScore: StatTrend | null;
    avgAtsScore: StatTrend | null;
    lastJdMatchScore: StatTrend | null;
    resumesCreated: StatTrend;
  };
}) {
  const cards: StatCard[] = [
    {
      title: "Resumes analyzed",
      value: String(stats.resumesAnalyzed),
      icon: FileText,
      trend: trends.resumesAnalyzed,
      iconClass: "text-blue-600 dark:text-blue-400",
      chipClass: "bg-blue-100 dark:bg-blue-500/15",
      href: "/analyzer",
    },
    {
      title: "Avg ATS score",
      value: stats.avgAtsScore ? String(stats.avgAtsScore) : "—",
      icon: Target,
      trend: trends.avgAtsScore,
      iconClass: "text-violet-600 dark:text-violet-400",
      chipClass: "bg-violet-100 dark:bg-violet-500/15",
      href: "/ats-checker",
    },
    {
      title: "Last JD match",
      value:
        stats.lastJdMatchScore !== null
          ? String(stats.lastJdMatchScore)
          : "—",
      icon: Sparkles,
      trend: trends.lastJdMatchScore,
      iconClass: "text-amber-600 dark:text-amber-400",
      chipClass: "bg-amber-100 dark:bg-amber-500/15",
      href: "/matcher",
    },
    {
      title: "Resumes created",
      value: String(stats.resumesCreated),
      icon: FilePlus2,
      trend: trends.resumesCreated,
      iconClass: "text-sky-600 dark:text-sky-400",
      chipClass: "bg-sky-100 dark:bg-sky-500/15",
      href: "/resume-builder",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Link
            key={card.title}
            href={card.href}
            className="group rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Card className="h-full rounded-xl transition-colors group-hover:bg-muted/40">
              <CardHeader className="flex flex-row items-start justify-between gap-2 pb-0">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {card.title}
                </CardTitle>
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-lg",
                    card.chipClass
                  )}
                >
                  <Icon className={cn("size-4", card.iconClass)} />
                </span>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tracking-tight tabular-nums">
                  {card.value}
                </div>
                <TrendLabel trend={card.trend} />
              </CardContent>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}
