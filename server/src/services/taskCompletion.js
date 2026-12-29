// Repeated Classroom syncs must not move a completion into a later report week.
export function classroomCompletionFields(existing, submission, now = new Date()) {
  if (submission.state === "not_submitted" && ["turned_in", "graded"].includes(existing?.classroomSubmissionState)) return { status: "in-progress", completedAt: null };
  if (!["turned_in", "graded"].includes(submission.state)) return {};
  return { status: "done", completedAt: existing?.status === "done" && existing.completedAt ? existing.completedAt : submission.completedAt || now };
}
