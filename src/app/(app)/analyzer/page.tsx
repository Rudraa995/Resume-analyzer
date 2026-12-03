"use client";

import { useState, useRef, useCallback } from "react";
import { Upload, FileText, X, Loader2, CheckCircle2, AlertCircle, Lightbulb, Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AnalysisResult } from "@/lib/analysis-schema";
import { useUserPreferences } from "@/lib/use-preferences";

const MAX_SIZE = 5 * 1024 * 1024;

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

function ScoreCard({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">{label}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className={`text-2xl font-semibold tracking-tight ${scoreColor(value)}`}>
          {value}
          <span className="text-sm text-muted-foreground ml-1">/100</span>
        </div>
        <Progress value={value} />
        <p className="text-xs text-muted-foreground">{scoreLabel(value)}</p>
      </CardContent>
    </Card>
  );
}

export default function AnalyzerPage() {
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [text, setText] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const preferences = useUserPreferences();

  const handleFile = useCallback((f: File | null) => {
    if (!f) return;
    if (f.type !== "application/pdf") {
      toast.error("Only PDF files are allowed.");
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

  async function handleAnalyze() {
    if (!file) {
      toast.error("Please upload a PDF resume first.");
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);
    setText("");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("strictness", preferences.analysisStrictness);
      form.append("saveHistory", String(preferences.saveHistory));
      const res = await fetch("/api/analyze", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analysis failed");
      setText(data.text || "");
      setResult(data.result || null);
      toast.success("Analysis complete");
    } catch (e: any) {
      setError(e.message || "Analysis failed");
      toast.error(e.message || "Analysis failed");
    } finally {
      setLoading(false);
    }
  }

  const overall = result?.scores.overall ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight font-heading">Resume Analyzer</h1>
        <p className="text-base text-muted-foreground">Upload a PDF resume to get AI-powered analysis and score.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Upload resume</CardTitle>
          <CardDescription>Drag and drop or click to select a PDF (max 5MB).</CardDescription>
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
              accept="application/pdf"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0] || null)}
            />
            <Upload className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
            <p className="text-sm font-medium">Drop your PDF here or click to browse</p>
            <p className="text-xs text-muted-foreground mt-1">PDF only, up to 5MB</p>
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

          <Button onClick={handleAnalyze} disabled={loading || !file} className="w-full">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Analyzing...
              </>
            ) : (
              "Analyze resume"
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

      {result && (
        <>
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-1 flex flex-col items-center justify-center">
              <CardHeader>
                <CardTitle className="text-sm font-medium">Overall Score</CardTitle>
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
                      strokeDasharray={`${(overall / 100) * 264} 264`}
                      className={scoreColor(overall)}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className={`text-4xl font-bold ${scoreColor(overall)}`}>{overall}</span>
                    <span className="text-xs text-muted-foreground">{scoreLabel(overall)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="lg:col-span-2 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <ScoreCard label="ATS" value={result.scores.ats} />
              <ScoreCard label="Content" value={result.scores.content} />
              <ScoreCard label="Skills" value={result.scores.skills} />
              <ScoreCard label="Formatting" value={result.scores.formatting} />
              <ScoreCard label="Impact" value={result.scores.impact} />
            </div>
          </div>

          <Tabs defaultValue="overview" className="w-full">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="suggestions">Suggestions</TabsTrigger>
              <TabsTrigger value="preview">Resume Preview</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6 mt-4">
              <div className="grid gap-6 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600" /> Resume Strengths
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {result.strengths.map((s, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-red-600" /> Problems Found
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {result.problems.map((p, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium">Extracted Skills</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {result.skills.map((s) => (
                      <Badge key={s} variant="secondary">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="suggestions" className="space-y-4 mt-4">
              {result.suggestions.map((s, i) => (
                <Card key={i}>
                  <CardHeader>
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <Lightbulb className="h-4 w-4 text-amber-500" />
                      {i + 1}. {s.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm">{s.detail}</p>
                    {(s.before || s.after) && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {s.before && (
                          <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-3">
                            <p className="text-xs font-medium text-red-600 mb-1">Before</p>
                            <p className="text-sm">{s.before}</p>
                          </div>
                        )}
                        {s.after && (
                          <div className="rounded-lg border border-green-200 dark:border-green-900 bg-green-50 dark:bg-green-950/30 p-3">
                            <p className="text-xs font-medium text-green-600 mb-1">After</p>
                            <p className="text-sm">{s.after}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </TabsContent>

            <TabsContent value="preview" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium">Resume Preview</CardTitle>
                </CardHeader>
                <CardContent>
                  <Textarea readOnly value={text} className="min-h-[300px]" />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <div className="flex justify-end">
            <Button variant="outline" onClick={() => window.print()}>
              <Download className="h-4 w-4" /> Download report
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
