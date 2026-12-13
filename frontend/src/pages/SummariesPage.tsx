import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookMarked, FileText, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { api } from "../services/api";
import type { DocumentItem, Summary } from "../types/api";

export default function SummariesPage() {
  const qc = useQueryClient();
  const docs = useQuery({ queryKey: ["documents"], queryFn: () => api.get<DocumentItem[]>("/documents").then((r) => r.data) });
  const summaries = useQuery({ queryKey: ["summaries"], queryFn: () => api.get<Summary[]>("/summaries").then((r) => r.data) });
  const generate = useMutation({ mutationFn: (id: number) => api.post(`/summaries/${id}`), onSuccess: () => { toast.success("Summary generated"); qc.invalidateQueries({ queryKey: ["summaries"] }); } });
  const remove = useMutation({ mutationFn: (id: number) => api.delete(`/summaries/${id}`), onSuccess: () => { toast.success("Summary removed"); qc.invalidateQueries({ queryKey: ["summaries"] }); } });

  return (
    <div className="space-y-6">
      <header className="surface rounded-xl border p-6">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-primary"><BookMarked size={16} /> Revision generator</div>
        <h1 className="text-3xl font-bold">Summaries</h1>
        <p className="mt-2 text-sm text-muted-foreground">Turn uploaded material into concise revision notes, key concepts, and definitions.</p>
      </header>
      <Card className="surface p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><Sparkles size={16} className="text-primary" /> Generate from document</div>
        <div className="flex flex-wrap gap-2">{docs.data?.map((d) => <Button key={d.id} className="bg-background text-foreground hover:bg-muted" onClick={() => generate.mutate(d.id)}><FileText size={15} />{d.filename}</Button>)}</div>
      </Card>
      <div className="grid gap-4">{summaries.data?.map((s) => <Card key={s.id} className="surface overflow-hidden"><div className="flex items-start justify-between gap-3 border-b bg-muted/50 p-5"><div><div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Document #{s.document_id}</div><h2 className="mt-2 text-lg font-bold leading-7">{s.short_summary}</h2></div><Button className="bg-background text-muted-foreground hover:bg-muted" onClick={() => remove.mutate(s.id)}><Trash2 size={16} /></Button></div><div className="grid gap-5 p-5 lg:grid-cols-[1fr_320px]"><div><h3 className="mb-2 font-semibold">Detailed summary</h3><p className="text-sm leading-7 text-muted-foreground">{s.detailed_summary}</p><h3 className="mb-2 mt-5 font-semibold">Study notes</h3><pre className="whitespace-pre-wrap rounded-md border bg-background p-4 text-sm leading-6">{s.study_notes}</pre></div><aside><h3 className="mb-2 font-semibold">Key concepts</h3><div className="flex flex-wrap gap-2">{s.key_concepts.map((c) => <span key={c} className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">{c}</span>)}</div><h3 className="mb-2 mt-5 font-semibold">Definitions</h3><div className="space-y-2">{s.important_definitions.map((d) => <div key={d.term} className="rounded-md border bg-background p-3 text-sm"><b>{d.term}</b><p className="mt-1 text-muted-foreground">{d.definition}</p></div>)}</div></aside></div></Card>)}</div>
    </div>
  );
}
