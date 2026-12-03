import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { query } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { atsScore, checks, keywords, resumeName } = await req.json();
    await query(
      `INSERT INTO ats_checks
         (id, user_id, file_name, ats_score, checks, keywords, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        crypto.randomUUID(),
        session.user.id,
        typeof resumeName === "string" && resumeName ? resumeName : null,
        atsScore,
        JSON.stringify(checks),
        JSON.stringify(keywords),
        new Date().toISOString(),
      ]
    );
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message || "Server error" },
      { status: 500 }
    );
  }
}
