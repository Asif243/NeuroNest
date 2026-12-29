import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, ClipboardList, Copy, ExternalLink, ShieldCheck, Sparkles, Timer, TriangleAlert } from "lucide-react";
import toast from "react-hot-toast";
import { getClassroomActionCenter, getAssignmentSprint, createAssignmentSprint, updateAssignmentStep } from "@/features/classroom/api";
import { getApiErrorMessage } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import type { Task } from "@/types";

const stateLabels: Record<string, string> = { "submission-gap": "Submit next", "brief-changed": "Instructions changed", "due-soon": "Due within 48h", overdue: "Overdue", submitted: "Submission confirmed", returned: "Review feedback", unverified: "Status unverified", planned: "Plan your work" };
const dateLabel = (value: string | null) => value ? new Date(value).toLocaleString() : "No deadline";

export function ClassroomActionCenter() {
  const userId = useAuthStore((state) => state.user?.id);
  const client = useQueryClient();
  const [course, setCourse] = useState("all");
  const [chosen, setChosen] = useState("");
  const [rebuildOpen, setRebuildOpen] = useState(false);
  const center = useQuery({ queryKey: ["classroom", "action-center", userId], queryFn: getClassroomActionCenter, refetchOnWindowFocus: true, staleTime: 10000 });
  const courses = useMemo(() => [...new Map((center.data?.items || []).map((item) => [item.courseId || item.course, item.course])).entries()], [center.data]);
  const items = (center.data?.items || []).filter((item) => course === "all" || (item.courseId || item.course) === course);
  const activeId = items.some((item) => item.id === chosen) ? chosen : items[0]?.id;
  const active = items.find((item) => item.id === activeId);
  const sprint = useQuery({ queryKey: ["classroom", "sprint", userId, activeId], queryFn: () => getAssignmentSprint(activeId!), enabled: Boolean(activeId) });
  const refresh = (task: Task) => {
    client.setQueryData(["classroom", "sprint", userId, task._id], task);
    void client.invalidateQueries({ queryKey: ["classroom", "action-center"] });
    void client.invalidateQueries({ queryKey: ["tasks"] });
    void client.invalidateQueries({ queryKey: ["workload-rescue"] });
  };
  const build = useMutation({ mutationFn: ({ id, rebuild }: { id: string; rebuild: boolean }) => createAssignmentSprint(id, rebuild), onSuccess: (task) => { refresh(task); setRebuildOpen(false); toast.success("Assignment action checklist saved."); }, onError: (error) => toast.error(getApiErrorMessage(error, "Could not build this checklist.")) });
  const update = useMutation({ mutationFn: ({ id, stepId, done }: { id: string; stepId: string; done: boolean }) => updateAssignmentStep(id, stepId, done), onSuccess: refresh, onError: (error) => toast.error(getApiErrorMessage(error, "Could not save checklist progress.")) });
  const steps = sprint.data?.classroomChecklist || [];
  const done = steps.filter((step) => step.done).length;
  const copyProgress = async () => {
    if (!sprint.data) return;
    const task = sprint.data;
    const text = [`Assignment progress: ${task.title}`, `Course: ${task.classroomCourseName || task.subject}`, `Recorded deadline: ${dateLabel(task.dueDate)}`, `Preparation: ${done}/${steps.length} checklist actions complete.`, `Classroom status at last sync: ${task.classroomSubmissionState.replaceAll("_", " ")}`, ...steps.map((step) => `${step.done ? "[x]" : "[ ]"} ${step.title}`), "", "I would like to discuss the remaining work and any available support or deadline flexibility."].join("\n");
    try { await navigator.clipboard.writeText(text); toast.success("Progress note copied. Review it before sharing."); } catch { toast.error("Clipboard access was unavailable."); }
  };
  return <Card className="overflow-hidden border-primary/30 bg-card">
    <CardHeader><Badge variant="outline" className="mb-2 w-fit">Connected learning workspace</Badge><CardTitle className="flex items-center gap-2 text-xl"><ShieldCheck className="h-6 w-6 text-primary-text" />Classroom Action Center</CardTitle><CardDescription>Know what to do next, spot changed deadlines, and close the gap between finished work and an actual Classroom submission.</CardDescription></CardHeader>
    <CardContent className="space-y-5">
      {center.isLoading ? <p role="status" className="text-sm">Checking your Classroom assignments...</p> : center.isError ? <div role="alert" className="space-y-3 text-sm"><p>Could not load your action center.</p><Button variant="outline" onClick={() => void center.refetch()}>Try again</Button></div> : center.data && <>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[["Ready, not submitted", center.data.counts.submissionGaps], ["Overdue", center.data.counts.overdue], ["Deadlines changed this week", center.data.counts.changedDeadlines], ["Submission confirmed", center.data.counts.submitted]].map(([label, value]) => <div key={label} className="rounded-xl border bg-background/60 p-4"><p className="text-2xl font-semibold">{value}</p><p className="mt-1 text-xs text-muted-foreground">{label}</p></div>)}</div>
        {center.data.collisions.length > 0 && <div className="rounded-xl border border-warning/40 bg-warning/10 p-4"><p className="flex items-center gap-2 text-sm font-semibold"><TriangleAlert className="h-4 w-4" />Cross-course deadline collisions</p>{center.data.collisions.map((collision) => <p key={collision.date} className="mt-2 text-sm">{collision.date} (UTC): {collision.count} assignments across {collision.courses.join(", ")}. Start earlier or discuss scope before this day.</p>)}</div>}
        {!items.length && course === "all" ? <p className="text-sm text-muted-foreground">Sync Classroom to bring in assignments and build your first action checklist.</p> : <>
          <label className="block max-w-sm text-sm font-medium">Course<select aria-label="Filter action center by course" value={course} onChange={(event) => { setCourse(event.target.value); setChosen(""); }} className="mt-2 h-10 w-full rounded-md border bg-background px-3"><option value="all">All connected courses</option>{courses.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
          <div className="grid gap-5 xl:grid-cols-[minmax(230px,0.85fr)_minmax(0,1.5fr)]">
            <div className="max-h-[650px] space-y-2 overflow-y-auto pr-1" aria-label="Assignment action queue">{items.map((item) => <button type="button" key={item.id} onClick={() => setChosen(item.id)} className={`w-full rounded-xl border p-4 text-left transition hover:border-primary/60 ${activeId === item.id ? "border-primary bg-primary/10" : "bg-background/50"}`}><div className="flex items-start justify-between gap-2"><p className="text-sm font-medium">{item.title}</p>{item.state === "submitted" ? <CheckCircle2 className="h-4 w-4 shrink-0 text-primary-text" /> : <ArrowRight className="h-4 w-4 shrink-0" />}</div><p className="mt-1 text-xs text-muted-foreground">{item.course}</p><Badge variant={item.state === "submission-gap" || item.state === "overdue" ? "destructive" : "outline"} className="mt-3">{stateLabels[item.state] || item.state}</Badge><p className="mt-2 text-xs text-muted-foreground">{dateLabel(item.dueDate)}</p>{item.totalSteps > 0 && <p className="mt-2 text-xs">{item.completedSteps}/{item.totalSteps} preparation actions</p>}</button>)}</div>
            <div className="min-w-0 rounded-xl border bg-background/60 p-4 sm:p-5">{active && <div className="space-y-4"><div><h3 className="font-semibold">{active.title}</h3><p className="mt-1 text-xs text-muted-foreground">{active.course} | Due {dateLabel(active.dueDate)}</p></div><p className={`rounded-lg p-3 text-sm ${active.state === "submission-gap" ? "bg-warning/15" : "bg-muted/60"}`}>{active.reason}</p>
              {active.dueChangedAt && <p className="rounded-lg border border-warning/40 p-3 text-sm">Teacher deadline update: {dateLabel(active.previousDueDate)} &rarr; {dateLabel(active.dueDate)}. Detected {dateLabel(active.dueChangedAt)}.</p>}
              {active.link && <Button asChild variant="outline" size="sm"><a href={active.link} target="_blank" rel="noreferrer">Open assignment in Classroom<ExternalLink className="h-3.5 w-3.5" /></a></Button>}
              {sprint.isLoading ? <p role="status" className="text-sm">Loading saved preparation...</p> : sprint.isError ? <p role="alert" className="text-sm text-danger-foreground">Could not load this assignment. Select it again or refresh.</p> : sprint.data && <>
                <details className="rounded-lg border p-3 text-sm"><summary className="cursor-pointer font-medium">Original teacher instructions</summary><p className="mt-3 max-h-56 overflow-y-auto whitespace-pre-wrap leading-6 text-muted-foreground">{sprint.data.description || "No written description was imported. Open Classroom to review attachments and instructions."}</p></details>
                {steps.length ? <><div className="flex items-center justify-between gap-3"><h4 className="flex items-center gap-2 text-sm font-semibold"><ClipboardList className="h-4 w-4" />Your assignment sprint</h4><Badge variant="outline">{sprint.data.classroomChecklistSource === "ai" ? "AI suggested" : "Brief-based suggestions"}</Badge></div><Progress value={done / steps.length * 100} /><p className="text-xs text-muted-foreground">{done}/{steps.length} actions complete. Checkboxes track preparation; only Classroom confirms submission.</p><div className="space-y-2">{steps.map((step) => <label key={step._id} className="flex cursor-pointer items-start gap-3 rounded-lg border p-3"><Checkbox className="mt-0.5" checked={step.done} disabled={update.isPending || build.isPending} onCheckedChange={(value) => update.mutate({ id: sprint.data!._id, stepId: step._id, done: value === true })} /><span className={`flex-1 text-sm ${step.done ? "text-muted-foreground line-through" : ""}`}>{step.title}<span className="mt-1 block text-xs text-muted-foreground">Suggested {step.minutes} min</span></span></label>)}</div><div className="flex flex-wrap gap-2"><Button asChild size="sm"><Link to={`/pomodoro?taskId=${encodeURIComponent(active.id)}`}><Timer className="h-4 w-4" />Start focused work</Link></Button><Button size="sm" variant="outline" onClick={() => void copyProgress()}><Copy className="h-4 w-4" />Copy progress note</Button><Button size="sm" variant="ghost" disabled={build.isPending || update.isPending} onClick={() => setRebuildOpen(true)}>Rebuild checklist</Button></div></> : <div className="space-y-3 rounded-xl border border-dashed p-4"><p className="text-sm">Turn this assignment's brief into small actions you can complete and track. Suggestions stay available if AI is offline.</p><Button disabled={build.isPending} onClick={() => build.mutate({ id: active.id, rebuild: false })}><Sparkles className="h-4 w-4" />{build.isPending ? "Building your sprint..." : "Build assignment sprint"}</Button></div>}
              </>}
              <p className="text-xs text-muted-foreground">Status last checked: {dateLabel(active.lastSyncedAt)}. Use Refresh sync after submitting in Classroom. Suggested actions never replace teacher requirements.</p>
            </div>}</div>
          </div>
        </>}
      </>}
      <ConfirmDialog open={rebuildOpen} onOpenChange={setRebuildOpen} title="Rebuild assignment checklist?" description="This replaces your current preparation checklist and resets its checkmarks using the latest imported instructions." confirmLabel="Rebuild checklist" isPending={build.isPending} onConfirm={() => activeId && build.mutate({ id: activeId, rebuild: true })} />
    </CardContent>
  </Card>;
}
