import "server-only";
import { Pool, type PoolClient, type QueryResultRow } from "pg";

const globalForDb = globalThis as unknown as {
  __resumeAnalyzerPool?: Pool;
  __resumeAnalyzerReady?: Promise<void>;
};

/** Shared Postgres pool (Supabase). */
export function getPool(): Pool {
  if (!globalForDb.__resumeAnalyzerPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is not set");
    }
    globalForDb.__resumeAnalyzerPool = new Pool({
      connectionString,
      max: 8,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 15_000,
      ssl: { rejectUnauthorized: false },
    });
  }
  return globalForDb.__resumeAnalyzerPool;
}

/**
 * Full schema: Better Auth tables + app tables.
 * All statements are idempotent so this can run on every cold start.
 */
const SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS "user" (
    "id" text NOT NULL PRIMARY KEY,
    "name" text NOT NULL,
    "email" text NOT NULL UNIQUE,
    "emailVerified" boolean NOT NULL DEFAULT false,
    "image" text,
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now()
  );

  CREATE TABLE IF NOT EXISTS "session" (
    "id" text NOT NULL PRIMARY KEY,
    "expiresAt" timestamptz NOT NULL,
    "token" text NOT NULL UNIQUE,
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now(),
    "ipAddress" text,
    "userAgent" text,
    "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS idx_session_user ON "session"("userId");

  CREATE TABLE IF NOT EXISTS "account" (
    "id" text NOT NULL PRIMARY KEY,
    "accountId" text NOT NULL,
    "providerId" text NOT NULL,
    "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
    "accessToken" text,
    "refreshToken" text,
    "idToken" text,
    "accessTokenExpiresAt" timestamptz,
    "refreshTokenExpiresAt" timestamptz,
    "scope" text,
    "password" text,
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS idx_account_user ON "account"("userId");

  CREATE TABLE IF NOT EXISTS "verification" (
    "id" text NOT NULL PRIMARY KEY,
    "identifier" text NOT NULL,
    "value" text NOT NULL,
    "expiresAt" timestamptz NOT NULL,
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS idx_verification_identifier ON "verification"("identifier");

  CREATE TABLE IF NOT EXISTS resume_analyses (
    id text NOT NULL PRIMARY KEY,
    user_id text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
    file_name text,
    overall_score integer,
    ats_score integer,
    content_score integer,
    skills_score integer,
    formatting_score integer,
    impact_score integer,
    data text NOT NULL,
    created_at text NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_resume_analyses_user
    ON resume_analyses (user_id, created_at DESC);

  CREATE TABLE IF NOT EXISTS ats_checks (
    id text NOT NULL PRIMARY KEY,
    user_id text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
    file_name text,
    ats_score integer,
    checks text NOT NULL,
    keywords text NOT NULL,
    created_at text NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_ats_checks_user
    ON ats_checks (user_id, created_at DESC);

  CREATE TABLE IF NOT EXISTS jd_matches (
    id text NOT NULL PRIMARY KEY,
    user_id text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
    resume_name text,
    job_title text,
    match_score integer,
    data text NOT NULL,
    created_at text NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_jd_matches_user
    ON jd_matches (user_id, created_at DESC);

  CREATE TABLE IF NOT EXISTS resumes (
    id text NOT NULL PRIMARY KEY,
    user_id text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
    title text NOT NULL,
    data text NOT NULL,
    template text NOT NULL DEFAULT 'classic',
    created_at text NOT NULL,
    updated_at text NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_resumes_user
    ON resumes (user_id, updated_at DESC);

  CREATE TABLE IF NOT EXISTS user_settings (
    user_id text NOT NULL PRIMARY KEY REFERENCES "user"("id") ON DELETE CASCADE,
    theme text NOT NULL DEFAULT 'system',
    density text NOT NULL DEFAULT 'comfortable',
    accent text NOT NULL DEFAULT 'neutral',
    target_role text NOT NULL DEFAULT '',
    target_industry text NOT NULL DEFAULT '',
    default_template text NOT NULL DEFAULT 'classic',
    analysis_strictness text NOT NULL DEFAULT 'standard',
    rewrite_tone text NOT NULL DEFAULT 'professional',
    save_history boolean NOT NULL DEFAULT true,
    delete_resume_after_analysis boolean NOT NULL DEFAULT false,
    pdf_name_format text NOT NULL DEFAULT 'name_resume',
    notify_analysis_complete boolean NOT NULL DEFAULT true,
    notify_weekly_summary boolean NOT NULL DEFAULT false,
    notify_product_tips boolean NOT NULL DEFAULT false,
    notify_security_alerts boolean NOT NULL DEFAULT true,
    updated_at text NOT NULL
  );

  CREATE TABLE IF NOT EXISTS user_profile (
    user_id text NOT NULL PRIMARY KEY REFERENCES "user"("id") ON DELETE CASCADE,
    phone text NOT NULL DEFAULT '',
    location text NOT NULL DEFAULT '',
    job_title text NOT NULL DEFAULT '',
    target_role text NOT NULL DEFAULT '',
    experience_level text NOT NULL DEFAULT '',
    linkedin text NOT NULL DEFAULT '',
    github text NOT NULL DEFAULT '',
    portfolio text NOT NULL DEFAULT '',
    avatar_url text,
    updated_at text NOT NULL
  );
`;

export async function ensureSchema(): Promise<void> {
  await getPool().query(SCHEMA_SQL);
}

/** Runs the schema bootstrap once per process. */
export function dbReady(): Promise<void> {
  if (!globalForDb.__resumeAnalyzerReady) {
    globalForDb.__resumeAnalyzerReady = ensureSchema().catch((error) => {
      globalForDb.__resumeAnalyzerReady = undefined;
      throw error;
    });
  }
  return globalForDb.__resumeAnalyzerReady;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  await dbReady();
  const result = await getPool().query<T>(text, params);
  return result.rows;
}

export async function queryOne<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  await dbReady();
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
