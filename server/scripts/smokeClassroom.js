// End-to-end check using temporary synthetic users/tasks, removed in finally.
// Never connects Google Classroom or modifies an existing user's assignments.
import "dotenv/config";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
if (process.env.DNS_OVER_HTTPS === "true") await import("../src/config/dnsOverHttps.js");
const [{ connectDB }, { default: User }, { default: Task }, { signAccessToken }, { cascadeDeleteUser }] = await Promise.all([
  import("../src/config/db.js"), import("../src/models/User.js"), import("../src/models/Task.js"), import("../src/utils/tokens.js"), import("../src/services/accountService.js"),
]);
const createdIds = [];
try {
  await connectDB();
  const marker = randomBytes(10).toString("hex");
  const user = await User.create({ name: "Temporary Classroom smoke test", email: `classroom-smoke-${marker}@example.invalid`, authProvider: "local", isActive: true }); createdIds.push(user._id);
  const outsider = await User.create({ name: "Temporary isolation test", email: `classroom-isolation-${marker}@example.invalid`, authProvider: "local", isActive: true }); createdIds.push(outsider._id);
  const token = signAccessToken(user), otherToken = signAccessToken(outsider);
  const tasks = await Task.insertMany([
    { user: user._id, title: "Synthetic test: sorting implementation", description: "- Implement sorting\n- Test empty input\n- Review the final solution", source: "classroom", subject: "Synthetic CS", classroomCourseName: "Synthetic CS", classroomCourseId: `synthetic-cs-${marker}`, classroomAssignmentId: `synthetic-a-${marker}`, classroomSubmissionState: "not_submitted", dueDate: new Date(Date.now() + 86400000) },
    { user: user._id, title: "Synthetic test: short report", description: "Write a short report from the assigned reading", source: "classroom", subject: "Synthetic Writing", classroomCourseName: "Synthetic Writing", classroomCourseId: `synthetic-writing-${marker}`, classroomAssignmentId: `synthetic-b-${marker}`, classroomSubmissionState: "not_submitted", dueDate: new Date(Date.now() + 86400000) },
  ]);
  const base = `http://localhost:${process.env.PORT || 5000}/api`;
  async function request(path, { method = "GET", body, accessToken = token, expected = 200 } = {}) {
    const response = await fetch(base + path, { method, headers: { authorization: `Bearer ${accessToken}`, "content-type": "application/json" }, ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(40000) });
    const result = await response.json();
    assert.equal(response.status, expected, `Unexpected HTTP status for ${path}: ${response.status}`);
    return result.data;
  }
  let center = (await request("/classroom/action-center")).center;
  assert.equal(center.items.length, 2); assert.equal(center.collisions.length, 1);
  let sprint = (await request(`/classroom/assignments/${tasks[0]._id}/sprint`, { method: "POST", body: {}, expected: 201 })).task;
  assert.ok(sprint.classroomChecklist.length >= 3);
  const generatedSource = sprint.classroomChecklistSource;
  for (const step of sprint.classroomChecklist) await request(`/classroom/assignments/${tasks[0]._id}/sprint/${step._id}`, { method: "PATCH", body: { done: true } });
  sprint = (await request(`/classroom/assignments/${tasks[0]._id}/sprint`)).task;
  assert.ok(sprint.classroomChecklist.every((step) => step.done));
  const again = (await request(`/classroom/assignments/${tasks[0]._id}/sprint`, { method: "POST", body: {} })).task;
  assert.ok(again.classroomChecklist.every((step) => step.done), "Idempotent generation must preserve progress");
  center = (await request("/classroom/action-center")).center;
  assert.equal(center.items.find((item) => item.id === String(tasks[0]._id)).state, "submission-gap");
  const isolated = (await request("/classroom/action-center", { accessToken: otherToken })).center;
  assert.equal(isolated.items.length, 0);
  await request(`/classroom/assignments/${tasks[0]._id}/sprint`, { accessToken: otherToken, expected: 404 });
  await Task.updateOne({ _id: tasks[0]._id, user: user._id }, { $set: { classroomSubmissionState: "turned_in" } });
  center = (await request("/classroom/action-center")).center;
  assert.equal(center.items.find((item) => item.id === String(tasks[0]._id)).state, "submitted");
  console.log(JSON.stringify({ passed: true, checks: ["cross-course collision", "saved checklist generation", "persistent preparation progress", "idempotent generation", "submission-gap detection", "cross-account isolation", "confirmed-submission detection"], checklistSource: generatedSource }));
} catch (error) { console.error(`Classroom smoke test failed: ${error.message}`); process.exitCode = 1; }
finally {
  for (const id of createdIds) await cascadeDeleteUser(id);
  console.log(`Removed ${createdIds.length} temporary test accounts and their associated test data.`);
  await mongoose.disconnect();
}
