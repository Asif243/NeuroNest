import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ArrowUp, Bot, BookOpenCheck, Bug, Check, Code2, ExternalLink, FileCode2, GraduationCap, LoaderCircle, Sparkles, TerminalSquare, UserRound, WandSparkles } from "lucide-react";
import toast from "react-hot-toast";
import { advancedApi, type CodingLabWorkspace } from "@/features/advanced/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Mode = "coach" | "debug" | "quiz";
type Message = { role: "user" | "assistant"; content: string };
const MODES: Array<{ id: Mode; label: string; hint: string; icon: typeof WandSparkles }> = [
  { id: "coach", label: "Solve together", hint: "Break down a course assignment", icon: WandSparkles },
  { id: "debug", label: "Debug with me", hint: "Trace an error and test a fix", icon: Bug },
  { id: "quiz", label: "Quiz me", hint: "Practice from your coursework", icon: BookOpenCheck },
];

export function CodingLabPage() {
  const [workspace, setWorkspace] = useState<CodingLabWorkspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [courseId, setCourseId] = useState("");
  const [assignmentId, setAssignmentId] = useState("");
  const [mode, setMode] = useState<Mode>("coach");
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    advancedApi.codingWorkspace().then((data) => {
      setWorkspace(data);
      if (data.courses[0]) setCourseId(data.courses[0].id);
    }).catch((error) => toast.error(error instanceof Error ? error.message : "Could not load Classroom coursework.")).finally(() => setLoading(false));
  }, []);

  const assignments = useMemo(() => workspace?.assignments.filter((item) => item.classroomCourseId === courseId) || [], [workspace, courseId]);
  const course = workspace?.courses.find((item) => item.id === courseId);
  const selected = assignments.find((item) => item._id === assignmentId);

  useEffect(() => {
    setAssignmentId("");
    setMessages([]);
  }, [courseId]);

  const send = async (text = draft, requestedMode: Mode = mode, fresh = false) => {
    const content = text.trim();
    if (!content || !courseId || sending) return;
    const next = [...(fresh ? [] : messages), { role: "user" as const, content }].slice(-12);
    setMessages(next);
    setDraft("");
    setSending(true);
    try {
      const answer = await advancedApi.codingCoach({ courseId, ...(assignmentId ? { assignmentId } : {}), mode: requestedMode, messages: next });
      setMessages((current) => [...current, { role: "assistant", content: answer }]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The coding coach could not reply.");
      setMessages((current) => [...current, { role: "assistant", content: "I couldn't reach the coding coach. Your question is still here; please try again." }]);
    } finally {
      setSending(false);
      requestAnimationFrame(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }));
    }
  };

  const startMode = (nextMode: Mode) => {
    setMode(nextMode);
    setMessages([]);
    if (nextMode === "quiz") void send("Start a five-question interactive quiz using the selected assignment, or the assignments from this course if none is selected.", "quiz", true);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void send(); }
  };

  return (
    <main className="mx-auto max-w-[1500px] space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] sm:p-7">
        <div className="flex items-center gap-4">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-primary to-violet-500 text-primary-foreground shadow-lg"><Code2 className="h-7 w-7" /></div>
          <div><div className="flex items-center gap-2"><h1 className="text-2xl font-bold tracking-tight">Coding Lab</h1><Badge variant="info"><Sparkles className="h-3 w-3" /> Qwen coach</Badge></div><p className="mt-1 max-w-2xl text-sm text-muted-foreground">Your coursework-aware coding desk. Pick an assignment, work through it, and learn the reasoning behind each fix.</p></div>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-secondary px-3 py-2 text-xs text-muted-foreground"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Student-run checks · no code execution</div>
      </header>

      <div className="grid min-h-[650px] gap-5 xl:grid-cols-[300px_minmax(0,1fr)_280px]">
        <aside className="space-y-4 rounded-3xl border border-border bg-card p-4 shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-2 px-1"><GraduationCap className="h-4 w-4 text-primary-text" /><h2 className="text-sm font-semibold">My coursework</h2></div>
          {loading ? <div className="flex items-center gap-2 p-4 text-sm text-muted-foreground"><LoaderCircle className="h-4 w-4 animate-spin" /> Loading synced courses…</div> : !workspace?.connected ? <div className="rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">Connect Google Classroom to bring your courses and assignments into the Lab.<a href="/classroom" className="mt-3 inline-flex items-center gap-1 font-medium text-primary-text">Connect Classroom <ExternalLink className="h-3 w-3" /></a></div> : workspace.courses.length === 0 ? <div className="rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">No technical course names detected yet. Sync Classroom, then use a course with programming, computing, data, software, or engineering in its name.</div> : <>
            <label className="block space-y-1.5"><span className="px-1 text-xs text-muted-foreground">Technical course</span><select value={courseId} onChange={(event) => setCourseId(event.target.value)} className="h-11 w-full rounded-xl border border-border bg-input-background px-3 text-sm text-foreground">{workspace.courses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <div className="space-y-2"><div className="flex items-center justify-between px-1"><span className="text-xs text-muted-foreground">Assignments</span><Badge variant="secondary">{assignments.length}</Badge></div>
              <button onClick={() => setAssignmentId("")} className={cn("w-full rounded-xl border p-3 text-left text-sm transition", !assignmentId ? "border-primary/50 bg-primary/5" : "border-border hover:bg-muted/40")}><div className="font-medium">Whole course</div><div className="mt-1 text-xs text-muted-foreground">Use all synced assignment briefs</div></button>
              {assignments.map((item) => <button key={item._id} onClick={() => { setAssignmentId(item._id); setMessages([]); }} className={cn("w-full rounded-xl border p-3 text-left transition", assignmentId === item._id ? "border-primary/50 bg-primary/5" : "border-border hover:bg-muted/40")}><div className="flex items-start gap-2"><FileCode2 className="mt-0.5 h-4 w-4 shrink-0 text-primary-text" /><span className="min-w-0 flex-1 truncate text-sm font-medium">{item.title}</span></div><div className="mt-2 flex items-center justify-between gap-1"><Badge variant={item.status === "done" ? "success" : "secondary"}>{item.classroomSubmissionState?.replaceAll("_", " ") || item.status}</Badge>{item.classroomLink && <a aria-label="Open in Classroom" href={item.classroomLink} target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()} className="text-primary-text"><ExternalLink className="h-3.5 w-3.5" /></a>}</div></button>)}
              {assignments.length === 0 && <p className="px-2 py-3 text-xs text-muted-foreground">No synced assignments in this course yet.</p>}
            </div>
          </>}
        </aside>

        <section className="flex min-h-[650px] flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-card)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4"><div><h2 className="font-semibold">{course?.name || "Your coding workspace"}</h2><p className="mt-0.5 text-xs text-muted-foreground">{selected ? selected.title : "Course-wide practice"}</p></div>{selected?.classroomLink && <Button variant="outline" size="sm" asChild><a href={selected.classroomLink} target="_blank" rel="noreferrer">Open assignment <ExternalLink className="h-3.5 w-3.5" /></a></Button>}</div>
          <div className="grid grid-cols-3 gap-2 border-b border-border p-3 sm:px-5">{MODES.map((item) => { const Icon = item.icon; return <button key={item.id} disabled={!courseId || sending || (item.id === "quiz" && assignments.length === 0)} onClick={() => startMode(item.id)} className={cn("rounded-2xl border p-3 text-left transition hover:-translate-y-0.5 disabled:opacity-50", mode === item.id ? "border-primary/50 bg-primary/5 shadow-sm" : "border-border hover:bg-muted/30")}><div className="flex items-center gap-2 text-sm font-semibold"><Icon className="h-4 w-4 text-primary-text" />{item.label}</div><p className="mt-1 hidden text-xs text-muted-foreground sm:block">{item.hint}</p></button>; })}</div>
          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6" aria-live="polite">
            {messages.length === 0 && <div className="mx-auto flex min-h-[350px] max-w-lg flex-col items-center justify-center text-center"><div className="mb-4 grid h-16 w-16 place-items-center rounded-3xl bg-primary/10 text-primary-text"><TerminalSquare className="h-8 w-8" /></div><h3 className="text-lg font-semibold">{course ? `Ready for ${course.name}` : "Choose a course to begin"}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{selected ? `I’ve loaded “${selected.title}” from your synced assignment.` : "Select an assignment or use the course briefs. Then choose a work mode or ask your own question."}</p>{!courseId && !loading && workspace?.courses.length === 0 && <a href="/classroom" className="mt-4 text-sm font-medium text-primary-text">Set up Classroom sync →</a>}</div>}
            {messages.map((message, index) => <div key={index} className={cn("flex gap-3", message.role === "user" && "flex-row-reverse")}><span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl", message.role === "assistant" ? "bg-primary/10 text-primary-text" : "bg-secondary text-secondary-foreground")}>{message.role === "assistant" ? <Bot className="h-4 w-4" /> : <UserRound className="h-4 w-4" />}</span><div className={cn("max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6", message.role === "user" ? "bg-primary text-primary-foreground" : "border border-border bg-surface-secondary text-body")}>{message.content}</div></div>)}
            {sending && <div className="ml-12 flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="h-4 w-4 animate-spin" /> Building the next step…</div>}
          </div>
          <div className="border-t border-border p-4 sm:p-5"><div className="flex items-end gap-2"><Textarea rows={2} maxLength={4000} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={onKeyDown} disabled={!courseId} placeholder={mode === "debug" ? "Paste code and the error or unexpected output…" : mode === "quiz" ? "Answer the quiz or ask for a hint…" : "Ask about the assignment, paste code, or share your approach…"} /><Button size="icon" aria-label="Send to coding coach" disabled={!draft.trim() || !courseId || sending} onClick={() => void send()}><ArrowUp className="h-4 w-4" /></Button></div><p className="mt-2 text-center text-[11px] text-muted-foreground">Hints and reasoning grounded in your synced coursework · you stay in control of the code</p></div>
        </section>

        <aside className="space-y-4">
          <div className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]"><div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary-text" /><h2 className="text-sm font-semibold">Lab workflow</h2></div><ol className="mt-4 space-y-4">{[["01", "Pick a brief", "Choose a synced assignment or explore the course."], ["02", "Work a mode", "Get guided hints, debug reasoning, or a live quiz."], ["03", "Verify your fix", "Run the suggested check in your own editor." ]].map(([n, title, body]) => <li key={n} className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-primary/10 text-[10px] font-bold text-primary-text">{n}</span><div><div className="text-sm font-medium">{title}</div><p className="mt-1 text-xs leading-5 text-muted-foreground">{body}</p></div></li>)}</ol></div>
          <div className="rounded-3xl border border-border bg-gradient-to-br from-primary/10 via-card to-violet-500/10 p-5"><div className="flex items-center gap-2 text-sm font-semibold"><Check className="h-4 w-4 text-emerald-600" /> Your learning stays yours</div><p className="mt-2 text-xs leading-5 text-muted-foreground">The coach uses only coursework synced to your account. It explains and suggests; it does not submit assignments or claim to run your code.</p></div>
          <div className="rounded-3xl border border-border bg-card p-5"><div className="flex items-center gap-2"><BookOpenCheck className="h-4 w-4 text-primary-text" /><h2 className="text-sm font-semibold">Selected brief</h2></div>{selected ? <><p className="mt-3 text-sm font-medium">{selected.title}</p><p className="mt-2 line-clamp-6 whitespace-pre-wrap text-xs leading-5 text-muted-foreground">{selected.description || "No assignment description was synced."}</p></> : <p className="mt-3 text-xs leading-5 text-muted-foreground">Pick one assignment to see its brief here. Course-wide mode can use all synced briefs for quiz practice.</p>}</div>
        </aside>
      </div>
    </main>
  );
}
