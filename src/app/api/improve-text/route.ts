import { NextRequest, NextResponse } from "next/server";
import Groq from "groq-sdk";

export async function POST(req: NextRequest) {
  try {
    const { text, tone } = await req.json();
    if (!text || text.trim().length < 5) {
      return NextResponse.json({ error: "Text too short" }, { status: 400 });
    }
    const client = new Groq({ apiKey: process.env.GROQ_API_KEY });
    const toneRule =
      tone === "concise"
        ? "Keep it concise and punchy; cut filler words."
        : tone === "confident"
          ? "Use a confident, achievement-oriented tone with strong action verbs."
          : "Use a professional, formal tone.";
    const prompt = `Rewrite the following resume bullet point to be stronger: start with an action verb, describe the task, and include a measurable result. ${toneRule} Return ONLY the rewritten sentence, no explanation.

Original: ${text}`;
    const response = await client.chat.completions.create({
      model: "openai/gpt-oss-20b",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
    });
    const improved = response.choices[0]?.message?.content?.trim() || text;
    return NextResponse.json({ improved });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Server error" }, { status: 500 });
  }
}
