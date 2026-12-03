import { NextRequest, NextResponse } from "next/server";
import Groq from "groq-sdk";
import { keywordSchema } from "@/lib/ats/keyword-schema";

export async function POST(req: NextRequest) {
  try {
    const {
      resumeText,
      targetRole,
      jobDescription,
      strictness,
      industry,
    } = await req.json();
    if (!resumeText || resumeText.trim().length < 50) {
      return NextResponse.json({ error: "Resume text too short" }, { status: 400 });
    }

    const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

    const context = jobDescription?.trim()
      ? `Job Description:\n${jobDescription}`
      : targetRole?.trim()
      ? `Target Role: ${targetRole}`
      : "Infer the target role from the resume.";

    const industryLine = industry?.trim() ? `Industry: ${industry}` : "";
    const matchingRule =
      strictness === "strict"
        ? "Apply strict matching: only count exact or near-exact keywords."
        : strictness === "lenient"
          ? "Apply lenient matching: accept synonyms and closely related tools."
          : "Apply standard matching: accept common synonyms.";

    const prompt = `You are an ATS keyword analyst.

Given the resume and target context, return ONLY valid single-line JSON (no markdown) in this exact shape:
{
  "keywordMatchScore": number (0-100),
  "foundKeywords": string[],
  "missingKeywords": string[],
  "recommendedKeywords": [ { "keyword": string, "reason": string, "section": string } ]
}

Rules:
- Keywords must be role-relevant (skills, tools, frameworks, methodologies). No generic words.
- ${matchingRule}
- foundKeywords: important keywords present in the resume.
- missingKeywords: important keywords absent from the resume (max 8).
- recommendedKeywords: where to add each missing keyword (section name), max 8.
- Return single-line JSON only.

${context}
${industryLine}

Resume:
${resumeText.slice(0, 2000)}
`;

    let parsed: any = null;
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const response = await client.chat.completions.create({
            model: "openai/gpt-oss-20b",
            messages: [{ role: "user", content: prompt }],
            temperature: 0.2,
          });
          const raw = response.choices[0]?.message?.content || "";
          const cleaned = raw.replace(/```json/gi, "").replace(/```/g, "").trim();
          const match = cleaned.match(/\{[\s\S]*\}/);
          let jsonStr = match ? match[0] : cleaned;
          jsonStr = jsonStr.replace(/,\s*([}\]])/g, "$1");
          jsonStr = jsonStr.replace(/\n/g, "\\n").replace(/\r/g, "");
          const data = JSON.parse(jsonStr);
          parsed = keywordSchema.parse(data);
          break;
        } catch (e) {
          if (attempt === 2) throw e;
        }
      }
    } catch (e) {
      parsed = {
        keywordMatchScore: 50,
        foundKeywords: [],
        missingKeywords: [],
        recommendedKeywords: [],
      };
    }

    if (!parsed) {
      parsed = {
        keywordMatchScore: 50,
        foundKeywords: [],
        missingKeywords: [],
        recommendedKeywords: [],
      };
    }
    return NextResponse.json(parsed);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Server error" }, { status: 500 });
  }
}
