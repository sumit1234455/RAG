import { FormEvent, useState } from "react";
import { Navigate } from "react-router-dom";
import { toast } from "sonner";
import { BookOpenCheck, FileText, GraduationCap, KeyRound, MessageSquareText, ShieldCheck } from "lucide-react";

import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { useAuth } from "../hooks/useAuth";
import { api } from "../services/api";

export default function AuthPage() {
  const { token, login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [loading, setLoading] = useState(false);
  if (token) return <Navigate to="/" replace />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setLoading(true);
    try {
      if (mode === "forgot") {
        await api.post("/auth/forgot-password", { email: String(form.get("email")) });
        toast.success("Reset instructions sent if the email exists");
        setMode("login");
      } else if (mode === "register") {
        if (String(form.get("password")) !== String(form.get("confirm"))) {
          toast.error("Passwords do not match");
          return;
        }
        await register(String(form.get("name")), String(form.get("email")), String(form.get("password")));
        toast.success("Account created");
      } else {
        await login(String(form.get("email")), String(form.get("password")));
        toast.success("Welcome back");
      }
    } catch (error: any) {
      toast.error(error.response?.data?.detail ?? "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  async function googleSignIn() {
    try {
      await api.post("/auth/google", {});
    } catch (error: any) {
      toast.error(error.response?.data?.detail ?? "Google sign-in is not configured yet");
    }
  }

  return (
    <div className="grid min-h-screen bg-background px-4 lg:grid-cols-[1.05fr_0.95fr]">
      <section className="hidden place-items-center p-10 lg:grid">
        <div className="max-w-xl">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-sm font-semibold text-primary">
            <BookOpenCheck size={16} /> AI learning workspace
          </div>
          <h1 className="text-5xl font-bold leading-tight">Study from your own material, with answers you can trace.</h1>
          <p className="mt-5 text-lg leading-8 text-muted-foreground">Upload notes, PDFs, and docs. Ask questions, generate summaries, and build quizzes grounded in your source files.</p>
          <div className="mt-8 grid gap-3">
            {[["Source-aware chat", MessageSquareText], ["Summary and study notes", FileText], ["Quiz generation", BookOpenCheck]].map(([label, Icon]) => <div key={String(label)} className="flex items-center gap-3 rounded-lg border bg-card p-4"><Icon size={20} className="text-primary" /><span className="font-semibold">{String(label)}</span></div>)}
          </div>
        </div>
      </section>
      <section className="grid place-items-center">
        <Card className="surface w-full max-w-[460px] p-7">
          <div className="mb-6 flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-lg bg-primary text-primary-foreground"><GraduationCap size={24} /></div>
            <div>
              <div className="text-2xl font-bold">{mode === "forgot" ? "Reset password" : "Welcome to StudyForge"}</div>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">{mode === "forgot" ? "Enter your email to receive recovery instructions." : "Sign in or create an account to continue."}</p>
            </div>
          </div>
          {mode !== "forgot" && (
            <>
              <Button className="mb-4 w-full bg-background text-foreground hover:bg-muted" onClick={googleSignIn}>
                <span className="grid h-5 w-5 place-items-center rounded-full border text-xs font-bold">G</span>
                Continue with Google
              </Button>
              <div className="mb-4 flex items-center gap-3 text-xs text-muted-foreground"><div className="h-px flex-1 bg-border" />or continue with email<div className="h-px flex-1 bg-border" /></div>
              <div className="mb-4 grid grid-cols-2 rounded-md bg-muted p-1">
                <button className={`rounded px-3 py-2 text-sm font-semibold ${mode === "login" ? "bg-card shadow-sm" : ""}`} onClick={() => setMode("login")}>Login</button>
                <button className={`rounded px-3 py-2 text-sm font-semibold ${mode === "register" ? "bg-card shadow-sm" : ""}`} onClick={() => setMode("register")}>Register</button>
              </div>
            </>
          )}
          <form className="space-y-3" onSubmit={submit}>
            {mode === "register" && <Input name="name" placeholder="Full name" required />}
            <Input name="email" type="email" placeholder="Email address" required />
            {mode !== "forgot" && <Input name="password" type="password" placeholder="Password" minLength={8} required />}
            {mode === "register" && <Input name="confirm" type="password" placeholder="Confirm password" minLength={8} required />}
            {mode === "login" && <div className="flex justify-end"><button type="button" className="text-sm font-semibold text-primary" onClick={() => setMode("forgot")}>Forgot password?</button></div>}
            <Button className="w-full" disabled={loading}>
              {loading ? "Please wait..." : mode === "forgot" ? <><KeyRound size={16} /> Send reset link</> : mode === "login" ? "Login" : "Create account"}
            </Button>
          </form>
          {mode === "forgot" ? (
            <button className="mt-4 w-full text-center text-sm font-semibold text-primary" onClick={() => setMode("login")}>Back to login</button>
          ) : (
            <div className="mt-5 flex items-start gap-2 rounded-md bg-muted p-3 text-xs leading-5 text-muted-foreground">
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-primary" />
              Your uploads are scoped to your account. AI answers are generated from retrieved document context.
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}
