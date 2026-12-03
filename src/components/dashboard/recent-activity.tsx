import Link from "next/link";
import {
  ArrowRight,
  FilePen,
  FileText,
  ScanSearch,
  Target,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScoreBadge } from "@/components/dashboard/score-badge";
import { cn } from "cn";
import type { ActivityType, DashboardActivity } from "@/lib/dashboard-queries";

const TYPE_META: Record<
  ActivityType,
  { icon: React.ElementType; className: string }
> = {
  Analysis: {
    icon: FileText,
    className: "text-blue-700 dark:text-blue-300",
  },
  "ATS Check": {
    icon: ScanSearch,
    className: "text-violet-700 dark:text-violet-300",
  },
  "JD Match": {
    icon: Target,
    className: "text-amber-700 dark:text-amber-300",
  },
  "Resume Builder": {
    icon: FilePen,
    className: "text-sky-700 dark:text-sky-300",
  },
};

function EmptyActivity() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted">
        <FileText className="size-6 text-muted-foreground" />
      </span>
      <div>
        <p className="text-sm font-medium">No activity yet</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Analyses, ATS checks, JD matches and builder resumes all show up here.
        </p>
      </div>
      <Link
        href="/analyzer"
        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/80"
      >
        Analyze your first resume
        <ArrowRight className="size-4" />
      </Link>
    </div>
  );
}

export function RecentActivity({
  activities,
  showViewAll = true,
}: {
  activities: DashboardActivity[];
  showViewAll?: boolean;
}) {
  return (
    <Card className="rounded-xl">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
        <CardTitle className="text-sm font-medium">Recent activity</CardTitle>
        {showViewAll && activities.length > 0 ? (
          <Link
            href="/dashboard/activity"
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            View all
            <ArrowRight className="size-3" />
          </Link>
        ) : null}
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <EmptyActivity />
        ) : (
          <div className="-mx-(--card-spacing) overflow-x-auto">
            <Table className="min-w-[620px] sm:min-w-0">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[18%] pl-(--card-spacing)">
                    Type
                  </TableHead>
                  <TableHead>File / resume</TableHead>
                  <TableHead className="w-[12%]">Score</TableHead>
                  <TableHead className="w-[18%] whitespace-nowrap">
                    Date
                  </TableHead>
                  <TableHead className="w-[10%] pr-(--card-spacing) text-right">
                    Action
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activities.map((activity) => {
                  const meta = TYPE_META[activity.type];
                  const Icon = meta.icon;
                  return (
                    <TableRow key={`${activity.type}-${activity.id}`}>
                      <TableCell className="pl-(--card-spacing)">
                        <Badge
                          variant="outline"
                          className="gap-1 border-border bg-muted/50 font-normal"
                        >
                          <Icon className={cn("size-3", meta.className)} />
                          {activity.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-[240px] truncate text-sm font-medium">
                        {activity.name}
                      </TableCell>
                      <TableCell>
                        <ScoreBadge score={activity.score} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        <time dateTime={activity.createdAt}>
                          {activity.relativeTime}
                        </time>
                      </TableCell>
                      <TableCell className="pr-(--card-spacing) text-right">
                        <Link
                          href={activity.href}
                          className={buttonVariants({
                            variant: "ghost",
                            size: "xs",
                            className: "h-7 px-2",
                          })}
                        >
                          View
                          <ArrowRight className="size-3" />
                        </Link>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
