"use client";

import { useEffect } from "react";
import { RefreshCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border py-20 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-destructive/10">
        <TriangleAlert className="size-7 text-destructive" />
      </span>
      <h2 className="mt-4 font-heading text-lg font-semibold">
        Something went wrong
      </h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        We couldn&apos;t load your dashboard data. This is usually temporary.
      </p>
      <Button onClick={() => retry()} className="mt-6">
        <RefreshCw className="size-4" />
        Try again
      </Button>
    </div>
  );
}
