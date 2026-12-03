import { z } from "zod";

export const personalInfoSchema = z.object({
  fullName: z.string(),
  jobTitle: z.string(),
  email: z.string(),
  phone: z.string(),
  location: z.string(),
  linkedin: z.string(),
  github: z.string(),
  portfolio: z.string(),
});

export const educationSchema = z.object({
  degree: z.string(),
  institute: z.string(),
  startYear: z.string(),
  endYear: z.string(),
  cgpa: z.string(),
});

export const experienceSchema = z.object({
  role: z.string(),
  company: z.string(),
  location: z.string(),
  startDate: z.string(),
  endDate: z.string(),
  current: z.boolean(),
  bullets: z.array(z.string()),
});

export const projectSchema = z.object({
  name: z.string(),
  techStack: z.array(z.string()),
  link: z.string(),
  bullets: z.array(z.string()),
});

export const skillGroupSchema = z.object({
  category: z.string(),
  items: z.array(z.string()),
});

export const certificationSchema = z.object({
  name: z.string(),
  issuer: z.string(),
  year: z.string(),
  link: z.string(),
});

export const resumeSchema = z.object({
  personal: personalInfoSchema,
  summary: z.string(),
  education: z.array(educationSchema),
  experience: z.array(experienceSchema),
  projects: z.array(projectSchema),
  skills: z.array(skillGroupSchema),
  certifications: z.array(certificationSchema),
  achievements: z.array(z.string()),
  languages: z.array(z.object({ name: z.string(), level: z.string() })),
});

export type ResumeData = z.infer<typeof resumeSchema>;

export const emptyResume: ResumeData = {
  personal: { fullName: "", jobTitle: "", email: "", phone: "", location: "", linkedin: "", github: "", portfolio: "" },
  summary: "",
  education: [],
  experience: [],
  projects: [],
  skills: [],
  certifications: [],
  achievements: [],
  languages: [],
};
