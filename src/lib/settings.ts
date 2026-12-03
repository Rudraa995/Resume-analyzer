import "server-only";
import { query, queryOne, withTransaction } from "@/lib/db";
import { DEFAULT_SETTINGS, type UserSettings } from "@/lib/settings-defaults";

type Row = Record<string, unknown>;

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function bool(value: unknown, fallback: boolean): boolean {
  if (value === null || value === undefined) return fallback;
  return value === 1 || value === true || value === "1";
}

function mapSettings(row: Row): UserSettings {
  return {
    theme:
      (text(row.theme, DEFAULT_SETTINGS.theme) as UserSettings["theme"]) ??
      DEFAULT_SETTINGS.theme,
    density:
      (text(row.density, DEFAULT_SETTINGS.density) as UserSettings["density"]) ??
      DEFAULT_SETTINGS.density,
    accent:
      (text(row.accent, DEFAULT_SETTINGS.accent) as UserSettings["accent"]) ??
      DEFAULT_SETTINGS.accent,
    targetRole: text(row.target_role),
    targetIndustry: text(row.target_industry),
    defaultTemplate:
      (text(
        row.default_template,
        DEFAULT_SETTINGS.defaultTemplate
      ) as UserSettings["defaultTemplate"]) ?? DEFAULT_SETTINGS.defaultTemplate,
    analysisStrictness:
      (text(
        row.analysis_strictness,
        DEFAULT_SETTINGS.analysisStrictness
      ) as UserSettings["analysisStrictness"]) ??
      DEFAULT_SETTINGS.analysisStrictness,
    rewriteTone:
      (text(
        row.rewrite_tone,
        DEFAULT_SETTINGS.rewriteTone
      ) as UserSettings["rewriteTone"]) ?? DEFAULT_SETTINGS.rewriteTone,
    saveHistory: bool(row.save_history, DEFAULT_SETTINGS.saveHistory),
    deleteResumeAfterAnalysis: bool(
      row.delete_resume_after_analysis,
      DEFAULT_SETTINGS.deleteResumeAfterAnalysis
    ),
    pdfNameFormat:
      (text(
        row.pdf_name_format,
        DEFAULT_SETTINGS.pdfNameFormat
      ) as UserSettings["pdfNameFormat"]) ?? DEFAULT_SETTINGS.pdfNameFormat,
    notifyAnalysisComplete: bool(
      row.notify_analysis_complete,
      DEFAULT_SETTINGS.notifyAnalysisComplete
    ),
    notifyWeeklySummary: bool(
      row.notify_weekly_summary,
      DEFAULT_SETTINGS.notifyWeeklySummary
    ),
    notifyProductTips: bool(
      row.notify_product_tips,
      DEFAULT_SETTINGS.notifyProductTips
    ),
    notifySecurityAlerts: true,
  };
}

/** Reads the user's settings, falling back to defaults when no row exists. */
export async function getUserSettings(userId: string): Promise<UserSettings> {
  const row = await queryOne<Row>(
    "SELECT * FROM user_settings WHERE user_id = $1",
    [userId]
  );
  if (!row) return { ...DEFAULT_SETTINGS };
  return mapSettings(row);
}

/** Merges a partial update into the stored settings (upsert). */
export async function updateUserSettings(
  userId: string,
  patch: Partial<UserSettings>
): Promise<UserSettings> {
  const next: UserSettings = {
    ...(await getUserSettings(userId)),
    ...patch,
    // Security alerts are mandatory.
    notifySecurityAlerts: true,
  };
  const now = new Date().toISOString();

  await query(
    `INSERT INTO user_settings (
      user_id, theme, density, accent, target_role, target_industry,
      default_template, analysis_strictness, rewrite_tone, save_history,
      delete_resume_after_analysis, pdf_name_format,
      notify_analysis_complete, notify_weekly_summary, notify_product_tips,
      notify_security_alerts, updated_at
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
      $11, $12, $13, $14, $15, $16, $17
    )
    ON CONFLICT (user_id) DO UPDATE SET
      theme = EXCLUDED.theme,
      density = EXCLUDED.density,
      accent = EXCLUDED.accent,
      target_role = EXCLUDED.target_role,
      target_industry = EXCLUDED.target_industry,
      default_template = EXCLUDED.default_template,
      analysis_strictness = EXCLUDED.analysis_strictness,
      rewrite_tone = EXCLUDED.rewrite_tone,
      save_history = EXCLUDED.save_history,
      delete_resume_after_analysis = EXCLUDED.delete_resume_after_analysis,
      pdf_name_format = EXCLUDED.pdf_name_format,
      notify_analysis_complete = EXCLUDED.notify_analysis_complete,
      notify_weekly_summary = EXCLUDED.notify_weekly_summary,
      notify_product_tips = EXCLUDED.notify_product_tips,
      notify_security_alerts = EXCLUDED.notify_security_alerts,
      updated_at = EXCLUDED.updated_at`,
    [
      userId,
      next.theme,
      next.density,
      next.accent,
      next.targetRole,
      next.targetIndustry,
      next.defaultTemplate,
      next.analysisStrictness,
      next.rewriteTone,
      next.saveHistory,
      next.deleteResumeAfterAnalysis,
      next.pdfNameFormat,
      next.notifyAnalysisComplete,
      next.notifyWeeklySummary,
      next.notifyProductTips,
      true,
      now,
    ]
  );

  return next;
}

/* ------------------------------------------------------------------ */
/* Profile                                                             */
/* ------------------------------------------------------------------ */

export interface ProfileData {
  fullName: string;
  email: string;
  emailVerified: boolean;
  phone: string;
  location: string;
  jobTitle: string;
  targetRole: string;
  experienceLevel: string;
  linkedin: string;
  github: string;
  portfolio: string;
  avatar: string | null;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
}

export async function getUserProfile(user: SessionUser): Promise<ProfileData> {
  const row = await queryOne<Row>(
    "SELECT * FROM user_profile WHERE user_id = $1",
    [user.id]
  );

  return {
    fullName: user.name || "",
    email: user.email,
    emailVerified: Boolean(user.emailVerified),
    phone: text(row?.phone),
    location: text(row?.location),
    jobTitle: text(row?.job_title),
    targetRole: text(row?.target_role),
    experienceLevel: text(row?.experience_level),
    linkedin: text(row?.linkedin),
    github: text(row?.github),
    portfolio: text(row?.portfolio),
    avatar: user.image || text(row?.avatar_url) || null,
  };
}

export async function saveUserProfile(
  userId: string,
  data: Omit<ProfileData, "email" | "emailVerified" | "fullName">
): Promise<void> {
  const now = new Date().toISOString();
  await query(
    `INSERT INTO user_profile (
      user_id, phone, location, job_title, target_role, experience_level,
      linkedin, github, portfolio, avatar_url, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
    ON CONFLICT (user_id) DO UPDATE SET
      phone = EXCLUDED.phone,
      location = EXCLUDED.location,
      job_title = EXCLUDED.job_title,
      target_role = EXCLUDED.target_role,
      experience_level = EXCLUDED.experience_level,
      linkedin = EXCLUDED.linkedin,
      github = EXCLUDED.github,
      portfolio = EXCLUDED.portfolio,
      avatar_url = EXCLUDED.avatar_url,
      updated_at = EXCLUDED.updated_at`,
    [
      userId,
      data.phone,
      data.location,
      data.jobTitle,
      data.targetRole,
      data.experienceLevel,
      data.linkedin,
      data.github,
      data.portfolio,
      data.avatar,
      now,
    ]
  );
}

/* ------------------------------------------------------------------ */
/* Account deletion                                                    */
/* ------------------------------------------------------------------ */

const USER_OWNED_TABLES = [
  "resume_analyses",
  "ats_checks",
  "jd_matches",
  "resumes",
  "user_settings",
  "user_profile",
];

/**
 * Deletes every record owned by the user, then the user itself.
 * Sessions and accounts are removed explicitly (FK cascade is also on).
 */
export async function deleteUserAccount(
  userId: string,
  email: string
): Promise<void> {
  await withTransaction(async (client) => {
    for (const table of USER_OWNED_TABLES) {
      await client.query(`DELETE FROM ${table} WHERE user_id = $1`, [userId]);
    }
    await client.query('DELETE FROM "session" WHERE "userId" = $1', [userId]);
    await client.query('DELETE FROM "account" WHERE "userId" = $1', [userId]);
    await client.query('DELETE FROM "verification" WHERE identifier = $1', [
      email,
    ]);
    await client.query('DELETE FROM "user" WHERE id = $1', [userId]);
  });
}
