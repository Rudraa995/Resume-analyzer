import Link from "next/link";
import { CheckCircle2, Circle, FilePen, FileText, ScanSearch, Target } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import type { ToolKey } from "@/lib/dashboard-queries";

const TOOLS: Array<{
  key: ToolKey;
  label: string;
  href: string;
  icon: React.ElementType;
}> = [
  { key: "analyzer", label: "Resume Analyzer", href: "/analyzer", icon: FileText },
  { key: "ats", label: "ATS Checker", href: "/ats-checker", icon: ScanSearch },
  { key: "matcher", label: "JD Matcher", href: "/matcher", icon: Target },
  { key: "builder", label: "Resume Builder", href: "/resume-builder", icon: FilePen },
];

export function ProfileCompleteness({
  tools,
}: {
  tools: Record<ToolKey, boolean>;
}) {
  const tried = TOOLS.filter((tool) => tools[tool.key]).length;
  const pct = Math.round((tried / TOOLS.length) * 100);

  return (
    <Card className="rounded-xl">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
        <CardTitle className="text-sm font-medium">Profile completeness</CardTitle>
        <Badge variant="secondary" className="font-normal tabular-nums">
          {tried}/{TOOLS.length}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium">{pct}% complete</span>
            <span className="text-muted-foreground">
              {TOOLS.length - tried} left
            </span>
          </div>
          <Progress value={pct} />
        </div>

        <ul className="space-y-1.5">
          {TOOLS.map((tool) => {
            const done = tools[tool.key];
            const Icon = tool.icon;
            return (
              <li
                key={tool.key}
                className="flex items-center gap-2.5 rounded-lg px-1 py-1"
              >
                <Icon
                  className={`size-4 shrink-0 ${
                    done
                      ? "text-green-600 dark:text-green-400"
                      : "text-muted-foreground"
                  }`}
                />
                <span className="min-w-0 flex-1 truncate text-sm">
                  {tool.label}
                </span>
                {done ? (
                  <span className="flex items-center gap-1 text-xs text-green-600 dark:text-green-400">
                    <CheckCircle2 className="size-3.5" />
                    Done
                  </span>
                ) : (
                  <Link
                    href={tool.href}
                    className={buttonVariants({
                      variant: "outline",
                      size: "xs",
                      className: "gap-1",
                    })}
                  >
                    <Circle className="size-2.5" />
                    Try
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
