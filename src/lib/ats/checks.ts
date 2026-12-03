export type AtsStatus = "pass" | "warn" | "fail";

export interface AtsCheck {
  id: string;
  category: "contact" | "sections" | "structure" | "formatting" | "skills" | "experience" | "education";
  label: string;
  status: AtsStatus;
  score: number;
  maxScore: number;
  message: string;
  fix: string;
}

export interface CategoryScore {
  category: AtsCheck["category"];
  score: number; // 0-100
  maxScore: number;
  label: string;
}

const STANDARD_HEADINGS = [
  { key: "summary", names: ["summary", "objective", "profile", "about"] },
  { key: "skills", names: ["skills", "technical skills", "core competencies"] },
  { key: "experience", names: ["experience", "work experience", "internship", "employment", "professional experience"] },
  { key: "projects", names: ["projects", "personal projects", "academic projects"] },
  { key: "education", names: ["education", "academic background"] },
  { key: "certifications", names: ["certifications", "certificates", "training"] },
];

function hasRegex(text: string, regex: RegExp) {
  return regex.test(text);
}

function countWords(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function detectHeadings(text: string) {
  const lower = text.toLowerCase();
  const found: string[] = [];
  for (const h of STANDARD_HEADINGS) {
    if (h.names.some((n) => lower.includes(n))) found.push(h.key);
  }
  return found;
}

function detectNonstandardHeadings(text: string) {
  const lines = text.split(/\n/).map((l) => l.trim()).filter(Boolean);
  const nonstandard: string[] = [];
  for (const line of lines) {
    if (line.length > 0 && line.length < 40) {
      const isHeadingLike =
        line === line.toUpperCase() || /^[A-Z][a-z]+(\s+[A-Z][a-z]+)*$/.test(line);
      if (isHeadingLike) {
        const lower = line.toLowerCase();
        const isStandard = STANDARD_HEADINGS.some((h) =>
          h.names.some((n) => lower.includes(n))
        );
        if (!isStandard && !/^[0-9]/.test(line)) {
          nonstandard.push(line);
        }
      }
    }
  }
  return nonstandard;
}

function extractYears(text: string): number[] {
  const matches = text.match(/\b(19|20)\d{2}\b/g);
  return matches ? matches.map(Number) : [];
}

function isReverseChronological(text: string): boolean {
  const years = extractYears(text);
  if (years.length < 2) return true;
  // check if years generally decrease
  let desc = 0;
  for (let i = 1; i < years.length; i++) {
    if (years[i] <= years[i - 1]) desc++;
  }
  return desc / (years.length - 1) > 0.6;
}

function hasConsistentDates(text: string): boolean {
  const hasMonthYear = /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}\b/i.test(text);
  const hasNumericDate = /\b\d{1,2}[\/\-]\d{4}\b/.test(text);
  // if both present, inconsistent
  if (hasMonthYear && hasNumericDate) return false;
  return true;
}

function hasActionVerbs(text: string): boolean {
  const verbs = [
    "developed", "built", "designed", "implemented", "created", "led", "managed",
    "optimized", "improved", "analyzed", "engineered", "deployed", "automated",
    "collaborated", "delivered", "achieved", "spearheaded", "launched",
  ];
  const lines = text.split(/\n/).map((l) => l.trim()).filter(Boolean);
  let bulletCount = 0;
  let verbCount = 0;
  for (const line of lines) {
    if (/^[-•*◦▪►]/.test(line) || /^\d+\./.test(line)) {
      bulletCount++;
      const firstWord = line.replace(/^[-•*◦▪►\d.\s]+/, "").split(/\s+/)[0]?.toLowerCase();
      if (firstWord && verbs.includes(firstWord)) verbCount++;
    }
  }
  if (bulletCount === 0) return false;
  return verbCount / bulletCount >= 0.5;
}

export function runAtsChecks(
  text: string,
  meta: { fileType: string; fileSize: number }
): AtsCheck[] {
  const checks: AtsCheck[] = [];
  const lower = text.toLowerCase();
  const wordCount = countWords(text);

  // 1. File type (folded into formatting later, but separate check)
  const isPdfOrDocx = meta.fileType === "application/pdf" ||
    meta.fileType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  const hasText = text.trim().length >= 50;
  let fileScore = 0;
  let fileStatus: AtsStatus = "fail";
  let fileMsg = "Unsupported or scanned file.";
  let fileFix = "Upload a text-based PDF or DOCX.";
  if (isPdfOrDocx && hasText) {
    fileScore = 10;
    fileStatus = "pass";
    fileMsg = "File is a readable PDF/DOCX with extractable text.";
    fileFix = "No action needed.";
  } else if (isPdfOrDocx && !hasText) {
    fileScore = 0;
    fileStatus = "fail";
    fileMsg = "Scanned/image PDF detected; very little text extracted.";
    fileFix = "Upload a text-based PDF or DOCX, not a scanned image.";
  }
  checks.push({
    id: "file_type",
    category: "formatting",
    label: "File type & readability",
    status: fileStatus,
    score: fileScore,
    maxScore: 10,
    message: fileMsg,
    fix: fileFix,
  });

  // 2. Contact info
  const hasEmail = hasRegex(text, /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i);
  const hasPhone = hasRegex(text, /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
  const hasLink = hasRegex(text, /linkedin\.com|github\.com/i);
  let contactScore = 0;
  if (hasEmail) contactScore += 5;
  if (hasPhone) contactScore += 3;
  if (hasLink) contactScore += 2;
  const contactStatus: AtsStatus = contactScore >= 8 ? "pass" : contactScore >= 5 ? "warn" : "fail";
  checks.push({
    id: "contact_info",
    category: "contact",
    label: "Contact information",
    status: contactStatus,
    score: contactScore,
    maxScore: 10,
    message: `Email: ${hasEmail ? "found" : "missing"}, Phone: ${hasPhone ? "found" : "missing"}, Links: ${hasLink ? "found" : "missing"}.`,
    fix: "Add a professional email, phone number, and LinkedIn/GitHub link at the top of your resume.",
  });

  // 3. Section headings
  const foundHeadings = detectHeadings(text);
  const nonstandard = detectNonstandardHeadings(text);
  const headingScore = Math.min(10, foundHeadings.length * 2 - (nonstandard.length > 0 ? 2 : 0));
  const headingStatus: AtsStatus = headingScore >= 8 ? "pass" : headingScore >= 5 ? "warn" : "fail";
  checks.push({
    id: "section_headings",
    category: "sections",
    label: "Standard section headings",
    status: headingStatus,
    score: Math.max(0, headingScore),
    maxScore: 10,
    message: `Found: ${foundHeadings.join(", ") || "none"}. ${nonstandard.length ? "Non-standard headings: " + nonstandard.join(", ") : ""}`.trim(),
    fix: "Use standard headings: Summary, Skills, Experience, Projects, Education, Certifications. Avoid creative names like 'My Journey'.",
  });

  // 4. Structure
  let structureScore = 0;
  if (wordCount >= 300 && wordCount <= 800) structureScore += 4;
  else if (wordCount >= 200 && wordCount <= 1000) structureScore += 2;
  const isReverse = isReverseChronological(text);
  if (isReverse) structureScore += 3;
  const consistent = hasConsistentDates(text);
  if (consistent) structureScore += 3;
  const structureStatus: AtsStatus = structureScore >= 8 ? "pass" : structureScore >= 5 ? "warn" : "fail";
  checks.push({
    id: "structure",
    category: "structure",
    label: "Resume structure",
    status: structureStatus,
    score: Math.min(10, structureScore),
    maxScore: 10,
    message: `Word count: ${wordCount}. ${isReverse ? "Reverse-chronological dates detected." : "Dates may not be reverse-chronological."} ${consistent ? "Consistent date format." : "Mixed date formats detected."}`,
    fix: "Keep resume to 1-2 pages (300-800 words), use reverse-chronological order, and consistent date formats (e.g., 'Jan 2024').",
  });

  // 5. Formatting
  let formattingScore = 10 + fileScore; // base 10 + file type bonus (already 0 or 10)
  // Actually fileScore already 0 or 10, avoid double. Recompute without fileScore bonus:
  formattingScore = 10;
  const hasTable = /\t/.test(text) || /\|/.test(text) || / {4,}/.test(text);
  const hasSpecialBullets = /[★►▪◦◆●]/.test(text);
  const hasExcessiveSymbols = (text.match(/[^a-zA-Z0-9\s.,;:()\-\/@+#]/g) || []).length > 20;
  const hasPageNumbers = /page\s*\d/i.test(text);
  if (hasTable) formattingScore -= 3;
  if (hasSpecialBullets) formattingScore -= 2;
  if (hasExcessiveSymbols) formattingScore -= 2;
  if (hasPageNumbers) formattingScore -= 1;
  formattingScore = Math.max(0, Math.min(10, formattingScore));
  // include file type score
  formattingScore = Math.round((formattingScore + fileScore) / 2);
  const formattingStatus: AtsStatus = formattingScore >= 8 ? "pass" : formattingScore >= 5 ? "warn" : "fail";
  checks.push({
    id: "formatting",
    category: "formatting",
    label: "Formatting & file quality",
    status: formattingStatus,
    score: formattingScore,
    maxScore: 10,
    message: `Tables/multi-column: ${hasTable ? "detected" : "none"}. Special bullets: ${hasSpecialBullets ? "detected" : "none"}. Excessive symbols: ${hasExcessiveSymbols ? "yes" : "no"}.`,
    fix: "Use a simple single-column layout, standard bullet points (• or -), and avoid tables, images, and headers/footers.",
  });

  // 6. Skills
  const hasSkillsSection = /skills|technical skills|core competencies/i.test(text);
  const skillsMatch = text.match(/skills[\s\S]{0,300}/i);
  const skillsText = skillsMatch ? skillsMatch[0] : "";
  const skillItems = skillsText.split(/[,•\n]/).map((s) => s.trim()).filter((s) => s.length > 1 && s.length < 40);
  const skillCount = skillItems.length;
  let skillsScore = 0;
  if (hasSkillsSection) skillsScore += 5;
  if (skillCount >= 8) skillsScore += 5;
  else if (skillCount >= 5) skillsScore += 3;
  else if (skillCount >= 3) skillsScore += 1;
  const skillsStatus: AtsStatus = skillsScore >= 8 ? "pass" : skillsScore >= 5 ? "warn" : "fail";
  checks.push({
    id: "skills",
    category: "skills",
    label: "Skills section",
    status: skillsStatus,
    score: Math.min(10, skillsScore),
    maxScore: 10,
    message: `Skills section: ${hasSkillsSection ? "found" : "missing"}. Skills detected: ${skillCount}.`,
    fix: "Add a dedicated 'Skills' section listing at least 8 relevant technical skills.",
  });

  // 7. Experience
  const hasExperienceSection = /experience|internship|work history|employment/i.test(text);
  const hasDatesInExp = hasExperienceSection && /\d{4}/.test(text);
  const actionVerbs = hasActionVerbs(text);
  let expScore = 0;
  if (hasExperienceSection) expScore += 4;
  if (hasDatesInExp) expScore += 3;
  if (actionVerbs) expScore += 3;
  const expStatus: AtsStatus = expScore >= 8 ? "pass" : expScore >= 5 ? "warn" : "fail";
  checks.push({
    id: "experience",
    category: "experience",
    label: "Experience section",
    status: expStatus,
    score: Math.min(10, expScore),
    maxScore: 10,
    message: `Experience section: ${hasExperienceSection ? "found" : "missing"}. Dates: ${hasDatesInExp ? "found" : "missing"}. Action verbs: ${actionVerbs ? "yes" : "no"}.`,
    fix: "List roles with dates and bullet points starting with action verbs (e.g., 'Developed', 'Built').",
  });

  // 8. Education
  const hasDegree = /b\.?tech|bachelor|master|mba|phd|diploma|b\.?e\.?|m\.?tech/i.test(text);
  const hasInstitute = /university|college|institute|school/i.test(text);
  const hasYear = /\b(19|20)\d{2}\b/.test(text);
  let eduScore = 0;
  if (hasDegree) eduScore += 4;
  if (hasInstitute) eduScore += 3;
  if (hasYear) eduScore += 3;
  const eduStatus: AtsStatus = eduScore >= 8 ? "pass" : eduScore >= 5 ? "warn" : "fail";
  checks.push({
    id: "education",
    category: "education",
    label: "Education section",
    status: eduStatus,
    score: Math.min(10, eduScore),
    maxScore: 10,
    message: `Degree: ${hasDegree ? "found" : "missing"}, Institute: ${hasInstitute ? "found" : "missing"}, Year: ${hasYear ? "found" : "missing"}.`,
    fix: "Include degree, institute name, and graduation year in the Education section.",
  });

  return checks;
}

export function computeCategoryScores(checks: AtsCheck[]): Record<AtsCheck["category"], number> {
  const categories: AtsCheck["category"][] = ["contact", "sections", "structure", "formatting", "skills", "experience", "education"];
  const result: any = {};
  for (const cat of categories) {
    const catChecks = checks.filter((c) => c.category === cat);
    const totalScore = catChecks.reduce((a, c) => a + c.score, 0);
    const totalMax = catChecks.reduce((a, c) => a + c.maxScore, 0);
    result[cat] = totalMax > 0 ? Math.round((totalScore / totalMax) * 100) : 0;
  }
  return result;
}

export function computeAtsScore(checks: AtsCheck[], keywordScore: number): number {
  const cat = computeCategoryScores(checks);
  const overall =
    keywordScore * 0.3 +
    (cat.sections || 0) * 0.15 +
    (cat.structure || 0) * 0.1 +
    (cat.contact || 0) * 0.1 +
    (cat.formatting || 0) * 0.15 +
    (cat.skills || 0) * 0.1 +
    (cat.experience || 0) * 0.05 +
    (cat.education || 0) * 0.05;
  return Math.round(overall);
}
