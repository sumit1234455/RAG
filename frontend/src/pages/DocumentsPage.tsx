import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { FileText, ShieldCheck, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { api } from "../services/api";
import type { DocumentItem } from "../types/api";

export default function DocumentsPage() {
  const qc = useQueryClient();
  const [isDragging, setIsDragging] = useState(false);
  const docs = useQuery({ queryKey: ["documents"], queryFn: () => api.get<DocumentItem[]>("/documents").then((r) => r.data) });
  const upload = useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return api.post("/documents", form);
    },
    onSuccess: () => { toast.success("Document indexed"); qc.invalidateQueries({ queryKey: ["documents"] }); },
    onError: () => toast.error("Upload failed")
  });
  const remove = useMutation({ mutationFn: (id: number) => api.delete(`/documents/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ["documents"] }) });

  function handleFile(file?: File) {
    if (!file) return;
    const allowed = [".pdf", ".docx", ".txt"];
    const name = file.name.toLowerCase();
    if (!allowed.some((ext) => name.endsWith(ext))) {
      toast.error("Upload PDF, DOCX, or TXT only");
      return;
    }
    upload.mutate(file);
  }

  return (
    <div className="space-y-6">
      <header className="surface flex flex-wrap items-center justify-between gap-4 rounded-xl border p-6">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-primary"><ShieldCheck size={16} /> Private document library</div>
          <h1 className="text-3xl font-bold">Documents</h1>
          <p className="mt-2 text-sm text-muted-foreground">Upload PDF, DOCX, and TXT files. Ready documents are indexed for semantic search and citations.</p>
        </div>
        <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:translate-y-[-1px]"><Upload size={16} /> Upload material<input className="hidden" type="file" accept=".pdf,.docx,.txt" onChange={(e) => handleFile(e.target.files?.[0])} /></label>
      </header>
      <Card
        className={`surface border-2 border-dashed p-8 text-center transition ${isDragging ? "border-primary bg-primary/10" : "border-border"}`}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          handleFile(event.dataTransfer.files[0]);
        }}
      >
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-lg bg-primary/10 text-primary">
          <Upload size={24} />
        </div>
        <h2 className="mt-4 text-lg font-bold">{isDragging ? "Drop your file here" : "Drag and drop study material"}</h2>
        <p className="mt-2 text-sm text-muted-foreground">PDF, DOCX, and TXT files up to 25 MB. Text-based PDFs work best.</p>
        <label className="mt-5 inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md border bg-background px-4 text-sm font-semibold transition hover:bg-muted">
          Choose file
          <input className="hidden" type="file" accept=".pdf,.docx,.txt" onChange={(e) => handleFile(e.target.files?.[0])} />
        </label>
        {upload.isPending && <div className="mt-3 text-sm font-medium text-primary">Indexing document...</div>}
      </Card>
      <Card className="surface overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted/70"><tr><th className="p-4">File</th><th>Status</th><th>Uploaded</th><th className="w-14"></th></tr></thead>
          <tbody>{docs.data?.map((doc) => <tr key={doc.id} className="border-t"><td className="p-4"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-md bg-primary/10 text-primary"><FileText size={17} /></div><div><div className="font-semibold">{doc.filename}</div><div className="text-xs text-muted-foreground">{doc.content_type}</div></div></div></td><td><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${doc.status === "ready" ? "bg-primary/10 text-primary" : "bg-accent/20 text-accent-foreground"}`}>{doc.status}</span></td><td className="text-muted-foreground">{new Date(doc.upload_date).toLocaleDateString()}</td><td><Button className="h-8 w-8 bg-transparent p-0 text-muted-foreground shadow-none hover:bg-muted" onClick={() => remove.mutate(doc.id)}><Trash2 size={16} /></Button></td></tr>)}</tbody>
        </table>
        {!docs.data?.length && <div className="grid min-h-56 place-items-center p-6 text-center"><div><FileText className="mx-auto text-muted-foreground" /><h2 className="mt-3 font-semibold">No study material yet</h2><p className="mt-1 text-sm text-muted-foreground">Upload a text-based PDF, DOCX, or TXT file to begin.</p></div></div>}
      </Card>
    </div>
  );
}
