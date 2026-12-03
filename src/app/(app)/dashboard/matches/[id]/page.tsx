import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CheckCircle2, Lightbulb, Target } from "lucide-react";
import { auth } from "@/lib/auth";
import { getJdMatchById } from "@/lib/dashboard-queries";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";

export const metadata = {
  title: "JD match",
};

export default async function MatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  const match = await getJdMatchById(session.user.id, id);
  if (!match) {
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
              {match.resumeName ?? "JD match"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {match.jobTitle ? `${match.jobTitle} · ` : ""}
              <time dateTime={match.createdAt}>{match.relativeTime}</time>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Match score</span>
            <Badge className="text-sm">{match.matchScore}/100</Badge>
          </div>
        </div>
      </div>

      {match.suggestion ? (
        <Card className="rounded-xl">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <Lightbulb className="size-4 text-amber-500" />
              Improvement suggestion
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">{match.suggestion}</p>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="rounded-xl">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <Target className="size-4 text-red-600" />
              Missing skills
            </CardTitle>
          </CardHeader>
          <CardContent>
            {match.missingSkills.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No missing skills detected.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {match.missingSkills.map((skill) => (
                  <Badge
                    key={skill}
                    className="border-transparent bg-red-100 font-normal text-red-800 dark:bg-red-900/60 dark:text-red-200"
                  >
                    {skill}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-xl">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <CheckCircle2 className="size-4 text-green-600" />
              Keywords to add
            </CardTitle>
          </CardHeader>
          <CardContent>
            {match.suggestedKeywords.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No keyword suggestions.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {match.suggestedKeywords.map((keyword) => (
                  <Badge
                    key={keyword}
                    variant="secondary"
                    className="font-normal"
                  >
                    {keyword}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
