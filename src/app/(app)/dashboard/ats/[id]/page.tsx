import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { format } from "date-fns";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileText,
} from "lucide-react";
import { auth } from "@/lib/auth";
import { getAtsCheckById } from "@/lib/dashboard-queries";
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
  title: "ATS check",
};

function statusIcon(status: "pass" | "warn" | "fail") {
  if (status === "pass") {
    return <CheckCircle2 className="size-5 text-green-600" />;
  }
  if (status === "warn") {
    return <AlertCircle className="size-5 text-amber-600" />;
  }
  return <AlertCircle className="size-5 text-red-600" />;
}

export default async function AtsDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  const check = await getAtsCheckById(session.user.id, id);
  if (!check) {
    notFound();
  }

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
              {check.fileName ?? "ATS check"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {format(new Date(check.createdAt), "MMMM d, yyyy · p")}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">ATS score</span>
            <Badge className="text-sm">{check.atsScore}/100</Badge>
          </div>
        </div>
      </div>

      <Card className="rounded-xl">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Category scores</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {check.checks.map((item) => (
            <div key={item.id} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-1.5">
                  {statusIcon(item.status)}
                  {item.label}
                </span>
                <span className="font-medium tabular-nums">
                  {item.score}/{item.maxScore}
                </span>
              </div>
              <Progress value={(item.score / item.maxScore) * 100} />
              <p className="text-xs text-muted-foreground">{item.message}</p>
              {item.status !== "pass" ? (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  Fix: {item.fix}
                </p>
              ) : null}
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="rounded-xl">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <CheckCircle2 className="size-4 text-green-600" />
              Found keywords
            </CardTitle>
          </CardHeader>
          <CardContent>
            {check.keywords.foundKeywords.length === 0 ? (
              <p className="text-sm text-muted-foreground">None detected.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {check.keywords.foundKeywords.map((keyword) => (
                  <Badge
                    key={keyword}
                    className="border-transparent bg-green-100 font-normal text-green-800 dark:bg-green-900/60 dark:text-green-200"
                  >
                    {keyword}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-xl">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <AlertCircle className="size-4 text-red-600" />
              Missing keywords
            </CardTitle>
          </CardHeader>
          <CardContent>
            {check.keywords.missingKeywords.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No gaps — nice work.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {check.keywords.missingKeywords.map((keyword) => (
                  <Badge
                    key={keyword}
                    className="border-transparent bg-red-100 font-normal text-red-800 dark:bg-red-900/60 dark:text-red-200"
                  >
                    {keyword}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {check.keywords.recommendedKeywords.length > 0 ? (
        <Card className="rounded-xl">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <FileText className="size-4 text-muted-foreground" />
              Recommended keywords
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {check.keywords.recommendedKeywords.map((item) => (
                <li
                  key={`${item.keyword}-${item.section}`}
                  className="text-sm"
                >
                  <Badge
                    variant="outline"
                    className="mr-2 font-normal text-amber-700 dark:text-amber-300"
                  >
                    {item.keyword}
                  </Badge>
                  <span className="text-muted-foreground">
                    {item.reason} — add in {item.section}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
