"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { FileText, Plus, Copy, Trash2 } from "lucide-react";
import { useUserPreferences } from "@/lib/use-preferences";

interface ResumeItem {
  id: string;
  title: string;
  template: string;
  updated_at: string;
}

export default function ResumeListPage() {
  const router = useRouter();
  const preferences = useUserPreferences();
  const [resumes, setResumes] = useState<ResumeItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/resumes")
      .then((r) => r.json())
      .then((d) => setResumes(Array.isArray(d) ? d : []))
      .catch(() => toast.error("Failed to load resumes"))
      .finally(() => setLoading(false));
  }, []);

  async function createResume() {
    try {
      const res = await fetch("/api/resumes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Untitled Resume",
          template: preferences.defaultTemplate || "classic",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.push(`/resume-builder/${data.id}`);
    } catch (e: any) {
      toast.error(e.message || "Failed to create resume");
    }
  }

  async function duplicate(id: string) {
    try {
      const res = await fetch(`/api/resumes/${id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      const create = await fetch("/api/resumes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: data.title + " (Copy)", data: data.data, template: data.template }),
      });
      const newData = await create.json();
      if (!create.ok) throw new Error(newData.error);
      setResumes((prev) => [{ id: newData.id, title: newData.title, template: newData.template, updated_at: newData.updated_at }, ...prev]);
      toast.success("Duplicated");
    } catch (e: any) {
      toast.error(e.message || "Failed to duplicate");
    }
  }

  async function remove(id: string) {
    try {
      await fetch(`/api/resumes/${id}`, { method: "DELETE" });
      setResumes((prev) => prev.filter((r) => r.id !== id));
      toast.success("Deleted");
    } catch {
      toast.error("Failed to delete");
    }
  }

  if (loading) {
    return <div className="text-muted-foreground">Loading...</div>;
  }

  if (resumes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <FileText className="h-12 w-12 text-muted-foreground mb-4" />
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight font-heading">My Resumes</h1>
        <p className="text-base text-muted-foreground mt-2">You haven't created any resumes yet.</p>
        <Button className="mt-6" onClick={createResume}>
          <Plus className="h-4 w-4" /> Create resume
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight font-heading">My Resumes</h1>
        <Button onClick={createResume}>
          <Plus className="h-4 w-4" /> Create resume
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {resumes.map((r) => (
          <Card key={r.id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <CardTitle className="text-sm font-medium">{r.title}</CardTitle>
              <CardDescription>Last edited {new Date(r.updated_at).toLocaleDateString()}</CardDescription>
            </CardHeader>
            <CardContent className="flex gap-2">
              <Button size="sm" onClick={() => router.push(`/resume-builder/${r.id}`)}>Edit</Button>
              <Button size="sm" variant="secondary" onClick={() => duplicate(r.id)}>
                <Copy className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="destructive" onClick={() => remove(r.id)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
