"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { Upload, FileText, X, Loader2, CheckCircle2, AlertCircle, Lightbulb, ScanSearch } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { runAtsChecks, computeCategoryScores, computeAtsScore, type AtsCheck } from "@/lib/ats/checks";
import type { KeywordResult } from "@/lib/ats/keyword-schema";
import { useUserPreferences } from "@/lib/use-preferences";

const MAX_SIZE = 5 * 1024 * 1024;

function statusIcon(status: "pass" | "warn" | "fail") {
  if (status === "pass") return <CheckCircle2 className="h-5 w-5 text-green-600" />;
  if (status === "warn") return <AlertCircle className="h-5 w-5 text-amber-600" />;
  return <AlertCircle className="h-5 w-5 text-red-600" />;
}

function scoreColor(value: number) {
  if (value >= 80) return "text-green-600 dark:text-green-400";
  if (value >= 60) return "text-amber-600 dark:text-amber-400";
  return "text-red-600 dark:text-red-400";
}

function scoreLabel(value: number) {
  if (value >= 80) return "Excellent";
  if (value >= 60) return "Good";
  return "Needs work";
}

export default function AtsCheckerPage() {
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [targetRole, setTargetRole] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [text, setText] = useState("");
  const [checks, setChecks] = useState<AtsCheck[]>([]);
  const [keywords, setKeywords] = useState<KeywordResult | null>(null);
  const [atsScore, setAtsScore] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const preferences = useUserPreferences();
  const appliedDefaults = useRef(false);

  // Pre-fill the target role from settings, without overwriting typing.
  useEffect(() => {
    if (appliedDefaults.current || !preferences.targetRole) return;
    appliedDefaults.current = true;
    setTargetRole((current) => current || preferences.targetRole);
  }, [preferences.targetRole]);

  const handleFile = useCallback((f: File | null) => {
    if (!f) return;
    const isPdf = f.type === "application/pdf";
    const isDocx =
      f.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      f.name.endsWith(".docx");
    if (!isPdf && !isDocx) {
      toast.error("Only PDF or DOCX files are allowed.");
      return;
    }
    if (f.size > MAX_SIZE) {
      toast.error("File must be under 5MB.");
      return;
    }
    setFile(f);
    setError("");
  }, []);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files?.[0] || null);
  };

  async function handleCheck() {
    if (!file) {
      toast.error("Please upload a resume first.");
      return;
    }
    setLoading(true);
    setError("");
    setChecks([]);
    setKeywords(null);
    setAtsScore(null);
    setText("");
    try {
      // extract text
      const form = new FormData();
      form.append("file", file);
      const extRes = await fetch("/api/extract-text", { method: "POST", body: form });
      const extData = await extRes.json();
      if (!extRes.ok) throw new Error(extData.error || "Failed to extract text");
      const resumeText = extData.text;
      setText(resumeText);

      // rule-based checks
      const ruleChecks = runAtsChecks(resumeText, { fileType: file.type, fileSize: file.size });

      // AI keywords
      const kwRes = await fetch("/api/ats-keywords", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeText,
          targetRole: targetRole.trim() || undefined,
          jobDescription: jobDescription.trim() || undefined,
          strictness: preferences.analysisStrictness,
          industry: preferences.targetIndustry || undefined,
        }),
      });
      const kwData = await kwRes.json();
      if (!kwRes.ok) throw new Error(kwData.error || "Keyword analysis failed");

      const keywordResult: KeywordResult = kwData;
      setKeywords(keywordResult);

      const catScores = computeCategoryScores(ruleChecks);
      const overall = computeAtsScore(ruleChecks, keywordResult.keywordMatchScore);
      setAtsScore(overall);
      setChecks(ruleChecks);

      // save
      await fetch("/api/ats-save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          atsScore: overall,
          checks: ruleChecks,
          keywords: keywordResult,
          resumeName: file.name,
        }),
      });

      toast.success("ATS check complete");
    } catch (e: any) {
      setError(e.message || "Analysis failed");
      toast.error(e.message || "Analysis failed");
    } finally {
      setLoading(false);
    }
  }

  const catScores = checks.length ? computeCategoryScores(checks) : null;

  // top 5 fixes by score impact (maxScore - score)
  const topFixes = [...checks]
    .sort((a, b) => (b.maxScore - b.score) - (a.maxScore - a.score))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight font-heading">ATS Resume Checker</h1>
        <p className="text-base text-muted-foreground">Check how well your resume passes Applicant Tracking Systems.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Upload & options</CardTitle>
          <CardDescription>Upload a PDF or DOCX resume (max 5MB).</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
              dragOver ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50"
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0] || null)}
            />
            <Upload className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
            <p className="text-sm font-medium">Drop your PDF/DOCX here or click to browse</p>
            <p className="text-xs text-muted-foreground mt-1">PDF or DOCX, up to 5MB</p>
          </div>

          {file && (
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div className="flex items-center gap-3">
                <FileText className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm font-medium">{file.name}</p>
                  <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setFile(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="targetRole">Target job role (optional)</Label>
            <Input
              id="targetRole"
              placeholder="e.g. Python Developer"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="jd">Job description (optional)</Label>
            <Textarea
              id="jd"
              placeholder="Paste job description for keyword matching..."
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              className="min-h-[120px]"
            />
            <p className="text-xs text-muted-foreground text-right">{jobDescription.length} characters</p>
          </div>

          <Button onClick={handleCheck} disabled={loading || !file} className="w-full">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Checking...
              </>
            ) : (
              "Check ATS Compatibility"
            )}
          </Button>
        </CardContent>
      </Card>

      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-6 text-destructive text-sm">{error}</CardContent>
        </Card>
      )}

      {loading && (
        <div className="space-y-4">
          <Skeleton className="h-40 w-full" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
          <Skeleton className="h-64 w-full" />
        </div>
      )}

      {atsScore !== null && checks.length > 0 && (
        <>
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-1 flex flex-col items-center justify-center">
              <CardHeader>
                <CardTitle className="text-sm font-medium">ATS Compatibility</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col items-center">
                <div className="relative h-40 w-40">
                  <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                    <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="8" className="text-muted" />
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="8"
                      strokeDasharray={`${(atsScore / 100) * 264} 264`}
                      className={scoreColor(atsScore)}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className={`text-4xl font-bold ${scoreColor(atsScore)}`}>{atsScore}%</span>
                    <span className="text-xs text-muted-foreground">{scoreLabel(atsScore)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="lg:col-span-2 space-y-2">
              <h2 className="text-sm font-medium">Category contribution</h2>
              {catScores && (
                <div className="grid gap-2 sm:grid-cols-2">
                  {Object.entries(catScores).map(([cat, val]) => (
                    <div key={cat} className="flex items-center justify-between text-sm">
                      <span className="capitalize">{cat}</span>
                      <span className="font-medium">{val}%</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between text-sm font-semibold border-t pt-2">
                    <span>Keywords (AI)</span>
                    <span>{keywords?.keywordMatchScore ?? 0}% × 30%</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {checks.map((c) => (
              <Card key={c.id}>
                <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                  <CardTitle className="text-sm font-medium">{c.label}</CardTitle>
                  {statusIcon(c.status)}
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>Score</span>
                    <span className="font-medium">{c.score}/{c.maxScore}</span>
                  </div>
                  <Progress value={(c.score / c.maxScore) * 100} />
                  <p className="text-xs text-muted-foreground">{c.message}</p>
                  <p className="text-xs text-amber-600 dark:text-amber-400">Fix: {c.fix}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {keywords && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium">Keywords</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-sm font-medium mb-2 text-green-600">Found keywords</p>
                    <div className="flex flex-wrap gap-2">
                      {keywords.foundKeywords.map((k) => (
                        <Badge key={k} className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                          {k}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-medium mb-2 text-red-600">Missing keywords</p>
                    <div className="flex flex-wrap gap-2">
                      {keywords.missingKeywords.map((k) => (
                        <Badge key={k} className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
                          {k}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-medium mb-2 text-amber-600">Recommended keywords</p>
                    <ul className="space-y-2">
                      {keywords.recommendedKeywords.map((r, i) => (
                        <li key={i} className="text-sm">
                          <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 mr-2">
                            {r.keyword}
                          </Badge>
                          <span className="text-muted-foreground">{r.reason} — add in {r.section}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium">Top 5 fixes</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {topFixes.map((c, i) => (
                      <li key={c.id} className="text-sm flex gap-2">
                        <span className="font-medium">{i + 1}.</span>
                        <span>{c.fix}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
}
