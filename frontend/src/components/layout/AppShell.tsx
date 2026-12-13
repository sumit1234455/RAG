import { useQuery } from "@tanstack/react-query";
import { BarChart3, BookOpen, ChevronDown, FileQuestion, Files, LayoutDashboard, LogOut, MessageSquare, Moon, Search, Sparkles, Sun } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";

import { Button } from "../ui/button";
import { api } from "../../services/api";
import type { Chat, DocumentItem, Quiz, Summary } from "../../types/api";
import { useAuth } from "../../hooks/useAuth";
import { cn } from "../../lib/utils";

const nav = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/documents", label: "Documents", icon: Files },
  { href: "/chat", label: "AI Chat", icon: MessageSquare },
  { href: "/summaries", label: "Summaries", icon: BookOpen },
  { href: "/quizzes", label: "Quizzes", icon: FileQuestion },
  { href: "/analytics", label: "Analytics", icon: BarChart3 }
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const [dark, setDark] = useState(document.documentElement.classList.contains("dark"));
  const [profileOpen, setProfileOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const documents = useQuery({ queryKey: ["documents"], queryFn: () => api.get<DocumentItem[]>("/documents").then((r) => r.data) });
  const chats = useQuery({ queryKey: ["chats"], queryFn: () => api.get<Chat[]>("/chats").then((r) => r.data) });
  const summaries = useQuery({ queryKey: ["summaries"], queryFn: () => api.get<Summary[]>("/summaries").then((r) => r.data) });
  const quizzes = useQuery({ queryKey: ["quizzes"], queryFn: () => api.get<Quiz[]>("/quizzes").then((r) => r.data) });
  const displayName = user?.name || user?.email?.split("@")[0] || "Student";
  const initials = displayName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  function toggleDark() {
    document.documentElement.classList.toggle("dark");
    setDark(document.documentElement.classList.contains("dark"));
  }

  const query = search.trim().toLowerCase();
  const searchResults = query
    ? [
        ...(documents.data ?? []).filter((item) => item.filename.toLowerCase().includes(query)).map((item) => ({ label: item.filename, type: "Document", href: "/documents" })),
        ...(chats.data ?? []).filter((item) => item.title.toLowerCase().includes(query)).map((item) => ({ label: item.title, type: "Chat", href: "/chat" })),
        ...(summaries.data ?? []).filter((item) => item.short_summary.toLowerCase().includes(query)).map((item) => ({ label: item.short_summary, type: "Summary", href: "/summaries" })),
        ...(quizzes.data ?? []).filter((item) => `quiz ${item.id} ${item.difficulty}`.toLowerCase().includes(query)).map((item) => ({ label: `Quiz #${item.id} (${item.difficulty})`, type: "Quiz", href: "/quizzes" })),
      ].slice(0, 8)
    : [];

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[280px_1fr]">
      <aside className="surface sticky top-0 z-20 border-b lg:h-screen lg:border-b-0 lg:border-r">
        <div className="relative px-4 py-4">
          <button className="flex w-full items-center gap-3 rounded-lg border bg-background p-3 text-left transition hover:bg-muted" onClick={() => setProfileOpen((open) => !open)}>
            <div className="grid h-11 w-11 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{initials}</div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-bold">{displayName}</div>
              <div className="mt-1 text-xs font-medium text-muted-foreground">StudyForge AI</div>
            </div>
            <ChevronDown size={16} className="text-muted-foreground" />
          </button>
          {profileOpen && (
            <div className="surface absolute left-4 right-4 top-20 z-30 rounded-lg border p-4 shadow-lg">
              <div className="flex items-center gap-3 border-b pb-4">
                <div className="grid h-12 w-12 place-items-center rounded-full bg-primary text-base font-bold text-primary-foreground">{initials}</div>
                <div className="min-w-0">
                  <div className="truncate font-semibold">{displayName}</div>
                  <div className="mt-1 truncate text-sm text-muted-foreground">{user?.email}</div>
                </div>
              </div>
              <div className="py-2">
                <button className="w-full rounded-md px-3 py-2 text-left text-sm font-medium hover:bg-muted" onClick={() => alert("Change password flow will be added with email reset setup.")}>Change password</button>
                <button className="w-full rounded-md px-3 py-2 text-left text-sm font-medium hover:bg-muted" onClick={() => setDetailsOpen((open) => !open)}>Profile details</button>
              </div>
              {detailsOpen && (
                <div className="mb-3 rounded-md border bg-background p-3 text-sm">
                  <div className="grid gap-2">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Name</div>
                      <div className="mt-1 font-medium">{displayName}</div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Email</div>
                      <div className="mt-1 break-all font-medium">{user?.email}</div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Role</div>
                        <div className="mt-1 font-medium">{user?.role ?? "student"}</div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Account</div>
                        <div className="mt-1 font-medium">Email login</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              <Button className="w-full bg-muted text-foreground hover:bg-muted" onClick={logout}><LogOut size={16} /> Logout</Button>
            </div>
          )}
        </div>
        <div className="relative mx-4 mb-4 hidden lg:block">
          <div className="flex items-center gap-2 rounded-md border bg-background px-3 py-2 text-sm text-muted-foreground">
            <Search size={15} />
            <input
              className="w-full bg-transparent text-foreground outline-none placeholder:text-muted-foreground"
              placeholder="Search notes, chats, quizzes"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          {query && (
            <div className="surface absolute left-0 right-0 top-12 z-40 overflow-hidden rounded-lg border shadow-lg">
              {searchResults.length ? (
                searchResults.map((result, index) => (
                  <button
                    key={`${result.type}-${result.label}-${index}`}
                    className="block w-full border-b px-3 py-2 text-left text-sm last:border-b-0 hover:bg-muted"
                    onClick={() => {
                      setSearch("");
                      navigate(result.href);
                    }}
                  >
                    <div className="truncate font-semibold">{result.label}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{result.type}</div>
                  </button>
                ))
              ) : (
                <div className="px-3 py-4 text-sm text-muted-foreground">No matches found</div>
              )}
            </div>
          )}
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:block lg:space-y-1 lg:overflow-visible">
          {nav.map((item) => (
            <NavLink
              key={item.href}
              to={item.href}
              className={({ isActive }) => cn("flex min-w-fit items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground", isActive && "bg-primary/10 text-primary")}
            >
              <item.icon size={17} /> {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="mx-4 mt-4 hidden rounded-lg border bg-background p-4 lg:block">
          <div className="flex items-start gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-md bg-accent text-accent-foreground"><Sparkles size={16} /></div>
            <div>
              <div className="text-sm font-semibold">Study mode</div>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">Upload notes, ask with citations, then generate revision material.</p>
            </div>
          </div>
        </div>
        <div className="hidden border-t p-4 lg:absolute lg:bottom-0 lg:left-0 lg:right-0 lg:block">
          <Button className="w-full bg-muted text-foreground hover:bg-muted" onClick={toggleDark}>{dark ? <Sun size={16} /> : <Moon size={16} />} Theme</Button>
        </div>
      </aside>
      <main className="soft-grid min-w-0 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl">
          {children}
        </div>
      </main>
    </div>
  );
}
