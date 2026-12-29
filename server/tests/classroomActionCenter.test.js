import test from "node:test";
import assert from "node:assert/strict";
import { assessClassroomTasks, buildAssignmentSteps, briefHash, dueDateChanged } from "../src/services/classroomActionCenter.js";
import { classroomCompletionFields } from "../src/services/taskCompletion.js";
import { mapSubmission, listAllClassroomPages } from "../src/services/classroomService.js";
const now = new Date("2026-12-14T12:00:00Z");
const task = (extra = {}) => ({ _id: "one", title: "Build a sorting algorithm", description: "Implement sorting and test edge cases", source: "classroom", classroomCourseId: "course-1", classroomCourseName: "CS", status: "todo", classroomSubmissionState: "not_submitted", dueDate: new Date("2026-12-16T12:00:00Z"), classroomChecklist: [], ...extra });

test("locally completed work remains a submission gap until Google confirms", () => {
  const result = assessClassroomTasks([task({ status: "done" })], now);
  assert.equal(result.counts.submissionGaps, 1); assert.equal(result.counts.submitted, 0);
  assert.match(result.items[0].reason, /Classroom has not confirmed/);
});
test("a complete preparation checklist cannot mark the remote assignment submitted", () => {
  const work = task({ classroomChecklist: [{ title: "Finish", done: true }] }); work.classroomChecklistBriefHash = briefHash(work);
  assert.equal(assessClassroomTasks([work], now).items[0].state, "submission-gap");
  work.classroomSubmissionState = "turned_in";
  assert.equal(assessClassroomTasks([work], now).items[0].state, "submitted");
});
test("unknown submission status is never presented as confirmed", () => {
  assert.equal(assessClassroomTasks([task({ status: "done", classroomSubmissionState: "unknown" })], now).items[0].state, "unverified");
});
test("changed briefs invalidate the meaning of old checkmarks without deleting progress", () => {
  const work = task({ classroomChecklist: [{ title: "Draft", done: true }] }); work.classroomChecklistBriefHash = briefHash(work); work.description = "The teacher changed the requirements";
  const item = assessClassroomTasks([work], now).items[0]; assert.equal(item.state, "brief-changed"); assert.equal(item.completedSteps, 1);
});
test("same-day deadlines across stable course IDs trigger a collision even with identical course names", () => {
  const result = assessClassroomTasks([task(), task({ _id: "two", classroomCourseId: "course-2" })], now);
  assert.equal(result.collisions.length, 1); assert.equal(result.collisions[0].count, 2);
  assert.equal(assessClassroomTasks([task(), task({ _id: "same-course" })], now).collisions.length, 0);
});
test("deadline add, remove and move are detected; unchanged syncs do not alert", () => {
  assert.equal(dueDateChanged(null, now), false); assert.equal(dueDateChanged({ dueDate: now }, new Date(now)), false);
  assert.equal(dueDateChanged({ dueDate: null }, now), true); assert.equal(dueDateChanged({ dueDate: now }, null), true);
});
test("fallback checklist uses the assignment brief and includes review and submission", () => {
  const steps = buildAssignmentSteps(task({ description: "- Compare bubble and merge sort\n- Test empty input" }));
  assert.ok(steps.some((step) => step.title.includes("Compare bubble and merge sort")));
  assert.match(steps.at(-1).title, /Turn in/); assert.ok(steps.every((step) => step.done === false));
});
test("unsubmitting an already graded assignment reopens local work instead of retaining an old grade as submission proof", () => {
  const submission = mapSubmission({ state: "RECLAIMED_BY_STUDENT", assignedGrade: 90 });
  assert.equal(submission.state, "not_submitted"); assert.equal(submission.grade, 90);
  assert.deepEqual(classroomCompletionFields({ status: "done", classroomSubmissionState: "graded" }, submission), { status: "in-progress", completedAt: null });
});
test("sync consumes every page and rejects repeated pagination tokens", async () => {
  const seen = [];
  const items = await listAllClassroomPages(async (pageToken) => { seen.push(pageToken); return { data: pageToken ? { courseWork: [{ id: "second" }] } : { courseWork: [{ id: "first" }], nextPageToken: "next" } }; }, "courseWork");
  assert.deepEqual(items.map((item) => item.id), ["first", "second"]); assert.deepEqual(seen, [undefined, "next"]);
  await assert.rejects(listAllClassroomPages(async () => ({ data: { nextPageToken: "repeat" } }), "courses"), /repeated/);
});

test("returned work points to teacher feedback instead of a false forgotten-submission alert", () => {
  const item = assessClassroomTasks([task({ status: "done", classroomSubmissionState: "returned" })], now).items[0];
  assert.equal(item.state, "returned"); assert.match(item.reason, /feedback/);
});
