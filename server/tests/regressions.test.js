import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import Course from "../src/models/Course.js";
import Goal from "../src/models/Goal.js";
import { studyRecommendations } from "../src/controllers/aiController.js";
import Task from "../src/models/Task.js";
import MoodEntry from "../src/models/MoodEntry.js";
import FocusSession from "../src/models/FocusSession.js";
import StudyPlan from "../src/models/StudyPlan.js";
import WeeklyReport from "../src/models/WeeklyReport.js";
import PasswordResetToken from "../src/models/PasswordResetToken.js";
import User from "../src/models/User.js";
import { getWeeklyMetrics, getWeekBounds } from "../src/services/studentInsights.js";
import { createTask } from "../src/controllers/taskController.js";
import { generatePlan } from "../src/controllers/aiController.js";
import { generateReport, } from "../src/controllers/productivityController.js";
import { consumePasswordResetToken } from "../src/services/tokenService.js";
import { forgotPassword } from "../src/controllers/authController.js";
import authRouter from "../src/routes/authRoutes.js";
const query = (value) => { const chain = { sort: () => chain, limit: () => chain, select: () => chain, lean: async () => value }; return chain; };
function invoke(handler, body = {}) { return new Promise((resolve, reject) => { const res = { status() { return res; }, json: resolve }; handler({ body, user: { _id: "student" } }, res, reject); }); }
function noAi(t) { const key = process.env.GROQ_API_KEY; delete process.env.GROQ_API_KEY; t.after(() => { if (key !== undefined) process.env.GROQ_API_KEY = key; }); }
test("report includes an older task completed this week with its actual details", async (t) => {
  const start = new Date("2026-12-14T00:00:00Z"), end = new Date("2026-12-21T00:00:00Z");
  t.mock.method(Task, "find", (filter) => { assert.equal(filter.user, "student"); assert.ok(filter.$or.some((part) => part.completedAt)); return query([{ title: "Submitted project", subject: "AI", status: "done", createdAt: new Date("2026-10-01"), completedAt: new Date("2026-12-15"), source: "manual" }]); });
  t.mock.method(MoodEntry, "find", () => query([])); t.mock.method(FocusSession, "find", () => query([]));
  const metrics = await getWeeklyMetrics("student", start, end);
  assert.equal(metrics.tasksCompleted, 1); assert.equal(metrics.tasksCreated, 0); assert.equal(metrics.completedTasks[0].title, "Submitted project"); assert.equal(metrics.averageMood, null);
});
test("creating a task as done records a completion timestamp", async (t) => {
  t.mock.method(Task, "create", async (task) => task);
  const result = await invoke(createTask, { title: "Done at creation", status: "done" });
  assert.ok(result.data.task.completedAt instanceof Date);
});
test("manual report generation defaults to the current week", async (t) => {
  noAi(t); t.mock.method(Task, "find", () => query([])); t.mock.method(MoodEntry, "find", () => query([])); t.mock.method(FocusSession, "find", () => query([]));
  t.mock.method(WeeklyReport, "findOneAndUpdate", async (filter, update) => { assert.equal(filter.weekStart.toISOString(), getWeekBounds().start.toISOString()); return update.$set; });
  const result = await invoke(generateReport); assert.equal(result.data.report.metrics.tasksCompleted, 0);
});
test("selected course filters both tasks and pinned blocks from other courses", async (t) => {
  noAi(t); const now = new Date();
  t.mock.method(Task, "find", (filter) => { assert.equal(filter.subject, "Math"); assert.equal(filter.user, "student"); return query([{ _id: "math-task", subject: "Math", title: "Math practice", priority: "medium", dueDate: null }]); });
  t.mock.method(StudyPlan, "findOne", () => query({ blocks: [{ subject: "Physics", task: "physics-task", date: now, startTime: "10:00", minutes: 60, locked: true }] }));
  t.mock.method(StudyPlan, "findOneAndUpdate", async (_filter, update) => { assert.ok(update.$set.blocks.every((block) => block.subject === "Math")); assert.doesNotMatch(update.$set.summary, /Physics/); return update.$set; });
  const result = await invoke(generatePlan, { availableHours: 3, prioritySubjects: ["Math"] }); assert.deepEqual(result.data.plan.prioritySubjects, ["Math"]);
  await assert.rejects(invoke(generatePlan, { prioritySubjects: ["Math", "Physics"] }), /exactly one/);
});
test("email OTP attempts are capped and a successful challenge cannot be reused", async (t) => {
  const record = { _id: "challenge", user: "student", codeHash: await bcrypt.hash("123456", 4), attempts: 0, usedAt: null };
  t.mock.method(PasswordResetToken, "findOneAndUpdate", async (filter, update) => {
    assert.ok(filter.expiresAt.$gt instanceof Date);
    if (record.usedAt) return null;
    if (update.$inc) { if (record.attempts >= filter.attempts.$lt) return null; record.attempts += 1; return { ...record }; }
    record.usedAt = update.$set.usedAt; return { ...record };
  });
  t.mock.method(User, "findById", () => ({ select: async () => ({ _id: "student" }) }));
  for (let attempt = 0; attempt < 5; attempt++) assert.equal(await consumePasswordResetToken("token", "000000"), null);
  assert.equal(await consumePasswordResetToken("token", "123456"), null);
  record.attempts = 0;
  assert.ok(await consumePasswordResetToken("token", "123456")); assert.equal(await consumePasswordResetToken("token", "123456"), null);
});
test("email OTP alone cannot bypass enabled authenticator protection", async (t) => {
  process.env.TOKEN_ENCRYPTION_KEY = "01".repeat(32);
  const { encryptToken } = await import("../src/utils/encryption.js");
  t.mock.method(PasswordResetToken, "findOneAndUpdate", async (_filter, update) => { assert.ok(update.$inc, "challenge must not be consumed without the second factor"); return { user: "student", codeHash: await bcrypt.hash("123456", 4) }; });
  t.mock.method(User, "findById", () => ({ select: async () => ({ _id: "student", recoveryTotpSecret: encryptToken("JBSWY3DPEHPK3PXP") }) }));
  assert.equal(await consumePasswordResetToken("token", "123456"), null);
});
test("unsafe direct reset route is removed and SMTP absence fails closed", async (t) => {
  assert.equal(authRouter.stack.some((layer) => layer.route?.path === "/reset-password-direct"), false);
  const host = process.env.SMTP_HOST; delete process.env.SMTP_HOST; t.after(() => { if (host !== undefined) process.env.SMTP_HOST = host; });
  await assert.rejects(invoke(forgotPassword, { email: "student@example.com" }), /requires email delivery/);
});

test("recommendations send only the selected course to AI and reject other-course output", async (t) => {
  const oldKey = process.env.GROQ_API_KEY; process.env.GROQ_API_KEY = "test-only-key"; t.after(() => { if (oldKey === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = oldKey; });
  t.mock.method(Course, "findOne", (filter) => { assert.equal(filter.user, "student"); return query({ name: "Math" }); });
  t.mock.method(Task, "find", () => query([{ _id: "math", title: "Math problem", subject: "Math", status: "todo" }, { _id: "physics", title: "Physics lab", subject: "Physics", status: "todo" }]));
  t.mock.method(Goal, "find", () => query([{ title: "Physics goal" }])); t.mock.method(MoodEntry, "find", () => query([])); t.mock.method(FocusSession, "find", () => query([])); t.mock.method(StudyPlan, "findOne", () => query(null));
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    const messages = JSON.parse(options.body).messages; const context = JSON.parse(messages[1].content);
    assert.equal(context.selectedCourse, "Math"); assert.equal(context.openTasks.length, 1); assert.equal(context.openTasks[0].subject, "Math"); assert.deepEqual(context.goals, []);
    return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify([{ title: "Practice", subject: "Math", reason: "Recall", minutes: 25 }, { title: "Lab", subject: "Physics", reason: "Other", minutes: 25 }]) } }] }) };
  });
  const result = await invoke(studyRecommendations, { courseId: "course" }); assert.equal(result.data.recommendations.length, 1); assert.equal(result.data.recommendations[0].subject, "Math");
});
test("backup recovery code is atomically removed and cannot be reused", async (t) => {
  process.env.TOKEN_ENCRYPTION_KEY = "01".repeat(32);
  const { encryptToken, hashToken } = await import("../src/utils/encryption.js");
  const backup = "ab".repeat(16); let available = true;
  t.mock.method(PasswordResetToken, "findOneAndUpdate", async (_filter, update) => update.$inc ? { _id: "reset", user: "student", codeHash: await bcrypt.hash("123456", 4) } : { _id: "reset", usedAt: new Date() });
  t.mock.method(User, "findById", () => ({ select: async () => ({ _id: "student", recoveryTotpSecret: encryptToken("JBSWY3DPEHPK3PXP") }) }));
  t.mock.method(User, "findOneAndUpdate", async (filter, update) => { assert.equal(filter.recoveryBackupHashes, hashToken(backup)); assert.equal(update.$pull.recoveryBackupHashes, hashToken(backup)); if (!available) return null; available = false; return { _id: "student" }; });
  assert.ok(await consumePasswordResetToken("reset-one", "123456", backup)); assert.equal(await consumePasswordResetToken("reset-two", "123456", backup), null);
});
