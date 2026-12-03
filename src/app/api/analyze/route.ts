import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import Groq from "groq-sdk";
import { extractText } from "unpdf";
import { analysisSchema, type AnalysisResult } from "@/lib/analysis-schema";
import { auth } from "@/lib/auth";
import { query } from "@/lib/db";

export async function POST(req: NextRequest) {
  let textClean = "";
  try {
    const form = await req.formData();
    const file = form.get("file") as File | null;
    const providedText = form.get("text") as string | null;
    const strictness = (form.get("strictness") as string | null) || "standard";
    const saveHistory = form.get("saveHistory") !== "false";

    let fullText = "";
    if (file) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const { text } = await extractText(new Uint8Array(buffer));
      fullText = Array.isArray(text) ? text.join("\n") : String(text || "");
    } else if (providedText) {
      fullText = providedText;
    } else {
      return NextResponse.json({ error: "No file or text provided" }, { status: 400 });
    }

    if (!fullText.trim() || fullText.trim().length < 50) {
      return NextResponse.json(
        { error: "Could not extract text. The PDF may be scanned or empty." },
        { status: 400 }
      );
    }

    textClean = fullText.replace(/(?<!\n)\n(?!\n)/g, " ");
    if (textClean.length > 12000) {
      textClean = textClean.slice(0, 12000) + "... [truncated]";
    }

    const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

    const prompt = `You are an expert resume reviewer and ATS specialist.

Analyze the resume text and return ONLY valid single-line JSON (no markdown, no explanation, no newlines inside strings) in this exact shape:
{
  "scores": { "overall": number, "ats": number, "content": number, "skills": number, "formatting": number, "impact": number },
  "strengths": string[],
  "problems": string[],
  "suggestions": [ { "title": string, "detail": string, "before": string, "after": string } ],
  "skills": string[]
}

Rules:
- Score consistently from 0-100. ${
      strictness === "strict"
        ? "Be strict: penalize generic bullets, missing metrics and weak formatting."
        : strictness === "lenient"
          ? "Be encouraging: focus on the big wins and don't over-penalize small issues."
          : "Use a balanced, standard level of strictness."
    }
- overall must equal round(ats*0.25 + content*0.2 + skills*0.2 + formatting*0.15 + impact*0.2).
- strengths: 3-6 items, based on actual resume content (no generic filler).
- problems: 3-6 items, based on actual resume content.
- suggestions: 4-8 items, each with title and detail; include before/after rewritten bullet when a bullet is weak.
- skills: extracted skills list.
- Return ONLY JSON.

Resume:
${textClean}
`;

    let parsed: AnalysisResult | null = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const content = attempt === 0 ? prompt : prompt + "\n\nYour previous response was invalid JSON. Return ONLY valid single-line JSON now.";
        const response = await client.chat.completions.create({
          model: "openai/gpt-oss-20b",
          messages: [{ role: "user", content }],
          temperature: 0,
        });
        const raw = response.choices[0]?.message?.content || "";
        const cleaned = raw.replace(/```json/gi, "").replace(/```/g, "").trim();
        const match = cleaned.match(/\{[\s\S]*\}/);
        let jsonStr = match ? match[0] : cleaned;
        // sanitize common issues
        jsonStr = jsonStr.replace(/,\s*([}\]])/g, "$1");
        jsonStr = jsonStr.replace(/\n/g, "\\n").replace(/\r/g, "");
        const data = JSON.parse(jsonStr);
        parsed = analysisSchema.parse(data);
        break;
      } catch (e) {
        if (attempt === 1) throw e;
      }
    }

    if (!parsed) {
      throw new Error("Failed to parse AI response");
    }

    // enforce weighted overall
    parsed.scores.overall = Math.round(
      parsed.scores.ats * 0.25 +
        parsed.scores.content * 0.2 +
        parsed.scores.skills * 0.2 +
        parsed.scores.formatting * 0.15 +
        parsed.scores.impact * 0.2
    );

    // Save to DB if authenticated
    let savedId: string | null = null;
    try {
      const session = await auth.api.getSession({ headers: await headers() });
      if (session?.user?.id && saveHistory) {
        savedId = crypto.randomUUID();
        await query(
          `INSERT INTO resume_analyses
             (id, user_id, file_name, overall_score, ats_score, content_score,
              skills_score, formatting_score, impact_score, data, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
          [
            savedId,
            session.user.id,
            file?.name ?? null,
            parsed.scores.overall,
            parsed.scores.ats,
            parsed.scores.content,
            parsed.scores.skills,
            parsed.scores.formatting,
            parsed.scores.impact,
            JSON.stringify(parsed),
            new Date().toISOString(),
          ]
        );
      }
    } catch (e) {
      // don't fail request if save fails
      console.error("Failed to save analysis:", e);
    }

    return NextResponse.json({ result: parsed, text: textClean, id: savedId });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Server error" }, { status: 500 });
  }
}
