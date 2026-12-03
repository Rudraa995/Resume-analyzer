import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { query } from "@/lib/db";

export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const rows = await query(
      `SELECT id, title, template, updated_at
         FROM resumes
        WHERE user_id = $1
        ORDER BY updated_at DESC`,
      [session.user.id]
    );
    return NextResponse.json(rows);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { title, data, template } = await req.json();
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await query(
      `INSERT INTO resumes
         (id, user_id, title, data, template, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        id,
        session.user.id,
        title || "Untitled Resume",
        JSON.stringify(data || {}),
        template || "classic",
        now,
        now,
      ]
    );
    return NextResponse.json({ id, title, template, updated_at: now });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message }, { status: 500 });
  }
}
