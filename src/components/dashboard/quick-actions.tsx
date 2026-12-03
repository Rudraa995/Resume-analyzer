import Link from "next/link";
import { ArrowRight, FilePen, FileText, ScanSearch, Target } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "cn";

interface QuickAction {
  title: string;
  description: string;
  href: string;
  icon: React.ElementType;
  iconClass: string;
  chipClass: string;
}

const ACTIONS: QuickAction[] = [
  {
    title: "Resume Analyzer",
    description: "Upload a PDF and get an AI score with concrete fixes.",
    href: "/analyzer",
    icon: FileText,
    iconClass: "text-blue-600 dark:text-blue-400",
    chipClass: "bg-blue-100 dark:bg-blue-500/15",
  },
  {
    title: "ATS Checker",
    description: "Test ATS compatibility and keyword coverage.",
    href: "/ats-checker",
    icon: ScanSearch,
    iconClass: "text-violet-600 dark:text-violet-400",
    chipClass: "bg-violet-100 dark:bg-violet-500/15",
  },
  {
    title: "JD Matcher",
    description: "Compare a resume against a real job description.",
    href: "/matcher",
    icon: Target,
    iconClass: "text-amber-600 dark:text-amber-400",
    chipClass: "bg-amber-100 dark:bg-amber-500/15",
  },
  {
    title: "Resume Builder",
    description: "Build, edit and export an ATS-friendly resume.",
    href: "/resume-builder",
    icon: FilePen,
    iconClass: "text-sky-600 dark:text-sky-400",
    chipClass: "bg-sky-100 dark:bg-sky-500/15",
  },
];

export function QuickActions({ className }: { className?: string }) {
  return (
    <section className={cn("space-y-3", className)}>
      <h2 className="text-sm font-medium">Quick actions</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <Card key={action.href} className="rounded-xl">
              <CardContent className="flex h-full flex-col">
                <span
                  className={cn(
                    "flex size-10 items-center justify-center rounded-lg",
                    action.chipClass
                  )}
                >
                  <Icon className={cn("size-5", action.iconClass)} />
                </span>
                <h3 className="mt-3 text-sm font-semibold">{action.title}</h3>
                <p className="mt-1 flex-1 text-xs leading-5 text-muted-foreground">
                  {action.description}
                </p>
                <Link
                  href={action.href}
                  className={buttonVariants({
                    variant: "outline",
                    size: "sm",
                    className: "mt-3 w-fit",
                  })}
                >
                  Open
                  <ArrowRight className="size-3" />
                </Link>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
