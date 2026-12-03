import { formatDistanceToNowStrict } from "date-fns";
import { query, queryOne } from "@/lib/db";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type TrendDirection = "up" | "down" | "neutral";

export interface StatTrend {
  /** Absolute point difference vs the previous record. */
  diff: number;
  direction: TrendDirection;
  /** What the difference is measured against, e.g. "vs previous analysis". */
  label: string;
}

export type ToolKey = "analyzer" | "ats" | "matcher" | "builder";

export interface DashboardAnalysis {
  id: string;
  fileName: string | null;
  overallScore: number;
  atsScore: number;
  contentScore: number;
  skillsScore: number;
  formattingScore: number;
  impactScore: number;
  skills: string[];
  problems: string[];
  strengths: string[];
  createdAt: string;
}

export interface DashboardAtsCheck {
  id: string;
  fileName: string | null;
  atsScore: number;
  missingKeywords: string[];
  foundKeywords: string[];
  createdAt: string;
}

export interface DashboardJdMatch {
  id: string;
  jobTitle: string | null;
  resumeName: string | null;
  matchScore: number;
  missingSkills: string[];
  suggestedKeywords: string[];
  suggestion: string | null;
  createdAt: string;
}

export interface DashboardResume {
  id: string;
  title: string;
  updatedAt: string;
}

export type ActivityType =
  | "Analysis"
  | "ATS Check"
  | "JD Match"
  | "Resume Builder";

export interface DashboardActivity {
  id: string;
  type: ActivityType;
  name: string;
  score: number | null;
  createdAt: string;
  /** Pre-formatted so server and client render identical text. */
  relativeTime: string;
  /** Where the "View" action should go. */
  href: string;
}

export interface DashboardInsights {
  topIssues: Array<{ problem: string; count: number }>;
  topSkills: Array<{ skill: string; count: number }>;
  missingKeywords: string[];
  nextStep: {
    tool: ToolKey;
    title: string;
    description: string;
    action: string;
    href: string;
  };
}

export interface DashboardStats {
  resumesAnalyzed: number;
  avgResumeScore: number;
  avgAtsScore: number;
  lastJdMatchScore: number | null;
  resumesCreated: number;
}

export interface DashboardData {
  stats: DashboardStats;
  trends: {
    resumesAnalyzed: StatTrend;
    avgResumeScore: StatTrend | null;
    avgAtsScore: StatTrend | null;
    lastJdMatchScore: StatTrend | null;
    resumesCreated: StatTrend;
  };
  analyses: DashboardAnalysis[];
  atsChecks: DashboardAtsCheck[];
  jdMatches: DashboardJdMatch[];
  resumes: DashboardResume[];
  /** Latest five across every tool. */
  activities: DashboardActivity[];
  insights: DashboardInsights;
  /** Which tools the user has ever used (profile completeness). */
  tools: Record<ToolKey, boolean>;
  /** True once the user has any record in any tool. */
  hasData: boolean;
}

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

type Row = Record<string, unknown>;

function num(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function str(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function parseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== "string" || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((v): v is string => typeof v === "string" && v.trim() !== "")
    : [];
}

function safeDate(iso: string): number {
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? 0 : t;
}

function relativeTime(iso: string): string {
  const t = safeDate(iso);
  if (!t) return "";
  return formatDistanceToNowStrict(new Date(t), { addSuffix: true });
}

function direction(diff: number): TrendDirection {
  if (diff > 0) return "up";
  if (diff < 0) return "down";
  return "neutral";
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return Math.round(values.reduce((sum, v) => sum + v, 0) / values.length);
}

function diffTrend(
  current: number | null,
  previous: number | null,
  label: string
): StatTrend | null {
  if (current === null || previous === null) return null;
  const diff = Math.round(current - previous);
  return { diff, direction: direction(diff), label };
}

/** New records this week vs the week before. */
function weeklyTrend(
  dates: string[],
  label = "vs last week"
): StatTrend {
  const week = 7 * 24 * 60 * 60 * 1000;
  const now = Date.now();
  let recent = 0;
  let previous = 0;
  for (const iso of dates) {
    const age = now - safeDate(iso);
    if (age < week) recent += 1;
    else if (age < week * 2) previous += 1;
  }
  const diff = recent - previous;
  return { diff, direction: direction(diff), label };
}

function rankStrings(lists: string[][], limit: number) {
  const counts = new Map<string, { label: string; count: number }>();
  for (const list of lists) {
    for (const raw of list) {
      const label = String(raw).trim();
      if (!label) continue;
      const key = label.toLowerCase();
      const existing = counts.get(key);
      if (existing) existing.count += 1;
      else counts.set(key, { label, count: 1 });
    }
  }
  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

/* ------------------------------------------------------------------ */
/* Row mappers                                                         */
/* ------------------------------------------------------------------ */

interface StoredAnalysis {
  strengths?: unknown;
  problems?: unknown;
  skills?: unknown;
}

function mapAnalysis(row: Row): DashboardAnalysis {
  const data = parseJson<StoredAnalysis>(row.data, {});
  return {
    id: String(row.id),
    fileName: str(row.file_name),
    overallScore: num(row.overall_score),
    atsScore: num(row.ats_score),
    contentScore: num(row.content_score),
    skillsScore: num(row.skills_score),
    formattingScore: num(row.formatting_score),
    impactScore: num(row.impact_score),
    skills: stringArray(data.skills),
    problems: stringArray(data.problems),
    strengths: stringArray(data.strengths),
    createdAt: String(row.created_at),
  };
}

interface StoredKeywords {
  missingKeywords?: unknown;
  foundKeywords?: unknown;
}

function mapAtsCheck(row: Row): DashboardAtsCheck {
  const keywords = parseJson<StoredKeywords>(row.keywords, {});
  return {
    id: String(row.id),
    fileName: str(row.file_name),
    atsScore: num(row.ats_score),
    missingKeywords: stringArray(keywords.missingKeywords),
    foundKeywords: stringArray(keywords.foundKeywords),
    createdAt: String(row.created_at),
  };
}

interface StoredJdMatch {
  jobTitle?: unknown;
  resumeName?: unknown;
  missingSkills?: unknown;
  suggestedKeywords?: unknown;
  suggestion?: unknown;
}

function mapJdMatch(row: Row): DashboardJdMatch {
  const data = parseJson<StoredJdMatch>(row.data, {});
  return {
    id: String(row.id),
    jobTitle: str(row.job_title) ?? str(data.jobTitle),
    resumeName: str(row.resume_name) ?? str(data.resumeName),
    matchScore: num(row.match_score),
    missingSkills: stringArray(data.missingSkills),
    suggestedKeywords: stringArray(data.suggestedKeywords),
    suggestion: str(data.suggestion),
    createdAt: String(row.created_at),
  };
}

function mapResume(row: Row): DashboardResume {
  return {
    id: String(row.id),
    title: str(row.title) ?? "Untitled Resume",
    updatedAt: String(row.updated_at),
  };
}

/* ------------------------------------------------------------------ */
/* Queries — one statement per table                                   */
/* ------------------------------------------------------------------ */

async function selectAnalyses(userId: string): Promise<DashboardAnalysis[]> {
  const rows = await query<Row>(
    `SELECT id, file_name, overall_score, ats_score, content_score,
            skills_score, formatting_score, impact_score, data, created_at
       FROM resume_analyses
      WHERE user_id = $1
      ORDER BY created_at DESC`,
    [userId]
  );
  return rows.map(mapAnalysis);
}

async function selectAtsChecks(userId: string): Promise<DashboardAtsCheck[]> {
  const rows = await query<Row>(
    `SELECT id, file_name, ats_score, keywords, created_at
       FROM ats_checks
      WHERE user_id = $1
      ORDER BY created_at DESC`,
    [userId]
  );
  return rows.map(mapAtsCheck);
}

async function selectJdMatches(userId: string): Promise<DashboardJdMatch[]> {
  const rows = await query<Row>(
    `SELECT id, resume_name, job_title, match_score, data, created_at
       FROM jd_matches
      WHERE user_id = $1
      ORDER BY created_at DESC`,
    [userId]
  );
  return rows.map(mapJdMatch);
}

async function selectResumes(userId: string): Promise<DashboardResume[]> {
  const rows = await query<Row>(
    `SELECT id, title, updated_at
       FROM resumes
      WHERE user_id = $1
      ORDER BY updated_at DESC`,
    [userId]
  );
  return rows.map(mapResume);
}

/* ------------------------------------------------------------------ */
/* Activity feed                                                       */
/* ------------------------------------------------------------------ */

function buildActivities(
  analyses: DashboardAnalysis[],
  atsChecks: DashboardAtsCheck[],
  jdMatches: DashboardJdMatch[],
  resumes: DashboardResume[]
): DashboardActivity[] {
  return [
    ...analyses.map<DashboardActivity>((a) => ({
      id: a.id,
      type: "Analysis",
      name: a.fileName ?? "Resume analysis",
      score: a.overallScore,
      createdAt: a.createdAt,
      relativeTime: relativeTime(a.createdAt),
      href: `/dashboard/analyses/${a.id}`,
    })),
    ...atsChecks.map<DashboardActivity>((a) => ({
      id: a.id,
      type: "ATS Check",
      name: a.fileName ?? "ATS check",
      score: a.atsScore,
      createdAt: a.createdAt,
      relativeTime: relativeTime(a.createdAt),
      href: `/dashboard/ats/${a.id}`,
    })),
    ...jdMatches.map<DashboardActivity>((m) => ({
      id: m.id,
      type: "JD Match",
      name: m.resumeName ?? m.jobTitle ?? "JD match",
      score: m.matchScore,
      createdAt: m.createdAt,
      relativeTime: relativeTime(m.createdAt),
      href: `/dashboard/matches/${m.id}`,
    })),
    ...resumes.map<DashboardActivity>((r) => ({
      id: r.id,
      type: "Resume Builder",
      name: r.title,
      score: null,
      createdAt: r.updatedAt,
      relativeTime: relativeTime(r.updatedAt),
      href: `/resume-builder/${r.id}`,
    })),
  ].sort((a, b) => safeDate(b.createdAt) - safeDate(a.createdAt));
}

/* ------------------------------------------------------------------ */
/* Insights                                                            */
/* ------------------------------------------------------------------ */

function buildInsights(
  analyses: DashboardAnalysis[],
  atsChecks: DashboardAtsCheck[],
  jdMatches: DashboardJdMatch[],
  hasBuilderResume: boolean
): DashboardInsights {
  const topIssues = rankStrings(
    analyses.map((a) => a.problems),
    5
  ).map((entry) => ({ problem: entry.label, count: entry.count }));

  const topSkills = rankStrings(
    analyses.map((a) => a.skills),
    8
  ).map((entry) => ({ skill: entry.label, count: entry.count }));

  const missingKeywords = rankStrings(
    [
      ...atsChecks.map((c) => c.missingKeywords),
      ...jdMatches.map((m) => m.missingSkills),
    ],
    8
  ).map((entry) => entry.label);

  const latestAts = atsChecks[0]?.atsScore ?? analyses[0]?.atsScore ?? null;

  let nextStep: DashboardInsights["nextStep"];
  if (analyses.length === 0) {
    nextStep = {
      tool: "analyzer",
      title: "Analyze your first resume",
      description:
        "Upload a resume to get an overall score, an ATS breakdown and concrete fixes.",
      action: "Analyze a resume",
      href: "/analyzer",
    };
  } else if (latestAts !== null && latestAts < 70) {
    nextStep = {
      tool: "ats",
      title: "Improve your ATS score",
      description: `Your latest ATS score is ${latestAts}. Fix formatting issues and add the missing keywords to clear automated screening.`,
      action: "Open ATS Checker",
      href: "/ats-checker",
    };
  } else if (jdMatches.length === 0) {
    nextStep = {
      tool: "matcher",
      title: "Match your resume with a job",
      description:
        "You haven't matched a resume to a job description yet. Compare one to see the skill gaps before you apply.",
      action: "Run JD Matcher",
      href: "/matcher",
    };
  } else if (!hasBuilderResume) {
    nextStep = {
      tool: "builder",
      title: "Build a resume",
      description:
        "Create a polished, ATS-friendly resume in the builder and export it as a PDF.",
      action: "Open Resume Builder",
      href: "/resume-builder",
    };
  } else {
    nextStep = {
      tool: "analyzer",
      title: "Keep refining",
      description:
        "You've used every tool. Re-run the analyzer after edits to track score improvements over time.",
      action: "Analyze again",
      href: "/analyzer",
    };
  }

  return { topIssues, topSkills, missingKeywords, nextStep };
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

export async function getDashboardData(
  userId: string
): Promise<DashboardData> {
  // One query per table — run them in parallel, no waterfalls.
  const [analyses, atsChecks, jdMatches, resumes] = await Promise.all([
    selectAnalyses(userId),
    selectAtsChecks(userId),
    selectJdMatches(userId),
    selectResumes(userId),
  ]);

  const avgResumeScore = average(analyses.map((a) => a.overallScore));
  const avgAtsScore = average(atsChecks.map((a) => a.atsScore));
  const lastJdMatchScore = jdMatches[0]?.matchScore ?? null;

  const insights = buildInsights(
    analyses,
    atsChecks,
    jdMatches,
    resumes.length > 0
  );

  return {
    stats: {
      resumesAnalyzed: analyses.length,
      avgResumeScore,
      avgAtsScore,
      lastJdMatchScore,
      resumesCreated: resumes.length,
    },
    trends: {
      resumesAnalyzed: weeklyTrend(analyses.map((a) => a.createdAt)),
      avgResumeScore: diffTrend(
        analyses[0]?.overallScore ?? null,
        analyses[1]?.overallScore ?? null,
        "vs previous analysis"
      ),
      avgAtsScore: diffTrend(
        atsChecks[0]?.atsScore ?? null,
        atsChecks[1]?.atsScore ?? null,
        "vs previous check"
      ),
      lastJdMatchScore: diffTrend(
        jdMatches[0]?.matchScore ?? null,
        jdMatches[1]?.matchScore ?? null,
        "vs previous match"
      ),
      resumesCreated: weeklyTrend(resumes.map((r) => r.updatedAt)),
    },
    analyses,
    atsChecks,
    jdMatches,
    resumes,
    activities: buildActivities(analyses, atsChecks, jdMatches, resumes).slice(
      0,
      5
    ),
    insights,
    tools: {
      analyzer: analyses.length > 0,
      ats: atsChecks.length > 0,
      matcher: jdMatches.length > 0,
      builder: resumes.length > 0,
    },
    hasData:
      analyses.length > 0 ||
      atsChecks.length > 0 ||
      jdMatches.length > 0 ||
      resumes.length > 0,
  };
}

/** Every activity item, newest first — used by the "View all" page. */
export async function getActivityFeed(
  userId: string
): Promise<DashboardActivity[]> {
  const [analyses, atsChecks, jdMatches, resumes] = await Promise.all([
    selectAnalyses(userId),
    selectAtsChecks(userId),
    selectJdMatches(userId),
    selectResumes(userId),
  ]);
  return buildActivities(analyses, atsChecks, jdMatches, resumes);
}

/* ------------------------------------------------------------------ */
/* Detail records                                                      */
/* ------------------------------------------------------------------ */

export interface AnalysisSuggestion {
  title: string;
  detail: string;
  before?: string;
  after?: string;
}

export interface AnalysisDetail extends DashboardAnalysis {
  suggestions: AnalysisSuggestion[];
}

export async function getAnalysisById(
  userId: string,
  id: string
): Promise<AnalysisDetail | null> {
  const row = await queryOne<Row>(
    `SELECT id, file_name, overall_score, ats_score, content_score,
            skills_score, formatting_score, impact_score, data, created_at
       FROM resume_analyses
      WHERE id = $1 AND user_id = $2`,
    [id, userId]
  );
  if (!row) return null;

  const base = mapAnalysis(row);
  const data = parseJson<{ suggestions?: unknown }>(row.data, {});
  const suggestions = Array.isArray(data.suggestions)
    ? data.suggestions
        .filter(
          (s): s is Record<string, unknown> =>
            !!s && typeof s === "object"
        )
        .map((s) => ({
          title: String(s.title ?? ""),
          detail: String(s.detail ?? ""),
          before: str(s.before) ?? undefined,
          after: str(s.after) ?? undefined,
        }))
    : [];

  return { ...base, suggestions };
}

export interface StoredAtsCheckRow {
  id: string;
  category: string;
  label: string;
  status: "pass" | "warn" | "fail";
  score: number;
  maxScore: number;
  message: string;
  fix: string;
}

export interface StoredKeywordResult {
  keywordMatchScore: number;
  foundKeywords: string[];
  missingKeywords: string[];
  recommendedKeywords: Array<{
    keyword: string;
    reason: string;
    section: string;
  }>;
}

export interface AtsCheckDetail {
  id: string;
  fileName: string | null;
  atsScore: number;
  createdAt: string;
  checks: StoredAtsCheckRow[];
  keywords: StoredKeywordResult;
}

export async function getAtsCheckById(
  userId: string,
  id: string
): Promise<AtsCheckDetail | null> {
  const row = await queryOne<Row>(
    `SELECT id, file_name, ats_score, checks, keywords, created_at
       FROM ats_checks
      WHERE id = $1 AND user_id = $2`,
    [id, userId]
  );
  if (!row) return null;

  const rawChecks = parseJson<unknown>(row.checks, []);
  const checks: StoredAtsCheckRow[] = Array.isArray(rawChecks)
    ? rawChecks
        .filter((c): c is Row => !!c && typeof c === "object")
        .map((c) => ({
          id: String(c.id ?? ""),
          category: String(c.category ?? ""),
          label: String(c.label ?? "Check"),
          status:
            c.status === "pass" || c.status === "warn" || c.status === "fail"
              ? c.status
              : "warn",
          score: num(c.score),
          maxScore: num(c.maxScore) || 10,
          message: String(c.message ?? ""),
          fix: String(c.fix ?? ""),
        }))
    : [];

  const rawKeywords = parseJson<Row>(row.keywords, {});
  const recommended = Array.isArray(rawKeywords.recommendedKeywords)
    ? (rawKeywords.recommendedKeywords as unknown[])
        .filter((r): r is Row => !!r && typeof r === "object")
        .map((r) => ({
          keyword: String(r.keyword ?? ""),
          reason: String(r.reason ?? ""),
          section: String(r.section ?? ""),
        }))
    : [];

  return {
    id: String(row.id),
    fileName: str(row.file_name),
    atsScore: num(row.ats_score),
    createdAt: String(row.created_at),
    checks,
    keywords: {
      keywordMatchScore: num(rawKeywords.keywordMatchScore),
      foundKeywords: stringArray(rawKeywords.foundKeywords),
      missingKeywords: stringArray(rawKeywords.missingKeywords),
      recommendedKeywords: recommended,
    },
  };
}

export interface JdMatchDetail extends DashboardJdMatch {
  relativeTime: string;
}

export async function getJdMatchById(
  userId: string,
  id: string
): Promise<JdMatchDetail | null> {
  const row = await queryOne<Row>(
    `SELECT id, resume_name, job_title, match_score, data, created_at
       FROM jd_matches
      WHERE id = $1 AND user_id = $2`,
    [id, userId]
  );
  if (!row) return null;
  const match = mapJdMatch(row);
  return { ...match, relativeTime: relativeTime(match.createdAt) };
}
