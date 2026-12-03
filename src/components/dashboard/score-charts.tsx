"use client";

import Link from "next/link";
import { format } from "date-fns";
import {
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, LineChart as LineChartIcon } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const SERIES = {
  overall: { label: "Overall", color: "#3b82f6" },
  ats: { label: "ATS", color: "#10b981" },
  content: { label: "Content", color: "#8b5cf6" },
} as const;

interface ChartAnalysis {
  overallScore: number;
  atsScore: number;
  contentScore: number;
  skillsScore: number;
  formattingScore: number;
  impactScore: number;
  createdAt: string;
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{
    dataKey?: string | number;
    name?: string;
    value?: number | string;
    color?: string;
    payload?: Record<string, unknown>;
  }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const fullDate = payload[0]?.payload?.fullDate as string | undefined;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="mb-1.5 font-medium text-popover-foreground">
        {fullDate ?? label}
      </p>
      <div className="space-y-1">
        {payload.map((item) => (
          <div
            key={String(item.dataKey)}
            className="flex items-center gap-2"
          >
            <span
              className="size-2 rounded-full"
              style={{ background: item.color }}
            />
            <span className="text-muted-foreground">{item.name}</span>
            <span className="ml-auto font-medium tabular-nums text-popover-foreground">
              {item.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function RadarTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: { name?: string; score?: number } }>;
}) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="text-muted-foreground">{point?.name}</p>
      <p className="text-base font-semibold tabular-nums text-popover-foreground">
        {point?.score}
      </p>
    </div>
  );
}

function LegendDots() {
  return (
    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
      {Object.values(SERIES).map((series) => (
        <span key={series.label} className="flex items-center gap-1.5">
          <span
            className="size-2 rounded-full"
            style={{ background: series.color }}
          />
          {series.label}
        </span>
      ))}
    </div>
  );
}

export function ScoreCharts({ analyses }: { analyses: ChartAnalysis[] }) {
  const latest = analyses[0];

  const lineData = analyses
    .slice(0, 12)
    .reverse()
    .map((a) => ({
      date: format(new Date(a.createdAt), "MMM d"),
      fullDate: format(new Date(a.createdAt), "MMM d, yyyy · p"),
      overall: a.overallScore,
      ats: a.atsScore,
      content: a.contentScore,
    }));

  const radarData = latest
    ? [
        { name: "ATS", score: latest.atsScore },
        { name: "Content", score: latest.contentScore },
        { name: "Skills", score: latest.skillsScore },
        { name: "Formatting", score: latest.formattingScore },
        { name: "Impact", score: latest.impactScore },
      ]
    : [];

  const axisTick = {
    fill: "var(--muted-foreground)",
    fontSize: 11,
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* Score progress over time */}
      <Card className="rounded-xl">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <BarChart3 className="size-4 text-muted-foreground" />
            Score progress over time
          </CardTitle>
          <LegendDots />
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full">
            {lineData.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                <LineChartIcon className="size-8 text-muted-foreground/60" />
                <p className="text-sm text-muted-foreground">
                  No analyses yet. Your score history will appear here.
                </p>
                <Link
                  href="/analyzer"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Analyze a resume
                </Link>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={lineData}
                  margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--border)"
                  />
                  <XAxis
                    dataKey="date"
                    tick={axisTick}
                    tickLine={false}
                    axisLine={{ stroke: "var(--border)" }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={axisTick}
                    tickLine={false}
                    axisLine={false}
                    width={38}
                  />
                  <Tooltip
                    content={<ChartTooltip />}
                    cursor={{ stroke: "var(--border)" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="overall"
                    name="Overall"
                    stroke={SERIES.overall.color}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="ats"
                    name="ATS"
                    stroke={SERIES.ats.color}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="content"
                    name="Content"
                    stroke={SERIES.content.color}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Latest score breakdown */}
      <Card className="rounded-xl">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <LineChartIcon className="size-4 text-muted-foreground" />
            Latest score breakdown
          </CardTitle>
          {latest ? (
            <Badge variant="secondary" className="text-xs">
              {format(new Date(latest.createdAt), "MMM d, yyyy")}
            </Badge>
          ) : null}
        </CardHeader>
        <CardContent>
          <div className="flex h-64 w-full items-center justify-center">
            {radarData.length === 0 ? (
              <div className="flex flex-col items-center gap-3 text-center">
                <p className="text-sm text-muted-foreground">
                  Analyze a resume to see your score breakdown.
                </p>
                <Link
                  href="/analyzer"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Analyze a resume
                </Link>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData} outerRadius="72%">
                  <PolarGrid stroke="var(--border)" />
                  <PolarAngleAxis dataKey="name" tick={axisTick} />
                  <PolarRadiusAxis
                    domain={[0, 100]}
                    tick={false}
                    axisLine={false}
                  />
                  <Tooltip content={<RadarTooltip />} />
                  <Radar
                    dataKey="score"
                    name="Score"
                    stroke={SERIES.content.color}
                    strokeWidth={2}
                    fill={SERIES.content.color}
                    fillOpacity={0.2}
                  />
                </RadarChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
