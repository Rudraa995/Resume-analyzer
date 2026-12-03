import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  FilePen,
  FileText,
  Lightbulb,
  ScanSearch,
  Sparkles,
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
import type { DashboardInsights, ToolKey } from "@/lib/dashboard-queries";

const TOOL_ICONS: Record<ToolKey, React.ElementType> = {
  analyzer: FileText,
  ats: ScanSearch,
  matcher: Target,
  builder: FilePen,
};

export function InsightsPanel({
  insights,
}: {
  insights: DashboardInsights;
}) {
  const { topIssues, topSkills, missingKeywords, nextStep } = insights;
  const NextStepIcon = TOOL_ICONS[nextStep.tool];
  const hasMissing = missingKeywords.length > 0;

  return (
    <section className="grid gap-4 lg:grid-cols-3">
      {/* Top issues to fix */}
      <Card className="rounded-xl lg:col-span-2">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <AlertCircle className="size-4 text-muted-foreground" />
            Top issues to fix
          </CardTitle>
        </CardHeader>
        <CardContent>
          {topIssues.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No recurring issues yet — analyze a resume to surface them.
            </p>
          ) : (
            <ul className="space-y-3">
              {topIssues.map((issue) => (
                <li key={issue.problem} className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-red-100 dark:bg-red-500/15">
                    <AlertCircle className="size-3.5 text-red-600 dark:text-red-400" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium leading-snug">
                      {issue.problem}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Found in {issue.count}{" "}
                      {issue.count === 1 ? "analysis" : "analyses"}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Skills overview */}
      <Card className="rounded-xl">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <Sparkles className="size-4 text-muted-foreground" />
            Skills overview
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Top skills
            </p>
            {topSkills.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No skills extracted yet.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {topSkills.map((skill) => (
                  <Badge
                    key={skill.skill}
                    variant="secondary"
                    className="font-normal"
                  >
                    {skill.skill}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2 border-t pt-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Keywords to add
            </p>
            {hasMissing ? (
              <div className="flex flex-wrap gap-1.5">
                {missingKeywords.map((keyword) => (
                  <Badge
                    key={keyword}
                    variant="outline"
                    className="font-normal text-muted-foreground"
                  >
                    {keyword}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                No keyword gaps found yet.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Next best step */}
      <Card className="rounded-xl lg:col-span-3">
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-500/15">
              <Lightbulb className="size-5 text-amber-600 dark:text-amber-400" />
            </span>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Next best step
              </p>
              <p className="mt-1 font-medium">{nextStep.title}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {nextStep.description}
              </p>
            </div>
          </div>
          <Link
            href={nextStep.href}
            className={buttonVariants({ className: "shrink-0" })}
          >
            <NextStepIcon className="size-4" />
            {nextStep.action}
            <ArrowRight className="size-3.5" />
          </Link>
        </CardContent>
      </Card>
    </section>
  );
}
