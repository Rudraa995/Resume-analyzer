/**
 * Shared settings constants and defaults.
 * Safe to import from both client components and server code.
 */

export const THEMES = ["light", "dark", "system"] as const;
export const DENSITIES = ["comfortable", "compact"] as const;
export const ACCENTS = ["neutral", "blue", "violet", "emerald", "amber"] as const;
export const EXPERIENCE_LEVELS = [
  "Fresher",
  "0-2 years",
  "2-5 years",
  "5+ years",
] as const;
export const RESUME_TEMPLATES = ["classic", "modern", "minimal"] as const;
export const ANALYSIS_STRICTNESS = ["lenient", "standard", "strict"] as const;
export const REWRITE_TONES = ["professional", "concise", "confident"] as const;
export const PDF_NAME_FORMATS = [
  "name_resume",
  "name_role",
  "name_date",
  "resume_date",
] as const;

export type ThemeName = (typeof THEMES)[number];
export type Density = (typeof DENSITIES)[number];
export type Accent = (typeof ACCENTS)[number];
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];
export type TemplateName = (typeof RESUME_TEMPLATES)[number];
export type Strictness = (typeof ANALYSIS_STRICTNESS)[number];
export type Tone = (typeof REWRITE_TONES)[number];
export type PdfNameFormat = (typeof PDF_NAME_FORMATS)[number];

export interface UserSettings {
  theme: ThemeName;
  density: Density;
  accent: Accent;
  targetRole: string;
  targetIndustry: string;
  defaultTemplate: TemplateName;
  analysisStrictness: Strictness;
  rewriteTone: Tone;
  saveHistory: boolean;
  deleteResumeAfterAnalysis: boolean;
  pdfNameFormat: PdfNameFormat;
  notifyAnalysisComplete: boolean;
  notifyWeeklySummary: boolean;
  notifyProductTips: boolean;
  notifySecurityAlerts: boolean;
}

export const DEFAULT_SETTINGS: UserSettings = {
  theme: "system",
  density: "comfortable",
  accent: "neutral",
  targetRole: "",
  targetIndustry: "",
  defaultTemplate: "classic",
  analysisStrictness: "standard",
  rewriteTone: "professional",
  saveHistory: true,
  deleteResumeAfterAnalysis: false,
  pdfNameFormat: "name_resume",
  notifyAnalysisComplete: true,
  notifyWeeklySummary: false,
  notifyProductTips: false,
  notifySecurityAlerts: true,
};

export const PDF_NAME_FORMAT_OPTIONS: Array<{
  value: PdfNameFormat;
  label: string;
}> = [
  { value: "name_resume", label: "Full Name_Resume" },
  { value: "name_role", label: "Full Name_Job Title" },
  { value: "name_date", label: "Full Name_YYYY-MM-DD" },
  { value: "resume_date", label: "Resume_YYYY-MM-DD" },
];

export function sanitizeFilePart(value: string): string {
  return (value || "")
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "_")
    .slice(0, 60);
}

/** Builds the PDF file name (without forcing `.pdf` twice). */
export function buildPdfFileName(
  format: string,
  fullName: string,
  jobTitle: string
): string {
  const date = new Date().toISOString().slice(0, 10);
  const name = sanitizeFilePart(fullName) || "Resume";
  const role = sanitizeFilePart(jobTitle) || "Resume";

  switch (format) {
    case "name_role":
      return `${name}_${role}.pdf`;
    case "name_date":
      return `${name}_${date}.pdf`;
    case "resume_date":
      return `Resume_${date}.pdf`;
    default:
      return `${name}_Resume.pdf`;
  }
}
