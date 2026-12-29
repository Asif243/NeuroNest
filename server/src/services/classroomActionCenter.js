import { createHash } from "node:crypto";

export const briefHash = (task) => createHash("sha256").update(JSON.stringify([task.title || "", task.description || ""])).digest("hex");
export const isSubmitted = (task) => ["turned_in", "graded"].includes(task.classroomSubmissionState);
export function dueDateChanged(existing, nextDate) {
  return Boolean(existing) && (existing.dueDate ? new Date(existing.dueDate).getTime() : null) !== (nextDate ? new Date(nextDate).getTime() : null);
}

// Suggestions are study actions; only the original Classroom brief defines requirements.
export function buildAssignmentSteps(task) {
  const brief = `${task.title} ${task.description || ""}`.toLowerCase();
  const steps = [{ title: "Read the teacher's instructions and open attached materials in Classroom", minutes: 15 }];
  const explicit = String(task.description || "").split(/\r?\n/).map((line) => line.trim()).filter((line) => /^(?:[-*\u2022]|\d+[.)])\s+/.test(line)).map((line) => line.replace(/^(?:[-*\u2022]|\d+[.)])\s+/, "").trim()).filter(Boolean).slice(0, 4);
  if (explicit.length) steps.push(...explicit.map((title) => ({ title: `Work on: ${title}`.slice(0, 200), minutes: 25 })));
  else if (/\b(code|program|implement|algorithm|debug|software|project)\b/.test(brief)) steps.push({ title: "Break the problem into inputs, outputs and small implementation steps", minutes: 25 }, { title: "Implement the smallest working version, then test normal and edge cases", minutes: 50 });
  else if (/\b(essay|report|research|paper|write)\b/.test(brief)) steps.push({ title: "Outline your response and gather relevant sources from the assigned materials", minutes: 25 }, { title: "Draft your own response and check claims and references", minutes: 50 });
  else if (/\b(presentation|slides|present)\b/.test(brief)) steps.push({ title: "Outline the main message and supporting points", minutes: 25 }, { title: "Prepare your presentation and rehearse against the teacher's brief", minutes: 50 });
  else steps.push({ title: `Start the first small part of: ${task.title}`.slice(0, 200), minutes: 25 }, { title: "Complete the remaining work and check difficult parts against course materials", minutes: 50 });
  steps.push({ title: "Review every teacher requirement and check the final file or response", minutes: 15 }, { title: "Open Classroom, attach the final work and use Turn in or Mark as done", minutes: 10 });
  return steps.map((step) => ({ ...step, done: false }));
}

export function assessClassroomTasks(tasks, now = new Date()) {
  const items = tasks.map((task) => {
    const steps = task.classroomChecklist || [];
    const completed = steps.filter((step) => step.done).length;
    const submitted = isSubmitted(task);
    const ready = steps.length > 0 && completed === steps.length;
    const staleBrief = Boolean(steps.length && task.classroomChecklistBriefHash !== briefHash(task));
    const hoursLeft = task.dueDate ? (new Date(task.dueDate) - now) / 3600000 : null;
    let state = "planned", reason = "Build a small action checklist and start one focused session.";
    if (submitted) { state = "submitted"; reason = "Google Classroom confirmed the submission at the last sync."; }
    else if (task.classroomSubmissionState === "unknown") { state = "unverified"; reason = "Submission status could not be verified. Open Classroom or reconnect and sync."; }
    else if (staleBrief) { state = "brief-changed"; reason = "The teacher's instructions changed after your checklist was created. Review the updated brief."; }
    else if (task.classroomSubmissionState === "returned") { state = "returned"; reason = "The teacher returned this work. Review feedback and check whether resubmission is needed."; }
    else if (ready || task.status === "done") { state = "submission-gap"; reason = "Your local work looks complete, but Classroom has not confirmed a submission. Open the assignment, submit, then sync."; }
    else if (hoursLeft !== null && hoursLeft < 0) { state = "overdue"; reason = "The deadline has passed and no submission is confirmed. Review late-submission options with your teacher."; }
    else if (hoursLeft !== null && hoursLeft <= 48) { state = "due-soon"; reason = "This assignment is due within 48 hours. Reserve time for completion and submission."; }
    const rank = { "submission-gap": 0, "overdue": 1, "brief-changed": 2, "due-soon": 3, "returned": 4, "unverified": 5, "planned": 6, "submitted": 7 };
    return { id: String(task._id), title: task.title, courseId: task.classroomCourseId, course: task.classroomCourseName || task.subject, dueDate: task.dueDate, previousDueDate: task.classroomPreviousDueDate, dueChangedAt: task.classroomDueChangedAt, lastSyncedAt: task.classroomLastSyncedAt, link: task.classroomLink, submissionState: task.classroomSubmissionState, state, reason, rank: rank[state], completedSteps: completed, totalSteps: steps.length, progress: steps.length ? Math.round(completed / steps.length * 100) : 0, staleBrief, nextStep: steps.find((step) => !step.done)?.title || null };
  }).sort((a, b) => a.rank - b.rank || (a.dueDate ? new Date(a.dueDate).getTime() : Infinity) - (b.dueDate ? new Date(b.dueDate).getTime() : Infinity));
  const upcoming = items.filter((item) => item.state !== "submitted" && item.dueDate && new Date(item.dueDate) >= now && new Date(item.dueDate) < new Date(now.getTime() + 7 * 86400000));
  const clusters = new Map();
  for (const item of upcoming) { const day = new Date(item.dueDate).toISOString().slice(0, 10); clusters.set(day, [...(clusters.get(day) || []), item]); }
  const collisions = [...clusters.entries()].filter(([, list]) => new Set(list.map((item) => item.courseId || item.course)).size > 1).map(([date, list]) => ({ date, count: list.length, courses: [...new Set(list.map((item) => item.course))], assignmentIds: list.map((item) => item.id) }));
  return { assessedAt: now, counts: { total: items.length, submitted: items.filter((item) => item.state === "submitted").length, submissionGaps: items.filter((item) => item.state === "submission-gap").length, overdue: items.filter((item) => item.state === "overdue").length, dueSoon: items.filter((item) => item.state === "due-soon").length, changedDeadlines: items.filter((item) => item.dueChangedAt && new Date(item.dueChangedAt) >= new Date(now.getTime() - 7 * 86400000)).length }, collisions, items };
}
