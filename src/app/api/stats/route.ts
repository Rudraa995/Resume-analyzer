import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { queryOne } from "@/lib/db";

export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ count: 0, avgScore: 0, avgAtsScore: 0 });
    }

    const analyses = await queryOne<{ count: number; avg: string | null }>(
      `SELECT COUNT(*)::int AS count, AVG(overall_score) AS avg
         FROM resume_analyses
        WHERE user_id = $1`,
      [session.user.id]
    );
    const ats = await queryOne<{ avg: string | null }>(
      `SELECT AVG(ats_score) AS avg
         FROM ats_checks
        WHERE user_id = $1`,
      [session.user.id]
    );

    return NextResponse.json({
      count: analyses?.count || 0,
      avgScore: analyses?.avg ? Math.round(Number(analyses.avg)) : 0,
      avgAtsScore: ats?.avg ? Math.round(Number(ats.avg)) : 0,
    });
  } catch (e: any) {
    return NextResponse.json({
      count: 0,
      avgScore: 0,
      avgAtsScore: 0,
      error: e?.message,
    });
  }
}
