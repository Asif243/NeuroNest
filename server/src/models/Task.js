import mongoose from "mongoose";

const sprintStepSchema = new mongoose.Schema({
  title: { type: String, required: true, maxlength: 200 },
  minutes: { type: Number, min: 5, max: 240, default: 25 },
  done: { type: Boolean, default: false },
});

const taskSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: "", maxlength: 20000 },
    subject: { type: String, default: "General", trim: true, maxlength: 80 },
    priority: { type: String, enum: ["low", "medium", "high"], default: "medium" },
    dueDate: { type: Date, default: null },
    status: { type: String, enum: ["todo", "in-progress", "done"], default: "todo" },
    source: { type: String, enum: ["manual", "classroom"], default: "manual" },
    classroomCourseId: { type: String, default: null, index: true },
    classroomLastSyncedAt: { type: Date, default: null },
    classroomPreviousDueDate: { type: Date, default: null },
    classroomDueChangedAt: { type: Date, default: null },
    classroomChecklist: { type: [sprintStepSchema], default: [] },
    classroomChecklistSource: { type: String, enum: ["rules", "ai", null], default: null },
    classroomChecklistBriefHash: { type: String, default: "" },
    classroomChecklistCreatedAt: { type: Date, default: null },
    classroomAssignmentId: { type: String, default: null, index: true },
    classroomCourseName: { type: String, default: "" },
    classroomLink: { type: String, default: "" },
    classroomMaxPoints: { type: Number, default: null },
    classroomSubmissionState: {
      type: String,
      enum: ["not_submitted", "turned_in", "returned", "graded", "unknown"],
      default: "unknown",
    },
    classroomGrade: { type: Number, default: null },
    classroomLate: { type: Boolean, default: false },
    estimatedMinutes: { type: Number, default: null, min: 15, max: 14400 },
    completedAt: { type: Date, default: null },
    dueReminderSentAt: { type: Date, default: null },
    linkedGoalId: { type: mongoose.Schema.Types.ObjectId, ref: "Goal", default: null },
  },
  { timestamps: true }
);

taskSchema.index({ user: 1, status: 1 });
taskSchema.index({ user: 1, dueDate: 1 });
taskSchema.index({ title: "text", description: "text", subject: "text" });

export default mongoose.model("Task", taskSchema);
