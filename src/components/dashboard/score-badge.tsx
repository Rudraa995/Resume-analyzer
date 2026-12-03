import { Badge } from "@/components/ui/badge";
import { cn } from "cn";

/** Shared colour rules: 80+ green, 60-79 amber, below 60 red. */
export function scoreBadgeClass(score: number): string {
  if (score >= 80) {
    return "border-transparent bg-green-100 text-green-800 dark:bg-green-900/60 dark:text-green-200";
  }
  if (score >= 60) {
    return "border-transparent bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200";
  }
  return "border-transparent bg-red-100 text-red-800 dark:bg-red-900/60 dark:text-red-200";
}

export function ScoreBadge({
  score,
  className,
}: {
  score: number | null;
  className?: string;
}) {
  if (score === null) {
    return (
      <Badge variant="secondary" className={className}>
        —
      </Badge>
    );
  }
  return (
    <Badge className={cn(scoreBadgeClass(score), className)}>{score}</Badge>
  );
}
