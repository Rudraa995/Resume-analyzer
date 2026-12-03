import "server-only";
import { headers } from "next/headers";
import type { ZodError } from "zod";
import { auth } from "@/lib/auth";

/** Authoritative session for the current request. */
export async function getAuthSession() {
  return auth.api.getSession({ headers: await headers() });
}

export async function getAuthHeaders() {
  return headers();
}

/** Converts a zod error into a `{ field: message }` map for forms. */
export function fieldErrors(error: ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!result[key]) result[key] = issue.message;
  }
  return result;
}

/** Extracts a readable message from better-auth / generic errors. */
export function errorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null) {
    const body = (error as { body?: { message?: unknown } }).body;
    if (body && typeof body.message === "string") return body.message;
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message) return message;
  }
  return "Request failed";
}
