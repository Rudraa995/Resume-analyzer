"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Check, Plus, Trash2, ArrowUp, ArrowDown, FileDown, Eye, Sparkles, Loader2, ScanSearch } from "lucide-react";
import { resumeSchema, emptyResume, type ResumeData } from "@/lib/resume-schema";
import { ResumePDF } from "@/components/resume-pdf";
import { pdf } from "@react-pdf/renderer";
import { useUserPreferences } from "@/lib/use-preferences";
import { buildPdfFileName } from "@/lib/settings-defaults";

type FormValues = z.infer<typeof resumeSchema>;

/** Renders one layout only, so the editor is never mounted twice. */
function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);
  return isDesktop;
}

export default function ResumeEditorPage() {
  const params = useParams();
  const id = params?.id as string;
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("Untitled Resume");
  const [template, setTemplate] = useState("classic");
  const [resumeText, setResumeText] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [improving, setImproving] = useState<string | null>(null);
  const [improveBefore, setImproveBefore] = useState("");
  const [improveAfter, setImproveAfter] = useState("");
  const [improveCallback, setImproveCallback] = useState<((v: string) => void) | null>(null);
  const [showImprove, setShowImprove] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const isDesktop = useIsDesktop();
  const preferences = useUserPreferences();
  const saveTimer = useRef<any>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(resumeSchema),
    defaultValues: emptyResume,
  });

  const { control, register, watch, setValue } = form;
  const education = useFieldArray({ control, name: "education" });
  const experience = useFieldArray({ control, name: "experience" });
  const projects = useFieldArray({ control, name: "projects" });
  const skills = useFieldArray({ control, name: "skills" });
  const certifications = useFieldArray({ control, name: "certifications" });
  // achievements managed manually (string array)
  const languages = useFieldArray({ control, name: "languages" });

  useEffect(() => {
    fetch(`/api/resumes/${id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) throw new Error(d.error);
        setTitle(d.title);
        setTemplate(d.template || "classic");
        const loaded = d.data || {};
        form.reset({
          ...emptyResume,
          ...loaded,
          personal: { ...emptyResume.personal, ...(loaded.personal || {}) },
        });
        setLoading(false);
      })
      .catch(() => {
        toast.error("Failed to load resume");
        router.push("/resume-builder");
      });
  }, [id, form, router]);

  const values = watch();

  // autosave
  useEffect(() => {
    if (loading) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      save(false);
    }, 1500);
    return () => clearTimeout(saveTimer.current);
  }, [values, loading]);

  async function save(showToast = true) {
    try {
      await fetch(`/api/resumes/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, data: form.getValues(), template }),
      });
      if (showToast) toast.success("Saved");
    } catch {
      toast.error("Save failed");
    }
  }

  async function downloadPdf() {
    try {
      const data = form.getValues();
      const blob = await pdf(<ResumePDF data={data} template={template} />).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = buildPdfFileName(
        preferences.pdfNameFormat,
        data.personal.fullName,
        data.personal.jobTitle
      );
      a.click();
      URL.revokeObjectURL(url);
      toast.success("PDF downloaded");
    } catch (e: any) {
      toast.error(e.message || "Download failed");
      window.print();
    }
  }

  function generateText(data: FormValues): string {
    const p = data.personal;
    let t = `${p.fullName}\n${p.jobTitle}\n${p.email} | ${p.phone} | ${p.location}\n${p.linkedin} ${p.github} ${p.portfolio}\n\n`;
    if (data.summary) t += `Summary\n${data.summary}\n\n`;
    if ((data.skills?.length || 0)) {
      t += "Skills\n";
      data.skills.forEach((g) => { t += `${g.category}: ${g.items.join(", ")}\n`; });
      t += "\n";
    }
    if (data.experience.length) {
      t += "Experience\n";
      data.experience.forEach((e) => {
        t += `${e.role} - ${e.company} (${e.startDate} - ${e.current ? "Present" : e.endDate})\n`;
        e.bullets.forEach((b) => { t += `• ${b}\n`; });
      });
      t += "\n";
    }
    if (data.projects.length) {
      t += "Projects\n";
      data.projects.forEach((pr) => {
        t += `${pr.name} (${pr.techStack.join(", ")})\n`;
        pr.bullets.forEach((b) => { t += `• ${b}\n`; });
      });
      t += "\n";
    }
    if (data.education.length) {
      t += "Education\n";
      data.education.forEach((ed) => { t += `${ed.degree} - ${ed.institute} (${ed.startYear}-${ed.endYear}) ${ed.cgpa ? "CGPA: " + ed.cgpa : ""}\n`; });
      t += "\n";
    }
    if (data.certifications.length) {
      t += "Certifications\n";
      data.certifications.forEach((c) => { t += `${c.name} - ${c.issuer} (${c.year})\n`; });
      t += "\n";
    }
    if (data.achievements.length) {
      t += "Achievements\n";
      data.achievements.forEach((a) => { t += `• ${a}\n`; });
      t += "\n";
    }
    if (data.languages.length) {
      t += "Languages\n";
      data.languages.forEach((l) => { t += `${l.name} (${l.level})\n`; });
    }
    return t;
  }

  async function analyzeResume() {
    const data = form.getValues();
    const text = generateText(data);
    setResumeText(text);
    setAnalyzing(true);
    try {
      const formd = new FormData();
      formd.append("text", text);
      const res = await fetch("/api/analyze", { method: "POST", body: formd });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      setAnalysisResult(d.result);
      toast.success("Analysis complete");
    } catch (e: any) {
      toast.error(e.message || "Analysis failed");
    } finally {
      setAnalyzing(false);
    }
  }

  async function improveText(original: string, onAccept: (v: string) => void) {
    setImproving(original);
    setImproveCallback(() => onAccept);
    setImproveBefore(original);
    setImproveAfter("");
    setShowImprove(true);
    try {
      const res = await fetch("/api/improve-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: original, tone: preferences.rewriteTone }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      setImproveAfter(d.improved);
      setImproving(null);
    } catch (e: any) {
      toast.error(e.message || "Failed to improve");
      setImproving(null);
      setShowImprove(false);
    }
  }

  if (loading) return <div className="text-muted-foreground">Loading...</div>;

  const data = values;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} className="w-64" />
          <Select value={template} onValueChange={(v: string | null) => setTemplate(v || "classic")}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="classic">Classic</SelectItem>
              <SelectItem value="modern">Modern</SelectItem>
              <SelectItem value="minimal">Minimal</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => save(true)}>Save</Button>
          <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
            <Button variant="outline" onClick={() => setPreviewOpen(true)}>
              <Eye className="h-4 w-4" /> Preview
            </Button>
            <DialogContent className="max-w-4xl">
              <DialogHeader>
                <DialogTitle>Resume Preview</DialogTitle>
              </DialogHeader>
              <div className="bg-white text-black p-6 max-h-[70vh] overflow-auto">
                <ResumePreview data={data} />
              </div>
            </DialogContent>
          </Dialog>
          <Button onClick={downloadPdf}>
            <FileDown className="h-4 w-4" /> Download PDF
          </Button>
          <Button variant="secondary" onClick={analyzeResume} disabled={analyzing}>
            {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanSearch className="h-4 w-4" />} Analyze
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {isDesktop ? (
          <>
            {/* Desktop: editor + live preview */}
            <EditorForm
              form={form}
              education={education}
              experience={experience}
              projects={projects}
              skills={skills}
              certifications={certifications}
              achievements={null}
              languages={languages}
              improveText={improveText}
            />
            <div className="rounded-lg bg-white p-6 text-black shadow-sm">
              <ResumePreview data={data} />
            </div>
          </>
        ) : (
          /* Mobile: tabs, still a single editor instance */
          <Tabs defaultValue="edit" className="lg:hidden">
            <TabsList className="w-full">
              <TabsTrigger value="edit" className="flex-1">
                Edit
              </TabsTrigger>
              <TabsTrigger value="preview" className="flex-1">
                Preview
              </TabsTrigger>
            </TabsList>
            <TabsContent value="edit">
              <EditorForm
                form={form}
                education={education}
                experience={experience}
                projects={projects}
                skills={skills}
                certifications={certifications}
                achievements={null}
                languages={languages}
                improveText={improveText}
              />
            </TabsContent>
            <TabsContent value="preview">
              <div className="rounded-lg bg-white p-6 text-black">
                <ResumePreview data={data} />
              </div>
            </TabsContent>
          </Tabs>
        )}
      </div>

      {analysisResult && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Analysis result</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">Overall score: {analysisResult.scores?.overall ?? "—"} / 100</p>
          </CardContent>
        </Card>
      )}

      <Dialog open={showImprove} onOpenChange={setShowImprove}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Improve text</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1">Before</p>
              <p className="text-sm border rounded p-2">{improveBefore}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1">After</p>
              <p className="text-sm border rounded p-2">{improving ? "Loading..." : improveAfter}</p>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => { if (improveCallback) improveCallback(improveAfter); setShowImprove(false); setImproving(null); }}>Accept</Button>
              <Button variant="outline" onClick={() => { setShowImprove(false); setImproving(null); }}>Reject</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ResumePreview({ data }: { data: FormValues }) {
  const p = data.personal;
  return (
    <div className="text-sm space-y-3">
      <div>
        <h2 className="text-xl font-bold">{p.fullName || "Your Name"}</h2>
        {p.jobTitle && <p className="text-gray-600">{p.jobTitle}</p>}
        <p className="text-xs text-gray-500">{[p.email, p.phone, p.location].filter(Boolean).join(" | ")}</p>
        <p className="text-xs text-gray-500">{[p.linkedin, p.github, p.portfolio].filter(Boolean).join(" | ")}</p>
      </div>
      {data.summary && (
        <div>
          <h3 className="font-bold border-b pb-1 mb-1">Summary</h3>
          <p>{data.summary}</p>
        </div>
      )}
      {(data.skills?.length || 0) > 0 && (
        <div>
          <h3 className="font-bold border-b pb-1 mb-1">Skills</h3>
          {data.skills.map((g, i) => (
            <p key={i}>{g.category}: {g.items.join(", ")}</p>
          ))}
        </div>
      )}
      {data.experience.length > 0 && (
        <div>
          <h3 className="font-bold border-b pb-1 mb-1">Experience</h3>
          {data.experience?.map((e, i) => (
            <div key={i} className="mb-2">
              <p className="font-semibold">{e.role} — {e.company}</p>
              <p className="text-xs text-gray-500">{e.location} | {e.startDate} - {e.current ? "Present" : e.endDate}</p>
              <ul className="list-disc ml-5">
                {e.bullets.map((b, j) => <li key={j}>{b}</li>)}
              </ul>
            </div>
          ))}
        </div>
      )}
      {data.projects.length > 0 && (
        <div>
          <h3 className="font-bold border-b pb-1 mb-1">Projects</h3>
          {data.projects?.map((pr, i) => (
            <div key={i} className="mb-2">
              <p className="font-semibold">{pr.name} {pr.link && `(${pr.link})`}</p>
              {pr.techStack.length > 0 && <p className="text-xs text-gray-500">{pr.techStack.join(", ")}</p>}
              <ul className="list-disc ml-5">
                {pr.bullets.map((b, j) => <li key={j}>{b}</li>)}
              </ul>
            </div>
          ))}
        </div>
      )}
      {data.education.length > 0 && (
        <div>
          <h3 className="font-bold border-b pb-1 mb-1">Education</h3>
          {data.education?.map((ed, i) => (
            <div key={i} className="mb-1">
              <p className="font-semibold">{ed.degree}</p>
              <p className="text-xs text-gray-500">{ed.institute} | {ed.startYear} - {ed.endYear} {ed.cgpa ? `| CGPA: ${ed.cgpa}` : ""}</p>
            </div>
          ))}
        </div>
      )}
      {data.certifications.length > 0 && (
        <div>
          <h3 className="font-bold border-b pb-1 mb-1">Certifications</h3>
          {data.certifications?.map((c, i) => (
            <p key={i}>{c.name} — {c.issuer} ({c.year}) {c.link}</p>
          ))}
        </div>
      )}
      {data.achievements.length > 0 && (
        <div>
          <h3 className="font-bold border-b pb-1 mb-1">Achievements</h3>
          <ul className="list-disc ml-5">
            {data.achievements?.map((a, i) => <li key={i}>{a}</li>)}
          </ul>
        </div>
      )}
      {data.languages.length > 0 && (
        <div>
          <h3 className="font-bold border-b pb-1 mb-1">Languages</h3>
          <p>{data.languages?.map((l) => `${l.name} (${l.level})`).join(", ")}</p>
        </div>
      )}
    </div>
  );
}

function EditorForm({ form, education, experience, projects, skills, certifications, languages, improveText }: any) {
  const { register, control, setValue, watch } = form;
  const values = watch();

  function addBullet(arr: any, index: number) {
    const current = arr.fields[index]?.bullets || [];
    // handled via form setValue not straightforward; skip for now
  }

  return (
    <div className="space-y-4">
      <Accordion multiple defaultValue={["personal"]}>
        <AccordionItem value="personal">
          <AccordionTrigger>Personal Information</AccordionTrigger>
          <AccordionContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Full name</Label><Input {...register("personal.fullName")} /></div>
              <div><Label>Job title</Label><Input {...register("personal.jobTitle")} /></div>
              <div><Label>Email</Label><Input {...register("personal.email")} /></div>
              <div><Label>Phone</Label><Input {...register("personal.phone")} /></div>
              <div><Label>Location</Label><Input {...register("personal.location")} /></div>
              <div><Label>LinkedIn</Label><Input {...register("personal.linkedin")} /></div>
              <div><Label>GitHub</Label><Input {...register("personal.github")} /></div>
              <div><Label>Portfolio</Label><Input {...register("personal.portfolio")} /></div>
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="summary">
          <AccordionTrigger>Summary</AccordionTrigger>
          <AccordionContent>
            <Textarea {...register("summary")} className="min-h-[100px]" />
            <p className="text-xs text-muted-foreground mt-1">{(values.summary || "").length} chars (ideal 300-500)</p>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="education">
          <AccordionTrigger>Education</AccordionTrigger>
          <AccordionContent className="space-y-3">
            {education.fields.map((field: any, index: number) => (
              <Card key={field.id} className="p-3 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <Input placeholder="Degree" {...register(`education.${index}.degree`)} />
                  <Input placeholder="Institute" {...register(`education.${index}.institute`)} />
                  <Input placeholder="Start year" {...register(`education.${index}.startYear`)} />
                  <Input placeholder="End year" {...register(`education.${index}.endYear`)} />
                  <Input placeholder="CGPA" {...register(`education.${index}.cgpa`)} />
                </div>
                <Button size="sm" variant="destructive" onClick={() => education.remove(index)}>Remove</Button>
              </Card>
            ))}
            <Button size="sm" variant="outline" onClick={() => education.append({ degree: "", institute: "", startYear: "", endYear: "", cgpa: "" })}>
              <Plus className="h-4 w-4" /> Add education
            </Button>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="experience">
          <AccordionTrigger>Experience</AccordionTrigger>
          <AccordionContent className="space-y-3">
            {experience.fields.map((field: any, index: number) => (
              <Card key={field.id} className="p-3 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <Input placeholder="Role" {...register(`experience.${index}.role`)} />
                  <Input placeholder="Company" {...register(`experience.${index}.company`)} />
                  <Input placeholder="Location" {...register(`experience.${index}.location`)} />
                  <Input placeholder="Start date" {...register(`experience.${index}.startDate`)} />
                  <Input placeholder="End date" {...register(`experience.${index}.endDate`)} />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" {...register(`experience.${index}.current`)} /> Currently working
                </label>
                <div className="space-y-2">
                  {(values.experience?.[index]?.bullets || []).map((_: any, bIndex: number) => (
                    <div key={bIndex} className="flex gap-2">
                      <Input
                        placeholder="Bullet point"
                        value={values.experience?.[index]?.bullets?.[bIndex] || ""}
                        onChange={(e) => {
                          const arr = [...(values.experience?.[index]?.bullets || [])];
                          arr[bIndex] = e.target.value;
                          setValue(`experience.${index}.bullets`, arr);
                        }}
                      />
                      <Button size="sm" variant="ghost" onClick={() => {
                        const arr = [...(values.experience?.[index]?.bullets || [])];
                        arr.splice(bIndex, 1);
                        setValue(`experience.${index}.bullets`, arr);
                      }}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => improveText(values.experience?.[index]?.bullets?.[bIndex] || "", (v: string) => {
                        const arr = [...(values.experience?.[index]?.bullets || [])];
                        arr[bIndex] = v;
                        setValue(`experience.${index}.bullets`, arr);
                      })}>
                        <Sparkles className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  <Button size="sm" variant="outline" onClick={() => {
                    const arr = [...(values.experience?.[index]?.bullets || []), ""];
                    setValue(`experience.${index}.bullets`, arr);
                  }}>
                    <Plus className="h-4 w-4" /> Add bullet
                  </Button>
                </div>
                <Button size="sm" variant="destructive" onClick={() => experience.remove(index)}>Remove</Button>
              </Card>
            ))}
            <Button size="sm" variant="outline" onClick={() => experience.append({ role: "", company: "", location: "", startDate: "", endDate: "", current: false, bullets: [] })}>
              <Plus className="h-4 w-4" /> Add experience
            </Button>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="projects">
          <AccordionTrigger>Projects</AccordionTrigger>
          <AccordionContent className="space-y-3">
            {projects.fields.map((field: any, index: number) => (
              <Card key={field.id} className="p-3 space-y-2">
                <Input placeholder="Project name" {...register(`projects.${index}.name`)} />
                <Input placeholder="Tech stack (comma separated)" defaultValue={(values.projects?.[index]?.techStack || []).join(", ")} onChange={(e) => setValue(`projects.${index}.techStack`, e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} />
                <Input placeholder="Link" {...register(`projects.${index}.link`)} />
                <div className="space-y-2">
                  {(values.projects?.[index]?.bullets || []).map((_: any, bIndex: number) => (
                    <div key={bIndex} className="flex gap-2">
                      <Input
                        placeholder="Bullet point"
                        value={values.projects?.[index]?.bullets?.[bIndex] || ""}
                        onChange={(e) => {
                          const arr = [...(values.projects?.[index]?.bullets || [])];
                          arr[bIndex] = e.target.value;
                          setValue(`projects.${index}.bullets`, arr);
                        }}
                      />
                      <Button size="sm" variant="ghost" onClick={() => {
                        const arr = [...(values.projects?.[index]?.bullets || [])];
                        arr.splice(bIndex, 1);
                        setValue(`projects.${index}.bullets`, arr);
                      }}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  <Button size="sm" variant="outline" onClick={() => {
                    const arr = [...(values.projects?.[index]?.bullets || []), ""];
                    setValue(`projects.${index}.bullets`, arr);
                  }}>
                    <Plus className="h-4 w-4" /> Add bullet
                  </Button>
                </div>
                <Button size="sm" variant="destructive" onClick={() => projects.remove(index)}>Remove</Button>
              </Card>
            ))}
            <Button size="sm" variant="outline" onClick={() => projects.append({ name: "", techStack: [], link: "", bullets: [] })}>
              <Plus className="h-4 w-4" /> Add project
            </Button>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="skills">
          <AccordionTrigger>Skills</AccordionTrigger>
          <AccordionContent className="space-y-3">
            {skills.fields.map((field: any, index: number) => (
              <Card key={field.id} className="p-3 space-y-2">
                <Input placeholder="Category (e.g. Languages)" {...register(`skills.${index}.category`)} />
                <Input placeholder="Items (comma separated)" defaultValue={(values.skills?.[index]?.items || []).join(", ")} onChange={(e) => setValue(`skills.${index}.items`, e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} />
                <Button size="sm" variant="destructive" onClick={() => skills.remove(index)}>Remove</Button>
              </Card>
            ))}
            <Button size="sm" variant="outline" onClick={() => skills.append({ category: "", items: [] })}>
              <Plus className="h-4 w-4" /> Add skill group
            </Button>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="certifications">
          <AccordionTrigger>Certifications</AccordionTrigger>
          <AccordionContent className="space-y-3">
            {certifications.fields.map((field: any, index: number) => (
              <Card key={field.id} className="p-3 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <Input placeholder="Name" {...register(`certifications.${index}.name`)} />
                  <Input placeholder="Issuer" {...register(`certifications.${index}.issuer`)} />
                  <Input placeholder="Year" {...register(`certifications.${index}.year`)} />
                  <Input placeholder="Link (optional)" {...register(`certifications.${index}.link`)} />
                </div>
                <Button size="sm" variant="destructive" onClick={() => certifications.remove(index)}>Remove</Button>
              </Card>
            ))}
            <Button size="sm" variant="outline" onClick={() => certifications.append({ name: "", issuer: "", year: "", link: "" })}>
              <Plus className="h-4 w-4" /> Add certification
            </Button>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="achievements">
          <AccordionTrigger>Achievements</AccordionTrigger>
          <AccordionContent className="space-y-3">
            {(values.achievements || []).map((_: any, index: number) => (
              <div key={index} className="flex gap-2">
                <Input
                  placeholder="Achievement"
                  value={values.achievements?.[index] || ""}
                  onChange={(e) => {
                    const arr = [...(values.achievements || [])];
                    arr[index] = e.target.value;
                    setValue("achievements", arr);
                  }}
                />
                <Button size="sm" variant="ghost" onClick={() => {
                  const arr = [...(values.achievements || [])];
                  arr.splice(index, 1);
                  setValue("achievements", arr);
                }}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button size="sm" variant="outline" onClick={() => setValue("achievements", [...(values.achievements || []), ""])}>
              <Plus className="h-4 w-4" /> Add achievement
            </Button>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="languages">
          <AccordionTrigger>Languages</AccordionTrigger>
          <AccordionContent className="space-y-3">
            {languages.fields.map((field: any, index: number) => (
              <div key={field.id} className="flex gap-2">
                <Input placeholder="Language" {...register(`languages.${index}.name`)} />
                <Select value={values.languages?.[index]?.level || ""} onValueChange={(v: string | null) => setValue(`languages.${index}.level`, v || "")}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Proficiency" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Basic">Basic</SelectItem>
                    <SelectItem value="Intermediate">Intermediate</SelectItem>
                    <SelectItem value="Advanced">Advanced</SelectItem>
                    <SelectItem value="Native">Native</SelectItem>
                  </SelectContent>
                </Select>
                <Button size="sm" variant="ghost" onClick={() => languages.remove(index)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button size="sm" variant="outline" onClick={() => languages.append({ name: "", level: "" })}>
              <Plus className="h-4 w-4" /> Add language
            </Button>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
