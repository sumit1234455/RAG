import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { BarChart3, BookMarked, ChevronDown, FileQuestion, MessageSquare, Trash2, UsersRound } from "lucide-react";
import { toast } from "sonner";

import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { api } from "../services/api";
import type { Analytics, Chat, Quiz, Summary } from "../types/api";

export default function AnalyticsPage() {
  const qc = useQueryClient();
  const [openQuizzes, setOpenQuizzes] = useState<Record<number, boolean>>({});
  const analytics = useQuery({ queryKey: ["analytics"], queryFn: () => api.get<Analytics>("/analytics/dashboard").then((r) => r.data) });
  const chats = useQuery({ queryKey: ["chats"], queryFn: () => api.get<Chat[]>("/chats").then((r) => r.data) });
  const summaries = useQuery({ queryKey: ["summaries"], queryFn: () => api.get<Summary[]>("/summaries").then((r) => r.data) });
  const quizzes = useQuery({ queryKey: ["quizzes"], queryFn: () => api.get<Quiz[]>("/quizzes").then((r) => r.data) });
  const removeChat = useMutation({ mutationFn: (id: number) => api.delete(`/chats/${id}`), onSuccess: () => { toast.success("Chat deleted"); qc.invalidateQueries({ queryKey: ["chats"] }); qc.invalidateQueries({ queryKey: ["analytics"] }); }, onError: () => toast.error("Could not delete chat") });
  const removeSummary = useMutation({ mutationFn: (id: number) => api.delete(`/summaries/${id}`), onSuccess: () => { toast.success("Summary deleted"); qc.invalidateQueries({ queryKey: ["summaries"] }); }, onError: () => toast.error("Could not delete summary") });
  const removeQuiz = useMutation({ mutationFn: (id: number) => api.delete(`/quizzes/${id}`), onSuccess: () => { toast.success("Quiz deleted"); qc.invalidateQueries({ queryKey: ["quizzes"] }); qc.invalidateQueries({ queryKey: ["analytics"] }); }, onError: () => toast.error("Could not delete quiz") });
  const data = analytics.data;

  const deleteButton = (onClick: () => void) => (
    <Button className="h-8 bg-background px-3 text-muted-foreground shadow-none hover:bg-muted" onClick={onClick}>
      <Trash2 size={15} />
      Delete
    </Button>
  );

  return (
    <div className="space-y-6">
      <header className="surface rounded-xl border p-6">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-primary"><BarChart3 size={16} /> Admin view</div>
        <h1 className="text-3xl font-bold">Analytics</h1>
        <p className="mt-2 text-sm text-muted-foreground">A compact view of usage, content growth, and learner activity.</p>
      </header>
      <section className="grid gap-4 md:grid-cols-4">{[["Users", data?.total_users], ["Documents", data?.total_documents], ["Questions", data?.total_questions_asked], ["Quizzes", data?.total_quizzes]].map(([label, value]) => <Card key={label} className="surface p-5"><div className="text-3xl font-bold">{value ?? 0}</div><div className="mt-1 text-sm font-medium text-muted-foreground">{label}</div></Card>)}</section>
      <Card className="surface p-5"><div className="flex items-center gap-2"><UsersRound size={18} className="text-primary" /><h2 className="font-semibold">Most active users</h2></div><div className="mt-4 space-y-2">{data?.most_active_users.map((u) => <div key={u.email} className="flex items-center justify-between rounded-md border bg-background p-3 text-sm"><span><b>{u.name}</b><span className="ml-2 text-muted-foreground">{u.email}</span></span><span className="rounded-full bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">{u.questions} questions</span></div>)}</div></Card>
      <section className="grid gap-4 xl:grid-cols-3">
        <Card className="surface p-5">
          <div className="flex items-center gap-2"><MessageSquare size={18} className="text-primary" /><h2 className="font-semibold">Chat history</h2></div>
          <div className="mt-4 space-y-2">{chats.data?.slice(0, 8).map((chat) => <div key={chat.id} className="rounded-md border bg-background p-3 text-sm"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><div className="truncate font-semibold">{chat.title}</div><div className="mt-1 text-xs text-muted-foreground">{new Date(chat.created_at).toLocaleDateString()} • {chat.message_count ?? 0} messages</div></div>{deleteButton(() => removeChat.mutate(chat.id))}</div>{chat.last_message && <p className="mt-3 line-clamp-2 rounded-md bg-muted p-2 text-xs leading-5 text-muted-foreground">{chat.last_message}</p>}</div>)}</div>
        </Card>
        <Card className="surface p-5">
          <div className="flex items-center gap-2"><BookMarked size={18} className="text-primary" /><h2 className="font-semibold">Summary history</h2></div>
          <div className="mt-4 space-y-2">{summaries.data?.slice(0, 8).map((summary) => <div key={summary.id} className="flex items-center justify-between gap-3 rounded-md border bg-background p-3 text-sm"><div className="min-w-0"><div className="truncate font-semibold">{summary.short_summary}</div><div className="text-xs text-muted-foreground">Document #{summary.document_id}</div></div>{deleteButton(() => removeSummary.mutate(summary.id))}</div>)}</div>
        </Card>
        <Card className="surface p-5">
          <div className="flex items-center gap-2"><FileQuestion size={18} className="text-primary" /><h2 className="font-semibold">Quiz history</h2></div>
          <div className="mt-4 space-y-3">
            {quizzes.data?.slice(0, 8).map((quiz, quizIndex) => (
              <div key={quiz.id} className="rounded-md border bg-background p-3 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold">Quiz {quizIndex + 1}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{quiz.difficulty} • {quiz.questions.length} questions</div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button className="h-8 bg-background px-3 text-foreground shadow-none hover:bg-muted" onClick={() => setOpenQuizzes((prev) => ({ ...prev, [quiz.id]: !prev[quiz.id] }))}>
                      <ChevronDown size={15} />
                      {openQuizzes[quiz.id] ? "Hide" : "View"}
                    </Button>
                    {deleteButton(() => removeQuiz.mutate(quiz.id))}
                  </div>
                </div>
                {quiz.questions[0] && !openQuizzes[quiz.id] && (
                  <div className="mt-3 rounded-md bg-muted p-2 text-xs leading-5">
                    <div className="font-semibold text-foreground">Preview</div>
                    <div className="mt-1 text-muted-foreground">{quiz.questions[0].question}</div>
                  </div>
                )}
                {openQuizzes[quiz.id] && (
                  <div className="mt-3 space-y-3 rounded-md bg-muted/60 p-3">
                    {quiz.questions.map((question, index) => (
                      <div key={`${quiz.id}-${index}`} className="rounded-md border bg-background p-3">
                        <div className="flex gap-2">
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded bg-primary/10 text-xs font-bold text-primary">{index + 1}</span>
                          <div className="min-w-0">
                            <div className="font-semibold leading-5">{question.question}</div>
                            {question.options.length > 0 && (
                              <div className="mt-2 grid gap-1">
                                {question.options.map((option) => (
                                  <div key={option} className="rounded bg-muted px-2 py-1 text-xs">{option}</div>
                                ))}
                              </div>
                            )}
                            <div className="mt-2 rounded bg-primary/10 p-2 text-xs text-primary"><b>Answer:</b> {question.correct_answer}</div>
                            <div className="mt-2 rounded border bg-background p-2 text-xs leading-5 text-muted-foreground"><b className="text-foreground">Solution:</b> {question.explanation}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      </section>
    </div>
  );
}
