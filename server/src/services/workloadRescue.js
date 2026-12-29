// Explainable workload planning; estimates are assumptions, never clinical scores.
export function buildWorkloadRescue(tasks, sessions = [], dailyMinutes = 180, now = new Date()) {
  const open = tasks.filter((task) => task.status !== "done");
  const horizon = new Date(now.getTime() + 7 * 86400000);
  const relevant = open.filter((task) => task.dueDate && new Date(task.dueDate) <= horizon).sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate) || ({ high: 0, medium: 1, low: 2 }[a.priority] ?? 1) - ({ high: 0, medium: 1, low: 2 }[b.priority] ?? 1));
  let cumulative = 0;
  const deadlines = relevant.map((task) => {
    const due = new Date(task.dueDate);
    const logged = sessions.filter((session) => String(session.task) === String(task._id)).reduce((sum, session) => sum + session.minutes, 0);
    const estimate = task.estimatedMinutes || (task.priority === "high" ? 120 : task.priority === "low" ? 60 : 90);
    const remainingMinutes = Math.max(25, estimate - logged);
    cumulative += remainingMinutes;
    // Rolling 24-hour capacity, prorated for near deadlines; no past time counted.
    const daysLeft = Math.max(0, (due - now) / 86400000);
    const capacityMinutes = Math.floor(Math.min(7, daysLeft) * dailyMinutes);
    const shortfallMinutes = Math.max(0, cumulative - capacityMinutes);
    const overdue = due < now;
    return { id: String(task._id), title: task.title, subject: task.subject, dueDate: due, remainingMinutes, estimateSource: task.estimatedMinutes ? "your estimate" : "priority default", loggedMinutes: logged, cumulativeMinutes: cumulative, capacityMinutes, shortfallMinutes, risk: overdue ? "overdue" : shortfallMinutes ? "at-risk" : "manageable", nextAction: overdue ? `Ask about an extension for "${task.title}" and start a 25-minute recovery session.` : shortfallMinutes ? `Start "${task.title}" with 25 minutes today; reduce scope or discuss an extension before the deadline.` : `Reserve ${remainingMinutes} minutes for "${task.title}" before its deadline.` };
  });
  const atRisk = deadlines.filter((task) => task.risk !== "manageable");
  const peakShortfallMinutes = deadlines.reduce((max, task) => Math.max(max, task.shortfallMinutes), 0);
  return { dailyMinutes, assessedAt: now, horizonDays: 7, tasksAssessed: open.length, missingDeadlineCount: open.filter((task) => !task.dueDate).length, requiredMinutes: cumulative, peakShortfallMinutes, atRiskCount: atRisk.length, deadlines, conclusion: !deadlines.length ? "No deadlines are recorded in the next seven days. Add due dates to assess your workload." : atRisk.length ? `${atRisk.length} deadline(s) need attention. The largest estimated time gap is ${peakShortfallMinutes} minutes. Start with the earliest deadline and adjust scope or ask for support.` : "Your recorded deadlines fit within this study-time scenario. Protect breaks and reassess as work changes.", assumptions: "Uses your task effort estimate when provided, otherwise high 120, medium 90, low 60 minutes. Recorded focus time is subtracted, with a 25-minute minimum for open tasks. Tasks are considered in deadline order. Capacity is prorated from now to each deadline. This is a planning estimate; unrecorded work and availability may change the result." };
}

export function buildStressGuidance(context) {
  const evidence = [`${context.overdueTasks} overdue task(s)`, `${context.focusMinutes} recorded focus minutes in 30 days`];
  if (context.averageReportedStress !== null) evidence.push(`average self-reported stress ${context.averageReportedStress}/100`);
  if (context.averageMood !== null) evidence.push(`average mood ${context.averageMood}/5`);
  const actions = [];
  if (context.overdueTasks) actions.push("Choose the earliest overdue task, spend 25 minutes on one small step, and discuss a revised deadline if needed.");
  if (context.averageReportedStress >= 65) actions.push("Reduce today's commitments and take a short pause before your next study block.");
  if (context.lowMoodStreak >= 3) actions.push("Consider speaking with someone you trust or a student counsellor about your recent low-mood days.");
  actions.push(context.focusMinutes === 0 ? "Try one 25-minute focus session and record it so future advice can use your activity." : "Keep a short break between study blocks and review your workload at the end of the day.");
  return { conclusion: context.moods.length ? `Your combined planning indicator is ${context.stressLevel}. ${context.overdueTasks ? "Unfinished deadlines are adding workload pressure." : "Review upcoming deadlines alongside how you feel today."}` : "There are no recent check-ins. Workload can be assessed from tasks, but your stress cannot be inferred reliably without your input.", evidence, actions, hasCheckIns: context.moods.length > 0 };
}
