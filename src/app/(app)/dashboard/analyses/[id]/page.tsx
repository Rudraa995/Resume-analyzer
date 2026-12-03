import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { format } from "date-fns";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Lightbulb,
} from "lucide-react";
import { auth } from "@/lib/auth";
import { getAnalysisById } from "@/lib/dashboard-queries";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { buttonVariants } from "@/components/ui/button";

export const metadata = {
  title: "Resume analysis",
};

export default async function AnalysisDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  const analysis = await getAnalysisById(session.user.id, id);
  if (!analysis) {
    notFound();
  }

  const scores = [
    { label: "ATS", value: analysis.atsScore },
    { label: "Content", value: analysis.contentScore },
    { label: "Skills", value: analysis.skillsScore },
    { label: "Formatting", value: analysis.formattingScore },
    { label: "Impact", value: analysis.impactScore },
  ];

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard"
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          <ArrowLeft className="size-4" />
          Dashboard
        </Link>
        <div className="mt-2 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-heading text-3xl font-bold tracking-tight">
              {analysis.fileName ?? "Resume analysis"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {format(new Date(analysis.createdAt), "MMMM d, yyyy · p")}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Overall</span>
            <Badge className="text-sm">{analysis.overallScore}/100</Badge>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="rounded-xl lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Score breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {scores.map((score) => (
              <div key={score.label} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{score.label}</span>
                  <span className="font-medium tabular-nums">{score.value}</span>
                </div>
                <Progress value={score.value} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="rounded-xl lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Extracted skills</CardTitle>
          </CardHeader>
          <CardContent>
            {analysis.skills.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No skills were extracted.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {analysis.skills.map((skill) => (
                  <Badge key={skill} variant="secondary" className="font-normal">
                    {skill}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="rounded-xl">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <CheckCircle2 className="size-4 text-green-600" />
              Strengths
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {analysis.strengths.map((strength) => (
                <li key={strength} className="flex items-start gap-2 text-sm">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-green-600" />
                  <span>{strength}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="rounded-xl">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <AlertCircle className="size-4 text-red-600" />
              Problems found
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {analysis.problems.map((problem) => (
                <li key={problem} className="flex items-start gap-2 text-sm">
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-red-600" />
                  <span>{problem}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-sm font-medium">Suggestions</h2>
        {analysis.suggestions.length === 0 ? (
          <Card className="rounded-xl">
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              No suggestions were stored for this analysis.
            </CardContent>
          </Card>
        ) : (
          analysis.suggestions.map((suggestion, index) => (
            <Card key={`${suggestion.title}-${index}`} className="rounded-xl">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm font-medium">
                  <Lightbulb className="size-4 text-amber-500" />
                  {index + 1}. {suggestion.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm">{suggestion.detail}</p>
                {suggestion.before || suggestion.after ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {suggestion.before ? (
                      <div className="rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-900 dark:bg-red-950/30">
                        <p className="mb-1 text-xs font-medium text-red-600">
                          Before
                        </p>
                        <p className="text-sm">{suggestion.before}</p>
                      </div>
                    ) : null}
                    {suggestion.after ? (
                      <div className="rounded-lg border border-green-200 bg-green-50 p-3 dark:border-green-900 dark:bg-green-950/30">
                        <p className="mb-1 text-xs font-medium text-green-600">
                          After
                        </p>
                        <p className="text-sm">{suggestion.after}</p>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
