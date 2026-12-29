import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/store/authStore";
import { Link } from "react-router-dom";
import { advancedApi } from "@/features/advanced/api";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
export function WorkloadRescue() {
  const [minutes, setMinutes] = useState(180);
  const userId = useAuthStore((state) => state.user?.id);
  const [scenario, setScenario] = useState(minutes);
  useEffect(() => { const timer = window.setTimeout(() => setScenario(minutes), 250); return () => window.clearTimeout(timer); }, [minutes]);
  const { data, isFetching, error: queryError } = useQuery({ queryKey: ["workload-rescue", userId, scenario], queryFn: () => advancedApi.workloadRescue(scenario), enabled: Boolean(userId), staleTime: 0, refetchOnWindowFocus: true });
  const loading = isFetching || minutes !== scenario;
  const error = queryError ? "Could not assess deadlines. Try adjusting the study time again." : "";
  return <Card className="border-primary/30"><CardHeader><CardTitle>Deadline Rescue</CardTitle><CardDescription>Catch deadline overload early and explore a realistic recovery scenario using your actual tasks and focus sessions.</CardDescription></CardHeader><CardContent className="space-y-4"><label className="block text-sm">What if I study {minutes / 60} hours daily?<input aria-label="Daily study capacity" type="range" min={30} max={720} step={30} value={minutes} onChange={(event) => setMinutes(Number(event.target.value))} className="mt-3 w-full accent-primary" /></label>{loading ? <p role="status" className="text-sm">Checking deadline capacity...</p> : error ? <p role="alert" className="text-sm text-danger-foreground">{error}</p> : data && <><p className="text-sm font-medium">{data.conclusion}</p><div className="flex flex-wrap gap-4 text-sm"><span>{data.atRiskCount} deadlines needing attention</span><span>{data.requiredMinutes} estimated minutes of work</span><span>{data.peakShortfallMinutes} min largest gap</span></div>{data.deadlines.map((task) => <div key={task.id} className="rounded-xl border p-3 text-sm"><div className="flex justify-between gap-3"><strong>{task.title}</strong><span className={task.risk === "manageable" ? "text-primary-text" : "text-warning-foreground"}>{task.risk}</span></div><p className="mt-1 text-xs text-muted-foreground">{task.subject} | Due {new Date(task.dueDate).toLocaleString()} | {task.remainingMinutes} estimated minutes remaining ({task.estimateSource})</p><p className="mt-2">{task.nextAction}</p></div>)}{data.missingDeadlineCount > 0 && <p className="text-sm">{data.missingDeadlineCount} tasks have no due date and cannot be assessed.</p>}<details className="text-xs text-muted-foreground"><summary className="cursor-pointer">How this scenario is calculated</summary><p className="mt-2">{data.assumptions}</p></details><Button asChild variant="outline"><Link to="/tasks">Review tasks and deadlines</Link></Button></>}</CardContent></Card>;
}
