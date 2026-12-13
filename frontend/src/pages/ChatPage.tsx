import { FormEvent, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bot, CheckCircle2, FileText, MessageSquarePlus, Send, Trash2, UserRound } from "lucide-react";

import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { api } from "../services/api";
import type { AskResponse, Chat, DocumentItem, Message } from "../types/api";

export default function ChatPage() {
  const qc = useQueryClient();
  const [chatId, setChatId] = useState<number | null>(null);
  const [documentIds, setDocumentIds] = useState<number[]>([]);
  const [draft, setDraft] = useState("");
  const chats = useQuery({ queryKey: ["chats"], queryFn: () => api.get<Chat[]>("/chats").then((r) => r.data) });
  const docs = useQuery({ queryKey: ["documents"], queryFn: () => api.get<DocumentItem[]>("/documents").then((r) => r.data) });
  const messages = useQuery({ queryKey: ["messages", chatId], enabled: !!chatId, queryFn: () => api.get<Message[]>(`/chats/${chatId}/messages`).then((r) => r.data) });
  const ask = useMutation({
    mutationFn: (question: string) => api.post<AskResponse>("/chats/ask", { question, chat_id: chatId, document_ids: documentIds.length ? documentIds : undefined }).then((r) => r.data),
    onSuccess: (data) => { setChatId(data.chat_id); qc.invalidateQueries({ queryKey: ["messages", data.chat_id] }); qc.invalidateQueries({ queryKey: ["chats"] }); }
  });
  const removeChat = useMutation({
    mutationFn: (id: number) => api.delete(`/chats/${id}`),
    onSuccess: (_, id) => {
      if (chatId === id) setChatId(null);
      qc.invalidateQueries({ queryKey: ["chats"] });
    }
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    ask.mutate(draft);
    setDraft("");
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <Card className="surface p-4">
        <div className="flex items-center justify-between"><h2 className="font-semibold">Study chats</h2><MessageSquarePlus size={17} className="text-primary" /></div>
        <div className="mt-3 space-y-2">{chats.data?.map((c) => <div key={c.id} className={`group flex items-center gap-2 rounded-md border px-3 py-2.5 text-sm transition ${chatId === c.id ? "border-primary bg-primary/10 text-primary" : "bg-background hover:bg-muted"}`}><button className="min-w-0 flex-1 text-left" onClick={() => setChatId(c.id)}><div className="truncate font-semibold">{c.title}</div><div className="mt-1 text-xs text-muted-foreground">{new Date(c.created_at).toLocaleDateString()}</div></button><button className="rounded-md p-1.5 text-muted-foreground hover:bg-background hover:text-foreground" onClick={() => removeChat.mutate(c.id)}><Trash2 size={15} /></button></div>)}</div>
        <h2 className="mt-6 font-semibold">Query scope</h2>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">Choose documents to keep answers grounded in selected sources.</p>
        <div className="mt-3 space-y-2">{docs.data?.map((d) => <label key={d.id} className={`flex cursor-pointer items-center gap-3 rounded-md border p-3 text-sm transition ${documentIds.includes(d.id) ? "border-primary bg-primary/10" : "bg-background hover:bg-muted"}`}><input className="accent-[hsl(var(--primary))]" type="checkbox" checked={documentIds.includes(d.id)} onChange={(e) => setDocumentIds(e.target.checked ? [...documentIds, d.id] : documentIds.filter((id) => id !== d.id))} /><FileText size={16} className="text-primary" /><span className="min-w-0 flex-1 truncate font-medium">{d.filename}</span>{documentIds.includes(d.id) && <CheckCircle2 size={15} className="text-primary" />}</label>)}</div>
      </Card>
      <Card className="surface flex min-h-[76vh] flex-col overflow-hidden">
        <div className="border-b bg-card/80 p-4"><h1 className="text-xl font-bold">AI tutor</h1><p className="mt-1 text-sm text-muted-foreground">Answers cite retrieved chunks from your uploaded material.</p></div>
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {(messages.data ?? []).map((m) => <div key={m.id} className={`flex gap-3 ${m.role === "user" ? "justify-end" : "justify-start"}`}><div className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${m.role === "user" ? "order-2 bg-primary text-primary-foreground" : "bg-accent text-accent-foreground"}`}>{m.role === "user" ? <UserRound size={16} /> : <Bot size={16} />}</div><div className={`max-w-3xl rounded-xl border p-4 text-sm leading-6 ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-background"}`}><p>{m.content}</p>{m.citations?.length > 0 && <div className="mt-3 space-y-2 border-t pt-3 text-xs opacity-85">{m.citations.map((c) => <div className="rounded-md bg-muted/70 p-2 text-foreground" key={`${c.document_id}-${c.chunk_id}`}><b>{c.filename}</b>{c.page_number ? `, page ${c.page_number}` : ""}<div className="mt-1 text-muted-foreground">{c.excerpt}</div></div>)}</div>}</div></div>)}
          {!messages.data?.length && <div className="grid h-full place-items-center text-center text-muted-foreground"><div><Bot className="mx-auto mb-3 text-primary" size={34} /><h2 className="font-semibold text-foreground">Ask from your notes</h2><p className="mt-1 text-sm">Select a document and ask a grounded question.</p></div></div>}
        </div>
        <form className="flex gap-2 border-t bg-card/80 p-4" onSubmit={submit}>
          <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ask from your uploaded material..." />
          <Button disabled={ask.isPending}><Send size={16} /></Button>
        </form>
      </Card>
    </div>
  );
}
