import { z } from "zod";
import {
  ACCENTS,
  ANALYSIS_STRICTNESS,
  DENSITIES,
  EXPERIENCE_LEVELS,
  PDF_NAME_FORMATS,
  RESUME_TEMPLATES,
  REWRITE_TONES,
  THEMES,
} from "@/lib/settings-defaults";

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const optionalUrl = z
  .string()
  .trim()
  .max(200, "URL is too long")
  .refine((value) => value === "" || isHttpUrl(value), {
    message: "Enter a valid URL starting with http:// or https://",
  });

const optionalPhone = z
  .string()
  .trim()
  .max(20, "Phone number is too long")
  .refine(
    (value) => value === "" || /^[+()\d\s-]{7,20}$/.test(value),
    "Use digits, spaces, +, -, or parentheses"
  )
  .refine(
    (value) => value === "" || (value.match(/\d/g) || []).length >= 7,
    "Enter at least 7 digits"
  );

const avatarSchema = z
  .string()
  .max(3_000_000, "Image is too large (max 2MB)")
  .refine(
    (value) =>
      value === "" ||
      /^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/.test(value),
    "Use a JPG, PNG or WebP image"
  )
  .nullable();

export const profileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name is too long"),
  phone: optionalPhone,
  location: z.string().trim().max(80, "Location is too long"),
  jobTitle: z.string().trim().max(80, "Job title is too long"),
  targetRole: z.string().trim().max(80, "Target role is too long"),
  experienceLevel: z.union([z.enum(EXPERIENCE_LEVELS), z.literal("")]),
  linkedin: optionalUrl,
  github: optionalUrl,
  portfolio: optionalUrl,
  avatar: avatarSchema.optional(),
});

export type ProfileValues = z.infer<typeof profileSchema>;

export const preferencesSchema = z.object({
  targetRole: z.string().trim().max(80, "Target role is too long"),
  targetIndustry: z.string().trim().max(80, "Industry is too long"),
  defaultTemplate: z.enum(RESUME_TEMPLATES),
  analysisStrictness: z.enum(ANALYSIS_STRICTNESS),
  rewriteTone: z.enum(REWRITE_TONES),
  saveHistory: z.boolean(),
  deleteResumeAfterAnalysis: z.boolean(),
  pdfNameFormat: z.enum(PDF_NAME_FORMATS),
});

export type PreferencesValues = z.infer<typeof preferencesSchema>;

export const appearanceSchema = z.object({
  theme: z.enum(THEMES),
  density: z.enum(DENSITIES),
  accent: z.enum(ACCENTS),
});

export type AppearanceValues = z.infer<typeof appearanceSchema>;

export const notificationsSchema = z.object({
  notifyAnalysisComplete: z.boolean(),
  notifyWeeklySummary: z.boolean(),
  notifyProductTips: z.boolean(),
  notifySecurityAlerts: z.boolean(),
});

export type NotificationsValues = z.infer<typeof notificationsSchema>;

export const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: z
      .string()
      .min(8, "Use at least 8 characters")
      .max(72, "Password is too long"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must be different",
    path: ["newPassword"],
  });

export type PasswordValues = z.infer<typeof passwordSchema>;

export const passwordPayloadSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(72),
});

export const deleteAccountSchema = z.object({
  email: z.string().email(),
});
