import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import Groq from "groq-sdk";
import { extractText } from "unpdf";
import { auth } from "@/lib/auth";
import { query } from "@/lib/db";

interface StoredMatch {
  matchScore: number;
  jobTitle: string;
  resumeName: string;
  missingSkills: string[];
  suggestedKeywords: string[];
  suggestion: string;
}

function clampScore(value: unknown): number {
  const parsed =
    typeof value === "number" ? value : Number.parseFloat(String(value ?? ""));
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, Math.min(100, Math.round(parsed)));
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) =>
      typeof item === "string"
        ? item
        : typeof item === "object" && item && "keyword" in item
          ? String((item as { keyword: unknown }).keyword)
          : ""
    )
    .map((item) => item.replace(/^[-•*\d.\s]+/, "").trim())
    .filter(Boolean);
}

function parseMatch(raw: string): Omit<StoredMatch, "resumeName"> {
  const cleaned = raw
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();
  const objectMatch = cleaned.match(/\{[\s\S]*\}/);

  if (objectMatch) {
    try {
      const json = JSON.parse(
        objectMatch[0].replace(/,\s*([}\]])/g, "$1")
      ) as Record<string, unknown>;
      return {
        matchScore: clampScore(json.matchScore ?? json.score),
        jobTitle: String(json.jobTitle ?? json.role ?? "").trim(),
        missingSkills: toStringArray(
          json.missingSkills ?? json.missing_skills
        ),
        suggestedKeywords: toStringArray(
          json.suggestedKeywords ?? json.keywords ?? json.suggested_keywords
        ),
        suggestion: String(json.suggestion ?? json.improvement ?? "").trim(),
      };
    } catch {
      // Fall through to the loose text parser below.
    }
  }

  const scoreMatch = cleaned.match(/(\d{1,3})\s*(?:\/\s*100|%)/);
  return {
    matchScore: scoreMatch ? clampScore(scoreMatch[1]) : 0,
    jobTitle: "",
    missingSkills: [],
    suggestedKeywords: [],
    suggestion: cleaned.slice(0, 1200),
  };
}

/** Plain-text rendering kept for the existing matcher UI. */
function toPlainText(match: StoredMatch): string {
  const bullets = (items: string[]) =>
    items.length ? items.map((item) => `• ${item}`).join("\n") : "• None";
  return [
    `Match Score: ${match.matchScore}/100`,
    "",
    "Missing Skills:",
    bullets(match.missingSkills),
    "",
    "Suggested Keywords:",
    bullets(match.suggestedKeywords),
    "",
    "Suggestion:",
    match.suggestion || "—",
  ].join("\n");
}

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const file = form.get("file") as File | null;
    const jobDescription = (form.get("jobDescription") as string) || "";
    const targetRole = (form.get("targetRole") as string) || "";
    const industry = (form.get("industry") as string) || "";
    if (!file || !jobDescription.trim()) {
      return NextResponse.json(
        { error: "Missing resume or job description" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const { text } = await extractText(new Uint8Array(buffer));
    const resumeText = Array.isArray(text) ? text.join("\n") : String(text || "");

    const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

    const prompt = `You are an ATS resume expert. Compare the resume with the job description.

Return ONLY valid single-line JSON (no markdown, no explanation, no newlines inside strings) in this exact shape:
{
  "matchScore": number,
  "jobTitle": string,
  "missingSkills": string[],
  "suggestedKeywords": string[],
  "suggestion": string
}

Rules:
- matchScore is 0-100, strict and consistent.
- jobTitle is the job title from the description (short).
- missingSkills: 3-10 concrete skills the resume lacks for this role.
- suggestedKeywords: 3-10 exact keywords to add, taken from the job description.
- suggestion: one short, specific improvement sentence.
- Return ONLY JSON.

${
  targetRole || industry
    ? `Candidate context:\n${targetRole ? `Target role: ${targetRole}\n` : ""}${
        industry ? `Industry: ${industry}\n` : ""
      }\n`
    : ""
}Resume:
${resumeText.slice(0, 12000)}

Job Description:
${jobDescription.slice(0, 8000)}
`;

    const response = await client.chat.completions.create({
      model: "openai/gpt-oss-20b",
      messages: [{ role: "user", content: prompt }],
      temperature: 0,
    });

    const raw = response.choices[0]?.message?.content || "";
    const parsed = parseMatch(raw);
    const match: StoredMatch = {
      ...parsed,
      jobTitle: parsed.jobTitle || "",
      resumeName: file.name,
    };

    // Persist for the dashboard. Auth failures never break the match itself.
    try {
      const session = await auth.api.getSession({ headers: await headers() });
      if (session?.user?.id) {
        await query(
          `INSERT INTO jd_matches
             (id, user_id, resume_name, job_title, match_score, data, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            crypto.randomUUID(),
            session.user.id,
            match.resumeName,
            match.jobTitle,
            match.matchScore,
            JSON.stringify(match),
            new Date().toISOString(),
          ]
        );
      }
    } catch (error) {
      console.error("Failed to save JD match:", error);
    }

    return NextResponse.json({
      result: toPlainText(match),
      match,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Server error" },
      { status: 500 }
    );
  }
}
