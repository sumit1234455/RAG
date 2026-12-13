import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { CheckCircle2, Download, FileQuestion, Lightbulb, Target, Trash2, WandSparkles, XCircle } from "lucide-react";

import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { api } from "../services/api";
import type { DocumentItem, Quiz } from "../types/api";

export default function QuizzesPage() {
  const qc = useQueryClient();
  const [documentId, setDocumentId] = useState<number | null>(null);
  const [difficulty, setDifficulty] = useState("medium");
  const [count, setCount] = useState(8);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const docs = useQuery({ queryKey: ["documents"], queryFn: () => api.get<DocumentItem[]>("/documents").then((r) => r.data) });
  const quizzes = useQuery({ queryKey: ["quizzes"], queryFn: () => api.get<Quiz[]>("/quizzes").then((r) => r.data) });
  const generate = useMutation({ mutationFn: () => api.post("/quizzes", { document_id: documentId, difficulty, question_count: count }), onSuccess: () => qc.invalidateQueries({ queryKey: ["quizzes"] }) });
  const remove = useMutation({ mutationFn: (id: number) => api.delete(`/quizzes/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ["quizzes"] }) });

  async function exportQuiz(id: number) {
    const response = await api.get(`/quizzes/${id}/export`, { responseType: "blob" });
    const url = URL.createObjectURL(response.data);
    const link = document.createElement("a");
    link.href = url;
    link.download = `quiz-${id}.pdf`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function answerKey(quizId: number, questionIndex: number) {
    return `${quizId}:${questionIndex}`;
  }

  function normalize(value: string) {
    return value.trim().toLowerCase();
  }

  function isCorrect(given: string | undefined, correct: string) {
    return normalize(given ?? "") === normalize(correct);
  }

  function quizScore(quiz: Quiz) {
    return quiz.questions.reduce((score, question, index) => {
      const key = answerKey(quiz.id, index);
      return score + (checked[key] && isCorrect(answers[key], question.correct_answer) ? 1 : 0);
    }, 0);
  }

  function isQuizChecked(quiz: Quiz) {
    return quiz.questions.some((_, index) => checked[answerKey(quiz.id, index)]);
  }

  function checkQuiz(quiz: Quiz) {
    const next = { ...checked };
    quiz.questions.forEach((_, index) => {
      next[answerKey(quiz.id, index)] = true;
    });
    setChecked(next);
  }

  function weakAreas(quiz: Quiz) {
    return quiz.questions
      .map((question, index) => ({ question, index, key: answerKey(quiz.id, index) }))
      .filter((item) => checked[item.key] && !isCorrect(answers[item.key], item.question.correct_answer));
  }

  return (
    <div className="space-y-6">
      <header className="surface rounded-xl border p-6">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-primary"><FileQuestion size={16} /> Assessment studio</div>
        <h1 className="text-3xl font-bold">Quizzes</h1>
        <p className="mt-2 text-sm text-muted-foreground">Generate practice questions from your uploaded material and export clean PDFs.</p>
      </header>
      <Card className="surface grid gap-3 p-4 md:grid-cols-[1fr_160px_140px_auto]">
        <select className="h-10 rounded-md border bg-background px-3 text-sm" onChange={(e) => setDocumentId(Number(e.target.value))} defaultValue=""><option value="" disabled>Select document</option>{docs.data?.map((d) => <option key={d.id} value={d.id}>{d.filename}</option>)}</select>
        <select className="h-10 rounded-md border bg-background px-3 text-sm" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}><option>easy</option><option>medium</option><option>hard</option></select>
        <Input type="number" min={3} max={25} value={count} onChange={(e) => setCount(Number(e.target.value))} />
        <Button disabled={!documentId || generate.isPending} onClick={() => generate.mutate()}><WandSparkles size={16} />Generate</Button>
      </Card>
      <div className="grid gap-4">{quizzes.data?.map((quiz, quizIndex) => {
        const score = quizScore(quiz);
        const hasChecked = isQuizChecked(quiz);
        const weak = weakAreas(quiz);
        return (
          <Card key={quiz.id} className="surface p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold">Quiz {quizIndex + 1}</h2>
                <p className="text-xs text-muted-foreground">{quiz.difficulty} difficulty • {quiz.questions.length} questions</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {hasChecked && <div className="rounded-md bg-primary/10 px-3 py-2 text-sm font-semibold text-primary">Score: {score}/{quiz.questions.length}</div>}
                <Button className="bg-accent text-accent-foreground hover:bg-accent" onClick={() => checkQuiz(quiz)}><CheckCircle2 size={16} />Check</Button>
                <Button className="bg-background text-foreground hover:bg-muted" onClick={() => exportQuiz(quiz.id)}><Download size={16} />Export</Button>
                <Button className="bg-background text-muted-foreground hover:bg-muted" onClick={() => remove.mutate(quiz.id)}><Trash2 size={16} /></Button>
              </div>
            </div>
            {hasChecked && (
              <div className={`mb-4 rounded-lg border p-4 ${weak.length ? "border-amber-200 bg-amber-50 text-amber-950" : "border-primary/30 bg-primary/10 text-primary"}`}>
                <div className="flex items-center gap-2 font-semibold"><Target size={18} /> {weak.length ? "Weak areas to review" : "Great work"}</div>
                {weak.length ? (
                  <div className="mt-3 space-y-3 text-sm">
                    <p>You missed {weak.length} question{weak.length > 1 ? "s" : ""}. Focus on these concepts before generating the next quiz.</p>
                    <div className="grid gap-2">
                      {weak.slice(0, 4).map(({ question, index }) => (
                        <div key={index} className="rounded-md bg-white/70 p-3">
                          <div className="font-semibold">Question {index + 1}: {question.type.replace("_", " ")}</div>
                          <div className="mt-1 text-sm">{question.question}</div>
                          <div className="mt-2 text-xs"><b>Review tip:</b> Re-read the source section around “{question.correct_answer}” and explain why it is the answer in your own words.</div>
                          {question.explanation && <div className="mt-1 text-xs"><b>Solution clue:</b> {question.explanation}</div>}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-sm">You answered everything correctly. Move to a harder difficulty or generate a new quiz from another document.</p>
                )}
              </div>
            )}
            <div className="space-y-4">
              {quiz.questions.map((q, idx) => {
                const key = answerKey(quiz.id, idx);
                const selected = answers[key] ?? "";
                const questionChecked = checked[key];
                const correct = isCorrect(selected, q.correct_answer);
                const choices = q.options.length ? q.options : q.type === "true_false" ? ["true", "false"] : [];
                return (
                  <div key={idx} className="rounded-lg border bg-background p-4 text-sm">
                    <div className="mb-3 flex items-start gap-2">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-primary/10 text-xs font-bold text-primary">{idx + 1}</span>
                      <div className="flex-1">
                        <b>{q.question}</b>
                        <div className="mt-1 text-xs uppercase tracking-wide text-muted-foreground">{q.type.replace("_", " ")}</div>
                      </div>
                      {questionChecked && (correct ? <CheckCircle2 className="text-primary" size={20} /> : <XCircle className="text-red-500" size={20} />)}
                    </div>
                    {choices.length > 0 ? (
                      <div className="ml-9 grid gap-2">
                        {choices.map((choice) => (
                          <label key={choice} className={`flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2 transition ${selected === choice ? "border-primary bg-primary/10" : "bg-muted/50 hover:bg-muted"}`}>
                            <input
                              className="accent-[hsl(var(--primary))]"
                              type="radio"
                              name={key}
                              checked={selected === choice}
                              onChange={() => setAnswers((prev) => ({ ...prev, [key]: choice }))}
                            />
                            <span>{choice}</span>
                          </label>
                        ))}
                      </div>
                    ) : (
                      <div className="ml-9">
                        <Input placeholder="Type your answer..." value={selected} onChange={(event) => setAnswers((prev) => ({ ...prev, [key]: event.target.value }))} />
                      </div>
                    )}
                    {questionChecked && (
                      <div className={`ml-9 mt-3 rounded-md border p-3 ${correct ? "border-primary/30 bg-primary/10 text-primary" : "border-red-200 bg-red-50 text-red-700"}`}>
                        <div className="font-semibold">{correct ? "Correct" : "Not quite"}</div>
                        <div className="mt-1">Correct answer: <b>{q.correct_answer}</b></div>
                      </div>
                    )}
                    {questionChecked && (
                      <details className="ml-9 mt-3 rounded-md border bg-muted/50 p-3">
                        <summary className="flex cursor-pointer items-center gap-2 font-semibold"><Lightbulb size={16} className="text-primary" /> Solution</summary>
                        <p className="mt-2 leading-6 text-muted-foreground">{q.explanation}</p>
                      </details>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        );
      })}</div>
    </div>
  );
}
