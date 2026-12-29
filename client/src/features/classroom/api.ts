import { api, API_URL } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import type { ApiSuccess, ClassroomStatus, Course, Task } from "@/types";

export async function getClassroomStatus() {
  const res = await api.get<ApiSuccess<ClassroomStatus>>("/classroom/status");
  return res.data.data;
}

export async function listClassroomCourses() {
  const res = await api.get<ApiSuccess<{ courses: Course[] }>>("/classroom/courses");
  return res.data.data.courses;
}

export async function listClassroomAssignments() {
  const res = await api.get<ApiSuccess<{ assignments: Task[] }>>("/classroom/assignments");
  return res.data.data.assignments;
}

export async function syncClassroom() {
  const res = await api.post<ApiSuccess<{ courseCount: number; assignmentCount: number }>>("/classroom/sync");
  return res.data.data;
}

export async function disconnectClassroom() {
  await api.delete("/classroom/disconnect");
}

/** Top-level navigation is required for the OAuth redirect; access token is passed as a query param. */
export function getClassroomConnectUrl() {
  const token = useAuthStore.getState().accessToken;
  return `${API_URL}/classroom/connect?token=${encodeURIComponent(token || "")}`;
}

export interface ClassroomActionItem {
  id: string; title: string; courseId: string | null; course: string; dueDate: string | null;
  previousDueDate: string | null; dueChangedAt: string | null; lastSyncedAt: string | null;
  link: string; submissionState: string; state: string; reason: string; completedSteps: number;
  totalSteps: number; progress: number; staleBrief: boolean; nextStep: string | null;
}
export interface ClassroomCenter {
  assessedAt: string;
  counts: { total: number; submitted: number; submissionGaps: number; overdue: number; dueSoon: number; changedDeadlines: number };
  collisions: Array<{ date: string; count: number; courses: string[]; assignmentIds: string[] }>;
  items: ClassroomActionItem[];
}
export async function getClassroomActionCenter() {
  return (await api.get<ApiSuccess<{ center: ClassroomCenter }>>("/classroom/action-center")).data.data.center;
}
export async function getAssignmentSprint(id: string) {
  return (await api.get<ApiSuccess<{ task: Task }>>(`/classroom/assignments/${id}/sprint`)).data.data.task;
}
export async function createAssignmentSprint(id: string, rebuild = false) {
  return (await api.post<ApiSuccess<{ task: Task }>>(`/classroom/assignments/${id}/sprint`, { rebuild })).data.data.task;
}
export async function updateAssignmentStep(id: string, stepId: string, done: boolean) {
  return (await api.patch<ApiSuccess<{ task: Task }>>(`/classroom/assignments/${id}/sprint/${stepId}`, { done })).data.data.task;
}
