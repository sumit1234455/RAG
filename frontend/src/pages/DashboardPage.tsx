import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, FileQuestion, Files, MessageSquare, Sparkles, TrendingUp } from "lucide-react";

import { Card } from "../components/ui/card";
import { api } from "../services/api";
import type { Analytics, Chat, DocumentItem, Quiz, Summary } from "../types/api";

export default function DashboardPage() {
  const analytics = useQuery({ queryKey: ["analytics"], queryFn: () => api.get<Analytics>("/analytics/dashboard").then((r) => r.data) });
  const documents = useQuery({ queryKey: ["documents"], queryFn: () => api.get<DocumentItem[]>("/documents").then((r) => r.data) });
  const chats = useQuery({ queryKey: ["chats"], queryFn: () => api.get<Chat[]>("/chats").then((r) => r.data) });
  const summaries = useQuery({ queryKey: ["summaries"], queryFn: () => api.get<Summary[]>("/summaries").then((r) => r.data) });
  const quizzes = useQuery({ queryKey: ["quizzes"], queryFn: () => api.get<Quiz[]>("/quizzes").then((r) => r.data) });
  const stats = [
    ["Documents", documents.data?.length ?? 0, Files],
    ["Chats", chats.data?.length ?? 0, MessageSquare],
    ["Summaries", summaries.data?.length ?? 0, BookOpen],
    ["Quizzes", quizzes.data?.length ?? 0, FileQuestion]
  ] as const;

  return (
    <div className="space-y-6">
      <header className="surface overflow-hidden rounded-xl border p-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary"><Sparkles size={15} /> Portfolio-ready RAG system</div>
            <h1 className="text-3xl font-bold">Learning dashboard</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Track uploaded materials, AI sessions, generated revision notes, and assessment history from one focused workspace.</p>
          </div>
          <div className="rounded-lg border bg-background p-4">
            <div className="flex items-center gap-2 text-sm font-semibold"><TrendingUp size={16} className="text-primary" /> Activity</div>
            <div className="mt-1 text-2xl font-bold">{analytics.data?.total_questions_asked ?? 0}</div>
            <div className="text-xs text-muted-foreground">grounded questions asked</div>
          </div>
        </div>
      </header>
      <section className="grid gap-4 md:grid-cols-4">
        {stats.map(([label, value, Icon]) => <Card key={label} className="surface p-5"><div className="mb-4 flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary"><Icon size={20} /></div><div className="text-3xl font-bold">{value}</div><div className="mt-1 text-sm font-medium text-muted-foreground">{label}</div></Card>)}
      </section>
      <section className="grid gap-4 lg:grid-cols-2">
        <Card className="surface p-5"><div className="flex items-center justify-between"><h2 className="font-semibold">Recent documents</h2><ArrowRight size={16} className="text-muted-foreground" /></div><div className="mt-4 space-y-2">{documents.data?.slice(0, 5).map((d) => <div className="flex items-center justify-between rounded-md border bg-background p-3 text-sm" key={d.id}><span className="font-medium">{d.filename}</span><span className="rounded-full bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">{d.status}</span></div>)}</div></Card>
        <Card className="surface p-5"><h2 className="font-semibold">Platform analytics</h2><div className="mt-4 grid grid-cols-2 gap-3 text-sm">{[["Total users", analytics.data?.total_users ?? 0], ["Questions asked", analytics.data?.total_questions_asked ?? 0], ["Total documents", analytics.data?.total_documents ?? 0], ["Total quizzes", analytics.data?.total_quizzes ?? 0]].map(([label, value]) => <div key={String(label)} className="rounded-md border bg-background p-3"><div className="text-xs text-muted-foreground">{String(label)}</div><b className="text-lg">{value}</b></div>)}</div></Card>
      </section>
    </div>
  );
}
