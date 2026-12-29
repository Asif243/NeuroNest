import test from "node:test";
import assert from "node:assert/strict";
import { buildWorkloadRescue, buildStressGuidance } from "../src/services/workloadRescue.js";
const now = new Date("2026-12-14T12:00:00Z");
const task = (id, days, priority = "medium") => ({ _id: id, title: id, subject: "Math", status: "todo", priority, dueDate: new Date(now.getTime() + days * 86400000) });
test("deadline collisions expose cumulative overload and more capacity improves the scenario", () => {
  const tasks = [task("a", 1, "high"), task("b", 1, "high")];
  const low = buildWorkloadRescue(tasks, [], 120, now);
  const high = buildWorkloadRescue(tasks, [], 240, now);
  assert.equal(low.atRiskCount, 1); assert.equal(low.peakShortfallMinutes, 120); assert.equal(high.atRiskCount, 0);
});
test("near deadlines use fractional capacity and overdue work has no past capacity", () => {
  const result = buildWorkloadRescue([task("late", -1), task("near", 0.1)], [], 180, now);
  assert.equal(result.deadlines[0].risk, "overdue"); assert.equal(result.deadlines[0].capacityMinutes, 0); assert.equal(result.deadlines[1].capacityMinutes, 18); assert.equal(result.atRiskCount, 2);
});
test("completed and distant tasks are excluded; missing deadlines are explicit", () => {
  const result = buildWorkloadRescue([{ ...task("done", 1), status: "done" }, task("later", 9), { ...task("undated", 1), dueDate: null }], [], 180, now);
  assert.equal(result.deadlines.length, 0); assert.equal(result.missingDeadlineCount, 1);
});
test("only focus sessions for that task reduce its estimated remaining work", () => {
  const result = buildWorkloadRescue([task("a", 1), task("b", 2)], [{ task: "a", minutes: 50 }, { task: "other", minutes: 300 }], 180, now);
  assert.equal(result.deadlines[0].remainingMinutes, 40); assert.equal(result.deadlines[1].remainingMinutes, 90);
});
test("missing check-ins never claim reliable inferred stress", () => {
  const result = buildStressGuidance({ moods: [], overdueTasks: 2, focusMinutes: 0, averageMood: null, averageReportedStress: null, lowMoodStreak: 0 });
  assert.equal(result.hasCheckIns, false); assert.match(result.conclusion, /cannot be inferred reliably/); assert.ok(result.actions.length >= 2);
});

import { classroomCompletionFields } from "../src/services/taskCompletion.js";
test("Classroom re-sync preserves the original completion week", () => {
  const completedAt = new Date("2026-12-01T12:00:00Z");
  const fields = classroomCompletionFields({ status: "done", completedAt }, { state: "graded" }, now);
  assert.equal(fields.completedAt, completedAt);
  assert.equal(classroomCompletionFields(null, { state: "turned_in", completedAt }, now).completedAt, completedAt);
  assert.deepEqual(classroomCompletionFields(null, { state: "unknown" }, now), {});
});

test("student effort estimates override defaults and recorded focus reduces the remaining estimate", () => {
  const result = buildWorkloadRescue([{ ...task("project", 1, "low"), estimatedMinutes: 300 }], [{ task: "project", minutes: 60 }], 180, now);
  assert.equal(result.requiredMinutes, 240); assert.equal(result.atRiskCount, 1); assert.equal(result.deadlines[0].estimateSource, "your estimate");
});
